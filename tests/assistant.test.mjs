import test from "node:test";
import assert from "node:assert/strict";
import { interpret } from "../src/salon/serviceGuide.js";
import { services, profiles, officialBooking } from "../src/salon/data.js";
import { initial, cuts, valid } from "../src/salon/hair.js";
import { daysFor } from "../src/salon/schedule.js";
test("All menu items can reach booking through the assistant", () => {
  const phrases = [
    "mani",
    "pedi",
    "acrylic",
    "nail art",
    "nail repair",
    "balayage",
    "grey coverage",
    "haircut",
    "blow dry",
    "facial",
    "dermaplaning",
    "body treatments",
    "lash fill",
    "brow",
    "lip wax",
    "leg wax",
  ];
  const menu = services.flatMap((g) => g.items);
  assert.equal(menu.length, phrases.length);
  for (const [i, item] of menu.entries()) {
    for (const request of [item.name, phrases[i]]) {
      const response = interpret(request);
      const exact = { "lash fill": "Lash Fill", "nail repair": "Nail Rescue" };
      assert.equal(
        response.state.service,
        exact[request] || item.name,
        request,
      );
      assert.equal(response.book, true);
    }
  }
});
test("Profiles keep correct providers and booking destination", () => {
  assert.equal(profiles.length, 9);
  for (const p of profiles) {
    assert.equal(p.photo, p.id === "randi-jo" ? "owner" : p.id);
    assert.equal(
      interpret("haircut with " + p.name).state.artist,
      p.services.includes("hair") ? p.name : "",
    );
    assert.equal(
      interpret("pedicure with " + p.name).state.artist,
      p.services.includes("nails") ? p.name : "",
    );
  }
  assert.equal(interpret("lashes with Sarah").state.artist, "Sarah");
  assert.equal(officialBooking, "/book/");
});
test("Guided choices carry artist, date, time and finish", () => {
  const day = daysFor()[0];
  const request = interpret("pedi with Jesse " + day.weekday + " at 2:30 pm");
  const finish = interpret("Sheer pink", request.state).state;
  assert.deepEqual(
    [finish.artist, finish.date, finish.time, finish.notes],
    ["Jesse", day.id, "14:30", "Sheer pink"],
  );
  const design = interpret(
    "Cherry chrome",
    interpret("nail art with Lily").state,
  );
  assert.match(design.design, /artist=lily/);
  assert.match(design.design, /look=wine/);
  assert.equal(interpret("First available", design.state).state.artist, "");
});
test("Hair links preserve style and only valid looks can be restored", () => {
  const hair = interpret("copper French bob");
  assert.match(hair.design, /cut=1&color=Copper/);
  assert.equal(cuts.length, 15);
  assert.equal(valid(initial), true);
  assert.equal(valid({ ...initial, model: 3 }), false);
  assert.equal(valid({ ...initial, cut: -1 }), false);
});
