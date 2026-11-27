import { dbUrl, ensureSchema, getSetting } from './_lib/db.js';
import { FAMILY_CODE_KEY, json } from './_lib/http.js';

/** Diz ao app se o servidor está pronto e se a família já criou o código. */
export async function GET() {
  if (!dbUrl()) return json({ configured: false, hasFamily: false });
  try {
    await ensureSchema();
    return json({ configured: true, hasFamily: !!(await getSetting(FAMILY_CODE_KEY)) });
  } catch (err) {
    return json({ configured: false, hasFamily: false, error: String(err).slice(0, 200) }, 500);
  }
}
