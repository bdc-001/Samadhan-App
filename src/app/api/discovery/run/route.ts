import { checkNewMail } from "@/server/engine";
import { json, refuseCrossSite } from "@/server/http";
import { loadState } from "@/server/state";
import { requireUser } from "@/server/viewer";

export async function POST(request: Request) {
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  try {
    const mailCheck = await checkNewMail(user);
    return json({ ...(await loadState(user)), mailCheck });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Could not check for new mail." }, 400);
  }
}
