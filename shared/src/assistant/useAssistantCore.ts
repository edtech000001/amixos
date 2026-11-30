import { useCallback, useRef, useState } from 'react';
import type {
  AssistantChatMessage,
  AssistantChatResponse,
  AssistantClientAction,
  AssistantConfirmResponse,
  AssistantDraft,
} from './types';
import { isActionDraft, isInvoiceEditDraft } from './types';
import { applyInvoiceEdit } from './applyInvoiceEdit';
import { applyAction, type AssistantLocalEnv } from './applyAction';

// Platform-agnostic state machine for the Ami chat. Each platform injects a
// fetchJson built from its own getApiBaseUrl()/getJwt() helpers; this hook
// owns the transcript, the pending draft, and the send/confirm flows.

export interface AssistantFetcher {
  /** POST {path} with a JSON body; resolves the `data` payload or throws. */
  post: <T>(path: string, body: unknown) => Promise<T>;
}

export interface AssistantBubble extends AssistantChatMessage {
  /** Local-only id for list keys. */
  id: string;
  /** Attach the draft card to the assistant bubble that produced it. */
  draft?: AssistantDraft | null;
  /** Set on the bubble whose draft was confirmed. */
  createdJobId?: string;
}

let bubbleSeq = 0;
const nextId = () => `b${++bubbleSeq}`;

// Keep the wire transcript bounded — the server also enforces this.
const MAX_WIRE_MESSAGES = 20;

