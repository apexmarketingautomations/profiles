import { fixture } from "./office-fixture.mjs";
import worker from "../worker/index.js";
import test from "node:test";
import assert from "node:assert/strict";
import QRCode from "qrcode";
import jsQR from "jsqr";
import {
  discountTotals,
  redemptionReport,
  redemptionCSV,
} from "../src/salon/discounts.js";

const origin = "https://salon.test";
const service = "Manicures";
const price = { action: "savePrice", service, cents: 4567, version: 0 };
function situation() {
  const env = fixture();
  const send = (data) =>
    worker.fetch(
      new Request(origin + "/api/office", {
        method: data ? "POST" : "GET",
        headers: {
          origin,
          "content-type": "application/json",
          "oai-authenticated-user-id": "abc",
          "oai-authenticated-user-email": env.SALON_STAFF_EMAILS,
        },
        body: JSON.stringify(data),
      }),
      env,
    );
  const read = async (data) => (await send(data)).json();
  return { env, send, read };
}

test("Only managers save valid prices and concurrent changes do not overwrite each other", async () => {
  const { env, read, send } = situation();
  assert.deepEqual((await read()).prices, []);
  for (const change of [
    { service: "misc" },
    { version: -1 },
    { cents: 0 },
    { cents: 4.99 },
    { cents: 1000001 },
  ])
    assert.equal((await send({ ...price, ...change })).status, 400);
  assert.equal((await send(price)).status, 200);
  assert.equal((await send(price)).status, 409);
  const edit = { ...price, cents: 7890, version: 1 };
  assert.equal((await send(edit)).status, 200);
  assert.equal((await send(edit)).status, 409);
  env.SALON_DESK_EMAILS = env.SALON_STAFF_EMAILS.toUpperCase();
  assert.equal((await send({ ...price, version: 2 })).status, 403);
  const snapshot = await read();
  assert.equal(snapshot.canPrice, false);
  assert.equal(snapshot.prices[0].cents, 7890);
});

function scan(code) {
  const url = origin + "/back-office/#pass=" + code;
  const { modules } = QRCode.create(url);
  const side = (modules.size + 8) * 6;
  const raster = new Uint8ClampedArray(side * side * 4).fill(255);
  for (let y = 0; y < modules.size * 6; y++)
    for (let x = 0; x < modules.size * 6; x++) {
      const idx = ((y + 24) * side + x + 24) * 4;
      if (modules.get(Math.floor(y / 6), Math.floor(x / 6)))
        raster.fill(0, idx, idx + 3);
    }
  const result = jsQR(raster, side, side);
  assert.equal(result.data, url);
  return result.data.split("#pass=")[1];
}

test("Real QR round trip, repeated checks, competing cashiers, historical totals and private exports", async () => {
  const { send, read } = situation();
  const { id } = await read({
    action: "client",
    name: "Example Customer",
    contact: "private@example.test",
    notes: "",
  });
  const { code } = await read({
    action: "issue",
    client: id,
    title: "Welcome",
    service,
    amount: 15,
    kind: "percent",
    expires: "2099-12-30",
  });
  assert.equal(scan(code), code);
  for (let i = 0; i < 2; i++)
    assert.equal((await send({ action: "verify", code })).status, 200);
  assert.equal((await read()).passes[0].state, "active");
  assert.equal((await send(price)).status, 200);
  const redeem = {
    action: "redeem",
    code,
    version: 1,
    service,
    subtotal: price.cents,
    saved: 4000,
  };
  for (const subtotal of [0, null, 1.1, "100", 1000001])
    assert.equal((await send({ ...redeem, subtotal })).status, 400);
  assert.equal((await send({ ...redeem, service: "Pedicures" })).status, 409);
  const a = await Promise.all([send(redeem), send(redeem)]);
  assert.deepEqual(a.map((r) => r.status).sort(), [200, 409]);
  assert.equal((await send({ ...price, version: 1, cents: 100 })).status, 200);
  const { passes, today } = await read();
  assert.deepEqual(passes[0].amounts, {
    subtotal: 4567,
    saved: 685,
    net: 3882,
  });
  const { rows, totals } = redemptionReport(passes, today);
  assert.equal(totals.saved, 685);
  assert.equal(totals.redeemed, 1);
  assert.equal(totals.checks, 2);
  const report = redemptionCSV(rows);
  assert.match(report, /Manicures",45\.67,6\.85,38\.82/);
  for (const value of [code, id, "Example", "private", "Welcome"])
    assert.ok(!report.includes(value));
});

test("All-service offers still require a valid price and dollar savings cannot exceed the subtotal", async () => {
  const { read, send } = situation();
  const { id } = await read({
    action: "client",
    name: "Anonymous",
    contact: "",
    notes: "",
  });
  const { code } = await read({
    action: "issue",
    client: id,
    title: "Customer care",
    service: "All services",
    amount: 50,
    kind: "dollars",
    expires: "2099-12-30",
  });
  const redeem = { action: "redeem", code, version: 1, subtotal: 2001 };
  assert.equal((await send(redeem)).status, 400);
  assert.equal((await send({ ...redeem, service: "Pedicures" })).status, 200);
  const { passes, today } = await read();
  assert.equal(passes[0].redeemed_service, "Pedicures");
  assert.deepEqual(passes[0].amounts, { subtotal: 2001, net: 0, saved: 2001 });
  assert.equal(discountTotals(passes[0], null), null);
  const { totals } = redemptionReport(
    [...passes, { ...passes[0], subtotal: null }],
    today,
  );
  assert.equal(totals.priced, 1);
  assert.equal(totals.redeemed, 2);
});
