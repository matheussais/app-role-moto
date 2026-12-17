import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

import { Backdrop, BEAT, clamp } from '../components/ui';
import { TT, Wordmark } from '../components/logo';
import { C, F } from '../theme';

/** Cena final: ícone do app, o logo se desenhando como estrada, a frase da marca e a chamada. */
export function S11Logo({ d = 150 }: { d?: number }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const k = Math.min(1, d / 150);
  const icon = spring({ frame, fps, config: { damping: 9, stiffness: 170 } });
  const draw = interpolate(frame, [6 * k, 34 * k], [0, 1], { ...clamp, easing: (t) => 1 - (1 - t) ** 3 });
  const letters = interpolate(frame, [18 * k, 32 * k], [0, 1], clamp);
  const tag = spring({ frame: frame - 34 * k, fps, config: { damping: 12 } });
  const cta = spring({ frame: frame - 50 * k, fps, config: { damping: 12 } });
  const pulse = 1 + Math.exp(-((frame % BEAT) / BEAT) * 6) * 0.04;
  const flash = interpolate(frame, [0, 6], [0.9, 0], clamp);
  return (
    <AbsoluteFill>
      <Backdrop glow={0.5} />
      {/* raios de luz girando atrás do ícone */}
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', paddingBottom: 380 }}>
        <div
          style={{
            width: 1400,
            height: 1400,
            background: `repeating-conic-gradient(from ${frame * 0.6}deg, rgba(255,106,19,.10) 0deg 8deg, transparent 8deg 22deg)`,
            borderRadius: '50%',
            maskImage: 'radial-gradient(circle, black 20%, transparent 65%)',
            WebkitMaskImage: 'radial-gradient(circle, black 20%, transparent 65%)',
            position: 'absolute',
          }}
        />
      </AbsoluteFill>
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 46, paddingBottom: 200 }}>
        <div
          style={{
            width: 260,
            height: 260,
            borderRadius: 64,
            background: C.orange,
            display: 'grid',
            placeItems: 'center',
            transform: `scale(${icon * pulse}) rotate(${(1 - icon) * 30}deg)`,
            boxShadow: '0 30px 90px rgba(255,106,19,.55)',
          }}>
          <TT height={142} fill={C.ink} dash={C.orange} />
        </div>
        <Wordmark size={210} draw={draw} letters={letters} dash={C.ink} />
        <div style={{ fontFamily: F.display, fontWeight: 800, fontStyle: 'italic', fontSize: 92, color: '#fff', opacity: tag, transform: `scale(${0.6 + tag * 0.4})` }}>
          Ninguém fica pra trás.
        </div>
        {d > 100 && (
          <div
            style={{
              marginTop: 10,
              padding: '22px 46px',
              borderRadius: 60,
              background: '#fff',
              color: C.ink,
              fontFamily: F.display,
              fontWeight: 800,
              fontSize: 52,
              opacity: cta,
              transform: `translateY(${(1 - cta) * 60}px) scale(${pulse})`,
            }}>
            Em breve no seu celular
          </div>
        )}
      </AbsoluteFill>
      <AbsoluteFill style={{ background: '#fff', opacity: flash }} />
    </AbsoluteFill>
  );
}
