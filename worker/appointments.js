import {
  availableStarts,
  artistsFor,
  hoursFor,
  durationFor,
  priceMenu,
  floridaToday,
} from "../src/salon/schedule.js";
import { stripeEnabled, sandboxEnv } from "./stripeSandbox.js";
import { menuCheckout } from "./menuCheckout.js";
import { usPhone, validName } from "../src/salon/chatContact.js";
import { railwayOrigin } from "../src/salon/host.js";
import {
  deskArtists as artists,
  time,
  localMinute,
} from "../src/salon/ledger.js";

const headers = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "X-Content-Type-Options": "nosniff",
};
const reply = (data, status = 200) => Response.json(data, { status, headers });
const fail = (error, code = 400) => reply({ error }, code);
const changed = () =>
  fail("The calendar changed. Refresh and check the new time or status.", 409);
const occupied = "status IN ('Pending','Confirmed','Blocked','Completed')";
const guestFields =
  "id,service,estimate,artist AS assignedArtist,date,start AS time,finish AS endTime,status,version";
const staffFields =
  guestFields +
  ",name,phone,notes,design,created,updated,(photo IS NOT NULL) AS hasPhoto";
const validToken = (s) =>
  typeof s === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    s,
  );
const str = (s, max) =>
  typeof s === "string" && s.length <= max && !s.includes("\0");
const hasTime = (s) =>
  typeof s === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(s);
const digest = async (s) =>
  Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)),
    ),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
const validSelection = (b) =>
  str(b.date, 10) &&
  hoursFor(b.date) &&
  durationFor(b.service) &&
  (b.artist === "" || artistsFor(b.service).some((p) => p.name === b.artist));

