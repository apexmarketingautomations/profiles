import { illustrations, artwork, inlay } from "./surfaceArt.js";
// The three pigments in a palette run from a saturated tone to a softer tint.
export const palettes = [
  ["raspberry", "Raspberry", "#b81159", "#ef3885", "#fd8eaa"],
  ["cherry", "Black cherry", "#561024", "#941735", "#bb4b65"],
  ["coral", "Coral", "#d64042", "#f66d5f", "#ffa293"],
  ["champagne", "Champagne", "#ae7754", "#d8aa7a", "#ecd3ae"],
  ["blush", "Ballet blush", "#d7989f", "#e8b8bc", "#f4d4d4"],
  ["pearl", "Pearl", "#b2aba6", "#e3ded6", "#f7f1ea"],
  ["jade", "Jade", "#116551", "#299077", "#84bf9d"],
  ["teal", "Lagoon", "#106579", "#149caf", "#72c8c9"],
  ["blue", "Cobalt", "#203d9f", "#3868d4", "#7e98ea"],
  ["lilac", "Lilac", "#865caa", "#b58ad3", "#d4b5e4"],
  ["espresso", "Espresso", "#42251f", "#70483c", "#ab7e6b"],
  ["onyx", "Onyx", "#19171c", "#39353e", "#64616c"],
].map(([id, name, deep, mid, light]) => ({
  id,
  name,
  tones: [deep, mid, light],
}));

export const designs = [
  ["solid", "Solid"],
  ["french", "French tip"],
  ["ombre", "Ombré"],
  ["aura", "Aura"],
  ["marble", "Marble"],
  ["ribbon", "Swirls"],
  ["check", "Checker"],
  ["leopard", "Leopard"],
  ["micro", "Micro tip"],
  ["double", "Double tip"],
  ["moon", "Moon"],
  ["stars", "Stars"],
  ["daisies", "Daisies"],
  ["hearts", "Hearts"],
  ["gilded", "Gilded"],
  ["petals", "Petals"],
  ["zebra", "Zebra"],
  ["tortoise", "Tortoise"],
  ["flames", "Flames"],
  ["catEye", "Cat eye"],
  ["cherries", "Cherries"],
  ["plaid", "Plaid"],
  ["dots", "Polka dots"],
  ["butterfly", "Butterfly"],
]
  .map(([id, name]) => ({ id, name }))
  .concat(illustrations);

