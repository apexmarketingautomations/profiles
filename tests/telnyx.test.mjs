import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fixture } from "./office-fixture.mjs";
import worker from "../worker/index.js";
import { sendBookingTexts } from "../worker/texting.js";
import { daysFor } from "../src/salon/schedule.js";
import { sitesOrigin, railwayOrigin } from "../src/salon/host.js";
import { textWebhook, helpReply } from "../src/salon/telnyxGuide.js";

const from = "+18005550199",
  artist = "+12395550121",
  mobile = "+12395550101";
const profileId = crypto.randomUUID();
const activate = {
  action: "save",
  from,
  enable: true,
  approved: true,
  permission: true,
  staff: true,
  guests: true,
  offers: true,
  reviews: true,
  routes: { Lily: artist, Jesse: "+12395550122" },
  revision: 1,
};
async function setup(t) {
  const env = {
    ...fixture(),
    SALON_TEXT_KEY: Buffer.from(
      crypto.getRandomValues(new Uint8Array(32)),
    ).toString("base64"),
  };
  const keys = await crypto.subtle.generateKey("Ed25519", true, [
    "sign",
    "verify",
  ]);
  const publicKey = Buffer.from(
    await crypto.subtle.exportKey("raw", keys.publicKey),
  ).toString("base64");
  const connect = {
    action: "connect",
    revision: 0,
    provider: "telnyx",
    secret: "telnyx-private-fixture",
    publicKey,
    from,
  };
  const profile = {
    id: profileId,
    whitelisted_destinations: ["US"],
    webhook_api_version: "2",
    webhook_url: textWebhook,
    enabled: true,
  };
  const verification = {
    phoneNumbers: [{ phoneNumber: from }],
    verificationStatus: "Verified",
  };
  const line = {
    phone_number: from,
    messaging_profile_id: profileId,
    type: "tollfree",
    features: { sms: { domestic_two_way: true } },
  };
  const rules = [
    {
      keywords: ["HELP"],
      op: "info",
      country_code: "US",
      resp_text: helpReply,
    },
  ];
  const calls = [],
    messages = [];
  const transport = t.mock.method(globalThis, "fetch", async (url, init) => {
    const path = new URL(url);
    calls.push({ url, init });
    assert.equal(path.origin, "https://api.telnyx.com");
    assert.equal(init.headers.Authorization, "Bearer " + connect.secret);
    if (path.pathname === "/v2/phone_numbers/messaging") {
      assert.equal(path.searchParams.get("filter[phone_number]"), from);
      return Response.json({ data: [line] });
    }
    if (path.pathname === "/v2/messaging_profiles/" + profileId)
      return Response.json({ data: profile });
    if (
      path.pathname ===
      "/v2/messaging_profiles/" + profileId + "/autoresp_configs"
    ) {
      if (init.method === "POST") rules.push(JSON.parse(init.body));
      return Response.json({ data: rules });
    }
    if (path.pathname === "/v2/messaging_tollfree/verification/requests") {
      assert.equal(path.searchParams.get("phone_number"), from);
      return Response.json({ records: [verification] });
    }
    if (path.pathname === "/v2/messages") {
      const msg = JSON.parse(init.body);
      messages.push(msg);
      return Response.json({
        data: {
          id: "event-" + messages.length,
          to: [{ phone_number: msg.to, status: "queued" }],
        },
      });
    }
    throw Error("Unexpected URL");
  });
  const req = (path, b, staff = true) =>
    worker.fetch(
      new Request(sitesOrigin + "/api/" + path, {
        method: b ? "POST" : "GET",
        body: b ? JSON.stringify(b) : undefined,
        headers: {
          "content-type": "application/json",
          origin: staff ? sitesOrigin : railwayOrigin,
          ...(staff
            ? {
                "oai-authenticated-user-email": env.SALON_STAFF_EMAILS,
                "oai-authenticated-user-id": "manager",
              }
            : {}),
        },
      }),
      env,
    );
  const admin = (b) => req("office/texts", b);
  const enable = async (options = {}) => {
    assert.equal((await admin(connect)).status, 200);
    assert.equal((await admin({ ...activate, ...options })).status, 200);
  };
  const visit = {
    action: "request",
    name: "Private client",
    service: "Manicures",
    date: daysFor()[1].id,
    time: "10:00",
    phone: mobile.slice(2),
    artist: "Lily",
    design: "Private look",
    notes: "Private details",
    consent: true,
    textConsent: true,
    reviewConsent: true,
    offerConsent: true,
    smsForm: "booking-v2",
  };
  const guest = (options = {}) =>
    req(
      "appointments",
      { ...visit, token: crypto.randomUUID(), ...options },
      false,
    );
  const transition = (id, status, version = 1) =>
    req("appointments/staff", { action: "status", id, status, version });
  const hook = async (
    payload,
    {
      event = "message.received",
      tamper = false,
      age = 0,
      occurred = Date.now(),
    } = {},
  ) => {
    const stamp = String(Math.floor(Date.now() / 1000) - age);
    const raw = JSON.stringify({
      data: {
        event_type: event,
        id: crypto.randomUUID(),
        occurred_at: new Date(occurred).toISOString(),
        payload: {
          messaging_profile_id: profileId,
          from: { phone_number: mobile },
          to: [{ phone_number: from }],
          ...payload,
        },
      },
    });
    const signature = Buffer.from(
      await crypto.subtle.sign(
        "Ed25519",
        keys.privateKey,
        new TextEncoder().encode(stamp + "|" + raw),
      ),
    ).toString("base64");
    return worker.fetch(
      new Request(textWebhook, {
        method: "POST",
        headers: {
          "telnyx-signature-ed25519": signature,
          "telnyx-timestamp": stamp,
        },
        body: tamper ? raw + " " : raw,
      }),
      env,
    );
  };
  return {
    admin,
    req,
    connect,
    enable,
    guest,
    transition,
    hook,
    calls,
    messages,
    env,
    profile,
    verification,
    line,
    rules,
    transport,
  };
}

