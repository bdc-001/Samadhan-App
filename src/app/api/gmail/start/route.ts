import { authorizationUrl, createOAuthState, gmailConfigured } from "@/server/gmail";
import { json } from "@/server/http";
import { GMAIL_DISCONNECTED_MESSAGE, LIVE_MAILBOX_ENABLED } from "@/server/release";
import { requireUser } from "@/server/viewer";

export async function GET(request: Request) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  if (!LIVE_MAILBOX_ENABLED || !gmailConfigured()) {
    return json({ error: GMAIL_DISCONNECTED_MESSAGE }, 400);
  }
  const url = new URL(request.url);
  const redirectUri = `${url.origin}/api/gmail/callback`;
  const state = await createOAuthState(user.id);
  return Response.redirect(authorizationUrl(redirectUri, state, false), 302);
}
