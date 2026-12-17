import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';

import { Backdrop, Caption, Card, Phone, SceneFade, SCREEN_W, clamp, useIn } from '../components/ui';
import { RouteMap } from '../components/route-map';
import { Icon } from '../components/icon';
import { C, F } from '../theme';
import { RIDE } from '../data';

const BASE = 210;

/** Cena 3: a rota até Campos do Jordão se desenha com encontro, posto e clima. */
export function S03Route({ d = BASE }: { d?: number }) {
  const k = d / BASE;
  const at = (f: number) => Math.round(f * k);
  const frame = useCurrentFrame();
  const draw = interpolate(frame, [at(10), at(90)], [0, 1], { ...clamp, easing: (t) => 1 - (1 - t) ** 3 });
  const show = (f: number) => interpolate(frame, [at(f), at(f + 10)], [0, 1], clamp);
  const sheet = useIn(at(70));
  return (
    <SceneFade d={d}>
      <Backdrop />
      <Caption text="Rota, encontro e o tempo na serra" />
      <Phone>
        <RouteMap
          width={SCREEN_W}
          height={770}
          draw={draw}
          zoom={0.6}
          focus="center"
          markers={[
            { at: 0.0, icon: 'pin', label: 'Encontro 6h30', show: show(100) },
            { at: 0.48, icon: 'fuel', label: 'Posto', color: C.info, show: show(120), },
            { at: 0.985, icon: 'sun', label: '14° e sol', color: C.warning, show: show(140) },
          ]}
        />
        <div style={{ position: 'absolute', left: 0, right: 0, top: 760, bottom: 0, background: C.bg, borderRadius: '44px 44px 0 0', padding: '34px 32px', transform: `translateY(${(1 - sheet) * 300}px)` }}>
          <div style={{ fontSize: 24, fontWeight: 700, color: C.orange }}>{RIDE.date}</div>
          <div style={{ fontFamily: F.display, fontWeight: 800, fontSize: 46, color: '#fff', lineHeight: 1.05, marginTop: 4 }}>
            {RIDE.from} → {RIDE.to}
          </div>
          <div style={{ display: 'flex', gap: 14, marginTop: 22 }}>
            {[
              [`${RIDE.km} km`, 'distância'],
              [RIDE.duration, 'de estrada'],
              ['2', 'paradas'],
            ].map(([v, l]) => (
              <Card key={l} style={{ flex: 1, padding: 20 }}>
                <div style={{ fontFamily: F.display, fontWeight: 800, fontSize: 44, color: '#fff' }}>{v}</div>
                <div style={{ fontSize: 22, color: C.muted }}>{l}</div>
              </Card>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 22, color: C.muted, fontSize: 24 }}>
            <Icon name="sun" size={30} color={C.warning} /> {RIDE.weather} · sem chuva prevista
          </div>
        </div>
      </Phone>
    </SceneFade>
  );
}
