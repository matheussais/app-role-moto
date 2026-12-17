import React from 'react';
import { interpolate, Sequence, useCurrentFrame } from 'remotion';

import { Backdrop, Caption, Card, Phone, SceneFade, ScreenTitle, clamp, Sfx } from '../components/ui';
import { Icon } from '../components/icon';
import { C, F } from '../theme';

const BASE = 120;

function Garage() {
  return (
    <>
      <ScreenTitle kicker="Garagem" title="Kawasaki ZX-6R 2013" />
      <div style={{ padding: '0 32px', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <Card style={{ border: `3px solid ${C.warning}` }}>
          <div style={{ display: 'flex', gap: 14, alignItems: 'center', color: C.warning, fontWeight: 700, fontSize: 26 }}>
            <Icon name="wrench" size={34} color={C.warning} /> Troca de óleo
          </div>
          <div style={{ fontFamily: F.display, fontWeight: 800, fontSize: 64, color: '#fff' }}>em 300 km</div>
          <div style={{ height: 16, borderRadius: 8, background: C.cardHi, marginTop: 10 }}>
            <div style={{ width: '90%', height: '100%', borderRadius: 8, background: C.warning }} />
          </div>
        </Card>
        {[
          ['Revisão', 'em 2.300 km'],
          ['Pneu traseiro', 'trocado há 4 meses'],
          ['Valor FIPE', 'atualizado hoje'],
        ].map(([a, b]) => (
          <Card key={a} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 28 }}>
            <span style={{ color: '#fff', fontWeight: 700 }}>{a}</span>
            <span style={{ color: C.muted }}>{b}</span>
          </Card>
        ))}
      </div>
    </>
  );
}

function Events() {
  return (
    <>
      <ScreenTitle kicker="Perto de você" title="Rolês do fim de semana" />
      <div style={{ padding: '0 32px', display: 'flex', flexDirection: 'column', gap: 18 }}>
        {[
          ['SÁB', '19', 'Café na serra', 'Monteiro Lobato · 7h · 23 vão'],
          ['SÁB', '19', 'Encontro de motos', 'Taubaté · 9h · aberto a todos'],
          ['DOM', '20', 'Rolê do pôr do sol', 'Represa do Jaguari · 16h'],
        ].map(([w, n, t, s]) => (
          <Card key={t} style={{ display: 'flex', gap: 22, alignItems: 'center' }}>
            <div style={{ width: 92, textAlign: 'center', background: C.orange, borderRadius: 20, padding: '8px 0', color: '#fff' }}>
              <div style={{ fontSize: 20, fontWeight: 700 }}>{w}</div>
              <div style={{ fontFamily: F.display, fontWeight: 800, fontSize: 46, lineHeight: 1 }}>{n}</div>
            </div>
            <div>
              <div style={{ fontSize: 30, fontWeight: 700, color: '#fff' }}>{t}</div>
              <div style={{ fontSize: 22, color: C.muted }}>{s}</div>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}

function Club() {
  return (
    <>
      <div style={{ height: 300, background: `linear-gradient(135deg, ${C.orange}, #7a2a05)`, display: 'grid', placeItems: 'end start', padding: 32 }}>
        <div style={{ width: 120, height: 120, borderRadius: 60, background: C.ink, border: '6px solid #fff', display: 'grid', placeItems: 'center', fontFamily: F.display, fontWeight: 800, fontSize: 46, color: '#fff' }}>BS</div>
      </div>
      <div style={{ padding: '24px 32px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ fontFamily: F.display, fontWeight: 800, fontSize: 58, color: '#fff', lineHeight: 1 }}>Bonde da Serra MC</div>
        <div style={{ fontSize: 26, color: C.muted }}>Moto clube · São José dos Campos · 48 membros</div>
        <div style={{ display: 'flex', gap: 12 }}>
          {['Próximos rolês', 'Fotos', 'Membros'].map((t, i) => (
            <div key={t} style={{ padding: '12px 22px', borderRadius: 26, fontSize: 24, fontWeight: 700, background: i ? C.card : C.orange, color: '#fff' }}>{t}</div>
          ))}
        </div>
        <Card>
          <div style={{ fontSize: 22, color: C.orange, fontWeight: 700 }}>SÁBADO · 6h30</div>
          <div style={{ fontSize: 30, color: '#fff', fontWeight: 700 }}>Campos do Jordão pela serra</div>
          <div style={{ fontSize: 22, color: C.muted }}>14 confirmados</div>
        </Card>
      </div>
    </>
  );
}

function Sport() {
  return (
    <>
      <ScreenTitle kicker="Bem-vindo ao Rotta" title="O que você pilota?" />
      <div style={{ padding: '0 32px', display: 'flex', flexDirection: 'column', gap: 18 }}>
        {[
          ['moto', 'Moto de estrada', 'Rolês, serra e viagem', true],
          ['mountain', 'Trilha de moto', 'Off-road e enduro', false],
          ['bike', 'Bike', 'Estrada e mountain bike', false],
        ].map(([icon, t, s, on]) => (
          <Card key={t as string} style={{ display: 'flex', gap: 22, alignItems: 'center', border: `3px solid ${on ? C.orange : 'transparent'}` }}>
            <div style={{ width: 80, height: 80, borderRadius: 40, background: on ? C.orange : C.cardHi, display: 'grid', placeItems: 'center' }}>
              <Icon name={icon as string} size={44} color="#fff" />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 32, fontWeight: 700, color: '#fff' }}>{t}</div>
              <div style={{ fontSize: 22, color: C.muted }}>{s}</div>
            </div>
            {on && <Icon name="check" size={40} color={C.orange} stroke={3} />}
          </Card>
        ))}
      </div>
    </>
  );
}

const SCREENS = [
  { C: Garage, label: 'Garagem.' },
  { C: Events, label: 'Eventos.' },
  { C: Club, label: 'Moto clubes.' },
  { C: Sport, label: 'Moto, trilha ou bike.' },
];

/** Cena 10: sequência rápida, uma tela por segundo. */
export function S10More({ d = BASE }: { d?: number }) {
  const frame = useCurrentFrame();
  const each = Math.floor(d / SCREENS.length);
  const i = Math.min(SCREENS.length - 1, Math.floor(frame / each));
  const words = SCREENS.slice(0, Math.min(3, i + 1)).map((s) => s.label).join(' ');
  return (
    <SceneFade d={d}>
      <Backdrop />
      <Caption text={i < 3 ? words : SCREENS[3].label} delay={0} />
      <Phone>
        {SCREENS.map((s, n) => (
          <Sequence key={s.label} from={n * each} durationInFrames={n === SCREENS.length - 1 ? d - n * each : each} layout="none">
            {n > 0 && <Sfx name="whoosh" at={0} volume={0.45} />}
            <Flip each={each}>
              <s.C />
            </Flip>
          </Sequence>
        ))}
      </Phone>
    </SceneFade>
  );
}

function Flip({ each, children }: { each: number; children: React.ReactNode }) {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [0, 5], [60, 0], clamp);
  const o = interpolate(frame, [0, 4], [0, 1], clamp);
  return <div style={{ position: 'absolute', inset: 0, background: C.bg, opacity: o, transform: `translateX(${x}px)` }}>{children}</div>;
}
