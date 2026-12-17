import test from "node:test";
import assert from "node:assert/strict";
import {
  greeting,
  planQuestion,
  answerQuestion,
  bookingDraft,
} from "../src/salon/zaya.js";
import { whenRequested, findOpenings } from "../src/salon/zayaSchedule.js";
import { services, profiles } from "../src/salon/data.js";
import {
  label,
  localize,
  normalizeQuestion,
  detectLanguage,
} from "../src/salon/zayaLanguages.js";
import { canAskForAdvice } from "../src/salon/askProfiles.js";
const fixed = new Date("2026-03-06T03:59:00Z"); // Thursday evening in Florida.
const slots = ["10:00", "14:00", "16:30", "17:00", "17:30", "18:00"].map(
  (time) => ({ time, assignedArtist: "Jesse" }),
);
const read = async (data) => {
  assert.equal(data.action, "times");
  return { estimate: 4500, slots };
};
const speak = async (q, previous = {}, current = "en") => {
  const lang = detectLanguage(q, current);
  const result = await answerQuestion(
    normalizeQuestion(q, lang),
    previous,
    { typed: true, lang, original: q },
    undefined,
    read,
  );
  return { ...localize(result, lang), lang };
};

test("Zaya introduces herself and offers relevant actions on the page being viewed", () => {
  assert.match(greeting("/").text, /Zaya/);
  assert.match(planQuestion("who are you?").text, /AI beauty concierge/);
  assert.match(
    greeting("/nail-designer", { summary: "Short · Almond" }).text,
    /Almond/,
  );
  assert.equal(greeting("/team/jesse").state.artist, "Jesse");
  assert.equal(greeting("/team/randi-jo").state.artist, "Randi-Jo");
  assert.equal(greeting("/services/hair").options.length, 4);
  for (const p of profiles) {
    const step = planQuestion("Tell me about " + p.name);
    assert.ok(step.text.includes(p.bio));
    assert.equal(step.links[0][1], "/team/" + p.id + "/");
  }
});
test("Menu, details, artist matching and safe design choices use the actual salon catalog", () => {
  for (const g of services)
    for (const service of g.items) {
      const step = planQuestion("What is " + service.name + "?");
      assert.equal(step.state.service, service.name);
      assert.ok(step.text.includes(service.description), service.name);
      for (const lang of ["es", "pt", "fr"]) {
        assert.ok(label(service.name, lang));
        assert.doesNotMatch(localize(step, lang).text, /undefined/);
      }
    }
  assert.equal(planQuestion("Who does glitter nails?").state.artist, "Alisa");
  assert.equal(planQuestion("Who does a pedicure?").state.artist, "Jesse");
  assert.equal(planQuestion("Who does lashes?").state.artist, "Sarah");
  assert.match(planQuestion("Who does hair?").text, /shared|shares/);
  assert.equal(planQuestion("Book a manicure with Sarah").lookup, undefined);
  assert.equal(planQuestion("Book a manicure with Sarah").state.artist, "");
  assert.match(planQuestion("Soft bridal nails").design, /look=blush/);
  assert.match(planQuestion("Copper French bob").design, /cut=1&color=Copper/);
  assert.match(
    planQuestion(
      "What do you think?",
      {},
      { studio: { summary: "Copper bob", tip: "Try less gloss." } },
    ).text,
    /Copper bob/,
  );
});
test("Salon calendar is read-only and slot handoff preserves the preferred artist and finish", async () => {
  const first = await speak("Find an opening");
  const category = await speak("Nails + Pedicures", first.state);
  const pedi = await speak("Pedicures", category.state);
  assert.ok(pedi.slots.length);
  const who = await speak("Jesse", pedi.state);
  assert.equal(who.state.artist, "Jesse");
  const styled = await speak("Glossy red", who.state);
  const match = await speak("Friday after 4", styled.state);
  assert.deepEqual(
    match.slots.map((s) => s.time),
    ["16:30", "17:00", "17:30", "18:00"],
  );
  assert.match(match.text, /From \$45.00/);
  assert.deepEqual(bookingDraft(match.state, match.slots[0]), {
    service: "Pedicures",
    artist: "Jesse",
    date: match.state.date,
    time: "16:30",
    notes: "Glossy red",
    fromChat: true,
  });
  assert.equal(bookingDraft(match.state).fromChat, false);
});
test("Calendar uses Florida time and gives truthful alternatives, including closed dates", async () => {
  const fri = whenRequested("tomorrow after 4", {}, fixed);
  assert.equal(fri.date, "2026-03-06");
  assert.equal(fri.time, "16:00");
  const sunday = whenRequested("Sunday at 14:00", {}, fixed);
  const state = { ...sunday, service: "Pedicures", artist: "Jesse" };
  const next = await findOpenings(state, { read, now: fixed });
  assert.equal(next.date, "2026-03-10");
  assert.match(next.message, /closed.*alternative/);
  assert.equal(next.slots[0].time, "14:00");
  const alt = await findOpenings(
    { ...state, date: fri.date, time: "13:30" },
    { read, now: fixed },
  );
  assert.match(alt.message, /nearby/);
  assert.equal(alt.slots[0].time, "14:00");
  let reads = 0;
  const none = await findOpenings(
    { ...state, artist: "Alisa" },
    {
      read: async () => {
        reads++;
        return { slots, estimate: null };
      },
      now: fixed,
    },
  );
  assert.equal(reads, 5);
  assert.deepEqual(none.slots, []);
  assert.equal(none.date, "2026-03-10");
  assert.equal(none.empty, true);
  assert.match(none.price, /published price/);
  const invalid = await findOpenings(
    { ...state, date: "2026-02-30" },
    { read, now: fixed },
  );
  assert.equal(invalid.invalid, true);
});
test("Switching languages keeps the visit context and answers in the new language", async () => {
  const request = await speak(
    "Quiero una pedicura con Jesse el viernes después de las 4.",
  );
  assert.equal(request.lang, "es");
  assert.match(request.text, /Pedicura.*Jesse/);
  assert.equal(request.slots[0].time, "16:30");
  const fr = await speak("Et samedi à 14h ?", request.state, request.lang);
  assert.equal(fr.lang, "fr");
  assert.equal(fr.slots[0].time, "14:00");
  assert.match(fr.text, /Pédicure.*Jesse/);
  const pt = await speak("Quanto custa?", fr.state, fr.lang);
  assert.equal(pt.lang, "pt");
  assert.match(pt.text, /A partir de \$45.00/);
  assert.equal(pt.state.artist, "Jesse");
  assert.equal(pt.slots.length, 0);
  const en = await speak("Friday at noon", pt.state, pt.lang);
  assert.equal(en.lang, "en");
  assert.match(en.text, /Pedicures with Jesse/);
  assert.equal(detectLanguage("Jesse", "es"), "es");
});
test("Localized questions cover the staff, menu, directions and calendar", async () => {
  assert.match((await speak("Qui est Sarah ?")).text, /Cils/);
  assert.match((await speak("Fale sobre a Alisa")).text, /glitter/);
  assert.match((await speak("¿Qué incluye la pedicura?")).text, /esmalte/);
  assert.match((await speak("¿Qué servicios ofrecen?")).text, /categoría/);
  assert.match((await speak("¿Dónde están?")).text, /Fort Myers/);
  assert.match((await speak("Qual o horário de sexta?")).text, /sexta-feira/);
  assert.match((await speak("¿Abren el lunes?")).text, /Cerrado/);
  const pt = await speak(
    "Quero marcar uma pedicure com Jesse na sexta-feira às 14h",
  );
  assert.match(pt.text, /Horários livres/);
  assert.equal(pt.slots[0].time, "14:00");
});
test("Personal data, cancellations, payments and health questions never trigger the model or a calendar write", async (t) => {
  let calls = 0;
  const denied = () => {
    calls++;
    throw Error("Unexpected request");
  };
  t.mock.method(globalThis, "fetch", denied);
  for (const q of [
    "Me llamo Maria",
    "my phone is 555-555-0199",
    "Je m’appelle Marie",
    "Meu nome é Ana",
    "https://example.test/#visit=abc",
  ]) {
    assert.equal(canAskForAdvice(q), false);
    assert.equal(planQuestion(q).kind, "private");
  }
  for (const q of [
    "Cancel my appointment",
    "How do I reschedule?",
    "Can I pay online?",
    "Is this safe with an allergy?",
    "Me llamo Maria",
    "¿Cómo cancelo mi cita?",
    "Je veux annuler mon rendez-vous",
  ]) {
    const lang = detectLanguage(q);
    const step = await answerQuestion(
      normalizeQuestion(q, lang),
      { service: "Manicures" },
      { original: q, typed: true, ai: true, lang },
      null,
      denied,
    );
    assert.ok(
      ["private", "visit", "move", "payment", "health"].includes(step.kind),
      q,
    );
    assert.ok(!step.book);
  }
  assert.equal(calls, 0);
});
test("No claimed slots when the salon is offline, local suggestions still work", async (t) => {
  const fail = () => {
    throw Error("unavailable");
  };
  t.mock.method(globalThis, "fetch", fail);
  const offline = await answerQuestion("Book a manicure", {}, {}, null, fail);
  assert.equal(offline.kind, "offline");
  assert.equal(offline.slots, undefined);
  const tip = await answerQuestion(
    "Which hair color would go with a navy dress?",
    {},
    { typed: true, ai: true },
  );
  assert.ok(tip.fallback);
  assert.equal(tip.state.service, "Color & Highlights");
});

