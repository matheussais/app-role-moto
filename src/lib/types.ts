export type Rider = {
  id: string;
  name: string;
  initials: string;
  /** Cor da moto, usada no pino do mapa. */
  color: string;
  bike: string;
  /** Foto do perfil, mostrada como bolinha no mapa. */
  photoUrl?: string | null;
};

export type LivePosition = {
  userId: string;
  latitude: number;
  longitude: number;
  /** Velocidade em km/h no momento da leitura, quando o GPS informa. */
  speedKmh: number | null;
  updatedAt: string;
};

export type RoutePoint = {
  latitude: number;
  longitude: number;
  /** Milissegundos desde 1970. */
  timestamp: number;
  /** Velocidade em m/s informada pelo GPS, quando houver. */
  speed?: number | null;
};

export type RideStats = {
  distanceKm: number;
  movingMinutes: number;
  avgSpeedKmh: number;
  maxSpeedKmh: number;
};

export type Post = {
  id: string;
  author: Rider;
  title: string;
  caption: string;
  createdAt: string;
  stats: RideStats;
  route: RoutePoint[];
  mediaUris: string[];
  tagged: Rider[];
  /** Post de alguém que a pessoa não segue, mostrado como sugestão no feed. */
  suggested?: boolean;
};
