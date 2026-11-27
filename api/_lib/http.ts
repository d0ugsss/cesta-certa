import { verifyToken } from './auth.js';
import { ensureSchema, getSetting } from './db.js';

export const FAMILY_CODE_KEY = 'family_code_hash';

export function json(data: unknown, status = 200): Response {
  return Response.json(data, { status, headers: { 'cache-control': 'no-store' } });
}

export function fail(message: string, status: number): Response {
  return json({ error: message }, status);
}

/** Confere o acesso da família. Devolve null se estiver tudo certo, ou a resposta de erro. */
export async function requireFamily(request: Request): Promise<Response | null> {
  await ensureSchema();
  const stored = await getSetting(FAMILY_CODE_KEY);
  if (!stored) return fail('A família ainda não criou o código de acesso.', 401);
  const token = (request.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!token || !verifyToken(token, stored)) return fail('Acesso expirado. Digite o código da família de novo.', 401);
  return null;
}

export async function readJson<T>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T;
  } catch {
    return null;
  }
}
