import test from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./office-fixture.mjs";
import worker from "../worker/index.js";
import { daysFor, artistsFor } from "../src/salon/schedule.js";
import { services } from "../src/salon/data.js";
import { sitesOrigin, railwayOrigin } from "../src/salon/host.js";

const date = daysFor()[0].id;
const salon = {
  origin: sitesOrigin,
  "content-type": "application/json",
  "oai-authenticated-user-id": "trusted-id",
  "oai-authenticated-user-email": "staff@example.test",
};
function demo() {
  const env = fixture();
  function call(path, data, headers) {
    return worker.fetch(
      new Request(sitesOrigin + "/api/appointments" + path, {
        method: data ? "POST" : "GET",
        headers,
        body: data ? JSON.stringify(data) : undefined,
      }),
      env,
    );
  }
  const body = {
    action: "request",
    service: "Manicures",
    date,
    time: "10:00",
    artist: "Lily",
    phone: "(239) 555-0135",
    name: "Fictional",
    design: "Almond tips",
    notes: "Rose",
    token: crypto.randomUUID(),
    consent: true,
  };
  const send = (data, origin = railwayOrigin) =>
    call("", data, { origin, "content-type": "application/json" });
  const staff = (data, query = "", headers = salon) =>
    call("/staff" + query, data, headers);
  const snapshot = async () => (await (await staff()).json()).appointments;
  return { env, send, body, staff, snapshot };
}

test("Only published starting prices reach guests, prices are rechecked and saved estimates are stable", async () => {
  const { send, body, env } = demo();
  const price = (cents, version, published) =>
    worker.fetch(
      new Request(sitesOrigin + "/api/office", {
        method: "POST",
        headers: salon,
        body: JSON.stringify({
          action: "savePrice",
          service: body.service,
          cents,
          version,
          published,
        }),
      }),
      env,
    );
  const times = async () => (await send({ ...body, action: "times" })).json();
  const publishedMenu = async () => (await send({ action: "prices" })).json();
  assert.deepEqual(await publishedMenu(), { prices: {} });
  assert.equal((await price(6000, 0, false)).status, 200);
  assert.deepEqual(await publishedMenu(), { prices: {} });
  assert.equal((await times()).estimate, null);
  assert.equal((await price(6500, 1, true)).status, 200);
  assert.equal((await times()).estimate, 6500);
  assert.deepEqual(await publishedMenu(), { prices: { Manicures: 6500 } });
  assert.equal((await send({ ...body, estimate: 1 })).status, 409);
  assert.equal((await send(body)).status, 409);
  assert.equal((await send({ ...body, estimate: 6500 })).status, 201);
  await price(7100, 2, false);
  assert.deepEqual(await publishedMenu(), { prices: {} });
  assert.equal((await times()).estimate, null);
  const receipt = await (
    await send({ action: "status", token: body.token })
  ).json();
  assert.equal(receipt.estimate, 6500);
});

test("Cross-origin preflight allows only our salon and guest availability is uncacheable", async () => {
  const env = fixture();
  const url = sitesOrigin + "/api/appointments";
  for (const origin of [railwayOrigin, sitesOrigin, "https://other.test"]) {
    const result = await worker.fetch(
      new Request(url, { method: "OPTIONS", headers: { origin } }),
      env,
    );
    const authorized = origin !== "https://other.test";
    assert.equal(result.status, authorized ? 204 : 403);
    assert.equal(
      result.headers.get("access-control-allow-origin"),
      authorized ? origin : null,
    );
    assert.equal(result.headers.get("access-control-allow-credentials"), null);
  }
  const { send, body } = demo();
  const slots = await send({ ...body, action: "times" });
  assert.match(slots.headers.get("cache-control"), /no-store/);
});

