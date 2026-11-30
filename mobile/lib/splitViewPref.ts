// "Split view" personal preference for wide screens (iPad, unfolded Duo) —
// on by default; Settings → Account turns it off. Saved on the device and
// shared live with every screen through useSplitView (components/SplitView).

import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'amixos.splitView';
let current = true;
let loaded = false;
const listeners = new Set<(v: boolean) => void>();

function load() {
  if (loaded) return;
  loaded = true;
  void AsyncStorage.getItem(KEY).then(v => {
    if (v === '0') { current = false; listeners.forEach(l => l(false)); }
  }).catch(() => {});
}

export function setSplitViewPref(on: boolean) {
  current = on;
  listeners.forEach(l => l(on));
  void AsyncStorage.setItem(KEY, on ? '1' : '0').catch(() => {});
}

export function useSplitViewPref(): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState(current);
  useEffect(() => {
    load();
    listeners.add(setOn);
    setOn(current);
    return () => { listeners.delete(setOn); };
  }, []);
  return [on, setSplitViewPref];
}
