import { authorizationUrl, gmailConfigured } from "@/server/gmail";
import { json } from "@/server/http";
import { requireUser } from "@/server/viewer";

export async function GET(request: Request) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  if (!gmailConfigured()) {
    return json({ error: "Google credentials are not configured. Use the demonstration mailbox." }, 400);
  }
  const url = new URL(request.url);
  const redirectUri = `${url.origin}/api/gmail/callback`;
  const send = url.searchParams.get("send") === "1";
  return Response.redirect(authorizationUrl(redirectUri, user.id, send), 302);
}
