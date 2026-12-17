import Stripe from "stripe";
import { sitesOrigin } from "../src/salon/host.js";
import { check } from "../src/salon/ledger.js";

const url = sitesOrigin + "/api/pilot/stripe";
const events = [
  "checkout.session.completed",
  "checkout.session.async_payment_succeeded",
  "checkout.session.async_payment_failed",
  "checkout.session.expired",
  "charge.refunded",
];
const restricted = (value) =>
  typeof value === "string" && /^rk_test_[a-zA-Z0-9]{16,220}$/.test(value);
const external = (env) =>
  !!(env.STRIPE_TEST_KEY || env.STRIPE_TEST_WEBHOOK_SECRET);
export const stripeEnabled = (env) =>
  /^(sk|rk)_test_/.test(env.STRIPE_TEST_KEY || "") &&
  !!env.STRIPE_TEST_WEBHOOK_SECRET;

function client(key) {
  return new Stripe(key, {
    apiVersion: "2026-11-18.endive",
    httpClient: Stripe.createFetchHttpClient(),
    maxNetworkRetries: 1,
    timeout: 8000,
  });
}
export function gateway(env) {
  check(stripeEnabled(env), "Stripe sandbox is disconnected.");
  return client(env.STRIPE_TEST_KEY);
}

const response = (value, status = 200) =>
  Response.json(value, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
      "X-Content-Type-Options": "nosniff",
    },
  });
const fail = (error, status = 400) => response({ error }, status);
const conflict = () => fail("Settings changed. Refresh and try again.", 409);
const rowFor = (db) =>
  db.prepare("SELECT * FROM salon_stripe_sandbox WHERE id=?").bind(1).first();
const utf = new TextEncoder();
const encode = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const decode = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
const algorithm = (iv) => ({
  name: "AES-GCM",
  iv,
  additionalData: utf.encode("profiles:stripe:test:v1:" + url),
});
async function vaultKey(env) {
  const raw = decode(env.SALON_STRIPE_VAULT_KEY);
  if (raw.length !== 32) throw Error("Missing server key");
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
}
async function seal(key, credentials) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(
    algorithm(iv),
    key,
    utf.encode(JSON.stringify(credentials)),
  );
  return encode(iv) + "." + encode(data);
}
async function open(key, row) {
  const [iv, data] = row.vault.split(".");
  const raw = await crypto.subtle.decrypt(
    algorithm(decode(iv)),
    key,
    decode(data),
  );
  const config = JSON.parse(new TextDecoder().decode(raw));
  if (!restricted(config.key) || !config.secret?.startsWith("whsec_"))
    throw Error("Invalid test configuration");
  return config;
}

// A missing or unreadable sandbox never disables the salon calendar.
// Continue processing signed events when new sessions have been paused.
export async function sandboxEnv(env, existing = false) {
  if (external(env) || !env.SALON_STRIPE_VAULT_KEY) return env;
  try {
    const row = await rowFor(env.DB);
    if (!row || (!existing && (!row.verified || row.paused))) return env;
    const { key, secret } = await open(await vaultKey(env), row);
    return { ...env, STRIPE_TEST_KEY: key, STRIPE_TEST_WEBHOOK_SECRET: secret };
  } catch {
    return env;
  }
}

// Called only after the SDK has verified Stripe's signature and test mode.
export async function verifyProbe(env, event) {
  const s = event.data.object;
  if (
    event.type !== "checkout.session.expired" ||
    s.metadata?.purpose !== "profiles_setup"
  )
    return false;
  if (
    event.livemode === false &&
    s.livemode === false &&
    s.status === "expired" &&
    s.payment_status === "unpaid" &&
    s.currency === "usd" &&
    s.amount_total === 100 &&
    typeof s.id === "string" &&
    s.id.startsWith("cs_test_") &&
    env.SALON_STRIPE_VAULT_KEY
  ) {
    await env.DB.prepare(
      "UPDATE salon_stripe_sandbox SET verified=? WHERE id=1 AND probe=? AND verified IS NULL",
    )
      .bind(new Date().toISOString(), s.id)
      .run();
  }
  return true;
}

function summary(row, config) {
  return response({
    state: !row
      ? "empty"
      : row.paused
        ? "paused"
        : row.verified
          ? "ready"
          : "verifying",
    revision: row?.revision ?? 0,
    accountSuffix: config?.account.slice(-5),
    verified: row?.verified,
  });
}

