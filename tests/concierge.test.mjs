import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { once } from "node:events";
import { concierge } from "../scripts/concierge.mjs";
import { sitesOrigin } from "../src/salon/host.js";
import { canAskForAdvice, askForAdvice } from "../src/salon/askProfiles.js";

const origin = "https://salon.example";
const key = "fixture-only";
const style = {
  service: "Cuts & Styling",
  cut: "French bob",
  color: "Copper",
  nails: "",
  pedicure: "",
  advice: "A copper French bob softens the line at your jaw.",
};
const mock = (data) =>
  Response.json({
    status: "completed",
    output: [
      {
        type: "message",
        content: [{ type: "output_text", text: JSON.stringify(data) }],
      },
    ],
  });
async function serve(t, options = {}) {
  const app = express();
  const env = { OPEN_AI_API: key, SITE_ORIGIN: origin, ...options.env };
  const requests = [];
  app.use(
    "/api/concierge",
    concierge({
      env,
      now: options.now,
      request: async (url, init) => {
        requests.push({ url, init });
        return options.answer ? options.answer() : mock(style);
      },
    }),
  );
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  const http = globalThis.fetch;
  const send = (body, site = origin) =>
    http("http://127.0.0.1:" + server.address().port + "/api/concierge", {
      method: "POST",
      headers: { "Content-Type": "application/json", origin: site },
      body: typeof body === "string" ? body : JSON.stringify(body),
    });
  return {
    send,
    requests,
    url: "http://127.0.0.1:" + server.address().port + "/api/concierge",
  };
}
test("The published salon can call public AI across hosts without credentials", async (t) => {
  const { url, send, requests } = await serve(t);
  const preflight = await fetch(url, {
    method: "OPTIONS",
    headers: {
      origin: sitesOrigin,
      "access-control-request-method": "POST",
      "access-control-request-headers": "content-type",
    },
  });
  assert.equal(preflight.status, 204);
  assert.equal(
    preflight.headers.get("access-control-allow-origin"),
    sitesOrigin,
  );
  assert.equal(preflight.headers.get("access-control-allow-credentials"), null);
  const response = await send({ question: "A short cut?" }, sitesOrigin);
  assert.equal(response.status, 200);
  assert.equal(
    response.headers.get("access-control-allow-origin"),
    sitesOrigin,
  );
  const unrelated = await send(
    { question: "A short cut?" },
    sitesOrigin + ".example",
  );
  assert.equal(unrelated.status, 403);
  assert.equal(unrelated.headers.get("access-control-allow-origin"), null);
  assert.equal(requests.length, 1);
});
test("Ask Profiles keeps the key and salon records server-side and uses an actual designer link", async (t) => {
  const { send, requests } = await serve(t);
  t.mock.method(globalThis, "fetch", (url, init) => {
    assert.equal(url, "/api/concierge");
    const body = JSON.parse(init.body);
    assert.equal(body.selection.artist, undefined);
    return send({
      ...body,
      selection: { ...body.selection, notes: "private", nails: "unknown" },
      client: "private",
    });
  });
  const step = await askForAdvice("Something short and warm", {
    artist: "Jesse",
    service: "Cuts & Styling",
    notes: "private",
  });
  assert.equal(step.advice, style.advice);
  assert.match(step.design, /^\/hair-designer\?cut=1&color=Copper/);
  assert.equal(step.state.artist, "");
  const [{ url, init }] = requests;
  assert.equal(url, "https://api.openai.com/v1/responses");
  assert.equal(init.headers.Authorization, "Bearer " + key);
  assert.doesNotMatch(init.body, /private|Jesse|fixture-only/);
  const body = JSON.parse(init.body);
  assert.equal(body.store, false);
  assert.equal(body.tools, undefined);
  assert.equal(body.text.format.strict, true);
  assert.equal(body.max_output_tokens, 240);
  assert.deepEqual(JSON.parse(body.input).selected, {
    service: "Cuts & Styling",
  });
});
test("AI nail and pedicure tips preserve authentic artist eligibility and finishes", async (t) => {
  let result = {
    ...style,
    service: "Custom Nail Art",
    nails: "Pink French",
    advice: "Try a Pink French finish.",
  };
  const { send } = await serve(t, { answer: () => mock(result) });
  t.mock.method(globalThis, "fetch", (_, init) => send(init.body));
  const nails = await askForAdvice("A bridal manicure with Lily", {});
  assert.match(nails.design, /look=blush&artist=lily/);
  assert.equal(nails.state.cut, undefined);
  result = {
    ...style,
    service: "Pedicures",
    pedicure: "Sheer pink",
    advice: "Try Sheer pink.",
  };
  const pedi = await askForAdvice("How about my toes?", nails.state);
  assert.equal(pedi.state.artist, "Lily");
  assert.equal(pedi.state.notes, "Sheer pink");
  assert.equal(pedi.design, "");
});
test("Local questions and sensitive inputs avoid upstream calls", async (t) => {
  const { send, requests } = await serve(t);
  for (const q of [
    "book a pedi tomorrow",
    "what are your hours?",
    "cost of a fill",
    "a@example.com",
    "(239) 555-0199",
  ])
    assert.equal(canAskForAdvice(q), false);
  assert.equal(canAskForAdvice("What looks good with a navy dress?"), true);
  for (const question of [
    "",
    "x".repeat(181),
    123,
    "a@example.com",
    "(239) 555-0199",
    "sk-fakefakefake",
  ]) {
    assert.ok([400, 422].includes((await send({ question })).status));
  }
  assert.equal(
    (await send({ question: "look" }, "https://other.example")).status,
    403,
  );
  assert.equal((await send("bad-json")).status, 400);
  assert.equal((await send({ question: "x".repeat(4000) })).status, 413);
  assert.equal(requests.length, 0);
});
test("Limits apply per minute and per day. An absent key disables generation.", async (t) => {
  let time = 0;
  const { send, requests } = await serve(t, {
    now: () => time,
    env: { ASK_PROFILES_DAILY_LIMIT: "7" },
  });
  const q = { question: "Suggest a bob" };
  for (let i = 0; i < 6; i++) assert.equal((await send(q)).status, 200);
  assert.equal((await send(q)).status, 429);
  time += 60000;
  assert.equal((await send(q)).status, 200);
  time += 60000;
  assert.equal((await send(q)).status, 429);
  assert.equal(requests.length, 7);
  time += 86400000;
  assert.equal((await send(q)).status, 200);
  const off = await serve(t, { env: { OPEN_AI_API: "" } });
  assert.equal((await off.send(q)).status, 503);
  assert.equal(off.requests.length, 0);
});
test("Unsafe replies and provider failures are discarded without leaking errors", async (t) => {
  const cases = [
    () => mock({ ...style, service: "unlisted" }),
    () => mock({ ...style, advice: "You're booked for tomorrow." }),
    () => mock({ ...style, advice: "Try https://example.com" }),
    () => new Response("private provider message", { status: 401 }),
    () => {
      throw new Error("private");
    },
    () => Response.json({ status: "incomplete", output: [] }),
  ];
  const { send } = await serve(t, { answer: () => cases.shift()() });
  while (cases.length) {
    const res = await send({ question: "Suggest a look" });
    assert.equal(res.status, 502);
    assert.equal(res.headers.get("cache-control"), "no-store");
    assert.equal(await res.text(), "Bad Gateway");
  }
});
test("Zaya receives only a validated studio, language and recognized style details", async (t) => {
  const { send, requests } = await serve(t);
  const question = "¿Qué peinado me recomiendas para una boda?";
  const response = await send({
    question,
    page: "/hair-designer",
    language: "es",
    selection: { color: "Copper", notes: "personal", artist: "Jesse" },
  });
  assert.equal(response.status, 200);
  const payload = JSON.parse(requests[0].init.body);
  assert.match(payload.instructions, /Zaya/);
  assert.match(payload.instructions, /girl’s girl/);
  assert.equal(payload.store, false);
  assert.deepEqual(JSON.parse(payload.input), {
    question,
    selected: { color: "Copper" },
    studio: "/hair-designer",
    language: "es",
  });
  assert.equal((await send({ question: "Meu nome é Ana" })).status, 422);
  assert.equal(requests.length, 1);
});
