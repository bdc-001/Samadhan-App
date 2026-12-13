import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { newId, nowIso, sql } from "@/lib/db";
import { seedQueries, type MailMessage } from "@/server/mailbox";
import type { ViewerUser } from "@/server/viewer";

async function tokenKey() {
  const rows = await sql<{ value: string }>("select value from app_secrets where name = $1", ["token_key"]);
  if (rows[0]) return Buffer.from(rows[0].value, "hex");
  const value = randomBytes(32).toString("hex");
  await sql("insert into app_secrets (name, value) values ($1, $2) on conflict (name) do nothing", ["token_key", value]);
  const again = await sql<{ value: string }>("select value from app_secrets where name = $1", ["token_key"]);
  return Buffer.from(again[0]?.value ?? value, "hex");
}

export async function encryptSecret(plain: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", await tokenKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString("base64");
}

export async function decryptSecret(payload: string) {
  const buffer = Buffer.from(payload, "base64");
  const iv = buffer.subarray(0, 12);
  const tag = buffer.subarray(12, 28);
  const data = buffer.subarray(28);
  const decipher = createDecipheriv("aes-256-gcm", await tokenKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}

export function gmailConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim());
}

export function authorizationUrl(redirectUri: string, state: string, send = false) {
  const scopes = send
    ? ["https://www.googleapis.com/auth/gmail.readonly", "https://www.googleapis.com/auth/gmail.send"]
    : ["https://www.googleapis.com/auth/gmail.readonly"];
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID ?? "",
    redirect_uri: redirectUri,
    response_type: "code",
    access_type: "offline",
    prompt: "consent",
    scope: scopes.join(" "),
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export async function exchangeCode(code: string, redirectUri: string) {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID ?? "",
      client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });
  if (!response.ok) throw new Error("Google did not return an access token.");
  return (await response.json()) as { access_token: string; refresh_token?: string; scope?: string };
}

async function mcpCall(accessToken: string, name: string, args: Record<string, unknown>) {
  const response = await fetch("https://gmailmcp.googleapis.com/mcp/v1", {
    method: "POST",
    headers: {
      authorization: `Bearer ${accessToken}`,
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: crypto.randomUUID(), method: "tools/call", params: { name, arguments: args } }),
  });
  if (!response.ok) throw new Error("Gmail MCP request failed");
  return response.json();
}

export async function searchGmail(accessToken: string, query: string) {
  try {
    return await mcpCall(accessToken, "search_threads", { query });
  } catch {
    const response = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages?q=${encodeURIComponent(query)}`, {
      headers: { authorization: `Bearer ${accessToken}` },
    });
    if (!response.ok) throw new Error("Gmail search failed");
    return response.json();
  }
}

export async function storeGmailConnection(user: ViewerUser, tokens: { access_token: string; refresh_token?: string; scope?: string }) {
  await sql("delete from connections where user_id = $1", [user.id]);
  await sql(
    `insert into connections (id, user_id, provider, status, scopes, credentials, account_label, created_at)
     values ($1,$2,'gmail','connected',$3,$4,$5,$6)`,
    [newId("con"), user.id, tokens.scope ?? "gmail.readonly", await encryptSecret(JSON.stringify(tokens)), "Gmail", nowIso()],
  );
}

type GmailHeader = { name?: string; value?: string };
type GmailPart = { mimeType?: string; body?: { data?: string }; parts?: GmailPart[] };
type GmailMessage = {
  id?: string;
  threadId?: string;
  labelIds?: string[];
  internalDate?: string;
  payload?: GmailPart & { headers?: GmailHeader[] };
};

function header(headers: GmailHeader[] | undefined, name: string) {
  return headers?.find((item) => item.name?.toLowerCase() === name.toLowerCase())?.value ?? "";
}

function decodePart(data: string) {
  return Buffer.from(data.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8");
}

function partText(part: GmailPart | undefined): string {
  if (!part) return "";
  if (part.body?.data && (!part.mimeType || part.mimeType.startsWith("text/"))) return decodePart(part.body.data);
  for (const child of part.parts ?? []) {
    const text = partText(child);
    if (text) return text;
  }
  if (part.body?.data) return decodePart(part.body.data);
  return "";
}

function mapGmailMessage(message: GmailMessage): MailMessage | null {
  if (!message.id) return null;
  const headers = message.payload?.headers;
  const sent = message.internalDate ? new Date(Number(message.internalDate)).toISOString() : new Date().toISOString();
  return {
    message_id: message.id,
    thread_id: message.threadId ?? message.id,
    folder: message.labelIds?.includes("SENT") ? "sent" : "inbox",
    sender: header(headers, "From"),
    recipient: header(headers, "To"),
    subject: header(headers, "Subject"),
    body: partText(message.payload).slice(0, 20000),
    sent_at: sent,
  };
}

async function gmailJson(accessToken: string, url: string) {
  const response = await fetch(url, { headers: { authorization: `Bearer ${accessToken}` } });
  if (!response.ok) throw new Error("Gmail request failed");
  return response.json();
}

export async function fetchGmailMailbox(accessToken: string): Promise<MailMessage[]> {
  const ids = new Map<string, string>();
  for (const seed of seedQueries) {
    try {
      await searchGmail(accessToken, seed.query);
    } catch {
      // Search still continues through the Gmail API listing below.
    }
    const listed = (await gmailJson(
      accessToken,
      `https://gmail.googleapis.com/gmail/v1/users/me/messages?q=${encodeURIComponent(seed.query)}&maxResults=40`,
    ).catch(() => ({ messages: [] }))) as { messages?: { id: string; threadId?: string }[] };
    for (const item of listed.messages ?? []) ids.set(item.id, item.threadId ?? item.id);
  }

  const messages: MailMessage[] = [];
  for (const id of ids.keys()) {
    const full = (await gmailJson(
      accessToken,
      `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(id)}?format=full`,
    ).catch(() => null)) as GmailMessage | null;
    const mapped = full ? mapGmailMessage(full) : null;
    if (mapped) messages.push(mapped);
  }
  return messages;
}

export async function importGmailMessages(user: ViewerUser, messages: MailMessage[]) {
  await sql("delete from mailbox_messages where user_id = $1", [user.id]);
  for (const message of messages) {
    await sql(
      `insert into mailbox_messages (id, user_id, message_id, thread_id, folder, sender, recipient, subject, body, sent_at)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [newId("mail"), user.id, message.message_id, message.thread_id, message.folder, message.sender, message.recipient, message.subject, message.body, message.sent_at],
    );
  }
}
