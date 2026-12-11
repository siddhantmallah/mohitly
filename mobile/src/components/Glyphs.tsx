// Two-tone vector icons: a solid outline plus a soft tinted fill. Used for navigation, meals,
// reports and vitals so the app has one consistent look instead of emoji.
import { View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { C } from '@/theme/tokens';

export type GlyphName =
  | 'today' | 'diary' | 'vitals' | 'devices' | 'lens'
  | 'steps' | 'moon' | 'drop' | 'heart' | 'pulse' | 'lungs' | 'sugar' | 'scale' | 'flame' | 'bp' | 'bars' | 'calendar' | 'trend';

/** One icon. `fill` tints the inner areas; `active` fills them solid (for the selected tab). */
export function Glyph({ name, size = 24, color = C.ink, fill, active }: { name: GlyphName; size?: number; color?: string; fill?: string; active?: boolean }) {
  const f = active ? color : fill ?? color;
  const fo = active ? 1 : fill ? 1 : 0.16;
  const sw = 1.9;
  const p = { stroke: color, strokeWidth: sw, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  const soft = { fill: f, fillOpacity: fo, stroke: 'none' };
  const cut = active ? '#D6F35B' : color; // details drawn over a solid fill
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'today' && (
        <G>
          <Path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z" {...soft} />
          <Path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z" {...p} />
          <Path d="M10 20.5v-4.5a2 2 0 0 1 4 0v4.5" {...p} stroke={cut} />
        </G>
      )}
      {name === 'diary' && (
        <G>
          <Path d="M3.5 11h17a8.5 8.5 0 0 1-17 0z" {...soft} />
          <Path d="M3.5 11h17a8.5 8.5 0 0 1-17 0z" {...p} />
          <Path d="M8.5 20.5h7" {...p} />
          <Path d="M9 7.5c0-1.2 1.2-1.3 1.2-2.6M13 7.5c0-1.2 1.2-1.3 1.2-2.6" {...p} />
          {active && <Path d="M7 14a5 5 0 0 0 3 2.6" {...p} stroke={cut} />}
        </G>
      )}
      {name === 'vitals' && (
        <G>
          <Path d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z" {...soft} />
          <Path d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z" {...p} />
          <Path d="M2.5 12.5h4.5l1.6-2.6 2.4 5 1.8-3.4h8.7" {...p} stroke={cut} />
        </G>
      )}
      {name === 'devices' && (
        <G>
          <Rect x="6" y="6.5" width="12" height="11" rx="3.5" {...soft} />
          <Rect x="6" y="6.5" width="12" height="11" rx="3.5" {...p} />
          <Path d="M8.5 6.5 9.3 3h5.4l.8 3.5M8.5 17.5l.8 3.5h5.4l.8-3.5" {...p} />
          <Path d="M12 9.5V12l1.7 1.2" {...p} stroke={cut} />
        </G>
      )}
      {name === 'lens' && (
        <G>
          <Path d="M3.5 8.5A2 2 0 0 1 5.5 6.5h2l1.6-2h5.8l1.6 2h2a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" {...p} />
          <Circle cx="12" cy="13" r="3.8" {...p} />
          <Circle cx="12" cy="13" r="1.4" fill={color} />
        </G>
      )}
      {name === 'steps' && (
        <G>
          <Path d="M7.5 3.5c1.9 0 3 1.9 3 4.4s-.7 4.6-2.8 4.6S5 10.6 5 8.1s.6-4.6 2.5-4.6z" {...soft} />
          <Path d="M7.5 3.5c1.9 0 3 1.9 3 4.4s-.7 4.6-2.8 4.6S5 10.6 5 8.1s.6-4.6 2.5-4.6zM5.8 15.2l4.6-.6.4 2.4a2.3 2.3 0 0 1-4.5.6z" {...p} />
          <Path d="M16.5 7.5c1.9 0 2.5 2.1 2.5 4.6s-.6 4.4-2.7 4.4-2.8-2-2.8-4.6.6-4.4 3-4.4z" {...soft} />
          <Path d="M16.5 7.5c1.9 0 2.5 2.1 2.5 4.6s-.6 4.4-2.7 4.4-2.8-2-2.8-4.6.6-4.4 3-4.4zM13.6 19.2l4.6.6-.5 2a2.3 2.3 0 0 1-4.5-.6z" {...p} />
        </G>
      )}
      {name === 'moon' && (
        <G>
          <Path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z" {...soft} />
          <Path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z" {...p} />
          <Path d="M16 3.5v3M14.5 5h3M20 8.5v2M19 9.5h2" {...p} strokeWidth={1.5} />
        </G>
      )}
      {name === 'drop' && (
        <G>
          <Path d="M12 3.2s6.5 7 6.5 11.3a6.5 6.5 0 0 1-13 0C5.5 10.2 12 3.2 12 3.2z" {...soft} />
          <Path d="M12 3.2s6.5 7 6.5 11.3a6.5 6.5 0 0 1-13 0C5.5 10.2 12 3.2 12 3.2z" {...p} />
          <Path d="M9 15a3 3 0 0 0 2.6 2.8" {...p} />
        </G>
      )}
      {name === 'heart' && (
        <G>
          <Path d="M12 20s-8-4.6-8-10.4A4.5 4.5 0 0 1 12 6.8a4.5 4.5 0 0 1 8 2.8C20 15.4 12 20 12 20z" {...soft} />
          <Path d="M12 20s-8-4.6-8-10.4A4.5 4.5 0 0 1 12 6.8a4.5 4.5 0 0 1 8 2.8C20 15.4 12 20 12 20z" {...p} />
          <Path d="M7.2 9.4a2.3 2.3 0 0 1 2-1.6" {...p} />
        </G>
      )}
      {name === 'pulse' && (
        <G>
          <Rect x="2.5" y="4.5" width="19" height="15" rx="4" {...soft} />
          <Path d="M3 12.5h4l1.8-3.5 3 7 2-4.5 1.5 1h5.7" {...p} />
        </G>
      )}
      {name === 'lungs' && (
        <G>
          <Path d="M9.5 8.5C7 7 4 9.5 3.6 14.5c-.3 3.5 1.2 5 3.2 5 2.3 0 2.7-2 2.7-4.5zM14.5 8.5c2.5-1.5 5.5 1 5.9 6 .3 3.5-1.2 5-3.2 5-2.3 0-2.7-2-2.7-4.5z" {...soft} />
          <Path d="M9.5 8.5C7 7 4 9.5 3.6 14.5c-.3 3.5 1.2 5 3.2 5 2.3 0 2.7-2 2.7-4.5zM14.5 8.5c2.5-1.5 5.5 1 5.9 6 .3 3.5-1.2 5-3.2 5-2.3 0-2.7-2-2.7-4.5zM12 3.5v7.5l-2.5 2M12 11l2.5 2" {...p} />
        </G>
      )}
      {name === 'sugar' && (
        <G>
          <Path d="M5 9.5 12 6l7 3.5v7L12 20l-7-3.5z" {...soft} />
          <Path d="M5 9.5 12 6l7 3.5v7L12 20l-7-3.5zM5 9.5l7 3.5 7-3.5M12 13v7" {...p} />
          <Path d="M16.5 2.5v2M15.5 3.5h2" {...p} strokeWidth={1.4} />
        </G>
      )}
      {name === 'scale' && (
        <G>
          <Rect x="3.5" y="3.5" width="17" height="17" rx="5" {...soft} />
          <Rect x="3.5" y="3.5" width="17" height="17" rx="5" {...p} />
          <Path d="M8 10.5a4 4 0 0 1 8 0M12 10.5l1.8-2.2" {...p} />
        </G>
      )}
      {name === 'flame' && (
        <G>
          <Path d="M12 3c1.2 4 6 5.8 6 11a6 6 0 0 1-12 0c0-3 1.8-4.4 3-6.2 0 2 1 3.2 2 3.2 0-3.2-.7-5.5 1-8z" {...soft} />
          <Path d="M12 3c1.2 4 6 5.8 6 11a6 6 0 0 1-12 0c0-3 1.8-4.4 3-6.2 0 2 1 3.2 2 3.2 0-3.2-.7-5.5 1-8z" {...p} />
          <Path d="M10 16.5a2.2 2.2 0 0 0 4 0c0-1.3-1-2-2-3.2-.9 1.2-2 1.9-2 3.2z" fill={color} />
        </G>
      )}
      {name === 'bp' && (
        <G>
          <Circle cx="10" cy="13" r="6.5" {...soft} />
          <Circle cx="10" cy="13" r="6.5" {...p} />
          <Path d="M10 13l2.8-2.6M16.5 13H19a2 2 0 0 0 2-2V7.5M21 7.5a1.5 1.5 0 1 0-3 0" {...p} />
          <Circle cx="10" cy="13" r="1" fill={color} />
        </G>
      )}
      {name === 'bars' && (
        <G>
          <Rect x="4" y="12" width="4" height="8" rx="1.5" {...soft} />
          <Rect x="10" y="7" width="4" height="13" rx="1.5" fill={color} />
          <Rect x="16" y="4" width="4" height="16" rx="1.5" {...soft} />
          <Path d="M4 12h4v8H4zM16 4h4v16h-4z" {...p} strokeWidth={1.6} />
        </G>
      )}
      {name === 'calendar' && (
        <G>
          <Rect x="3.5" y="5" width="17" height="15.5" rx="3.5" {...soft} />
          <Rect x="3.5" y="5" width="17" height="15.5" rx="3.5" {...p} />
          <Path d="M3.5 10h17M8 3v4M16 3v4" {...p} />
          <Rect x="7" y="13" width="3" height="3" rx="1" fill={color} />
        </G>
      )}
      {name === 'trend' && (
        <G>
          <Path d="M3.5 17.5 9 12l3.5 3.5 8-8V20h-17z" {...soft} />
          <Path d="M3.5 17.5 9 12l3.5 3.5 8-8M15 7.5h5.5V13" {...p} />
        </G>
      )}
    </Svg>
  );
}

