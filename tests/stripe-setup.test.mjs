import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { randomBytes, createHmac } from "node:crypto";
import { fixture } from "./office-fixture.mjs";
import worker from "../worker/index.js";
import { sitesOrigin, railwayOrigin } from "../src/salon/host.js";
import { sandboxEnv } from "../worker/stripeSandbox.js";

function setup(t) {
  const env = fixture();
  env.sql.exec(
    readFileSync(
      new URL("../drizzle/0009_stripe_sandbox.sql", import.meta.url),
      "utf8",
    ),
  );
  env.SALON_STRIPE_VAULT_KEY = randomBytes(32).toString("base64");
  const staff = {
    "oai-authenticated-user-id": "primary",
    "oai-authenticated-user-email": env.SALON_STAFF_EMAILS,
  };
  const account = "acct_" + randomBytes(9).toString("hex");
  const key = "rk_test_" + randomBytes(24).toString("hex");
  const secret = "whsec_" + randomBytes(32).toString("hex");
  const request = { action: "connect", key, account, revision: 0 };
  const call = (value, headers = staff, origin = sitesOrigin) =>
    worker.fetch(
      new Request(sitesOrigin + "/api/office/stripe", {
        method: value ? "POST" : "GET",
        headers: { origin, "content-type": "application/json", ...headers },
        body: value ? JSON.stringify(value) : undefined,
      }),
      env,
    );
  const prices = async () =>
    (
      await worker.fetch(
        new Request(sitesOrigin + "/api/appointments", {
          method: "POST",
          headers: {
            origin: railwayOrigin,
            "content-type": "application/json",
          },
          body: JSON.stringify({ action: "prices" }),
        }),
        env,
      )
    ).json();
  const record = () =>
    env.sql.prepare("SELECT * FROM salon_stripe_sandbox").get();
  const calls = [];
  let session;
  t.mock.method(globalThis, "fetch", async (url, init) => {
    const path = new URL(url).pathname;
    calls.push({ path, params: new URLSearchParams(init.body) });
    if (path === "/v1/account") return Response.json({ id: account });
    if (path === "/v1/checkout/sessions") {
      session = {
        id: "cs_test_" + crypto.randomUUID().replaceAll("-", ""),
        amount_total: 100,
        currency: "usd",
        metadata: { purpose: "profiles_setup" },
        livemode: false,
        status: "open",
        payment_status: "unpaid",
      };
      return Response.json(session);
    }
    if (path === "/v1/checkout/sessions/" + session.id)
      return Response.json(session);
    if (path === "/v1/webhook_endpoints")
      return Response.json({
        secret,
        status: "enabled",
        livemode: false,
        url: sitesOrigin + "/api/pilot/stripe",
      });
    if (path === "/v1/checkout/sessions/" + session.id + "/expire") {
      session.status = "expired";
      return Response.json(session);
    }
    throw Error("Unexpected API");
  });
  const deliver = async (overrides = {}, signing = secret, live = false) => {
    const body = JSON.stringify({
      type: "checkout.session.expired",
      livemode: live,
      data: { object: { ...session, ...overrides } },
    });
    const time = Math.floor(Date.now() / 1000);
    const sig = createHmac("sha256", signing)
      .update(time + "." + body)
      .digest("hex");
    return worker.fetch(
      new Request(sitesOrigin + "/api/pilot/stripe", {
        method: "POST",
        headers: { "stripe-signature": "t=" + time + ",v1=" + sig },
        body,
      }),
      env,
    );
  };
  return {
    env,
    call,
    request,
    record,
    calls,
    key,
    secret,
    staff,
    deliver,
    prices,
  };
}
test("Only signed-in managers on Sites can register the expected restricted Stripe test account", async (t) => {
  const { call, request, record, calls, env, staff } = setup(t);
  assert.equal((await call(null, {})).status, 401);
  assert.equal((await call(request, staff, railwayOrigin)).status, 403);
  env.SALON_DESK_EMAILS = env.SALON_STAFF_EMAILS;
  assert.equal((await call(request)).status, 403);
  assert.equal((await call()).status, 403);
  delete env.SALON_DESK_EMAILS;
  for (const prefix of ["rk_live", "sk_live", "sk_test", "pk_test"]) {
    assert.equal(
      (
        await call({
          ...request,
          key: prefix + "_" + randomBytes(19).toString("hex"),
        })
      ).status,
      400,
    );
  }
  assert.equal(calls.length, 0);
  assert.equal(
    (await call({ ...request, account: "acct_other12345" })).status,
    400,
  );
  assert.deepEqual(
    calls.map((c) => c.path),
    ["/v1/account"],
  );
  assert.equal(record(), undefined);
});
test("Encrypted manager setup stays off until a signed expiration for its own sandbox check", async (t) => {
  const { call, request, record, calls, key, secret, env, deliver, prices } =
    setup(t);
  assert.equal((await (await call()).json()).state, "empty");
  const r = await call(request);
  const status = await r.json();
  assert.equal(status.state, "verifying", JSON.stringify(status));
  assert.equal(status.accountSuffix, request.account.slice(-5));
  assert.equal(record().revision, 1);
  for (const value of [key, secret, request.account]) {
    assert.ok(!JSON.stringify(record()).includes(value));
    assert.ok(!JSON.stringify(status).includes(value));
  }
  assert.equal(calls.length, 5);
  assert.equal(
    calls[1].params.get("line_items[0][price_data][unit_amount]"),
    "100",
  );
  assert.equal(calls[3].params.get("url"), sitesOrigin + "/api/pilot/stripe");
  assert.match(calls[4].path, /\/expire$/);
  assert.equal((await call(request)).status, 409);
  assert.equal((await prices()).sandbox, undefined);
  assert.equal((await deliver({}, "bad")).status, 400);
  assert.equal((await deliver({}, secret, true)).status, 400);
  for (const overrides of [
    { id: "cs_test_other" },
    { livemode: true },
    { amount_total: 200 },
    { payment_status: "paid" },
  ]) {
    assert.equal((await deliver(overrides)).status, 200);
    assert.equal(record().verified, null);
  }
  assert.equal((await deliver()).status, 200);
  assert.equal((await (await call()).json()).state, "ready");
  const proof = record().verified;
  assert.ok(proof);
  await deliver();
  assert.equal(record().verified, proof);
  assert.equal((await prices()).sandbox, true);
  assert.equal((await sandboxEnv(env)).STRIPE_TEST_KEY, key);
  assert.equal((await sandboxEnv(env)).STRIPE_TEST_WEBHOOK_SECRET, secret);
  assert.equal((await call({ action: "pause", revision: 1 })).status, 200);
  assert.equal((await prices()).sandbox, undefined);
  assert.equal(
    (await sandboxEnv(env, true)).STRIPE_TEST_WEBHOOK_SECRET,
    secret,
  );
  assert.equal((await call({ action: "resume", revision: 2 })).status, 200);
  const next = "rk_test_" + randomBytes(22).toString("hex");
  const oldProbe = record().probe;
  assert.equal(
    (await call({ ...request, key: next, revision: 3 })).status,
    200,
  );
  assert.equal(
    calls.filter((c) => c.path === "/v1/webhook_endpoints").length,
    1,
  );
  await deliver({ id: oldProbe });
  assert.equal((await prices()).sandbox, undefined);
  await deliver();
  assert.equal((await sandboxEnv(env)).STRIPE_TEST_KEY, next);
  env.SALON_STRIPE_VAULT_KEY = randomBytes(32).toString("base64");
  assert.equal((await prices()).sandbox, undefined);
  assert.equal((await call()).status, 503);
});
