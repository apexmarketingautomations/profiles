import { characters, fonts, inks } from "./lettering.js";
import { designFor, paletteFor } from "./looks.js";
import { fingers, lengthOf, shapeOf, styleAt } from "./manicure.js";

const combine = (...values) => values.filter(Boolean).join(" · ");

function lettering(letter) {
  if (!letter?.text.trim()) return "";
  const name = inks.find(([, hex]) => hex === letter.ink)?.[0];
  return combine(
    "“" + letter.text.trim() + "”",
    fonts[letter.font][0],
    [name, letter.ink.toUpperCase()].filter(Boolean).join(" "),
    letter.size,
    letter.place,
  );
}

// Resolve overrides exactly as the editor does, so removing lettering on one
// finger or changing a single accent is reflected in both exports.
function reference({
  look,
  finish,
  tone,
  service,
  artist,
  notes,
  reference: inspiration,
}) {
  const nails = fingers.map((finger, i) => {
    const { color, design, accent, letter } = styleAt(look, i);
    const palette = paletteFor(color);
    const hex = palette.tones[1].toUpperCase();
    const base = palette.name === hex ? hex : palette.name + " " + hex;
    const accentHex = design === "solid" ? null : accent?.toUpperCase();
    return {
      finger,
      hex,
      accentHex,
      polish: combine(
        designFor(design).name,
        base,
        accentHex && "Accent " + accentHex,
      ),
      ink: lettering(letter),
    };
  });
  return {
    style: combine(lengthOf(look).name, shapeOf(look).name, finish),
    tone: tone && "Preview tone · " + tone,
    nails,
    preferences: [
      ["Service", service?.trim()],
      ["Artist", artist?.trim()],
      ["Gallery", inspiration],
      ["Notes", notes?.trim()],
    ].filter(([, value]) => value),
  };
}

export function designText(options) {
  const { style, tone, nails, preferences } = reference(options);
  const { look } = options;
  const spread = look.letter?.mode === "spread";
  const shared =
    look.letter?.text.trim() &&
    look.nails.every((n) => n.letter === undefined) &&
    (!spread || nails.every((nail) => nail.ink));
  const lines = nails.map((nail) => combine(nail.polish, !shared && nail.ink));
  const details =
    new Set(lines).size === 1
      ? ["All four nails · " + lines[0]]
      : lines.map((line, i) => combine(nails[i].finger, line));
  if (shared) {
    details.push(
      combine(
        spread ? "Across nails from pinky to index" : "On each nail",
        lettering(look.letter),
      ),
    );
  }
  return [
    "Profiles Downtown · Nail design",
    style,
    tone,
    ...details,
    ...preferences.map(([name, value]) =>
      combine(name === "Artist" ? "Artist preference" : name, value),
    ),
  ]
    .filter(Boolean)
    .join("\n");
}

// Wrap a pasted URL or other long word without cutting a combined character.
function wrap(ctx, text, width) {
  const lines = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const candidate = line ? line + " " + word : word;
    if (ctx.measureText(candidate).width <= width) {
      line = candidate;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    if (ctx.measureText(word).width <= width) {
      line = word;
      continue;
    }
    for (const part of characters(word)) {
      if (line && ctx.measureText(line + part).width > width) {
        lines.push(line);
        line = "";
      }
      line += part;
    }
  }
  if (line) lines.push(line);
  return lines;
}

const white = "#fffafd";
const pink = "#ff55aa";
const muted = "#d2c8d0";
const sans = (size, weight = 500) =>
  weight + " " + size + "px Montserrat, sans-serif";

export async function designCard(canvas, options) {
  if (
    !canvas?.width ||
    !canvas.height ||
    canvas.getAttribute?.("aria-hidden") === "true"
  )
    throw new Error("Wait for the manicure preview to load, then try again.");

  const { style, tone, nails, preferences } = reference(options);
  const card = document.createElement("canvas");
  card.width = 1080;
  const ctx = card.getContext("2d");
  const margin = 48;
  const right = card.width - margin;
  const content = right - margin;
  const photoTop = 146;
  const photoHeight = Math.round((canvas.height / canvas.width) * content);
  const titleY = photoTop + photoHeight + 66;
  const detailX = 272;
  const startY = titleY + (tone ? 96 : 60);

  // Measure all content before sizing the bitmap. Some nails may have very
  // different amounts of text, especially with custom lettering and colors.
  const rows = [
    ...nails,
    ...preferences.map(([label, value]) => ({ label, value })),
  ];
  let y = startY;
  for (const row of rows) {
    row.y = y;
    ctx.font = sans(29, 600);
    row.main = wrap(ctx, row.polish || row.value, right - detailX);
    ctx.font = sans(26);
    row.sub = row.ink ? wrap(ctx, row.ink, right - detailX) : [];
    y += 46 + row.main.length * 40 + row.sub.length * 38;
  }
  card.height = y + margin;
  ctx.fillStyle = "#0b0a0c";
  ctx.fillRect(0, 0, card.width, card.height);
  ctx.textBaseline = "middle";
  function text(value, x, y, font, color = white, align = "left") {
    ctx.fillStyle = color;
    ctx.font = font;
    ctx.textAlign = align;
    ctx.fillText(value, x, y);
  }
  function rule(at) {
    ctx.fillStyle = "#403740";
    ctx.fillRect(margin, at, content, 2);
  }
  function swatch(x, center, hex, radius) {
    ctx.beginPath();
    ctx.arc(x, center, radius, 0, Math.PI * 2);
    ctx.fillStyle = hex;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#ffffff80";
    ctx.stroke();
  }

  text("Profiles", margin, 61, "52px Marker, cursive");
  text("D O W N T O W N", margin + 5, 108, sans(21, 800), pink);
  text("NAIL DESIGN", right, 78, sans(27, 700), white, "right");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(canvas, margin, photoTop, content, photoHeight);
  text(style, margin, titleY, sans(46, 700));
  if (tone) text(tone, margin, titleY + 52, sans(26), muted);
  for (const row of rows) {
    rule(row.y);
    let lineY = row.y + 43;
    if (row.finger) {
      swatch(margin + 19, lineY, row.hex, 18);
      if (row.accentHex) swatch(margin + 36, lineY + 10, row.accentHex, 11);
      text(row.finger, margin + 61, lineY, sans(28, 700), pink);
    } else {
      text(row.label, margin, lineY, sans(27, 700), pink);
    }
    for (const line of row.main) {
      text(line, detailX, lineY, sans(29, 600));
      lineY += 40;
    }
    for (const line of row.sub) {
      text(line, detailX, lineY, sans(26), muted);
      lineY += 38;
    }
  }
  rule(y);
  return new Promise((resolve, reject) => {
    card.toBlob((blob) => {
      if (blob) resolve(blob);
      else
        reject(
          new Error(
            "The design image could not be saved. Try copying the details instead.",
          ),
        );
    }, "image/png");
  });
}
