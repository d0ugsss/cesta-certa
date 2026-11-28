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
    estadoNome?: string;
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
      cache: 'no-store',
      headers: { 'user-agent': USER_AGENT, accept: 'application/json' },
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) throw new Error(`o site respondeu ${res.status}`);
    const body = (await res.json()) as Resposta;
    if (!body.isValid) throw new Error(body.notifications?.[0]?.message ?? 'resposta inválida');
    const sourceUrl = 'https://www.supermercadosbh.com.br/';
    const d = body.data;
    if (d === null) return { items: [], sourceUrl, note: 'Nenhuma oferta publicada para Mateus Leme.' };
    if (!d || !Array.isArray(d.produtoOfertas) || d.municipioNome?.trim().toUpperCase() !== 'MATEUS LEME'
      || (d.estadoNome && d.estadoNome !== 'MINAS GERAIS')) throw new Error('Região ou catálogo inesperado.');
    const start = d.dataVigenciaInicio?.slice(0, 10);
    const validUntil = d.dataVigenciaFim?.slice(0, 10);
    if (!start || !validUntil || !/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(validUntil)
      || start > validUntil) throw new Error('Período de validade desconhecido.');
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
    if (today < start || today > validUntil) {
      return { items: [], sourceUrl, note: 'O encarte publicado está fora da validade.' };
    }
    const items: Collected[] = d.produtoOfertas
      .filter((o): o is Oferta & { titulo: string; precoPor: number } => typeof o.titulo === 'string' && !!o.titulo.trim() && Number.isFinite(o.precoPor) && typeof o.precoPor === 'number' && o.precoPor > 0)
      .map((o) => ({
        name: o.titulo.trim(),
        price: Math.round(o.precoPor * 100) / 100,
        referencePrice: typeof o.precoDe === 'number' && Number.isFinite(o.precoDe) && o.precoDe > o.precoPor ? o.precoDe : undefined,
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