test("Repeating the guest's exact closing question gives today's time without an AI or appointment lookup", async (t) => {
  const denied = () => assert.fail("Hours must come from the salon schedule");
  t.mock.method(globalThis, "fetch", denied);
  const ctx = {
    typed: true,
    ai: true,
    path: "/nail-designer",
    now: new Date("2026-03-06T01:00:00Z"),
  }; // Thursday 8 PM ET
  const q = "what time do you close";
  const first = await answerQuestion(
    q,
    { service: "Manicures", artist: "Jesse" },
    ctx,
    null,
    denied,
  );
  const second = await answerQuestion(q, first.state, ctx, null, denied);
  for (const a of [first, second]) {
    assert.equal(a.kind, "hours");
    assert.match(a.text, /Today \(Thursday\).*close at 6 PM/);
    assert.match(a.text, /Fort Myers/);
    assert.equal(a.lookup, undefined);
    assert.equal(a.state.artist, "Jesse");
  }
  const follow = await answerQuestion(
    "what about Friday?",
    second.state,
    ctx,
    null,
    denied,
  );
  assert.match(follow.text, /Friday.*close at 8 PM/);
  assert.match(
    planQuestion("and Sunday?", follow.state, ctx).text,
    /Sunday.*Closed/,
  );
  assert.equal(planQuestion("Find an opening", second.state, ctx).lookup, true);
  assert.equal(
    planQuestion("Open slots for a pedicure?", second.state, ctx).lookup,
    true,
  );
  assert.equal(
    planQuestion("Weekly hours", second.state, ctx).hours.days.length,
    0,
  );
});
test("Open now, closed days and opening hours use the Fort Myers clock even across DST", () => {
  const reply = (q, iso) => planQuestion(q, {}, { now: new Date(iso) }).text;
  assert.match(
    reply("when do you open?", "2026-03-06T15:00Z"),
    /open at 10 AM/,
  );
  assert.match(reply("are you open now?", "2026-03-06T15:00Z"), /open now/);
  assert.match(
    reply("are you open now?", "2026-03-07T01:00Z"),
    /closed right now.*\n.*\nNext opening · Saturday 10 AM/,
  );
  assert.match(
    reply("what time do you close", "2026-03-08T15:00Z"),
    /Sunday.*Closed.*\nNext opening · Tuesday 10 AM/,
  );
  assert.match(reply("are you open now?", "2026-03-10T14:00Z"), /open now/);
  assert.match(
    reply("how late are you open on Wednesday?", "2026-03-08T15:00Z"),
    /Wednesday.*8 PM/,
  );
});
test("Closing time and the multilingual caption are translated in all four languages", () => {
  for (const [q, lang, phrase, caption] of [
    ["what time do you close", "en", /close at 6 PM/, "Multilingual"],
    ["¿A qué hora cierran?", "es", /Cerramos a las 6 PM/, "Multilingüe"],
    ["Que horas vocês fecham?", "pt", /Fechamos às 6 PM/, "Multilíngue"],
    ["À quelle heure fermez-vous ?", "fr", /Fermeture à 6 PM/, "Multilingue"],
  ]) {
    assert.equal(detectLanguage(q), lang);
    const answer = planQuestion(normalizeQuestion(q, lang), {}, { now: fixed });
    assert.match(localize(answer, lang).text, phrase);
    assert.equal(label("Multilingual", lang), caption);
  }
});

