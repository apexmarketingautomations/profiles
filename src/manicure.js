import { equalInk, letterAt, normalizeLetter } from "./lettering.js";
import { paletteFor, designFor } from "./looks.js";

export const lengths = [
  { id: "short", name: "Short", ratio: 1.66 },
  { id: "medium", name: "Medium", ratio: 2.41 },
  { id: "long", name: "Long", ratio: 3.03 },
  { id: "xl", name: "XL", ratio: 3.73 },
];
export const shapes = [
  {
    id: "almond",
    name: "Almond",
    outline: "M2 25V16C2 10 6 1 10 1S18 10 18 16V25Q10 32 2 25Z",
  },
  {
    id: "oval",
    name: "Oval",
    outline: "M2 23V12C2 -2.7 18 -2.7 18 12V23Q10 32 2 23Z",
  },
  {
    id: "square",
    name: "Square",
    outline: "M2 24V3Q2 2 3 2H17Q18 2 18 3V24Q10 32 2 24Z",
  },
  {
    id: "coffin",
    name: "Coffin",
    outline: "M2 24V16L5 2H15L18 16V24Q10 32 2 24Z",
  },
  {
    id: "stiletto",
    name: "Stiletto",
    outline: "M2 24V18Q2 15 10 1Q18 15 18 18V24Q10 32 2 24Z",
  },
];
export const fingers = ["Pinky", "Ring", "Middle", "Index"];
export const lengthOf = (look) =>
  lengths.find((l) => l.id === look.length) || lengths[1];
export const shapeOf = (look) =>
  shapes.find((s) => s.id === look.shape) || shapes[0];
// Length and shape are properties of the set. A finger can override any
// polish property. Unchanged properties inherit the most recent set color.
const keys = ["design", "color", "accent", "letter"];
export function styleAt(look, i) {
  const { design, color, accent = null } = look;
  return {
    design,
    color,
    accent,
    letter: letterAt(look.letter, i),
    ...look.nails?.[i],
  };
}
function validStyle(input = {}) {
  const style = {};
  if (designFor(input?.design)) style.design = input.design;
  if (paletteFor(input?.color)) style.color = input.color;
  if (input?.accent === null || /^#[0-9a-f]{6}$/i.test(input?.accent))
    style.accent = input.accent;
  if (input?.letter === null || input?.letter?.text !== undefined)
    style.letter = normalizeLetter(input.letter);
  return style;
}
export function normalizeLook(input) {
  const defaults = validStyle(input);
  if (!defaults.color || !defaults.design) return null;
  return {
    design: defaults.design,
    color: defaults.color,
    accent: defaults.accent ?? null,
    letter: defaults.letter ?? null,
    shape: shapeOf(input).id,
    length: lengthOf(input).id,
    nails: fingers.map((_, i) => validStyle(input.nails?.[i])),
  };
}
export function applyStyle(look, index, delta) {
  const next = { ...look };
  const nails = look.nails.map((n) => ({ ...n }));
  for (const [key, value] of Object.entries(delta)) {
    if (index === -1 || !keys.includes(key)) {
      next[key] = value;
      nails.forEach((n) => delete n[key]);
    } else if (
      key === "letter"
        ? equalInk(value, letterAt(look.letter, index)) && value?.text !== ""
        : value === look[key]
    )
      delete nails[index][key];
    else nails[index][key] = value;
  }
  return { ...next, nails };
}
export const mixed = (look) =>
  look.nails.some((n) => Object.keys(n).length > 0);
export function sameLook(a, b) {
  if (!a || !b || a.length !== b.length || a.shape !== b.shape) return false;
  return fingers.every((_, i) => {
    const left = styleAt(a, i),
      right = styleAt(b, i);
    return keys.every((k) =>
      k === "letter" ? equalInk(left[k], right[k]) : left[k] === right[k],
    );
  });
}
