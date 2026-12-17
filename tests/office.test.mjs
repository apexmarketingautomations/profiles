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
