import type { Collected, Connector } from '../robot.js';

/**
 * Supermercados BH: ofertas da semana que o próprio site do BH mostra para a região
 * de Mateus Leme (escolha "Mateus Leme - (MG)" em supermercadosbh.com.br para conferir).
 * É o mesmo endereço público que a página do BH usa. Sem login.
 */
const API = 'https://superbh.app/site-api/api/mov-oferta/vigente';
const REGION = { value: 'MATEUS LEME@MG', text: 'MATEUS LEME - (MG)' };
const USER_AGENT = 'CestaCerta/0.1 (app de uso familiar; Mateus Leme-MG)';

interface Oferta {
  titulo?: string;
  precoPor?: number | null;
  precoDe?: number | null;
  imagem?: { contentPath?: string } | null;
}

interface Resposta {
  isValid?: boolean;
  notifications?: { message?: string }[];
  data?: {
    titulo?: string;
    dataVigenciaInicio?: string;
    dataVigenciaFim?: string;
    municipioNome?: string;
    produtoOfertas?: Oferta[];
  } | null;
}

export const bh: Connector = {
  storeId: 'bh',
  source: 'site',
  sourceLabel: 'Site Supermercados BH · ofertas de Mateus Leme',
  async collect() {
    const res = await fetch(`${API}?${new URLSearchParams(REGION)}`, {
      headers: { 'user-agent': USER_AGENT, accept: 'application/json' },
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) throw new Error(`o site respondeu ${res.status}`);
    const body = (await res.json()) as Resposta;
    if (!body.isValid) throw new Error(body.notifications?.[0]?.message ?? 'resposta inválida');
    const sourceUrl = 'https://www.supermercadosbh.com.br/';
    const d = body.data;
    if (!d || !d.produtoOfertas?.length) {
      return { items: [], sourceUrl, note: 'O BH não tem ofertas publicadas hoje para Mateus Leme.' };
    }
    // "2026-11-27T23:59:00-03:00" -> "2026-11-27" (já está no horário de Brasília)
    const validUntil = d.dataVigenciaFim?.slice(0, 10);
    const items: Collected[] = d.produtoOfertas
      .filter((o): o is Oferta & { titulo: string; precoPor: number } => !!o.titulo && typeof o.precoPor === 'number' && o.precoPor > 0)
      .map((o) => ({
        name: o.titulo.trim(),
        price: Math.round(o.precoPor * 100) / 100,
        kind: 'oferta' as const,
        validUntil,
        imageUrl: o.imagem?.contentPath ?? undefined,
      }));
    return {
      items,
      sourceUrl,
      note: `${items.length} ofertas lidas: “${d.titulo ?? 'ofertas'}”, válidas até ${validUntil?.split('-').reverse().join('/')}.`,
    };
  },
};
