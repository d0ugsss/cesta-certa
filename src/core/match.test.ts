import { describe, expect, it } from 'vitest';
import { matchesProduct, parseSize } from './match';

describe('tamanho', () => {
  it('entende os jeitos de escrever', () => {
    expect(parseSize('CAFÉ BH PCTE. 500g')).toEqual({ amount: 500, dim: 'massa' });
    expect(parseSize('Arroz tipo 1 · 5 kg')).toEqual({ amount: 5000, dim: 'massa' });
    expect(parseSize('DETERGENTE EM PÓ OMO CX. 1,4kg')).toEqual({ amount: 1400, dim: 'massa' });
    expect(parseSize('Leite integral 1 L')).toEqual({ amount: 1000, dim: 'volume' });
    expect(parseSize('CERVEJA LATÃO 473ml')).toEqual({ amount: 473, dim: 'volume' });
  });
});

describe('ligar item da lista a produto do mercado', () => {
  it('liga quando todas as palavras e o tamanho batem', () => {
    expect(matchesProduct('Café · 500 g', 'CAFÉ BH PCTE. 500g')).toBe(true);
    expect(matchesProduct('Kit maionese 500g', 'KIT MAIONESE HELLMANN’S 500g c/2')).toBe(true);
    expect(matchesProduct('Linguiça mista', 'LINGUIÇA MISTA PERDIGÃO kg')).toBe(true);
  });

  it('não liga quando falta uma palavra do item', () => {
    expect(matchesProduct('Café torrado · 500 g', 'CAFÉ BH PCTE. 500g')).toBe(false);
    expect(matchesProduct('Leite integral 1 L', 'LEITE DESNATADO 1L')).toBe(false);
    expect(matchesProduct('Café Pilão 500 g', 'CAFÉ BH PCTE. 500g')).toBe(false);
  });

  it('não liga item de uma unidade a kit ou leve-pague', () => {
    expect(matchesProduct('Maionese 500g', 'KIT MAIONESE HELLMANN’S 500g c/2')).toBe(false);
    expect(matchesProduct('Sabão em pó', 'SABÃO EM PÓ OMO leve 3 pague 2')).toBe(false);
  });

  it('não liga quando o tamanho é diferente', () => {
    expect(matchesProduct('Café 250 g', 'CAFÉ BH PCTE. 500g')).toBe(false);
    expect(matchesProduct('Detergente 500 ml', 'DETERGENTE EM PÓ OMO CX. 1,4kg')).toBe(false);
    expect(matchesProduct('Café 500 g', 'CAFÉ SOLÚVEL')).toBe(false);
  });
});
