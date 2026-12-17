import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

import { Backdrop, Sfx, clamp } from '../components/ui';
import { TT, Wordmark } from '../components/logo';
import { C, F } from '../theme';

/** Frases do gancho: cada linha bate na tela junto com a locução. */
export const GANCHOS: Record<string, string[]> = {
  'gancho-1': ['Já perdeu', 'alguém', 'no rolê?'],
  'gancho-2': ['Organizar', 'rolê dá', 'trabalho?'],
  'gancho-3': ['Rodou?', 'Posta!'],
};

/**
 * Cena 0, o gancho: pergunta em letras gigantes nos primeiros 2 a 3 segundos, com tremida de
 * câmera a cada palavra, e o ícone do Rotta entrando no fim.
 */
export function S00Hook({ d = 90, gancho = 'gancho-1' }: { d?: number; gancho?: string }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const linhas = GANCHOS[gancho] ?? GANCHOS['gancho-1'];
  const passo = Math.round((d * 0.55) / linhas.length);
  const logoEm = Math.round(d * 0.62);
  const ultimo = (linhas.length - 1) * passo;
  const desdeBatida = Math.min(...linhas.map((_, i) => (frame >= i * passo ? frame - i * passo : 999)));
  const shake = desdeBatida < 8 ? (8 - desdeBatida) * 2.2 : 0;
  const logo = spring({ frame: frame - logoEm, fps, config: { damping: 10, stiffness: 160 } });
  const flash = interpolate(frame, [logoEm, logoEm + 5], [0.8, 0], clamp);
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <Backdrop glow={0.55} />
      <AbsoluteFill
        style={{
          transform: `translate(${Math.sin(frame * 7) * shake}px, ${Math.cos(frame * 9) * shake}px) scale(${1 + frame * 0.0015})`,
          justifyContent: 'center',
          paddingLeft: 90,
          paddingBottom: 260,
        }}>
        {linhas.map((l, i) => {
          const s = spring({ frame: frame - i * passo, fps, config: { damping: 12, stiffness: 200, mass: 0.7 } });
          const ultimaLinha = i === linhas.length - 1;
          return (
            <div
              key={l}
              style={{
                fontFamily: F.display,
                fontWeight: 800,
                fontStyle: 'italic',
                fontSize: 190,
                lineHeight: 0.92,
                color: ultimaLinha ? C.orange : '#fff',
                opacity: Math.min(1, s * 3),
                transform: `scale(${interpolate(s, [0, 1], [3, 1])})`,
                transformOrigin: '0% 50%',
                textShadow: '0 10px 40px rgba(0,0,0,.5)',
              }}>
              {l}
            </div>
          );
        })}
      </AbsoluteFill>
      {/* ícone do app entrando */}
      <div
        style={{
          position: 'absolute',
          left: 90,
          bottom: 430,
          display: 'flex',
          alignItems: 'center',
          gap: 26,
          opacity: Math.min(1, logo * 2),
          transform: `scale(${logo}) rotate(${(1 - logo) * -25}deg)`,
          transformOrigin: '0% 50%',
        }}>
        <div style={{ width: 150, height: 150, borderRadius: 38, background: C.orange, display: 'grid', placeItems: 'center', boxShadow: '0 20px 60px rgba(255,106,19,.6)' }}>
          <TT height={82} fill={C.ink} dash={C.orange} />
        </div>
        <Wordmark size={120} dash={C.ink} />
      </div>
      <AbsoluteFill style={{ background: '#fff', opacity: flash }} />
      {linhas.map((_, i) => (
        <Sfx key={i} name={i === linhas.length - 1 ? 'impacto' : 'whoosh'} at={i * passo} volume={i === linhas.length - 1 ? 0.6 : 0.45} />
      ))}
      <Sfx name="pop" at={logoEm} volume={0.8} />
      {ultimo < 0 && null}
    </AbsoluteFill>
  );
}
