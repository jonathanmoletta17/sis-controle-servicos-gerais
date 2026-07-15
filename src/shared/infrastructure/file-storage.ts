import fs from "node:fs/promises";
import path from "node:path";
import { get, put } from "@vercel/blob";

export async function storePrivateFile(
  storageKey: string,
  bytes: Buffer,
  mimeType: string,
) {
  if (process.env.VERCEL || process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(storageKey, bytes, {
      access: "private",
      contentType: mimeType,
      addRandomSuffix: false,
    });
    return { storageKey, url: blob.url, storage: "vercel-blob-private" };
  }
  const diskPath = path.resolve(process.cwd(), "data/private", storageKey);
  await fs.mkdir(path.dirname(diskPath), { recursive: true });
  await fs.writeFile(diskPath, bytes, { flag: "wx" });
  return { storageKey, url: null, storage: "local-private" };
}

export async function readPrivateFile(storageKey: string, url: string | null) {
  if (url && (process.env.VERCEL || process.env.BLOB_READ_WRITE_TOKEN)) {
    const result = await get(url, { access: "private" });
    if (!result || result.statusCode !== 200 || !result.stream) return null;
    return { body: result.stream, etag: result.blob.etag };
  }
  const base = path.resolve(process.cwd(), "data/private");
  const target = path.resolve(base, storageKey);
  if (!target.startsWith(`${base}${path.sep}`)) throw new Error("Chave inválida");
  const bytes = await fs.readFile(target);
  return { body: bytes, etag: undefined };
}
