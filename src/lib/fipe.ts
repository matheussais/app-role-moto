// Consulta à tabela FIPE de motos pela API pública gratuita (parallelum).
// Sem token: 500 consultas por dia por aparelho/IP. Com token gratuito: 1.000.
// Documentação: https://deividfortuna.github.io/fipe/v2

const BASE = 'https://parallelum.com.br/fipe/api/v2/motorcycles';
const TOKEN = process.env.EXPO_PUBLIC_FIPE_TOKEN;

export type NamedCode = { code: string; name: string };

export type FipeQuote = {
  /** Ex.: "R$ 45.000,00", como a FIPE informa. */
  price: string;
  brand: string;
  model: string;
  modelYear: number;
  fuel: string;
  codeFipe: string;
  /** Ex.: "dezembro de 2026" */
  referenceMonth: string;
};

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: TOKEN ? { 'X-Subscription-Token': TOKEN } : undefined,
  });
  if (res.status === 429) throw new Error('Limite de consultas da FIPE atingido hoje. Tente amanhã.');
  if (!res.ok) throw new Error('Não deu para consultar a FIPE agora.');
  return res.json() as Promise<T>;
}

export const fipeBrands = () => get<NamedCode[]>('/brands');
export const fipeModels = (brandId: string) => get<NamedCode[]>(`/brands/${brandId}/models`);
export const fipeYears = (brandId: string, modelId: string) =>
  get<NamedCode[]>(`/brands/${brandId}/models/${modelId}/years`);
export const fipeQuote = (brandId: string, modelId: string, yearId: string) =>
  get<FipeQuote>(`/brands/${brandId}/models/${modelId}/years/${yearId}`);

/** Converte "R$ 45.000,00" em 45000. */
export function parseFipePrice(price: string): number | null {
  const n = Number(price.replace(/[^\d,]/g, '').replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** Filtra uma lista pelo que a pessoa digitou, sem ligar para acento e maiúscula. */
export function filterByText<T extends NamedCode>(list: T[], text: string) {
  const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const terms = norm(text).split(/\s+/).filter(Boolean);
  return list.filter((x) => terms.every((t) => norm(x.name).includes(t)));
}
