export const fonts = {
  serif: ["Serif", 'bold 100px Georgia, "Times New Roman", serif'],
  script: ["Script", "700 100px InkScript, cursive"],
  gothic: ["Gothic", "700 100px InkGothic, serif"],
  block: ["Block", "850 100px Montserrat, sans-serif"],
  brush: ["Brush", "100px Marker, sans-serif"],
};
export const inks = [
  ["White", "#fffaf2"],
  ["Black", "#181017"],
  ["Gold", "#efbe5b"],
  ["Silver", "#bec9db"],
  ["Pink", "#ff268e"],
  ["Red", "#bf153c"],
];
export const letterDefault = {
  text: "",
  font: "serif",
  ink: inks[0][1],
  place: "center",
  size: "medium",
  mode: "repeat",
};
export function characters(str) {
  const normalized = str.normalize("NFC");
  if (typeof Intl.Segmenter === "function") {
    return Array.from(
      new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(
        normalized,
      ),
      (s) => s.segment,
    );
  }
  return Array.from(normalized);
}
export function normalizeLetter(letter) {
  if (!letter || typeof letter.text !== "string") return null;
  const mode = letter.mode === "spread" ? "spread" : "repeat";
  const text = characters(letter.text.slice(0, 160).replace(/[\x00-\x1f]/g, ""))
    .slice(0, mode === "spread" ? 4 : 8)
    .join("");
  return {
    text,
    mode,
    font: Object.hasOwn(fonts, letter.font) ? letter.font : letterDefault.font,
    ink: /^#[a-f0-9]{6}$/i.test(letter.ink)
      ? letter.ink.toLowerCase()
      : letterDefault.ink,
    place: ["base", "center", "tip"].includes(letter.place)
      ? letter.place
      : "center",
    size: ["small", "medium", "large"].includes(letter.size)
      ? letter.size
      : "medium",
  };
}
export function letterAt(letter, index) {
  if (!letter || index < 0 || letter.mode !== "spread") return letter;
  const text = characters(letter.text)[index] || "";
  return { ...letter, text, mode: "repeat" };
}
export function equalInk(a, b) {
  if (!a?.text?.trim() && !b?.text?.trim()) return true;
  return Object.keys(letterDefault).every((key) => a?.[key] === b?.[key]);
}
export function inkDescription(letter, includeLayout = false) {
  if (!letter?.text?.trim()) return "";
  const ink = inks.find(([, hex]) => hex === letter.ink)?.[0] || letter.ink;
  const layout = letter.mode === "spread" ? "Across nails" : "Repeat word";
  const title = (value) => value[0].toUpperCase() + value.slice(1);
  return [
    "“" + letter.text + "”",
    includeLayout && layout,
    fonts[letter.font][0],
    ink,
    title(letter.size),
    title(letter.place),
  ]
    .filter(Boolean)
    .join(" · ");
}
