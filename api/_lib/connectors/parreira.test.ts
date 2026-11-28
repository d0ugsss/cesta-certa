import { expect, it } from 'vitest';
import { readParreiraPage } from './parreira';

const url = 'https://ofertas.mobilesim.com.br/';
const page = (visible = true) => `<html><head><title>Parreira</title></head><body>
  <a href="https://play.google.com/store/apps/details?id=com.VRSoft.G573">App</a>
  <div id="title">Café 500g</div><div id="price" class="${visible ? '' : 'd-none'}">De: R$ 27,89 <span id="kg">und</span></div>
  <div id="offer"><br>R$ 26,98 <span id="kg">und</span></div><div id="comments"></div>
  <div id="validity">Oferta válida até 28/11/2026</div></body></html>`;
it('lê o preço atual e o valor de referência visível', () => {
  expect(readParreiraPage(page(), url, '2026-11-28')).toMatchObject({price: 26.98, referencePrice: 27.89, validUntil:'2026-11-28', sourceUrl:url});
  expect(readParreiraPage(page(false), url, '2026-11-28')?.referencePrice).toBeUndefined();
});
it('exclui a oferta vencida inclusive quando o campo De é visível', () => {
  expect(readParreiraPage(page(), url, '2026-11-29')).toBeNull();
});
it('rejeita outra rede e condições de compra que mudam o preço', () => {
  expect(() => readParreiraPage(page().replace('<title>Parreira', '<title>Outra Loja'), url, '2026-11-28')).toThrow();
  expect(() => readParreiraPage(page().replace('id="comments">','id="comments">Acima de 3 unidades'), url, '2026-11-28')).toThrow();
});
