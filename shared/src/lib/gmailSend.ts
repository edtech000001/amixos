// Send invoices / proposals / reminders from the user's own Gmail (migration
// 286, API POST /google-sync/send-email). Platform-agnostic: each app passes
// its getApiBaseUrl / getJwt, and mounts one preview host (web
// components/EmailPreviewHost, mobile components/EmailPreviewHost) that shows
// the editable preview and performs the send.
//
// Call sites use trySendViaGmail():
//   'sent'    → Gmail sent it: run the usual post-send step (status / reminder log)
//   'mailapp' → not connected, or the user chose their mail app: old path
//   'cancel'  → closed the preview: do nothing

export interface ApiEnv { apiBaseUrl: string; getJwt: () => Promise<string> }
export interface GmailSender { connected: boolean; gmailSend: boolean; reconnect: boolean; googleEmail: string | null }
export type GmailSendError = 'gmail_not_connected' | 'reconnect_required' | 'pdf_failed' | 'send_failed';

const cache = new Map<string, { at: number; v: GmailSender | null }>();

/** Connection state for `businessId` (cached 60 s). null on network error. */
export async function fetchGmailSender(env: ApiEnv, businessId: string, fresh = false): Promise<GmailSender | null> {
  const hit = cache.get(businessId);
  if (!fresh && hit && Date.now() - hit.at < 60_000) return hit.v;
  try {
    const res = await fetch(`${env.apiBaseUrl}/api/v1/google-sync/status?business_id=${businessId}`, {
      headers: { Authorization: `Bearer ${await env.getJwt()}` },
    });
    const d = res.ok ? (await res.json())?.data : null;
    // Business sending account (migration 287) wins: everyone who may send
    // uses the owner-set business Gmail instead of their own.
    const bs = d?.businessSender as { email: string | null; ok: boolean } | null | undefined;
    const v: GmailSender | null = d ? {
      connected: !!d.connected,
      gmailSend: bs ? !!bs.ok : !!d.connected && d.enabled !== false && !!d.gmailSend,
      reconnect: !!d.connected && d.enabled === false,
      googleEmail: bs ? bs.email : d.googleEmail ?? null,
    } : null;
    cache.set(businessId, { at: Date.now(), v });
    return v;
  } catch {
    return null;
  }
}

/** After connect / disconnect in Settings. */
export function invalidateGmailSender(businessId?: string) {
  if (businessId) cache.delete(businessId); else cache.clear();
}

export async function sendViaGmail(env: ApiEnv, payload: {
  businessId: string; to: string[]; cc: string[]; subject: string; body: string;
  attachment?: { filename: string; html: string } | null;
}): Promise<{ ok: true } | { ok: false; error: GmailSendError }> {
  try {
    const res = await fetch(`${env.apiBaseUrl}/api/v1/google-sync/send-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await env.getJwt()}` },
      body: JSON.stringify({
        business_id: payload.businessId, to: payload.to, cc: payload.cc,
        subject: payload.subject, body: payload.body, attachment: payload.attachment ?? undefined,
      }),
    });
    if (res.ok) return { ok: true };
    const msg = (await res.json().catch(() => null))?.message as string | undefined;
    const known: GmailSendError[] = ['gmail_not_connected', 'reconnect_required', 'pdf_failed'];
    if (msg === 'gmail_not_connected' || msg === 'reconnect_required') invalidateGmailSender(payload.businessId);
    return { ok: false, error: known.includes(msg as GmailSendError) ? (msg as GmailSendError) : 'send_failed' };
  } catch {
    return { ok: false, error: 'send_failed' };
  }
}

// ── Preview bus (same shape as ui/confirmBus) ───────────────────────────────

export interface EmailEdit { to: string[]; cc: string[]; subject: string; body: string }
export interface EmailPreviewRequest extends EmailEdit {
  from: string;
  attachmentName: string | null;
  send: (edit: EmailEdit) => Promise<{ ok: true } | { ok: false; error: GmailSendError }>;
}
export type EmailPreviewResult = 'sent' | 'mailapp' | 'cancel';

let host: ((req: EmailPreviewRequest) => Promise<EmailPreviewResult>) | null = null;

export function registerEmailPreviewHost(fn: (req: EmailPreviewRequest) => Promise<EmailPreviewResult>): () => void {
  host = fn;
  return () => { if (host === fn) host = null; };
}

/**
 * The one entry point for send buttons. Not connected (or no host mounted) →
 * 'mailapp' without showing anything, so the old flow runs untouched.
 * The attachment HTML is built lazily, only when actually sending.
 */
export async function trySendViaGmail(env: ApiEnv, opts: {
  businessId: string; to: string[]; cc: string[]; subject: string; body: string;
  attachment?: { filename: string; html: () => string } | null;
}): Promise<EmailPreviewResult> {
  if (!host) return 'mailapp';
  const sender = await fetchGmailSender(env, opts.businessId);
  if (!sender?.gmailSend || !sender.googleEmail) return 'mailapp';
  const att = opts.attachment ?? null;
  const name = att ? (att.filename.toLowerCase().endsWith('.pdf') ? att.filename : `${att.filename}.pdf`) : null;
  return host({
    to: opts.to, cc: opts.cc, subject: opts.subject, body: opts.body,
    from: sender.googleEmail,
    attachmentName: name,
    send: edit => sendViaGmail(env, { businessId: opts.businessId, ...edit, attachment: att && name ? { filename: name, html: att.html() } : null }),
  });
}

/** Simple address check for the preview's recipient chips. */
export const isEmailAddress = (s: string) => /^[^\s@,;<>"()]+@[^\s@,;<>"()]+\.[^\s@,;<>"()]+$/.test(s.trim());
