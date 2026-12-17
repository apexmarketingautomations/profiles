import { railwayOrigin, sitesOrigin } from "./host.js";
export function visitPath(token) {
  return "/requests/#visit=" + token;
}
export async function appointment(data, signal) {
  const host = globalThis.location?.origin === railwayOrigin ? sitesOrigin : "";
  let r;
  try {
    r = await fetch(host + "/api/appointments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "omit",
      cache: "no-store",
      redirect: "error",
      referrerPolicy: "origin",
      signal: signal || AbortSignal.timeout(16000),
      body: JSON.stringify(data),
    });
  } catch {
    throw Error("Couldn’t reach the salon. Check your connection and retry.");
  }
  const value = await r.json().catch(() => null);
  if (!r.ok || !value)
    throw Object.assign(
      Error(
        value?.error ||
          "The calendar is temporarily unavailable. Please call the salon.",
      ),
      { conflict: r.status === 409 },
    );
  return value;
}

export async function previewJPEG(source) {
  const image = new Image();
  image.src = source;
  await image.decode();
  const scale = Math.min(1, 480 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(image.width * scale);
  canvas.height = Math.ceil(image.height * scale);
  const context = canvas.getContext("2d");
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  for (const quality of [0.83, 0.63, 0.45]) {
    const jpeg = canvas.toDataURL("image/jpeg", quality);
    if (jpeg.length <= 100000) return jpeg;
  }
  throw Error(
    "The image is too large. Uncheck the preview to send design notes only.",
  );
}
