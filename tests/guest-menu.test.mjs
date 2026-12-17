import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fixture } from "./office-fixture.mjs";
import worker from "../worker/index.js";
import {
  daysFor,
  durationFor,
  artistsFor,
  asMinutes,
} from "../src/salon/schedule.js";
import {
  treatments,
  treatmentLink,
  optionFor,
} from "../src/salon/treatments.js";
import { planQuestion, answerQuestion } from "../src/salon/zaya.js";
import { railwayOrigin, sitesOrigin } from "../src/salon/host.js";

const seed = readFileSync(
  new URL("../drizzle/0008_guest_menu.sql", import.meta.url),
  "utf8",
);
const date = daysFor()[0].id;
function salon() {
  const env = fixture();
  env.sql.exec(seed);
  const send = (body, origin = railwayOrigin) =>
    worker.fetch(
      new Request(sitesOrigin + "/api/appointments", {
        method: "POST",
        headers: { origin, "content-type": "application/json" },
        body: JSON.stringify(body),
      }),
      env,
    );
  const read = async (body) => (await send(body)).json();
  return { env, send, read };
}
test("One-time guest price import preserves overrides and excludes disputed and unpriced items", async () => {
  const { env, read } = salon();
  const { prices } = await read({ action: "prices" });
  assert.equal(Object.keys(prices).length, 65);
  assert.equal(prices["Classic Mani"], 3424);
  assert.equal(prices["Full Set Gel X"], 7263);
  assert.equal(prices["Classic Pedicure"], 5084);
  for (const item of [
    "Couture Nails",
    "Design Change or Colored Acrylic",
    "Let’s Talk Hair",
    "Nail Rescue",
    "No Show",
  ])
    assert.equal(prices[item], undefined);
  assert.equal(treatments.filter((t) => !t.call && prices[t.name]).length, 57);
  env.sql.exec(
    "UPDATE salon_prices SET published=0,cents=4550 WHERE service='Classic Mani'",
  );
  env.sql.exec(seed);
  assert.equal(
    (await read({ action: "prices" })).prices["Classic Mani"],
    undefined,
  );
  assert.equal(
    env.sql
      .prepare("SELECT cents FROM salon_prices WHERE service='Classic Mani'")
      .get().cents,
    4550,
  );
});

test("Every named treatment uses its own link, duration, price and Zaya selection, or a phone referral", async () => {
  const { send, read } = salon();
  const { prices } = await read({ action: "prices" });
  assert.equal(treatments.length, 69);
  assert.equal(new Set(treatments.map((t) => t.id)).size, 69);
  assert.equal(new Set(treatments.map((t) => t.name)).size, 69);
  assert.equal(treatments.filter((t) => t.call).length, 10);
  for (const t of treatments) {
    const price = planQuestion("How much is " + t.name + "?");
    const book = planQuestion("book " + t.name + " with Randi-Jo");
    const result = await send({
      action: "times",
      service: t.name,
      date,
      artist: "Randi-Jo",
    });
    if (t.call) {
      assert.equal(result.status, 400, t.name);
      assert.equal(durationFor(t.name), undefined);
      assert.equal(optionFor(t.id, t.group), undefined);
      for (const step of [price, book]) {
        assert.equal(step.phoneItem, t.name);
        assert.ok(!step.book && !step.lookup);
      }
      continue;
    }
    const link = new URL(treatmentLink(t, "randi-jo"), railwayOrigin);
    assert.equal(link.origin, railwayOrigin);
    assert.equal(link.pathname, "/book/");
    assert.equal(link.searchParams.get("artist"), "randi-jo");
    assert.equal(
      optionFor(
        link.searchParams.get("option"),
        link.searchParams.get("service"),
      ),
      t,
    );
    assert.equal(durationFor(t.name), t.minutes);
    assert.ok(artistsFor(t.name).find((p) => p.name === "Randi-Jo"));
    assert.ok(price.pricingOnly && price.lookup, t.name);
    assert.equal(price.state.service, t.name);
    assert.equal(book.state.service, t.name);
    assert.equal(book.state.artist, "Randi-Jo");
    assert.ok(book.lookup, t.name);
    assert.equal(result.status, 200, t.name);
    const { slots, estimate } = await result.json();
    assert.equal(estimate, prices[t.name] ?? null, t.name);
    assert.ok(slots.length, t.name);
    assert.equal(slots[0].assignedArtist, "Randi-Jo");
    assert.equal(
      asMinutes(slots[0].endTime) - asMinutes(slots[0].time),
      t.minutes,
    );
  }
  const family = await answerQuestion(
    "manicure prices",
    {},
    {},
    undefined,
    read,
  );
  assert.match(family.text, /Classic Mani · \$34\.24/);
  const call = await answerQuestion("Men’s cut price", {}, {}, undefined, read);
  assert.match(call.text, /\$36\.31/);
  assert.equal(call.links[0][1].slice(0, 4), "tel:");
});

