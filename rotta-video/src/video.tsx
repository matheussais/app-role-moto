import React from 'react';
import { AbsoluteFill, Audio, interpolate, Sequence, Series, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';

import DURACOES from '../public/audio/duracoes.json';

import { C } from './theme';
import { EntradaContext, Sfx, Watermark, type Entrada } from './components/ui';
import { S00Hook } from './scenes/s00-hook';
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

type Scene = React.ComponentType<{ d?: number; gancho?: string }>;

/** Cena 0 = gancho de abertura; 1 a 11 = roteiro; 11 = logo final. */
export const SCENES: Record<number, Scene> = {
  0: S00Hook,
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

/** Duração "normal" de cada cena (s). Mais curta que isso usa a fala curta. */
export const PADRAO: Record<number, number> = { 0: 3, 1: 3, 2: 4, 3: 6, 4: 3, 5: 7, 6: 7, 7: 4, 8: 6, 9: 8, 10: 4, 11: 5 };

/** Um vídeo = lista de [cena, segundos, gancho?]. */
export type Cut = [scene: number, seconds: number, gancho?: string][];

// Comercial de 60 s: gancho, drop da música aos 3 s, respiro aos 37–43 s, final aos 55 s.
export const PRINCIPAL: Cut = [
  [0, 3, 'gancho-1'],
  [1, 3],
  [2, 4],
  [3, 6],
  [4, 3],
  [5, 7],
  [6, 7],
  [7, 4],
  [8, 6],
  [9, 8],
  [10, 4],
  [11, 5],
];

// Cortes de 15 s, cada um com seu gancho e terminando no logo.
export const CORTE_1: Cut = [[0, 2, 'gancho-1'], [5, 5], [6, 5], [11, 3]];
export const CORTE_2: Cut = [[0, 2, 'gancho-2'], [1, 2], [2, 3], [3, 5], [11, 3]];
export const CORTE_3: Cut = [[0, 2, 'gancho-3'], [9, 10], [11, 3]];

export const seconds = (cut: Cut) => cut.reduce((s, [, sec]) => s + sec, 0);

const ENTRADAS: Entrada[] = ['zoom', 'esquerda', 'cima', 'direita', 'giro'];
const VOZ_ATRASO = 4;
/** Fala do rádio na cena 7, em fração da cena. */
const RADIO_FRACAO = 71 / 120;

function narracao(n: number, sec: number, gancho?: string): keyof typeof DURACOES {
  if (n === 0) return (gancho ?? 'gancho-1') as keyof typeof DURACOES;
  const nn = `cena-${String(n).padStart(2, '0')}`;
  const curta = `${nn}-curta`;
  if (sec < PADRAO[n] && curta in DURACOES) return curta as keyof typeof DURACOES;
  return nn as keyof typeof DURACOES;
}

/** Trechos (em quadros) com voz, para baixar a música. */
function falas(cut: Cut) {
  const trechos: [number, number][] = [];
  let ini = 0;
  for (const [n, sec, g] of cut) {
    const d = sec * 30;
    trechos.push([ini + VOZ_ATRASO, ini + VOZ_ATRASO + DURACOES[narracao(n, sec, g)] * 30]);
    if (n === 7) {
      const r = ini + Math.round(RADIO_FRACAO * d);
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
  return (
    <Audio
      src={src}
      volume={(f) => {
        const falando = trechos.some(([a, b]) => f >= a - 3 && f <= b + 3);
        const base = falando ? 0.3 : 0.7;
        const fim = interpolate(f, [durationInFrames - 20, durationInFrames], [1, 0.6], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
        return base * fim;
      }}
    />
  );
}

/** Clarão rápido na virada de cena. */
function Flash() {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, 2, 8], [0.55, 0.35, 0], { extrapolateRight: 'clamp' });
  return <AbsoluteFill style={{ background: '#fff', opacity: o, pointerEvents: 'none', zIndex: 90 }} />;
}

export function RottaVideo({ cut }: { cut: Cut }) {
  return (
    <AbsoluteFill style={{ background: C.ink }}>
      <Trilha cut={cut} />
      <Series>
        {cut.map(([n, sec, gancho], i) => {
          const Scene = SCENES[n];
          const d = sec * 30;
          const ultima = i === cut.length - 1;
          return (
            <Series.Sequence key={`${n}-${i}`} durationInFrames={d} name={n === 0 ? 'Gancho' : `Cena ${n}`}>
              <EntradaContext.Provider value={ENTRADAS[i % ENTRADAS.length]}>
                <Scene d={d} gancho={gancho} />
              </EntradaContext.Provider>
              {n >= 1 && n <= 10 && <Watermark />}
              {i > 0 && <Flash />}
              {!ultima && <Sfx name="whoosh" at={d - 7} volume={0.55} />}
              <Sequence from={VOZ_ATRASO} name="Narração" layout="none">
                <Audio src={staticFile(`audio/${narracao(n, sec, gancho)}.wav`)} volume={1} />
              </Sequence>
              {n === 7 && (
                <Sequence from={Math.round(RADIO_FRACAO * d)} name="Rádio" layout="none">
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
