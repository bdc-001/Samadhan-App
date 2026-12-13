import { newId, nowIso, sql } from "@/lib/db";
import { notify } from "@/server/notify";
import type { ViewerUser } from "@/server/viewer";

export async function setPlan(user: ViewerUser, plan: "demonstration" | "household") {
  await sql("update users set plan_code = $1 where id = $2", [plan, user.id]);
  if (plan === "household") await ensureHousehold(user);
}

async function planCode(userId: string) {
  const rows = await sql<{ plan_code: string }>("select plan_code from users where id = $1", [userId]);
  return rows[0]?.plan_code === "household" ? "household" : "demonstration";
}

async function ensureHousehold(user: ViewerUser) {
  const existing = await sql<{ id: string }>("select id from households where owner_user_id = $1", [user.id]);
  if (existing[0]) return existing[0].id;
  const id = newId("hh");
  await sql("insert into households (id, owner_user_id, name, created_at) values ($1,$2,$3,$4)", [
    id,
    user.id,
    "Household",
    nowIso(),
  ]);
  return id;
}

export async function addHouseholdMember(user: ViewerUser, displayName: string) {
  if ((await planCode(user.id)) !== "household") {
    throw new Error("Choose the household plan before adding a person. No payment is collected.");
  }
  const name = displayName.trim();
  if (name.length < 2) throw new Error("Enter the person's name. No invitation is sent.");
  const householdId = await ensureHousehold(user);
  await sql("insert into household_members (id, household_id, display_name, created_at) values ($1,$2,$3,$4)", [
    newId("hm"),
    householdId,
    name,
    nowIso(),
  ]);
  await notify(user.id, "household", "Person added", `${name} is on the household list. No email was sent.`);
}

export async function shareCaseWithHousehold(user: ViewerUser, caseId: string) {
  const owned = await sql<{ id: string; organisation: string; case_ref: string }>(
    "select id, organisation, case_ref from cases where id = $1 and user_id = $2",
    [caseId, user.id],
  );
  if (!owned[0]) throw new Error("Case not found.");
  if ((await planCode(user.id)) !== "household") {
    throw new Error("Choose the household plan before sharing a case. No payment is collected.");
  }
  const householdId = await ensureHousehold(user);
  const existing = await sql<{ id: string }>("select id from case_shares where case_id = $1 and household_id = $2", [caseId, householdId]);
  if (!existing[0]) {
    await sql(
      "insert into case_shares (id, case_id, owner_user_id, household_id, created_at) values ($1,$2,$3,$4,$5)",
      [newId("share"), caseId, user.id, householdId, nowIso()],
    );
    await notify(
      user.id,
      "household",
      "Case shared",
      `${owned[0].organisation} ${owned[0].case_ref} is visible to the household. Other cases stay private.`,
    );
  }
}

export async function householdSummary(userId: string) {
  const plan = await planCode(userId);
  const homes = await sql<{ id: string; name: string }>("select id, name from households where owner_user_id = $1", [userId]);
  const home = homes[0];
  const members = home
    ? await sql<{ id: string; display_name: string }>(
        "select id, display_name from household_members where household_id = $1 order by created_at asc",
        [home.id],
      )
    : [];
  const shared = home
    ? await sql<{ id: string; case_ref: string; organisation: string; status: string; potential_recovery: string | number }>(
        `select cases.id, cases.case_ref, cases.organisation, cases.status, cases.potential_recovery
         from case_shares join cases on cases.id = case_shares.case_id
         where case_shares.household_id = $1 and case_shares.owner_user_id = $2 and cases.user_id = $2
         order by cases.created_at asc`,
        [home.id, userId],
      )
    : [];
  const counts = await sql<{ n: string }>("select count(*)::text as n from cases where user_id = $1", [userId]);
  return {
    plan,
    name: home?.name ?? "",
    members: members.map((item) => ({ id: item.id, displayName: item.display_name })),
    shared: shared.map((item) => ({
      id: item.id,
      caseRef: item.case_ref,
      organisation: item.organisation,
      status: item.status,
      amount: Number(item.potential_recovery ?? 0),
    })),
    hiddenCount: Math.max(0, Number(counts[0]?.n ?? 0) - shared.length),
  };
}
