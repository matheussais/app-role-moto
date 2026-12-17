import React from 'react';
import { AbsoluteFill, Audio, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { createContext, useContext } from 'react';

import { C, F, H, SAFE, W } from '../theme';
import { TT } from './logo';
import type { Rider } from '../data';

export const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** Entrada suave (0 → 1) a partir de `delay` quadros. */
export function useIn(delay = 0, damping = 200) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping } });
}

/** Batida da trilha (124 bpm) em quadros, para o fundo pulsar no ritmo. */
export const BEAT = (30 * 60) / 124;

/** Fundo do vídeo: asfalto escuro, faixas de velocidade e um brilho laranja que pulsa na batida. */
export function Backdrop({ glow = 0.35 }: { glow?: number }) {
  const frame = useCurrentFrame();
  const pulse = Math.exp(-((frame % BEAT) / BEAT) * 5);
  const g = glow * (0.75 + pulse * 0.45);
  return (
    <AbsoluteFill style={{ background: C.ink, overflow: 'hidden' }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(120% 70% at 50% 85%, rgba(255,106,19,${g}) 0%, rgba(255,106,19,0) 55%)`,
        }}
      />
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0, opacity: 0.12 }}>
        {Array.from({ length: 7 }, (_, i) => {
          const y = ((i * 330 + frame * 26) % (H + 400)) - 200;
          return <rect key={i} x={i % 2 ? 40 : W - 160} y={y} width={12} height={140 + (i % 3) * 60} rx={6} fill={C.orange} transform={`rotate(18 ${W / 2} ${H / 2})`} />;
        })}
      </svg>
    </AbsoluteFill>
  );
}

/** Toca um efeito sonoro de public/audio/sfx no quadro `at`. */
export function Sfx({ name, at, volume = 0.8 }: { name: string; at: number; volume?: number }) {
  return (
    <Sequence from={Math.max(0, Math.round(at))} layout="none" name={`som: ${name}`}>
      <Audio src={staticFile(`audio/sfx/${name}.wav`)} volume={volume} />
    </Sequence>
  );
}

/** Logo do app no canto, presente em quase todo o vídeo. */
export function Watermark() {
  return (
    <div style={{ position: 'absolute', top: SAFE.top + 18, right: SAFE.side, display: 'flex', alignItems: 'center', gap: 12, zIndex: 80 }}>
      <div style={{ width: 92, height: 92, borderRadius: 24, background: C.orange, display: 'grid', placeItems: 'center', boxShadow: '0 10px 30px rgba(255,106,19,.45)' }}>
        <TT height={50} fill={C.ink} dash={C.orange} />
      </div>
    </div>
  );
}

/**
 * Texto grande na área segura do topo, para quem assiste sem som.
 * As palavras entram uma a uma, com impacto; palavras entre *asteriscos* ficam em laranja.
 */
export function Caption({ text, sub, delay = 3 }: { text: string; sub?: string; delay?: number }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  let destaque = false;
  const palavras = text.split(' ').map((w) => {
    const ini = w.startsWith('*');
    if (ini) destaque = true;
    const item = { w: w.replace(/\*/g, ''), hi: destaque };
    if (w.endsWith('*') || w.endsWith('*.') || w.endsWith('*!') || w.endsWith('*?')) destaque = false;
    return item;
  });
  const barra = spring({ frame: frame - delay - palavras.length * 2, fps, config: { damping: 200 } });
  const p = spring({ frame: frame - delay - palavras.length * 2 - 4, fps, config: { damping: 200 } });
  return (
    <div style={{ position: 'absolute', top: SAFE.top + 20, left: SAFE.side, right: SAFE.side + 130 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0 22px' }}>
        {palavras.map(({ w, hi }, i) => {
          const s2 = spring({ frame: frame - delay - i * 2, fps, config: { damping: 11, stiffness: 180, mass: 0.6 } });
          return (
            <span
              key={i}
              style={{
                fontFamily: F.display,
                fontWeight: 800,
                fontStyle: 'italic',
                fontSize: 96,
                lineHeight: 1,
                color: hi ? C.orange : '#fff',
                display: 'inline-block',
                opacity: Math.min(1, s2 * 2),
                transform: `scale(${interpolate(s2, [0, 1], [2.2, 1])}) translateY(${(1 - s2) * -20}px)`,
                transformOrigin: '50% 60%',
                textShadow: '0 6px 24px rgba(0,0,0,.5)',
              }}>
              {w}
            </span>
          );
        })}
      </div>
      {sub && (
        <div style={{ fontFamily: F.body, fontWeight: 600, fontSize: 38, color: C.muted, marginTop: 14, opacity: p }}>{sub}</div>
      )}
      <div style={{ width: 140 * barra, height: 10, background: C.orange, borderRadius: 5, marginTop: 20 }} />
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
  const frame = useCurrentFrame();
  const ry = Math.sin(frame / 38) * 6;
  const rx = Math.cos(frame / 45) * 3;
  return (
    <div
      style={{
        position: 'absolute',
        left: (W - PHONE_W) / 2,
        top: top + (1 - p) * 140 + Math.sin(frame / 25) * 8,
        width: PHONE_W,
        height: PHONE_H,
        borderRadius: 96,
        background: '#050506',
        padding: 18,
        opacity: p,
        transform: `perspective(2200px) rotateY(${ry}deg) rotateX(${rx}deg) rotate(${tilt}deg)`,
        boxShadow: '0 60px 120px rgba(0,0,0,.55), 0 0 0 3px #2a2d33, 0 0 80px rgba(255,106,19,.18)',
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
  return (
    <>
      <Sfx name="clique" at={at} volume={0.9} />
      <TapDot x={x} y={y} at={at} />
    </>
  );
}

function TapDot({ x, y, at }: { x: number; y: number; at: number }) {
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
  sound = 'ding',
}: {
  children: React.ReactNode;
  delay: number;
  color?: string;
  top?: number;
  sound?: string;
}) {
  const p = useIn(delay, 16);
  return (
    <>
    <Sfx name={sound} at={delay} />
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
    </>
  );
}

export type Entrada = 'zoom' | 'esquerda' | 'direita' | 'cima' | 'giro';
/** Tipo de entrada da cena atual (definido em src/video.tsx). */
export const EntradaContext = createContext<Entrada>('zoom');

/**
 * Transição da cena: entra com um efeito (zoom, chicote para o lado, giro) com desfoque de
 * movimento e sai com um zoom rápido. O flash e o whoosh do corte ficam em src/video.tsx.
 */
export function SceneFade({ d, children }: { d: number; children: React.ReactNode }) {
  const frame = useCurrentFrame();
  const tipo = useContext(EntradaContext);
  const e = interpolate(frame, [0, 9], [0, 1], { ...clamp, easing: (t) => 1 - (1 - t) ** 3 });
  const s = interpolate(frame, [d - 6, d], [0, 1], clamp);
  const blur = (1 - e) * 26 + s * 18;
  let transform = '';
  if (tipo === 'zoom') transform = `scale(${1.35 - 0.35 * e})`;
  if (tipo === 'esquerda') transform = `translateX(${(1 - e) * W}px) skewX(${(1 - e) * -12}deg)`;
  if (tipo === 'direita') transform = `translateX(${(e - 1) * W}px) skewX(${(1 - e) * 12}deg)`;
  if (tipo === 'cima') transform = `translateY(${(1 - e) * H * 0.6}px)`;
  if (tipo === 'giro') transform = `rotate(${(1 - e) * -14}deg) scale(${1.4 - 0.4 * e})`;
  transform += ` scale(${1 + s * 0.12})`;
  return (
    <AbsoluteFill style={{ width: W, height: H, overflow: 'hidden', filter: blur > 0.3 ? `blur(${blur}px)` : undefined, opacity: 1 - s * 0.6 }}>
      <AbsoluteFill style={{ transform }}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
}
