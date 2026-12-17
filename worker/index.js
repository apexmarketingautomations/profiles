import { railwayOrigin } from "../src/salon/host.js";
import { publicGallery, staffGallery } from "./gallery.js";
import { pilot } from "./pilot.js";
import { stripeSettings } from "./stripeSandbox.js";
import { textSettings, sendBookingTexts, textWebhook } from "./texting.js";
import { publicAppointments, appointmentDesk } from "./appointments.js";
import { alertSettings, notifyArtist } from "./artistAlerts.js";
import { hasDrafts } from "./drafts.js";
import { priceMenu as menu } from "../src/salon/schedule.js";
import { discountTotals } from "../src/salon/discounts.js";
const headers = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "X-Content-Type-Options": "nosniff",
};
const reply = (body, status = 200) => Response.json(body, { status, headers });
const fail = (message, status = 400) => reply({ error: message }, status);
const dateInFlorida = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/New_York",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const validText = (v, len) =>
  typeof v === "string" && v.trim().length <= len && v.length <= len;
const conflict = () =>
  fail(
    "This record changed, expired or was already used. Refresh and check its status.",
    409,
  );

const validTech = (t) =>
  validText(t, 32) && (/^[a-z]*$/.test(t) || t === "randi-jo");
async function feedback(req, env) {
  const origin = req.headers.get("origin");
  if (origin && origin !== new URL(req.url).origin && origin !== railwayOrigin)
    return fail("Request rejected.", 403);
  const result =
    req.method === "OPTIONS"
      ? new Response(null, { status: 204, headers })
      : await feedbackAction(req, env);
  if (origin === railwayOrigin) {
    result.headers.set("Access-Control-Allow-Origin", origin);
    result.headers.set("Access-Control-Allow-Headers", "Content-Type");
    result.headers.set("Access-Control-Allow-Methods", "GET, POST");
    result.headers.set("Vary", "Origin");
  }
  return result;
}
async function feedbackAction(req, env) {
  const db = env.DB;
  if (req.method === "GET") {
    const [settings] = await db.batch([
      db.prepare("SELECT link FROM review_settings WHERE id=1"),
    ]);
    return reply({ link: settings.results[0]?.link || "" });
  }
  if (
    req.method !== "POST" ||
    !req.headers.get("origin") ||
    req.headers.get("content-type") !== "application/json"
  )
    return fail("Request rejected.", 403);
  if (Number(req.headers.get("content-length")) > 12000)
    return fail("Message too large.");
  const body = await req.json().catch(() => null);
  if (!body || !validText(body.token, 36)) return fail("Invalid feedback.");
  const stamp = new Date().toISOString();
  if (body.action === "click") {
    if (body.token)
      await db
        .prepare(
          "UPDATE invitations SET clicked=? WHERE token=? AND clicked IS NULL",
        )
        .bind(stamp, body.token)
        .run();
    return reply({ ok: true });
  }
  return addFeedback(db, body, stamp, req);
}
async function addFeedback(db, body, stamp, req) {
  const { tech, topic, rating, message, contact } = body;
  if (
    !validTech(tech) ||
    !validText(topic, 36) ||
    !topic.trim() ||
    !Number.isInteger(rating) ||
    rating < 1 ||
    rating > 5 ||
    !validText(message, 1500) ||
    !message.trim() ||
    !validText(contact, 150)
  )
    return fail("Check the rating, message and contact details.");
  const ip = req?.headers.get("cf-connecting-ip");
  const bucket = ip
    ? Array.from(
        new Uint8Array(
          await crypto.subtle.digest(
            "SHA-256",
            new TextEncoder().encode(ip + stamp.slice(0, 16)),
          ),
        ),
      ).join("-")
    : "";
  const result = await db
    .prepare(
      "INSERT INTO feedback(id,source,tech,topic,rating,message,contact,created,bucket) SELECT ?,?,?,?,?,?,?,?,? WHERE ?='' OR (SELECT count(*) FROM feedback WHERE bucket=?)<5",
    )
    .bind(
      crypto.randomUUID(),
      req ? "Private" : "Google",
      tech,
      topic,
      rating,
      message.trim(),
      contact.trim(),
      stamp,
      bucket,
      bucket,
      bucket,
    )
    .run();
  if (!result.meta.changes)
    return fail("Please wait a minute before sending again.", 429);
  if (req && body.token)
    await db
      .prepare(
        "UPDATE invitations SET responded=? WHERE token=? AND responded IS NULL",
      )
      .bind(stamp, body.token)
      .run();
  return reply({ ok: true });
}

