import assert from "node:assert/strict";
import test from "node:test";
import worker from "../worker/index.js";
import { sendBookingTexts } from "../worker/sendblue.js";
import { sitesOrigin, railwayOrigin } from "../src/salon/host.js";
import { daysFor } from "../src/salon/schedule.js";
import { fixture } from "./office-fixture.mjs";

const from = "+12395550101",
  routes = { Lily: "+12395550102", Jesse: "+12395550103" };
const connect = {
  action: "connect",
  revision: 0,
  keyId: "fixture-key",
  secret: "fixture-secret",
};
const activate = {
  action: "save",
  revision: 1,
  guests: true,
  staff: true,
  enable: true,
  permission: true,
  from,
  routes,
};
function scenario(t) {
  const env = {
    ...fixture(),
    SALON_TEXT_KEY: Buffer.from(
      crypto.getRandomValues(new Uint8Array(32)),
    ).toString("base64"),
  };
  const sessions = [];
  const transport = t.mock.method(globalThis, "fetch", async (url, init) => {
    sessions.push({ url, init });
    if (url === "https://api.sendblue.com/api/lines")
      return Response.json({ numbers: [from] });
    if (url !== "https://api.sendblue.com/api/send-message")
      throw Error("Unexpected URL");
    return Response.json({
      message_handle: crypto.randomUUID(),
      status: "QUEUED",
    });
  });
  const auth = {
    "oai-authenticated-user-id": "staff",
    "oai-authenticated-user-email": "staff@example.test",
    origin: sitesOrigin,
  };
  const request = (path, b, h = auth) =>
    worker.fetch(
      new Request(sitesOrigin + "/api/" + path, {
        method: b ? "POST" : "GET",
        headers: { ...h, "content-type": "application/json" },
        body: b ? JSON.stringify(b) : undefined,
      }),
      env,
    );
  const admin = (b, h) => request("office/texts", b, h);
  const guest = (b) => request("appointments", b, { origin: railwayOrigin });
  const visit = {
    action: "request",
    token: crypto.randomUUID(),
    name: "Test name",
    phone: "2395550104",
    service: "Manicures",
    artist: "Lily",
    date: daysFor()[1].id,
    time: "10:00",
    design: "Private look",
    notes: "Do not send",
    consent: true,
    textConsent: true,
  };
  const staff = (b) => request("appointments/staff", b);
  const messages = () =>
    sessions
      .filter((x) => x.init.method === "POST")
      .map((x) => JSON.parse(x.init.body));
  const enable = async () => {
    assert.equal((await admin(connect)).status, 200);
    assert.equal((await admin(activate)).status, 200);
  };
  return {
    env,
    auth,
    admin,
    staff,
    guest,
    visit,
    messages,
    enable,
    transport,
    sessions,
  };
}

test("Sendblue is manager-only, verifies without sending, encrypts tokens and requires explicit activation", async (t) => {
  const { env, auth, admin, sessions, messages } = scenario(t);
  assert.equal((await admin(undefined, {})).status, 401);
  env.SALON_DESK_EMAILS = "staff@example.test";
  assert.equal((await admin(connect)).status, 403);
  delete env.SALON_DESK_EMAILS;
  assert.equal(
    (await admin(connect, { ...auth, origin: railwayOrigin })).status,
    403,
  );
  assert.equal(sessions.length, 0);
  assert.equal((await admin(connect)).status, 200);
  assert.equal(sessions[0].init.headers["sb-api-key-id"], connect.keyId);
  assert.equal(sessions[0].init.headers["sb-api-secret-key"], connect.secret);
  const state = await (await admin()).json();
  assert.equal(state.guests, false);
  assert.equal(state.staff, false);
  assert.doesNotMatch(
    JSON.stringify(state) +
      env.sql.prepare("SELECT vault FROM salon_text_settings").get().vault,
    /fixture-key|fixture-secret/,
  );
  for (const edit of [
    { from: "+12395550109" },
    { permission: false },
    { enable: false },
    { routes: { Lily: "bad" } },
  ])
    assert.equal((await admin({ ...activate, ...edit })).status, 400);
  assert.equal(messages().length, 0);
});

test("Only the selected artist gets a new request. Opted-in guests receive staff decisions once", async (t) => {
  const { env, enable, admin, staff, guest, visit, messages } = scenario(t);
  await enable();
  const query = { ...visit, action: "times" };
  assert.equal((await (await guest(query)).json()).textUpdates, true);
  const { id } = await (await guest(visit)).json();
  await guest(visit);
  assert.deepEqual(
    messages().map((m) => m.number),
    [routes.Lily],
  );
  const change = { action: "status", id, version: 1, status: "Confirmed" };
  assert.equal((await staff(change)).status, 200);
  assert.equal((await staff(change)).status, 409);
  await sendBookingTexts(env, { event: "Confirmed", id, version: 2 });
  assert.equal(messages().length, 2);
  assert.equal(messages()[1].number, "+1" + visit.phone);
  assert.match(messages()[1].content, /confirmed/);
  assert.equal(
    (
      await staff({
        action: "move",
        id,
        version: 2,
        date: visit.date,
        time: "11:30",
        artist: "Jesse",
      })
    ).status,
    200,
  );
  assert.deepEqual(
    messages()
      .slice(2)
      .map((m) => m.number)
      .sort(),
    [routes.Jesse, "+1" + visit.phone].sort(),
  );
  for (const msg of messages()) {
    assert.equal(msg.from_number, from);
    assert.match(msg.content, /STOP/);
    assert.doesNotMatch(
      msg.content,
      /Test name|Private look|Do not send|https?:|visit=/,
    );
  }
  const state = await (await admin()).json();
  assert.equal(state.history.length, 4);
  assert.ok(state.history.every((r) => r.state === "QUEUED"));
  assert.equal((await admin({ action: "pause", revision: 2 })).status, 200);
  assert.equal(
    (await staff({ action: "status", id, version: 3, status: "Cancelled" }))
      .status,
    200,
  );
  assert.equal(messages().length, 4);
  assert.equal(
    (await admin({ action: "disconnect", revision: 3 })).status,
    200,
  );
  assert.equal((await (await admin()).json()).connected, false);
});

test("Contact permission alone never authorizes guest texts and provider errors do not cancel a booking", async (t) => {
  const { enable, transport, guest, visit, staff, admin } = scenario(t);
  await enable();
  let attempts = 0;
  transport.mock.mockImplementation(async () => {
    attempts++;
    throw Error("timeout");
  });
  const response = await guest({ ...visit, textConsent: false });
  assert.equal(response.status, 201);
  const { id } = await response.json();
  assert.equal(
    (await staff({ action: "status", id, version: 1, status: "Confirmed" }))
      .status,
    200,
  );
  assert.equal(attempts, 1);
  const state = await (await admin()).json();
  assert.equal(state.history.length, 1);
  assert.match(state.history[0].state, /Unknown/);
});
test("Unverified recipients show a recoverable provider error with no personal data", async (t) => {
  const { enable, transport, guest, visit, admin } = scenario(t);
  await enable();
  transport.mock.mockImplementation(async () =>
    Response.json(
      { error_key: "contact_not_verified", error_message: "not for logs" },
      { status: 400 },
    ),
  );
  assert.equal((await guest(visit)).status, 201);
  const history = (await (await admin()).json()).history;
  assert.match(history[0].state, /verification/);
  assert.doesNotMatch(JSON.stringify(history), /not for logs|239555/);
});
