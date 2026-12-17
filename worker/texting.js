import {
  inspectTelnyx,
  handleTelnyx,
  addHelp,
  telnyxSend,
  preference,
  recipientHash,
} from "./telnyx.js";
import { railwayOrigin } from "../src/salon/host.js";
import { deskArtists as artists } from "../src/salon/ledger.js";
import { prettyDay, prettyTime } from "../src/salon/schedule.js";
import { contact } from "../src/salon/data.js";

const result = (body, status = 200) =>
  Response.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
const fail = (error, status = 400) => result({ error }, status);
const utf = new TextEncoder();
const base64 = (bytes) => btoa(String.fromCharCode(...bytes));
const decode = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const validLine = (n) => typeof n === "string" && /^\+[1-9]\d{7,14}$/.test(n);
const validKey = (s) => typeof s === "string" && /^[\x21-\x7e]{5,512}$/.test(s);
const record = (db) =>
  db.prepare("SELECT * FROM salon_text_settings WHERE id=?").bind(1).first();

async function vaultKey(env) {
  return crypto.subtle.importKey(
    "raw",
    decode(env.SALON_TEXT_KEY),
    "AES-GCM",
    false,
    ["encrypt", "decrypt"],
  );
}
async function seal(env, config) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const bytes = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await vaultKey(env),
    utf.encode(JSON.stringify(config)),
  );
  return base64(iv) + "." + base64(new Uint8Array(bytes));
}
async function unseal(env, row) {
  if (!row?.vault) return { routes: {} };
  const [iv, cipher] = row.vault.split(".");
  const bytes = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: decode(iv) },
    await vaultKey(env),
    decode(cipher),
  );
  return JSON.parse(new TextDecoder().decode(bytes));
}
async function sendblue(config, path, payload) {
  const r = await fetch("https://api.sendblue.com/api/" + path, {
    method: payload ? "POST" : "GET",
    redirect: "error",
    signal: AbortSignal.timeout(9000),
    headers: {
      "sb-api-key-id": config.keyId,
      "sb-api-secret-key": config.secret,
      "content-type": "application/json",
    },
    body: payload ? JSON.stringify(payload) : undefined,
  });
  return { status: r.status, ok: r.ok, body: await r.json().catch(() => null) };
}
async function readLines(config) {
  const response = await sendblue(config, "lines");
  if (!response.ok) return null;
  const lines =
    response.body?.numbers ??
    response.body?.lines ??
    response.body?.data ??
    response.body;
  if (!Array.isArray(lines)) return null;
  return [
    ...new Set(
      lines
        .map((x) =>
          typeof x === "string" ? x : (x?.number ?? x?.phone_number),
        )
        .filter(validLine),
    ),
  ];
}

export async function textWebhook(req, env) {
  if (
    req.method !== "POST" ||
    !env.SALON_TEXT_KEY ||
    !req.headers.has("telnyx-signature-ed25519")
  )
    return fail("Signature required.", 401);
  const config = await unseal(env, await record(env.DB));
  if (config.provider !== "telnyx") return fail("Unavailable.", 404);
  return handleTelnyx(req, env, config);
}
async function inspect(config) {
  return inspectTelnyx(config).catch(() => ({
    error: "Telnyx could not be reached. Check the connection and retry.",
  }));
}

