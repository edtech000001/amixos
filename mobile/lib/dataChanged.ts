// "Ami changed data" signal for mobile: Ami's chat is a modal, so the screen
// behind it keeps focus and its useFocusEffect reloads never run after Ami
// saves. Fired by the assistant (components/assistant/useAssistant.ts);
// split-view lists and the open job / invoice / client pane reload on it.
// (The panes' own writes already refresh the list via their onChanged props.)

import { useEffect, useRef } from 'react';
import { DeviceEventEmitter } from 'react-native';

const EVENT = 'amixos:ami-changed';

export function notifyDataChanged() {
  DeviceEventEmitter.emit(EVENT);
}

/** Calls `onChange` (debounced) after Ami saved or undid something. */
export function useDataChanged(onChange: () => void, enabled = true) {
  const cb = useRef(onChange);
  cb.current = onChange;
  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const sub = DeviceEventEmitter.addListener(EVENT, () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => cb.current(), 400);
    });
    return () => { sub.remove(); if (timer) clearTimeout(timer); };
  }, [enabled]);
}