async function body(req) {
  if (
    req.method !== "POST" ||
    req.headers.get("content-type") !== "application/json" ||
    Number(req.headers.get("content-length")) > 115000
  )
    return null;
  const raw = await req.text();
  if (raw.length > 110000) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function slots(db, b, exclude = "") {
  const { results } = await db
    .prepare(
      "SELECT id,date,start AS time,finish AS endTime,artist AS assignedArtist FROM salon_appointments WHERE date=? AND " +
        occupied,
    )
    .bind(b.date)
    .all();
  return availableStarts(
    { date: b.date, artist: b.artist, service: b.service, exclude },
    results,
  );
}

async function publicAction(req, db, notify, env) {
  const b = await body(req);
  if (!b || typeof b.action !== "string") return fail("Invalid request.");
  if (b.action === "introduce") {
    const phone = usPhone(b.phone);
    if (
      !validName(b.name) ||
      !phone ||
      b.consent !== true ||
      b.form !== "zaya-v1" ||
      b.website
    )
      return fail("Check your name, phone number and permission.");
    const stamp = new Date().toISOString();
    const ip = req.headers.get("cf-connecting-ip");
    const bucket = ip
      ? await digest("intro|" + ip + "|" + stamp.slice(0, 13))
      : "";
    const limit = await db
      .prepare("SELECT COUNT(*) AS n FROM salon_chat_contacts WHERE bucket=?")
      .bind(bucket)
      .first();
    if (bucket && limit.n >= 5) return fail("Please try again later.", 429);
    // Identical retries get the same private acknowledgement. Never expose a CRM match.
    await db
      .prepare(
        "INSERT INTO salon_chat_contacts(id,name,phone,consent_form,created,bucket) SELECT ?,?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM salon_chat_contacts WHERE phone=? AND lower(name)=lower(?) AND created>=?) AND (?='' OR (SELECT count(*) FROM salon_chat_contacts WHERE bucket=?)<5)",
      )
      .bind(
        crypto.randomUUID(),
        b.name.trim(),
        phone,
        b.form,
        stamp,
        bucket,
        phone,
        b.name.trim(),
        new Date(Date.now() - 86400000).toISOString(),
        bucket,
        bucket,
      )
      .run();
    return reply({ ok: true });
  }
  if (b.action === "testCheckout" || b.action === "testReceipt") {
    env = await sandboxEnv(env, b.action === "testReceipt");
    if (!stripeEnabled(env))
      return fail("Stripe sandbox isn’t connected yet.", 503);
    if (b.action === "testCheckout" && !validToken(b.attempt))
      return fail("Start a new checkout.");
    return menuCheckout({
      b,
      db,
      env,
      reply,
      fail,
      origin: req.headers.get("origin"),
      digest,
    });
  }
  if (b.action === "prices") {
    const { results } = await db
      .prepare("SELECT service,cents FROM salon_prices WHERE published=?")
      .bind(1)
      .all();
    return reply({
      ...(stripeEnabled(await sandboxEnv(env)) ? { sandbox: true } : {}),
      prices: Object.fromEntries(
        results
          .filter(({ service }) => priceMenu.includes(service))
          .map(({ service, cents }) => [service, cents]),
      ),
    });
  }
  if (b.action === "times") {
    if (!validSelection(b))
      return fail("Choose a service, eligible artist and open date.");
    const price = await db
      .prepare("SELECT cents FROM salon_prices WHERE service=? AND published=1")
      .bind(b.service)
      .first();
    const prefs = await db
      .prepare(
        "SELECT guests,reviews,offers FROM salon_text_settings WHERE id=?",
      )
      .bind(1)
      .first();
    return reply({
      slots: await slots(db, b),
      estimate: price?.cents ?? null,
      ...(prefs?.guests ? { textUpdates: true } : {}),
      ...(prefs?.reviews ? { reviewTexts: true } : {}),
      ...(prefs?.offers ? { offerTexts: true } : {}),
    });
  }
  if (!validToken(b.token))
    return fail("Use the private link from your request.");
  const secret = await digest(b.token);
  const find = () =>
    db
      .prepare(
        "SELECT " + guestFields + " FROM salon_appointments WHERE secret=?",
      )
      .bind(secret)
      .first();
  const stamp = new Date().toISOString();
  if (b.action === "status" || b.action === "cancel") {
    const current = await find();
    if (!current) return fail("This request could not be found.", 404);
    if (b.action === "status") return reply(current);
    if (
      !Number.isSafeInteger(b.version) ||
      current.date < floridaToday() ||
      (current.date === floridaToday() &&
        current.time <= time(localMinute(new Date())))
    )
      return fail("Contact the salon about this visit.");
    const result = await db
      .prepare(
        "UPDATE salon_appointments SET status='Cancelled',actor='Guest',updated=?,version=version+1 WHERE secret=? AND version=? AND status IN ('Pending','Confirmed')",
      )
      .bind(stamp, secret, b.version)
      .run();
    if (!result.meta.changes) return changed();
    await notify(current.assignedArtist, {
      id: current.id,
      version: current.version + 1,
      event: "Guest cancelled",
    });
    return reply(await find());
  }
  if (b.action !== "request") return fail("Unknown request.");
  const prior = await find();
  if (prior) return reply(prior);
  if (!validSelection(b) || !hasTime(b.time))
    return fail("Check the service, artist and date.");
  if (
    !str(b.name, 80) ||
    !b.name.trim() ||
    !str(b.phone, 26) ||
    !/^[\d\s()+.-]+$/.test(b.phone) ||
    !str(b.notes, 240) ||
    !str(b.design, 1000) ||
    b.consent !== true ||
    b.website
  )
    return fail("Check your name, phone number and contact permission.");
  const phone = b.phone.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  if (!/^\d{10}$/.test(phone)) return fail("Enter a 10-digit US phone number.");
  if (
    b.photo != null &&
    (!str(b.photo, 100000) ||
      !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(b.photo))
  )
    return fail("Please remove the image or use a smaller preview.");
  const slot = (await slots(db, b)).find((s) => s.time === b.time);
  if (!slot) return changed();
  const ip = req.headers.get("cf-connecting-ip");
  const bucket = ip ? await digest(ip + "|" + stamp.slice(0, 13)) : "";
  const id = crypto.randomUUID();
  const estimate = b.estimate ?? null;
  if (estimate !== null && !Number.isSafeInteger(estimate))
    return fail("Check the service price.");
  // Choose and validate times on the server. Every insert rechecks the chair,
  // client and limits inside the same SQL statement, including racing requests.
  const inserted = await db
    .prepare(
      "INSERT OR IGNORE INTO salon_appointments(id,secret,name,phone,service,artist,date,start,finish,notes,design,photo,status,created,updated,bucket,estimate,text_consent,review_consent,offer_consent,sms_form) " +
        "SELECT ?,?,?,?,?,?,?,?,?,?,?,?,'Pending',?,?,?,?,CASE WHEN (SELECT guests FROM salon_text_settings WHERE id=1)=1 THEN ? END, " +
        "CASE WHEN (SELECT reviews FROM salon_text_settings WHERE id=1)=1 THEN ? END, " +
        "CASE WHEN (SELECT offers FROM salon_text_settings WHERE id=1)=1 THEN ? END, ? WHERE ? IS (SELECT cents FROM salon_prices WHERE service=? AND published=1) AND NOT EXISTS (SELECT 1 FROM salon_appointments WHERE date=? AND (artist=? OR phone=?) AND " +
        occupied +
        " AND start<? AND finish>?) " +
        "AND (SELECT COUNT(*) FROM salon_appointments WHERE phone=? AND status='Pending' AND date>=?)<4 " +
        "AND (?='' OR (SELECT COUNT(*) FROM salon_appointments WHERE bucket=?)<12)",
    )
    .bind(
      id,
      secret,
      b.name.trim(),
      phone,
      b.service,
      slot.assignedArtist,
      b.date,
      b.time,
      slot.endTime,
      b.notes.trim(),
      b.design.trim(),
      b.photo || null,
      stamp,
      stamp,
      bucket,
      estimate,
      b.textConsent === true ? stamp : null,
      b.smsForm === "booking-v2" && b.reviewConsent === true ? stamp : null,
      b.smsForm === "booking-v2" && b.offerConsent === true ? stamp : null,
      b.smsForm === "booking-v2" ? "booking-v2" : null,
      estimate,
      b.service,
      b.date,
      slot.assignedArtist,
      phone,
      slot.endTime,
      b.time,
      phone,
      floridaToday(),
      bucket,
      bucket,
    )
    .run();
  if (!inserted.meta.changes) {
    const existing = await find();
    return existing
      ? reply(existing)
      : fail(
          "The price or time changed, or the request limit was reached. Check the calendar or contact the salon.",
          409,
        );
  }
  await notify(slot.assignedArtist, { id, version: 1, event: "Requested" });
  return reply(await find(), 201);
}

export async function publicAppointments(req, db, notify = () => {}, env = {}) {
  const origin = req.headers.get("origin");
  if (!origin || ![new URL(req.url).origin, railwayOrigin].includes(origin))
    return fail("Request rejected.", 403);
  let result;
  try {
    result =
      req.method === "OPTIONS"
        ? new Response(null, { status: 204, headers })
        : await publicAction(req, db, notify, env);
  } catch {
    result = fail(
      "Unable to verify your request. Please retry or call the salon.",
      503,
    );
  }
  result.headers.set("Access-Control-Allow-Origin", origin);
  result.headers.set("Access-Control-Allow-Headers", "Content-Type");
  result.headers.set("Access-Control-Allow-Methods", "POST");
  result.headers.set("Vary", "Origin");
  return result;
}

export async function appointmentDesk(req, db, uid, notify = () => {}) {
  const url = new URL(req.url);
  if (req.method === "GET") {
    const image = url.searchParams.get("photo");
    if (image) {
      if (!validToken(image)) return fail("Invalid reference.");
      const row = await db
        .prepare("SELECT photo FROM salon_appointments WHERE id=?")
        .bind(image)
        .first();
      return row?.photo ? reply(row) : fail("Preview unavailable.", 404);
    }
    if (url.searchParams.has("alerts")) {
      const rows = await db
        .prepare(
          "SELECT artist,count(*) AS total,MAX(created) AS newest FROM salon_appointments WHERE status='Pending' AND date>=? GROUP BY artist",
        )
        .bind(floridaToday())
        .all();
      return reply({ alerts: rows.results });
    }
    const day = url.searchParams.get("date");
    if (day && !/^\d{4}-\d{2}-\d{2}$/.test(day)) return fail("Invalid date.");
    const where = day ? "date=?" : "(status='Pending' OR date>=?)";
    const rows = await db
      .prepare(
        "SELECT " +
          staffFields +
          " FROM salon_appointments WHERE " +
          where +
          " ORDER BY (status='Pending') DESC,date,start,artist LIMIT 300",
      )
      .bind(day || floridaToday())
      .all();
    return reply({ appointments: rows.results, today: floridaToday() });
  }
  if (req.headers.get("origin") !== url.origin)
    return fail("Request rejected.", 403);
  const b = await body(req);
  if (!b) return fail("Invalid request.");
  const stamp = new Date().toISOString();
  if (b.action === "block") {
    const hours = str(b.date, 10) && hoursFor(b.date);
    if (
      !hours ||
      !artists.includes(b.artist) ||
      !hasTime(b.time) ||
      !hasTime(b.endTime) ||
      b.time >= b.endTime ||
      b.time < hours.opens ||
      b.endTime > hours.closes
    )
      return fail("Choose an artist and a time within salon hours.");
    const r = await db
      .prepare(
        "INSERT INTO salon_appointments(id,name,phone,service,artist,date,start,finish,notes,design,status,created,updated,bucket,actor) SELECT ?,'','','Reserved time',?,?,?,?,'','','Blocked',?,?,'',? WHERE NOT EXISTS (SELECT 1 FROM salon_appointments WHERE date=? AND artist=? AND " +
          occupied +
          " AND start<? AND finish>?)",
      )
      .bind(
        crypto.randomUUID(),
        b.artist,
        b.date,
        b.time,
        b.endTime,
        stamp,
        stamp,
        uid,
        b.date,
        b.artist,
        b.endTime,
        b.time,
      )
      .run();
    return r.meta.changes ? reply({ ok: true }) : changed();
  }
  if (!validToken(b.id) || !Number.isSafeInteger(b.version))
    return fail("Select a current appointment.");
  const v = await db
    .prepare(
      "SELECT " +
        staffFields +
        " FROM salon_appointments WHERE id=? AND version=?",
    )
    .bind(b.id, b.version)
    .first();
  if (!v) return changed();
  if (
    b.action === "saveClient" &&
    ["Confirmed", "Completed"].includes(v.status)
  ) {
    const r = await db
      .prepare(
        "INSERT OR IGNORE INTO salon_clients (id,name,contact,notes,updated) SELECT id,name,phone,'',? FROM salon_appointments WHERE id=? AND version=? AND status IN ('Confirmed','Completed')",
      )
      .bind(stamp, b.id, b.version)
      .run();
    if (
      !r.meta.changes &&
      !(await db
        .prepare("SELECT id FROM salon_clients WHERE id=?")
        .bind(b.id)
        .first())
    )
      return changed();
    return reply({ client: b.id });
  }
  if (b.action === "move" && ["Pending", "Confirmed"].includes(v.status)) {
    const choice = { service: v.service, date: b.date, artist: b.artist };
    if (!validSelection(choice))
      return fail("Choose an eligible artist and date.");
    const slot = (await slots(db, choice, b.id)).find((s) => s.time === b.time);
    if (!slot) return changed();
    const r = await db
      .prepare(
        "UPDATE salon_appointments SET date=?,artist=?,start=?,finish=?,actor=?,updated=?,version=version+1 WHERE id=? AND version=? AND NOT EXISTS (SELECT 1 FROM salon_appointments WHERE id<>? AND date=? AND (artist=? OR phone=?) AND " +
          occupied +
          " AND start<? AND finish>?)",
      )
      .bind(
        b.date,
        slot.assignedArtist,
        b.time,
        slot.endTime,
        uid,
        stamp,
        b.id,
        b.version,
        b.id,
        b.date,
        slot.assignedArtist,
        v.phone,
        slot.endTime,
        b.time,
      )
      .run();
    if (!r.meta.changes) return changed();
    await notify(slot.assignedArtist, {
      id: v.id,
      version: v.version + 1,
      event: "Rescheduled",
    });
    if (slot.assignedArtist !== v.assignedArtist)
      await notify(v.assignedArtist);
    return reply({ ok: true });
  }
  const transitions = {
    Pending: ["Confirmed", "Declined", "Cancelled"],
    Confirmed: ["Completed", "Cancelled"],
    Blocked: ["Cancelled"],
  };
  if (b.action !== "status" || !transitions[v.status]?.includes(b.status))
    return fail("This change is not available.");
  const started =
    v.date < floridaToday() ||
    (v.date === floridaToday() && v.time <= time(localMinute(new Date())));
  if (
    (b.status === "Confirmed" && started) ||
    (b.status === "Completed" && !started)
  )
    return fail("Check the visit date and time.");
  const r = await db
    .prepare(
      "UPDATE salon_appointments SET status=?,actor=?,updated=?,version=version+1 WHERE id=? AND version=?",
    )
    .bind(b.status, uid, stamp, b.id, b.version)
    .run();
  if (!r.meta.changes) return changed();
  if (b.status === "Completed")
    await notify(null, {
      id: v.id,
      version: v.version + 1,
      event: "Completed",
    });
  else if (!["Blocked", "Completed"].includes(v.status))
    await notify(v.assignedArtist, {
      id: v.id,
      version: v.version + 1,
      event: b.status,
    });
  return reply({ ok: true });
}
