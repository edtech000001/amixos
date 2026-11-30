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

import { useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';

/** Window width from which a detail route shows the list beside it. */
const SPLIT_MIN_WIDTH = 1280;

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

/** The detail id in the current URL under `base`, or null (list / new / other routes). */
export function useSplitDetailId(base: string, nonDetail: string[] = ['nuevo', 'nueva']): string | null {
  const pathname = usePathname() ?? '';
  if (!pathname.startsWith(`${base}/`)) return null;
  const rest = pathname.slice(base.length + 1).split('/').filter(Boolean);
  return rest.length === 1 && !nonDetail.includes(rest[0]) ? rest[0] : null;
}

export function SplitSection({ base, list, children }: { base: string; list: ReactNode; children: ReactNode }) {
  const pathname = usePathname() ?? '';
  const wide = useWide();
  const detailId = useSplitDetailId(base);
  const isList = pathname === base || pathname === `${base}/`;
  const split = wide && !!detailId;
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
      {isList ? null : <div className={split ? 'flex-1 min-w-0 [container-type:inline-size]' : '[container-type:inline-size]'}>{children}</div>}
    </div>
  );
}
