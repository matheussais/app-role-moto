import { View, type ViewProps } from 'react-native';

import { CardShadow, ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ThemedViewProps = ViewProps & {
  lightColor?: string;
  darkColor?: string;
  type?: ThemeColor;
};

export function ThemedView({ style, lightColor, darkColor, type, ...otherProps }: ThemedViewProps) {
  const theme = useTheme();

  // Cartões (backgroundElement) ganham uma sombra leve para destacar do fundo.
  return (
    <View
      style={[{ backgroundColor: theme[type ?? 'background'] }, type === 'backgroundElement' && CardShadow, style]}
      {...otherProps}
    />
  );
}
