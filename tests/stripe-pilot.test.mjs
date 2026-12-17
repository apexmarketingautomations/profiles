import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import worker from "../worker/index.js";
import { fixture } from "./office-fixture.mjs";
import { tester, addDays, firstOpen } from "../src/salon/ledger.js";
import { floridaToday } from "../src/salon/schedule.js";

const host = "https://pilot.example";
const amount = 2500;
async function scenario(t) {
  const env = fixture();
  const outgoing = [];
  const send = (action) =>
    worker.fetch(
      new Request(host + "/api/pilot", {
        method: action ? "POST" : "GET",
        headers: {
          "oai-authenticated-user-id": "tester",
          "oai-authenticated-user-email": "staff@example.test",
          "content-type": "application/json",
          origin: host,
        },
        body: JSON.stringify(action),
      }),
      env,
    );
  const read = async () => (await send()).json();
  const visit = async () => (await read()).state.visits[0];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    outgoing.push({ url: String(url), body: new URLSearchParams(init.body) });
    return Response.json({
      id: "cs_test_mock",
      livemode: false,
      url: "https://checkout.stripe.com/c/pay/cs_test_mock",
    });
  });
  env.STRIPE_TEST_WEBHOOK_SECRET = crypto.randomUUID();
  env.STRIPE_TEST_KEY = ["rk", "test", crypto.randomUUID()].join("_");
  assert.equal(
    (
      await send({
        action: "book",
        client: tester.id,
        date: firstOpen(addDays(floridaToday(), 1)),
        start: 600,
        items: [{ service: "Pedicures", artist: "Jesse" }],
        version: 0,
        notes: "private client note",
      })
    ).status,
    200,
  );
  const { id } = await visit();
  const begin = async () =>
    send({ action: "stripe", id, amount, version: (await read()).version });
  const event = async (type, overrides = {}) => {
    const object = {
      id: "cs_test_mock",
      metadata: { purpose: "pilot", visit: id },
      currency: "usd",
      amount_total: amount,
      payment_status: "paid",
      payment_intent: "pi_test_mock",
      ...overrides,
    };
    const body = JSON.stringify({ type, livemode: false, data: { object } });
    const ts = Math.floor(Date.now() / 1000);
    const sig = createHmac("sha256", env.STRIPE_TEST_WEBHOOK_SECRET)
      .update(ts + "." + body)
      .digest("hex");
    return worker.fetch(
      new Request(host + "/api/pilot/stripe", {
        method: "POST",
        body,
        headers: { "stripe-signature": "t=" + ts + ",v1=" + sig },
      }),
      env,
    );
  };
  return { env, visit, read, begin, event, id, outgoing, send };
}
test("Pilot Checkout uses USD, no personal data, and only a matching paid event can record a deposit", async (t) => {
  const { visit, begin, event, id, outgoing, send, read } = await scenario(t);
  assert.equal((await begin()).status, 200);
  assert.equal((await begin()).status, 400);
  assert.equal(outgoing.length, 1);
  const [{ url, body }] = outgoing;
  assert.match(
    url,
    /^https:\/\/api\.stripe\.com(?::443)?\/v1\/checkout\/sessions$/,
  );
  assert.equal(body.get("mode"), "payment");
  assert.equal(
    body.get("line_items[0][price_data][unit_amount]"),
    String(amount),
  );
  assert.equal(body.get("line_items[0][price_data][currency]"), "usd");
  assert.equal(body.get("metadata[visit]"), id);
  assert.equal(
    body.get("success_url"),
    host + "/back-office/?studio=1&visit=" + id,
  );
  assert.doesNotMatch(
    body.toString(),
    /private|Jesse|pilot-guest|example\.test|payment_method_types/,
  );
  assert.equal((await visit()).deposit, 0);
  assert.equal((await send({ action: "cancel", id, version: 2 })).status, 400);
  for (const change of [
    { amount_total: amount - 1 },
    { currency: "eur" },
    { metadata: { purpose: "pilot", visit: "other" } },
  ]) {
    assert.equal(
      (await event("checkout.session.completed", change)).status,
      400,
    );
  }
  assert.equal(
    (await event("checkout.session.completed", { payment_status: "unpaid" }))
      .status,
    200,
  );
  assert.equal((await visit()).deposit, 0);
  assert.equal(
    (await event("checkout.session.async_payment_succeeded")).status,
    200,
  );
  assert.equal((await event("checkout.session.completed")).status, 200);
  assert.equal((await read()).version, 3);
  assert.equal((await visit()).deposit, amount);
  assert.equal((await send({ action: "cancel", id, version: 3 })).status, 400);
  await event("charge.refunded", { refunded: false, amount_refunded: 500 });
  assert.equal((await visit()).deposit, amount);
  for (let repeat = 0; repeat < 2; repeat++) {
    assert.equal(
      (
        await event("charge.refunded", {
          refunded: true,
          amount_refunded: amount,
        })
      ).status,
      200,
    );
  }
  assert.equal((await read()).version, 4);
  assert.equal((await visit()).deposit, 0);
  assert.equal((await send({ action: "cancel", id, version: 4 })).status, 200);
});
for (const type of [
  "checkout.session.async_payment_failed",
  "checkout.session.expired",
]) {
  test(type + " releases the hold without posting a deposit", async (t) => {
    const { begin, event, visit } = await scenario(t);
    assert.equal((await begin()).status, 200);
    assert.equal((await event(type, { payment_status: "unpaid" })).status, 200);
    assert.equal((await visit()).pending, undefined);
    assert.equal((await visit()).deposit, 0);
  });
}
test("Desk users, missing webhook secrets and live-mode keys cannot open pilot Checkout", async (t) => {
  const { env, begin, outgoing } = await scenario(t);
  env.SALON_DESK_EMAILS = "staff@example.test";
  assert.equal((await begin()).status, 400);
  delete env.SALON_DESK_EMAILS;
  const secret = env.STRIPE_TEST_WEBHOOK_SECRET;
  delete env.STRIPE_TEST_WEBHOOK_SECRET;
  assert.equal((await begin()).status, 400);
  env.STRIPE_TEST_WEBHOOK_SECRET = secret;
  env.STRIPE_TEST_KEY = ["sk", "live", "fixture"].join("_");
  assert.equal((await begin()).status, 400);
  assert.equal(outgoing.length, 0);
});
