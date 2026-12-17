import { Pressable, TextInput, View, type KeyboardTypeOptions } from 'react-native';
import { C, F } from '@/theme/tokens';
import { T } from './ui';

export function Field({ label, value, onChange, placeholder, keyboard, suffix, multiline }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; keyboard?: KeyboardTypeOptions; suffix?: string; multiline?: boolean;
}) {
  return (
    <View style={{ flex: 1, gap: 6 }}>
      <T w="bold" size={12} color={C.muted} nativeID={`l-${label}`}>{label}</T>
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: 14, paddingHorizontal: 14, minHeight: 48 }}>
        <TextInput
          accessibilityLabel={label}
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor="#8A9099"
          keyboardType={keyboard}
          autoCapitalize={keyboard === 'url' ? 'none' : undefined}
          autoCorrect={keyboard === 'url' ? false : undefined}
          multiline={multiline}
          style={{ flex: 1, minWidth: 0, fontFamily: F.semibold, fontSize: 15, color: C.ink, paddingVertical: 12, minHeight: multiline ? 80 : undefined, textAlignVertical: multiline ? 'top' : 'center' }}
        />
        {suffix && <T w="bold" size={13} color={C.muted}>{suffix}</T>}
      </View>
    </View>
  );
}

export function Segmented<V extends string>({ label, options, value, onChange }: { label: string; options: { value: V; label: string }[]; value: V; onChange: (v: V) => void }) {
  return (
    <View style={{ gap: 6 }}>
      <T w="bold" size={12} color={C.muted}>{label}</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }} accessibilityRole="radiogroup" accessibilityLabel={label}>
        {options.map((o) => {
          const on = o.value === value;
          return (
            <Pressable key={o.value} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => onChange(o.value)}
              style={{ paddingHorizontal: 14, height: 40, borderRadius: 20, justifyContent: 'center', backgroundColor: on ? C.inverse : C.card }}>
              <T w="bold" size={13} color={on ? '#fff' : C.ink}>{o.label}</T>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export const num = (s: string) => { const n = parseFloat(s.replace(',', '.')); return Number.isFinite(n) ? n : NaN; };
