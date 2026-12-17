import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';

import { Backdrop, clamp, useIn } from '../components/ui';
import { Wordmark } from '../components/logo';
import { C, F } from '../theme';

/** Cena 11: o logo se desenha como estrada e fecha com a frase da marca. */
export function S11Logo({ d = 90 }: { d?: number }) {
  const frame = useCurrentFrame();
  const draw = interpolate(frame, [2, 34], [0, 1], { ...clamp, easing: (t) => 1 - (1 - t) ** 3 });
  const letters = interpolate(frame, [18, 34], [0, 1], clamp);
  const tag = useIn(36);
  const fadeIn = interpolate(frame, [0, 5], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ opacity: fadeIn }}>
      <Backdrop glow={0.28} />
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 40, paddingBottom: 120 }}>
        <Wordmark size={250} draw={draw} letters={letters} dash={C.ink} />
        <div style={{ fontFamily: F.display, fontWeight: 800, fontStyle: 'italic', fontSize: 92, color: '#fff', opacity: tag, transform: `translateY(${(1 - tag) * 30}px)` }}>
          Ninguém fica pra trás.
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}
