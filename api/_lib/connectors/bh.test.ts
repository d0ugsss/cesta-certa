import { afterEach, expect, it, vi } from 'vitest';
import { bh } from './bh';

const publication = { municipioNome: 'MATEUS LEME', estadoNome: 'MINAS GERAIS',
  dataVigenciaInicio: '2026-11-27T00:00:00-03:00', dataVigenciaFim: '2026-11-29T23:59:00-03:00',
  produtoOfertas: [{titulo: 'Café 500g', precoPor: 22.98}] };

function source(data: typeof publication) {
  vi.useFakeTimers().setSystemTime(new Date('2026-11-28T12:00:00Z'));
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({isValid: true, data})));
}
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
it('relê a publicação de Mateus Leme a cada nova consulta', async () => {
  source(publication);
  expect((await bh.collect()).items[0].price).toBe(22.98);
  await bh.collect();
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(fetch).toHaveBeenCalledWith(expect.stringContaining('MATEUS+LEME'), expect.objectContaining({cache: 'no-store'}));
});
it.each(['2026-11-26T12:00:00Z', '2026-11-30T03:05:00Z'])('rejeita encarte fora da vigência em %s', async day => {
  source(publication);
  vi.setSystemTime(new Date(day));
  expect((await bh.collect()).items).toEqual([]);
});
it('rejeita publicação de outra cidade', async () => {
  source({...publication, municipioNome: 'BETIM'});
  await expect(bh.collect()).rejects.toThrow(/Região/);
});
