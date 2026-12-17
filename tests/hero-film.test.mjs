import { readFile } from "node:fs/promises";
import test from "node:test";
import assert from "node:assert/strict";
import { routes } from "../src/salon/seo.js";

const page = (path) =>
  readFile(
    "dist/client" + path + (path === "/404" ? ".html" : "/index.html"),
    "utf8",
  );

test("the homepage alone embeds the inline, silent loop and keeps its photo and designer link", async () => {
  const html = await page("");
  const film = html.match(/<video\b[^>]*>.*?<\/video>/s)?.[0];
  assert(film);
  for (const name of ["muted", "loop", "playsinline"])
    assert.match(film, new RegExp("\\b" + name + "\\b", "i"));
  assert.match(film, /preload="none"/);
  assert.doesNotMatch(film, /\bcontrols\b/);
  assert.match(html, /src="\/salon\/campaign.webp"/);
  assert.match(html, /href="\/nail-designer\?look=fuchsia"/);
  for (const ext of ["mp4", "webm"]) {
    const src = "/salon/fuchsia-wave." + ext;
    assert(film.includes('src="' + src + '"'));
    const data = await readFile("dist/client" + src);
    assert(data.length > 100000);
    if (ext === "mp4") {
      assert(data.includes("vide"));
      assert(!data.includes("soun"));
      assert(data.indexOf("moov") < data.indexOf("mdat"));
    } else {
      assert(data.includes("V_VP9"));
      assert(!data.includes("A_OPUS") && !data.includes("A_VORBIS"));
    }
  }
  for (const path of routes.filter((p) => p !== "/")) {
    assert(!(await page(path)).includes("fuchsia-wave."), path);
  }
});