test("Randi-Jo can be requested for the entire menu without assuming a service or shift", () => {
  const pick = planQuestion("book with Randi");
  assert.equal(pick.state.service, "");
  assert.deepEqual(
    pick.options,
    services.map((g) => g.name),
  );
  for (const group of services) {
    const category = planQuestion(group.name, pick.state);
    assert.deepEqual(
      category.options,
      group.items.map((item) => item.name),
    );
    for (const item of group.items) {
      const request = planQuestion(item.name, category.state);
      assert.equal(request.state.artist, "Randi-Jo", item.name);
      assert.equal(request.state.service, item.name);
      assert.equal(request.lookup, true);
      assert.equal(
        request.options.filter((name) => name === "Randi-Jo").length,
        1,
      );
    }
  }
  assert.match(planQuestion("Who does hair?").text, /Randi-Jo/);
  assert.match(planQuestion("Who does lashes?").text, /Sarah.*Randi-Jo/);
  assert.match(planQuestion("Does Randi do hair?").text, /every service/);
  assert.match(
    planQuestion("What hours does Randi work?").text,
    /personal hours/,
  );
  assert.match(
    planQuestion("What are her hours?", pick.state).text,
    /personal hours/,
  );
  for (const [lang, q, phrase] of [
    ["es", "¿Qué servicios ofrece Randi-Jo?", /todos los servicios/],
    ["fr", "Quelles prestations propose Randi-Jo ?", /toutes les prestations/],
    ["pt", "Quais serviços Randi-Jo oferece?", /todos os serviços/],
  ]) {
    const answer = planQuestion(normalizeQuestion(q, lang));
    assert.match(localize(answer, lang).text, phrase);
    assert.equal(answer.state.artist, "Randi-Jo");
  }
});

