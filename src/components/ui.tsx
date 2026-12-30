import { ReactNode } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, TextInputProps, View } from 'react-native';
import { C } from '../theme';

export const Screen = ({ children }: { children: ReactNode }) => (
  <KeyboardAvoidingView style={s.screen} behavior="padding">
    <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">{children}</ScrollView>
  </KeyboardAvoidingView>
);
export const Card = ({ children, title }: { children: ReactNode; title?: string }) => (
  <View style={s.card}>
    {title ? <Text style={s.h}>{title}</Text> : null}
    {children}
  </View>
);
export const P = ({ children, dim }: { children: ReactNode; dim?: boolean }) => <Text style={[s.p, dim && s.dim]}>{children}</Text>;

export function Button({ label, onPress, kind = 'solid', disabled }: { label: string; onPress: () => void; kind?: 'solid' | 'ghost' | 'danger'; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
      style={({ pressed }) => [s.btn, kind === 'ghost' && s.ghost, kind === 'danger' && s.danger, (pressed || disabled) && { opacity: 0.55 }]}>
      <Text style={[s.btnText, kind === 'ghost' && { color: C.accent }]}>{label}</Text>
    </Pressable>
  );
}
export const Input = (p: TextInputProps) => <TextInput placeholderTextColor={C.dim} {...p} style={[s.input, p.style]} />;
export const Toggle = ({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) => (
  <View style={s.row}>
    <Text style={[s.p, { flex: 1 }]}>{label}</Text>
    <Switch value={value} onValueChange={onChange} trackColor={{ true: C.accent }} />
  </View>
);
export const Chip = ({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) => (
  <Pressable onPress={onPress} style={[s.chip, on && { backgroundColor: C.accent }]}>
    <Text style={{ color: on ? '#fff' : C.accent }}>{label}</Text>
  </Pressable>
);

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  content: { padding: 14, gap: 12, paddingBottom: 40 },
  card: { backgroundColor: C.card, borderRadius: 14, padding: 14, gap: 8, borderWidth: 1, borderColor: C.line },
  h: { fontSize: 16, fontWeight: '700', color: C.text },
  p: { fontSize: 15, lineHeight: 22, color: C.text },
  dim: { color: C.dim, fontSize: 13 },
  btn: { backgroundColor: C.accent, borderRadius: 10, paddingVertical: 11, paddingHorizontal: 14, alignItems: 'center', borderWidth: 1, borderColor: C.accent },
  ghost: { backgroundColor: 'transparent' },
  danger: { backgroundColor: C.danger, borderColor: C.danger },
  btnText: { color: '#fff', fontWeight: '600' },
  input: { borderWidth: 1, borderColor: C.line, borderRadius: 10, padding: 10, color: C.text, backgroundColor: '#fff', fontSize: 15 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderColor: C.accent, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5 },
});