async function office(req, env, notify) {
  const uid = req.headers.get("oai-authenticated-user-id");
  const email = req.headers
    .get("oai-authenticated-user-email")
    ?.trim()
    .toLowerCase();
  if (!uid || !email) return fail("Staff sign-in required.", 401);
  if (
    !env.SALON_STAFF_EMAILS?.toLowerCase()
      .split(",")
      .map((e) => e.trim())
      .includes(email)
  )
    return fail("This account is not on the salon staff list.", 403);
  if (new URL(req.url).pathname === "/api/office/gallery")
    return staffGallery(req, env);
  if (new URL(req.url).pathname === "/api/pilot")
    return pilot(req, env, { uid, email });
  if (new URL(req.url).pathname === "/api/appointments/staff")
    return appointmentDesk(req, env.DB, uid, notify);
  if (new URL(req.url).pathname === "/api/appointments/alerts")
    return alertSettings(req, env, email);
  const manager = !env.SALON_DESK_EMAILS?.toLowerCase()
    .split(",")
    .map((x) => x.trim())
    .includes(email);
  const db = env.DB;
  const now = new Date(),
    today = dateInFlorida.format(now),
    stamp = now.toISOString();
  if (new URL(req.url).pathname === "/api/office/stripe")
    return manager
      ? stripeSettings(req, env)
      : fail("Only managers can connect Stripe.", 403);
  if (new URL(req.url).pathname === "/api/office/texts")
    return manager
      ? textSettings(req, env)
      : fail("Only managers can set up texts.", 403);
  if (req.method === "GET") {
    const inbox = db.prepare(
      "SELECT id,source,tech,topic,rating,message,contact,created,state,notes,draft,version FROM feedback ORDER BY created DESC",
    );
    const introductions = db.prepare(
      "SELECT id,name,phone,created FROM salon_chat_contacts WHERE handled IS NULL AND NOT EXISTS(SELECT 1 FROM salon_clients WHERE salon_clients.id=salon_chat_contacts.id) ORDER BY created DESC LIMIT 100",
    );
    if (new URL(req.url).searchParams.has("inbox")) {
      const [rows, leads] = await db.batch([inbox, introductions]);
      return reply({ feedback: rows.results, introductions: leads.results });
    }
    const [
      clients,
      passes,
      feedbackRows,
      invitations,
      settings,
      prices,
      leads,
    ] = await db.batch([
      db.prepare("SELECT * FROM salon_clients ORDER BY updated DESC"),
      db.prepare(
        "SELECT code,client,title,kind,amount,service,expires,state,version,created,closed,feedback_id,subtotal,redeemed_service,checks,checked FROM salon_passes ORDER BY created DESC",
      ),
      inbox,
      db.prepare("SELECT * FROM invitations ORDER BY created DESC"),
      db.prepare("SELECT link FROM review_settings WHERE id=1"),
      db.prepare(
        "SELECT service,cents,version,updated,published FROM salon_prices ORDER BY service",
      ),
      introductions,
    ]);
    return reply({
      feedback: feedbackRows.results,
      introductions: leads.results,
      aiDrafts: hasDrafts(env) && manager,
      canPrice: manager,
      prices: prices.results,
      invitations: invitations.results,
      link: settings.results[0]?.link || "",
      clients: clients.results,
      passes: passes.results.map((p) => ({ ...p, amounts: discountTotals(p) })),
      today,
      email,
    });
  }
  if (req.method !== "POST") return fail("Method not allowed.", 405);
  if (
    req.headers.get("origin") !== new URL(req.url).origin ||
    req.headers.get("content-type") !== "application/json"
  )
    return fail("Request rejected.", 403);
  const data = await req.json().catch(() => null);
  if (!data || typeof data !== "object") return fail("Invalid request.");
  const {
    action,
    id,
    name,
    contact,
    notes,
    version,
    client,
    title,
    service,
    amount,
    kind,
    expires,
    code,
  } = data;
  if (
    (action === "client" && id !== undefined && !validText(id, 36)) ||
    (action === "issue" && !validText(client, 36)) ||
    (["edit", "void", "redeem"].includes(action) && !validText(code, 20)) ||
    ((["edit", "void", "redeem"].includes(action) ||
      (action === "client" && id)) &&
      !Number.isSafeInteger(version))
  )
    return fail("Invalid record or version.");
  const run = (sql, ...args) =>
    db
      .prepare(sql)
      .bind(...args)
      .run();
  if (action === "saveIntroduction" || action === "closeIntroduction") {
    if (!validText(id, 36) || id.length !== 36)
      return fail("Check this contact.");
    if (action === "closeIntroduction") {
      const result = await run(
        "UPDATE salon_chat_contacts SET handled=? WHERE id=? AND handled IS NULL AND NOT EXISTS (SELECT 1 FROM salon_clients WHERE id=?)",
        stamp,
        id,
        id,
      );
      return result.meta.changes ? reply({ ok: true }) : conflict();
    }
    const result = await run(
      "INSERT OR IGNORE INTO salon_clients(id,name,contact,notes,updated) SELECT id,name,phone,'Introduced through Zaya. Verify contact details with the guest.',? FROM salon_chat_contacts WHERE id=? AND handled IS NULL",
      stamp,
      id,
    );
    return result.meta.changes ? reply({ id }) : conflict();
  }
  if (action === "google") return addFeedback(db, data, stamp);
  if (action === "savePrice") {
    if (!manager) return fail("Only managers can change prices.", 403);
    if (
      !menu.includes(service) ||
      !Number.isSafeInteger(version) ||
      version < 0 ||
      !Number.isSafeInteger(data.cents) ||
      data.cents < 1 ||
      data.cents > 1000000
    )
      return fail("Choose a service and a valid amount up to $10,000.");
    const result =
      version === 0
        ? await run(
            "INSERT OR IGNORE INTO salon_prices(service,cents,updated,published) VALUES(?,?,?,?)",
            service,
            data.cents,
            stamp,
            data.published === true ? 1 : 0,
          )
        : await run(
            "UPDATE salon_prices SET cents=?,updated=?,published=?,version=version+1 WHERE service=? AND version=?",
            data.cents,
            stamp,
            data.published === true ? 1 : 0,
            service,
            version,
          );
    return result.meta.changes
      ? reply({ ok: true })
      : fail(
          "The service price changed. Check the new amount before saving.",
          409,
        );
  }
  if (action === "verify") {
    if (!validText(code, 20) || !/^[0-9A-F]{20}$/.test(code))
      return fail("Check the discount code.");
    const r = await run(
      "UPDATE salon_passes SET checks=checks+1,checked=? WHERE code=?",
      stamp,
      code,
    );
    return r.meta.changes
      ? reply({ code })
      : fail("No matching discount.", 404);
  }
  if (action === "settings") {
    const link = data.link;
    if (
      !validText(link, 500) ||
      (link &&
        !/^https:\/\/(?:g\.page|maps\.app\.goo\.gl|(?:www\.|maps\.)?google\.com\/maps|search\.google\.com\/local\/writereview)(?:\/|\?)[^\s]*$/i.test(
          link,
        ))
    )
      return fail("Use a Google review or Maps link beginning with https.");
    await run(
      "INSERT INTO review_settings (id,link) VALUES (1,?) ON CONFLICT(id) DO UPDATE SET link=excluded.link",
      link,
    );
    return reply({ ok: true });
  }
  if (action === "case") {
    if (
      !validText(id, 36) ||
      !Number.isSafeInteger(version) ||
      !validText(notes, 1200) ||
      !validText(data.draft, 1500) ||
      !["New", "Following up", "Flagged", "Resolved"].includes(data.state)
    )
      return fail("Check the case details.");
    const result = await run(
      "UPDATE feedback SET notes=?,draft=?,state=?,version=version+1 WHERE id=? AND version=?",
      notes,
      data.draft,
      data.state,
      id,
      version,
    );
    return result.meta.changes
      ? reply({ ok: true })
      : fail(
          "Another staff member updated this case. Review the latest details.",
          409,
        );
  }
  if (action === "invite") {
    if (
      !validText(client, 36) ||
      !validTech(data.tech) ||
      data.consent !== true
    )
      return fail("Confirm client permission first.");
    const result = await run(
      "INSERT INTO invitations(token,client,tech,created) SELECT ?,id,?,? FROM salon_clients WHERE id=? AND NOT EXISTS(SELECT 1 FROM invitations WHERE client=? AND stopped IS NULL AND responded IS NULL AND clicked IS NULL AND reminded IS NULL)",
      crypto.randomUUID(),
      data.tech,
      stamp,
      client,
      client,
    );
    return result.meta.changes
      ? reply({ ok: true })
      : fail("Check the client and close any previous open request first.");
  }
  if (["sent", "reminded", "stopped"].includes(action)) {
    if (!validText(data.token, 36)) return fail("Invalid request.");
    const condition =
      action === "sent"
        ? " AND sent IS NULL AND clicked IS NULL AND responded IS NULL"
        : action === "reminded"
          ? " AND sent IS NOT NULL AND datetime(sent,'+3 days')<=datetime('now') AND reminded IS NULL AND clicked IS NULL AND responded IS NULL"
          : "";
    const result = await run(
      "UPDATE invitations SET " +
        action +
        "=? WHERE token=? AND stopped IS NULL" +
        condition,
      stamp,
      data.token,
    );
    return result.meta.changes
      ? reply({ ok: true })
      : fail("Refresh to check this request.", 409);
  }
  if (action === "client") {
    if (
      !validText(name, 90) ||
      !name.trim() ||
      !validText(contact, 150) ||
      !validText(notes, 600)
    )
      return fail("Check the client details.");
    const key = id || crypto.randomUUID();
    const fields = [name.trim(), contact.trim(), notes.trim(), stamp, key];
    const r = id
      ? await run(
          "UPDATE salon_clients SET name=?,contact=?,notes=?,updated=?,version=version+1 WHERE id=? AND version=?",
          ...fields,
          version,
        )
      : await run(
          "INSERT INTO salon_clients (name,contact,notes,updated,id) VALUES(?,?,?,?,?)",
          ...fields,
        );
    return r.meta.changes ? reply({ id: key }) : conflict();
  }
  if (action === "issue" || action === "edit") {
    if (
      !validText(title, 60) ||
      !title.trim() ||
      !validText(service, 75) ||
      !service.trim() ||
      !["percent", "dollars"].includes(kind) ||
      !Number.isInteger(amount) ||
      amount < 1 ||
      amount > (kind === "percent" ? 100 : 9999)
    )
      return fail("Check the offer name, service and amount.");
    if (
      typeof expires !== "string" ||
      !/^\d{4}-\d\d-\d\d$/.test(expires) ||
      expires < today ||
      !Number.isFinite(Date.parse(expires)) ||
      new Date(expires).toISOString().slice(0, 10) !== expires
    )
      return fail("Choose a valid expiration date, today or later.");
    const fields = [title.trim(), service.trim(), kind, amount, expires];
    if (action === "issue") {
      const key = crypto
        .randomUUID()
        .replaceAll("-", "")
        .slice(0, 20)
        .toUpperCase();
      const r = await run(
        "INSERT INTO salon_passes (title,service,kind,amount,expires,created,code,feedback_id,client) SELECT ?,?,?,?,?,?,?,?,id FROM salon_clients WHERE id=?",
        ...fields,
        stamp,
        key,
        data.feedback_id || null,
        client,
      );
      return r.meta.changes
        ? reply({ code: key })
        : fail("Choose an existing client.");
    }
    const r = await run(
      "UPDATE salon_passes SET title=?,service=?,kind=?,amount=?,expires=?,version=version+1 WHERE code=? AND version=? AND state='active' AND expires>=?",
      ...fields,
      code,
      version,
      today,
    );
    return r.meta.changes ? reply({ code }) : conflict();
  }
  if (action === "redeem" || action === "void") {
    // Keep older checkout clients compatible. Never record a partial price.
    const priced =
      action === "redeem" &&
      (data.subtotal !== undefined || service !== undefined);
    if (
      priced &&
      (!menu.includes(service) ||
        !Number.isSafeInteger(data.subtotal) ||
        data.subtotal < 1 ||
        data.subtotal > 1000000)
    )
      return fail("Select the eligible service and enter its subtotal.");
    // Single conditional write also checks the exact terms that the cashier reviewed.
    const r = await run(
      "UPDATE salon_passes SET state=?,closed=?,actor=?,subtotal=?,redeemed_service=?,version=version+1 WHERE code=? AND version=? AND state='active' AND expires>=? AND (? IS NULL OR service='All services' OR service=?)",
      action === "redeem" ? "redeemed" : "void",
      stamp,
      uid,
      priced ? data.subtotal : null,
      priced ? service : null,
      code,
      version,
      today,
      priced ? service : null,
      priced ? service : null,
    );
    return r.meta.changes ? reply({ code }) : conflict();
  }
  return fail("Unknown action.");
}
export default {
  async fetch(request, env, ctx) {
    const path = new URL(request.url).pathname;
    const notify = async (artist, change) => {
      const task = Promise.allSettled([
        artist && notifyArtist(env, artist),
        change && sendBookingTexts(env, change),
      ]);
      if (ctx?.waitUntil) ctx.waitUntil(task);
      else await task;
    };
    if (path === "/api/gallery" || path.startsWith("/api/gallery/"))
      return publicGallery(request, env);
    if (path === "/api/telnyx") {
      try {
        return await textWebhook(request, env);
      } catch {
        return fail("Webhook unavailable.", 503);
      }
    }
    if (path === "/api/appointments")
      return publicAppointments(request, env.DB, notify, env);
    if (["/api/pilot/guest", "/api/pilot/stripe"].includes(path))
      return pilot(request, env);
    if (
      path !== "/api/office" &&
      path !== "/api/office/gallery" &&
      path !== "/api/office/texts" &&
      path !== "/api/office/stripe" &&
      path !== "/api/appointments/staff" &&
      path !== "/api/appointments/alerts" &&
      path !== "/api/feedback" &&
      path !== "/api/pilot"
    )
      return env.ASSETS.fetch(request);
    try {
      return path === "/api/feedback"
        ? await feedback(request, env)
        : await office(request, env, notify);
    } catch {
      return fail(
        "Could not verify the database. Refresh before trying again.",
        503,
      );
    }
  },
};
