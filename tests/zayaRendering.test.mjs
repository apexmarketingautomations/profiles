import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { planQuestion, answerQuestion } from "../src/salon/zaya.js";
import { visitLook } from "../src/salon/zayaVisit.js";
import { languages, label } from "../src/salon/zayaLanguages.js";

// Compile the real JSX in memory, sharing React with the server renderer.
async function loadChoices() {
  const { outputFiles } = await build({
    entryPoints: ["src/salon/ZayaChoices.jsx"],
    platform: "node",
    bundle: true,
    format: "esm",
    write: false,
    plugins: [
      {
        name: "shared-packages",
        setup(b) {
          b.onResolve({ filter: /^[^./]/ }, ({ path, kind }) =>
            kind === "entry-point"
              ? undefined
              : { path: import.meta.resolve(path), external: true },
          );
        },
      },
    ],
  });
  return import(
    "data:text/javascript;base64," +
      Buffer.from(outputFiles[0].contents).toString("base64")
  );
}

test("Zaya renders all time buttons and a date selector alongside the chosen design in every language", async () => {
  const { ZayaChoices } = await loadChoices();
  const bride = planQuestion("Soft bridal nails", {});
  const artist = planQuestion("Jesse", bride.state);
  const slots = Array.from({ length: 18 }, (_, i) => ({
    time: String(10 + Math.floor(i / 2)) + ":" + (i % 2 ? "30" : "00"),
    assignedArtist: "Jesse",
  }));
  const day = await answerQuestion(
    "Find an opening",
    artist.state,
    {},
    null,
    async () => ({ slots }),
  );
  const sold = await answerQuestion(
    day.state.date + " any time",
    day.state,
    { day: day.state.date },
    null,
    async () => ({ slots: [] }),
  );
  for (const lang of Object.keys(languages)) {
    const view = (turn) =>
      renderToStaticMarkup(
        createElement(ZayaChoices, { turn, lang, look: visitLook(turn.state) }),
      );
    const html = view(day);
    assert.ok(html.includes(label("Pink French", lang)));
    assert.ok(html.includes(label("All dates", lang)));
    assert.equal((html.match(/· Jesse"/g) || []).length, 18);
    assert.match(html, /6:30 PM · Jesse/);
    assert.ok(!html.includes(label("Full calendar", lang)));
    const empty = view(sold);
    assert.ok(empty.includes(label("All dates", lang)));
    assert.ok(!empty.includes("6:30 PM"));
    assert.ok(!empty.includes(label("Full calendar", lang)));
  }
});
