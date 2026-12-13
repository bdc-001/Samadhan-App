import { simulateMerchantReply } from "@/server/engine";
import { json, refuseCrossSite } from "@/server/http";
import { loadCase } from "@/server/state";
import { requireUser } from "@/server/viewer";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const { id } = await context.params;
  const body = (await request.json()) as { kind?: string };
  try {
    await simulateMerchantReply(user, id, body.kind ?? "approved");
    return json(await loadCase(user, id));
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Could not apply the reply." }, 400);
  }
}
