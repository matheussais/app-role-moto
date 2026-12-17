import Svg, { Circle, Polyline } from 'react-native-svg';

import { Accent } from '@/constants/theme';

type Props = {
  /** [latitude, longitude] */
  points: [number, number][];
  width: number;
  height: number;
  color?: string;
  background?: string;
};

/** Miniatura do traçado de uma rota, sem mapa por baixo. */
export function RouteThumb({ points, width, height, color = Accent, background = '#E6E4DB' }: Props) {
  if (points.length < 2) return null;
  const lats = points.map((p) => p[0]);
  const lons = points.map((p) => p[1]);
  const [minLat, maxLat, minLon, maxLon] = [Math.min(...lats), Math.max(...lats), Math.min(...lons), Math.max(...lons)];
  // Corrige a escala da longitude pela latitude para o desenho não ficar achatado.
  const kx = Math.cos(((minLat + maxLat) / 2) * (Math.PI / 180));
  const spanX = (maxLon - minLon) * kx || 1e-6;
  const spanY = maxLat - minLat || 1e-6;
  const pad = 10;
  const scale = Math.min((width - pad * 2) / spanX, (height - pad * 2) / spanY);
  const ox = (width - spanX * scale) / 2;
  const oy = (height - spanY * scale) / 2;
  const xy = (p: [number, number]) => [ox + (p[1] - minLon) * kx * scale, oy + (maxLat - p[0]) * scale] as const;
  const pts = points.map((p) => xy(p).join(',')).join(' ');
  const [sx, sy] = xy(points[0]);
  const [ex, ey] = xy(points[points.length - 1]);

  return (
    <Svg width={width} height={height} style={{ backgroundColor: background, borderRadius: 14 }}>
      <Polyline points={pts} fill="none" stroke="#fff" strokeWidth={7} strokeLinejoin="round" strokeLinecap="round" />
      <Polyline
        points={pts}
        fill="none"
        stroke={color}
        strokeWidth={3.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <Circle cx={sx} cy={sy} r={5} fill="#111" stroke="#fff" strokeWidth={2} />
      <Circle cx={ex} cy={ey} r={5} fill={color} stroke="#fff" strokeWidth={2} />
    </Svg>
  );
}
