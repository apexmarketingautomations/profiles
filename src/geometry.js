import { lengthOf, shapeOf } from "./manicure.js";
// Local axes on the four visible nail beds, ordered from pinky to index.
// The short photographic manicure anchors the cuticles. All extension,
// polish, light and shadow calculations use these same fingertip coordinates.
const beds = [
  [301, 578, 0.629, 64, 48, -1.4],
  [623, 684, 0.618, 72, 59.5, -1.1],
  [824, 639, 0.56, 70, 62, -2.1],
  [943, 489, 0.497, 69, 55, -1.6],
];
const crops = {
  short: [73, 29, 1080, 900],
  medium: [57, 21, 1140, 950],
  long: [31, 21, 1236, 1030],
  xl: [11, 12, 1338, 1115],
};
const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
const sq = (x) => x * x;
const grain = (x, y) => {
  let v = Math.imul(x ^ Math.imul(y, 3217), 0x45d9f3b);
  v = Math.imul(v ^ (v >>> 16), 0x45d9f3b);
  return ((v ^ (v >>> 16)) >>> 0) / 4294967296;
};
const toneCurves = {
  Porcelain: [0.7, 0.64, 0.615],
  Honey: [0.88, 0.84, 0.81],
  Caramel: [1, 1, 1],
  Cocoa: [1.66, 1.57, 1.42],
};
function skinPhoto(original, tone) {
  const pixels = new Uint8ClampedArray(original.data);
  const curves = toneCurves[tone] || toneCurves.Caramel;
  if (tone !== "Caramel") {
    const lut = curves.map((curve) =>
      Array.from({ length: 256 }, (_, n) => 255 * (n / 255) ** curve),
    );
    for (let k = 0; k < pixels.length; k += 4) {
      const r = pixels[k],
        g = pixels[k + 1],
        b = pixels[k + 2];
      const alpha = clamp((r - b - 8) / 42) * clamp((g - b + 4) / 12);
      if (!alpha) continue;
      for (let c = 0; c < 3; c++)
        pixels[k + c] += alpha * (lut[c][pixels[k + c]] - pixels[k + c]);
    }
  }
  return pixels;
}

// Radius along the free edge. v=0 is the straight sidewall and v=1 is
// the very end of the tip. Short points stay broad over the nail bed.
function profile(shape, v, extent, radius) {
  const corner = Math.min(0.14, (radius * 0.17) / extent);
  switch (shape) {
    case "square":
    case "coffin": {
      const taper = shape === "square" ? 0.042 : extent < 110 ? 0.27 : 0.396;
      const round = Math.max(0, 1 - (1 - v) / corner);
      return (
        1 -
        taper * v ** 1.27 -
        0.17 * (1 - Math.sqrt(Math.max(0, 1 - round * round)))
      );
    }
    case "oval":
      return Math.sqrt(Math.max(0, 1 - v ** 3.6));
    case "stiletto":
      return Math.sqrt(Math.max(0, 1 - v ** 1.7)) * (1 - v ** 1.8) ** 0.39;
    default:
      return Math.sqrt(Math.max(0, 1 - v ** 2.13)) * (1 - 0.12 * v * v);
  }
}

