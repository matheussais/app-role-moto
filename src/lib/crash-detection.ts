// Detecção de queda pelo acelerômetro do celular.
//
// Uma queda costuma ter: a moto andando, um impacto forte (pico de aceleração)
// e, logo depois, o celular parado (no chão ou no bolso de quem caiu).
// Só dispara quando os três acontecem, para evitar alarme por buraco ou
// por o celular cair da mão com a moto parada.

export type AccelSample = { t: number; x: number; y: number; z: number };

export const CRASH_CONFIG = {
  /** Pico de aceleração considerado impacto, em g. */
  impactG: 4,
  /** Velocidade mínima antes do impacto (km/h). Parado, não é queda de moto. */
  minSpeedKmh: 20,
  /** Depois do impacto, quanto tempo o celular precisa ficar quase parado (ms). */
  stillMs: 6_000,
  /** Variação aceita para "quase parado" em torno de 1 g. */
  stillToleranceG: 0.25,
  /** Tempo máximo entre o impacto e o fim da checagem (ms). */
  windowMs: 12_000,
};

type State = { kind: 'idle' } | { kind: 'impact'; at: number; stillSince: number | null };

export class CrashDetector {
  private state: State = { kind: 'idle' };
  private speedKmh = 0;
  private speedAt = 0;

  constructor(private cfg = CRASH_CONFIG) {}

  /** Velocidade do GPS. Usada para saber se a moto estava andando. */
  setSpeed(kmh: number | null, at: number) {
    if (kmh == null) return;
    this.speedKmh = kmh;
    this.speedAt = at;
  }

  /** Recebe uma leitura do acelerômetro. Retorna true quando detecta uma queda. */
  push(s: AccelSample): boolean {
    const g = Math.sqrt(s.x * s.x + s.y * s.y + s.z * s.z);
    const movingRecently = this.speedKmh >= this.cfg.minSpeedKmh && s.t - this.speedAt < 15_000;

    if (this.state.kind === 'idle') {
      if (g >= this.cfg.impactG && movingRecently) this.state = { kind: 'impact', at: s.t, stillSince: null };
      return false;
    }

    // Já houve impacto: espera o celular ficar parado.
    const st = this.state;
    if (s.t - st.at > this.cfg.windowMs) {
      this.state = { kind: 'idle' };
      return false;
    }
    const still = Math.abs(g - 1) <= this.cfg.stillToleranceG;
    if (!still) {
      st.stillSince = null;
      return false;
    }
    st.stillSince ??= s.t;
    if (s.t - st.stillSince >= this.cfg.stillMs) {
      this.state = { kind: 'idle' };
      return true;
    }
    return false;
  }

  reset() {
    this.state = { kind: 'idle' };
  }
}

/** Mensagem enviada ao contato de emergência. */
export function emergencyMessage(name: string, lat: number, lon: number) {
  return (
    `ALERTA DE QUEDA: o app Rolê de Moto detectou uma possível queda de ${name} ` +
    `e a pessoa não respondeu. Última localização: https://maps.google.com/?q=${lat.toFixed(5)},${lon.toFixed(5)}`
  );
}
