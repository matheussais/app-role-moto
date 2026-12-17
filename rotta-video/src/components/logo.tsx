import React from 'react';

import { C, F } from '../theme';

// Mesmo desenho do app (src/components/logo.tsx): os dois T unidos por uma barra em curva
// desenhada como estrada, com a faixa tracejada no meio.
const BAR = 'M0 14 C 50 -8, 100 30, 150 8 S 200 6, 200 6 V46 C 180 46, 190 48, 150 48 C 100 70, 50 32, 0 54 Z';
const LANE = 'M10 32 C 55 12, 100 50, 150 28 C 170 22, 180 26, 192 26';

/** TT de estrada. `draw` vai de 0 a 1: a barra cresce da esquerda e a faixa corre por ela. */
export function TT({ height, draw = 1, fill = C.orange, dash = C.ink }: { height: number; draw?: number; fill?: string; dash?: string }) {
  const stems = Math.max(0, Math.min(1, (draw - 0.35) / 0.5));
  return (
    <svg width={(height * 212) / 172} height={height} viewBox="-6 -6 212 172" style={{ overflow: 'visible' }}>
      <defs>
        <clipPath id="tt-reveal">
          <rect x={-6} y={-12} width={212 * Math.min(1, draw * 1.4)} height={80} />
        </clipPath>
      </defs>
      <path d={BAR} fill={fill} clipPath="url(#tt-reveal)" />
      <path d={LANE} stroke={dash} strokeWidth={6} fill="none" strokeDasharray="16 11" opacity={draw > 0.15 ? 1 : 0} clipPath="url(#tt-reveal)" />
      <g transform="skewX(-8) translate(12 0)">
        <path d={`M38 44 H76 V${44 + 116 * stems} H38 Z M124 40 H162 V${40 + 120 * stems} H124 Z`} fill={fill} />
      </g>
    </svg>
  );
}

/** Logo completo: RO + TT + A. */
export function Wordmark({ size, draw = 1, letters = 1, color = '#fff', dash = C.ink }: { size: number; draw?: number; letters?: number; color?: string; dash?: string }) {
  const letter: React.CSSProperties = {
    fontFamily: F.display,
    fontWeight: 800,
    fontStyle: 'italic',
    fontSize: size,
    lineHeight: 1,
    color,
    opacity: letters,
  };
  return (
    <div style={{ display: 'flex', alignItems: 'center' }}>
      <span style={{ ...letter, transform: `translateX(${(1 - letters) * -40}px)` }}>RO</span>
      <span style={{ margin: `${size * 0.06}px ${size * -0.03}px 0` }}>
        <TT height={size * 0.71} draw={draw} dash={dash} />
      </span>
      <span style={{ ...letter, transform: `translateX(${(1 - letters) * 40}px)` }}>A</span>
    </div>
  );
}
