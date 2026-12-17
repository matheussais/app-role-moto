import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';

import { Avatar, Backdrop, Banner, Caption, Phone, SceneFade, SCREEN_H, SCREEN_W, Tap, clamp } from '../components/ui';
import { RouteMap, groupAt } from '../components/route-map';
import { Icon } from '../components/icon';
import { LiveHeader } from './s05-live';
import { C } from '../theme';
import { RIDERS } from '../data';

const BASE = 210;
const MIRANTE = 0.4;

/** Cena 6: o último piloto fica para trás, o app avisa e o grupo espera no mirante. */
export function S06Behind({ d = BASE }: { d?: number }) {
  const k = d / BASE;
  const at = (f: number) => Math.round(f * k);
  const frame = useCurrentFrame();
  const ease = { ...clamp, easing: (t: number) => t * t * (3 - 2 * t) };
  // O grupo anda até o mirante e para; o Japa fica para trás e depois alcança.
  const lead = interpolate(frame, [0, at(110)], [0.3, MIRANTE], ease);
  const behind = interpolate(frame, [0, at(60), at(110), at(175)], [0, 0.05, 0.06, 0], ease);
  const regrouped = frame >= at(172);
  const riders = groupAt(lead, interpolate(frame, [at(110), at(140)], [0.009, 0.004], clamp), behind).map((r) =>
    r.rider.id === RIDERS[5].id ? { ...r, alert: behind > 0.025 } : r,
  );
  const km = (behind * 83).toFixed(1).replace('.', ',');
  return (
    <SceneFade d={d}>
      <Backdrop />
      <Caption text="Ficou pra trás? O Rotta *avisa.*" />
      <Phone>
        <RouteMap
          width={SCREEN_W}
          height={SCREEN_H}
          zoom={2.4}
          focus={lead - 0.035}
          riders={riders}
          avatarSize={62}
          markers={[{ at: MIRANTE + 0.004, icon: 'view', label: 'Mirante', color: C.success, show: interpolate(frame, [at(70), at(80)], [0, 1], clamp) }]}
        />
        <LiveHeader />
        {!regrouped && frame >= at(50) && (
          <Banner delay={at(50)} top={250} color="#2B2216" sound="alerta">
            <div style={{ display: 'flex', gap: 18, alignItems: 'center' }}>
              <Avatar rider={RIDERS[5]} size={64} ring={C.warning} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 28, fontWeight: 700, color: '#fff' }}>Japa ficou {km} km pra trás</div>
                <div style={{ fontSize: 22, color: C.muted }}>Combine uma parada para esperar</div>
              </div>
              <Icon name="alert" size={40} color={C.warning} />
            </div>
            <div style={{ display: 'flex', gap: 12, marginTop: 18 }}>
              <div style={{ flex: 1, height: 64, borderRadius: 32, background: C.orange, color: '#fff', fontWeight: 700, fontSize: 26, display: 'grid', placeItems: 'center' }}>
                Esperar no mirante
              </div>
              <div style={{ flex: 1, height: 64, borderRadius: 32, background: C.cardHi, color: '#fff', fontWeight: 700, fontSize: 26, display: 'grid', placeItems: 'center' }}>
                Ligar pro Japa
              </div>
            </div>
          </Banner>
        )}
        <Tap x={160} y={400} at={at(80)} />
        {regrouped && (
          <Banner delay={at(172)} top={250} color="#12301F" sound="sucesso">
            <div style={{ display: 'flex', gap: 18, alignItems: 'center' }}>
              <Icon name="users" size={44} color={C.success} />
              <div>
                <div style={{ fontSize: 30, fontWeight: 700, color: '#fff' }}>Grupo completo de novo</div>
                <div style={{ fontSize: 22, color: '#9fd8b6' }}>6 de 6 pilotos juntos no mirante</div>
              </div>
            </div>
          </Banner>
        )}
      </Phone>
    </SceneFade>
  );
}
