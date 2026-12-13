import { requireIdentity } from "../../cursor/identity";
import { newId, nowIso, sql } from "@/lib/db";

export type ViewerUser = {
  id: string;
  viewer_sub: string;
  display_name: string;
  email: string;
  language: string;
  autonomy_mode: string;
  notifications: number;
  outreach_stopped: number;
};

export async function requireUser(request: Request): Promise<ViewerUser | Response> {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  const sub = identity.sub;
  const existing = await sql<ViewerUser>("select * from users where viewer_sub = $1", [sub]);
  if (existing[0]) {
    return {
      ...existing[0],
      notifications: Number(existing[0].notifications),
      outreach_stopped: Number(existing[0].outreach_stopped),
    };
  }
  const user: ViewerUser = {
    id: newId("usr"),
    viewer_sub: sub,
    display_name: identity.kind === "person" ? identity.name || "Consumer" : identity.name || "Service",
    email: identity.kind === "person" ? identity.email || "" : "",
    language: "en",
    autonomy_mode: "assisted",
    notifications: 1,
    outreach_stopped: 0,
  };
  await sql(
    `insert into users (id, viewer_sub, display_name, email, language, autonomy_mode, notifications, outreach_stopped, created_at)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [user.id, user.viewer_sub, user.display_name, user.email, user.language, user.autonomy_mode, user.notifications, user.outreach_stopped, nowIso()],
  );
  return user;
}
