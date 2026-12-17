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
const cache = new Map();
function sheet(i) {
  if (!cache.has(i))
    cache.set(
      i,
      new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => {
          cache.delete(i);
          reject(new Error("Portrait unavailable"));
        };
        image.src = "/studio/look-" + i + ".webp";
      }),
    );
  return cache.get(i);
}
// Portrait rows have slightly different margins on the first two sheets.
function rowStart(model, cut) {
  return [1, 320, model === 2 ? 645 : 629][Math.floor(cut / 5)];
}
export function tileStyle(model, cut) {
  return {
    backgroundImage: "url(/studio/look-" + model + ".webp)",
    backgroundSize: "500% " + (971 / 310) * 100 + "%",
    backgroundPosition:
      (cut % 5) * 25 + "% " + (rowStart(model, cut) / (971 - 310)) * 100 + "%",
  };
}
// Keep skin, clothing and background separate from the neutral graphite hair.
export async function portrait(h, original = false) {
  const img = await sheet(h.model);
  const c = document.createElement("canvas"),
    size = 320;
  c.width = c.height = size;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(
    img,
    Math.round(((h.cut % 5) * img.width) / 5) + 2,
    rowStart(h.model, h.cut),
    319,
    310,
    0,
    0,
    size,
    size,
  );
  if (original) return c;
  const frame = ctx.getImageData(0, 0, size, size),
    src = frame.data,
    dst = ctx.createImageData(size, size);
  const pigment = h.color
    .slice(1)
    .match(/../g)
    .map((x) => parseInt(x, 16));
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = x / size - 0.5,
        v = y / size,
        i = (y * size + x) * 4;
      const edge = clamp((Math.abs(u) - 0.105) * 9),
        top = clamp((0.32 - v) * 10);
      const weight = Math.max(edge, top);
      const dx =
        (h.volume - 50) * 0.25 * Math.sign(u) * edge +
        h.curl * 0.068 * Math.sin(26 * v) * edge +
        (h.part - 50) * 0.4 * top * clamp((0.4 - Math.abs(u)) * 5);
      const sx = Math.min(319, Math.max(0, Math.round(x - dx * weight)));
      const j = (y * size + sx) * 4,
        r = src[j],
        g = src[j + 1],
        b = src[j + 2],
        lum = (r + 2 * g + b) / 4;
      const mask =
        clamp((185 - lum) / 55) *
        clamp((34 - (r - b)) / 19) *
        clamp((26 - (r - g)) / 14) *
        Math.max(weight, clamp((0.345 - v) * 28));
      const strand = Math.sin(
        sx * 0.32 + Math.sin(v * 10) * 1.4 + Math.sin(sx * 0.87) * 0.28,
      );
      const ends = clamp((v - 0.17) * 1.55);
      const mix = {
        "All over": 1,
        Balayage: clamp(ends + 0.28 * strand + 0.12),
        Ombré: ends,
        Highlights: clamp(0.32 + 0.84 * strand),
        Lowlights: clamp(0.34 - 0.8 * strand),
        "Money pieces": clamp(1 - Math.abs(Math.abs(u) - 0.182) * 16),
        "Root shadow": clamp((v - 0.07) * 4),
      }[h.method];
      const sheen =
        Math.exp(-Math.pow((v - 0.19 - 0.9 * u * u) * 15, 2)) * h.shine * 0.41;
      const light = clamp((lum - 15) / 115);
      for (let k = 0; k < 3; k++) {
        const base = src[j + k],
          tint = pigment[k] * (0.24 + light * 0.96) + (lum - 58) * 0.54;
        const toned = h.method === "Lowlights" ? tint * 0.42 : tint;
        const natural = h.method === "Lowlights" ? base * 1.32 : base;
        dst.data[i + k] =
          base +
          mask *
            ((toned - natural) * mix +
              natural -
              base +
              sheen +
              strand * h.texture * 0.08 +
              (h.shine - 40) * light * 0.22);
      }
      dst.data[i + 3] = 255;
    }
  ctx.putImageData(dst, 0, 0);
  return c;
}
