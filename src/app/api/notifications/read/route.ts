import { json, refuseCrossSite } from "@/server/http";
import { markNotificationsRead } from "@/server/notify";
import { loadState } from "@/server/state";
import { requireUser } from "@/server/viewer";

export async function POST(request: Request) {
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  await markNotificationsRead(user.id);
  return json(await loadState(user));
}