export async function textSettings(req, env) {
  const db = env.DB;
  if (!env.SALON_TEXT_KEY)
    return fail(
      "Texting setup is unavailable until the server key is configured.",
      503,
    );
  const row = await record(db);
  const revision = row?.revision || 0;
  const current = await unseal(env, row);
  const telnyx = current.provider === "telnyx";
  const connected = telnyx || !!current.keyId;
  if (req.method === "GET") {
    const { results } = await db
      .prepare(
        "SELECT substr(appointment,1,8) AS reference,recipient,event,attempted,state FROM salon_text_log ORDER BY attempted DESC LIMIT ?",
      )
      .bind(25)
      .all();
    return result({
      revision,
      connected,
      provider: connected ? (telnyx ? "telnyx" : "sendblue") : null,
      verified: !!current.verified,
      ready: !!current.ready,
      helpConfigured: !!current.helpConfigured,
      canAddHelp: !!current.canAddHelp,
      reviews: !!row?.reviews,
      offers: !!row?.offers,
      lines: current.lines || [],
      from: current.from || "",
      routes: current.routes,
      guests: !!row?.guests,
      staff: !!row?.staff,
      history: results,
    });
  }
  if (
    req.method !== "POST" ||
    req.headers.get("origin") !== new URL(req.url).origin ||
    req.headers.get("content-type") !== "application/json"
  )
    return fail("Request rejected.", 403);
  const raw = await req.text();
  if (raw.length > 6000) return fail("Check the settings.");
  let b;
  try {
    b = JSON.parse(raw);
  } catch {
    return fail("Invalid request.");
  }
  if (!b || b.revision !== revision)
    return fail("Settings changed. Refresh to review.", 409);
  if (b.action === "stop") {
    if (typeof b.number !== "string" || !/^\+1[2-9]\d{9}$/.test(b.number))
      return fail("Enter the US mobile number with +1.");
    await preference(env, b.number, true, Date.now());
    return result({ ok: true });
  }
  let reviews = false,
    offers = false;
  let config = current,
    guests = false,
    staff = false;
  if (b.action === "connect" && connected)
    return fail("Disconnect the current account first.");
  if (b.action === "connect" && b.provider === "telnyx") {
    if (
      !validKey(b.secret) ||
      !validKey(b.publicKey) ||
      !validLine(b.from) ||
      !/^\+18(00|33|44|55|66|77|88)\d{7}$/.test(b.from)
    )
      return fail("Enter both Telnyx keys and a US toll-free number with +1.");
    const candidate = {
      provider: "telnyx",
      secret: b.secret,
      publicKey: b.publicKey,
      from: b.from,
      lines: [b.from],
      routes: {},
    };
    const checked = await inspect(candidate);
    if (checked.error) return fail(checked.error);
    config = { ...candidate, ...checked };
  } else if (
    b.action === "connect" &&
    (!b.provider || b.provider === "sendblue")
  ) {
    if (!validKey(b.keyId) || !validKey(b.secret))
      return fail("Enter both Sendblue credentials.");
    const candidate = { keyId: b.keyId, secret: b.secret };
    const lines = await readLines(candidate).catch(() => null);
    if (!lines)
      return fail(
        "Could not verify your Sendblue account. Check both credentials and API access.",
      );
    if (!lines.length)
      return fail("No sending line found. Add a line in Sendblue first.");
    config = { ...candidate, lines, from: lines[0], routes: {} };
  } else if (
    b.action === "help" &&
    telnyx &&
    b.dedicated === true &&
    !row.guests &&
    !row.staff &&
    !row.reviews &&
    !row.offers
  ) {
    if (!(await addHelp(current).catch(() => false)))
      return fail(
        "Check your US profile and HELP settings in Telnyx. Existing rules are kept.",
      );
    const checked = await inspect(current);
    if (checked.error || !checked.helpConfigured)
      return fail("Could not verify the HELP response. Recheck it in Telnyx.");
    config = { ...current, ...checked };
  } else if (b.action === "save" && connected) {
    const routes = {};
    for (const artist of artists) {
      const n = b.routes?.[artist];
      if (!n) continue;
      if (
        !validLine(n) ||
        n === b.from ||
        (telnyx && !/^\+1[2-9]\d{9}$/.test(n))
      )
        return fail("Check the number for " + artist + ". Use a country code.");
      routes[artist] = n;
    }
    staff = b.staff === true;
    guests = b.guests === true;
    if (staff && (!Object.keys(routes).length || b.permission !== true))
      return fail("Confirm permission for each staff number first.");
    reviews = telnyx && b.reviews === true;
    offers = telnyx && b.offers === true;
    const active = staff || guests || reviews || offers;
    if (active && b.enable !== true)
      return fail("Confirm activation to enable automatic texts.");
    if (telnyx) {
      if (b.from !== current.from) return fail("Check the connected number.");
      const checked = await inspect(current);
      if (checked.error) return fail(checked.error);
      if (active && (!checked.verified || !checked.ready))
        return fail(
          "Verify the toll-free line and check the enabled US-only profile and v2 webhook in Telnyx.",
        );
      if (active && !checked.helpConfigured)
        return fail(
          "Set a US HELP reply in Telnyx and allow read access to auto-responses first.",
        );
      if (active && b.approved !== true)
        return fail(
          "Confirm carrier approval for the selected programs and keyword setup.",
        );
      config = {
        ...current,
        ...checked,
        routes,
        staffConsent: staff ? new Date().toISOString() : null,
      };
    } else {
      const lines = await readLines(current).catch(() => null);
      if (!lines?.includes(b.from))
        return fail("The sending line could not be verified. Check Sendblue.");
      config = { ...current, from: b.from, routes, lines };
    }
  } else if (b.action === "disconnect") config = null;
  else if (b.action !== "pause" || !connected)
    return fail("Connect a text provider first.");
  const vault = config ? await seal(env, config) : "";
  const update = await db
    .prepare(
      "INSERT INTO salon_text_settings(id,revision,vault,guests,staff,reviews,offers,changed) VALUES(1,1,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET revision=revision+1,vault=excluded.vault,guests=excluded.guests,staff=excluded.staff,reviews=excluded.reviews,offers=excluded.offers,changed=excluded.changed WHERE revision=?",
    )
    .bind(
      vault,
      guests ? 1 : 0,
      staff ? 1 : 0,
      reviews ? 1 : 0,
      offers ? 1 : 0,
      new Date().toISOString(),
      revision,
    )
    .run();
  return update.meta.changes
    ? result({ ok: true })
    : fail("Settings changed. Refresh to review.", 409);
}
async function dispatch(
  env,
  config,
  change,
  recipient,
  number,
  content,
  revision,
  consent,
) {
  const { id, version, event } = change;
  // Claim a specific booking revision only once. Unknown results must be
  // reconciled in the provider dashboard, never retried with a fresh send.
  if (number === config.from) return;
  const hash = await recipientHash(env, number);
  const claimed = await env.DB.prepare(
    "INSERT OR IGNORE INTO salon_text_log(appointment,version,recipient,event,attempted,state) SELECT ?,?,?,?,?,'Sending' WHERE EXISTS(SELECT 1 FROM salon_appointments WHERE id=? AND version=?) AND EXISTS(SELECT 1 FROM salon_text_settings WHERE id=1 AND revision=?) AND NOT EXISTS(SELECT 1 FROM salon_text_preferences WHERE recipient_hash=? AND (stopped=1 OR last_stop>=?))",
  )
    .bind(
      id,
      version,
      recipient,
      event,
      new Date().toISOString(),
      id,
      version,
      revision,
      hash,
      Date.parse(consent) || 0,
    )
    .run();
  if (!claimed.meta.changes) return;
  let state = "Unknown · check Sendblue",
    handle = null;
  try {
    if (config.provider === "telnyx") {
      state = "Unknown · check Telnyx";
      const sent = await telnyxSend(config, number, content);
      state = sent.state;
      if (sent.blocked) await preference(env, number, true, Date.now());
      handle = sent.handle || null;
    } else {
      const r = await sendblue(config, "send-message", {
        number,
        from_number: config.from,
        content,
      });
      const status = String(r.body?.status || "").toUpperCase();
      if (typeof r.body?.message_handle === "string")
        handle = r.body.message_handle.slice(0, 128);
      if (r.status === 429) state = "Rate limited";
      else if (r.body?.error_key === "contact_not_verified")
        state = "Contact needs verification";
      else if (
        (r.status >= 400 && r.status < 500) ||
        r.body?.error_code ||
        ["ERROR", "FAILED", "DECLINED", "REJECTED", "BLOCKED"].includes(status)
      )
        state = "Rejected · check Sendblue";
      else if (r.ok && handle)
        state = ["SENT", "DELIVERED", "QUEUED", "ACCEPTED", "PENDING"].includes(
          status,
        )
          ? status
          : "Accepted";
    }
  } catch {
    /* Do not save provider responses or personal information. */
  }
  await env.DB.prepare(
    "UPDATE salon_text_log SET state=?,handle=? WHERE appointment=? AND version=? AND recipient=?",
  )
    .bind(state, handle, id, version, recipient)
    .run();
}

