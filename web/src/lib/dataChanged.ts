'use client';

// "Something was saved" signal for the web split view: the detail page on the
// right writes through the shared Supabase client, and the list on the left
// (kept mounted by SplitSection) refreshes when a table it shows changes.
// Fired from the client's fetch wrapper (lib/supabase.ts) after any successful
// REST write; RPCs are skipped (most are reads sent as POST).

import { useEffect, useRef } from 'react';

const EVENT = 'amixos:data-changed';

export function notifyingFetch(inner: typeof fetch): typeof fetch {
  return async (input, init) => {
    const res = await inner(input, init);
    const method = (init?.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase();
    if (res.ok && method !== 'GET' && method !== 'HEAD' && typeof window !== 'undefined') {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      const table = /\/rest\/v1\/([^/?]+)/.exec(url)?.[1];
      if (table && table !== 'rpc') window.dispatchEvent(new CustomEvent(EVENT, { detail: table }));
    }
    return res;
  };
}

/** Calls `onChange` (debounced) when a write hits a table starting with one of
 *  `prefixes` ('jobs', 'job_' …). Only while `enabled`. */
export function useDataChanged(prefixes: string[], onChange: () => void, enabled: boolean) {
  const cb = useRef(onChange);
  cb.current = onChange;
  const key = prefixes.join(',');
  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const on = (e: Event) => {
      const table = String((e as CustomEvent).detail ?? '');
      if (!key.split(',').some(p => table.startsWith(p))) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => cb.current(), 400);
    };
    window.addEventListener(EVENT, on);
    return () => { window.removeEventListener(EVENT, on); if (timer) clearTimeout(timer); };
  }, [key, enabled]);
}
