import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';

import { Avatar, Backdrop, Caption, Card, Phone, SceneFade, ScreenTitle, clamp, useIn } from '../components/ui';
import { Icon } from '../components/icon';
import { C, F } from '../theme';
import { GROUP, RIDERS } from '../data';

const BASE = 120;

/** Cena 7: rádio do comboio, falando com a galera sem parar a moto. */
export function S07Radio({ d = BASE }: { d?: number }) {
  const k = d / BASE;
  const at = (f: number) => Math.round(f * k);
  const frame = useCurrentFrame();
  const talking = frame >= at(18) && frame < at(100);
  const msg = useIn(at(40), 16);
  return (
    <SceneFade d={d}>
      <Backdrop />
      <Caption text="Rádio do comboio" sub="Fala com a galera sem parar a moto" />
      <Phone>
        <ScreenTitle kicker={GROUP.name} title="Rádio do comboio" />
        <div style={{ padding: '0 32px' }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', color: C.muted, fontSize: 24 }}>
            <div style={{ display: 'flex' }}>
              {RIDERS.slice(1).map((r, i) => (
                <Avatar key={r.id} rider={r} size={54} ring={C.bg} style={{ marginLeft: i ? -14 : 0 }} />
              ))}
            </div>
            5 na escuta
          </div>
        </div>
        {/* botão de falar */}
        <div style={{ position: 'absolute', left: 0, right: 0, top: 380, display: 'grid', placeItems: 'center' }}>
          <div style={{ position: 'relative', width: 340, height: 340 }}>
            {talking &&
              [0, 1, 2].map((i) => {
                const t = ((frame + i * 12) % 36) / 36;
                return (
                  <div key={i} style={{ position: 'absolute', inset: 0, borderRadius: 999, border: `6px solid ${C.orange}`, opacity: 1 - t, transform: `scale(${1 + t * 0.55})` }} />
                );
              })}
            <div style={{ position: 'absolute', inset: 0, borderRadius: 999, background: talking ? C.orange : C.cardHi, display: 'grid', placeItems: 'center', transform: `scale(${talking ? 0.95 : 1})` }}>
              <Icon name="mic" size={130} color="#fff" stroke={2} />
            </div>
          </div>
          <div style={{ marginTop: 40, fontFamily: F.display, fontWeight: 800, fontSize: 40, color: talking ? C.orange : C.muted }}>
            {talking ? 'Falando...' : 'Segure para falar'}
          </div>
          <Wave frame={frame} on={talking} />
        </div>
        <Card style={{ position: 'absolute', left: 32, right: 32, bottom: 60, display: 'flex', gap: 18, alignItems: 'center', opacity: msg, transform: `translateY(${(1 - msg) * 40}px)` }}>
          <Avatar rider={RIDERS[0]} size={64} ring={C.card} />
          <div>
            <div style={{ fontSize: 22, color: C.muted }}>Matheus agora</div>
            <div style={{ fontSize: 34, fontWeight: 700, color: '#fff' }}>&ldquo;Posto em cinco quilômetros.&rdquo;</div>
          </div>
        </Card>
      </Phone>
    </SceneFade>
  );
}

function Wave({ frame, on }: { frame: number; on: boolean }) {
  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center', height: 90, marginTop: 24 }}>
      {Array.from({ length: 22 }, (_, i) => {
        const h = on ? 16 + Math.abs(Math.sin(frame / 3 + i * 0.9) * Math.cos(frame / 7 + i)) * 70 : 10;
        return <div key={i} style={{ width: 10, height: interpolate(h, [0, 90], [0, 90], clamp), borderRadius: 5, background: on ? C.orange : C.cardHi }} />;
      })}
    </div>
  );
}
