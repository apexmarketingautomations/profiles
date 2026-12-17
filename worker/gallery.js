import {
  categories,
  mediaKind,
  videoLimit,
  photoLimit,
} from "../src/salon/galleryMedia.js";
import { railwayOrigin } from "../src/salon/host.js";
const json = (body, status = 200) =>
  Response.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
const fail = (error, status = 400) => json({ error }, status);
const validId = (id) =>
  typeof id === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(
    id,
  );
const fileKey = (id, cover) => "gallery/" + id + (cover ? "/cover" : "");
const details = (title, category) =>
  typeof title === "string" &&
  title.trim().length > 0 &&
  title.length <= 100 &&
  !/[\x00-\x1F]/.test(title) &&
  categories.includes(category);

async function fileOK(file, cover = false) {
  if (
    !file ||
    typeof file.slice !== "function" ||
    !mediaKind(file.type) ||
    !file.size
  )
    return false;
  const max = cover
    ? 1024 * 1024
    : mediaKind(file.type) === "video"
      ? videoLimit
      : photoLimit;
  if (
    file.size > max ||
    file.size < 12 ||
    (cover && file.type !== "image/jpeg")
  )
    return false;
  const bytes = new Uint8Array(await file.slice(0, 32).arrayBuffer());
  const ascii = String.fromCharCode(...bytes);
  switch (file.type) {
    case "image/jpeg":
      return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
    case "image/png":
      return ascii.startsWith("\x89PNG\r\n\x1a\n");
    case "image/webp":
      return ascii.startsWith("RIFF") && ascii.slice(8, 12) === "WEBP";
    case "video/webm":
      return ascii.startsWith("\x1a\x45\xdf\xa3");
    case "video/quicktime":
    case "video/mp4":
      return (
        ascii.slice(4, 8) === "ftyp" &&
        !/^(hei[cf]|mif1|avif)/.test(ascii.slice(8, 12))
      );
    default:
      return false;
  }
}
async function list(db, staff) {
  const fields = staff
    ? "id,title,category,mime,created,published,version"
    : "id,title,category,mime";
  const rows = await db
    .prepare(
      "SELECT " +
        fields +
        " FROM salon_gallery WHERE published>=? ORDER BY created DESC,id DESC",
    )
    .bind(staff ? 0 : 1)
    .all();
  return json({ items: rows.results });
}
function requestedRange(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header);
  if (!match || (!match[1] && !match[2])) return null;
  const start = match[1]
    ? Number(match[1])
    : Math.max(0, size - Number(match[2]));
  const end =
    match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
  if (start > end || start >= size) return null;
  return { offset: start, length: end - start + 1 };
}
async function media(req, env, id, cover, staff = false) {
  if (!validId(id)) return fail("Not found.", 404);
  const item = await env.DB.prepare(
    "SELECT mime,bytes FROM salon_gallery WHERE id=? AND published>=?",
  )
    .bind(id, staff ? 0 : 1)
    .first();
  if (!item) return fail("Not found.", 404);
  const headers = new Headers({
    "Cache-Control": staff ? "private, no-store" : "no-cache, must-revalidate",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; sandbox",
    "Content-Type": cover ? "image/jpeg" : item.mime,
  });
  const video = !cover && mediaKind(item.mime) === "video";
  if (video) headers.set("Accept-Ranges", "bytes");
  const header = video && req.headers.get("range");
  const range = header ? requestedRange(header, item.bytes) : null;
  if (header && !range) {
    headers.set("Content-Range", "bytes */" + item.bytes);
    return new Response(null, { status: 416, headers });
  }
  const key = fileKey(id, cover);
  const file =
    req.method === "HEAD"
      ? await env.BUCKET.head(key)
      : await env.BUCKET.get(key, range ? { range } : {});
  if (!file) return fail("Not found.", 404);
  headers.set("Content-Length", String(range?.length ?? file.size));
  if (range)
    headers.set(
      "Content-Range",
      "bytes " +
        range.offset +
        "-" +
        (range.offset + range.length - 1) +
        "/" +
        item.bytes,
    );
  return new Response(req.method === "HEAD" ? null : file.body, {
    status: range ? 206 : 200,
    headers,
  });
}
export async function publicGallery(req, env) {
  const path = new URL(req.url).pathname;
  const origin = req.headers.get("origin");
  const match = path.match(/^\/api\/gallery\/([a-f0-9-]+)(\/cover)?$/);
  let result;
  try {
    if (req.method === "OPTIONS") result = new Response(null, { status: 204 });
    else if (!["GET", "HEAD"].includes(req.method))
      result = fail("Read only.", 405);
    else if (path === "/api/gallery") result = await list(env.DB, false);
    else if (match) result = await media(req, env, match[1], !!match[2]);
    else result = fail("Not found.", 404);
  } catch {
    result = fail("Gallery unavailable.", 503);
  }
  result.headers.set("Vary", "Origin");
  if (origin === railwayOrigin) {
    result.headers.set("Access-Control-Allow-Origin", railwayOrigin);
    result.headers.set("Access-Control-Allow-Headers", "Range");
    result.headers.set("Access-Control-Allow-Methods", "GET, HEAD");
  }
  return result;
}

