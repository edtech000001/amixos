import { useEffect, type ReactNode } from 'react';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

// Pinch / pan / double-tap zoom for full-screen photo viewers.
//
// Replaces ScrollView's native zoom (maximumZoomScale): on the New Architecture
// any re-render while zoomed (signed-URL refresh, rotate, image load) re-applied
// the content frame on top of UIScrollView's zoom transform — the photo jumped
// to the bottom-right and panning became useless.
//
// At scale 1 the pan FAILS immediately so a horizontal swipe reaches the paging
// FlatList; parents should disable their list scroll while `onZoomChange(true)`.

const MAX = 4;
const DOUBLE_TAP = 2.5;

export function ZoomableView({ width, height, active = true, onZoomChange, children }: {
  width: number;
  height: number;
  /** false = page is off-screen: snap back to fit. */
  active?: boolean;
  onZoomChange?: (zoomed: boolean) => void;
  children: ReactNode;
}) {
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const savedTx = useSharedValue(0);
  const savedTy = useSharedValue(0);

  const notify = (z: boolean) => onZoomChange?.(z);

  const clampT = (v: number, s: number, size: number) => {
    'worklet';
    const max = (size * (s - 1)) / 2;
    return Math.min(max, Math.max(-max, v));
  };

  const settle = (s: number, animate: boolean) => {
    'worklet';
    const next = s < 1.01 ? 1 : Math.min(s, MAX);
    const nx = clampT(tx.value, next, width);
    const ny = clampT(ty.value, next, height);
    scale.value = animate ? withTiming(next) : next;
    tx.value = animate ? withTiming(nx) : nx;
    ty.value = animate ? withTiming(ny) : ny;
    savedScale.value = next;
    savedTx.value = nx;
    savedTy.value = ny;
    runOnJS(notify)(next > 1);
  };

  useEffect(() => {
    if (active) return;
    scale.value = 1; tx.value = 0; ty.value = 0;
    savedScale.value = 1; savedTx.value = 0; savedTy.value = 0;
  }, [active]);

  const pinch = Gesture.Pinch()
    .onUpdate((e) => {
      scale.value = Math.min(MAX, Math.max(0.8, savedScale.value * e.scale));
    })
    .onEnd(() => settle(scale.value, true));

  const pan = Gesture.Pan()
    .manualActivation(true)
    .onTouchesMove((_e, state) => {
      if (savedScale.value > 1) state.activate();
      else state.fail();
    })
    .onUpdate((e) => {
      tx.value = clampT(savedTx.value + e.translationX, scale.value, width);
      ty.value = clampT(savedTy.value + e.translationY, scale.value, height);
    })
    .onEnd(() => {
      savedTx.value = tx.value;
      savedTy.value = ty.value;
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      tx.value = 0; ty.value = 0;
      settle(savedScale.value > 1 ? 1 : DOUBLE_TAP, true);
    });

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: scale.value }] as const,
  }));

  return (
    <GestureDetector gesture={Gesture.Race(doubleTap, Gesture.Simultaneous(pinch, pan))}>
      <Animated.View style={[{ width, height, alignItems: 'center', justifyContent: 'center' }, style]}>
        {children}
      </Animated.View>
    </GestureDetector>
  );
}
