/**
 * Ferramenta TEMPORÁRIA de mapeamento. Roda em São Paulo e lê páginas públicas
 * só dos sites dos mercados (lista fechada abaixo), para descobrir onde ficam
 * produtos e preços. Não faz login. Sai do projeto quando os conectores ficarem prontos.
 */

const ALLOWED = ['supermercadosbh.com.br', 'superbh.app', 'supermercadosrena.com.br', 'fliphtml5.com'];
const USER_AGENT = 'CestaCerta/0.1 (app de uso familiar; Mateus Leme-MG)';

function allowed(host: string): boolean {
  return ALLOWED.some((d) => host === d || host.endsWith(`.${d}`));
}

function visibleText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function GET(request: Request) {
  const target = new URL(request.url).searchParams.get('url') ?? '';
  let url: URL;
  try {
    url = new URL(target);
  } catch {
    return Response.json({ error: 'Passe ?url= com um endereço completo.' }, { status: 400 });
  }
  if (url.protocol !== 'https:' || !allowed(url.hostname)) {
    return Response.json({ error: 'Só sites dos mercados.' }, { status: 403 });
  }

  // ?post={json} envia um POST com esse corpo (ex.: busca de cidade do site do BH).
  const post = new URL(request.url).searchParams.get('post');
  const started = Date.now();
  try {
    const res = await fetch(url, {
      method: post ? 'POST' : 'GET',
      body: post ?? undefined,
      headers: {
        'user-agent': USER_AGENT,
        accept: 'text/html,application/json;q=0.9,*/*;q=0.5',
        ...(post ? { 'content-type': 'application/json' } : {}),
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(15_000),
    });
    const type = res.headers.get('content-type') ?? '';
    const body = await res.text();
    const base = {
      status: res.status,
      finalUrl: res.url,
      contentType: type,
      length: body.length,
      ms: Date.now() - started,
      region: process.env.VERCEL_REGION ?? 'local',
    };
    const find = new URL(request.url).searchParams.get('find');
    const urls = [...new Set(body.match(/https?:\/\/[a-z0-9.-]+[^"'`\s<>\\)]*/gi) ?? [])].slice(0, 120);
    const paths = [...new Set(body.match(/["'`](\/(?:api|v\d|graphql|ofertas?|produtos?|folhetos?|regi[aã]o|lojas?)[^"'`\s]*)["'`]/gi) ?? [])]
      .map((s) => s.slice(1, -1))
      .slice(0, 120);
    const around = find
      ? [...body.matchAll(new RegExp(find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'))]
          .slice(0, 15)
          .map((m) => body.slice(Math.max(0, m.index! - 200), m.index! + 300))
      : [];
    if (!type.includes('html')) {
      return Response.json({ ...base, urls, paths, around, body: body.slice(0, 20_000) }, { headers: { 'cache-control': 'no-store' } });
    }
    const links = [...body.matchAll(/<a\b[^>]*href="([^"#]+)"[^>]*>([\s\S]*?)<\/a>/gi)]
      .map((m) => ({ href: new URL(m[1], res.url).toString(), text: visibleText(m[2]).slice(0, 80) }))
      .filter((l, i, all) => all.findIndex((x) => x.href === l.href) === i)
      .slice(0, 250);
    const scripts = [...body.matchAll(/<script\b[^>]*src="([^"]+)"/gi)].map((m) => new URL(m[1], res.url).toString()).slice(0, 60);
    const apiHints = [...new Set(body.match(/https?:\/\/[^"'\s<>]*(?:api|graphql|catalog|produto|oferta|search|busca)[^"'\s<>]*/gi) ?? [])].slice(0, 60);
    const iframes = [...body.matchAll(/<iframe\b[^>]*src="([^"]+)"/gi)].map((m) => new URL(m[1], res.url).toString());
    const images = [...body.matchAll(/<img\b[^>]*src="([^"]+)"/gi)].map((m) => new URL(m[1], res.url).toString()).slice(0, 40);
    return Response.json(
      {
        ...base,
        title: body.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]?.trim() ?? null,
        text: visibleText(body).slice(0, 4000),
        links,
        scripts,
        apiHints,
        iframes,
        images,
        hasNextData: body.includes('__NEXT_DATA__'),
        urls,
        paths,
        around,
        jsonLd: [...body.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1].slice(0, 2000)).slice(0, 5),
      },
      { headers: { 'cache-control': 'no-store' } },
    );
  } catch (err) {
    return Response.json({ error: String(err).slice(0, 300), ms: Date.now() - started }, { status: 502 });
  }
}