test("Zaya respects named owner requests, design context and explicit changes of artist", async () => {
  const owner = "Randi-Jo";
  const read = async ({ artist }) => ({
    slots: [{ assignedArtist: artist || "Lily", time: "10:30" }],
  });
  for (const name of ["Randi Jo", "Randi-Jo", "randijo", "the owner"]) {
    const request = planQuestion("book with " + name);
    assert.equal(request.state.artist, owner);
    assert.ok(request.links.some(([, url]) => url.includes("artist=randi-jo")));
    const category = planQuestion("Nails + Pedicures", request.state);
    const result = await answerQuestion(
      "Manicures",
      category.state,
      {},
      null,
      read,
    );
    assert.equal(result.state.artist, owner);
    assert.match(result.text, /salon will confirm/);
    assert.doesNotMatch(result.text, /what’s open/);
    assert.equal(bookingDraft(result.state, result.slots[0]).artist, owner);
    assert.equal(
      planQuestion("First available", result.state).state.artist,
      "",
    );
  }
  const look = planQuestion("Pink French");
  const selected = planQuestion("Randi Jo", look.state);
  assert.equal(selected.state.look, "blush");
  assert.equal(selected.state.artist, owner);
  assert.match(selected.design, /artist=randi-jo/);
  assert.equal(planQuestion("Taylor", selected.state).state.artist, "Taylor");
  const hair = await answerQuestion(
    "request a haircut with Randi Jo tomorrow",
    {},
    {},
    null,
    read,
  );
  assert.equal(bookingDraft(hair.state, hair.slots[0]).artist, owner);
  assert.match(hair.design, /artist=randi-jo/);
  const who = planQuestion("who owns the salon?");
  assert.match(who.text, /Randi-Jo/);
  assert.equal(who.state.artist, undefined);
  assert.match(planQuestion("What facials do you have?").text, /Luxe Lift/);
});
