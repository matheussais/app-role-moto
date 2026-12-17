import React, { useMemo } from 'react';
import { evolvePath, getLength, getPointAtLength } from '@remotion/paths';

import { C, F } from '../theme';
import { ROUTE_D, ROUTE_XY, RIDERS, type Rider } from '../data';
import { Avatar } from './ui';
import { Icon } from './icon';

export type MapMarker = { at: number; icon: string; label: string; color?: string; show?: number };
export type RiderPos = { rider: Rider; at: number; alert?: boolean };

/** Ponto da rota numa fração (0 = São José dos Campos, 1 = Campos do Jordão). */
const ROUTE_LEN = getLength(ROUTE_D);
export function pointAt(f: number): { x: number; y: number } {
  return getPointAtLength(ROUTE_D, Math.max(0, Math.min(1, f)) * ROUTE_LEN) ?? { x: ROUTE_XY[0][0], y: ROUTE_XY[0][1] };
}

/** Curvas de nível falsas para dar cara de serra ao mapa (sem imagem externa). */
function Contours() {
  const lines = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        const y = 60 + i * 68;
        let d = `M-50 ${y}`;
        for (let x = 0; x <= 1100; x += 50) d += ` L${x} ${y + Math.sin(x / 120 + i) * 22 + Math.cos(x / 70 + i * 2) * 10}`;
        return d;
      }),
    [],
  );
  return (
    <g stroke={C.mapLine} strokeWidth={2} fill="none">
      {lines.map((d) => (
        <path key={d} d={d} />
      ))}
    </g>
  );
}

/**
 * Mapa do rolê no estilo do app: fundo escuro, rota laranja, pilotos como bolinhas com a foto.
 * Desenha num quadro de 1000 x 1000; `zoom` e `focus` aproximam a câmera de um ponto da rota.
 */
export function RouteMap({
  width,
  height,
  draw = 1,
  riders = [],
  markers = [],
  zoom = 1,
  focus = 0.5,
  avatarSize = 64,
}: {
  width: number;
  height: number;
  draw?: number;
  riders?: RiderPos[];
  markers?: MapMarker[];
  zoom?: number;
  focus?: number | 'center';
  avatarSize?: number;
}) {
  const f = focus === 'center' ? { x: 500, y: 500 } : pointAt(focus);
  const scale = (Math.max(width, height) / 1000) * zoom;
  const tx = width / 2 - f.x * scale;
  const ty = height / 2 - f.y * scale;
  const evo = evolvePath(draw, ROUTE_D);
  const start = ROUTE_XY[0];
  const end = ROUTE_XY[ROUTE_XY.length - 1];
  const toScreen = (x: number, y: number) => ({ left: tx + x * scale, top: ty + y * scale });

  return (
    <div style={{ position: 'absolute', inset: 0, width, height, overflow: 'hidden', background: C.map }}>
      <svg width={width} height={height} style={{ position: 'absolute', inset: 0 }}>
        <g transform={`translate(${tx} ${ty}) scale(${scale})`}>
          <Contours />
          <path d={ROUTE_D} stroke="#2E323A" strokeWidth={22 / zoom} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path
            d={ROUTE_D}
            stroke={C.orange}
            strokeWidth={10 / zoom}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={evo.strokeDasharray}
            strokeDashoffset={evo.strokeDashoffset}
          />
          <circle cx={start[0]} cy={start[1]} r={14 / zoom} fill="#fff" stroke={C.orange} strokeWidth={6 / zoom} />
          {draw > 0.98 && <circle cx={end[0]} cy={end[1]} r={14 / zoom} fill={C.orange} stroke="#fff" strokeWidth={6 / zoom} />}
        </g>
      </svg>
      <CityLabel {...toScreen(start[0], start[1])} text="São José dos Campos" below />
      {draw > 0.98 && <CityLabel {...toScreen(end[0], end[1])} text="Campos do Jordão" right />}
      {markers.map((m) => {
        const p = pointAt(m.at);
        const s = toScreen(p.x, p.y);
        const show = m.show ?? 1;
        return (
          <div
            key={m.label}
            style={{
              position: 'absolute',
              left: s.left,
              top: s.top,
              transform: `translate(-50%, -100%) translateY(-14px) scale(${show})`,
              transformOrigin: '50% 100%',
              opacity: Math.min(1, show * 1.5),
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              background: '#fff',
              color: C.lightText,
              borderRadius: 26,
              padding: '10px 18px 10px 10px',
              fontFamily: F.body,
              fontWeight: 700,
              fontSize: 22,
              whiteSpace: 'nowrap',
              boxShadow: '0 10px 30px rgba(0,0,0,.4)',
            }}>
            <span
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                background: m.color ?? C.orange,
                display: 'grid',
                placeItems: 'center',
              }}>
              <Icon name={m.icon} size={24} color="#fff" />
            </span>
            {m.label}
          </div>
        );
      })}
      {riders.map(({ rider, at, alert }) => {
        const p = pointAt(at);
        const s = toScreen(p.x, p.y);
        return (
          <div key={rider.id} style={{ position: 'absolute', left: s.left - avatarSize / 2, top: s.top - avatarSize / 2 }}>
            {alert && (
              <div
                style={{
                  position: 'absolute',
                  inset: -14,
                  borderRadius: 999,
                  border: `5px solid ${C.warning}`,
                  boxShadow: `0 0 30px ${C.warning}`,
                }}
              />
            )}
            <Avatar rider={rider} size={avatarSize} ring={alert ? C.warning : '#fff'} style={{ boxShadow: '0 6px 16px rgba(0,0,0,.5)' }} />
          </div>
        );
      })}
    </div>
  );
}

function CityLabel({ left, top, text, below, right }: { left: number; top: number; text: string; below?: boolean; right?: boolean }) {
  return (
    <div
      style={{
        position: 'absolute',
        left: right ? left + 26 : left,
        top: right ? top - 18 : top + (below ? 26 : -64),
        transform: right ? 'none' : 'translateX(-50%)',
        fontFamily: F.display,
        fontWeight: 800,
        fontSize: 28,
        color: '#fff',
        textShadow: '0 2px 8px #000',
        whiteSpace: 'nowrap',
      }}>
      {text}
    </div>
  );
}

/** Pilotos do grupo andando juntos: o primeiro na frente, os outros logo atrás. */
export function groupAt(lead: number, gap = 0.012, lastBehind = 0) {
  return RIDERS.map((rider, i) => ({
    rider,
    at: lead - i * gap - (i === RIDERS.length - 1 ? lastBehind : 0),
  }));
}
