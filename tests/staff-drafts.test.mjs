import { test } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { once } from "node:events";
import worker from "../worker/index.js";
import { fixture } from "./office-fixture.mjs";
import { staffDrafts } from "../scripts/staff-drafts.mjs";

test("Staff drafts require service credentials and only forward bounded values", async (t) => {
  const env = {
    OPEN_AI_API: "mock-provider",
    SALON_DRAFT_TOKEN: crypto.randomUUID(),
  };
  const app = express();
  let calls = [];
  app.use(
    "/api/staff-draft",
    staffDrafts({
      env,
      request: async (url, init) => {
        calls.push(JSON.parse(init.body));
        return Response.json({
          status: "completed",
          output: [
            {
              content: [
                { type: "output_text", text: "We appreciate your visit." },
              ],
            },
          ],
        });
      },
    }),
  );
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  const url = "http://127.0.0.1:" + server.address().port + "/api/staff-draft";
  const send = (body, key = env.SALON_DRAFT_TOKEN) =>
    fetch(url, {
      method: "POST",
      headers: {
        authorization: "Bearer " + key,
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
    });
  assert.equal(
    (await send({ kind: "review", rating: 2 }, "invalid")).status,
    404,
  );
  assert.equal(
    (await send({ kind: "retention", service: "free text" })).status,
    400,
  );
  assert.equal(
    (
      await send({
        kind: "review",
        rating: 5,
        topic: "private",
        notes: "private",
      })
    ).status,
    200,
  );
  assert.equal(calls.length, 1);
  assert.equal(calls[0].store, false);
  assert.deepEqual(JSON.parse(calls[0].input), {
    kind: "review",
    topic: "Overall visit",
    rating: 5,
  });
});
test("Staff identity, manager role and anonymous payloads on the booking server", async (t) => {
  const env = { ...fixture(), SALON_DRAFT_TOKEN: crypto.randomUUID() };
  const origin = "https://pilot.example",
    email = "staff@example.test";
  const payloads = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(
      url,
      "https://profiles-downtown-production.up.railway.app/api/staff-draft",
    );
    assert.equal(
      options.headers.Authorization,
      "Bearer " + env.SALON_DRAFT_TOKEN,
    );
    payloads.push(JSON.parse(options.body));
    return Response.json({ text: "Review this." });
  });
  const send = (body, staff = true) =>
    worker.fetch(
      new Request(origin + "/api/pilot", {
        method: "POST",
        headers: {
          origin,
          "content-type": "application/json",
          ...(staff
            ? {
                "oai-authenticated-user-id": "pilot",
                "oai-authenticated-user-email": email,
              }
            : {}),
        },
        body: JSON.stringify(body),
      }),
      env,
    );
  const body = { action: "brief" };
  assert.equal((await send(body, false)).status, 401);
  env.SALON_DESK_EMAILS = email;
  assert.equal((await send(body)).status, 400);
  delete env.SALON_DESK_EMAILS;
  assert.equal((await send(body)).status, 200);
  assert.equal(
    (
      await send({
        action: "retentionDraft",
        service: "Pedicures",
        name: "private",
      })
    ).status,
    200,
  );
  env.sql
    .prepare(
      "INSERT INTO feedback(id,source,tech,topic,rating,message,contact,created,bucket) VALUES(?,?,?,?,?,?,?,?,?)",
    )
    .run(
      "id",
      "Private",
      "lily",
      "Pricing",
      3,
      "private message",
      "private contact",
      "2026-01-01",
      "",
    );
  assert.equal(
    (await send({ action: "reviewDraft", id: "id", rating: 5 })).status,
    200,
  );
  assert.equal(payloads.length, 3);
  assert.deepEqual(payloads[2], {
    kind: "review",
    rating: 3,
    topic: "Pricing",
  });
  assert.doesNotMatch(JSON.stringify(payloads), /private|lily|@/);
});
