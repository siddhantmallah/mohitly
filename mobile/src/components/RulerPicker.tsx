import { memo, useCallback, useMemo, useRef, useState } from 'react';
import { FlatList, View, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { C } from '@/theme/tokens';
import { tick } from './Motion';
import { T } from './ui';

const GAP = 12; // px between ticks

/** Horizontal ruler: drag to pick a number. Snaps to each step with a haptic tick, like a
 *  physical dial. `value` sets the starting position; changes come back through onChange. */
export function RulerPicker({ label, value, min, max, step = 1, unit, onChange, majorEvery = 10, format, accent = C.ink, hint }: {
  label: string; value: number; min: number; max: number; step?: number; unit: string;
  onChange: (v: number) => void; majorEvery?: number; format?: (v: number) => string; accent?: string; hint?: string;
}) {
  const count = Math.round((max - min) / step) + 1;
  const ticks = useMemo(() => Array.from({ length: count }, (_, i) => i), [count]);
  const startIndex = Math.max(0, Math.min(count - 1, Math.round((value - min) / step)));
  const [index, setIndex] = useState(startIndex);
  const last = useRef(startIndex);
  const [width, setWidth] = useState(0);

  const show = (i: number) => {
    const v = +(min + i * step).toFixed(2);
    return format ? format(v) : step < 1 ? v.toFixed(1) : String(v);
  };

  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.max(0, Math.min(count - 1, Math.round(e.nativeEvent.contentOffset.x / GAP)));
    if (i !== last.current) {
      last.current = i;
      setIndex(i);
      tick();
      onChange(+(min + i * step).toFixed(2));
    }
  }, [count, min, step, onChange]);

  // Long ticks fall on round values (10, 20, 30…), not on every tenth tick from the minimum.
  const renderItem = useCallback(({ item }: { item: number }) => {
    const n = Math.round(min / step) + item;
    const major = n % majorEvery === 0;
    const v = +(min + item * step).toFixed(2);
    return <Tick major={major} mid={n % (majorEvery / 2) === 0} label={major ? (format ? format(v) : String(Math.round(v * 10) / 10)) : undefined} />;
  }, [majorEvery, min, step, format]);

  return (
    <View style={{ backgroundColor: C.card, borderRadius: 20, paddingTop: 12, paddingBottom: 4, overflow: 'hidden' }}
      accessible accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ text: `${show(index)} ${unit}` }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => {
        const i = Math.max(0, Math.min(count - 1, index + (e.nativeEvent.actionName === 'increment' ? 1 : -1)));
        last.current = i; setIndex(i); onChange(+(min + i * step).toFixed(2));
      }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 16 }}>
        <View style={{ gap: 2 }}>
          <T w="bold" size={12} color={C.muted}>{label}</T>
          {hint ? <T w="semibold" size={11} color={C.muted}>{hint}</T> : null}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
          <T w="extrabold" size={28} color={accent}>{show(index)}</T>
          <T w="bold" size={13} color={C.muted}>{unit}</T>
        </View>
      </View>
      <View style={{ height: 74, marginTop: 4 }} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 && (
          <FlatList
            data={ticks}
            horizontal
            keyExtractor={String}
            renderItem={renderItem}
            getItemLayout={(_, i) => ({ length: GAP, offset: GAP * i, index: i })}
            initialScrollIndex={startIndex}
            contentContainerStyle={{ paddingHorizontal: width / 2 - GAP / 2 }}
            showsHorizontalScrollIndicator={false}
            snapToInterval={GAP}
            decelerationRate="fast"
            onScroll={onScroll}
            scrollEventThrottle={16}
            initialNumToRender={Math.ceil(width / GAP) + 10}
            windowSize={7}
          />
        )}
        {/* centre marker */}
        <View pointerEvents="none" style={{ position: 'absolute', left: width / 2 - 1.5, top: 0, width: 3, height: 40, borderRadius: 2, backgroundColor: accent }} />
        {/* fade the edges */}
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 28, backgroundColor: C.card, opacity: 0.7 }} />
        <View pointerEvents="none" style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: 28, backgroundColor: C.card, opacity: 0.7 }} />
      </View>
    </View>
  );
}

const Tick = memo(function Tick({ major, mid, label }: { major: boolean; mid: boolean; label?: string }) {
  return (
    <View style={{ width: GAP, alignItems: 'center', overflow: 'visible' }}>
      <View style={{ width: major ? 2 : 1.5, height: major ? 30 : mid ? 22 : 13, borderRadius: 1, backgroundColor: major ? C.ink : C.navIdle, marginTop: 6 }} />
      {label != null && (
        <T w="bold" size={11} color={C.muted} numberOfLines={1} style={{ position: 'absolute', top: 42, width: 64, maxWidth: 64, left: GAP / 2 - 32, textAlign: 'center' }}>{label}</T>
      )}
    </View>
  );
});