export async function staffGallery(req, env) {
  const url = new URL(req.url);
  if (req.method === "GET") {
    const id = url.searchParams.get("preview");
    return id ? media(req, env, id, true, true) : list(env.DB, true);
  }
  if (req.method !== "POST" || req.headers.get("origin") !== url.origin)
    return fail("Request rejected.", 403);
  const type = req.headers.get("content-type") || "";
  if (type.startsWith("multipart/form-data;")) {
    if (!env.BUCKET) return fail("Gallery storage isn’t ready.", 503);
    const length = Number(req.headers.get("content-length"));
    if (!length || length > videoLimit + 2 * 1024 * 1024)
      return fail("Choose a file within the upload limit.", 413);
    const form = await req.formData().catch(() => null);
    if (!form || form.get("permission") !== "yes")
      return fail("Confirm permission to publish this media.");
    const file = form.get("media"),
      cover = form.get("cover"),
      title = form.get("title"),
      category = form.get("category");
    if (!details(title, category))
      return fail("Add a short caption and category.");
    if (!(await fileOK(file)) || !(await fileOK(cover, true)))
      return fail("Choose a supported image or video with a valid preview.");
    const id = crypto.randomUUID();
    const keys = [fileKey(id, false), fileKey(id, true)];
    try {
      await env.BUCKET.put(keys[0], file);
      await env.BUCKET.put(keys[1], cover);
      await env.DB.prepare(
        "INSERT INTO salon_gallery(id,title,category,mime,bytes,published,created) VALUES(?,?,?,?,?,1,?)",
      )
        .bind(
          id,
          title.trim(),
          category,
          file.type,
          file.size,
          new Date().toISOString(),
        )
        .run();
      return json({ id }, 201);
    } catch {
      await env.BUCKET.delete(keys).catch(() => {});
      return fail("Couldn’t publish. Retry with a smaller file.", 503);
    }
  }
  if (
    type !== "application/json" ||
    Number(req.headers.get("content-length")) > 2048
  )
    return fail("Invalid update.");
  const data = await req.json().catch(() => null);
  if (
    !data ||
    !validId(data.id) ||
    !Number.isSafeInteger(data.version) ||
    typeof data.published !== "boolean" ||
    !details(data.title, data.category)
  )
    return fail("Check the post and try again.");
  const saved = await env.DB.prepare(
    "UPDATE salon_gallery SET title=?,category=?,published=?,version=version+1 WHERE id=? AND version=?",
  )
    .bind(
      data.title.trim(),
      data.category,
      Number(data.published),
      data.id,
      data.version,
    )
    .run();
  return saved.meta.changes
    ? json({ ok: true })
    : fail("This post changed. Refresh and try again.", 409);
}