test("Server rechecks estimates and saves an exact service and artist on request", async () => {
  const { send, read } = salon();
  const request = {
    action: "request",
    service: "Classic Mani",
    date,
    artist: "Randi-Jo",
    time: "10:00",
    name: "Sample",
    phone: "2395550135",
    notes: "",
    design: "",
    consent: true,
    token: crypto.randomUUID(),
  };
  assert.equal((await send({ ...request, estimate: 1 })).status, 409);
  const visit = await read({ ...request, estimate: 3424 });
  assert.equal(visit.service, request.service);
  assert.equal(visit.assignedArtist, request.artist);
  assert.equal(visit.estimate, 3424);
  assert.equal(visit.endTime, "10:30");
  assert.equal(visit.status, "Pending");
});

test("Railway feedback has a restricted public origin and cannot carry staff credentials", async () => {
  const { env } = salon();
  const feedback = (origin, method) =>
    worker.fetch(
      new Request(sitesOrigin + "/api/feedback", {
        method,
        headers: { origin },
      }),
      env,
    );
  for (const method of ["OPTIONS", "GET"]) {
    const r = await feedback(railwayOrigin, method);
    assert.ok(r.ok);
    assert.equal(r.headers.get("Access-Control-Allow-Origin"), railwayOrigin);
    assert.equal(r.headers.get("Access-Control-Allow-Credentials"), null);
  }
  assert.equal((await feedback("https://invalid.example", "POST")).status, 403);
});

test("Test checkout quotes a published service from the DB, verifies the Stripe return and never books", async (t) => {
  const { env, send, read } = salon();
  const body = {
    action: "testCheckout",
    attempt: crypto.randomUUID(),
    id: "classic-mani",
    estimate: 3424,
  };
  assert.equal((await send(body)).status, 503);
  env.STRIPE_TEST_KEY = ["rk", "live", "invalid"].join("_");
  env.STRIPE_TEST_WEBHOOK_SECRET = crypto.randomUUID();
  assert.equal((await send(body)).status, 503);
  env.STRIPE_TEST_KEY = ["rk", "test", crypto.randomUUID()].join("_");
  const session = {
    id: "cs_test_mock",
    livemode: false,
    mode: "payment",
    status: "complete",
    payment_status: "paid",
    currency: "usd",
    amount_total: 3424,
    metadata: {
      service: "classic-mani",
      purpose: "profiles_menu_test",
      cents: "3424",
    },
    url: "https://checkout.stripe.com/c/pay/cs_test_mock",
  };
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    calls.push({
      url: String(url),
      body: new URLSearchParams(init.body),
      headers: new Headers(init.headers),
    });
    return Response.json(session);
  });
  assert.equal((await read({ action: "prices" })).sandbox, true);
  assert.equal((await send({ ...body, id: "mens-cut" })).status, 400);
  assert.equal((await send({ ...body, estimate: 1 })).status, 409);
  assert.equal((await send(body, "https://invalid.example")).status, 403);
  assert.equal((await send({ ...body, attempt: "" })).status, 400);
  assert.equal(calls.length, 0);
  assert.deepEqual(await read(body), { url: session.url });
  assert.deepEqual(await read(body), { url: session.url });
  const outgoing = calls[0];
  assert.equal(
    outgoing.body.get("line_items[0][price_data][unit_amount]"),
    "3424",
  );
  assert.equal(outgoing.body.get("line_items[0][price_data][currency]"), "usd");
  assert.equal(
    outgoing.body.get("success_url"),
    railwayOrigin +
      "/checkout/?service=classic-mani#session={CHECKOUT_SESSION_ID}",
  );
  assert.equal(
    outgoing.body.get("cancel_url"),
    railwayOrigin + "/checkout/?service=classic-mani&cancelled=1",
  );
  assert.match(
    outgoing.body.get("integration_identifier"),
    /^profiles_menu_[a-z]{8}$/,
  );
  assert.ok(outgoing.headers.get("idempotency-key"));
  assert.equal(
    outgoing.headers.get("idempotency-key"),
    calls[1].headers.get("idempotency-key"),
  );
  const check = { action: "testReceipt", id: body.id, session: session.id };
  assert.equal((await send({ ...check, session: "cs_live_x" })).status, 400);
  assert.equal(calls.length, 2);
  assert.deepEqual(await read(check), { paid: true, cents: 3424 });
  assert.ok(calls[2].url.endsWith("/checkout/sessions/cs_test_mock"));
  session.payment_status = "unpaid";
  assert.deepEqual(await read(check), { paid: false, cents: 3424 });
  assert.equal((await send({ ...check, id: "classic-pedicure" })).status, 400);
  session.livemode = true;
  assert.equal((await send(check)).status, 400);
  assert.equal((await send(body)).status, 502);
  env.sql.exec("UPDATE salon_prices SET published=0");
  assert.equal((await send(body)).status, 409);
  assert.equal(
    env.sql.prepare("SELECT count(*) AS n FROM salon_appointments").get().n,
    0,
  );
});
