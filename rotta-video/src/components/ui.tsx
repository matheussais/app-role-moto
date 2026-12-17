import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

import { C, F, H, SAFE, W } from '../theme';
import type { Rider } from '../data';

export const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** Entrada suave (0 → 1) a partir de `delay` quadros. */
export function useIn(delay = 0, damping = 200) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping } });
}

/** Fundo do vídeo: asfalto escuro com um brilho laranja suave. */
export function Backdrop({ glow = 0.35 }: { glow?: number }) {
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(120% 70% at 50% 85%, rgba(255,106,19,${glow}) 0%, rgba(255,106,19,0) 55%), ${C.ink}`,
      }}
    />
  );
}

/** Texto grande na área segura do topo, para quem assiste sem som. */
export function Caption({ text, sub, delay = 4 }: { text: string; sub?: string; delay?: number }) {
  const p = useIn(delay);
  return (
    <div
      style={{
        position: 'absolute',
        top: SAFE.top + 20,
        left: SAFE.side,
        right: SAFE.side + 40,
        opacity: p,
        transform: `translateY(${(1 - p) * 30}px)`,
      }}>
      <div
        style={{
          fontFamily: F.display,
          fontWeight: 800,
          fontStyle: 'italic',
          fontSize: 92,
          lineHeight: 0.98,
          color: '#fff',
          letterSpacing: -0.5,
          textWrap: 'balance',
        }}>
        {text}
      </div>
      {sub && (
        <div style={{ fontFamily: F.body, fontWeight: 600, fontSize: 38, color: C.muted, marginTop: 14 }}>{sub}</div>
      )}
      <div style={{ width: 120 * p, height: 10, background: C.orange, borderRadius: 5, marginTop: 22 }} />
    </div>
  );
}

const PHONE_W = 620;
const PHONE_H = 1250;
export const SCREEN_W = PHONE_W - 36;
export const SCREEN_H = PHONE_H - 36;

/** Celular com a tela do app. O conteúdo usa o tamanho da tela (584 x 1214). */
export function Phone({
  children,
  light = false,
  top = 560,
  delay = 0,
  tilt = 0,
}: {
  children: React.ReactNode;
  light?: boolean;
  top?: number;
  delay?: number;
  tilt?: number;
}) {
  const p = useIn(delay);
  return (
    <div
      style={{
        position: 'absolute',
        left: (W - PHONE_W) / 2,
        top: top + (1 - p) * 140,
        width: PHONE_W,
        height: PHONE_H,
        borderRadius: 96,
        background: '#050506',
        padding: 18,
        opacity: p,
        transform: `rotate(${tilt}deg)`,
        boxShadow: '0 60px 120px rgba(0,0,0,.55), 0 0 0 3px #2a2d33',
      }}>
      <div
        style={{
          position: 'relative',
          width: SCREEN_W,
          height: SCREEN_H,
          borderRadius: 80,
          overflow: 'hidden',
          background: light ? C.lightBg : C.bg,
          color: light ? C.lightText : C.text,
          fontFamily: F.body,
        }}>
        {children}
        <StatusBar light={light} />
      </div>
    </div>
  );
}

function StatusBar({ light }: { light: boolean }) {
  const color = light ? C.lightText : '#fff';
  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 70,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 52px',
        fontFamily: F.body,
        fontWeight: 700,
        fontSize: 24,
        color,
      }}>
      <span>6:42</span>
      <div style={{ width: 130, height: 36, borderRadius: 20, background: '#000', position: 'absolute', left: '50%', marginLeft: -65, top: 16 }} />
      <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <span style={{ fontSize: 20 }}>4G</span>
        <span style={{ width: 40, height: 20, border: `2px solid ${color}`, borderRadius: 6, padding: 2 }}>
          <span style={{ display: 'block', width: '78%', height: '100%', background: color, borderRadius: 2 }} />
        </span>
      </span>
    </div>
  );
}

/** Cabeçalho de tela do app (título grande em Barlow Condensed, como no app). */
export function ScreenTitle({ title, kicker, light }: { title: string; kicker?: string; light?: boolean }) {
  return (
    <div style={{ padding: '96px 40px 18px' }}>
      {kicker && (
        <div style={{ fontSize: 24, fontWeight: 700, color: C.orange, marginBottom: 6 }}>{kicker}</div>
      )}
      <div style={{ fontFamily: F.display, fontWeight: 800, fontSize: 58, lineHeight: 1, color: light ? C.lightText : '#fff' }}>
        {title}
      </div>
    </div>
  );
}

export function Avatar({ rider, size = 72, ring = '#fff', style }: { rider: Rider; size?: number; ring?: string; style?: React.CSSProperties }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: size,
        background: rider.color,
        border: `${Math.max(3, size * 0.07)}px solid ${ring}`,
        display: 'grid',
        placeItems: 'center',
        color: '#fff',
        fontFamily: F.display,
        fontWeight: 800,
        fontSize: size * 0.4,
        boxSizing: 'border-box',
        flex: 'none',
        ...style,
      }}>
      {rider.initials}
    </div>
  );
}

export function Card({ children, light, style }: { children: React.ReactNode; light?: boolean; style?: React.CSSProperties }) {
  return (
    <div style={{ background: light ? C.lightCard : C.card, borderRadius: 32, padding: 28, ...style }}>{children}</div>
  );
}

export function Button({ label, pressed = 0, color = C.orange, style }: { label: string; pressed?: number; color?: string; style?: React.CSSProperties }) {
  return (
    <div
      style={{
        height: 96,
        borderRadius: 48,
        background: color,
        color: '#fff',
        fontFamily: F.display,
        fontWeight: 800,
        fontSize: 40,
        display: 'grid',
        placeItems: 'center',
        transform: `scale(${1 - pressed * 0.06})`,
        filter: `brightness(${1 - pressed * 0.12})`,
        ...style,
      }}>
      {label}
    </div>
  );
}

/** Dedo tocando a tela: círculo que aparece e encolhe no quadro `at`. */
export function Tap({ x, y, at }: { x: number; y: number; at: number }) {
  const frame = useCurrentFrame();
  const t = frame - at;
  if (t < -8 || t > 14) return null;
  const o = interpolate(t, [-8, 0, 14], [0, 0.9, 0], clamp);
  const s = interpolate(t, [-8, 0, 14], [1.4, 1, 1.8], clamp);
  return (
    <div
      style={{
        position: 'absolute',
        left: x - 45,
        top: y - 45,
        width: 90,
        height: 90,
        borderRadius: 90,
        background: 'rgba(255,255,255,.35)',
        border: '4px solid rgba(255,255,255,.9)',
        opacity: o,
        transform: `scale(${s})`,
        zIndex: 50,
      }}
    />
  );
}

/** Notificação/aviso que desce do topo da tela do app. */
export function Banner({
  children,
  delay,
  color = C.card,
  top = 88,
}: {
  children: React.ReactNode;
  delay: number;
  color?: string;
  top?: number;
}) {
  const p = useIn(delay, 16);
  return (
    <div
      style={{
        position: 'absolute',
        left: 22,
        right: 22,
        top: top + (1 - p) * -200,
        opacity: Math.min(1, p * 2),
        background: color,
        borderRadius: 34,
        padding: '24px 28px',
        boxShadow: '0 20px 50px rgba(0,0,0,.45)',
        zIndex: 40,
      }}>
      {children}
    </div>
  );
}

/** Esmaece a cena no começo e no fim. */
export function SceneFade({ d, children }: { d: number; children: React.ReactNode }) {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [0, 6, d - 6, d], [0, 1, 1, 0], clamp);
  return <AbsoluteFill style={{ opacity: o, width: W, height: H }}>{children}</AbsoluteFill>;
}
