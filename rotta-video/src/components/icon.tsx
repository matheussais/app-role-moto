import React from 'react';

// Ícones simples em SVG (traço), no estilo dos ícones do app. Sem emoji: o render
// do vídeo não depende das fontes de emoji do computador.
const P: Record<string, string> = {
  pin: 'M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z M12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  fuel: 'M4 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16 M3 21h13 M7 8h5 M15 9l3 2v7a1.5 1.5 0 0 0 3 0V8l-3-3',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M12 2v2 M12 20v2 M4.9 4.9l1.4 1.4 M17.7 17.7l1.4 1.4 M2 12h2 M20 12h2 M4.9 19.1l1.4-1.4 M17.7 6.3l1.4-1.4',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  mic: 'M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3z M19 11a7 7 0 0 1-14 0 M12 18v3',
  bell: 'M6 16V11a6 6 0 1 1 12 0v5l2 2H4z M10 21h4',
  wrench: 'M14.7 6.3a4 4 0 0 0-5.4 5.2L3 17.8V21h3.2l6.3-6.3a4 4 0 0 0 5.2-5.4l-2.5 2.5-2.8-.7-.7-2.8z',
  calendar: 'M4 6h16v15H4z M4 10h16 M8 3v4 M16 3v4',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z M8.5 12l2.5 2.5 4.5-5',
  users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M2 21a7 7 0 0 1 14 0 M16 3.5a4 4 0 0 1 0 7.5 M22 21a7 7 0 0 0-4.5-6.5',
  share: 'M12 15V3 M7 8l5-5 5 5 M5 13v7h14v-7',
  alert: 'M12 3l10 18H2z M12 10v5 M12 18v.5',
  view: 'M3 18l6-8 4 5 3-4 5 7z M17 7a2 2 0 1 0 0-.1',
  link: 'M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1 M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1',
  moto: 'M5 18a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M19 18a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M5 15h5l4-6h3l2 6 M8 9h4',
  bike: 'M5.5 18a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z M18.5 18a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z M5.5 14.5L9 8h6l3.5 6.5 M12 14.5L9 8 M14 5h3',
  mountain: 'M2 20l7-12 4 6 3-4 6 10z',
  flag: 'M5 21V4 M5 4h12l-2 4 2 4H5',
};

export function Icon({ name, size = 32, color = 'currentColor', stroke = 2.2 }: { name: keyof typeof P | string; size?: number; color?: string; stroke?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
      <path d={P[name]} />
    </svg>
  );
}
