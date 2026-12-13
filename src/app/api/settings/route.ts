import { sql } from "@/lib/db";
import { setPlan } from "@/server/household";
import { json, refuseCrossSite } from "@/server/http";
import { loadState } from "@/server/state";
import { requireUser } from "@/server/viewer";

export async function POST(request: Request) {
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const body = (await request.json()) as { autonomyMode?: string; language?: string; notifications?: boolean; plan?: string };
  const mode = ["discovery", "assisted", "autonomous"].includes(body.autonomyMode ?? "") ? body.autonomyMode : user.autonomy_mode;
  const language = body.language === "hi" ? "hi" : body.language === "en" ? "en" : user.language;
  const notifications = typeof body.notifications === "boolean" ? (body.notifications ? 1 : 0) : user.notifications;
  await sql("update users set autonomy_mode = $1, language = $2, notifications = $3 where id = $4", [mode, language, notifications, user.id]);
  await sql("update cases set autonomy_mode = $1 where user_id = $2", [mode, user.id]);
  if (body.plan === "household" || body.plan === "demonstration") await setPlan(user, body.plan);
  return json(await loadState(user));
}
