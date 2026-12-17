/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

import { Brand } from './brand';

export const Colors = {
  light: {
    text: '#15171C',
    background: '#F4F3EF',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#E4E2DC',
    textSecondary: '#6A6D75',
  },
  dark: {
    text: '#F5F5F3',
    background: '#0D0E11',
    backgroundElement: '#1A1C21',
    backgroundSelected: '#2C2F36',
    textSecondary: '#A3A7AF',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;

/** Cor principal do app: botões, destaques e o trajeto no mapa (vem da marca). */
export const Accent = Brand.primary;

/** Famílias de fonte carregadas no _layout raiz (Barlow, inspirada nas placas de estrada). */
export const Font = {
  regular: 'Barlow_500Medium',
  semibold: 'Barlow_600SemiBold',
  bold: 'Barlow_700Bold',
  display: 'BarlowCondensed_700Bold',
  displayHeavy: 'BarlowCondensed_800ExtraBold',
} as const;

/** Sombra leve dos cartões (funciona no iOS, Android e web). */
export const CardShadow = {
  boxShadow: '0px 1px 2px rgba(20, 22, 26, 0.06), 0px 4px 14px rgba(20, 22, 26, 0.06)',
} as const;

export const Radius = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 } as const;