test("Telnyx requires manager credentials, verified toll-free line, dedicated US webhook, HELP and activation", async (t) => {
  const {
    env,
    admin,
    req,
    connect,
    calls,
    profile,
    verification,
    line,
    rules,
  } = await setup(t);
  assert.equal((await req("office/texts", connect, false)).status, 401);
  env.SALON_DESK_EMAILS = env.SALON_STAFF_EMAILS;
  assert.equal((await admin(connect)).status, 403);
  delete env.SALON_DESK_EMAILS;
  assert.equal((await admin({ ...connect, publicKey: "wrong" })).status, 400);
  assert.equal((await admin({ ...connect, from: mobile })).status, 400);
  assert.equal(calls.length, 0);
  line.test_mode = true;
  assert.equal((await admin(connect)).status, 400);
  line.test_mode = false;
  verification.verificationStatus = "In Progress";
  assert.equal((await admin(connect)).status, 200);
  const state = await (await admin()).json();
  assert.equal(state.verified, false);
  assert.equal(state.provider, "telnyx");
  assert.equal(state.guests, false);
  const record = env.sql.prepare("SELECT * FROM salon_text_settings").get();
  assert.ok(!JSON.stringify([state, record]).includes(connect.secret));
  assert.ok(!JSON.stringify([state, record]).includes(connect.publicKey));
  assert.equal((await admin(activate)).status, 400);
  verification.verificationStatus = "Verified";
  for (const change of [
    { approved: false },
    { enable: false },
    { permission: false },
    { from: mobile },
    { routes: { Lily: "+442012345678" } },
  ])
    assert.equal((await admin({ ...activate, ...change })).status, 400);
  for (const change of [
    { whitelisted_destinations: ["*"] },
    { webhook_url: "https://example.test" },
    { enabled: false },
    { webhook_api_version: "1" },
  ]) {
    const prior = { ...profile };
    Object.assign(profile, change);
    assert.equal((await admin(activate)).status, 400);
    Object.assign(profile, prior);
  }
  rules.length = 0;
  assert.equal((await admin(activate)).status, 400);
  assert.ok(calls.every((c) => c.init.method === "GET"));
  assert.equal(
    (await admin({ action: "help", revision: 1, dedicated: true })).status,
    200,
  );
  assert.deepEqual(rules, [
    {
      keywords: ["HELP"],
      country_code: "US",
      resp_text: helpReply,
      op: "info",
    },
  ]);
  assert.equal(
    (await admin({ action: "help", revision: 2, dedicated: true })).status,
    400,
  );
  assert.equal(rules.length, 1);
  assert.equal((await admin({ ...activate, revision: 2 })).status, 200);
  assert.equal(calls.filter((c) => c.init.method === "POST").length, 1);
});

test("Telnyx only sends opted-in content, claims a booking change once and authenticates delivery events", async (t) => {
  const { enable, admin, env, guest, transition, hook, messages } =
    await setup(t);
  await enable();
  const programs = await (await guest({ action: "times" })).json();
  assert.ok(
    programs.textUpdates && programs.reviewTexts && programs.offerTexts,
  );
  const { id } = await (await guest()).json();
  assert.deepEqual(
    messages.map((m) => m.to),
    [artist],
  );
  assert.equal((await transition(id, "Confirmed")).status, 200);
  await sendBookingTexts(env, { id, event: "Confirmed", version: 2 });
  assert.deepEqual(
    messages.map((m) => m.to),
    [artist, mobile],
  );
  for (const m of messages) {
    assert.equal(m.from, from);
    assert.match(m.text, /Profiles Downtown: .*STOP/);
    assert.doesNotMatch(m.text, /Private|visit=|discount/i);
  }
  const receipt = {
    id: "event-2",
    from: { phone_number: from },
    to: [{ phone_number: mobile, status: "delivered" }],
  };
  const event = "message.finalized";
  assert.equal((await hook(receipt, { event, tamper: true })).status, 401);
  assert.equal((await hook(receipt, { event, age: 360 })).status, 401);
  assert.equal((await hook(receipt, { event })).status, 204);
  const stored = await (await admin()).json();
  assert.equal(
    stored.history.find((h) => h.recipient === "Guest").state,
    "delivered",
  );
  assert.equal(
    stored.history.find((h) => h.recipient === "Lily").state,
    "queued",
  );
  assert.doesNotMatch(JSON.stringify(stored.history), /239555|Private/);
});

