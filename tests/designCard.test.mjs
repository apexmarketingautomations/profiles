import test from "node:test";
import assert from "node:assert/strict";
import { designCard, designText } from "../src/designCard.js";
import { normalizeLook } from "../src/manicure.js";

const set = {
  color: "lilac",
  design: "sakura",
  length: "long",
  shape: "coffin",
  letter: { text: "LOVE", mode: "spread", size: "small", place: "tip" },
};

test("the salon receives one clear description for a uniform design", () => {
  const text = designText({
    look: normalizeLook(set),
    finish: "Nail art",
    tone: "Honey",
    service: "Gel manicure",
    artist: "Lily",
    notes: "  Match the thumbs to the ring fingers.  ",
  });
  assert.equal(
    text,
    [
      "Profiles Downtown · Nail design",
      "Long · Coffin · Nail art",
      "Preview tone · Honey",
      "All four nails · Sakura · Lilac #B58AD3",
      "Across nails from pinky to index · “LOVE” · Serif · White #FFFAF2 · small · tip",
      "Service · Gel manicure",
      "Artist preference · Lily",
      "Notes · Match the thumbs to the ring fingers.",
    ].join("\n"),
  );
});

test("individual art, colors and lettering override the set without stale details", () => {
  const look = normalizeLook({
    ...set,
    accent: "#ff3602",
    nails: [
      {},
      { design: "solid", color: "#feaf00", letter: null },
      {
        design: "butterfly",
        accent: "#8086c9",
        letter: {
          text: "É",
          font: "script",
          ink: "#123456",
          size: "large",
          place: "base",
        },
      },
      { accent: null },
    ],
  });
  const text = designText({ look, finish: "Chrome", notes: "  " });
  assert.deepEqual(text.split("\n").slice(2), [
    "Pinky · Sakura · Lilac #B58AD3 · Accent #FF3602 · “L” · Serif · White #FFFAF2 · small · tip",
    "Ring · Solid · #FEAF00",
    "Middle · Butterfly · Lilac #B58AD3 · Accent #8086C9 · “É” · Script · #123456 · large · base",
    "Index · Sakura · Lilac #B58AD3 · “E” · Serif · White #FFFAF2 · small · tip",
  ]);
});

test("short inscriptions keep the correct nails blank", () => {
  const look = normalizeLook({
    ...set,
    letter: { text: " AB", mode: "spread" },
  });
  const text = designText({ look, finish: "Matte" });
  assert.match(text, /Pinky · Sakura · Lilac #B58AD3\nRing .*“A”/);
  assert.match(text, /Middle .*“B”/);
  assert.match(text, /Index · Sakura · Lilac #B58AD3$/);
});

test("a repeated inscription is identified without duplicating the details", () => {
  const look = normalizeLook({
    ...set,
    letter: { text: "Amore", font: "gothic", ink: "#efbe5b" },
  });
  const text = designText({ look, finish: "Glitter" });
  assert.match(text, /On each nail · “Amore” · Gothic · Gold #EFBE5B/);
  assert.equal(text.split("Amore").length, 2);
});

test("a loading or unavailable preview cannot produce a blank card", async () => {
  await assert.rejects(designCard(null, {}), /preview/);
  await assert.rejects(
    designCard({ width: 300, height: 150, getAttribute: () => "true" }, {}),
    /preview/,
  );
});

test("card layout preserves the entire preview and wraps a long continuous note", async (t) => {
  const source = { width: 1236, height: 1030 };
  const labels = [];
  const ctx = {
    measureText: (text) => ({ width: text.length * 20 }),
    fillRect() {},
    beginPath() {},
    arc() {},
    fill() {},
    stroke() {},
    drawImage(image, x, y, width, height) {
      assert.equal(image, source);
      assert.equal(width / height, source.width / source.height);
    },
    fillText(value, x, y) {
      labels.push({ value, x, y });
    },
  };
  const card = {
    getContext: () => ctx,
    toBlob: (callback, type) => callback(new Blob([], { type })),
  };
  const old = globalThis.document;
  t.after(() => {
    if (old === undefined) delete globalThis.document;
    else globalThis.document = old;
  });
  globalThis.document = { createElement: () => card };
  const notes = "W".repeat(240);
  const blob = await designCard(source, {
    look: normalizeLook(set),
    finish: "Nail art",
    notes,
  });
  assert.equal(blob.type, "image/png");
  assert.equal(card.width, 1080);
  for (const finger of ["Pinky", "Ring", "Middle", "Index"]) {
    assert.ok(labels.some((l) => l.value === finger));
  }
  const parts = labels.filter((l) => l.value.startsWith("W"));
  assert.equal(parts.map((l) => l.value).join(""), notes);
  assert.ok(parts.length > 1);
  for (const { value, x, y } of parts) {
    assert.ok(x + ctx.measureText(value).width < card.width);
    assert.ok(y + 20 < card.height);
  }
});

test("the shared gallery reference stays separate from custom client notes", () => {
  const text = designText({
    look: normalizeLook(set),
    finish: "Nail art",
    reference: "Gilded brushstrokes",
    notes: "Plain thumbs",
  });
  assert.match(text, /Gallery · Gilded brushstrokes\nNotes · Plain thumbs$/);
});
