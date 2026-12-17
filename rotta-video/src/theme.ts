// Cores e fontes do vídeo. As cores vêm direto da marca do app (src/constants/brand.ts),
// e as fontes são as mesmas do app: Barlow e Barlow Condensed. As fontes vão junto no
// projeto (pacotes @fontsource), então o render não depende de internet.
import '@fontsource/barlow/500.css';
import '@fontsource/barlow/600.css';
import '@fontsource/barlow/700.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource/barlow-condensed/800.css';
import '@fontsource/barlow-condensed/800-italic.css';
import { continueRender, delayRender } from 'remotion';

import { Brand } from '../../src/constants/brand';

// Segura o render até as fontes carregarem, para nenhum quadro sair com a fonte errada.
if (typeof document !== 'undefined') {
  const handle = delayRender('Carregando as fontes Barlow');
  Promise.all(
    ['500 40px Barlow', '600 40px Barlow', '700 40px Barlow', '700 40px "Barlow Condensed"', '800 40px "Barlow Condensed"', 'italic 800 40px "Barlow Condensed"'].map((f) =>
      document.fonts.load(f, 'Rotta ação ç'),
    ),
  )
    .catch(() => undefined)
    .then(() => continueRender(handle));
}

export { Brand };

export const C = {
  orange: Brand.primary,
  orangeDark: Brand.primaryPressed,
  ink: Brand.ink,
  inkSoft: Brand.inkSoft,
  success: Brand.success,
  warning: Brand.warning,
  danger: Brand.danger,
  info: Brand.info,
  // Tema escuro do app (src/constants/theme.ts)
  bg: '#0D0E11',
  card: '#1A1C21',
  cardHi: '#2C2F36',
  text: '#F5F5F3',
  muted: '#A3A7AF',
  // Tema claro do app
  lightBg: '#F4F3EF',
  lightCard: '#FFFFFF',
  lightText: '#15171C',
  lightMuted: '#6A6D75',
  // Mapa estilizado do vídeo
  map: '#17191E',
  mapLine: '#23262D',
} as const;

export const F = {
  body: '"Barlow", system-ui, sans-serif',
  display: '"Barlow Condensed", "Barlow", sans-serif',
} as const;

export const FPS = 30;
export const W = 1080;
export const H = 1920;
/** Faixas que o Instagram cobre com a interface (Reels): texto importante fica fora delas. */
export const SAFE = { top: 220, bottom: 380, side: 70 } as const;
