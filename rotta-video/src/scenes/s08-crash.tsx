import React from 'react';
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

import { Backdrop, Button, Caption, Phone, SceneFade, Sfx, Tap, clamp, useIn } from '../components/ui';
import { Icon } from '../components/icon';
import { TT } from '../components/logo';
import { C, F } from '../theme';

const BASE = 210;

/** Cena 8: alerta de queda com contagem, o piloto cancela e a mãe recebe que está tudo bem. */
export function S08Crash({ d = BASE }: { d?: number }) {
  const k = d / BASE;
  const at = (f: number) => Math.round(f * k);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cancelAt = at(92);
  const secs = Math.max(1, 15 - Math.floor((Math.min(frame, cancelAt) / fps) * 2));
  const ring = interpolate(Math.min(frame, cancelAt), [0, cancelAt], [1, 0.42], clamp);
  const swap = interpolate(frame, [at(110), at(120)], [0, 1], { ...clamp, easing: (t) => t * t * (3 - 2 * t) });
  const pressed = interpolate(frame, [cancelAt - 6, cancelAt, cancelAt + 8], [0, 1, 0], clamp);
  return (
    <SceneFade d={d}>
      <Backdrop glow={0.12} />
      <Caption key={swap < 0.5 ? 'a' : 'b'} delay={swap < 0.5 ? 3 : Math.round(d * 0.55)} text={swap < 0.5 ? 'Rolou uma *queda?*' : 'Quem você ama *fica sabendo*'} />
      <div style={{ opacity: 1 - swap, transform: `translateX(${-swap * 900}px)` }}>
        <Phone>
          <div style={{ position: 'absolute', inset: 0, background: frame < cancelAt ? '#3A0E0B' : '#0F2A1B' }} />
          <div style={{ position: 'absolute', top: 120, left: 40, right: 40, textAlign: 'center' }}>
            <Icon name={frame < cancelAt ? 'alert' : 'shield'} size={90} color={frame < cancelAt ? '#ff6b5f' : C.success} />
            <div style={{ fontFamily: F.display, fontWeight: 800, fontSize: 60, color: '#fff', marginTop: 12, lineHeight: 1 }}>
              {frame < cancelAt ? 'Possível queda detectada' : 'Alerta cancelado'}
            </div>
            <div style={{ fontSize: 28, color: '#e9c9c6', marginTop: 16 }}>
              {frame < cancelAt ? 'Se você não responder, avisamos sua mãe com a sua localização.' : 'Avisamos sua mãe que está tudo bem.'}
            </div>
          </div>
          <div style={{ position: 'absolute', top: 500, left: 0, right: 0, display: 'grid', placeItems: 'center' }}>
            <svg width={300} height={300} viewBox="0 0 100 100">
              <circle cx={50} cy={50} r={44} stroke="rgba(255,255,255,.12)" strokeWidth={8} fill="none" />
              <circle
                cx={50}
                cy={50}
                r={44}
                stroke={frame < cancelAt ? '#ff4b3e' : C.success}
                strokeWidth={8}
                fill="none"
                strokeDasharray={`${ring * 276.5} 276.5`}
                transform="rotate(-90 50 50)"
                strokeLinecap="round"
              />
              <text x={50} y={62} textAnchor="middle" fontFamily={F.display} fontWeight={800} fontSize={36} fill="#fff">
                {frame < cancelAt ? secs : '✓'}
              </text>
            </svg>
          </div>
          <div style={{ position: 'absolute', left: 36, right: 36, bottom: 70 }}>
            <Button label="Estou bem" color={C.success} pressed={pressed} />
          </div>
          <Tap x={292} y={1100} at={cancelAt} />
        </Phone>
      </div>
      <div style={{ opacity: swap, transform: `translateX(${(1 - swap) * 900}px)` }}>
        <MomPhone delay={at(118)} />
      </div>
      <Sfx name="alerta" at={2} volume={0.5} />
      <Sfx name="sucesso" at={cancelAt + 2} volume={0.6} />
      <Sfx name="ding" at={at(122)} volume={0.6} />
    </SceneFade>
  );
}

/** Tela de bloqueio do celular da mãe com a notificação do Rotta. */
function MomPhone({ delay }: { delay: number }) {
  const n = useIn(delay + 10, 16);
  return (
    <Phone light>
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg,#F6EFE6,#EAD9C6)' }} />
      <div style={{ position: 'absolute', top: 150, left: 0, right: 0, textAlign: 'center', color: '#3b3127' }}>
        <div style={{ fontSize: 34, fontWeight: 600 }}>sábado, 19 de dezembro</div>
        <div style={{ fontFamily: F.display, fontWeight: 700, fontSize: 190, lineHeight: 1 }}>9:14</div>
      </div>
      <div style={{ position: 'absolute', top: 480, left: 26, right: 26, background: 'rgba(255,255,255,.92)', borderRadius: 36, padding: 26, display: 'flex', gap: 20, opacity: n, transform: `translateY(${(1 - n) * -60}px)`, boxShadow: '0 20px 40px rgba(0,0,0,.12)' }}>
        <div style={{ width: 74, height: 74, borderRadius: 18, background: C.orange, display: 'grid', placeItems: 'center', flex: 'none' }}>
          <TT height={40} fill={C.ink} dash={C.orange} />
        </div>
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 22, color: C.lightMuted }}>
            <b style={{ color: C.lightText }}>Rotta</b> agora
          </div>
          <div style={{ fontSize: 30, fontWeight: 700, color: C.lightText, marginTop: 6 }}>Matheus está bem</div>
          <div style={{ fontSize: 26, color: '#3b3f46', lineHeight: 1.3 }}>
            O alerta de queda foi um alarme falso e ele cancelou. O rolê segue para Campos do Jordão.
          </div>
        </div>
      </div>
    </Phone>
  );
}
