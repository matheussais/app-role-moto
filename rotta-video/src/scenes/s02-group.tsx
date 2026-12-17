import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';

import { Avatar, Backdrop, Button, Caption, Card, Phone, SceneFade, ScreenTitle, Sfx, clamp, useIn } from '../components/ui';
import { Icon } from '../components/icon';
import { C, F } from '../theme';
import { GROUP, RIDERS } from '../data';

const BASE = 120;

/** Cena 2: o grupo é criado no Rotta e os amigos entram pelo convite. */
export function S02Group({ d = BASE }: { d?: number }) {
  const k = d / BASE;
  const at = (f: number) => Math.round(f * k);
  const frame = useCurrentFrame();
  const joined = Math.floor(interpolate(frame, [at(30), at(92)], [1, 6], clamp));
  return (
    <SceneFade d={d}>
      <Backdrop />
      <Caption text="Grupo pronto em *segundos*" />
      <Phone>
        <ScreenTitle kicker="Novo grupo" title={GROUP.name} />
        <div style={{ padding: '0 32px', display: 'flex', flexDirection: 'column', gap: 22 }}>
          <Card>
            <div style={{ fontSize: 24, color: C.muted, fontWeight: 600 }}>Código do convite</div>
            <div style={{ fontFamily: F.display, fontWeight: 800, fontSize: 86, letterSpacing: 14, color: '#fff' }}>{GROUP.code}</div>
            <Button label="Convidar pelo WhatsApp" style={{ marginTop: 10, height: 84, fontSize: 34 }} />
          </Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <div style={{ fontFamily: F.display, fontWeight: 800, fontSize: 40, color: '#fff' }}>Pilotos</div>
            <div style={{ fontSize: 28, fontWeight: 700, color: joined === 6 ? C.success : C.muted }}>{joined} de 6 no grupo</div>
          </div>
          {RIDERS.map((r, i) => (
            <Row key={r.id} delay={i === 0 ? 0 : at(30 + (i - 1) * 15)} rider={r} me={i === 0} />
          ))}
        </div>
      </Phone>
      {[1, 2, 3, 4, 5].map((i) => (
        <Sfx key={i} name="pop" at={at(30 + (i - 1) * 15)} volume={0.4} />
      ))}
    </SceneFade>
  );
}

function Row({ delay, rider, me }: { delay: number; rider: (typeof RIDERS)[number]; me: boolean }) {
  const p = useIn(delay, 15);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 20, opacity: p, transform: `translateX(${(1 - p) * 80}px)` }}>
      <Avatar rider={rider} size={68} ring={C.card} />
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 30, fontWeight: 700, color: '#fff' }}>{rider.name}{me ? ' (você)' : ''}</div>
        <div style={{ fontSize: 22, color: C.muted }}>{rider.bike}</div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: C.success, fontSize: 24, fontWeight: 700 }}>
        <Icon name="check" size={28} color={C.success} stroke={3} />
        {me ? 'admin' : 'entrou'}
      </div>
    </div>
  );
}
