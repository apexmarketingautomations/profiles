import { fixture } from "./office-fixture.mjs";
import worker from "../worker/index.js";
import test from "node:test";
import assert from "node:assert/strict";
const origin = "https://salon.test";
const staff = {
  "oai-authenticated-user-id": "abc",
  "oai-authenticated-user-email": "staff@example.test",
  origin,
  "content-type": "application/json",
};
const request = (env, body, headers = staff) =>
  worker.fetch(
    new Request(origin + "/api/office", {
      headers,
      method: body ? "POST" : "GET",
      body: JSON.stringify(body),
    }),
    env,
  );
const person = { action: "client", name: "Example", contact: "", notes: "" };
test("Office rejects anonymous, unauthorized and cross-site requests", async () => {
  const env = fixture();
  for (const body of [undefined, person]) {
    assert.equal((await request(env, body, {})).status, 401);
    assert.equal(
      (
        await request(env, body, {
          ...staff,
          "oai-authenticated-user-email": "other@example.test",
        })
      ).status,
      403,
    );
    assert.equal(
      (await request({ ...env, SALON_STAFF_EMAILS: "" }, body)).status,
      403,
    );
  }
  assert.equal(
    (await request(env, person, { ...staff, origin: "https://elsewhere.test" }))
      .status,
    403,
  );
});
test("Discounts have unique codes, versioned terms and one terminal transition", async () => {
  const env = fixture(),
    send = (body) => request(env, body);
  const { id } = await (await send(person)).json();
  const edit = { ...person, id, version: 1, name: "Updated" };
  assert.equal((await send(edit)).status, 200);
  assert.equal((await send(edit)).status, 409);
  const offer = {
    action: "issue",
    client: id,
    title: "Birthday",
    service: "Manicures",
    amount: 10,
    kind: "percent",
    expires: "2099-01-01",
  };
  for (const patch of [
    { amount: 101 },
    { amount: -2 },
    { expires: "2099-02-30" },
    { expires: "2000-01-01" },
    { client: "absent" },
  ])
    assert.equal((await send({ ...offer, ...patch })).status, 400);
  const issue = async () => (await send(offer)).json();
  const { code } = await issue(),
    second = await issue(),
    third = await issue();
  assert.notEqual(code, second.code);
  const update = { ...offer, action: "edit", amount: 20, code, version: 1 };
  assert.equal((await (await send(update)).json()).code, code);
  const redeem = { action: "redeem", code, version: 2 };
  assert.equal((await send({ ...redeem, version: 1 })).status, 409);
  const results = await Promise.all([send(redeem), send(redeem)]);
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
  assert.equal((await send({ ...update, version: 3 })).status, 409);
  assert.equal(
    (await send({ ...second, action: "void", version: 1 })).status,
    200,
  );
  assert.equal(
    (await send({ ...second, action: "redeem", version: 2 })).status,
    409,
  );
  env.sql
    .prepare("UPDATE salon_passes SET expires='2000-01-01' WHERE code=?")
    .run(third.code);
  assert.equal(
    (await send({ ...third, action: "redeem", version: 1 })).status,
    409,
  );
  const snapshot = await (await send()).json();
  assert.equal(snapshot.clients[0].name, "Updated");
  assert.equal(snapshot.passes.find((p) => p.code === code).state, "redeemed");
});

test("Guest messages are private and cannot perform staff actions", async () => {
  const env = fixture();
  const guest = (body) =>
    worker.fetch(
      new Request(origin + "/api/feedback", {
        method: body ? "POST" : "GET",
        headers: {
          origin,
          "content-type": "application/json",
          "cf-connecting-ip": "192.0.2.1",
        },
        body: JSON.stringify(body),
      }),
      env,
    );
  const message = {
    rating: 1,
    tech: "lily",
    topic: "Booking",
    contact: "guest@example.test",
    message: "Late",
    token: "",
  };
  assert.equal((await guest({ ...message, rating: 6 })).status, 400);
  assert.equal(
    (
      await guest({
        ...message,
        action: "settings",
        link: "https://example.test",
      })
    ).status,
    200,
  );
  assert.deepEqual(await (await guest()).json(), { link: "" });
  const [item] = (await (await request(env)).json()).feedback;
  assert.equal(item.source, "Private");
  const patch = {
    action: "case",
    id: item.id,
    version: 1,
    state: "Resolved",
    notes: "Follow-up",
    draft: "Thanks",
  };
  assert.equal((await request(env, patch)).status, 200);
  assert.equal((await request(env, patch)).status, 409);
  assert.equal(
    (
      await request(env, {
        action: "settings",
        link: "https://g.page.evil.test",
      })
    ).status,
    400,
  );
  const link = "https://g.page/r/example/review";
  assert.equal((await request(env, { action: "settings", link })).status, 200);
  assert.deepEqual(await (await guest()).json(), { link });
  for (let i = 0; i < 4; i++) assert.equal((await guest(message)).status, 200);
  assert.equal((await guest(message)).status, 429);
});
test("Requests require consent and Google clicks suppress a reminder", async () => {
  const env = fixture();
  const send = (body) => request(env, body);
  const { id } = await (await send(person)).json();
  const invite = { action: "invite", client: id, tech: "" };
  assert.equal((await send(invite)).status, 400);
  assert.equal((await send({ ...invite, consent: true })).status, 200);
  const [{ token }] = (await (await send()).json()).invitations;
  assert.equal((await send({ action: "sent", token })).status, 200);
  assert.equal((await send({ action: "reminded", token })).status, 409);
  env.sql.exec("UPDATE invitations SET sent='2020-01-01'");
  await worker.fetch(
    new Request(origin + "/api/feedback", {
      method: "POST",
      headers: { origin, "content-type": "application/json" },
      body: JSON.stringify({ action: "click", token }),
    }),
    env,
  );
  assert.equal((await send({ action: "reminded", token })).status, 409);
  assert.ok((await (await send()).json()).invitations[0].clicked);
});
