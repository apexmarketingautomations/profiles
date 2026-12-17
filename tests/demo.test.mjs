import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir, access } from "node:fs/promises";
import { services } from "../src/salon/data.js";
import { routes } from "../src/salon/seo.js";
import { availableStarts, daysFor, artistsFor } from "../src/salon/schedule.js";
import { guest, saveVisit, visits, changeVisit } from "../src/salon/demo.js";

const tab = () => {
  const values = new Map();
  return {
    getItem: (k) => values.get(k) ?? null,
    setItem: (k, v) => values.set(k, v),
  };
};
const date = daysFor()[0].id;
const base = {
  service: "Custom Nail Art",
  artist: "Lily",
  date,
  time: "10:00",
  image: "sample.jpg",
  summary: "Long almond",
  notes: "Ring finger accent",
};
test("demo inbox isolates separate tabs and uses only the sample identity", () => {
  const first = (globalThis.sessionStorage = tab());
  saveVisit({ ...base, name: "Other name", phone: "0000000000" });
  globalThis.sessionStorage = tab();
  assert.deepEqual(visits(), []);
  globalThis.sessionStorage = first;
  const [item] = visits();
  assert.equal(item.name, guest.name);
  assert.equal(item.phone, guest.phone);
  assert.equal(item.image, base.image);
  assert.equal(item.notes, base.notes);
  assert.equal(item.summary, base.summary);
});
test("a sample request blocks overlapping times, moves, cancels, and can be cleared", () => {
  globalThis.sessionStorage = tab();
  const item = saveVisit(base);
  assert.throws(() => saveVisit({ ...base, time: "10:30" }), /unavailable/);
  const approved = changeVisit(item, { status: "Approved" });
  assert.equal(approved.status, "Approved");
  assert.throws(() => changeVisit(item, null), /changed/);
  const moved = changeVisit(approved, {
    time: "13:00",
    date,
    artist: "Taylor",
  });
  assert.equal(moved.status, "Pending");
  assert.equal(moved.endTime, "14:30");
  assert.equal(moved.assignedArtist, "Taylor");
  assert.equal(moved.image, item.image);
  const cancelled = changeVisit(moved, { status: "Cancelled" });
  assert(
    availableStarts({ ...base, artist: "Taylor" }, visits()).some(
      (s) => s.time === "13:00",
    ),
  );
  changeVisit(cancelled, null);
  assert.equal(visits().length, 0);
});
test("all 16 service types have times and appropriate staff", () => {
  const items = services.flatMap((g) => g.items);
  assert.equal(items.length, 16);
  for (const { name: service } of items) {
    const artists = artistsFor(service);
    assert(artists.length);
    for (const { name: artist } of artists) {
      globalThis.sessionStorage = tab();
      const row = saveVisit({ date, service, artist, time: "10:00" });
      assert.equal(row.assignedArtist, artist);
      assert(row.duration > 0);
    }
  }
});
test("the presentation has working local links, only the official external booking link and no indexable demo appointments", async () => {
  const files = await readdir("dist/client", { recursive: true });
  assert(files.includes("sitemap.xml"));
  for (const path of routes) {
    const file =
      path === "/404"
        ? "404.html"
        : (path === "/" ? "" : path.slice(1) + "/") + "index.html";
    const doc = await readFile("dist/client/" + file, "utf8");
    const excluded = ["/book", "/requests", "/pilot", "/feedback", "/back-office", "/404"].includes(path);
    assert.match(
      doc,
      excluded
        ? /name="robots" content="noindex, nofollow/
        : /name="robots" content="index, follow/,
    );
    assert(doc.includes('data-route="' + path + '"'));
    assert.equal(doc.includes('rel="canonical"'), !excluded);
    for (const [, url] of doc.matchAll(/(?:src|href|content)="(\/[^"]+)"/g)) {
      const local = new URL(url, "https://example.test").pathname;
      if (!routes.includes(local)) await access("dist/client" + local);
    }
  }
  for (const file of files.filter((f) => /\.(html|js)$/.test(f))) {
    const contents = await readFile("dist/client/" + file, "utf8");
    assert.doesNotMatch(
      contents.replaceAll(
        "https://stxcloud.com/#/clientlogin/profilesdowntown",
        "",
      ),
      /stxcloud/i,
    );
    assert.doesNotMatch(
      contents.replaceAll("https://www.profilesdowntown.com/", ""),
      /\/api\/(requests|availability)|127\.0\.0\.1|www\.profilesdowntown\.com/i,
    );
  }
});