export function useAssistantCore(
  businessId: string | null,
  fetcher: AssistantFetcher,
  /** Platform handler for "open this screen" replies. */
  onNavigate?: (a: Extract<AssistantClientAction, { type: 'navigate' }>) => void,
  /** Platform env — invoice edits and actions are applied locally with the
   *  shared helpers (same code paths as the app's own screens). */
  local?: AssistantLocalEnv & { messages: { undone: string; nothingToUndo: string } },
  /** Called after Ami saved or undid something, so open screens can refresh. */
  onDataChanged?: () => void,
) {
  const [bubbles, setBubbles] = useState<AssistantBubble[]>([]);
  const [pendingDraft, setPendingDraft] = useState<AssistantDraft | null>(null);
  const [sending, setSending] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState(false);
  // Guard against out-of-order responses if the user fires twice quickly.
  const seqRef = useRef(0);
  const onNavigateRef = useRef(onNavigate);
  onNavigateRef.current = onNavigate;
  const onDataChangedRef = useRef(onDataChanged);
  onDataChangedRef.current = onDataChanged;
  const confirmingRef = useRef(false);
  // How to reverse the last change applied in this conversation.
  const undoRef = useRef<(() => Promise<void>) | null>(null);

  // Press Confirmar on `draft` — the card button and a spoken "sí, confírmalo"
  // (client_action confirm) share this exact path.
  const confirmDraft = useCallback(async (draft: AssistantDraft): Promise<string | null> => {
    if (!businessId || confirmingRef.current) return null;
    confirmingRef.current = true;
    setConfirming(true);
    setError(false);
    try {
      let data: AssistantConfirmResponse;
      if (isInvoiceEditDraft(draft) || isActionDraft(draft)) {
        if (!local) throw new Error('local_apply_unsupported');
        if (isInvoiceEditDraft(draft)) {
          undoRef.current = (await applyInvoiceEdit(local.supabase, draft)) ?? null;
          data = { job_id: draft.invoice_id, already_existed: false };
        } else {
          const done = await applyAction(local, draft);
          undoRef.current = done.undo ?? null;
          data = { job_id: done.id, already_existed: false };
        }
      } else {
        data = await fetcher.post<AssistantConfirmResponse>('/api/v1/assistant/confirm', {
          business_id: businessId,
          draft,
        });
        const snap = data.undo;
        undoRef.current = snap
          ? async () => { await fetcher.post('/api/v1/assistant/undo', { business_id: businessId, undo: snap }); }
          : null;
      }
      // Mark the bubble that carried this draft as created + clear the draft.
      setBubbles(prev =>
        prev.map(b =>
          b.draft?.job_id === draft.job_id ? { ...b, createdJobId: data.job_id } : b,
        ),
      );
      setPendingDraft(null);
      onDataChangedRef.current?.();
      return data.job_id;
    } catch (e) {
      // Server-side validation (e.g. required fields the draft is missing)
      // comes back as a human-readable message — say it as Ami instead of
      // the generic error row. Machine codes / network errors stay generic.
      const msg = e instanceof Error ? e.message : '';
      if (msg && msg.includes(' ') && !/^HTTP \d+/.test(msg)) {
        setBubbles(prev => [...prev, { id: nextId(), role: 'assistant', content: msg }]);
      } else {
        setError(true);
      }
      return null;
    } finally {
      confirmingRef.current = false;
      setConfirming(false);
    }
  }, [businessId, fetcher, local]);

  // "Deshaz eso" — runs once; a second undo has nothing left to reverse.
  const undoLast = useCallback(async () => {
    const run = undoRef.current;
    undoRef.current = null;
    const say = (content: string) => setBubbles(prev => [...prev, { id: nextId(), role: 'assistant', content }]);
    if (!run) { say(local?.messages.nothingToUndo ?? 'Nada que deshacer.'); return; }
    try {
      await run();
      onDataChangedRef.current?.();
      say(local?.messages.undone ?? 'Listo, lo deshice.');
    } catch (e) {
      const msg = e instanceof Error ? e.message : '';
      if (msg && msg.includes(' ')) say(msg); else setError(true);
    }
  }, [local]);

  // Core send: appends a user turn onto `base`, POSTs the transcript, appends
  // the reply. Shared by send() (base = full transcript) and editAndResend()
  // (base = transcript truncated before the edited turn).
  const runChat = useCallback(async (
    base: AssistantBubble[],
    text: string,
    draftForBody: AssistantDraft | null,
    voice = false,
  ): Promise<string | null> => {
    const trimmed = text.trim();
    if (!trimmed || !businessId) return null;
    const mySeq = ++seqRef.current;
    setError(false);
    const userBubble: AssistantBubble = { id: nextId(), role: 'user', content: trimmed };
    setBubbles([...base, userBubble]);
    setSending(true);
    try {
      const wire: AssistantChatMessage[] = [...base, userBubble]
        .map(({ role, content }) => ({ role, content }))
        .slice(-MAX_WIRE_MESSAGES);
      const data = await fetcher.post<AssistantChatResponse>('/api/v1/assistant/chat', {
        business_id: businessId,
        messages: wire,
        pending_draft: draftForBody,
        // Hands-free call turn: the API answers with lower effort (faster).
        voice,
      });
      if (mySeq !== seqRef.current) return null; // superseded
      setBubbles(prev => [
        ...prev,
        { id: nextId(), role: 'assistant', content: data.reply, draft: data.pending_draft ?? null },
      ]);
      setPendingDraft(data.pending_draft ?? null);
      const action = data.client_action;
      if (action?.type === 'confirm' && draftForBody && data.pending_draft?.job_id === draftForBody.job_id) {
        void confirmDraft(draftForBody);
      } else if (action?.type === 'undo') {
        void undoLast();
      } else if (action?.type === 'navigate') {
        onNavigateRef.current?.(action);
      }
      return data.reply;
    } catch {
      if (mySeq !== seqRef.current) return null;
      setError(true);
      return null;
    } finally {
      if (mySeq === seqRef.current) setSending(false);
    }
  }, [businessId, fetcher, confirmDraft, undoLast]);

  /** Sends a user message; resolves the assistant's reply text (null on error/superseded). */
  const send = useCallback(async (text: string, opts?: { voice?: boolean }): Promise<string | null> => {
    if (sending) return null;
    return runChat(bubbles, text, pendingDraft, !!opts?.voice);
  }, [bubbles, pendingDraft, sending, runChat]);

  /** Edit an earlier user message: drop it and everything after, then resend
   *  the new text from that point (like editing a turn in ChatGPT/Claude). */
  const editAndResend = useCallback(async (bubbleId: string, newText: string): Promise<string | null> => {
    if (sending) return null;
    const idx = bubbles.findIndex(b => b.id === bubbleId && b.role === 'user');
    if (idx < 0) return null;
    // Any draft was produced by a turn we're discarding — invalidate it.
    setPendingDraft(null);
    return runChat(bubbles.slice(0, idx), newText, null);
  }, [bubbles, sending, runChat]);

  const confirm = useCallback(async (): Promise<string | null> => {
    if (!pendingDraft) return null;
    return confirmDraft(pendingDraft);
  }, [pendingDraft, confirmDraft]);

  const reset = useCallback(() => {
    seqRef.current++;
    setBubbles([]);
    setPendingDraft(null);
    setSending(false);
    setConfirming(false);
    setError(false);
  }, []);

  return { bubbles, pendingDraft, sending, confirming, error, send, editAndResend, confirm, reset };
}