test("Reviews and offers are independent of appointment permission and paused consent is ignored", async (t) => {
  const { enable, admin, env, guest, transition, messages } = await setup(t);
  await enable({ staff: false });
  for (const [i, reviewConsent] of [true, false].entries()) {
    const { id } = await (
      await guest({
        textConsent: false,
        reviewConsent,
        time: i ? "12:00" : "10:00",
      })
    ).json();
    const row = env.sql
      .prepare("SELECT * FROM salon_appointments WHERE id=?")
      .get(id);
    assert.ok(row.offer_consent && row.sms_form === "booking-v2");
    assert.equal(!!row.review_consent, reviewConsent);
    assert.equal(row.text_consent, null);
    assert.equal((await transition(id, "Confirmed")).status, 200);
    env.sql
      .prepare("UPDATE salon_appointments SET date='2020-01-01' WHERE id=?")
      .run(id);
    assert.equal((await transition(id, "Completed", 2)).status, 200);
    await sendBookingTexts(env, { id, event: "Completed", version: 3 });
  }
  assert.equal(messages.length, 1);
  assert.match(messages[0].text, /honest review.*feedback\/.*STOP/);
  assert.ok(messages[0].text.length <= 160);
  assert.equal(messages[0].to, mobile);
  await admin({ revision: 2, action: "pause" });
  const { id } = await (await guest()).json();
  const paused = env.sql
    .prepare("SELECT * FROM salon_appointments WHERE id=?")
    .get(id);
  assert.equal(paused.offer_consent, null);
  assert.equal(paused.text_consent, null);
  assert.equal(paused.review_consent, null);
});

test("Signed STOP blocks delivery, and delayed events or UNSTOP cannot revive prior consent", async (t) => {
  const { enable, env, guest, transition, hook, messages } = await setup(t);
  await enable({ staff: false });
  const { id } = await (await guest()).json();
  const now = Date.now();
  const block = { text: " stop " };
  assert.equal((await hook(block, { tamper: true })).status, 401);
  await hook({ ...block, messaging_profile_id: "wrong" });
  await hook({ ...block, to: [{ phone_number: artist }] });
  await hook({ text: "HELP", autoresponse_type: "HELP" });
  const stored = () =>
    env.sql.prepare("SELECT * FROM salon_text_preferences").get();
  assert.equal(stored(), undefined);
  await hook(block, { occurred: now });
  await hook({ text: "UNSTOP" }, { occurred: now - 100 });
  assert.equal(stored().stopped, 1);
  assert.equal((await transition(id, "Confirmed")).status, 200);
  await hook({ text: "UNSTOP" }, { occurred: now + 1 });
  await hook(block, { occurred: now });
  assert.equal(stored().stopped, 0);
  assert.equal(stored().last_stop, now);
  assert.ok(!JSON.stringify(stored()).includes(mobile));
  assert.equal((await transition(id, "Cancelled", 2)).status, 200);
  assert.equal(messages.length, 0);
});

test("Desk opt-outs and Telnyx block errors suppress later attempts without breaking bookings", async (t) => {
  const { enable, admin, guest, transition, transport } = await setup(t);
  await enable();
  await admin({ revision: 2, action: "stop", number: artist });
  let calls = 0;
  transport.mock.mockImplementation(async () => {
    calls++;
    return Response.json(
      { errors: [{ code: "40300", detail: "private" }] },
      { status: 403 },
    );
  });
  const { id } = await (await guest()).json();
  assert.equal(calls, 0);
  assert.equal((await transition(id, "Confirmed")).status, 200);
  assert.equal((await transition(id, "Cancelled", 2)).status, 200);
  assert.equal(calls, 1);
  const history = (await (await admin()).json()).history;
  assert.equal(history.length, 1);
  assert.equal(history[0].state, "Opted out");
});

test("Guest-facing disclosure and consent mockup have three independent optional choices", async () => {
  const html = await readFile("dist/client/text-options/index.html", "utf8");
  for (const field of ["textConsent", "reviewConsent", "offerConsent"]) {
    const tag = html.match(
      new RegExp('<input[^>]+name="' + field + '"[^>]*>'),
    )?.[0];
    assert.ok(tag);
    assert.doesNotMatch(tag, /checked|required/);
  }
  assert.match(html, /Reply STOP/);
  assert.match(html, /HELP for help/);
  assert.match(html, /href="\/privacy\/"/);
  assert.match(html, /href="\/sms-terms\/"/);
});
