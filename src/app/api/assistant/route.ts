import { assistantReply } from "@/server/engine";
import { json, refuseCrossSite } from "@/server/http";
import { requireUser } from "@/server/viewer";

export async function POST(request: Request) {
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const body = (await request.json()) as { message?: string };
  const message = body.message?.trim() ?? "";
  if (!message) return json({ error: "Write a question for Samadhan." }, 400);
  return json(await assistantReply(user, message));
}
