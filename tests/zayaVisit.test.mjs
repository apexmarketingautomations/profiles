import test from "node:test";
import assert from "node:assert/strict";
import { greeting, planQuestion, answerQuestion } from "../src/salon/zaya.js";
import {
  visitHandoff,
  visitLook,
  pairingFor,
  selectedSlot,
  declinesExtras,
  nextVisitHref,
  zayaMood,
} from "../src/salon/zayaVisit.js";
import { findOpenings } from "../src/salon/zayaSchedule.js";
import { label } from "../src/salon/zayaLanguages.js";
import { initial, shades } from "../src/salon/hair.js";

const canvas = {
  selection: { service: "Custom Nail Art", artist: "", look: "fuchsia" },
};
const slots = ["10:00", "10:30", "11:00"].map((time) => ({
  time,
  assignedArtist: "Jesse",
}));
const base = greeting("/nail-designer", canvas).state;
const bride = planQuestion("Soft bridal nails", base);
test("The live bridal path carries Pink French into time selection and review even over a Fuchsia wave canvas", async () => {
  const artist = planQuestion("Jesse", bride.state);
  let calls = 0;
  const openings = await answerQuestion(
    "Find an opening",
    artist.state,
    {},
    null,
    async (request) => {
      assert.equal(request.artist, "Jesse");
      assert.equal(request.service, "Custom Nail Art");
      assert.equal(request.action, "times");
      calls++;
      return { slots };
    },
  );
  const { draft, useStudio } = visitHandoff(
    openings.state,
    openings.slots[1],
    canvas,
  );
  assert.equal(calls, 1);
  assert.equal(useStudio, false);
  assert.equal(draft.inspiration.preset, "blush");
  assert.equal(draft.inspiration.tone, "Caramel");
  assert.match(draft.inspiration.summary, /Pink French/);
  assert.equal(draft.notes, "Pink French");
  assert.equal(draft.time, "10:30");
  assert.equal(draft.artist, "Jesse");
  assert.equal(draft.fromChat, true);
  assert.equal(draft.followUp, undefined);
  assert.equal(canvas.selection.look, "fuchsia");
  assert.equal(
    visitHandoff(openings.state, slots[1], {
      selection: { ...canvas.selection, look: "blush" },
    }).useStudio,
    true,
  );
});
test("The matched design stays editable and unrelated services never attach it", () => {
  assert.equal(visitHandoff(base, slots[1], canvas).useStudio, true);
  const temp = {
    selection: { ...canvas.selection, look: "" },
    summary: "Custom mix",
  };
  const custom = planQuestion(
    "Find an opening",
    greeting("/nail-designer", temp).state,
  ).state;
  assert.equal(visitHandoff(custom, slots[0], temp).useStudio, true);
  for (const q of ["Manicures", "Pedicures", "Brow Shaping"]) {
    const state = planQuestion(q, bride.state).state;
    assert.equal(visitLook(state, canvas), null);
    assert.equal(visitHandoff(state, undefined, canvas).useStudio, false);
  }
});
test("Hair appointment references use the chosen cut, color and model without borrowing the old photo", () => {
  const studio = {
    selection: {
      service: "Cuts & Styling",
      cut: 10,
      color: "Chocolate brunette",
    },
    style: { ...initial, model: 1 },
  };
  const bob = planQuestion("Copper French bob", studio.selection);
  const result = visitHandoff(
    bob.state,
    { time: "15:30", assignedArtist: "Hair stylist" },
    studio,
  );
  assert.equal(result.useStudio, false);
  assert.equal(result.draft.inspiration.style.model, 1);
  assert.equal(result.draft.inspiration.style.color, shades.Copper);
  assert.match(result.draft.inspiration.summary, /French bob · Copper/);
  assert.equal(result.draft.artist, "");
  assert.equal(studio.style.cut, 10);
});
test("A client can answer in ordinary language with a time or the position in the offered list", () => {
  for (const q of [
    "10:30",
    "10:30 AM",
    "the second one",
    "book 10:30 please",
    "segunda",
    "I’ll take the second one",
  ])
    assert.equal(selectedSlot(q, slots)?.time, "10:30", q);
  for (const q of [
    "book tomorrow at 10:30",
    "11:30",
    "10:30 pm",
    "I want a different artist",
    "yes",
  ])
    assert.equal(selectedSlot(q, slots), undefined);
});
test("Upgrades use real durations, are explicit and are never treated as additional appointments", () => {
  const manicure = planQuestion("Manicures", base).state;
  const offer = pairingFor(manicure);
  assert.equal(offer.extra, 30);
  assert.equal(offer.duration, 90);
  assert.equal(manicure.service, "Manicures");
  const original = visitHandoff(manicure, slots[0], canvas, offer.service);
  assert.equal(original.draft.service, "Manicures");
  assert.equal(original.draft.followUp, undefined);
  assert.equal(
    planQuestion(offer.switchTo, manicure).state.service,
    "Custom Nail Art",
  );
  assert.equal(pairingFor({ service: "Blowouts" }).extra, 15);
  for (const q of [
    "No thanks",
    "just a mani",
    "my budget is $50",
    "only a trim",
    "pas besoin",
    "não",
    "solo pedicura",
  ])
    assert.ok(declinesExtras(q));
});
test("Pairing a pedicure leaves the first appointment unchanged and links to a separate service with eligible staff only", () => {
  const pair = pairingFor(bride.state);
  assert.equal(pair.service, "Pedicures");
  assert.equal(pair.switchTo, undefined);
  const { draft } = visitHandoff(bride.state, slots[1], canvas, pair.service);
  assert.equal(draft.service, "Custom Nail Art");
  assert.equal(draft.followUp, "Pedicures");
  assert.equal(draft.notes, "Pink French");
  assert.equal(
    nextVisitHref(pair.service, "Jesse"),
    "/book/?service=nails&item=1&artist=jesse",
  );
  assert.equal(
    nextVisitHref(pair.service, "Sarah"),
    "/book/?service=nails&item=1",
  );
  assert.equal(
    visitHandoff(bride.state, slots[0], canvas, "Body Waxing").draft.followUp,
    undefined,
  );
  for (const lang of ["es", "fr", "pt"])
    assert.notEqual(label(pair.pitch, lang), pair.pitch);
});
test("Optional service quotes are read from published estimates and never fabricated", async () => {
  for (const estimate of [4900, 0, null, undefined]) {
    const result = await findOpenings(
      { service: "Pedicures" },
      {
        pricingOnly: true,
        read: async (d) => {
          assert.equal(d.action, "times");
          return { slots: [], estimate };
        },
      },
    );
    assert.equal(result.amount, estimate ?? null);
    assert.deepEqual(result.slots, []);
  }
});
test("Design help, greetings and reactions stay friendly while logistics and private replies stay plain", () => {
  assert.equal(zayaMood({ kind: "welcome" }), "💕");
  assert.equal(zayaMood(bride), "🎀");
  assert.equal(zayaMood(planQuestion("Cherry chrome", base)), "💅");
  const pick = planQuestion("Can you help me pick a design?", base, {
    typed: true,
    ai: true,
  });
  assert.equal(pick.kind, "looks");
  assert.ok(pick.options.includes("Copper French bob"));
  assert.equal(zayaMood(pick), "✨");
  for (const q of [
    "What time do you close?",
    "I have an allergy",
    "My phone is 2395550102",
    "book a pedicure",
    "how much is a blowout",
  ])
    assert.equal(zayaMood(planQuestion(q, base)), "");
});

