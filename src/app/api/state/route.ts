import { processDueForUser } from "@/server/engine";
import { json } from "@/server/http";
import { loadState } from "@/server/state";
import { requireUser } from "@/server/viewer";

export async function GET(request: Request) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  await processDueForUser(user);
  return json(await loadState(user));
}
