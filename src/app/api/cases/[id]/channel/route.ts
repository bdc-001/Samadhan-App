import { recordDemonstrationChannel } from "@/server/engine";
import { json, refuseCrossSite } from "@/server/http";
import { loadCase } from "@/server/state";
import { requireUser } from "@/server/viewer";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const { id } = await context.params;
  const body = (await request.json()) as { channel?: string };
  if (body.channel !== "outlook" && body.channel !== "whatsapp") {
    return json({ error: "Choose Outlook or WhatsApp. Both stay inside the demonstration." }, 400);
  }
  try {
    await recordDemonstrationChannel(user, id, body.channel);
    return json(await loadCase(user, id));
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "The note could not be recorded." }, 400);
  }
}
