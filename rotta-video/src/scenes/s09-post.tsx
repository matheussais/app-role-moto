import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';

import { Avatar, Backdrop, Button, Caption, Phone, SceneFade, Sfx, Tap, clamp, useIn } from '../components/ui';
import { Icon } from '../components/icon';
import { Wordmark } from '../components/logo';
import { C, F } from '../theme';
import { RIDE, RIDERS, ROUTE_D } from '../data';

const BASE = 240;

/** Ilustração no lugar das fotos do rolê (sem imagem externa): serra, sol e a estrada. */
function PhotoArt({ hue, sun = true }: { hue: number; sun?: boolean }) {
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" style={{ width: '100%', height: '100%', display: 'block' }}>
      <defs>
        <linearGradient id={`sky${hue}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={`hsl(${hue} 80% 62%)`} />
          <stop offset="1" stopColor={`hsl(${hue + 25} 90% 78%)`} />
        </linearGradient>
      </defs>
      <rect width="100" height="100" fill={`url(#sky${hue})`} />
      {sun && <circle cx="70" cy="36" r="11" fill="#fff6d8" />}
      <path d="M0 70 L18 48 L32 60 L50 38 L68 58 L82 46 L100 62 V100 H0 Z" fill={`hsl(${hue + 180} 25% 30%)`} />
      <path d="M0 82 L22 66 L44 78 L66 62 L100 80 V100 H0 Z" fill={`hsl(${hue + 170} 30% 20%)`} />
      <path d="M38 100 C 46 88, 58 86, 64 74" stroke="#1d1f24" strokeWidth="7" fill="none" />
      <path d="M38 100 C 46 88, 58 86, 64 74" stroke="#ffcf5a" strokeWidth="1.2" strokeDasharray="3 3" fill="none" />
    </svg>
  );
}

/** Cena 9: o post do rolê se monta sozinho e vai para o Instagram. */
export function S09Post({ d = BASE }: { d?: number }) {
  const k = d / BASE;
  const at = (f: number) => Math.round(f * k);
  const frame = useCurrentFrame();
  const map = interpolate(frame, [at(10), at(60)], [0, 1], clamp);
  const stats = useIn(at(40));
  const photos = useIn(at(70));
  const tags = useIn(at(100));
  const story = useIn(at(165), 18);
  const pressed = interpolate(frame, [at(150), at(156), at(164)], [0, 1, 0], clamp);
  return (
    <SceneFade d={d}>
      <Backdrop />
      <Caption text="O rolê vira *post*" />
      <Phone light>
        <div style={{ padding: '96px 30px 0', display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
            <Avatar rider={RIDERS[0]} size={70} ring="#fff" />
            <div>
              <div style={{ fontSize: 30, fontWeight: 700 }}>Rolê até Campos do Jordão</div>
              <div style={{ fontSize: 22, color: C.lightMuted }}>Matheus · sábado, 6h30</div>
            </div>
          </div>
          <div style={{ height: 260, borderRadius: 30, background: C.ink, overflow: 'hidden', position: 'relative' }}>
            <svg viewBox="40 40 920 920" preserveAspectRatio="xMidYMid meet" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
              <path d={ROUTE_D} stroke="#2E323A" strokeWidth={26} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              <path d={ROUTE_D} stroke={C.orange} strokeWidth={12} fill="none" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${map} 1`} />
            </svg>
            <div style={{ position: 'absolute', left: 20, bottom: 16, fontFamily: F.display, fontWeight: 800, fontSize: 28, color: '#fff' }}>
              São José dos Campos → Campos do Jordão
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, opacity: stats, transform: `translateY(${(1 - stats) * 30}px)` }}>
            {[
              [`${RIDE.km}`, 'km'],
              [RIDE.duration, 'tempo'],
              [`${RIDE.avgKmh}`, 'média km/h'],
              [`${RIDE.maxKmh}`, 'máx km/h'],
            ].map(([v, l]) => (
              <div key={l} style={{ background: '#fff', borderRadius: 22, padding: '14px 10px', textAlign: 'center' }}>
                <div style={{ fontFamily: F.display, fontWeight: 800, fontSize: 44, lineHeight: 1 }}>{v}</div>
                <div style={{ fontSize: 19, color: C.lightMuted }}>{l}</div>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 10, height: 250, opacity: photos, transform: `scale(${0.94 + photos * 0.06})` }}>
            <div style={{ flex: 1.3, height: 250, borderRadius: 24, overflow: 'hidden' }}>
              <PhotoArt hue={22} />
            </div>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ height: 120, borderRadius: 24, overflow: 'hidden' }}>
                <PhotoArt hue={200} sun={false} />
              </div>
              <div style={{ height: 120, borderRadius: 24, overflow: 'hidden', position: 'relative' }}>
                <PhotoArt hue={330} />
                <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', background: 'rgba(0,0,0,.35)', color: '#fff', fontWeight: 700, fontSize: 30 }}>+12</div>
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, opacity: tags }}>
            <div style={{ display: 'flex' }}>
              {RIDERS.slice(1).map((r, i) => (
                <Avatar key={r.id} rider={r} size={50} ring={C.lightBg} style={{ marginLeft: i ? -12 : 0 }} />
              ))}
            </div>
            <div style={{ fontSize: 24, color: C.lightMuted }}>com Juliana, Rafa e mais 3</div>
          </div>
          <Button label="Compartilhar no Instagram" pressed={pressed} style={{ height: 84, fontSize: 34 }} />
        </div>
        <Tap x={292} y={960} at={at(156)} />
        <Story p={story} />
      </Phone>
      {[0, 1, 2].map((i) => (
        <Sfx key={i} name="foto" at={at(70) + i * 6} volume={0.45} />
      ))}
      <Sfx name="whoosh" at={at(162)} volume={0.6} />
    </SceneFade>
  );
}

/** Stories gerado pelo app: trajeto, números e o logo. */
function Story({ p }: { p: number }) {
  if (p <= 0.001) return null;
  return (
    <div style={{ position: 'absolute', inset: 0, background: C.ink, transform: `translateY(${(1 - p) * 100}%)`, padding: '110px 40px 40px', display: 'flex', flexDirection: 'column', gap: 24, zIndex: 30 }}>
      <div style={{ display: 'flex', gap: 10, color: '#fff', alignItems: 'center', fontSize: 24, fontWeight: 600 }}>
        <Icon name="share" size={28} color={C.orange} /> Seu story está pronto
      </div>
      <div style={{ flex: 1, borderRadius: 36, overflow: 'hidden', position: 'relative', background: '#1A1C21' }}>
        <div style={{ position: 'absolute', inset: 0, opacity: 0.55 }}>
          <PhotoArt hue={22} />
        </div>
        <svg viewBox="40 40 920 920" style={{ position: 'absolute', left: 40, right: 40, top: 60, width: 'calc(100% - 80px)', height: 440 }}>
          <path d={ROUTE_D} stroke="#fff" strokeWidth={14} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d={ROUTE_D} stroke={C.orange} strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <div style={{ position: 'absolute', left: 36, right: 36, bottom: 40, color: '#fff' }}>
          <div style={{ fontFamily: F.display, fontWeight: 800, fontSize: 64, lineHeight: 1 }}>{RIDE.km} km até Campos do Jordão</div>
          <div style={{ fontSize: 28, marginTop: 10, opacity: 0.9 }}>6 amigos · {RIDE.duration} · média {RIDE.avgKmh} km/h</div>
          <div style={{ marginTop: 26 }}>
            <Wordmark size={64} dash={C.ink} />
          </div>
        </div>
      </div>
    </div>
  );
}