async function saveConnection(env, body, row, previous, key) {
  if (!restricted(body.key))
    return fail("Use a restricted sandbox key beginning with rk_test_.");
  const account = previous?.account || body.account;
  if (typeof account !== "string" || !/^acct_[a-zA-Z0-9]{8,50}$/.test(account))
    return fail("Enter the Profiles sandbox account ID.");
  const stripe = client(body.key);
  let stage =
    "Read the current Stripe account. Check the restricted key and account read permission.";
  try {
    const current = await stripe.accounts.retrieveCurrent();
    if (current.id !== account)
      return fail(
        "This key belongs to a different Stripe account. Select Profiles and try again.",
      );
    stage =
      "Create and read test sessions. Check Checkout Sessions write access.";
    const suffix = Array.from(crypto.getRandomValues(new Uint8Array(8)), (n) =>
      String.fromCharCode(97 + (n % 26)),
    ).join("");
    // This test session is never returned to a browser. Its expiration is our delivery test.
    const session = await stripe.checkout.sessions.create(
      {
        mode: "payment",
        integration_identifier: "profiles_setup_" + suffix,
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: "usd",
              unit_amount: 100,
              product_data: { name: "Profiles Downtown · Connection check" },
            },
          },
        ],
        metadata: { purpose: "profiles_setup" },
        success_url: sitesOrigin + "/back-office/?stripe=1",
        cancel_url: sitesOrigin + "/back-office/?stripe=1",
      },
      { idempotencyKey: "profiles-probe-" + crypto.randomUUID() },
    );
    if (session.livemode !== false || !session.id?.startsWith("cs_test_"))
      return fail("Stripe did not return a test session.", 502);
    const probe = await stripe.checkout.sessions.retrieve(session.id);
    if (
      probe.id !== session.id ||
      probe.livemode !== false ||
      probe.amount_total !== 100 ||
      probe.currency !== "usd" ||
      probe.status !== "open"
    )
      return fail("Couldn’t verify the test checkout.", 502);
    let secret = previous?.secret;
    if (!previous) {
      stage =
        "Register the Stripe webhook. Check Webhook Endpoints write access.";
      const endpoint = await stripe.webhookEndpoints.create(
        {
          url,
          enabled_events: events,
          description: "Profiles Downtown · sandbox checkout",
        },
        { idempotencyKey: "profiles-sandbox-v1-" + account },
      );
      if (
        endpoint.livemode !== false ||
        endpoint.url !== url ||
        endpoint.status !== "enabled" ||
        !endpoint.secret?.startsWith("whsec_")
      )
        return fail("Stripe did not confirm the sandbox webhook.", 502);
      secret = endpoint.secret;
    }
    stage = "Save encrypted settings. Retry with the same account.";
    const vault = await seal(key, { account, key: body.key, secret });
    const saved = row
      ? await env.DB.prepare(
          "UPDATE salon_stripe_sandbox SET vault=?,probe=?,verified=NULL,revision=revision+1 WHERE id=1 AND revision=?",
        )
          .bind(vault, session.id, row.revision)
          .run()
      : await env.DB.prepare(
          "INSERT OR IGNORE INTO salon_stripe_sandbox(id,vault,probe) VALUES(1,?,?)",
        )
          .bind(vault, session.id)
          .run();
    if (!saved.meta.changes) return conflict();
    stage = "Expire the verification session. Refresh and retry the check.";
    await stripe.checkout.sessions.expire(session.id);
    return summary(await rowFor(env.DB), { account });
  } catch {
    // Never send Stripe request data, error details, or credentials to the browser.
    return fail("Stripe setup could not finish this step. " + stage, 502);
  }
}

export async function stripeSettings(req, env) {
  const { origin } = new URL(req.url);
  if (origin !== sitesOrigin)
    return fail("Open settings on the staff site.", 403);
  if (
    req.method !== "GET" &&
    (req.method !== "POST" ||
      req.headers.get("origin") !== origin ||
      req.headers.get("content-type") !== "application/json")
  )
    return fail("Request rejected.", 403);
  if (external(env))
    return req.method === "GET"
      ? response({ state: "managed", available: stripeEnabled(env) })
      : fail("Stripe is configured through hosting secrets.", 409);
  if (!env.SALON_STRIPE_VAULT_KEY)
    return fail("Sandbox storage is unavailable.", 503);
  const key = await vaultKey(env);
  const row = await rowFor(env.DB);
  const previous = row ? await open(key, row) : null;
  if (req.method === "GET") return summary(row, previous);
  if (Number(req.headers.get("content-length")) > 1024)
    return fail("Invalid settings.");
  const raw = await req.text();
  if (raw.length > 1024) return fail("Invalid settings.");
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail("Invalid settings.");
  }
  if (!body || body.revision !== (row?.revision ?? 0)) return conflict();
  if (body.action === "connect")
    return saveConnection(env, body, row, previous, key);
  if (!row) return fail("Connect your sandbox first.");
  if (body.action === "recheck")
    return saveConnection(env, { key: previous.key }, row, previous, key);
  if (body.action !== "pause" && body.action !== "resume")
    return fail("Invalid settings.");
  const saved = await env.DB.prepare(
    "UPDATE salon_stripe_sandbox SET paused=?,revision=revision+1 WHERE id=1 AND revision=?",
  )
    .bind(body.action === "pause" ? 1 : 0, row.revision)
    .run();
  return saved.meta.changes
    ? summary(await rowFor(env.DB), previous)
    : conflict();
}