/** A glyph on a tinted rounded square. */
export function GlyphTile({ name, size = 40, tint, ink }: { name: GlyphName; size?: number; tint: string; ink: string }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.32, backgroundColor: tint, alignItems: 'center', justifyContent: 'center' }}>
      <Glyph name={name} size={size * 0.58} color={ink} />
    </View>
  );
}

// ---- meals ---------------------------------------------------------------------------------------

export const MEAL_STYLE = {
  Breakfast: { tint: '#FFEBB5', ink: '#8A5A00', window: '7 – 10 am' },
  Lunch: { tint: '#E5F5A6', ink: '#4D5C0E', window: '12 – 3 pm' },
  Snacks: { tint: '#FFDCCC', ink: '#A33A12', window: '4 – 6 pm' },
  Dinner: { tint: '#DCE6FA', ink: '#2C3F75', window: '7 – 9 pm' },
} as const;
export type MealKind = keyof typeof MEAL_STYLE;

/** A small illustration for each meal: chai at sunrise, a thali, a samosa with chutney, a bowl under the moon. */
export function MealIcon({ meal, size = 48 }: { meal: MealKind; size?: number }) {
  const { tint, ink } = MEAL_STYLE[meal];
  const p = { stroke: ink, strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.32, backgroundColor: tint, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      <Svg width={size} height={size} viewBox="0 0 48 48">
        {meal === 'Breakfast' && (
          <G>
            <Circle cx="33" cy="17" r="7" fill="#FFC93C" />
            <Path d="M33 5.5v2.5M41.5 9l-1.8 1.8M44.5 17H42M24.5 9l1.8 1.8" {...p} stroke="#E0A100" strokeWidth={2} />
            <Path d="M12 22h18v9a7 7 0 0 1-7 7h-4a7 7 0 0 1-7-7z" fill="#fff" />
            <Path d="M12 22h18v9a7 7 0 0 1-7 7h-4a7 7 0 0 1-7-7z" {...p} />
            <Path d="M30 25h2a4 4 0 0 1 0 8h-2.4" {...p} />
            <Path d="M14 25.5h14" stroke="#C98A3B" strokeWidth={3} strokeLinecap="round" />
            <Path d="M17 13c0 2 2 2 2 4.5M23 13c0 2 2 2 2 4.5" {...p} strokeWidth={1.8} />
            <Path d="M9 41h28" {...p} />
          </G>
        )}
        {meal === 'Lunch' && (
          <G>
            <Circle cx="24" cy="25" r="16" fill="#fff" />
            <Circle cx="24" cy="25" r="16" {...p} />
            <Circle cx="24" cy="25" r="11.5" stroke={ink} strokeWidth={1.2} strokeOpacity={0.35} fill="none" />
            <Circle cx="18" cy="20" r="4" fill="#F5B942" />
            <Circle cx="28.5" cy="19" r="3.6" fill="#7FB342" />
            <Circle cx="27" cy="29.5" r="4.4" fill="#E86A33" />
            <Path d="M14.5 29.5c2-1.6 5-1.6 7 0" stroke="#D9C9A3" strokeWidth={4} strokeLinecap="round" fill="none" />
            <Path d="M5 12v9M3 12v4a2 2 0 0 0 4 0v-4M43 12v14c-2.6 0-3.6-3-3.6-7s1-7 3.6-7z" {...p} strokeWidth={1.8} />
          </G>
        )}
        {meal === 'Snacks' && (
          <G>
            <Path d="M24 9 39 35a2.5 2.5 0 0 1-2.2 3.7H11.2A2.5 2.5 0 0 1 9 35z" fill="#F2B85C" />
            <Path d="M24 9 39 35a2.5 2.5 0 0 1-2.2 3.7H11.2A2.5 2.5 0 0 1 9 35z" {...p} />
            <Path d="M24 9v29.7M24 22l-6 9M24 22l6 9" {...p} strokeWidth={1.6} strokeOpacity={0.55} />
            <Circle cx="38" cy="13" r="5" fill="#7FB342" />
            <Circle cx="38" cy="13" r="5" {...p} strokeWidth={1.8} />
            <Path d="M7 42h34" {...p} />
          </G>
        )}
        {meal === 'Dinner' && (
          <G>
            <Path d="M40 15.5A8 8 0 0 1 30.5 6a8.5 8.5 0 1 0 9.5 9.5z" fill="#FFD866" />
            <Path d="M9 24h30a15 15 0 0 1-30 0z" fill="#fff" />
            <Path d="M9 24h30a15 15 0 0 1-30 0z" {...p} />
            <Path d="M13 26.5a11 11 0 0 0 6 8" {...p} strokeWidth={1.6} strokeOpacity={0.5} />
            <Path d="M17 20c0-2 2-2 2-4.5M23 20c0-2 2-2 2-4.5" {...p} strokeWidth={1.8} />
            <Path d="M16 42h16" {...p} />
            <Circle cx="9" cy="10" r="1.3" fill={ink} />
            <Circle cx="15" cy="6" r="1" fill={ink} />
          </G>
        )}
      </Svg>
    </View>
  );
}
