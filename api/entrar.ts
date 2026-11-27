import { checkCode, hashCode, signToken } from './_lib/auth.js';
import { ensureSchema, getSetting, setSetting } from './_lib/db.js';
import { FAMILY_CODE_KEY, fail, json, readJson } from './_lib/http.js';

const ATTEMPTS_KEY = 'login_failures';
const MAX_FAILURES = 10;
const WINDOW_MS = 15 * 60_000;

/**
 * Entrar com o código da família. Se ainda não existe código, o primeiro acesso cria.
 * Depois de 10 erros em 15 minutos, bloqueia novas tentativas por um tempo.
 */
export async function POST(request: Request) {
  await ensureSchema();
  const body = await readJson<{ codigo?: string }>(request);
  const code = (body?.codigo ?? '').trim();
  if (code.length < 6) return fail('O código precisa ter pelo menos 6 caracteres.', 400);

  const stored = await getSetting(FAMILY_CODE_KEY);
  if (!stored) {
    const hash = hashCode(code);
    await setSetting(FAMILY_CODE_KEY, hash);
    return json({ token: signToken(hash), created: true });
  }

  const raw = await getSetting(ATTEMPTS_KEY);
  const now = Date.now();
  const failures = (raw ? (JSON.parse(raw) as number[]) : []).filter((t) => now - t < WINDOW_MS);
  if (failures.length >= MAX_FAILURES) return fail('Muitas tentativas erradas. Espere 15 minutos.', 429);

  if (!checkCode(code, stored)) {
    await setSetting(ATTEMPTS_KEY, JSON.stringify([...failures, now]));
    return fail('Código da família errado.', 401);
  }
  return json({ token: signToken(stored), created: false });
}
