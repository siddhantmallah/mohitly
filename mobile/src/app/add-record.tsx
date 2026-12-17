import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Field, num, Segmented } from '@/components/Field';
import { Button, IconButton, Label, T, StatusShield } from '@/components/ui';
import { todayKey } from '@/lib/nutrition';
import { newId, useStore } from '@/lib/store';
import type { VitalType } from '@/lib/types';
import { closeModal } from '@/lib/nav';
import { C } from '@/theme/tokens';

type Kind = VitalType | 'lab';

const KINDS: { value: Kind; label: string }[] = [
  { value: 'bp', label: 'Blood pressure' },
  { value: 'glucose', label: 'Blood sugar' },
  { value: 'weight', label: 'Weight' },
  { value: 'spo2', label: 'SpO₂' },
  { value: 'restingHr', label: 'Resting HR' },
  { value: 'lab', label: 'Lab report' },
];

const RANGE: Record<VitalType, [number, number, string]> = {
  bp: [60, 250, 'mmHg'], glucose: [20, 600, 'mg/dL'], weight: [30, 250, 'kg'], spo2: [70, 100, '%'], restingHr: [30, 200, 'bpm'],
};

export default function AddRecord() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ kind?: Kind }>();
  const { dispatch } = useStore();
  const [kind, setKind] = useState<Kind>(params.kind ?? 'bp');
  const [v1, setV1] = useState('');
  const [v2, setV2] = useState('');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(todayKey());
  const [lab, setLab] = useState('');
  const [notes, setNotes] = useState('');

  let valid = false;
  if (kind === 'lab') valid = title.trim().length > 1 && /^\d{4}-\d{2}-\d{2}$/.test(date) && date <= todayKey() && todayKey(new Date(`${date}T12:00:00`)) === date;
  else {
    const [lo, hi] = RANGE[kind];
    const a = num(v1);
    valid = a >= lo && a <= hi && (kind !== 'bp' || (num(v2) >= 30 && num(v2) < a));
  }

  const save = () => {
    if (kind === 'lab') {
      dispatch({ type: 'addLab', lab: { id: newId(), title: title.trim(), date, lab: lab.trim() || undefined, notes: notes.trim() || undefined } });
    } else {
      dispatch({ type: 'addVital', vital: { id: newId(), type: kind, value: num(v1), value2: kind === 'bp' ? num(v2) : undefined, at: new Date().toISOString(), source: 'Manual' } });
    }
    closeModal();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 18, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 24, gap: 14, maxWidth: 560, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <IconButton name="close" label="Close" onPress={() => closeModal()} />
          <View><Label>Health records</Label><T w="extrabold" size={26}>Add a record</T></View>
        </View>
        <Segmented label="Type" value={kind} onChange={setKind} options={KINDS} />

        {kind === 'lab' ? (
          <>
            <Field label="Report" value={title} onChange={setTitle} placeholder="e.g. Lipid profile, HbA1c, CBC" />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Field label="Date" value={date} onChange={setDate} placeholder="YYYY-MM-DD" />
              <Field label="Lab or doctor" value={lab} onChange={setLab} placeholder="Optional" />
            </View>
            <Field label="Key results or notes" value={notes} onChange={setNotes} placeholder="e.g. LDL 128 mg/dL" multiline />
          </>
        ) : kind === 'bp' ? (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Field label="Systolic (top)" value={v1} onChange={setV1} keyboard="number-pad" suffix="mmHg" />
            <Field label="Diastolic (bottom)" value={v2} onChange={setV2} keyboard="number-pad" suffix="mmHg" />
          </View>
        ) : (
          <Field label={KINDS.find((k) => k.value === kind)!.label} value={v1} onChange={setV1} keyboard="decimal-pad" suffix={RANGE[kind][2]} />
        )}

        <Button title="Save" onPress={save} disabled={!valid} />
        <T size={11} color={C.muted} style={{ lineHeight: 16 }}>Records stay on this phone. Share them with your doctor; they are not a diagnosis.</T>
      </ScrollView>
      <StatusShield />
    </KeyboardAvoidingView>
  );
}
