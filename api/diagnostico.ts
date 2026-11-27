/**
 * Diagnóstico: roda na região de São Paulo do Vercel (gru1) e verifica se as páginas
 * públicas dos mercados de Mateus Leme respondem de lá. Só lê o código de resposta e o
 * título da página. Não faz login nem busca produtos.
 */

const TARGETS = [
  { store: 'bh', label: 'Site Supermercados BH', url: 'https://www.supermercadosbh.com.br/' },
  { store: 'rena', label: 'Loja Rena em Casa', url: 'https://www.renaemcasa.com.br/' },
  { store: 'rena', label: 'Jornal de Ofertas do Rena', url: 'https://www.supermercadosrena.com.br/jornal-de-ofertas/' },
  { store: 'parreira', label: 'Site Supermercado Parreira', url: 'https://www.supermercadoparreira.com.br/' },
];

const USER_AGENT = 'CestaCerta/0.1 (app de uso familiar; Mateus Leme-MG)';

async function check(t: (typeof TARGETS)[number]) {
  const started = Date.now();
  try {
    const res = await fetch(t.url, {
      headers: { 'user-agent': USER_AGENT, accept: 'text/html' },
      redirect: 'follow',
      signal: AbortSignal.timeout(10_000),
    });
    const html = (await res.text()).slice(0, 20_000);
    const title = html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]?.trim().slice(0, 120) ?? null;
    return {
      ...t,
      ok: res.ok,
      status: res.status,
      finalUrl: res.url,
      server: res.headers.get('server'),
      title,
      ms: Date.now() - started,
    };
  } catch (err) {
    return { ...t, ok: false, status: null, error: String(err).slice(0, 200), ms: Date.now() - started };
  }
}

export async function GET() {
  const results = await Promise.all(TARGETS.map(check));
  return Response.json(
    {
      region: process.env.VERCEL_REGION ?? 'local',
      checkedAt: new Date().toISOString(),
      results,
    },
    { headers: { 'cache-control': 'no-store' } },
  );
}
