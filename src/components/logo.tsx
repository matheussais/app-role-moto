import Svg, { G, Path, Rect } from 'react-native-svg';
import { Text, View } from 'react-native';

import { Brand } from '@/constants/brand';
import { Font } from '@/constants/theme';

/**
 * Marca do Rotta (escolhida pelo Matheus em 17/12): os dois T do nome unidos por uma
 * barra em curva desenhada como estrada, com a faixa tracejada no meio.
 * Mesmo desenho de assets/images/icon.png. Fonte do desenho: /marca/tt.js (opção "curva").
 */
function TT({ fill, dash }: { fill: string; dash: string }) {
  return (
    <>
      <Path
        d="M0 14 C 50 -8, 100 30, 150 8 S 200 6, 200 6 V46 C 180 46, 190 48, 150 48 C 100 70, 50 32, 0 54 Z"
        fill={fill}
      />
      <Path
        d="M10 32 C 55 12, 100 50, 150 28 C 170 22, 180 26, 192 26"
        stroke={dash}
        strokeWidth={6}
        fill="none"
        strokeDasharray="16 11"
      />
      <G transform="skewX(-8) translate(12 0)">
        <Path d="M38 44 H76 V160 H38 Z M124 40 H162 V160 H124 Z" fill={fill} />
      </G>
    </>
  );
}

/** Ícone do app: TT de estrada sobre o laranja da marca. */
export function LogoMark({ size = 64, background = true }: { size?: number; background?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 1024 1024">
      {background && <Rect width="1024" height="1024" rx="230" fill={Brand.primary} />}
      <G transform="translate(212 268) scale(3)">
        <TT fill={background ? Brand.ink : Brand.primary} dash={background ? Brand.primary : Brand.ink} />
      </G>
    </Svg>
  );
}

/**
 * Logo com o nome: "RO" + TT de estrada + "A".
 * `size` é a altura das letras; `color` pinta o "RO" e o "A"; o TT fica sempre no laranja.
 */
export function Logo({
  size = 40,
  color = Brand.ink,
  dash,
}: {
  size?: number;
  color?: string;
  /** Cor da faixa tracejada; use a cor do fundo onde o logo está. */
  dash?: string;
}) {
  const letter = {
    fontFamily: Font.displayHeavy,
    fontSize: size,
    lineHeight: size * 1.05,
    color,
    transform: [{ skewX: '-10deg' }],
  } as const;
  const ttHeight = size * 0.72;
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center' }}
      accessible
      accessibilityRole="image"
      accessibilityLabel={Brand.name}>
      <Text style={letter}>RO</Text>
      <Svg
        width={(ttHeight * 212) / 172}
        height={ttHeight}
        viewBox="-6 -6 212 172"
        style={{ marginHorizontal: size * -0.03, marginTop: size * 0.04 }}>
        <TT fill={Brand.primary} dash={dash ?? (color === Brand.ink ? '#FFFFFF' : Brand.ink)} />
      </Svg>
      <Text style={letter}>A</Text>
    </View>
  );
}
