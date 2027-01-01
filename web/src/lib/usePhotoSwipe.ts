'use client';

// Photo viewers: two-finger trackpad swipe (horizontal wheel) and ← / → keys
// step to the previous / next photo. Returns a wheel handler that reports
// whether it used the event, so the caller's wheel-zoom handles the rest.

import { useEffect, useRef } from 'react';

const SWIPE_PX = 60;     // horizontal travel that counts as one swipe
const COOLDOWN_MS = 500; // trackpad momentum keeps firing after the fingers lift

export function usePhotoSwipe(active: boolean, zoomed: boolean, go: (delta: number) => void) {
  const goRef = useRef(go);
  goRef.current = go;
  const acc = useRef(0);
  const lockUntil = useRef(0);

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') goRef.current(-1);
      else if (e.key === 'ArrowRight') goRef.current(1);
    };
    document.addEventListener('keydown', onKey);
    // Chrome/Safari on macOS treat a horizontal two-finger swipe as Back/Forward —
    // switch that off while the viewer is open so the swipe only changes photos.
    const root = document.documentElement;
    const prev = root.style.overscrollBehaviorX;
    root.style.overscrollBehaviorX = 'none';
    return () => {
      document.removeEventListener('keydown', onKey);
      root.style.overscrollBehaviorX = prev;
    };
  }, [active]);

  return (e: { deltaX: number; deltaY: number; ctrlKey: boolean }): boolean => {
    // Zoomed (dragging pans), pinch (ctrlKey) or mostly-vertical: not a swipe.
    if (zoomed || e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) { acc.current = 0; return false; }
    const now = Date.now();
    if (now < lockUntil.current) return true;
    acc.current += e.deltaX;
    if (Math.abs(acc.current) >= SWIPE_PX) {
      goRef.current(acc.current > 0 ? 1 : -1);
      acc.current = 0;
      lockUntil.current = now + COOLDOWN_MS;
    }
    return true;
  };
}
