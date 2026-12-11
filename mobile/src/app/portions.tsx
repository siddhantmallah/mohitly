import { router } from 'expo-router';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';
import { Backdrop } from '@/components/Art';
import { Appear } from '@/components/Motion';
import { Card, IconButton, Label, T } from '@/components/ui';
import { MEASURES, type Measure } from '@/lib/portions';
import { C, isDark } from '@/theme/tokens';

/** What each household measure looks like, with grams and an example. */
export default function Portions() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Backdrop variant="diary" width={width} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 24, gap: 12, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconButton name="back" label="Back" onPress={() => router.back()} />
          <View style={{ flex: 1 }}><Label>Katori guide</Label><T w="extrabold" size={26}>Portion sizes</T></View>
        </View>
        <Appear index={0}>
          <Card tone="ink" style={{ gap: 6, padding: 18 }}>
            <T w="extrabold" size={16} color="#fff">Portions are where most counts go wrong</T>
            <T size={12} color="#C9CDD2" style={{ lineHeight: 18 }}>
              A photo can’t tell how deep a katori is. After a snap, tap ½, 1 or 2 katori under each dish so the count matches your plate.
            </T>
          </Card>
        </Appear>
        {MEASURES.map((m, i) => (
          <Appear key={m.id} index={i + 1}>
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <View style={{ width: 84, height: 70, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg, borderRadius: 16 }}>
                <MeasureArt id={m.id} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
                  <T w="extrabold" size={15} style={{ flexShrink: 1 }}>{m.name}</T>
                  <T w="extrabold" size={14} color={C.limeEdge}>≈ {m.grams} g</T>
                </View>
                <T w="semibold" size={11} color={C.muted}>{m.size}</T>
                <T size={12} style={{ lineHeight: 17 }}>{m.note}</T>
              </View>
            </Card>
          </Appear>
        ))}
        <T size={11} color={C.muted} style={{ lineHeight: 16, paddingHorizontal: 4 }}>
          Weights are for cooked food. Thick dal and paneer curries weigh a little more per katori; rice and poha a little less.
        </T>
      </ScrollView>
    </View>
  );
}

/** Small drawings of each measure. */
export function MeasureArt({ id, size = 64 }: { id: Measure['id']; size?: number }) {
  const ink = isDark() ? '#C9CDD2' : '#3A3F47';
  const steel = isDark() ? '#5B616B' : '#C9CED6';
  const food = { katori: '#F2B33D', rice: '#F4F1E8', ladle: '#E89B3C', glass: '#F7F3E3', palm: '#F3E3C3', roti: '#E2B878' } as Record<string, string>;
  return (
    <Svg width={size} height={size * 0.8} viewBox="0 0 80 64">
      {id === 'katori' || id === 'rice' ? (
        <G>
          <Ellipse cx={40} cy={26} rx={28} ry={8} fill={food[id]} stroke={ink} strokeWidth={1.5} />
          <Path d="M12 26 Q14 52 40 52 Q66 52 68 26" fill={steel} stroke={ink} strokeWidth={1.5} />
          <Ellipse cx={40} cy={55} rx={12} ry={3} fill={steel} stroke={ink} strokeWidth={1.2} />
          {id === 'rice' && [30, 38, 46, 34, 44].map((x, k) => <Ellipse key={k} cx={x} cy={24 + (k % 2) * 3} rx={2.2} ry={1} fill="#fff" stroke={ink} strokeWidth={0.5} />)}
        </G>
      ) : id === 'roti' ? (
        <G>
          <Ellipse cx={40} cy={34} rx={32} ry={20} fill={food.roti} stroke={ink} strokeWidth={1.5} />
          {[[30, 28], [48, 30], [38, 40], [54, 40], [26, 38]].map(([x, y], k) => <Circle key={k} cx={x} cy={y} r={2.5} fill="#B5813F" opacity={0.7} />)}
          <Line x1={8} x2={72} y1={60} y2={60} stroke={ink} strokeWidth={1} strokeDasharray={[3, 2]} />
        </G>
      ) : id === 'ladle' ? (
        <G>
          <Path d="M10 10 L44 34" stroke={ink} strokeWidth={4} strokeLinecap="round" />
          <Path d="M40 34 Q42 54 56 54 Q70 54 72 34 Z" fill={steel} stroke={ink} strokeWidth={1.5} />
          <Ellipse cx={56} cy={34} rx={16} ry={4} fill={food.ladle} stroke={ink} strokeWidth={1.2} />
        </G>
      ) : id === 'glass' ? (
        <G>
          <Path d="M26 6 L54 6 L50 58 L30 58 Z" fill="none" stroke={ink} strokeWidth={1.5} />
          <Path d="M27.2 20 L52.8 20 L50 58 L30 58 Z" fill={food.glass} stroke="none" opacity={0.9} />
          <Path d="M26 6 L54 6 L50 58 L30 58 Z" fill="none" stroke={ink} strokeWidth={1.5} />
        </G>
      ) : id === 'palm' ? (
        <G>
          <Rect x={22} y={16} width={36} height={42} rx={12} fill={food.palm} stroke={ink} strokeWidth={1.5} />
          {[24, 32, 40, 48].map((x) => <Rect key={x} x={x} y={2} width={7} height={18} rx={3.5} fill={food.palm} stroke={ink} strokeWidth={1.2} />)}
          <Rect x={28} y={28} width={24} height={16} rx={3} fill="#FFF7E8" stroke={ink} strokeWidth={1} />
        </G>
      ) : (
        <G>
          <Path d={id === 'tbsp' ? 'M8 34 L40 34' : 'M14 34 L42 34'} stroke={ink} strokeWidth={4} strokeLinecap="round" />
          <Ellipse cx={id === 'tbsp' ? 56 : 54} cy={34} rx={id === 'tbsp' ? 16 : 11} ry={id === 'tbsp' ? 10 : 7} fill={steel} stroke={ink} strokeWidth={1.5} />
          <Ellipse cx={id === 'tbsp' ? 56 : 54} cy={33} rx={id === 'tbsp' ? 11 : 7} ry={id === 'tbsp' ? 6 : 4} fill={id === 'tbsp' ? '#F2C94C' : '#FFFFFF'} />
        </G>
      )}
    </Svg>
  );
}
