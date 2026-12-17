import { fixture } from "./office-fixture.mjs";
import worker from "../worker/index.js";
import { notifyArtist, pushOrigin } from "../worker/artistAlerts.js";
import { daysFor } from "../src/salon/schedule.js";
import { sitesOrigin, railwayOrigin } from "../src/salon/host.js";
import test from "node:test";
import assert from "node:assert/strict";

const endpoint = "https://fcm.googleapis.com/fcm/send/device-test-only";
const second =
  "https://updates.push.services.mozilla.com/wpush/v2/other-device-test";
const offer = { action: "enable", endpoint, artist: "Lily", consent: true };
async function sandbox(t) {
  const env = fixture();
  const keys = await crypto.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" },
    true,
    ["sign", "verify"],
  );
  env.SALON_WEB_PUSH_KEY = JSON.stringify(
    await crypto.subtle.exportKey("jwk", keys.privateKey),
  );
  const auth = {
    "oai-authenticated-user-id": "staff",
    "oai-authenticated-user-email": env.SALON_STAFF_EMAILS,
  };
  const staff = (body, identity = auth, origin = sitesOrigin) =>
    worker.fetch(
      new Request(sitesOrigin + "/api/appointments/alerts", {
        method: body ? "POST" : "GET",
        headers: { origin, "content-type": "application/json", ...identity },
        body: body ? JSON.stringify(body) : undefined,
      }),
      env,
    );
  const input = {
    action: "request",
    name: "Fictional",
    phone: "2395550134",
    token: crypto.randomUUID(),
    time: "10:00",
    date: daysFor()[0].id,
    service: "Manicures",
    artist: "Lily",
    notes: "Private note",
    design: "Silver",
    consent: true,
  };
  const guest = (body = input, ctx) =>
    worker.fetch(
      new Request(sitesOrigin + "/api/appointments", {
        method: "POST",
        headers: { origin: railwayOrigin, "content-type": "application/json" },
        body: JSON.stringify(body),
      }),
      env,
      ctx,
    );
  const calls = [];
  const transport = t.mock.method(globalThis, "fetch", async (url, init) => {
    calls.push({ url, init });
    return new Response(null, { status: 201 });
  });
  return {
    env,
    staff,
    auth,
    guest,
    input,
    calls,
    transport,
    publicKey: keys.publicKey,
  };
}

test("Device registration requires staff, same-origin consent and a known push service", async (t) => {
  const { staff, env, calls } = await sandbox(t);
  assert.equal((await staff(offer, {})).status, 401);
  assert.equal((await staff(offer, undefined, railwayOrigin)).status, 403);
  assert.equal((await staff({ ...offer, artist: "Unknown" })).status, 400);
  assert.equal((await staff({ ...offer, consent: false })).status, 400);
  for (const url of [
    "https://example.test/fcm/send/invalid",
    "https://fcm.googleapis.com.example.test/fcm/send/whatever",
    "https://fcm.googleapis.com:3000/fcm/send/whatever",
    "http://web.push.apple.com/subscription-123",
    "https://x@updates.push.services.mozilla.com/wpush/v2/testing",
  ]) {
    assert.equal(pushOrigin(url), null);
    assert.equal((await staff({ ...offer, endpoint: url })).status, 400);
  }
  const config = await (await staff()).json();
  assert.deepEqual(Object.keys(config), ["publicKey"]);
  assert.equal(Buffer.from(config.publicKey, "base64url").length, 65);
  assert.equal(calls.length, 0);
  delete env.SALON_WEB_PUSH_KEY;
  assert.equal((await staff(offer)).status, 400);
});

test("A booking sends one signed payload-free push to the assigned artist, with no duplicate on retry", async (t) => {
  const { staff, guest, input, calls, publicKey } = await sandbox(t);
  for (const data of [offer, { ...offer, artist: "Jesse", endpoint: second }]) {
    assert.equal((await staff(data)).status, 200);
  }
  const tasks = [];
  assert.equal(
    (await guest(input, { waitUntil: (p) => tasks.push(p) })).status,
    201,
  );
  await Promise.all(tasks);
  assert.equal((await guest()).status, 200);
  assert.equal(calls.length, 1);
  const [{ url, init }] = calls;
  assert.equal(url, endpoint);
  assert.equal(init.redirect, "error");
  assert.equal(init.body.length, 0);
  const [, jwt, key] = init.headers.Authorization.match(
    /^vapid t=([^,]+), k=(.+)$/,
  );
  assert.equal(key, (await (await staff()).json()).publicKey);
  const [header, payload, sig] = jwt.split(".");
  const data = JSON.parse(Buffer.from(payload, "base64url"));
  assert.deepEqual(Object.keys(data).sort(), ["aud", "exp", "sub"]);
  assert.equal(data.aud, new URL(endpoint).origin);
  assert.equal(data.sub, sitesOrigin + "/back-office/");
  assert.ok(
    data.exp > Date.now() / 1000 && data.exp < Date.now() / 1000 + 3700,
  );
  assert.ok(
    await crypto.subtle.verify(
      { name: "ECDSA", hash: "SHA-256" },
      publicKey,
      Buffer.from(sig, "base64url"),
      Buffer.from(header + "." + payload),
    ),
  );
  const state = await (await staff({ action: "status", endpoint })).json();
  assert.equal(state.subscription.result, "Accepted by browser service");
  assert.doesNotMatch(
    JSON.stringify(state),
    /Fictional|239555|Silver|device-test/,
  );
  assert.equal(
    (await guest({ action: "cancel", token: input.token, version: 1 })).status,
    200,
  );
  assert.equal(calls.length, 2);
  assert.ok(calls.every((c) => c.url === endpoint));
});

test("A failed notification cannot undo a booking and stale subscriptions are pruned", async (t) => {
  const { staff, guest, env, transport } = await sandbox(t);
  await staff(offer);
  transport.mock.mockImplementation(async () => {
    throw Error("offline");
  });
  assert.equal((await guest()).status, 201);
  const read = async () =>
    (await (await staff({ action: "status", endpoint })).json()).subscription;
  assert.equal((await read()).result, "Delivery failed");
  transport.mock.mockImplementation(
    async () => new Response(null, { status: 410 }),
  );
  await notifyArtist(env, "Lily");
  assert.equal(await read(), null);
});
test("A different account cannot take over a subscription and revoked access stops alerts", async (t) => {
  const { staff, auth, env, calls } = await sandbox(t);
  await staff(offer);
  const email = "other@example.test";
  env.SALON_STAFF_EMAILS += "," + email;
  const other = { ...auth, "oai-authenticated-user-email": email };
  assert.equal((await staff(offer, other)).status, 409);
  assert.equal(
    (await (await staff({ action: "status", endpoint }, other)).json())
      .subscription,
    null,
  );
  await staff({ ...offer, artist: "Jesse" });
  await notifyArtist(env, "Lily");
  assert.equal(calls.length, 0);
  await notifyArtist(env, "Jesse");
  assert.equal(calls.length, 1);
  const original = env.SALON_STAFF_EMAILS;
  env.SALON_STAFF_EMAILS = email;
  await notifyArtist(env, "Jesse");
  assert.equal(calls.length, 1);
  env.SALON_STAFF_EMAILS = original;
  await staff({ action: "remove", endpoint });
  await notifyArtist(env, "Jesse");
  assert.equal(calls.length, 1);
});
