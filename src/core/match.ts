import type { BrandRule } from './types';

/**
 * Liga um item da lista a um produto lido no mercado, sem chute:
 * - todas as palavras importantes do item precisam estar no nome do produto;
 * - se o item diz o tamanho (500 g, 1 L, 5 kg), o produto tem que ter o mesmo tamanho.
 * Quem escreve o item decide o quanto ele é amplo: "Café 500 g" aceita qualquer café de 500 g,
 * "Café Pilão 500 g" só aceita o Pilão.
 */

const STOP = new Set(['de', 'da', 'do', 'das', 'dos', 'com', 'e', 'em', 'para', 'tipo', 'pct', 'pcte', 'pacote', 'cx', 'caixa', 'un', 'und', 'unid', 'lt', 'lata', 'garrafa', 'pet', 'sache', 'kit', 'c']);

export function normalize(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[’'`´]/g, '')
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/[^a-z0-9. ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface Size {
  /** Em gramas, mililitros ou unidades. */
  amount: number;
  dim: 'massa' | 'volume' | 'unidade';
}

const UNIT: Record<string, { mult: number; dim: Size['dim'] }> = {
  kg: { mult: 1000, dim: 'massa' },
  k: { mult: 1000, dim: 'massa' },
  g: { mult: 1, dim: 'massa' },
  gr: { mult: 1, dim: 'massa' },
  l: { mult: 1000, dim: 'volume' },
  lt: { mult: 1000, dim: 'volume' },
  litro: { mult: 1000, dim: 'volume' },
  litros: { mult: 1000, dim: 'volume' },
  ml: { mult: 1, dim: 'volume' },
  rolos: { mult: 1, dim: 'unidade' },
  rolo: { mult: 1, dim: 'unidade' },
  un: { mult: 1, dim: 'unidade' },
};

const SIZE_RE = /(\d+(?:\.\d+)?)\s*(kg|k|gr|g|litros|litro|lt|l|ml|rolos|rolo|un)\b/;

export function parseSize(text: string): Size | null {
  const m = normalize(text).match(SIZE_RE);
  if (!m) return null;
  const u = UNIT[m[2]];
  return { amount: Math.round(Number(m[1]) * u.mult * 1000) / 1000, dim: u.dim };
}

function words(text: string): string[] {
  return normalize(text)
    .replace(new RegExp(SIZE_RE.source, 'g'), ' ')
    .split(' ')
    .map((w) => w.replace(/\.$/, ''))
    .filter((w) => w.length > 1 && !STOP.has(w) && !/^\d+(\.\d+)?$/.test(w));
}

/** Plural simples: "ovos" casa com "ovo", "biscoitos" com "biscoito". */
function sameWord(a: string, b: string): boolean {
  if (a === b) return true;
  const strip = (w: string) => w.replace(/(oes|aes|es|s)$/, '');
  return a.length >= 4 && b.length >= 4 && strip(a) === strip(b);
}

/** Kit, "c/2", "leve 3 pague 2": o preço não é de uma unidade. */
export function isMultipack(text: string): boolean {
  return /\bkit\b|\bc\/\s*[2-9]|\bleve\s+\d|\bpack\b|\bfardo\b/i.test(text);
}

export function matchesProduct(itemName: string, productName: string, _rule: BrandRule = 'qualquer'): boolean {
  if (isMultipack(productName) && !isMultipack(itemName)) return false;
  const need = words(itemName);
  if (need.length === 0) return false;
  const have = words(productName);
  if (!need.every((w) => have.some((h) => sameWord(w, h)))) return false;
  const a = parseSize(itemName);
  if (!a) return true;
  const b = parseSize(productName);
  return !!b && a.dim === b.dim && a.amount === b.amount;
}
