import test from "node:test";
import assert from "node:assert/strict";
import {
  applyStyle,
  fingers,
  normalizeLook,
  styleAt,
  sameLook,
  mixed,
  lengths,
  shapes,
} from "../src/manicure.js";
import { normalizeLetter, inkDescription } from "../src/lettering.js";
import { designs, paint, paletteFor, pigments } from "../src/looks.js";

test("older saved manicures retain their original style", () => {
  const look = normalizeLook({ color: "blue", design: "ombre" });
  assert.equal(look.length, "medium");
  assert.equal(look.shape, "almond");
  assert.equal(mixed(look), false);
  assert.equal(styleAt(look, 3).color, "blue");
  assert.equal(normalizeLook({ color: "bad", design: "ombre" }), null);
});

test("individual ring and index nails survive reload and edits to the set", () => {
  const set = normalizeLook({ color: "lilac", design: "daisies" });
  const ring = applyStyle(set, 1, { design: "stars", accent: "#941735" });
  const index = applyStyle(ring, 3, { color: "#00428F", design: "butterfly" });
  const resized = applyStyle(index, 2, { shape: "coffin", length: "xl" });
  assert.equal(mixed(set), false);
  assert.equal(resized.shape, "coffin");
  assert.equal(resized.length, "xl");
  assert.ok(!sameLook(set, resized));
  const restored = normalizeLook(JSON.parse(JSON.stringify(resized)));
  assert.ok(sameLook(restored, resized));
  assert.equal(styleAt(restored, 3).color, "#00428F");
  assert.equal(styleAt(restored, 1).accent, "#941735");
  assert.equal(styleAt(restored, 2).design, "daisies");
  const recolored = applyStyle(restored, -1, { color: "coral" });
  assert.equal(styleAt(recolored, 3).color, "coral");
  assert.equal(styleAt(recolored, 3).design, "butterfly");
  assert.equal(styleAt(recolored, 1).accent, "#941735");
  assert.equal(styleAt(restored, 3).color, "#00428F");
});

test("all designs accept custom colors and give finite nail samples", () => {
  assert.equal(shapes.length * lengths.length, 20);
  assert.equal(new Set(designs.map((d) => d.id)).size, 48);
  assert.equal(designs.filter((d) => typeof d.draw === "function").length, 24);
  for (const { id, draw } of designs) {
    const custom = paletteFor("#6F377D");
    const a = pigments(custom, 1, "#FFDD22"),
      b = pigments(custom, 1, "#FE0123");
    let contrast = false;
    for (let i = 0; i < fingers.length; i++)
      for (let x = -8; x <= 8; x++)
        for (let y = 0; y <= 20; y++) {
          const c = paint(id, a, x / 10, y / 20, i);
          const d = paint(id, b, x / 10, y / 20, i);
          assert.ok(
            c.every((v) => Number.isFinite(v) && v >= 0 && v <= 255),
            id,
          );
          contrast ||= c.some((v, j) => Math.abs(v - d[j]) > 2);
        }
    if (id !== "solid" && !draw) assert.ok(contrast, id);
  }
});

test("the close-up uses four fingers and loads old sets with a fifth nail", () => {
  const old = normalizeLook({
    color: "blue",
    design: "stars",
    nails: [{}, {}, {}, { design: "roses" }, { color: "jade" }],
  });
  assert.deepEqual(fingers, ["Pinky", "Ring", "Middle", "Index"]);
  assert.equal(old.nails.length, 4);
  assert.equal(styleAt(old, 3).design, "roses");
  assert.equal(old.letter, null);
});

test("lettering fits a whole set, an independent finger, and a saved look", () => {
  const set = normalizeLook({
    color: "lilac",
    design: "sakura",
    letter: {
      text: "LOVE",
      mode: "spread",
      font: "gothic",
      ink: "#EFBE5B",
      place: "tip",
    },
  });
  const textByNail = (look) =>
    fingers.map((_, i) => styleAt(look, i).letter?.text);
  assert.equal(
    inkDescription(set.letter, true),
    "“LOVE” · Across nails · Gothic · Gold · Medium · Tip",
  );
  assert.deepEqual(textByNail(set), ["L", "O", "V", "E"]);
  assert.equal(mixed(set), false);
  const edited = applyStyle(set, 1, {
    design: "locket",
    letter: normalizeLetter({ text: "Hi", font: "script" }),
  });
  assert.deepEqual(textByNail(edited), ["L", "Hi", "V", "E"]);
  assert.ok(!sameLook(edited, set));
  const restored = normalizeLook(JSON.parse(JSON.stringify(edited)));
  assert.ok(sameLook(edited, restored));
  assert.equal(styleAt(restored, 1).letter.font, "script");
  const cleared = applyStyle(restored, 1, { letter: null });
  assert.deepEqual(textByNail(normalizeLook(cleared)), [
    "L",
    undefined,
    "V",
    "E",
  ]);
  const repeated = applyStyle(cleared, -1, {
    letter: normalizeLetter({ text: "Florence!" }),
  });
  assert.deepEqual(textByNail(repeated), Array(4).fill("Florence"));
  const plain = applyStyle(repeated, -1, { letter: null });
  assert.deepEqual(textByNail(plain), Array(4).fill(undefined));
  assert.equal(styleAt(plain, 1).design, "locket");
  assert.equal(styleAt(plain, 0).design, "sakura");
});

test("lettering counts graphemes and handles invalid saved values", () => {
  assert.equal(normalizeLetter(null), null);
  assert.equal(normalizeLetter({ text: 42 }), null);
  const set = normalizeLook({
    color: "jade",
    design: "orchid",
    letter: {
      text: "a\u0301\n美CDE",
      mode: "spread",
      font: "bad",
      ink: "#BAD",
    },
  });
  assert.equal(set.letter.text, "á美CD");
  assert.equal(set.letter.font, "serif");
  assert.equal(set.letter.ink, "#fffaf2");
  assert.equal(styleAt(set, 1).letter.text, "美");
  assert.equal(styleAt(set, 3).letter.text, "D");
});
