import { advanceDemoClock } from "@/server/engine";
import { json, refuseCrossSite } from "@/server/http";
import { loadState } from "@/server/state";
import { requireUser } from "@/server/viewer";

export async function POST(request: Request) {
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  try {
    const demoNow = await advanceDemoClock(user, 3);
    return json({ ...(await loadState(user)), demoNow });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Could not advance the demonstration clock." }, 400);
  }
}
