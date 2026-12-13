import { approveCase } from "@/server/engine";
import { json, refuseCrossSite } from "@/server/http";
import { loadCase } from "@/server/state";
import { requireUser } from "@/server/viewer";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const { id } = await context.params;
  const body = (await request.json()) as { authorised?: boolean };
  try {
    await approveCase(user, id, Boolean(body.authorised));
    return json(await loadCase(user, id));
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Approval failed." }, 400);
  }
}
