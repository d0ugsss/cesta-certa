import { db } from './_lib/db.js';
import { fail, json, readJson, requireFamily } from './_lib/http.js';

interface ListIn {
  id: string;
  name: string;
  kind: string;
  items: unknown[];
}

/** Salva as listas da família. Quem salvar por último vence. */
export async function PUT(request: Request) {
  const denied = await requireFamily(request);
  if (denied) return denied;
  const body = await readJson<{ lists?: ListIn[] }>(request);
  const lists = body?.lists;
  if (!Array.isArray(lists) || lists.length > 50) return fail('Listas inválidas.', 400);
  const sql = db();
  for (const l of lists) {
    if (typeof l.id !== 'string' || typeof l.name !== 'string' || !Array.isArray(l.items)) return fail('Lista inválida.', 400);
    await sql`
      insert into cesta.lists (id, name, kind, items, updated_at)
      values (${l.id}, ${l.name}, ${l.kind === 'modelo' ? 'modelo' : 'rapida'}, ${sql.json(l.items as never)}, now())
      on conflict (id) do update set name = excluded.name, kind = excluded.kind, items = excluded.items, updated_at = now()
    `;
  }
  return json({ saved: lists.length, at: new Date().toISOString() });
}
