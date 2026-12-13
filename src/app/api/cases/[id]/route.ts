import { processDueActions } from "@/server/engine";
import { json } from "@/server/http";
import { loadCase } from "@/server/state";
import { requireUser } from "@/server/viewer";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const { id } = await context.params;
  await processDueActions(user, id);
  const detail = await loadCase(user, id);
  if (!detail) return json({ error: "Case not found" }, 404);
  return json(detail);
}
