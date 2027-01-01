import { Router, Response } from 'express';
import rateLimit from 'express-rate-limit';
import { authenticate, AuthRequest, getBusinessRole } from '../middleware/auth';
import { rlsClient } from '../lib/supabaseRls';
import { runAssistant } from '../lib/assistant/loop';
import { confirmDraft, confirmJobUpdate, undoJobChange, DraftValidationError } from '../lib/assistant/draft';
import { detectVoiceLocale, synthesizeSpeech } from '../lib/assistant/tts';
import { isAssistantEnabled } from '../lib/assistant/types';
import type { AssistantChatMessage, AssistantContext, JobDraft, JobUpdateDraft, AssistantDraft } from '../lib/assistant/types';
import { isJobUpdateDraft } from '../lib/assistant/types';
import { readBuildSheets } from '../lib/assistant/buildSheet';

// "Ami" — the in-app AI assistant. /chat runs the Claude tool loop (reads +
// job-draft proposals); /confirm executes a previously proposed draft. All
// business-data access happens on an RLS client scoped to the caller's JWT,
// so the assistant can never see or write anything the user couldn't.

export const assistantRouter = Router();

// App Store 5.1.2(i): nothing goes to third-party AI without the user's
// explicit consent to the CURRENT disclosure (shared/src/lib/aiConsent.ts).
// The apps ask before opening Ami; this is the backstop.
// Mirror of AI_CONSENT_VERSION in shared/src/lib/aiConsent.ts — the api
// workspace doesn't depend on @amixos/shared. Keep the two in sync.
const AI_CONSENT_VERSION = '2026-09-30';
function requireAiConsent(req: AuthRequest, res: Response): boolean {
  if (req.user?.aiConsentVersion === AI_CONSENT_VERSION) return true;
  res.status(403).json({ success: false, message: 'ai_consent_required' });
  return false;
}

// Per-user limits — the Claude calls behind /chat are the expensive part.
// TODO: persistent daily token budget — this in-memory per-minute cap does not
// bound cumulative daily spend per business/user across instances or restarts.
const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 15,
  keyGenerator: (req) => (req as AuthRequest).user?.id ?? req.ip ?? 'anon',
  standardHeaders: true,
  legacyHeaders: false,
});
const confirmLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  keyGenerator: (req) => (req as AuthRequest).user?.id ?? req.ip ?? 'anon',
  standardHeaders: true,
  legacyHeaders: false,
});
const ttsLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  keyGenerator: (req) => (req as AuthRequest).user?.id ?? req.ip ?? 'anon',
  standardHeaders: true,
  legacyHeaders: false,
});

/** Load everything the loop + confirm need, on the caller's RLS client. */
async function buildContext(
  req: AuthRequest,
  businessId: string,
  locale?: unknown,
): Promise<AssistantContext | null> {
  const userId = req.user!.id;
  const role = await getBusinessRole(userId, businessId);
  if (!role) return null;
  const db = rlsClient(req.token!);

  const [bizRes, empRes, tplRes, roleRes] = await Promise.all([
    db.from('businesses').select('name, job_field_required, job_field_hidden').eq('id', businessId).maybeSingle(),
    db.from('employees').select('id, first_name, last_name, role, user_id').eq('business_id', businessId).limit(200),
    db.from('job_field_templates').select('field_key, field_label, field_type, field_options, field_config, required').eq('business_id', businessId).order('sort_order'),
    // The member's role row (system or custom) — caps + resource permissions.
    db.from('business_roles').select('permissions').eq('business_id', businessId).eq('key', role).maybeSingle(),
  ]);

  const employees = (empRes.data ?? []).map((e: any) => ({
    id: e.id,
    name: `${e.first_name ?? ''} ${e.last_name ?? ''}`.trim(),
    role: e.role ?? null,
  }));
  const mine = (empRes.data ?? []).find((e: any) => e.user_id === userId);

  // Field crew without the scheduleJobs cap may only record completed work —
  // mirrors can.scheduleJobs (shared/src/lib/permissions.ts).
  const scheduleCap = !!roleRes?.data?.permissions?.caps?.scheduleJobs;
  const restrictedCreator = role === 'field' && !scheduleCap;
  // Same gate as the Reports screen (can.seeReports).
  const canSeeReports = role === 'owner' || role === 'admin' || roleRes?.data?.permissions?.resources?.reports?.view === 'all';
  // Device timezone from the app; anything Intl can't resolve falls back.
  const rawTz = typeof req.body?.tz === 'string' ? req.body.tz : '';
  let tz = 'America/Chicago';
  try { if (rawTz) { new Intl.DateTimeFormat('en-US', { timeZone: rawTz }); tz = rawTz; } } catch { /* keep fallback */ }

  // Normalise the JSONB config maps → { key: true } (truthy keys only).
  const boolMap = (raw: unknown): Record<string, boolean> => {
    if (!raw || typeof raw !== 'object') return {};
    const out: Record<string, boolean> = {};
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) if (v) out[k] = true;
    return out;
  };

  return {
    businessId,
    businessName: bizRes.data?.name ?? 'tu negocio',
    userId,
    userName: mine ? `${mine.first_name ?? ''} ${mine.last_name ?? ''}`.trim() : (req.user!.email ?? ''),
    role,
    restrictedCreator,
    canSeeReports,
    tz,
    myEmployeeId: mine?.id ?? null,
    locale: locale === 'en' ? 'en' : 'es',
    db,
    jobFieldRequired: boolMap(bizRes.data?.job_field_required),
    jobFieldHidden: boolMap(bizRes.data?.job_field_hidden),
    employees,
    fieldTemplates: (tplRes.data ?? []) as AssistantContext['fieldTemplates'],
  };
}

