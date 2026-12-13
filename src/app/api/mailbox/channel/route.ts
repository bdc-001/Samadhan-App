import { connectDemonstrationChannel } from "@/server/engine";
import { json, refuseCrossSite } from "@/server/http";
import { loadState } from "@/server/state";
import { requireUser } from "@/server/viewer";

export async function POST(request: Request) {
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const body = (await request.json()) as { channel?: string };
  if (body.channel !== "outlook" && body.channel !== "whatsapp") {
    return json({ error: "Choose the demonstration Outlook or WhatsApp channel." }, 400);
  }
  try {
    await connectDemonstrationChannel(user, body.channel);
    return json(await loadState(user));
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "The channel could not be connected." }, 400);
  }
}