export const initialLooks = {
  glitter: { color: "raspberry", design: "solid" },
  chrome: { color: "champagne", design: "solid" },
  art: { color: "blush", design: "french" },
};
function expandHex(value) {
  if (
    typeof value !== "string" ||
    !/^#(?:[a-f0-9]{3}|[a-f0-9]{6})$/i.test(value)
  )
    return;
  return (
    value.length === 4 ? value.replace(/[a-f0-9]/gi, "$&$&") : value
  ).toUpperCase();
}
const hex = (channels) =>
  "#" +
  channels
    .map((v) => Math.round(v).toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();

const shades = {
  "#E3B29C": "Rose nude",
  "#D60060": "Fuchsia",
  "#E0A05A": "Antique gold",
  "#9D322A": "Oxblood",
  "#D45C1D": "Pumpkin",
  "#FFDB29": "Lemon",
  "#C8753A": "Copper",
  "#44221C": "Bronze",
};
export function paletteFor(id) {
  const known = palettes.find((p) => p.id === id);
  if (known) return known;
  const name = expandHex(id);
  if (!name) return;
  const color = rgb(name);
  return {
    id,
    name: shades[name] || name,
    tones: [
      hex(mix(color, [12, 3, 9], 0.35)),
      name,
      hex(mix(color, [255, 249, 239], 0.36)),
    ],
  };
}
export const designFor = (id) => designs.find((d) => d.id === id);

const clamp = (a) => Math.max(0, Math.min(1, a));
const soften = (edge, width, x) => {
  const t = clamp((x - edge) / width);
  return t * t * (3 - 2 * t);
};
const hash = (x, y) => {
  const k = Math.sin(x * 71.37 + y * 29.51) * 43758.5453;
  return k - Math.floor(k);
};
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
function mix(a, b, t) {
  if (t <= 0) return a;
  if (t >= 1) return b;
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

const ivory = [255, 247, 231],
  black = [21, 10, 17],
  gold = [235, 175, 76];
export function pigments(palette, index, accentHex) {
  const base = rgb(palette.tones[index]),
    deep = rgb(palette.tones[0]),
    light = rgb(palette.tones[2]);
  const custom = expandHex(accentHex);
  const second = custom && rgb(custom);
  const line = mix(deep, [22, 9, 19], 0.34);
  const pale = base[0] * 3 + base[1] * 6 + base[2] > 1820;
  const accent = second || mix(light, [255, 246, 235], 0.67);
  const nude = second || [231, 187, 184];
  const detail = second || (pale ? mix(line, black, 0.3) : ivory);
  return {
    base,
    line,
    accent,
    nude,
    detail,
    foil: second || gold,
    dark: mix(line, black, 0.73),
    jelly:
      second ||
      (pale ? [208, 145, 142] : mix(mix(nude, ivory, 0.49), base, 0.11)),
    tortoise: second || mix([214, 121, 43], base, 0.35),
    ink: second || mix(line, black, 0.68),
    cherry: second || [186, 16, 46],
  };
}
// The art is painted in nail coordinates. One nail radius spans about
// a quarter of the cuticle-to-tip distance in the medium-length preview.
const sq = (x) => x * x;
const band = (distance, width) =>
  1 - soften(width - 0.009, 0.018, Math.abs(distance));
const dot = (x, y, r) => 1 - soften(r * (r - 0.017), 0.034 * r, x * x + y * y);
function flare(x, y, r) {
  const d = Math.abs(x) + 0.78 * Math.abs(y) + (Math.abs(x * y) * 7) / r;
  return 1 - soften(r - 0.014, 0.028, d);
}
function heart(x, y, r) {
  const a = Math.abs(x) / r;
  if (a > 1.05) return 0;
  const b = y / r;
  if (b > 0.14) return 1 - soften(1.044, 0.052, 1.087 * a + b);
  const dx = a - 0.463,
    dy = b + 0.223;
  return 1 - soften(0.271, 0.034, sq(dy) + sq(dy > 0 ? Math.max(0, dx) : dx));
}
function daisy(p, x, y, r, angle) {
  const d = (x * x + y * y) / (r * r);
  if (d > 1.04) return p.base;
  const radius = Math.sqrt(d);
  const flute = Math.cos(6 * Math.atan2(y, x) + angle);
  const petal =
    1 -
    soften(0.39, 0.075, sq(radius - 0.57) * 2.1 + 0.52 * (1 - flute) * radius);
  const center = 1 - soften(0.197, 0.045, radius);
  const color = mix(p.detail, ivory, 0.22 * radius);
  return mix(mix(p.base, color, petal), gold, center);
}
function petals(p, x, y, angle) {
  const r = Math.sqrt(x * x + y * y);
  if (r > 1.17) return p.jelly;
  const theta = Math.atan2(y, x) + angle;
  const fold = Math.cos(5 * theta + 0.88 * r);
  const edge = 0.86 + 0.24 * fold + 0.056 * Math.sin(10 * theta + 0.2);
  const mark = 1 - soften(edge - 0.035, 0.048, r);
  const veins =
    0.12 * Math.sin(36 * theta + 5 * r) + 0.065 * Math.sin(19 * theta - r);
  const color = mix(p.line, p.base, clamp(0.14 + 1.22 * r + veins));
  const wash = mix(p.jelly, color, mark * clamp(1.4 - r * 0.75));
  const stamen =
    (1 - soften(0.025, 0.02, Math.abs(r - 0.21))) *
    soften(0.26, 0.2, Math.cos(13 * theta));
  return mix(wash, gold, Math.max(stamen, 1 - soften(0.081, 0.025, r)));
}
function foil(p, x, y) {
  const gleam =
    Math.sin(12 * y + 4 * x) * 0.28 +
    hash(Math.floor(x * 57), Math.floor(y * 130)) * 0.36;
  return gleam > 0 ? mix(p.foil, ivory, gleam) : mix(p.foil, black, -gleam);
}
function cherry(color, x, y) {
  const r2 = x * x + y * y;
  const shine = dot(x + 0.07, y - 0.083, 0.044);
  const fruit = mix(color, black, clamp(r2 * 5 + 0.45 * y));
  return mix(fruit, ivory, 0.87 * shine);
}
// x crosses the front of a nail from -1 to 1. y runs from cuticle to tip.
// This sampler supplies the flat previews and the enamel's UV texture.
export function paint(design, p, x, y, index = 0) {
  const { base, line, accent, nude } = p;
  const f = x * 0.5 + 0.5;
  switch (design) {
    case "solid":
      return base;
    case "french": {
      const curve = 0.81 - 0.26 * x * x;
      return mix(mix(nude, accent, 0.13), base, soften(curve, 0.012, y));
    }
    case "ombre":
      return mix(mix(nude, accent, 0.17), base, soften(0.1, 0.82, y));
    case "aura": {
      const dist = x * x * 1.22 + Math.pow((y - 0.54) * 2.8, 2);
      return mix(base, accent, Math.exp(-dist * 4) * 0.94);
    }
    case "marble": {
      const warp =
        0.55 * Math.sin(y * 9 + x * 3 + index) +
        0.23 * Math.sin(x * 6 - y * 13) +
        0.08 * Math.sin(x * 17 + y * 23);
      const vein = Math.abs(Math.sin((x * 0.7 + y * 1.36 + warp) * 5.1));
      const thin = 1 - soften(0.017, 0.065, vein);
      const haze = Math.exp(-vein * 5);
      const washed = mix(
        base,
        accent,
        0.16 + 0.27 * haze + 0.08 * Math.sin(y * 13 + warp * 3),
      );
      return mix(mix(washed, accent, haze * 0.8), line, thin * 0.72);
    }
    case "ribbon": {
      const curve =
        x * 0.78 + 0.46 * Math.sin(y * 6.1 + index * 0.4) - y * 0.55;
      const band =
        soften(-0.15, 0.014, curve) * (1 - soften(0.07, 0.014, curve));
      const edge = 1 - soften(0.009, 0.016, Math.abs(curve - 0.16));
      return mix(mix(base, accent, band), line, edge);
    }
    case "check": {
      const checker =
        (Math.floor(f * 4 + 0.23 * Math.sin(y * 8)) +
          Math.floor(y * 7 + 0.22 * Math.sin(f * 6))) &
        1;
      return checker ? base : accent;
    }
    case "leopard": {
      const row = Math.floor(y * 7),
        col = Math.floor(f * 3.3 + (row % 2) * 0.5);
      const key = col + index * 9;
      const dx =
        f * 3.3 + (row % 2) * 0.5 - col - 0.5 + (hash(key, row) - 0.5) * 0.2;
      const dy = y * 7 - row - 0.5 + (hash(key + 4, row) - 0.5) * 0.2;
      const phi = Math.atan2(dy, dx),
        dist =
          Math.hypot(dx * 0.96, dy * 1.13) +
          0.043 * Math.sin(phi * 3 + row) +
          0.03 * Math.cos(phi * 5 + key);
      const gap = Math.sin(phi * 2.1 + key + row * 2) > 0.66;
      if (dist < 0.205) return mix(base, line, 0.3);
      if (dist < 0.33 && !gap) return line;
      return mix(base, accent, 0.22);
    }
    case "micro": {
      // A narrow curved free edge over a sheer milky base.
      const arc = y + 0.385 * x * x;
      const bed = mix(p.jelly, base, 0.11);
      return mix(bed, base, soften(0.915, 0.009, arc));
    }
    case "double": {
      const arc = y + 0.275 * x * x;
      const tip = mix(p.jelly, base, soften(0.754, 0.009, arc));
      const trace = band((arc - 0.655) * 4, 0.047);
      return mix(tip, base, trace);
    }
    case "moon": {
      const arc = y + 0.16 * x * x;
      const moon = mix(p.jelly, base, soften(0.238, 0.008, arc));
      if (Math.abs(arc - 0.241) > 0.019) return moon;
      return mix(moon, foil(p, x, y), band((arc - 0.241) * 4, 0.048));
    }
    case "stars": {
      const u = x * (index % 2 ? -1 : 1),
        v = 4 * y + 0.043 * (index - 2);
      const glints = Math.max(
        flare(u + 0.24, v - 1.89, 0.5),
        flare(u - 0.4, v - 0.94, 0.23),
        flare(u - 0.23, v - 2.96, 0.3),
      );
      const dots = Math.max(
        dot(u + 0.44, v - 0.89, 0.062),
        dot(u - 0.46, v - 2.05, 0.082),
        dot(u + 0.39, v - 2.77, 0.046),
        dot(u - 0.04, v - 3.48, 0.044),
      );
      const sky = mix(line, base, 0.36 + 0.65 * y);
      if (dots + glints === 0) return sky;
      return mix(
        sky,
        mix(foil(p, x, y), ivory, 0.37 * glints),
        Math.max(dots, glints),
      );
    }
    case "daisies": {
      const u = x * (index % 2 ? -1 : 1),
        v = 4 * y + 0.045 * (index - 2);
      if (v < 1.37) return daisy(p, u - 0.36, v - 0.87, 0.46, index);
      if (v < 2.55) return daisy(p, u + 0.3, v - 1.96, 0.55, index + 0.82);
      return daisy(p, u - 0.15, v - 3.02, 0.39, index + 0.47);
    }
    case "hearts": {
      const u = x * (index % 2 ? -1 : 1),
        v = 4 * y;
      const big = heart(u - 0.115 + (0.5 - y) * 0.7, v - 2.04, 0.48);
      const small = Math.max(
        heart(u + 0.38, v - 0.85, 0.211),
        heart(u + 0.22, v - 3.1, 0.181),
      );
      return mix(mix(base, p.detail, big), p.detail, small);
    }
    case "gilded": {
      const u = x * (index % 2 ? -1 : 1);
      const wave = u - 0.66 * Math.sin(y * 6.6 + 0.22 * index) + 0.04;
      const crack =
        wave +
        0.042 * Math.sin(65 * y + 6 * u) +
        0.026 * Math.cos(113 * y - 22 * u);
      const side = mix(p.jelly, base, soften(-0.02, 0.04, crack));
      const d = Math.abs(crack);
      if (d > 0.48) return side;
      const flake = hash(
        Math.floor(u * 30 + 1.9 * Math.sin(170 * y)),
        Math.floor(y * 92 + 1.24 * Math.sin(53 * u)),
      );
      return mix(
        side,
        foil(p, x, y),
        1 - soften(0.062 + 0.33 * flake ** 6, 0.027, d),
      );
    }
    case "petals": {
      const u = x * (index % 2 ? -1 : 1),
        v = 4 * y;
      return v < 1.92
        ? petals(p, u + 0.61, v - 0.79, index + 0.22)
        : petals(p, u - 0.52, v - 3.07, index + 0.68);
    }
    case "zebra": {
      const u = x * (index % 2 ? -1 : 1);
      const wave =
        6.7 * y +
        0.52 * u +
        0.215 * Math.sin(4.2 * u + 9.3 * y + index) +
        0.1 * Math.sin(6 * u - 16 * y);
      const t = wave - Math.floor(wave);
      const width = 0.22 + 0.105 * Math.sin(2.94 * wave + 1.85 * u);
      const stripe = band(t - 0.46, width);
      const split = band(
        t - 0.52 + 0.17 * Math.sin(4.6 * u + wave),
        0.105 * Math.cos(u * 2.7 + wave * 1.06),
      );
      const paper = mix(base, ivory, 0.4);
      return mix(paper, p.ink, stripe * (1 - split));
    }
    case "tortoise": {
      const u = 6 * x + index * 1.15,
        v = 25 * y;
      const spot =
        Math.sin(u + 1.2 * Math.sin(v * 0.86)) +
        0.71 * Math.cos(v + 0.89 * Math.sin(1.41 * u)) +
        0.39 * Math.cos(1.86 * u + 1.74 * v) +
        0.16 * Math.sin(4.18 * u - 1.98 * v) +
        0.06 * Math.sin(8.03 * u + 4.54 * v);
      const amber = mix(p.tortoise, base, 0.22 + 0.16 * Math.sin(u - v * 0.52));
      const shell = mix(amber, line, soften(-0.48, 0.86, spot));
      return mix(shell, p.dark, soften(0.37, 0.42, spot));
    }
    case "flames": {
      const u =
        x * (index % 2 ? 1 : -1) +
        0.168 * Math.sin(11 * y + 0.29 * index) +
        0.072 * Math.sin(23 * y);
      const heights = Math.max(
        0.678 * sq(clamp(1 - Math.abs(u + 0.125) / 0.423)),
        0.45 * sq(clamp(1 - Math.abs(u - 0.534) / 0.318)),
        0.37 * sq(clamp(1 - Math.abs(u + 0.735) / 0.305)),
      );
      const edge = y - 0.797 + heights;
      const fire = mix(base, line, 0.72 * soften(0.67, 0.32, y));
      const enamel = mix(p.jelly, fire, soften(-0.012, 0.024, edge));
      return mix(enamel, p.dark, 0.7 * band(edge, 0.012 + 0.058 * heights));
    }
    case "catEye": {
      const d = 4 * (y - 0.5) - x * 0.81 + 0.1 * (index - 2);
      const fleck = hash(Math.floor(x * 85), Math.floor(178 * y));
      const glow = Math.exp(-sq(d) * 2.89);
      const light = Math.exp(-sq(d) * 24);
      const velvet = mix(p.dark, base, 0.26 + 0.65 * glow + 0.1 * fleck);
      return mix(
        velvet,
        accent,
        light * 0.63 + fleck ** 7 * (0.18 + 0.67 * glow),
      );
    }
    case "cherries": {
      const u = x * (index % 2 ? 1 : -1),
        v = 4 * y + 0.046 * (index - 2);
      const color = mix(base, ivory, 0.29);
      const t = v - 1;
      const stemLeft = 0.13 - 0.45 * t + 0.09 * t * t;
      const stemRight = 0.13 + 0.19 * t - 0.071 * t * t;
      const stalk =
        Math.max(band(u - stemLeft, 0.029), band(u - stemRight, 0.026)) *
        soften(0.91, 0.04, v) *
        (1 - soften(2.35, 0.04, v));
      const leaf = dot((u + 0.125) * 0.47, v - 0.92 - 0.45 * u, 0.142);
      let art = mix(color, [49, 84, 42], Math.max(stalk, leaf));
      const dx1 = u + 0.355,
        dy1 = v - 2.45;
      const dx2 = u - 0.247,
        dy2 = v - 2.57;
      if (v > 2.07) {
        art = mix(art, cherry(p.cherry, dx1, dy1), dot(dx1, dy1, 0.307));
        art = mix(art, cherry(p.cherry, dx2, dy2), dot(dx2, dy2, 0.328));
      }
      return art;
    }
    case "plaid": {
      const u = (x + 0.12 * index) * 0.79;
      const v = (4 * y + 0.13 * index) * 0.8;
      const dx = u - Math.round(u),
        dy = v - Math.round(v);
      const under = mix(base, line, 0.68 * band(dx, 0.17));
      const over = mix(under, line, 0.65 * band(dy, 0.17));
      const weave = Math.max(band(dx - 0.32, 0.032), band(dy - 0.32, 0.032));
      const fine = Math.max(band(dx - 0.44, 0.014), band(dy - 0.44, 0.014));
      return mix(mix(over, p.detail, weave), p.detail, fine);
    }
    case "dots": {
      const v = 6.55 * y + 0.231,
        row = Math.floor(v);
      const u = 1.86 * x + 0.5 * (row % 2) + 0.065 * (index - 2);
      return mix(base, p.detail, dot(u - Math.round(u), v - row - 0.5, 0.213));
    }
    case "butterfly": {
      const v = 4 * (y - 0.47),
        u = Math.abs(x + 0.085 * (index - 2) * v);
      const top = v < 0.12 - 0.32 * u;
      const dx = u - 0.473;
      const dy = top ? v + 0.831 * u + 0.056 : v - 0.421 * u - 0.272;
      const radius = Math.sqrt(
        sq(dx / (top ? 0.459 : 0.349)) + sq(dy / (top ? 0.584 : 0.526)),
      );
      const body = dot(u * 6, v, 0.492);
      const antenna =
        band(u + 0.39 * (v + 0.35), 0.018) *
        soften(0.423, 0.06, -v) *
        (1 - soften(0.925, 0.035, -v));
      const background = mix(p.jelly, p.dark, Math.max(body, antenna));
      if (radius > 1.015) return background;
      const vein = Math.abs(
        Math.sin(8.1 * Math.atan2(v, u) + 0.18 * Math.sin(u * 4)),
      );
      const spot =
        (1 - soften(0.042, 0.022, Math.abs(radius - 0.868))) *
        soften(0.55, 0.22, Math.cos(26 * Math.atan2(dy, dx)));
      const color = mix(base, p.detail, 0.38 * radius);
      const wing = mix(
        color,
        p.dark,
        Math.max(1 - soften(0.08, 0.095, vein), soften(0.68, 0.038, radius)),
      );
      return mix(
        background,
        mix(wing, ivory, spot),
        1 - soften(0.962, 0.053, radius),
      );
    }
    default:
      return base;
  }
}

export function drawFlatSwatch(
  canvas,
  look,
  finish,
  index = 1,
  width = 82,
  height = 100,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = width;
  canvas.height = height;
  const p = pigments(paletteFor(look.color), index, look.accent),
    pixels = ctx.createImageData(width, height);
  // Keep figurative motifs upright in the tip-up picker. The live hand has
  // its tips facing down, so those motifs already face the viewer there.
  const upright = ["hearts", "cherries", "butterfly"].includes(look.design);
  const overlay = artwork(look, paletteFor(look.color).tones[1], index);
  for (let py = 0; py < height; py++) {
    const y = 1 - (py + 0.5) / height,
      bell = Math.max(0, Math.sin(Math.PI * y));
    const radius = width * 0.475 * bell ** 0.48 * (1.22 - 0.37 * y);
    for (let px = 0; px < width; px++) {
      const x = (px + 0.5 - width / 2) / Math.max(0.01, radius);
      if (Math.abs(x) >= 1) continue;
      const u = (px + 0.5 - width / 2) / (width * 0.475);
      const channels = inlay(
        overlay,
        paint(look.design, p, u, upright ? 1 - y : y, index),
        u,
        1 - y,
      );
      const dome = Math.sqrt(1 - x * x),
        edge = clamp(radius * (1 - Math.abs(x)));
      const glint =
        Math.exp(-((x + 0.4) ** 2) / 0.02) * Math.sin(Math.PI * y) ** 0.65;
      const shine =
        finish === "chrome"
          ? glint * 0.66 + 0.12 * Math.exp(-((x - 0.66) ** 2) / 0.008)
          : finish === "matte"
            ? 0.045
            : glint * 0.21;
      const grain =
        finish === "glitter" && hash(px, py) > 0.73
          ? hash(px + 3, py) * 0.64
          : 0;
      const k = (py * width + px) * 4;
      for (let c = 0; c < 3; c++) {
        let v = channels[c] * (0.65 + 0.35 * dome);
        if (finish === "chrome") v *= 0.69 + 0.36 * Math.cos(x * 6 + 0.51);
        pixels.data[k + c] = v + (255 - v) * clamp(shine + grain);
      }
      pixels.data[k + 3] = 255 * edge;
    }
  }
  ctx.putImageData(pixels, 0, 0);
}
