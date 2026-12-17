import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';

import { Avatar, Backdrop, Caption, Card, Phone, SceneFade, SCREEN_H, SCREEN_W, clamp } from '../components/ui';
import { RouteMap, groupAt } from '../components/route-map';
import { Icon } from '../components/icon';
import { C, F } from '../theme';
import { GROUP, RIDERS } from '../data';

const BASE = 210;

/** Topo do mapa ao vivo: grupo, pilotos e o selo "ao vivo". */
export function LiveHeader({ count = 6 }: { count?: number }) {
  return (
    <Card style={{ position: 'absolute', top: 86, left: 22, right: 22, display: 'flex', alignItems: 'center', gap: 16, padding: '20px 24px', background: 'rgba(26,28,33,.94)' }}>
      <div style={{ display: 'flex' }}>
        {RIDERS.slice(0, 4).map((r, i) => (
          <Avatar key={r.id} rider={r} size={52} ring={C.card} style={{ marginLeft: i ? -16 : 0 }} />
        ))}
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 28, fontWeight: 700, color: '#fff' }}>{GROUP.name}</div>
        <div style={{ fontSize: 22, color: C.muted }}>{count} pilotos no mapa</div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(229,55,43,.16)', color: '#ff6b5f', borderRadius: 20, padding: '6px 14px', fontWeight: 700, fontSize: 22 }}>
        <span style={{ width: 12, height: 12, borderRadius: 6, background: '#ff4b3e' }} /> AO VIVO
      </div>
    </Card>
  );
}

/** Cena 5: as 6 bolinhas com foto andando juntas pela serra. */
export function S05Live({ d = BASE }: { d?: number }) {
  const frame = useCurrentFrame();
  const lead = interpolate(frame, [0, d], [0.16, 0.3], clamp);
  return (
    <SceneFade d={d}>
      <Backdrop />
      <Caption text="A galera inteira no mapa. *Ao vivo.*" />
      <Phone>
        <RouteMap width={SCREEN_W} height={SCREEN_H} draw={1} zoom={3.4} focus={lead - 0.025} riders={groupAt(lead, 0.009)} avatarSize={70} />
        <LiveHeader />
        <Card style={{ position: 'absolute', bottom: 40, left: 22, right: 22, display: 'flex', alignItems: 'center', gap: 18, background: 'rgba(26,28,33,.94)' }}>
          <div style={{ width: 64, height: 64, borderRadius: 32, background: C.info, display: 'grid', placeItems: 'center' }}>
            <Icon name="fuel" size={32} color="#fff" />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 22, color: C.muted }}>Próxima parada</div>
            <div style={{ fontSize: 28, fontWeight: 700, color: '#fff' }}>Posto em Monteiro Lobato</div>
          </div>
          <div style={{ fontFamily: F.display, fontWeight: 800, fontSize: 40, color: '#fff' }}>
            {Math.round(interpolate(frame, [0, d], [24, 12], clamp))} km
          </div>
        </Card>
      </Phone>
    </SceneFade>
  );
}
