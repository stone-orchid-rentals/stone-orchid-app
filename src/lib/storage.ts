import { createClient } from "@supabase/supabase-js";

const BUCKET = "item-photos";

function supabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error("Supabase storage is not configured (missing env vars).");
  return createClient(url, key);
}

/** Uploads a photo to Supabase Storage and returns its public URL, or null if no file was given. */
export async function saveUploadedPhoto(file: File | null): Promise<string | null> {
  if (!file || file.size === 0) return null;
  const [url] = await saveUploadedPhotos([file]);
  return url ?? null;
}

/** Uploads several photos to Supabase Storage and returns their public URLs, in order. Skips empty files. */
export async function saveUploadedPhotos(files: (File | null)[]): Promise<string[]> {
  const real = files.filter((f): f is File => Boolean(f && f.size > 0));
  if (real.length === 0) return [];

  const supabase = supabaseAdmin();
  const urls: string[] = [];
  for (const file of real) {
    const ext = file.name.includes(".") ? file.name.slice(file.name.lastIndexOf(".")) : ".jpg";
    const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
    const bytes = Buffer.from(await file.arrayBuffer());

    const { error } = await supabase.storage.from(BUCKET).upload(filename, bytes, {
      contentType: file.type || "application/octet-stream",
    });
    if (error) throw error;

    const { data } = supabase.storage.from(BUCKET).getPublicUrl(filename);
    urls.push(data.publicUrl);
  }
  return urls;
}
