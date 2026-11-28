import { dbUrl } from './_lib/db.js';
import { json, requireFamily } from './_lib/http.js';
import { runRobot } from './_lib/robot.js';

export async function POST(request: Request) {
  if (dbUrl()) {
    const denied = await requireFamily(request);
    if (denied) return denied;
  }
  return json(await runRobot());
}
