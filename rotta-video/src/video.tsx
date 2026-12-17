import React from 'react';
import { AbsoluteFill, Series } from 'remotion';

import { C } from './theme';
import { S01Chat } from './scenes/s01-chat';
import { S02Group } from './scenes/s02-group';
import { S03Route } from './scenes/s03-route';
import { S04Ready } from './scenes/s04-ready';
import { S05Live } from './scenes/s05-live';
import { S06Behind } from './scenes/s06-behind';
import { S07Radio } from './scenes/s07-radio';
import { S08Crash } from './scenes/s08-crash';
import { S09Post } from './scenes/s09-post';
import { S10More } from './scenes/s10-more';
import { S11Logo } from './scenes/s11-logo';

type Scene = React.ComponentType<{ d?: number }>;

/** As 11 cenas do roteiro, na ordem. */
export const SCENES: Record<number, Scene> = {
  1: S01Chat,
  2: S02Group,
  3: S03Route,
  4: S04Ready,
  5: S05Live,
  6: S06Behind,
  7: S07Radio,
  8: S08Crash,
  9: S09Post,
  10: S10More,
  11: S11Logo,
};

/** Um vídeo = lista de [cena, segundos]. */
export type Cut = [scene: number, seconds: number][];

// Vídeo principal: 60 s (1800 quadros a 30 fps), seguindo o roteiro do doc.
export const PRINCIPAL: Cut = [
  [1, 4],
  [2, 4],
  [3, 7],
  [4, 5],
  [5, 7],
  [6, 7],
  [7, 4],
  [8, 7],
  [9, 8],
  [10, 4],
  [11, 3],
];

// Cortes de 15 s (450 quadros), todos terminando no logo.
export const CORTE_1: Cut = [
  [5, 6],
  [6, 6],
  [11, 3],
];
export const CORTE_2: Cut = [
  [1, 3],
  [2, 4],
  [3, 5],
  [11, 3],
];
export const CORTE_3: Cut = [
  [9, 12],
  [11, 3],
];

export const seconds = (cut: Cut) => cut.reduce((s, [, sec]) => s + sec, 0);

export function RottaVideo({ cut }: { cut: Cut }) {
  return (
    <AbsoluteFill style={{ background: C.ink }}>
      <Series>
        {cut.map(([n, sec], i) => {
          const Scene = SCENES[n];
          const d = sec * 30;
          return (
            <Series.Sequence key={`${n}-${i}`} durationInFrames={d} name={`Cena ${n}`}>
              <Scene d={d} />
            </Series.Sequence>
          );
        })}
      </Series>
    </AbsoluteFill>
  );
}
