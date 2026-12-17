export const cuts = [
  "Pixie cut",
  "French bob",
  "Textured bob",
  "Undercut",
  "Bixie",
  "Lob",
  "Curtain bangs",
  "Shag",
  "Layered curls",
  "Wolf cut",
  "Beach waves",
  "Butterfly layers",
  "Hollywood curls",
  "Silky straight",
  "Braids",
];
export const shades = {
  "Platinum blonde": "#e9d9bd",
  "Honey blonde": "#c38a49",
  "Chocolate brunette": "#633926",
  "Espresso black": "#251919",
  Copper: "#b95222",
  "Cherry red": "#9f1534",
  "Rose gold": "#da897a",
  Silver: "#c4c3ce",
  "Fantasy violet": "#8740c5",
};
export const methods = [
  "All over",
  "Balayage",
  "Ombré",
  "Highlights",
  "Lowlights",
  "Money pieces",
  "Root shadow",
];
export const lengths = ["Short", "Medium", "Long"];
export const initial = {
  cut: 10,
  model: 2,
  color: shades["Chocolate brunette"],
  method: "All over",
  shine: 45,
  volume: 50,
  curl: 0,
  texture: 25,
  part: 50,
};
export function shadeName(hex) {
  return Object.keys(shades).find((k) => shades[k] === hex) || hex;
}
export function describe(h) {
  return [
    cuts[h.cut],
    shadeName(h.color),
    h.method,
    "Volume " + h.volume,
    "Wave " + h.curl,
    "Gloss " + h.shine,
    "Texture " + h.texture,
    "Part " + h.part,
  ].join(" · ");
}
export function valid(h) {
  return (
    h &&
    Number.isInteger(h.cut) &&
    !!cuts[h.cut] &&
    [0, 1, 2].includes(h.model) &&
    methods.includes(h.method) &&
    /^#[a-f0-9]{6}$/i.test(h.color) &&
    ["shine", "volume", "curl", "texture", "part"].every(
      (k) => Number.isInteger(h[k]) && h[k] >= 0 && h[k] <= 100,
    )
  );
}
const clamp = (n) => Math.max(0, Math.min(1, n));
const path = (model, cut) => "/studio/editorial/" + model + "-" + cut;
export function tileStyle(model, cut) {
  return {
    backgroundImage: "url(" + path(model, cut) + ".webp)",
    backgroundSize: "cover",
    backgroundPosition: "center",
  };
}
const cache = new Map();
async function load(url) {
  const img = new Image();
  img.src = url;
  await img.decode();
  return img;
}
export function motionWeight(coverage, distance) {
  if (distance >= 42) return coverage;
  const t = distance / 42;
  return coverage * t * t * (2.8 - 1.8 * t);
}
// Precomputed hair confidence keeps all processing on the device.
async function prepare(id) {
  const [img, mask, protection] = await Promise.all([
    load(id + ".webp"),
    load(id + "-mask.webp"),
    load(id + "-clearance.png"),
  ]);
  const size = img.naturalWidth;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  function pixels(image, blur = 0) {
    ctx.filter = blur ? "blur(" + blur + "px)" : "none";
    ctx.drawImage(image, 0, 0);
    const data = ctx.getImageData(0, 0, size, size).data;
    ctx.clearRect(0, 0, size, size);
    return data;
  }
  const src = pixels(img),
    matte = pixels(mask),
    area = pixels(mask, 12),
    soft = pixels(img, 2);
  // The blurred hair mask crosses the jaw and hairline. Lock the face after
  // blurring, then taper motion over 42px so strands stay anchored to the scalp.
  // Each red channel stores distance from protected skin/clothing minus a 6px guard.
  const clearance = pixels(protection);
  for (let i = 0; i < area.length; i += 4) {
    area[i] = motionWeight(area[i], clearance[i]);
  }
  const bounds = [];
  // Track face-framing strands along the inner edges of the hair.
  let left = 0.3,
    right = 0.7;
  for (let y = 0; y < size; y++) {
    const line = y * size;
    const anchor = Math.round(size * 0.53);
    let a = anchor,
      b = anchor;
    while (a > 0 && matte[4 * (line + a)] < 160) a--;
    while (b < size && matte[4 * (line + b)] < 160) b++;
    if (b - a > size * 0.12) {
      if (a > 0) left += 0.14 * (a / size - left);
      if (b < size) right += 0.14 * (b / size - right);
    }
    bounds.push([left, right]);
  }
  return { img, src, matte, area, soft, bounds, size };
}
function layer(id) {
  if (!cache.has(id)) {
    if (cache.size >= 4) cache.delete(cache.keys().next().value);
    cache.set(
      id,
      prepare(id).catch((e) => {
        cache.delete(id);
        throw e;
      }),
    );
  }
  return cache.get(id);
}
const luma = (buf, i) => buf[i] * 0.27 + buf[i + 1] * 0.64 + buf[i + 2] * 0.09;
export async function portrait(h, original = false) {
  const { img, src, matte, area, soft, bounds, size } = await layer(
    path(h.model, h.cut),
  );
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d");
  if (original) {
    ctx.drawImage(img, 0, 0);
    return c;
  }
  const frame = ctx.createImageData(size, size),
    out = frame.data;
  const pigment = h.color
    .slice(1)
    .match(/../g)
    .map((x) => parseInt(x, 16));
  const brunette = h.color === initial.color;
  const tone = luma(pigment, 0);
  const short = h.cut < 5;
  const strength = h.method;
  // A luminance curve lifts shadows for lighter dyes while retaining dark roots and specular detail.
  const curve = new Float32Array(256 * 3);
  for (let i = 0; i < 256; i++) {
    const t = clamp((i - 6) / 249);
    const lift =
      Math.pow(t, 1.32 - 1.02 * clamp(tone / 225)) *
      (1 - 0.25 * clamp((tone - 145) / 70) * clamp((44 - i) / 40));
    const mid = 4 * lift * (1 - lift);
    for (let k = 0; k < 3; k++)
      curve[3 * i + k] = 255 * lift + (pigment[k] - tone) * mid * 0.94;
  }
  const dyed = new Uint8ClampedArray(src.length);
  for (let y = 0; y < size; y++) {
    const v = y / size,
      [left, right] = bounds[y];
    for (let x = 0; x < size; x++) {
      const i = 4 * (y * size + x),
        u = x / size;
      const alpha = clamp((matte[i] - 14) / 208);
      if (!alpha) continue;
      const light = luma(src, i),
        local = luma(soft, i);
      const detail = light - local;
      const glint = clamp((light - 44) / 110);
      const ends = clamp((v - 0.085) * (short ? 3.9 : 1.55));
      const ribbon = clamp((local - 35 + detail * 0.52) / 85);
      let amount = 1;
      switch (strength) {
        case "Balayage":
          amount = clamp(ends * 0.78 + 0.65 * ribbon - 0.16);
          break;
        case "Ombré":
          amount = ends * ends * (3 - 2 * ends);
          break;
        case "Highlights":
          amount = ribbon;
          break;
        case "Lowlights":
          amount = 1 - ribbon;
          break;
        case "Money pieces":
          amount =
            clamp(1 - Math.min(Math.abs(u - left), Math.abs(u - right)) * 10) *
            clamp(v * 7);
          break;
        case "Root shadow":
          amount = clamp((v - 0.045) * 6.5);
          break;
      }
      const finish =
        detail * (h.texture - 25) * 0.013 +
        (h.shine - 45) * (0.62 * glint - 0.085);
      for (let k = 0; k < 3; k++) {
        const base = src[i + k];
        let dye = brunette
          ? base
          : curve[Math.round(light) * 3 + k] + detail * 0.23;
        if (strength === "Lowlights") dye *= 0.58;
        else if (brunette && strength !== "All over") dye += light * 0.25;
        const shade = strength === "Root shadow" ? base * 0.58 : base;
        dyed[i + k] =
          base + alpha * (shade + (dye - shade) * amount - base + finish);
      }
    }
  }
  for (let y = 0; y < size; y++) {
    const v = y / size,
      top = clamp((0.32 - v) * 7);
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4,
        u = x / size - 0.5;
      const edge = clamp((Math.abs(u) - 0.08) * 8);
      const shift =
        (area[i] / 255) *
        ((h.volume - 50) * 0.27 * Math.sign(u) * edge +
          h.curl * 0.08 * Math.sin(v * 24) * edge +
          (h.part - 50) * 0.32 * top);
      const pos = Math.max(0, Math.min(size - 1, x - shift)),
        low = Math.floor(pos),
        fraction = pos - low;
      const j = (y * size + low) * 4,
        b = low === size - 1 ? j : j + 4;
      const first = matte[j] > 14 ? dyed : src,
        second = matte[b] > 14 ? dyed : src;
      for (let k = 0; k < 3; k++)
        out[i + k] = first[j + k] * (1 - fraction) + second[b + k] * fraction;
      out[i + 3] = 255;
    }
  }
  ctx.putImageData(frame, 0, 0);
  return c;
}
