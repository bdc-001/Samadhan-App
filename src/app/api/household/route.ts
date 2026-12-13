import { addHouseholdMember, shareCaseWithHousehold } from "@/server/household";
import { json, refuseCrossSite } from "@/server/http";
import { loadState } from "@/server/state";
import { requireUser } from "@/server/viewer";

export async function POST(request: Request) {
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const body = (await request.json()) as { action?: string; displayName?: string; caseId?: string };
  try {
    if (body.action === "member") await addHouseholdMember(user, body.displayName ?? "");
    else if (body.action === "share") await shareCaseWithHousehold(user, body.caseId ?? "");
    else return json({ error: "Choose a household action." }, 400);
    return json(await loadState(user));
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "The household request failed." }, 400);
  }
}
