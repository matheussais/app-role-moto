import React from 'react';
import { AbsoluteFill, Audio, interpolate, Sequence, Series, staticFile, useVideoConfig } from 'remotion';

import DURACOES from '../public/audio/duracoes.json';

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

/** A narração de cada cena começa um pouco depois do corte, quando a tela já apareceu. */
const VOZ_ATRASO = 6;
/** Fala do rádio na cena 7 (em quadros, na duração padrão de 4 s). */
const RADIO_EM = 48;

/** Trechos (em quadros) em que alguém está falando, para baixar a música. */
function falas(cut: Cut) {
  const trechos: [number, number][] = [];
  let ini = 0;
  for (const [n, sec] of cut) {
    const d = sec * 30;
    const voz = DURACOES[`cena-${String(n).padStart(2, '0')}` as keyof typeof DURACOES];
    trechos.push([ini + VOZ_ATRASO, ini + VOZ_ATRASO + voz * 30]);
    if (n === 7) {
      const r = ini + Math.round((RADIO_EM * d) / 120);
      trechos.push([r, r + DURACOES.radio * 30]);
    }
    ini += d;
  }
  return trechos;
}

function Trilha({ cut }: { cut: Cut }) {
  const { durationInFrames } = useVideoConfig();
  const trechos = falas(cut);
  const src = staticFile(durationInFrames > 600 ? 'audio/trilha-60s.wav' : 'audio/trilha-15s.wav');
  const logo = durationInFrames - 90;
  return (
    <Audio
      src={src}
      volume={(f) => {
        if (f >= logo) return 0.9; // pancada final do logo bem presente
        const falando = trechos.some(([a, b]) => f >= a - 4 && f <= b + 4);
        const base = falando ? 0.22 : 0.55;
        return base * interpolate(f, [0, 15], [0, 1], { extrapolateRight: 'clamp' });
      }}
    />
  );
}

export function RottaVideo({ cut }: { cut: Cut }) {
  return (
    <AbsoluteFill style={{ background: C.ink }}>
      <Trilha cut={cut} />
      <Series>
        {cut.map(([n, sec], i) => {
          const Scene = SCENES[n];
          const d = sec * 30;
          const nn = String(n).padStart(2, '0');
          return (
            <Series.Sequence key={`${n}-${i}`} durationInFrames={d} name={`Cena ${n}`}>
              <Scene d={d} />
              <Sequence from={VOZ_ATRASO} name="Narração" layout="none">
                <Audio src={staticFile(`audio/cena-${nn}.wav`)} />
              </Sequence>
              {n === 7 && (
                <Sequence from={Math.round((RADIO_EM * d) / 120)} name="Rádio" layout="none">
                  <Audio src={staticFile('audio/radio.wav')} />
                </Sequence>
              )}
            </Series.Sequence>
          );
        })}
      </Series>
    </AbsoluteFill>
  );
}