// POST /api/v1/assistant/chat
assistantRouter.post('/chat', authenticate, chatLimiter, async (req: AuthRequest, res: Response) => {
  if (!requireAiConsent(req, res)) return;
  const { business_id, messages, pending_draft, locale, screen_path, voice } = req.body ?? {};
  if (!business_id || typeof business_id !== 'string') {
    return res.status(400).json({ success: false, message: 'business_id required' });
  }
  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ success: false, message: 'messages required' });
  }
  if (!isAssistantEnabled(business_id, req.user?.id)) {
    return res.status(403).json({ success: false, message: 'assistant_not_enabled' });
  }
  try {
    const ctx = await buildContext(req, business_id, locale);
    if (!ctx) return res.status(403).json({ success: false, message: 'Not a member of this business' });

    const { reply, pendingDraft, clientAction } = await runAssistant(
      ctx,
      messages as AssistantChatMessage[],
      (pending_draft ?? null) as AssistantDraft | null,
      screen_path,
      voice === true,
    );
    return res.json({ success: true, data: { reply, pending_draft: pendingDraft, client_action: clientAction } });
  } catch (e) {
    console.error('[assistant/chat]', e);
    return res.status(500).json({ success: false, message: 'assistant_failed' });
  }
});

// POST /api/v1/assistant/tts — speak an Ami reply with a natural cloud voice
// (Google Chirp 3: HD). Returns base64 MP3; clients fall back to the on-device
// voice when this endpoint is unavailable.
assistantRouter.post('/tts', authenticate, ttsLimiter, async (req: AuthRequest, res: Response) => {
  if (!requireAiConsent(req, res)) return;
  const { business_id, text, locale } = req.body ?? {};
  if (!business_id || typeof business_id !== 'string' || typeof text !== 'string' || !text.trim()) {
    return res.status(400).json({ success: false, message: 'business_id and text required' });
  }
  if (!isAssistantEnabled(business_id, req.user?.id)) {
    return res.status(403).json({ success: false, message: 'assistant_not_enabled' });
  }
  try {
    const role = await getBusinessRole(req.user!.id, business_id);
    if (!role) return res.status(403).json({ success: false, message: 'Not a member of this business' });

    const speakText = text.trim().slice(0, 1500); // bound per-request cost
    const voiceLocale = detectVoiceLocale(speakText, locale === 'en' ? 'en' : 'es');
    const audio = await synthesizeSpeech(speakText, voiceLocale);
    return res.json({ success: true, data: { audio, mime: 'audio/mpeg' } });
  } catch (e) {
    console.error('[assistant/tts]', e);
    return res.status(503).json({ success: false, message: 'tts_unavailable' });
  }
});

// Autoname pilot businesses — mirror of AUTONAME_BUSINESS_IDS in
// shared/src/lib/autoname.ts (the api doesn't depend on @amixos/shared).
const AUTONAME_BUSINESS_IDS = [
  'd0f73474-b503-41d5-a33f-8a95fff94c17', // The Pivot Builders & Construction LLC
  '27e313fa-fd2f-44e8-b47d-31041a16b09f', // Champion Built LLC
  'bcb5bfdc-af63-4f80-a072-7077b2adaf19', // Blessing Pivots LLC
];
const autonameLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 6,
  keyGenerator: (req) => (req as AuthRequest).user?.id ?? req.ip ?? 'anon',
  standardHeaders: true,
  legacyHeaders: false,
});