test("The public salon origin can see openings for every service with no guest data", async () => {
  const { send, body, staff } = demo();
  for (const { items } of services)
    for (const { name: service } of items) {
      const r = await send({ action: "times", service, artist: "", date });
      assert.equal(r.status, 200, service);
      assert.equal(r.headers.get("access-control-allow-origin"), railwayOrigin);
      const { slots } = await r.json();
      assert.ok(slots.length);
      for (const slot of slots)
        assert.ok(
          artistsFor(service).some((p) => p.name === slot.assignedArtist),
        );
    }
  assert.equal((await send(body, "https://other.test")).status, 403);
  assert.equal((await staff(null, "", {})).status, 401);
  assert.equal(
    (
      await staff(null, "", {
        ...salon,
        "oai-authenticated-user-email": "unlisted@example.test",
      })
    ).status,
    403,
  );
  assert.equal(
    (await staff({ action: "move" }, "", { ...salon, origin: railwayOrigin }))
      .status,
    403,
  );
  assert.equal(
    (await send({ action: "status", token: crypto.randomUUID() })).status,
    404,
  );
  assert.equal((await send({ action: "status", token: "abc" })).status, 400);
});

test("Direct request is retry-safe, holds a chair and exposes no contact details or design through receipt", async () => {
  const { send, body, staff, snapshot } = demo();
  const request = { ...body, photo: "data:image/jpeg;base64,/9j/AAAA" };
  const first = await send(request);
  assert.equal(first.status, 201);
  const receipt = await first.json();
  assert.equal(receipt.assignedArtist, "Lily");
  assert.equal(receipt.status, "Pending");
  assert.doesNotMatch(
    JSON.stringify(receipt),
    /Fictional|239555|Almond|Rose|photo|token|secret/i,
  );
  assert.deepEqual(await (await send(request)).json(), receipt);
  const [staffVisit] = await snapshot();
  assert.equal(staffVisit.phone, "2395550135");
  assert.equal(staffVisit.design, body.design);
  assert.equal(staffVisit.secret, undefined);
  const image = await staff(null, "?photo=" + receipt.id);
  assert.equal((await image.json()).photo, request.photo);
  assert.equal(
    (await (await staff(null, "?alerts=1")).json()).alerts[0].artist,
    "Lily",
  );
  const { slots } = await (
    await send({ ...body, action: "times", exclude: receipt.id })
  ).json();
  assert.equal(slots[0].time, "11:00");
  assert.equal(
    (await send({ ...body, artist: "Jesse", token: crypto.randomUUID() }))
      .status,
    409,
  );
  assert.equal(
    (
      await send({
        ...body,
        phone: "2395550122",
        time: "10:30",
        token: crypto.randomUUID(),
      })
    ).status,
    409,
  );
  assert.equal(
    (
      await send({
        ...body,
        phone: "2395550122",
        time: "11:00",
        token: crypto.randomUUID(),
      })
    ).status,
    201,
  );
});

test("Two guests requesting the last opening cannot book the same chair", async () => {
  const { send, body, snapshot } = demo();
  const responses = await Promise.all([
    send(body),
    send({ ...body, phone: "2395550129", token: crypto.randomUUID() }),
  ]);
  assert.deepEqual(responses.map((r) => r.status).sort(), [201, 409]);
  assert.equal((await snapshot()).length, 1);
});

test("Manager confirmation, client import, rescheduling and private cancellation share one calendar", async () => {
  const { send, body, staff, snapshot, env } = demo();
  const { id } = await (await send(body, sitesOrigin)).json();
  const action = { action: "status", id, version: 1, status: "Confirmed" };
  assert.equal((await staff(action)).status, 200);
  assert.equal((await staff(action)).status, 409);
  const lookup = () =>
    send({ action: "status", token: body.token }).then((r) => r.json());
  assert.equal((await lookup()).status, "Confirmed");
  assert.equal(
    (await staff({ ...action, status: "Completed", version: 2 })).status,
    400,
  );
  const save = { action: "saveClient", id, version: 2 };
  for (let i = 0; i < 2; i++) assert.equal((await staff(save)).status, 200);
  assert.equal(
    env.sql.prepare("SELECT count(*) AS n FROM salon_clients").get().n,
    1,
  );
  const move = {
    action: "move",
    date,
    time: "13:30",
    artist: "Jesse",
    id,
    version: 2,
  };
  assert.equal((await staff({ ...move, artist: "Sarah" })).status, 400);
  assert.equal((await staff(move)).status, 200);
  const latest = await lookup();
  assert.equal(latest.time, move.time);
  assert.equal(latest.assignedArtist, move.artist);
  const cancel = { action: "cancel", token: body.token, version: 2 };
  assert.equal((await send(cancel)).status, 409);
  assert.equal((await send({ ...cancel, version: 3 })).status, 200);
  assert.equal((await lookup()).status, "Cancelled");
  assert.equal((await snapshot())[0].status, "Cancelled");
  assert.equal((await staff({ ...action, version: 4 })).status, 400);
});

