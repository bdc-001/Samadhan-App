import { discover, ensureDirectory } from "@/server/engine";
import { decryptSecret, exchangeCode, fetchGmailMailbox, importGmailMessages, storeGmailConnection } from "@/server/gmail";
import { requireUser } from "@/server/viewer";
import { sql } from "@/lib/db";

function redirect(path: string) {
  return new Response(null, { status: 302, headers: { Location: path } });
}

export async function GET(request: Request) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  if (!code) return redirect("/connections?error=gmail");
  try {
    const tokens = await exchangeCode(code, `${url.origin}/api/gmail/callback`);
    await storeGmailConnection(user, tokens);
    await ensureDirectory();
    const stored = await sql<{ credentials: string }>("select credentials from connections where user_id = $1 and provider = 'gmail'", [user.id]);
    if (stored[0]?.credentials) {
      const parsed = JSON.parse(await decryptSecret(stored[0].credentials)) as { access_token: string };
      const messages = await fetchGmailMailbox(parsed.access_token);
      await importGmailMessages(user, messages);
    }
    await discover(user);
    return redirect("/discover");
  } catch {
    return redirect("/connections?error=gmail");
  }
}
