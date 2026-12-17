import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';

import { Avatar, Backdrop, Button, Caption, Card, Phone, SceneFade, ScreenTitle, Tap, clamp } from '../components/ui';
import { Icon } from '../components/icon';
import { C } from '../theme';
import { RIDE, RIDERS } from '../data';

const BASE = 150;

/** Cena 4: ponto de encontro, todo mundo chegando e o rolê começando. */
export function S04Ready({ d = BASE }: { d?: number }) {
  const k = d / BASE;
  const at = (f: number) => Math.round(f * k);
  const frame = useCurrentFrame();
  const pressed = interpolate(frame, [at(122), at(128), at(136)], [0, 1, 0], clamp);
  return (
    <SceneFade d={d}>
      <Backdrop />
      <Caption text="Todo mundo pronto? *Partiu!*" />
      <Phone>
        <ScreenTitle kicker={RIDE.date} title="Ponto de encontro" />
        <div style={{ padding: '0 32px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Card style={{ display: 'flex', gap: 18, alignItems: 'center' }}>
            <div style={{ width: 64, height: 64, borderRadius: 32, background: C.orange, display: 'grid', placeItems: 'center' }}>
              <Icon name="pin" size={34} color="#fff" />
            </div>
            <div>
              <div style={{ fontSize: 30, fontWeight: 700, color: '#fff' }}>{RIDE.meeting}</div>
              <div style={{ fontSize: 22, color: C.muted }}>São José dos Campos · saída 6h30</div>
            </div>
          </Card>
          {RIDERS.map((r, i) => {
            const arrived = frame >= at(14 + i * 16);
            return (
              <div key={r.id} style={{ display: 'flex', alignItems: 'center', gap: 18, padding: '6px 0' }}>
                <Avatar rider={r} size={62} ring={arrived ? C.success : C.cardHi} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 28, fontWeight: 700, color: '#fff' }}>{r.name}</div>
                  <div style={{ fontSize: 21, color: C.muted }}>{r.bike}</div>
                </div>
                <div
                  style={{
                    padding: '8px 18px',
                    borderRadius: 24,
                    fontSize: 22,
                    fontWeight: 700,
                    background: arrived ? 'rgba(24,169,87,.18)' : C.card,
                    color: arrived ? C.success : C.muted,
                  }}>
                  {arrived ? 'chegou' : 'a caminho'}
                </div>
              </div>
            );
          })}
        </div>
        <div style={{ position: 'absolute', left: 32, right: 32, bottom: 54 }}>
          <Button label="Começar rolê" pressed={pressed} />
        </div>
        <Tap x={292} y={1112} at={at(126)} />
      </Phone>
    </SceneFade>
  );
}