// Store the optical terms separately so changing polish never rebuilds a tip.
function surface(original, look) {
  const { data, width, height } = original;
  const ratio = lengthOf(look).ratio;
  const shape = shapeOf(look).id;
  const shadow = new Uint8Array(width * height);
  const nails = beds.map(([cx, cy, dx, bed, radius, center], i) => {
    const dy = Math.sqrt(1 - dx * dx),
      length = radius * 2 * ratio,
      over = length - bed;
    const maxX = Math.min(width, Math.ceil(cx + dx * over + radius + 6));
    const maxY = Math.min(height, Math.ceil(cy + dy * over + radius + 6));
    const count = Math.ceil((length + 15) * (radius * 2 + 12));
    const points = new Float32Array(9 * count);
    let n = 0;
    for (let y = cy - 112; y < maxY; y++) {
      for (let x = cx - 112; x < maxX; x++) {
        const along = (x - cx) * dx + (y - cy) * dy,
          side = (x - cx) * dy - (y - cy) * dx;
        if (along < -bed - 3 || along > over + 1 || Math.abs(side) > radius + 9)
          continue;
        const pixel = y * width + x,
          offset = pixel * 4;
        const v = clamp((along + bed) / length);
        const bedT = clamp((along + bed) / bed);
        const start = 33;
        const f = clamp((along - start) / (over - start));
        const root = Math.sqrt(Math.max(0, 1 - (1 - bedT) ** 2));
        const r =
          radius * (along < 0 ? root : profile(shape, f, over - start, radius));
        const cross = side - center * bedT;
        const edge = r - Math.abs(cross);
        const u = cross / radius;
        const boundary = clamp(Math.min(edge + 0.55, over - along + 0.55));
        let alpha = boundary;
        if (along < 24) {
          const red = data[offset],
            green = data[offset + 1],
            blue = data[offset + 2];
          const mask =
            clamp((blue - green + 5) / 10) * clamp((red - green - 8) / 20);
          const inside = edge > 7 && along > 5 - bed ? 1 : mask;
          alpha = inside + (boundary - inside) * smooth((along - 5) / 19);
        }
        if (!alpha) continue;
        // A rounded crown, dark bevel, two reflected strip lights and a small
        // catchlight at the cuticle reproduce the broad softbox over the hand.
        const roll = cross / Math.max(2, r);
        const rim = 1 - smooth(Math.min(edge, over - along) / 5);
        const volume =
          0.98 -
          0.29 * sq(roll - 0.24) -
          0.16 * v ** 4 -
          0.12 * (1 - bedT) ** 3;
        const diffuse = Math.max(0.24, volume - 0.14 * rim + 0.06 * u);
        const centerLine =
          0.29 + 0.032 * i + 0.086 * Math.sin(v * 4.7 + i * 0.9);
        const q = (v - (0.35 + 0.013 * i)) / (0.279 - 0.011 * Math.sin(i * 2));
        const span = Math.max(0, 1 - q * q);
        const main =
          smooth((span * 0.091 - Math.abs(u - centerLine)) / 0.024 + 0.47) *
          0.77 *
          smooth(span * 6);
        const glow =
          0.085 * Math.exp(-sq((u - centerLine) / 0.19) - q * q * 1.45);
        const reflected =
          0.16 * Math.exp(-sq((u + 0.66) / 0.064) - sq((v - 0.51) / 0.29));
        const cuticle =
          0.25 *
          Math.exp(-sq((edge - 4) / 1.24) - sq((bedT - 0.16) / 0.19)) *
          clamp(0.4 - u);
        const edgeLight =
          0.32 *
          smooth(
            (0.043 * (1 - sq((v - 0.765) / 0.108)) - Math.abs(roll - 0.65)) /
              0.019 +
              0.25,
          );
        const specular = clamp(main + glow + reflected + cuticle + edgeLight);
        const noise = grain(x, y);
        const gx = Math.floor(x / 5),
          gy = Math.floor(y / 5),
          flake = grain(gx, gy);
        const fx = (x % 5) - 1 - 2 * grain(gx + 31, gy),
          fy = (y % 5) - 1 - 2 * grain(gx, gy + 17);
        const sparkle =
          (noise > 0.91 ? (noise - 0.91) * 7.5 : 0) +
          (flake > 0.81
            ? (flake - 0.81) *
              6 *
              Math.exp(-(fx * fx + fy * fy) / (1 + grain(gx - 9, gy) * 1.6))
            : 0);
        points[n++] = offset;
        points[n++] = u;
        points[n++] = v;
        points[n++] = alpha;
        points[n++] = diffuse;
        points[n++] = specular;
        points[n++] = noise;
        points[n++] = sparkle;
        points[n++] = roll;
        if (along > 0) {
          const shift = Math.round(4 + v * 7);
          const k = pixel + width * shift - Math.round(shift * 0.6);
          shadow[k] = Math.max(
            shadow[k],
            Math.round(alpha * smooth(along / 39) * 115),
          );
        }
      }
    }
    return points.subarray(0, n);
  });
  // Separable box filter for a soft contact shadow just below the nail.
  const temp = new Uint8Array(shadow.length);
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < height; y++) {
      let sum = 0;
      for (let x = 0; x < width; x++) {
        const k = y * width + x;
        sum += (shadow[k + 4] || 0) - (shadow[k - 5] || 0);
        temp[k] = sum / 9;
      }
    }
    for (let x = 0; x < width; x++) {
      let sum = 0;
      for (let y = 0; y < height; y++) {
        const k = y * width + x;
        sum += (temp[k + 4 * width] || 0) - (temp[k - 5 * width] || 0);
        shadow[k] = sum / 9;
      }
    }
  }
  return { nails, shadow };
}

export { beds, crops, clamp, sq, skinPhoto, surface };