// POST /api/v1/assistant/autoname-photos — read pivot build sheets in the
// invoice's job photos (tower count + customer) for Autoname's proposals.
// Read-only; the app shows the names and the user applies them.
assistantRouter.post('/autoname-photos', authenticate, autonameLimiter, async (req: AuthRequest, res: Response) => {
  if (!requireAiConsent(req, res)) return;
  const { business_id, job_ids } = req.body ?? {};
  if (!business_id || typeof business_id !== 'string' || !Array.isArray(job_ids)) {
    return res.status(400).json({ success: false, message: 'business_id and job_ids required' });
  }
  if (!AUTONAME_BUSINESS_IDS.includes(business_id)) {
    return res.status(403).json({ success: false, message: 'autoname_not_enabled' });
  }
  const ids = Array.from(new Set(job_ids.filter((x: unknown): x is string => typeof x === 'string'))).slice(0, 40);
  try {
    const role = await getBusinessRole(req.user!.id, business_id);
    if (!role) return res.status(403).json({ success: false, message: 'Not a member of this business' });
    const db = rlsClient(req.token!);
    // Only this business's jobs the caller can see (RLS).
    const { data: jobs } = await db.from('jobs').select('id').eq('business_id', business_id).in('id', ids);
    const visible = ((jobs ?? []) as { id: string }[]).map(j => j.id);
    const reads = await readBuildSheets(db, visible);
    return res.json({ success: true, data: { reads } });
  } catch (e) {
    console.error('[assistant/autoname-photos]', e);
    return res.status(503).json({ success: false, message: 'autoname_photos_unavailable' });
  }
});

// POST /api/v1/assistant/confirm
assistantRouter.post('/confirm', authenticate, confirmLimiter, async (req: AuthRequest, res: Response) => {
  if (!requireAiConsent(req, res)) return;
  const { business_id, draft, locale } = req.body ?? {};
  if (!business_id || typeof business_id !== 'string' || !draft) {
    return res.status(400).json({ success: false, message: 'business_id and draft required' });

// POST /api/v1/assistant/undo — reverse the last Ami job change.
assistantRouter.post('/undo', authenticate, confirmLimiter, async (req: AuthRequest, res: Response) => {
  if (!requireAiConsent(req, res)) return;
  const { business_id, undo, locale } = req.body ?? {};
  if (!business_id || typeof business_id !== 'string' || !undo || typeof undo !== 'object') {
    return res.status(400).json({ success: false, message: 'business_id and undo required' });
  }
  if (!isAssistantEnabled(business_id, req.user?.id)) {
    return res.status(403).json({ success: false, message: 'assistant_not_enabled' });
  }
  try {
    const ctx = await buildContext(req, business_id, locale);
    if (!ctx) return res.status(403).json({ success: false, message: 'Not a member of this business' });
    await undoJobChange(ctx, undo);
    return res.json({ success: true, data: { ok: true } });
  } catch (e) {
    if (e instanceof DraftValidationError) return res.status(400).json({ success: false, message: e.message });
    console.error('[assistant/undo]', e);
    return res.status(500).json({ success: false, message: 'undo_failed' });
  }
});
  }
  if (!isAssistantEnabled(business_id, req.user?.id)) {
    return res.status(403).json({ success: false, message: 'assistant_not_enabled' });
  }
  try {
    const ctx = await buildContext(req, business_id, locale);
    if (!ctx) return res.status(403).json({ success: false, message: 'Not a member of this business' });

    const d = draft as AssistantDraft;
    // Invoice edits are applied by the app (shared invoicing helpers).
    if (['invoice_edit', 'action'].includes((d as { kind?: string }).kind ?? '')) {
      return res.status(400).json({ success: false, message: 'invoice_edit is applied client-side' });
    }
    const { jobId, alreadyExisted, undo } = isJobUpdateDraft(d)
      ? await confirmJobUpdate(ctx, d as JobUpdateDraft)
      : await confirmDraft(ctx, d as JobDraft);
    return res.json({ success: true, data: { job_id: jobId, already_existed: alreadyExisted, undo: alreadyExisted ? undefined : undo } });
  } catch (e) {
    if (e instanceof DraftValidationError) {
      return res.status(400).json({ success: false, message: e.message });
    }
    console.error('[assistant/confirm]', e);
    return res.status(500).json({ success: false, message: 'confirm_failed' });
  }
});
