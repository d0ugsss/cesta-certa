import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

/** Segredo do servidor. Vem das variáveis que a integração do Supabase já criou no Vercel. */
export function serverSecret(): string {
  const s = process.env.CESTA_SECRET || process.env.SUPABASE_JWT_SECRET || process.env.POSTGRES_PASSWORD;
  if (!s) throw new Error('Falta um segredo no servidor (CESTA_SECRET, SUPABASE_JWT_SECRET ou POSTGRES_PASSWORD).');
  return s;
}

const b64u = (b: Buffer) => b.toString('base64url');

/** Guarda o código da família como "sal:hash" (scrypt). */
export function hashCode(code: string, salt = randomBytes(16)): string {
  const hash = scryptSync(code.normalize('NFKC'), salt, 32);
  return `${b64u(salt)}:${b64u(hash)}`;
}

export function checkCode(code: string, stored: string): boolean {
  const [saltB64, hashB64] = stored.split(':');
  if (!saltB64 || !hashB64) return false;
  const expected = Buffer.from(hashB64, 'base64url');
  const got = scryptSync(code.normalize('NFKC'), Buffer.from(saltB64, 'base64url'), 32);
  return got.length === expected.length && timingSafeEqual(got, expected);
}

/** Versão do código: muda quando o código da família muda, e isso derruba os acessos antigos. */
const codeVersion = (storedHash: string) => createHash('sha256').update(storedHash).digest('base64url').slice(0, 12);

export function signToken(storedHash: string, secret = serverSecret(), now = Date.now()): string {
  const payload = b64u(Buffer.from(JSON.stringify({ v: 1, cv: codeVersion(storedHash), iat: Math.floor(now / 1000) })));
  const sig = b64u(createHmac('sha256', secret).update(payload).digest());
  return `${payload}.${sig}`;
}

export function verifyToken(token: string, storedHash: string, secret = serverSecret()): boolean {
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return false;
  const expected = createHmac('sha256', secret).update(payload).digest();
  const got = Buffer.from(sig, 'base64url');
  if (got.length !== expected.length || !timingSafeEqual(got, expected)) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return data.v === 1 && data.cv === codeVersion(storedHash);
  } catch {
    return false;
  }
}

const accountKey = (secret: string) => createHash('sha256').update(`${secret}:contas-dos-mercados`).digest();

/** Criptografa a senha de uma conta de mercado (AES-256-GCM). */
export function encryptSecret(plain: string, secret = serverSecret()): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', accountKey(secret), iv);
  const data = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map(b64u).join('.');
}

export function decryptSecret(enc: string, secret = serverSecret()): string {
  const [iv, tag, data] = enc.split('.').map((p) => Buffer.from(p, 'base64url'));
  const decipher = createDecipheriv('aes-256-gcm', accountKey(secret), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
}