test("Chat shows the whole day, rechecks another date in place, and allows later choices", async () => {
  const full = Array.from({ length: 18 }, (_, i) => ({
    assignedArtist: "Jesse",
    time: String(10 + Math.floor(i / 2)) + ":" + (i % 2 ? "30" : "00"),
  }));
  const calls = [];
  const read = async (query) => {
    calls.push(query);
    return { slots: full };
  };
  const artist = planQuestion("Jesse", bride.state);
  const first = await answerQuestion(
    "Find an opening",
    artist.state,
    {},
    null,
    read,
  );
  assert.equal(first.slots.length, 18);
  assert.equal(selectedSlot("the fifth one", first.slots).time, "12:00");
  assert.equal(selectedSlot("slot 12", first.slots).time, "15:30");
  assert.equal(selectedSlot("last", first.slots).time, "18:30");
  assert.equal(selectedSlot("book 2", first.slots).time, "14:00");
  const alt = await answerQuestion("Another day", first.state, {}, null, read);
  const day = alt.state.date;
  assert.notEqual(day, first.state.date);
  const switched = await answerQuestion(
    day + " any time",
    first.state,
    { day },
    null,
    read,
  );
  assert.equal(switched.state.date, day);
  assert.equal(switched.state.artist, "Jesse");
  assert.equal(switched.state.look, "blush");
  assert.equal(switched.slots.length, 18);
  assert.equal(
    visitHandoff(switched.state, switched.slots.at(-1), canvas).draft.time,
    "18:30",
  );
  assert.ok(calls.every((c) => c.action === "times"));
  let n = 0;
  const sold = await answerQuestion(
    day + " any time",
    first.state,
    { day },
    null,
    async (req) => {
      n++;
      assert.equal(req.date, day);
      return { slots: [] };
    },
  );
  assert.equal(n, 1);
  assert.equal(sold.calendar.date, day);
  assert.equal(sold.calendar.empty, true);
  assert.equal(sold.slots.length, 0);
});
