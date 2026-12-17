import Svg, { G, Path, Rect } from 'react-native-svg';
import { Text, View } from 'react-native';

import { Brand } from '@/constants/brand';
import { Font } from '@/constants/theme';

/**
 * Marca provisória: pino de mapa com o ✌ (o "salve" de motociclista).
 * Desenho igual ao de /marca/icone-2-pino-mapa.svg. Troque aqui quando o ícone final sair.
 */
export function LogoMark({ size = 64, background = true }: { size?: number; background?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 1024 1024">
      {background && <Rect width="1024" height="1024" rx="230" fill={Brand.primary} />}
      <Path
        d="M512 120 C318 120 190 262 190 438 C190 650 420 820 512 930 C604 820 834 650 834 438 C834 262 706 120 512 120 Z"
        fill={Brand.ink}
      />
      <G transform="translate(512 455) scale(0.7) translate(-512 -650)">
        <Rect x="-56" y="-360" width="112" height="400" rx="56" fill="#fff" transform="translate(448 560) rotate(-14)" />
        <Rect x="-56" y="-380" width="112" height="420" rx="56" fill="#fff" transform="translate(572 560) rotate(14)" />
        <Path
          d="M356 560 Q356 500 420 500 L620 500 Q684 500 688 566 L690 700 Q690 800 600 808 L440 808 Q360 800 356 720 Z"
          fill="#fff"
        />
        <Path d="M510 500 L510 470" stroke={Brand.ink} strokeWidth="15" strokeLinecap="round" />
        <Path d="M560 560 Q620 548 676 566" stroke={Brand.ink} strokeWidth="15" fill="none" strokeLinecap="round" />
        <Path d="M580 630 Q635 620 682 640" stroke={Brand.ink} strokeWidth="15" fill="none" strokeLinecap="round" />
        <Path
          d="M362 648 Q400 606 470 612 L590 640 Q622 650 612 680 Q600 706 560 700 L470 688"
          stroke={Brand.ink}
          strokeWidth="15"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </G>
    </Svg>
  );
}

/** Logo com o nome ao lado. */
export function Logo({ size = 40, color = Brand.ink }: { size?: number; color?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }} accessibilityLabel={Brand.name}>
      <LogoMark size={size} />
      <Text style={{ fontFamily: Font.displayHeavy, fontSize: size * 0.62, color, letterSpacing: -0.3 }}>
        {Brand.name}
      </Text>
    </View>
  );
}
