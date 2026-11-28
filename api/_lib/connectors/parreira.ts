import { parse } from 'node-html-parser';
import type { Collected, Connector } from '../robot.js';

// Páginas compartilhadas pela família a partir da unidade Centro de Mateus Leme.
const pages = [
  'https://ofertas.mobilesim.com.br/?hash=YS0yMTYtNjk1Njk=',
  'https://ofertas.mobilesim.com.br/?hash=YS0yMTYtNjk3OTY=',
];

function publishedPrice(text: string) {
  const match = text.trim().match(/^R\$\s*((?:\d{1,3}(?:\.\d{3})+|\d+),\d{2})$/);
  return match ? Number(match[1].replace(/\./g, '').replace(',', '.')) : NaN;
}

export function readParreiraPage(html: string, sourceUrl: string, today: string): Collected | null {
  const page = parse(html);
  if (page.querySelector('head title')?.text.trim() !== 'Parreira' ||
      !page.querySelector('a[href="https://play.google.com/store/apps/details?id=com.VRSoft.G573"]')) {
    throw new Error('A página não identifica o Clube Parreira.');
  }
  const validity = page.querySelector('#validity')?.text.trim().match(/^Oferta válida até (\d{2})\/(\d{2})\/(\d{4})$/i);
  if (!validity) throw new Error('Validade indisponível.');
  const [, day, month, year] = validity;
  const validUntil = `${year}-${month}-${day}`;
  const stamp = Date.parse(validUntil + 'T00:00:00Z');
  if (!Number.isFinite(stamp) || new Date(stamp).toISOString().slice(0, 10) !== validUntil) throw new Error('Validade inválida.');
  if (validUntil < today) return null;

  const name = page.querySelector('#title')?.text.trim();
  const offer = page.querySelector('#offer');
  // As duas páginas identificam o preço por unidade. Condições e vendas por peso
  // precisam ser interpretadas antes de usar o número na comparação.
  if (offer?.querySelector('#kg')?.text.trim().toLowerCase() !== 'und' || page.querySelector('#comments')?.text.trim()) {
    throw new Error('Condições de compra não reconhecidas.');
  }
  offer.querySelector('#kg')?.remove();
  const price = publishedPrice(offer.text);
  if (!name || !(price > 0)) throw new Error('Produto ou preço indisponível.');
  const previous = page.querySelector('#price');
  previous?.querySelector('#kg')?.remove();
  const reference = previous && !previous.classList.contains('d-none') && /^\s*De:/i.test(previous.text)
    ? publishedPrice(previous.text.replace(/^\s*De:\s*/i, '')) : NaN;
  return {name, price, kind: 'oferta', validUntil, sourceUrl, referencePrice: reference > price ? reference : undefined};
}

export const parreira: Connector = {
  storeId: 'parreira',
  source: 'app',
  sourceLabel: 'Clube Parreira · Centro',
  async collect() {
    const responses = await Promise.allSettled(pages.map(async sourceUrl => {
      const response = await fetch(sourceUrl, {cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(12_000)});
      if (response.status === 404 || response.status === 410) return null;
      if (!response.ok) throw new Error('Página indisponível.');
      const html = await response.text();
      const today = new Intl.DateTimeFormat('en-CA', {timeZone: 'America/Sao_Paulo'}).format(new Date());
      return readParreiraPage(html, sourceUrl, today);
    }));
    const failures = responses.filter(r => r.status === 'rejected').length;
    if (failures === pages.length) throw new Error('As páginas do Clube Parreira estão indisponíveis.');
    const items = responses.flatMap(r => r.status === 'fulfilled' && r.value ? [r.value] : []);
    const note = failures ? `Consulta parcial. ${failures} página(s) indisponível(is).` : `${items.length} preço(s) vigente(s) nos produtos compartilhados.`;
    return {items, note, sourceUrl: 'https://lnk.bio/parreira'};
  },
};
