'use client';

// Web split view for list sections (jobs, invoices, clients, employees) — the
// iPad / Duo SplitView on mobile (mobile/components/SplitView.tsx), for wide
// windows. Rendered by each section's layout.tsx so the LIST stays mounted
// while rows are opened: on a wide window a detail route shows the list as a
// compact column on the left and the detail page on the right (the URL still
// changes, so links and Back keep working). Narrow windows: unchanged — the
// list on the list route, the detail page alone on its route.
// List screens use the c-md:/c-lg: container variants (tailwind.config.ts) so
// their columns follow the column's width rather than the window's.
// Personal opt-out: Settings → Account → "Split view" (useSplitViewPref). The
// expand button on the pane's edge opens one item full page; the button at the
// same spot there goes back.

import { useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { Maximize2, Columns2 } from 'lucide-react';
import { useLang } from '@/i18n/LangProvider';

/** Window width from which a detail route shows the list beside it. */
const SPLIT_MIN_WIDTH = 1280;
const PREF_KEY = 'amixos.splitView';
const PREF_EVENT = 'amixos:split-view-pref';

export function useWide(minWidth = SPLIT_MIN_WIDTH): boolean {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(`(min-width: ${minWidth}px)`);
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [minWidth]);
  return wide;
}

/** "Split view" personal preference — on by default, remembered per browser.
 *  Changing it in Settings updates any open SplitSection immediately. */
export function useSplitViewPref(): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const read = () => { try { setOn(window.localStorage.getItem(PREF_KEY) !== '0'); } catch { /* private mode */ } };
    read();
    window.addEventListener(PREF_EVENT, read);
    return () => window.removeEventListener(PREF_EVENT, read);
  }, []);
  const set = (v: boolean) => {
    try { window.localStorage.setItem(PREF_KEY, v ? '1' : '0'); } catch { /* private mode */ }
    setOn(v);
    window.dispatchEvent(new Event(PREF_EVENT));
  };
  return [on, set];
}

/** The detail id in the current URL under `base`, or null (list / new / other routes). */
export function useSplitDetailId(base: string, nonDetail: string[] = ['nuevo', 'nueva']): string | null {
  const pathname = usePathname() ?? '';
  if (!pathname.startsWith(`${base}/`)) return null;
  const rest = pathname.slice(base.length + 1).split('/').filter(Boolean);
  return rest.length === 1 && !nonDetail.includes(rest[0]) ? rest[0] : null;
}

export function SplitSection({ base, list, children }: { base: string; list: ReactNode; children: ReactNode }) {
  const pathname = usePathname() ?? '';
  const { t } = useLang();
  const td = t.dashboard.settings.display;
  const wide = useWide();
  const [prefOn] = useSplitViewPref();
  const detailId = useSplitDetailId(base);
  // "Open full page" for the item being viewed; back on the list it resets.
  const [fullPage, setFullPage] = useState(false);
  useEffect(() => { if (!detailId) setFullPage(false); }, [detailId]);
  // Right after expanding, flash the pull-tab so people see how to get the list back.
  const [hintTab, setHintTab] = useState(false);
  useEffect(() => {
    if (!hintTab) return;
    const t = setTimeout(() => setHintTab(false), 2200);
    return () => clearTimeout(t);
  }, [hintTab]);
  const isList = pathname === base || pathname === `${base}/`;
  const canSplit = wide && prefOn && !!detailId;
  const split = canSplit && !fullPage;
  const edgeBtn = 'absolute z-20 w-7 h-7 rounded-full border border-border bg-card shadow-sm flex items-center justify-center text-muted hover:text-ink hover:bg-surface transition-colors';
  return (
    <div className={split ? 'flex items-start' : ''}>
      {isList || split ? (
        // Same position in both modes, so opening a row never remounts the list.
        <div className={split
          ? 'w-[400px] shrink-0 sticky top-0 h-[100dvh] overflow-y-auto border-r border-border-soft [container-type:inline-size]'
          : '[container-type:inline-size]'}>
          {list}
        </div>
      ) : null}
      {/* Container too: detail headers fit their buttons to the PANE's width
          (c-lg: labels; narrower: icon-only), not the window's. */}
      {isList ? null : (
        <div className={`relative ${split ? 'flex-1 min-w-0 [container-type:inline-size]' : '[container-type:inline-size]'}`}>
          {/* Zero-height sticky rail: keeps the button at the middle of the
              screen on the divider while the detail scrolls. */}
          {split || (canSplit && fullPage) ? (
            <div className="sticky top-[50vh] h-0 z-20">
              {split ? (
                <button type="button" onClick={() => { setFullPage(true); setHintTab(true); }} title={td.expand} aria-label={td.expand}
                  className={`${edgeBtn} -left-3.5 -translate-y-1/2`}>
                  <Maximize2 size={13} />
                </button>
              ) : (
                // A pull-tab on the sidebar's edge: a round button overlapped the sidebar's
                // nav or touched the detail cards (the gutter is only ~32px).
                <button type="button" onClick={() => setFullPage(false)} title={td.backToSplit} aria-label={td.backToSplit}
                  className={`absolute z-20 left-0 -translate-y-1/2 h-12 rounded-r-xl border border-l-0 shadow-sm flex items-center justify-center transition-all duration-300 ${hintTab
                    ? 'w-7 bg-primary border-primary text-white ring-4 ring-primary/30 animate-pulse'
                    : 'w-5 bg-card border-border text-muted hover:text-ink hover:bg-surface hover:w-6'}`}>
                  <Columns2 size={12} />
                </button>
              )}
            </div>
          ) : null}
          {children}
        </div>
      )}
    </div>
  );
}
