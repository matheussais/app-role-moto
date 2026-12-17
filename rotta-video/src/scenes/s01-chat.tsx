import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';

import { Backdrop, Caption, Phone, SceneFade, Sfx, Tap, clamp, useIn } from '../components/ui';
import { TT } from '../components/logo';
import { C, F } from '../theme';
import { GROUP, RIDERS } from '../data';

const BASE = 120;
const MSGS = [
  { who: RIDERS[3], text: 'bora sábado? Campos do Jordão' },
  { who: RIDERS[4], text: 'quem vai??' },
  { who: RIDERS[5], text: 'onde a gente se encontra?' },
  { who: RIDERS[1], text: 'e se alguém se perder de novo kkkk' },
];

/** Cena 1: o grupo de conversa de sempre, até o convite do Rotta aparecer. */
export function S01Chat({ d = BASE }: { d?: number }) {
  const k = d / BASE;
  const frame = useCurrentFrame();
  const at = (f: number) => Math.round(f * k);
  return (
    <SceneFade d={d}>
      <Backdrop glow={0.18} />
      <Caption text="Chega de grupo *bagunçado!*" />
      <Phone>
        <div style={{ position: 'absolute', inset: 0, background: '#111317' }} />
        <div style={{ position: 'absolute', top: 70, left: 0, right: 0, padding: '22px 32px', display: 'flex', gap: 18, alignItems: 'center', background: '#1A1C21' }}>
          <div style={{ width: 70, height: 70, borderRadius: 35, background: '#3a3f48', display: 'grid', placeItems: 'center', fontFamily: F.display, fontWeight: 800, fontSize: 30, color: '#fff' }}>BS</div>
          <div>
            <div style={{ fontSize: 32, fontWeight: 700, color: '#fff' }}>{GROUP.name}</div>
            <div style={{ fontSize: 22, color: C.muted }}>Matheus, Juliana, Rafa, Dudu, Bia, Japa</div>
          </div>
        </div>
        <div style={{ position: 'absolute', top: 210, left: 28, right: 28, display: 'flex', flexDirection: 'column', gap: 18 }}>
          {MSGS.map((m, i) => (
            <Bubble key={m.text} delay={at(8 + i * 16)} name={m.who.name} color={m.who.color} text={m.text} />
          ))}
          <InviteBubble delay={at(76)} />
        </div>
        <Tap x={292} y={850} at={at(100)} />
        <Glow frame={frame} from={at(100)} />
      </Phone>
      {[0, 1, 2, 3].map((i) => (
        <Sfx key={i} name="pop" at={at(8 + i * 16)} volume={0.35} />
      ))}
      <Sfx name="pop" at={at(76)} volume={0.5} />
    </SceneFade>
  );
}

function Bubble({ delay, name, color, text }: { delay: number; name: string; color: string; text: string }) {
  const p = useIn(delay, 14);
  return (
    <div style={{ alignSelf: 'flex-start', maxWidth: '86%', background: '#23262D', borderRadius: '8px 30px 30px 30px', padding: '16px 24px', opacity: p, transform: `scale(${0.8 + p * 0.2})`, transformOrigin: '0 0' }}>
      <div style={{ fontSize: 22, fontWeight: 700, color }}>{name}</div>
      <div style={{ fontSize: 32, color: '#fff', fontWeight: 500 }}>{text}</div>
    </div>
  );
}

function InviteBubble({ delay }: { delay: number }) {
  const p = useIn(delay, 14);
  return (
    <div style={{ alignSelf: 'flex-end', width: '86%', background: '#2B2016', borderRadius: '30px 8px 30px 30px', padding: 18, opacity: p, transform: `scale(${0.8 + p * 0.2})`, transformOrigin: '100% 0', border: `2px solid ${C.orange}` }}>
      <div style={{ display: 'flex', gap: 18, alignItems: 'center', background: C.ink, borderRadius: 22, padding: 18 }}>
        <div style={{ width: 84, height: 84, borderRadius: 20, background: C.orange, display: 'grid', placeItems: 'center' }}>
          <TT height={44} dash={C.orange} fill={C.ink} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 28, fontWeight: 700, color: '#fff' }}>Entre no {GROUP.name}</div>
          <div style={{ fontSize: 22, color: C.muted }}>Convite do Rotta · código {GROUP.code}</div>
        </div>
      </div>
      <div style={{ fontSize: 30, color: '#fff', marginTop: 12, fontWeight: 500 }}>Bora fazer pelo Rotta</div>
    </div>
  );
}

function Glow({ frame, from }: { frame: number; from: number }) {
  const o = interpolate(frame, [from, from + 14], [0, 1], clamp);
  return <div style={{ position: 'absolute', inset: 0, background: C.orange, opacity: o * 0.9 }} />;
}
