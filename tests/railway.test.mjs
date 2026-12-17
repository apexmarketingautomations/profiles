import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { app } from "../scripts/railway-server.mjs";
import { sitesOrigin } from "../src/salon/host.js";

let server, base;
before(async () => {
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  base = "http://127.0.0.1:" + server.address().port;
});
after(() => server.close());

test("Railway serves the studio pages, guest demo and seekable video", async () => {
  assert.equal(await (await fetch(base + "/healthz")).text(), "ok");
  for (const route of [
    "/",
    "/hair-designer",
    "/nail-designer",
    "/book",
    "/pilot",
    "/prices",
    "/feedback",
    "/checkout",
    "/privacy",
    "/sms-terms",
    "/text-options",
  ]) {
    const response = await fetch(base + route);
    assert.equal(response.status, 200);
    assert.ok((await response.text()).includes('data-route="' + route + '"'));
  }
  for (const file of [
    "sms-options-mockup.png",
    "sms-appointments-mockup.png",
  ]) {
    const proof = await fetch(base + "/" + file);
    assert.equal(proof.headers.get("content-type"), "image/png");
  }
  const clip = await fetch(base + "/salon/fuchsia-wave.mp4", {
    headers: { Range: "bytes=0-15" },
  });
  assert.equal(clip.status, 206);
  assert.equal((await clip.arrayBuffer()).byteLength, 16);
});

test("Railway sends staff links to the authenticated origin", async () => {
  for (const path of [
    "/back-office/",
    "/back-office/?reviews=1",
    "/back-office/?pricing=1",
    "/back-office/?gallery=1",
    "/back-office/?stripe=1",
    "/back-office/?calendar=1",
    "/back-office?studio=1",
    "/signin-with-chatgpt?return_to=%2Fback-office%2F",
    "/signout-with-chatgpt",
  ]) {
    const response = await fetch(base + path, { redirect: "manual" });
    assert.equal(response.status, 302);
    assert.equal(response.headers.get("location"), sitesOrigin + path);
    assert.equal(response.headers.get("cache-control"), "no-store");
  }
});

test("Railway exposes only client files and never accepts staff identity headers", async () => {
  for (const path of [
    "/api/office",
    "/api/office/texts",
    "/api/office/gallery",
    "/api/office/stripe",
    "/api/telnyx",
    "/api/pilot",
    "/.openai/hosting.json",
    "/server/index.js",
    "/missing",
  ]) {
    const response = await fetch(base + path, {
      headers: { "oai-authenticated-user-email": "test@example.org" },
    });
    assert.equal(response.status, 404);
  }
});
