import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import worker from "../worker/index.js";
import { fixture } from "./office-fixture.mjs";
import {
  initial,
  slots,
  regular,
  transition,
  fee,
  quote,
  report,
  firstOpen,
  addDays,
  suggestedDate,
  tester,
  menu,
} from "../src/salon/ledger.js";
import {
  artistsFor,
  durationFor,
  floridaToday,
} from "../src/salon/schedule.js";

const now = new Date("2026-06-02T23:00Z"),
  date = "2026-06-03";
const ctx = { now, clients: [tester] };
const first = { service: "Manicures", artist: "Lily" };
const second = { service: "Color & Highlights", artist: "Hair stylist" };
const booking = {
  action: "book",
  client: tester.id,
  date,
  items: [first, second],
  start: 600,
};
const origin = "https://pilot.test";
const staff = {
  "oai-authenticated-user-id": "pilot-test",
  "oai-authenticated-user-email": "staff@example.test",
  origin,
  "content-type": "application/json",
};
function request(env, data, path = "", headers = staff) {
  return worker.fetch(
    new Request(origin + "/api/pilot" + path, {
      method: data ? "POST" : "GET",
      headers,
      body: JSON.stringify(data),
    }),
    env,
  );
}
const guest = (env, data) =>
  request(env, data, "/guest", { origin, "content-type": "application/json" });
