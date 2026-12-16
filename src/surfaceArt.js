import { fonts, characters } from "./lettering.js";
import { garden } from "./botanical.js";
import { charms } from "./charms.js";

import { studio } from "./studioArt.js";
export const illustrations = [...garden, ...charms, ...studio];
const byId = new Map(illustrations.map((art) => [art.id, art]));
const cache = new Map();
const W = 240,
  H = 480;
function ink(ctx, letter, ratio, shape) {
  const { text, place, font, size } = letter;
  const word = text.trim();
  if (!word) return;
  const count = characters(word).length;
  const along = count > 2;
  const sharp = ["stiletto", "almond"].includes(shape);
  const placement =
    place === "base" ? 0.305 : place === "tip" ? (sharp ? 0.629 : 0.677) : 0.46;
  const y = along ? 0.466 + (placement - 0.46) * 0.59 : placement;
  const sizeFactor = { small: 0.6, medium: 0.84, large: 1 }[size];
  // Normalize to physical units before fitting, so an XL extension doesn't
  // stretch the lettering. Leave clearance from both sidewalls and the point.
  ctx.save();
  ctx.translate(100, y * 400);
  ctx.scale(1, 2 / ratio);
  if (along) ctx.rotate(Math.PI / 2);
  ctx.font = fonts[font][1];
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const m = ctx.measureText(word);
  const minX = -m.actualBoundingBoxLeft,
    maxX = m.actualBoundingBoxRight;
  const top = -m.actualBoundingBoxAscent,
    bottom = m.actualBoundingBoxDescent;
  const zone = place === "center" ? 1 : 0.83;
  const width = along
    ? ratio * 139 * zone
    : sharp && place === "tip"
      ? 114
      : shape === "stiletto"
        ? 138
        : 157;
  const height = along ? (sharp ? 94 : 113) : Math.min(151, ratio * 71 * zone);
  const scale =
    Math.min(
      width / Math.max(1, maxX - minX),
      height / Math.max(1, bottom - top),
    ) * sizeFactor;
  ctx.scale(scale, scale);
  const x0 = -(minX + maxX) / 2,
    y0 = -(top + bottom) / 2;
  const hex = letter.ink;
  const dark =
    parseInt(hex.slice(1, 3), 16) * 0.3 +
      parseInt(hex.slice(3, 5), 16) * 0.6 +
      parseInt(hex.slice(5), 16) * 0.1 <
    111;
  const metal = hex === "#efbe5b" || hex === "#bec9db";
  let fill = hex;
  if (metal) {
    const shine = ctx.createLinearGradient(-22, y0 + top, 12, y0 + bottom);
    const tones =
      hex === "#efbe5b"
        ? ["#fff5af", "#daa045", "#fffbd1", "#c98527", "#ffeb8b"]
        : ["#e2eeff", "#aab6cd", "#ffffff", "#8896aa", "#f8fdff"];
    tones.forEach((c, i) => shine.addColorStop(i / 4, c));
    fill = shine;
  }
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.lineWidth = font === "script" ? 6 : 4.8;
  ctx.strokeStyle = dark ? "rgba(255,246,231,.74)" : "rgba(25,6,20,.68)";
  ctx.shadowColor = "rgba(30,4,18,.6)";
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;
  ctx.strokeText(word, x0, y0);
  ctx.shadowColor = "transparent";
  ctx.fillStyle = fill;
  ctx.fillText(word, x0, y0);
  ctx.restore();
}

// Reuse the same curved nail coordinates in the close-up and thumbnails.
// Cache the illustration and type together as a local decal.
export function artwork(style, base, index, ratio = 2, shape = "almond") {
  const motif = byId.get(style.design),
    letter = style.letter;
  if (!motif && !letter?.text.trim()) return null;
  const key = JSON.stringify([
    style.design,
    base,
    style.accent,
    motif ? index : 0,
    letter,
    ratio,
    shape,
  ]);
  if (cache.has(key)) return cache.get(key);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.scale(W / 200, H / 400);
  if (motif) {
    ctx.save();
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    motif.draw(ctx, { base, accent: style.accent || null, index });
    ctx.restore();
  }
  if (letter) ink(ctx, letter, ratio, shape);
  const texels = ctx.getImageData(0, 0, W, H).data;
  const overlay = { texels };
  if (cache.size >= 22) cache.delete(cache.keys().next().value);
  cache.set(key, overlay);
  return overlay;
}
export function inlay(overlay, color, u, v) {
  if (!overlay) return color;
  const data = overlay.texels;
  const x = Math.max(0, Math.min(W - 1, Math.floor((u + 1) * W * 0.5)));
  const y = Math.max(0, Math.min(H - 1, Math.floor(v * H)));
  const off = (y * W + x) * 4;
  const a = data[off + 3] / 255;
  if (!a) return color;
  const anti = 1 - a;
  return [
    color[0] * anti + data[off] * a,
    color[1] * anti + data[off + 1] * a,
    color[2] * anti + data[off + 2] * a,
    a,
  ];
}
