import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Brand } from '@/constants/brand';
import { Accent, Font, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ButtonProps = {
  label: string;
  onPress: () => void;
  busy?: boolean;
  disabled?: boolean;
  /** primary: laranja; secondary: contorno; dark: asfalto. */
  variant?: 'primary' | 'secondary' | 'dark';
  icon?: IconName;
};

export function Button({ label, onPress, busy, disabled, variant = 'primary', icon }: ButtonProps) {
  const theme = useTheme();
  const off = disabled || busy;
  const filled = variant !== 'secondary';
  const bg = variant === 'primary' ? Accent : variant === 'dark' ? Brand.ink : 'transparent';
  const fg = filled ? '#fff' : theme.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      accessibilityState={{ disabled: off, busy }}
      style={({ pressed }) => [
        styles.btn,
        { backgroundColor: bg },
        !filled && { borderWidth: 1.5, borderColor: theme.backgroundSelected },
        pressed && { transform: [{ scale: 0.98 }], opacity: 0.92 },
        off && { opacity: 0.5 },
      ]}>
      {busy ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={styles.row}>
          {icon && <Icon name={icon} size={20} color={fg} />}
          <ThemedText style={[styles.label, { color: fg }]}>{label}</ThemedText>
        </View>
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
      style={[
        styles.field,
        { color: theme.text, borderColor: theme.backgroundSelected, backgroundColor: theme.backgroundElement },
        props.style,
      ]}
    />
  );
}

export function ErrorText({ children }: { children: string | null }) {
  if (!children) return null;
  return (
    <ThemedText type="small" style={{ color: Brand.danger }} accessibilityLiveRegion="polite">
      {children}
    </ThemedText>
  );
}

/** Título de seção com ação opcional à direita ("Ver todos"). */
export function SectionHeader({
  title,
  hint,
  action,
  onAction,
}: {
  title: string;
  hint?: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.section}>
      <View style={{ flex: 1 }}>
        <ThemedText style={styles.sectionTitle}>{title}</ThemedText>
        {hint && (
          <ThemedText type="small" themeColor="textSecondary">
            {hint}
          </ThemedText>
        )}
      </View>
      {action && onAction && (
        <Pressable onPress={onAction} accessibilityRole="button" hitSlop={8} style={{ paddingVertical: 4 }}>
          <ThemedText type="smallBold" style={{ color: Accent }}>
            {action}
          </ThemedText>
        </Pressable>
      )}
    </View>
  );
}

/** Estado vazio com ícone, explicação e uma ação. */
export function EmptyState({
  icon,
  title,
  text,
  action,
  onAction,
}: {
  icon: IconName;
  title: string;
  text: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <ThemedView type="backgroundElement" style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Icon name={icon} size={30} color={Accent} />
      </View>
      <ThemedText style={styles.sectionTitle}>{title}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center' }}>
        {text}
      </ThemedText>
      {action && onAction && <Button label={action} onPress={onAction} />}
    </ThemedView>
  );
}

/** Etiqueta pequena (ABERTO, EM BREVE…). */
export function Tag({ label, color = Accent }: { label: string; color?: string }) {
  return (
    <View style={[styles.tag, { backgroundColor: color }]}>
      <ThemedText style={styles.tagText}>{label}</ThemedText>
    </View>
  );
}

/** Linha de menu com ícone e seta. */
export function MenuRow({
  icon,
  label,
  hint,
  onPress,
}: {
  icon: IconName;
  label: string;
  hint?: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.menuRow, pressed && { opacity: 0.6 }]}>
      <View style={[styles.menuIcon, { backgroundColor: theme.backgroundSelected }]}>
        <Icon name={icon} size={20} color={theme.text} />
      </View>
      <View style={{ flex: 1 }}>
        <ThemedText type="smallBold" style={{ fontSize: 16 }}>
          {label}
        </ThemedText>
        {hint && (
          <ThemedText type="small" themeColor="textSecondary">
            {hint}
          </ThemedText>
        )}
      </View>
      <Icon name="chevron-right" size={22} color={theme.textSecondary} />
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: object }) {
  return (
    <ThemedView type="backgroundElement" style={[styles.card, style]}>
      {children}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  btn: {
    borderRadius: Radius.md,
    minHeight: 52,
    paddingHorizontal: 18,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { fontFamily: Font.bold, fontSize: 17, letterSpacing: 0.2 },
  field: {
    borderWidth: 1.5,
    borderRadius: Radius.md,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 17,
    fontFamily: Font.regular,
  },
  section: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginTop: 8 },
  sectionTitle: { fontFamily: Font.display, fontSize: 22, lineHeight: 26 },
  empty: { borderRadius: Radius.lg, padding: 22, alignItems: 'center', gap: 8 },
  emptyIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255,106,19,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  tag: { borderRadius: 6, paddingHorizontal: 7, paddingVertical: 1, alignSelf: 'flex-start' },
  tagText: { color: '#fff', fontFamily: Font.bold, fontSize: 11, lineHeight: 16, letterSpacing: 0.6 },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, minHeight: 56 },
  menuIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: Radius.lg, padding: 14 },
});