test("Staff reserve and release existing bookings without exposing guest details", async () => {
  const { send, staff, body, snapshot } = demo();
  const block = {
    action: "block",
    date,
    time: "10:00",
    endTime: "12:00",
    artist: "Lily",
  };
  assert.equal((await staff(block)).status, 200);
  assert.equal((await send(body)).status, 409);
  assert.equal((await staff(block)).status, 409);
  const [v] = await snapshot();
  assert.equal(
    (
      await staff({
        action: "status",
        status: "Cancelled",
        id: v.id,
        version: 1,
      })
    ).status,
    200,
  );
  assert.equal((await send(body)).status, 201);
  const [pending] = await snapshot();
  assert.equal(
    (
      await staff({
        action: "status",
        status: "Declined",
        id: pending.id,
        version: 1,
      })
    ).status,
    200,
  );
  assert.equal(
    (await send({ ...body, token: crypto.randomUUID() })).status,
    201,
  );
});

test("Invalid dates, mismatched specialties, missing consent, spam and invalid files fail closed", async () => {
  const { send, body, snapshot } = demo();
  for (const patch of [
    { date: "2020-01-01" },
    { time: "02:00" },
    { artist: "Unknown" },
    { service: "Blowouts" },
    { phone: "1234" },
    { consent: false },
    { name: "" },
    { photo: "data:text/html,Hi" },
    { website: "bot" },
    { service: "Other" },
  ])
    assert.ok([400, 409].includes((await send({ ...body, ...patch })).status));
  assert.equal((await snapshot()).length, 0);
});

test("A request for the owner reaches the desk, respects blocks and never enters the automatic rotation", async () => {
  const { send, staff, snapshot, body } = demo();
  const artist = "Randi-Jo";
  for (const { items } of services)
    for (const { name: service } of items) {
      assert.equal(
        artistsFor(service).filter((p) => p.name === artist).length,
        1,
      );
      const query = { action: "times", service, date, artist };
      const direct = await (await send(query)).json();
      assert.ok(
        direct.slots.length &&
          direct.slots.every((s) => s.assignedArtist === artist),
      );
      const auto = await (await send({ ...query, artist: "" })).json();
      assert.ok(auto.slots.every((s) => s.assignedArtist !== artist));
    }
  assert.equal(
    (
      await staff({
        action: "block",
        date,
        time: "10:00",
        endTime: "11:00",
        artist,
      })
    ).status,
    200,
  );
  assert.equal((await send({ ...body, artist })).status, 409);
  const r = await send({ ...body, artist, time: "11:00" });
  assert.equal(r.status, 201);
  const receipt = await r.json();
  assert.equal(receipt.status, "Pending");
  assert.equal(receipt.assignedArtist, artist);
  const row = (await snapshot()).find((v) => v.id === receipt.id);
  assert.equal(row.assignedArtist, artist);
  assert.equal(row.design, body.design);
  assert.equal(
    (
      await staff({
        action: "status",
        id: row.id,
        version: 1,
        status: "Confirmed",
      })
    ).status,
    200,
  );
  assert.equal(
    (
      await send({
        ...body,
        artist,
        time: "11:30",
        token: crypto.randomUUID(),
        phone: "2395550182",
      })
    ).status,
    409,
  );
});
