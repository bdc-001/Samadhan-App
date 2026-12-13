import { answerFollowUpOrSettlement } from "@/server/engine";
import { json, refuseCrossSite } from "@/server/http";
import { loadState } from "@/server/state";
import { requireUser } from "@/server/viewer";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const { id } = await context.params;
  const body = (await request.json()) as { response?: string };
  if (!body.response) return json({ error: "Choose a response." }, 400);
  try {
    await answerFollowUpOrSettlement(user, id, body.response);
    return json(await loadState(user));
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Could not save the response." }, 400);
  }
}
