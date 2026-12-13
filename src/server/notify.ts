import { newId, nowIso, sql } from "@/lib/db";

export async function notify(userId: string, kind: string, title: string, body: string) {
  const rows = await sql<{ notifications: number | string }>("select notifications from users where id = $1", [userId]);
  if (Number(rows[0]?.notifications) !== 1) return;
  await sql(
    `insert into app_notifications (id, user_id, kind, title, body, read_flag, created_at)
     values ($1,$2,$3,$4,$5,0,$6)`,
    [newId("ntf"), userId, kind, title, body, nowIso()],
  );
}

export async function listNotifications(userId: string) {
  return sql<{ id: string; kind: string; title: string; body: string; read_flag: number | string; created_at: string }>(
    "select id, kind, title, body, read_flag, created_at from app_notifications where user_id = $1 order by created_at desc limit 20",
    [userId],
  );
}

export async function markNotificationsRead(userId: string) {
  await sql("update app_notifications set read_flag = 1 where user_id = $1 and read_flag = 0", [userId]);
}
