import { json } from "@/server/http";
import { runEvaluation } from "@/server/evaluation";
import { requireUser } from "@/server/viewer";

export async function GET(request: Request) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  return json(runEvaluation());
}
