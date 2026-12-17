import { deskArtists as artists } from "../src/salon/ledger.js";
import { sitesOrigin } from "../src/salon/host.js";

const encoder = new TextEncoder();
const base64url = (bytes) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
const encoded = (object) => base64url(encoder.encode(JSON.stringify(object)));
const member = async (email) =>
  base64url(
    new Uint8Array(
      await crypto.subtle.digest(
        "SHA-256",
        encoder.encode(email.trim().toLowerCase()),
      ),
    ),
  );
const response = (body, status = 200) =>
  Response.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
const denied = (error, status = 400) => response({ error }, status);

// Only accept the well-known browser push services. Never follow redirects or
// include client/appointment information in a push request or in its URL.
export function pushOrigin(endpoint) {
  if (typeof endpoint !== "string" || endpoint.length > 2048) return null;
  try {
    const u = new URL(endpoint);
    if (
      u.protocol !== "https:" ||
      u.username ||
      u.password ||
      u.port ||
      u.hash ||
      u.href !== endpoint ||
      u.pathname.length < 12
    )
      return null;
    if (
      (u.hostname === "fcm.googleapis.com" &&
        /^\/(?:fcm\/send|wp)\//.test(u.pathname)) ||
      (u.hostname === "updates.push.services.mozilla.com" &&
        /^\/wpush\//.test(u.pathname)) ||
      u.hostname === "web.push.apple.com" ||
      /^[a-z0-9-]+\.notify\.windows\.com$/.test(u.hostname)
    )
      return u.origin;
  } catch {}
  return null;
}

function keys(env) {
  try {
    const jwk = JSON.parse(env.SALON_WEB_PUSH_KEY);
    if (
      jwk.kty !== "EC" ||
      jwk.crv !== "P-256" ||
      ![jwk.x, jwk.y, jwk.d].every(
        (s) => typeof s === "string" && /^[A-Za-z0-9_-]{43}$/.test(s),
      )
    )
      return null;
    const bytes = (s) =>
      Uint8Array.from(
        atob(s.replaceAll("-", "+").replaceAll("_", "/") + "="),
        (c) => c.charCodeAt(0),
      );
    return { jwk, publicKey: base64url([4, ...bytes(jwk.x), ...bytes(jwk.y)]) };
  } catch {
    return null;
  }
}

export async function alertSettings(req, env, email) {
  const db = env.DB;
  if (req.method === "GET")
    return response({ publicKey: keys(env)?.publicKey || null });
  if (
    req.method !== "POST" ||
    req.headers.get("origin") !== new URL(req.url).origin ||
    req.headers.get("content-type") !== "application/json"
  )
    return denied("Request rejected.", 403);
  if (Number(req.headers.get("content-length")) > 4000)
    return denied("Invalid subscription.");
  const input = await req.json().catch(() => null);
  if (!pushOrigin(input?.endpoint))
    return denied(
      "This browser’s push service is not supported. Use the calendar inbox.",
    );
  const { endpoint, action, artist } = input;
  const owner = await member(email);
  const read = () =>
    db
      .prepare(
        "SELECT artist,result,last_attempt FROM salon_alert_devices WHERE endpoint=? AND owner=?",
      )
      .bind(endpoint, owner)
      .first();
  if (action === "status")
    return response({ subscription: (await read()) || null });
  if (action === "remove") {
    await db
      .prepare("DELETE FROM salon_alert_devices WHERE endpoint=? AND owner=?")
      .bind(endpoint, owner)
      .run();
    return response({ subscription: null });
  }
  if (
    action !== "enable" ||
    !artists.includes(artist) ||
    !keys(env) ||
    input.consent !== true
  )
    return denied("Select one artist and allow notifications on this device.");
  const result = await db
    .prepare(
      "INSERT INTO salon_alert_devices(endpoint,owner,artist,updated) SELECT ?,?,?,? WHERE (SELECT count(*) FROM salon_alert_devices WHERE artist=? AND endpoint!=?)<10 " +
        "ON CONFLICT(endpoint) DO UPDATE SET artist=excluded.artist,updated=excluded.updated,last_attempt=NULL,result=NULL WHERE owner=excluded.owner",
    )
    .bind(endpoint, owner, artist, new Date().toISOString(), artist, endpoint)
    .run();
  if (!result.meta.changes)
    return denied(
      "The device is linked to another account or this artist’s device limit is reached.",
      409,
    );
  return response({ subscription: await read() });
}

async function dispatch(db, device, key, publicKey) {
  const { endpoint, owner, artist, updated } = device;
  const audience = pushOrigin(endpoint);
  if (!audience) return;
  const now = new Date();
  const payload =
    encoded({ typ: "JWT", alg: "ES256" }) +
    "." +
    encoded({
      aud: audience,
      exp: Math.floor(+now / 1000) + 3600,
      sub: sitesOrigin + "/back-office/",
    });
  const signed = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    key,
    encoder.encode(payload),
  );
  const jwt = payload + "." + base64url(new Uint8Array(signed));
  // RFC 8030 permits a no-payload wake-up. The service worker displays only
  // generic text and opens the signed-in calendar on an explicit click.
  const r = await fetch(endpoint, {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(6000),
    headers: {
      Authorization: "vapid t=" + jwt + ", k=" + publicKey,
      TTL: "3600",
      Urgency: "normal",
    },
    body: new Uint8Array(0),
  }).catch(() => null);
  const where = " WHERE endpoint=? AND owner=? AND artist=? AND updated=?";
  const args = [endpoint, owner, artist, updated];
  if ([404, 410].includes(r?.status))
    await db
      .prepare("DELETE FROM salon_alert_devices" + where)
      .bind(...args)
      .run();
  else
    await db
      .prepare(
        "UPDATE salon_alert_devices SET result=?, last_attempt=?" + where,
      )
      .bind(
        r?.ok ? "Accepted by browser service" : "Delivery failed",
        now.toISOString(),
        ...args,
      )
      .run();
}

export async function notifyArtist(env, artist) {
  const config = keys(env);
  if (!config || !artists.includes(artist)) return;
  const { results } = await env.DB.prepare(
    "SELECT endpoint,owner,artist,updated FROM salon_alert_devices WHERE artist=? LIMIT 10",
  )
    .bind(artist)
    .all();
  if (!results.length) return;
  const authorized = await Promise.all(
    (env.SALON_STAFF_EMAILS || "")
      .split(",")
      .filter((s) => s.trim())
      .map(member),
  );
  const key = await crypto.subtle.importKey(
    "jwk",
    config.jwk,
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"],
  );
  await Promise.allSettled(
    results
      .filter((d) => authorized.includes(d.owner))
      .map((d) => dispatch(env.DB, d, key, config.publicKey)),
  );
}