export async function sendBookingTexts(env, change) {
  if (!env.SALON_TEXT_KEY) return;
  const row = await record(env.DB);
  if (!row?.guests && !row?.staff && !row?.reviews) return;
  const v = await env.DB.prepare(
    "SELECT phone,date,start,artist,status,text_consent,review_consent,sms_form FROM salon_appointments WHERE id=? AND version=?",
  )
    .bind(change.id, change.version)
    .first();
  if (!v || !artists.includes(v.artist)) return;
  const config = await unseal(env, row);
  if (!validLine(config.from)) return;
  const when = prettyDay(v.date) + " at " + prettyTime(v.start) + " ET";
  const jobs = [];
  const artistLine = config.routes[v.artist];
  const send = (to, number, text, consent = config.staffConsent) =>
    dispatch(
      env,
      config,
      change,
      to,
      number,
      "Profiles Downtown: " + text + " Reply STOP to opt out.",
      row.revision,
      consent,
    );
  if (
    row.staff &&
    validLine(artistLine) &&
    ["Requested", "Rescheduled", "Guest cancelled", "Cancelled"].includes(
      change.event,
    )
  ) {
    jobs.push(
      send(
        v.artist,
        artistLine,
        change.event + " - " + when + ". Check the salon calendar.",
      ),
    );
  }
  if (
    row.guests &&
    v.text_consent &&
    (config.provider !== "telnyx" || v.sms_form === "booking-v2") &&
    /^\d{10}$/.test(v.phone) &&
    ["Confirmed", "Rescheduled", "Declined", "Cancelled"].includes(change.event)
  ) {
    const text = {
      Confirmed: "Your appointment is confirmed for " + when + ".",
      Rescheduled:
        "New time - " +
        when +
        ". " +
        (v.status === "Pending" ? "Pending confirmation." : "Confirmed."),
      Declined: "We couldn't confirm your request for " + when + ".",
      Cancelled: "Your appointment for " + when + " was cancelled.",
    }[change.event];
    jobs.push(
      send(
        "Guest",
        "+1" + v.phone,
        text + " Questions? " + contact.phone + ".",
        v.text_consent,
      ),
    );
  }
  if (
    row.reviews &&
    change.event === "Completed" &&
    v.status === "Completed" &&
    v.review_consent &&
    v.sms_form === "booking-v2" &&
    /^\d{10}$/.test(v.phone)
  ) {
    jobs.push(
      send(
        "Guest",
        "+1" + v.phone,
        "Share an honest review or private feedback at " +
          railwayOrigin +
          "/feedback/",
        v.review_consent,
      ),
    );
  }
  await Promise.allSettled(jobs);
}
