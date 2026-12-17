import test from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./office-fixture.mjs";
import worker from "../worker/index.js";
import { railwayOrigin, sitesOrigin } from "../src/salon/host.js";
import {
  bookingContact,
  rememberContact,
  usPhone,
} from "../src/salon/chatContact.js";
import { label } from "../src/salon/zayaLanguages.js";
import { askForAdvice } from "../src/salon/askProfiles.js";

const staff = {
  "oai-authenticated-user-id": "id",
  "oai-authenticated-user-email": "staff@example.test",
};
const guest = {
  action: "introduce",
  form: "zaya-v1",
  consent: true,
  name: "Anne Marie",
  phone: "(239) 555-0145",
};
function salon() {
  const env = fixture();
  const send = (path, data, origin, headers = {}) =>
    worker.fetch(
      new Request(sitesOrigin + path, {
        method: data ? "POST" : "GET",
        headers: {
          origin,
          "content-type": "application/json",
          "cf-connecting-ip": "192.0.2.1",
          ...headers,
        },
        body: data ? JSON.stringify(data) : undefined,
      }),
      env,
    );
  const share = (fields = {}, origin = railwayOrigin) =>
    send("/api/appointments", { ...guest, ...fields }, origin);
  const office = (body, headers = staff) =>
    send("/api/office", body, sitesOrigin, headers);
  const read = async () => (await office()).json();
  return { env, share, office, read };
}
test("Zaya captures only consented details into the staff queue, without creating bookings, clients or text permissions", async () => {
  const { env, share, office, read } = salon();
  for (const f of [
    { name: " " },
    { name: "1234" },
    { phone: "12" },
    { consent: false },
    { form: "wrong" },
    { website: "spam" },
  ])
    assert.equal((await share(f)).status, 400);
  assert.equal((await share({}, "https://elsewhere.test")).status, 403);
  assert.equal((await office(null, {})).status, 401);
  assert.deepEqual((await read()).introductions, []);
  assert.deepEqual(
    await (await share({ offerConsent: true, textConsent: true })).json(),
    { ok: true },
  );
  assert.deepEqual(
    await (await share({ phone: "+1 239-555-0145" }, sitesOrigin)).json(),
    { ok: true },
  );
  const { clients, introductions } = await read();
  assert.equal(clients.length, 0);
  assert.equal(introductions.length, 1);
  const [entry] = introductions;
  assert.equal(entry.name, guest.name);
  assert.equal(entry.phone, "2395550145");
  assert.deepEqual(Object.keys(entry).sort(), [
    "created",
    "id",
    "name",
    "phone",
  ]);
  assert.equal(
    env.sql.prepare("SELECT count(*) AS n FROM salon_appointments").get().n,
    0,
  );
  assert.equal(
    env.sql.prepare("SELECT count(*) AS n FROM salon_text_log").get().n,
    0,
  );
  const body = { action: "saveIntroduction", id: entry.id, name: "changed" };
  assert.equal((await office(body, {})).status, 401);
  assert.equal((await office(body)).status, 200);
  assert.equal((await office(body)).status, 409);
  const saved = await read();
  assert.equal(saved.clients.length, 1);
  assert.equal(saved.clients[0].name, guest.name);
  assert.equal(saved.clients[0].contact, entry.phone);
  assert.equal(saved.introductions.length, 0);
});
test("Staff can close a contact without changing existing profiles and submissions are rate limited", async () => {
  const { office, share, read } = salon();
  await office({
    action: "client",
    name: "Guest A",
    contact: guest.phone,
    notes: "preserve",
  });
  for (let i = 0; i < 5; i++)
    assert.equal((await share({ name: "Guest " + i })).status, 200);
  assert.equal((await share({ name: "Guest C" })).status, 429);
  const entry = (await read()).introductions[0];
  const action = { action: "closeIntroduction", id: entry.id };
  assert.equal((await office(action)).status, 200);
  assert.equal(
    (await office({ ...action, action: "saveIntroduction" })).status,
    409,
  );
  const info = await read();
  assert.equal(info.clients.length, 1);
  assert.equal(info.clients[0].notes, "preserve");
  assert.equal(info.introductions.length, 4);
});
test("Contact prefill expires or clears on reset and is absent from AI requests", async (t) => {
  let value;
  const old = globalThis.sessionStorage;
  globalThis.sessionStorage = {
    setItem: (_, v) => (value = v),
    getItem: () => value,
    removeItem: () => (value = null),
  };
  t.after(() => {
    rememberContact(null);
    globalThis.sessionStorage = old;
  });
  const fields = { name: guest.name, phone: usPhone(guest.phone) };
  rememberContact({ ...fields, extra: "private" });
  assert.deepEqual(bookingContact(), fields);
  assert.ok(!value.includes("private"));
  let sent;
  t.mock.method(globalThis, "fetch", async (_, opts) => {
    sent = opts.body;
    return Response.json({ service: "Manicures", advice: "A warm pink." });
  });
  await askForAdvice("What shape would suit me?", fields, undefined, "/", "en");
  assert.ok(!sent.includes(fields.name) && !sent.includes(fields.phone));
  rememberContact(null);
  assert.equal(bookingContact(), null);
  rememberContact(fields);
  const now = Date.now();
  t.mock.method(Date, "now", () => now + 31 * 60000);
  assert.equal(bookingContact(), null);
  assert.equal(value, null);
  for (const lang of ["es", "pt", "fr"])
    for (const text of [
      "Share with salon",
      "Your name",
      "US phone number",
      "Skip",
    ])
      assert.notEqual(label(text, lang), text);
});
