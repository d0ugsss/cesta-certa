import { runRobot } from './_lib/robot.js';
import { fail, json, requireFamily } from './_lib/http.js';

/** Agendamento diário do Vercel (6h de Brasília). */
export async function GET(request: Request) {
  const ua = request.headers.get('user-agent') ?? '';
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get('authorization') ?? '';
  const fromCron = secret ? auth === `Bearer ${secret}` : ua.startsWith('vercel-cron');
  if (!fromCron) return fail('Use o botão “Atualizar preços agora” no app.', 403);
  return json(await runRobot());
}

/** Botão “Atualizar preços agora”, só para a família. */
export async function POST(request: Request) {
  const denied = await requireFamily(request);
  if (denied) return denied;
  return json(await runRobot());
}
