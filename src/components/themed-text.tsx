import { Platform, StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';

import { Font, Fonts, ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ThemedTextProps = TextProps & {
  type?: 'default' | 'title' | 'small' | 'smallBold' | 'subtitle' | 'link' | 'linkPrimary' | 'code';
  themeColor?: ThemeColor;
};

export function ThemedText({ style, type = 'default', themeColor, ...rest }: ThemedTextProps) {
  const theme = useTheme();

  // Fontes próprias: o peso vem da família (no Android, fontWeight com fonte
  // própria cai para a fonte do sistema). Converte fontWeight em família.
  const flat = StyleSheet.flatten(style) ?? {};
  let fix: TextStyle | undefined;
  if (flat.fontWeight != null && !flat.fontFamily && type !== 'code') {
    const w = Number(flat.fontWeight === 'bold' ? 700 : flat.fontWeight === 'normal' ? 400 : flat.fontWeight);
    fix = { fontFamily: w >= 700 ? Font.bold : w >= 600 ? Font.semibold : Font.regular, fontWeight: undefined };
  }
  return <Text style={[{ color: theme[themeColor ?? 'text'] }, styles[type], style, fix]} {...rest} />;
}

const styles = StyleSheet.create({
  small: {
    fontFamily: Font.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  smallBold: {
    fontFamily: Font.bold,
    fontSize: 14,
    lineHeight: 20,
  },
  default: {
    fontFamily: Font.regular,
    fontSize: 16,
    lineHeight: 23,
  },
  title: {
    fontFamily: Font.displayHeavy,
    fontSize: 46,
    lineHeight: 48,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontFamily: Font.display,
    fontSize: 32,
    lineHeight: 36,
    letterSpacing: -0.2,
  },
  link: {
    fontFamily: Font.semibold,
    lineHeight: 30,
    fontSize: 14,
  },
  linkPrimary: {
    fontFamily: Font.semibold,
    lineHeight: 30,
    fontSize: 14,
    color: '#3c87f7',
  },
  code: {
    fontFamily: Fonts.mono,
    fontWeight: Platform.select({ android: 700 }) ?? 500,
    fontSize: 12,
  },
});
