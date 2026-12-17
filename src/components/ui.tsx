import { ActivityIndicator, Pressable, StyleSheet, TextInput, type TextInputProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Accent } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ButtonProps = {
  label: string;
  onPress: () => void;
  busy?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'secondary';
};

export function Button({ label, onPress, busy, disabled, variant = 'primary' }: ButtonProps) {
  const theme = useTheme();
  const primary = variant === 'primary';
  const off = disabled || busy;
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityState={{ disabled: off, busy }}
      style={({ pressed }) => [
        styles.btn,
        primary ? { backgroundColor: Accent } : { borderWidth: 1.5, borderColor: theme.backgroundSelected },
        (pressed || off) && { opacity: 0.6 },
      ]}>
      {busy ? (
        <ActivityIndicator color={primary ? '#fff' : theme.text} />
      ) : (
        <ThemedText style={[styles.label, primary && { color: '#fff' }]}>{label}</ThemedText>
      )}
    </Pressable>
  );
}

export function Field(props: TextInputProps) {
  const theme = useTheme();
  return (
    <TextInput
      placeholderTextColor={theme.textSecondary}
      {...props}
      style={[styles.field, { color: theme.text, borderColor: theme.backgroundSelected }, props.style]}
    />
  );
}

export function ErrorText({ children }: { children: string | null }) {
  if (!children) return null;
  return (
    <ThemedText type="small" style={{ color: Accent }} accessibilityLiveRegion="polite">
      {children}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  btn: { borderRadius: 14, minHeight: 48, padding: 14, alignItems: 'center', justifyContent: 'center' },
  label: { fontWeight: '600' },
  field: { borderWidth: 1.5, borderRadius: 12, padding: 12, fontSize: 17 },
});
