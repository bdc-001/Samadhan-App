import { addUpload } from "@/server/engine";
import { json, refuseCrossSite } from "@/server/http";
import { loadCase } from "@/server/state";
import { requireUser } from "@/server/viewer";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const { id } = await context.params;
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return json({ error: "Choose a file to upload." }, 400);
  if (file.size > 20 * 1024 * 1024) return json({ error: "This file is larger than 20 MB." }, 400);
  const excerpt = file.type.startsWith("text/") ? await file.text() : "";
  try {
    await addUpload(user, id, file.name, file.size, excerpt);
    return json(await loadCase(user, id));
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Upload failed." }, 400);
  }
}
