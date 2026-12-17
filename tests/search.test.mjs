import assert from "node:assert/strict";
import test from "node:test";
import { readFile, access } from "node:fs/promises";
import { routes } from "../src/salon/seo.js";
import {
  contact,
  profiles,
  services,
  officialBooking,
} from "../src/salon/data.js";

const read = (file) => readFile("dist/client/" + file, "utf8");
test("Sitemap, guide, canonical URLs and structured data describe the same public pages", async () => {
  const robots = await read("robots.txt");
  assert.match(robots, /User-agent: \*\s+Allow: \//);
  const origin = new URL(robots.match(/Sitemap: (.+)/)[1]).origin;
  const guide = await read("llms.txt");
  assert(guide.includes(officialBooking));
  assert(guide.includes(contact.address));
  const locations = [
    ...(await read("sitemap.xml")).matchAll(/<loc>([^<]+)<\/loc>/g),
  ].map((m) => m[1]);
  const publicPages = routes.filter(
    (p) =>
      ![
        "/404",
        "/checkout",
        "/requests",
        "/pilot",
        "/feedback",
        "/back-office",
      ].includes(p),
  );
  assert.equal(locations.length, publicPages.length);
  const titles = new Set(),
    descriptions = new Set();
  for (const path of publicPages) {
    const address = origin + path + (path === "/" ? "" : "/");
    assert(locations.includes(address));
    assert(guide.includes("(" + address + ")"));
    const html = await read(new URL(address).pathname.slice(1) + "index.html");
    assert(html.includes('<link rel="canonical" href="' + address + '">'));
    const graph = JSON.parse(
      html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1],
    )["@graph"];
    const salon = graph.find((n) => n["@type"] === "BeautySalon");
    assert.equal(salon.telephone, contact.e164);
    assert.ok(salon.sameAs.includes(contact.facebook));
    assert.ok(salon.sameAs.includes(contact.instagram));
    assert.ok(html.includes('href="' + contact.instagram + '"'));
    assert.ok(html.includes('href="' + contact.facebook + '"'));
    assert.equal(salon.potentialAction.target, origin + "/book/");
    assert.equal(
      salon.openingHoursSpecification.length,
      contact.hours.filter((d) => d.opens).length,
    );
    const page = graph.find((n) => n["@id"] === address + "#page");
    assert.equal(page.url, address);
    await access("dist/client" + new URL(page.image).pathname);
    titles.add(page.name);
    descriptions.add(page.description);
    const group = services.find((g) => g.path === path);
    if (group)
      assert.deepEqual(
        page.mainEntity.itemListElement.map((row) => row.item.name),
        group.items.map((item) => item.name),
      );
    const person = profiles.find((p) => path === "/team/" + p.id);
    if (person) assert.equal(page.mainEntity.jobTitle, person.role);
  }
  assert.equal(titles.size, publicPages.length);
  assert.equal(descriptions.size, publicPages.length);
});

test("Staff login appears above the main navigation and in the salon footer", async () => {
  for (const path of routes.filter(
    (p) => !["/pilot", "/feedback", "/back-office", "/404"].includes(p),
  )) {
    const html = await read(
      (path === "/" ? "" : path.slice(1) + "/") + "index.html",
    );
    const login =
      /<a class="staff-login" href="\/back-office\/" rel="nofollow" target="_top">[^]*?Staff login<\/a>/;
    const header = html.indexOf('<header class="mast"');
    assert.ok(header > 0, path);
    assert.match(html.slice(0, header), login, path);
    assert.match(
      html.slice(html.indexOf('<footer class="salon-footer"')),
      login,
      path,
    );
  }
});

test("Every published profile and original gallery image is reachable from the public site", async () => {
  const [home, team, owner, gallery, skin] = await Promise.all(
    ["", "team/", "team/randi-jo/", "gallery/", "services/skin/"].map((s) =>
      read(s + "index.html"),
    ),
  );
  for (const p of profiles) {
    for (const doc of [home, team])
      assert.ok(doc.includes('href="/team/' + p.id + '"'), p.name);
    assert.ok(team.includes("/salon/" + p.photo + ".webp"));
    assert.ok(gallery.includes("/salon/" + p.photo + ".webp"));
  }
  assert.match(owner, /every service on the menu/);
  assert.match(owner, /"knowsAbout"/);
  for (const studio of ["hair", "nail"])
    assert.ok(
      owner.includes('href="/' + studio + '-designer?artist=randi-jo"'),
    );
  for (const s of services) {
    const html = await read("services/" + s.id + "/index.html");
    const href = 'href="/book/?artist=randi-jo&amp;service=' + s.id;
    assert.ok(html.includes(href + '&amp;start=1"'), s.name);
    for (const [index, item] of s.items.entries())
      assert.ok(
        owner.includes(href + "&amp;item=" + index + '&amp;start=1"'),
        item.name,
      );
  }
  for (const page of [home, team, owner])
    assert.ok(page.includes('href="/book/?artist=randi-jo&amp;start=1"'));
  assert.equal(
    new Set(
      [...gallery.matchAll(/class="photo-frame shot-([-a-z]+)"/g)].map(
        (m) => m[1],
      ),
    ).size,
    20,
  );
  assert.ok(skin.includes("/salon/skin.webp"));
  assert.doesNotMatch(team, /randi-jo\.webp|service=undefined/);
});