const state = async (env) => (await request(env)).json();
test("Every service has a price, duration and qualified calendar", () => {
  const db = initial();
  for (const service of menu) {
    const artist = artistsFor(service)[0].name;
    assert.ok(durationFor(service) && db.prices[service] > 0);
    assert.ok(slots(db, date, [{ artist, service }], "", now).length);
  }
  assert.equal(suggestedDate(db, "2026-06-02", [first], "", now), date);
  assert.equal(slots(db, "2026-06-07", [first], "", now).length, 0);
});
test("Consecutive bookings reserve exactly their own artist and duration, blocks and rescheduling use the same rules", () => {
  const db = initial();
  const act = (a) => transition(db, a, ctx);
  const id = act(booking);
  assert.throws(
    () => act({ ...booking, items: [{ ...second, artist: "Lily" }] }),
    /qualified/,
  );
  assert.throws(() => act({ ...booking, start: 615 }), /unavailable/);
  assert.ok(slots(db, date, [first], "", now).includes(660));
  assert.ok(!slots(db, date, [second], "", now).includes(660));
  assert.ok(slots(db, date, [second], "", now).includes(780));
  assert.throws(
    () => act({ action: "block", date, artist: "Lily", begin: 630, end: 675 }),
    /conflicting/,
  );
  act({ action: "block", date, artist: "Taylor", begin: 630, end: 675 });
  assert.throws(
    () => act({ ...booking, items: [{ ...first, artist: "Taylor" }] }),
    /unavailable/,
  );
  const waiting = act({ ...booking, action: "wait" });
  assert.throws(
    () => act({ action: "move", id: waiting, date, start: 600 }),
    /unavailable/,
  );
  act({ action: "move", id, date, start: 840 });
  act({ action: "move", id: waiting, date, start: 600 });
  assert.throws(() => act({ action: "noShow", id }), /not started/);
  act({ action: "cancel", id: waiting });
  assert.ok(slots(db, date, [first], "", now).includes(600));
});
test("Posted price covers a single estimated charge, cash, gift credit, coupons and split tips reconcile", () => {
  const db = initial();
  assert.equal(regular(db.rates, 10000), 10330);
  for (const n of [100, 3200, 6000, 10000, 15001, 99997])
    for (const method of ["online", "card"]) {
      const g = regular(db.rates, n);
      assert.ok(g - fee(db.rates, method, g) >= n);
    }
  const act = (a) => transition(db, a, ctx);
  const id = act(booking),
    v = db.visits[0];
  const r = quote(db, v, { method: "cash" });
  assert.equal(r.due, 19000);
  assert.equal(r.processing, 0);
  act({ action: "credit", amount: 2500 });
  const pass = {
    code: "PILOT",
    kind: "percent",
    amount: 20,
    client: tester.id,
    service: "Manicures",
    state: "active",
    expires: "2026-06-02",
  };
  const input = { method: "cash", credit: db.credits[0].code, tip: 971, pass };
  const bill = quote(db, v, input);
  assert.equal(bill.discount, 0);
  assert.equal(bill.promo, Math.round(v.items[0].price * 0.2));
  assert.equal(bill.splits[1].amount, v.items[1].price);
  assert.equal(
    bill.splits.reduce((s, x) => s + x.tip, 0),
    971,
  );
  transition(
    db,
    { action: "checkout", id, code: "PILOT", ...input },
    { ...ctx, passes: [pass] },
  );
  assert.equal(db.credits[0].balance, 0);
  assert.equal(pass.state, "active");
  assert.throws(() => act({ action: "checkout", id, method: "cash" }));
  assert.equal(report(db, "2026-06-02", date).totals.received, bill.due);
  act({ action: "refund", id });
  assert.equal(db.credits[0].balance, 2500);
  assert.equal(report(db, "2026-06-02", date).totals.net, 0);
});
test("Deposits, completions and refunds have separate dates and original fees stay in costs", () => {
  const db = initial(),
    id = transition(db, booking, ctx);
  transition(db, { action: "deposit", id, amount: 2000 }, ctx);
  const v = db.visits[0];
  assert.equal(v.depositFee, 88);
  assert.throws(() =>
    transition(db, { action: "deposit", id, amount: 2000 }, ctx),
  );
  assert.equal(quote(db, v, { method: "cash" }).discount, 0);
  transition(
    db,
    { action: "checkout", method: "card", tip: 1200, id },
    { now: new Date("2026-06-03T14:00Z") },
  );
  const t = report(db, "2026-06-02", date).totals;
  assert.equal(t.received, v.receipt.sales + 1200);
  assert.equal(t.fees, v.receipt.processing);
  transition(
    db,
    { action: "refund", id },
    { now: new Date("2026-06-04T15:00Z") },
  );
  const total = report(db, "2026-06-02", "2026-06-04").totals;
  assert.equal(total.net, -t.fees);
  assert.equal(total.received, 0);
  assert.equal(total.tips, 0);
  assert.equal(
    report(db, "2026-06-04", "2026-06-04").totals.refunds,
    t.received,
  );
});
test("Staff-only calendar uses optimistic concurrency. Guests get one booking and no private CRM fields", async () => {
  const env = fixture();
  assert.equal((await request(env, undefined, "", {})).status, 401);
  assert.equal(
    (
      await request(
        env,
        { version: 0, action: "invite", client: tester.id },
        "",
        { ...staff, origin: "https://other.test" },
      )
    ).status,
    403,
  );
  const date = firstOpen(addDays(floridaToday(), 1));
  const contenders = await Promise.all(
    [1, 2].map(() =>
      request(env, { ...booking, notes: "private", date, version: 0 }),
    ),
  );
  assert.deepEqual(contenders.map((r) => r.status).sort(), [200, 409]);
  assert.equal(
    (await request(env, { action: "invite", client: tester.id, version: 1 }))
      .status,
    200,
  );
  const { token } = (await state(env)).state.links[0];
  const view = await (await guest(env, { action: "open", token })).json();
  assert.equal(view.state.blocks.length, 2);
  assert.doesNotMatch(
    JSON.stringify(view),
    /private|pilot-guest|token|shifts|commission/,
  );
  assert.equal(
    (await guest(env, { action: "price", token, version: 2 })).status,
    400,
  );
  const payload = {
    ...booking,
    token,
    version: 2,
    date,
    start: 810,
    client: "untrusted",
  };
  assert.equal((await guest(env, payload)).status, 200);
  assert.equal((await guest(env, { ...payload, version: 3 })).status, 400);
  const record = await state(env);
  assert.equal(record.state.visits[0].client, tester.id);
  assert.equal(record.stripe, false);
  assert.equal(record.ai, false);
  env.SALON_DESK_EMAILS = staff["oai-authenticated-user-email"];
  assert.equal((await state(env)).manager, false);
  assert.equal(
    (
      await request(env, {
        action: "commission",
        artist: "Lily",
        percent: 80,
        version: 3,
      })
    ).status,
    400,
  );
});
test("Sandbox webhooks require a verified signature and paid session, reject live and handle retries", async () => {
  const env = fixture(),
    date = firstOpen(addDays(floridaToday(), 1));
  await request(env, { ...booking, version: 0, date });
  const snapshot = (await state(env)).state,
    v = snapshot.visits[0];
  v.pending = { id: "cs_test", amount: 2000 };
  env.sql
    .prepare("UPDATE pilot_ledger SET snapshot=?")
    .run(JSON.stringify(snapshot));
  env.STRIPE_TEST_KEY = ["rk", "test", crypto.randomUUID()].join("_");
  env.STRIPE_TEST_WEBHOOK_SECRET = crypto.randomUUID();
  const simulate = (paid, live = false, wrong = false) => {
    const body = JSON.stringify({
      livemode: live,
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_test",
          metadata: { visit: v.id, purpose: "pilot" },
          currency: "usd",
          payment_intent: "pi_example",
          amount_total: 2000,
          payment_status: paid ? "paid" : "unpaid",
        },
      },
    });
    const stamp = Math.floor(Date.now() / 1000);
    const signature = createHmac(
      "sha256",
      wrong ? "bad" : env.STRIPE_TEST_WEBHOOK_SECRET,
    )
      .update(stamp + "." + body)
      .digest("hex");
    return worker.fetch(
      new Request(origin + "/api/pilot/stripe", {
        method: "POST",
        headers: { "stripe-signature": "t=" + stamp + ",v1=" + signature },
        body,
      }),
      env,
    );
  };
  assert.equal((await simulate(true, false, true)).status, 400);
  assert.equal((await simulate(true, true)).status, 400);
  assert.equal((await simulate(false)).status, 200);
  assert.equal((await state(env)).state.visits[0].deposit, 0);
  assert.equal((await simulate(true)).status, 200);
  assert.equal((await simulate(true)).status, 200);
  const data = await state(env);
  assert.equal(data.version, 2);
  assert.equal(data.state.visits[0].deposit, 2000);
});

test("Deposit plus balance pricing recovers estimated costs for multiple splits and respects locked prices", () => {
  const db = initial(),
    rates = db.rates;
  const a = { action: "price", service: "Manicures", cash: 10000, split: true };
  transition(db, a, ctx);
  transition(db, booking, ctx);
  const amount = db.visits[0].items[0].price;
  assert.equal(amount, regular(rates, 10000, true));
  for (const method of ["card", "online"])
    for (let d = 50; d < amount - 50; d += 7) {
      assert.ok(
        amount - fee(rates, "online", d) - fee(rates, method, amount - d) >=
          10000,
      );
    }
  transition(db, { ...a, posted: 11000 }, ctx);
  assert.equal(db.visits[0].items[0].price, amount);
  assert.throws(() => transition(db, { ...a, posted: 9999 }, ctx));
});
