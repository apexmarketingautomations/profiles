import Stripe from "stripe";
import { createDraft, hasDrafts } from "./drafts.js";
import {
  initial,
  check,
  int,
  tester,
  transition,
  Rule,
  sum,
  dayOf,
  sameGuest,
  workingHours,
  addDays,
  business,
} from "../src/salon/ledger.js";

const json = (data, status = 200) =>
  Response.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
      "X-Content-Type-Options": "nosniff",
    },
  });
const stale = () =>
  json(
    { error: "The schedule changed. Refresh and check your selections." },
    409,
  );
export const stripeEnabled = (env) =>
  /^(sk|rk)_test_/.test(env.STRIPE_TEST_KEY || "") &&
  !!env.STRIPE_TEST_WEBHOOK_SECRET;
export function gateway(env) {
  check(stripeEnabled(env), "Stripe sandbox is disconnected.");
  return new Stripe(env.STRIPE_TEST_KEY, {
    apiVersion: "2026-11-18.endive",
    httpClient: Stripe.createFetchHttpClient(),
    maxNetworkRetries: 1,
    timeout: 8000,
  });
}
async function read(db) {
  const [rows] = await db.batch([
    db.prepare(
      "SELECT revision,snapshot FROM pilot_ledger WHERE salon='downtown'",
    ),
  ]);
  const row = rows.results[0];
  return row
    ? { version: row.revision, state: JSON.parse(row.snapshot) }
    : { version: 0, state: initial() };
}
async function commit(db, { version, state }) {
  const snapshot = JSON.stringify(state);
  check(
    new TextEncoder().encode(snapshot).length < 1400000,
    "The pilot ledger is full. Export it and migrate before continuing.",
  );
  const result = await db
    .prepare(
      "INSERT INTO pilot_ledger(salon,revision,snapshot,updated) VALUES('downtown',?,?,?) ON CONFLICT(salon) DO UPDATE SET revision=excluded.revision,snapshot=excluded.snapshot,updated=excluded.updated WHERE pilot_ledger.revision=?",
    )
    .bind(version + 1, snapshot, new Date().toISOString(), version)
    .run();
  return result.meta.changes === 1;
}
function guestView(state, client) {
  const { prices, rates, posted } = state;
  // Return occupied intervals without visit IDs, client identities or transaction data.
  const blocks = state.blocks.concat(
    state.visits
      .filter((v) => ["Booked", "Paid", "Refunded"].includes(v.status))
      .flatMap((v) =>
        v.items.map((i) => ({
          ...i,
          date: v.date,
          artist: sameGuest(client, v) ? "*" : i.artist,
        })),
      ),
  );
  // Convert recurring hours to unavailable intervals in the booking window.
  // Guests do not receive employee records or any time-clock information.
  const today = dayOf(Date.now()),
    horizon = addDays(today, 90);
  for (const artist of Object.keys(state.rosters || {})) {
    for (let date = today; date <= horizon; date = addDays(date, 1)) {
      const h = business(date);
      if (!h) continue;
      const shift = workingHours(state, artist, date);
      if (!shift || h.start < shift.start)
        blocks.push({
          artist,
          date,
          begin: h.start,
          end: shift?.start ?? h.end,
        });
      if (shift && shift.end < h.end)
        blocks.push({ artist, date, begin: shift.end, end: h.end });
    }
  }
  return {
    prices,
    rates,
    posted,
    split: state.split,
    visits: [],
    blocks: blocks
      .filter((b) => b.date >= today && b.date <= horizon)
      .map(({ date, artist, begin, end }) => ({
        date,
        artist,
        begin,
        end,
      })),
  };
}
async function beginStripe(env, a, v, origin) {
  check(
    v?.status === "Booked" && !v.deposit && !v.pending,
    "Choose a visit without a deposit.",
  );
  const amount = int(a.amount, sum(v.items, "price") - 1, 50);
  const suffix = Array.from(crypto.getRandomValues(new Uint8Array(8)), (x) =>
    String.fromCharCode(97 + (x % 26)),
  ).join("");
  const url = origin + "/back-office/?studio=1&visit=" + v.id;
  const session = await gateway(env).checkout.sessions.create(
    {
      mode: "payment",
      integration_identifier: "profiles_pilot_" + suffix,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "usd",
            unit_amount: amount,
            product_data: { name: "Profiles Downtown · Sandbox deposit" },
          },
        },
      ],
      metadata: { visit: v.id, purpose: "pilot" },
      success_url: url,
      cancel_url: url,
    },
    { idempotencyKey: "pilot-" + crypto.randomUUID() },
  );
  check(
    !session.livemode &&
      session.url?.startsWith("https://checkout.stripe.com/"),
    "Unexpected sandbox response.",
  );
  v.pending = { id: session.id, url: session.url, amount };
}
async function webhook(req, env) {
  const stripe = gateway(env);
  let event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      await req.text(),
      req.headers.get("stripe-signature") || "",
      env.STRIPE_TEST_WEBHOOK_SECRET,
      300,
      Stripe.createSubtleCryptoProvider(),
    );
  } catch {
    return json({ error: "Invalid signature." }, 400);
  }
  if (event.livemode !== false) return json({ error: "Sandbox only." }, 400);
  const session = event.data.object;
  if (
    ![
      "checkout.session.completed",
      "checkout.session.async_payment_succeeded",
      "checkout.session.async_payment_failed",
      "checkout.session.expired",
      "charge.refunded",
    ].includes(event.type)
  )
    return json({ ok: true });
  const record = await read(env.DB);
  const refunded = event.type === "charge.refunded";
  const v = record.state.visits.find((i) =>
    refunded
      ? i.stripe && i.stripe === session.payment_intent
      : i.pending?.id === session.id,
  );
  if (!v) return json({ ok: true });
  if (refunded) {
    if (
      !session.refunded ||
      session.amount_refunded !== v.deposit ||
      v.status !== "Booked"
    )
      return json({ ok: true });
    v.deposit = 0;
    v.depositFee = 0;
    delete v.stripe;
    delete v.depositAt;
  } else {
    check(
      session.metadata?.visit === v.id &&
        session.metadata?.purpose === "pilot" &&
        session.amount_total === v.pending.amount &&
        session.currency === "usd",
      "Invalid sandbox amount.",
    );
    if (
      [
        "checkout.session.async_payment_failed",
        "checkout.session.expired",
      ].includes(event.type)
    )
      delete v.pending;
    else {
      if (session.payment_status !== "paid") return json({ ok: true });
      check(typeof session.payment_intent === "string");
      delete v.pending;
      transition(
        record.state,
        { action: "deposit", id: v.id, amount: session.amount_total },
        { by: "Stripe test", stripe: session.payment_intent },
      );
    }
  }
  return (await commit(env.DB, record)) ? json({ ok: true }) : stale();
}
async function brief(env, state) {
  const today = dayOf(Date.now());
  const last = new Map();
  for (const v of state.visits)
    if (
      v.status === "Paid" &&
      (!last.has(v.client) || last.get(v.client) < v.closed)
    )
      last.set(v.client, v.closed);
  const counts = {
    booked: state.visits.filter(
      (v) => v.date === today && v.status === "Booked",
    ).length,
    waiting: state.visits.filter((v) => v.status === "Waiting").length,
    lowStock: state.stock.filter((r) => r.count <= r.low).length,
    shiftsOpen: state.shifts.filter((s) => !s.end).length,
    tomorrow: state.visits.filter(
      (v) => v.status === "Booked" && v.date === addDays(today, 1),
    ).length,
    rebook: [...last].filter(
      ([id, closed]) =>
        dayOf(closed) <= addDays(today, -30) &&
        !state.visits.some((v) => v.client === id && v.status === "Booked"),
    ).length,
  };
  if (hasDrafts(env))
    return json(await createDraft(env, { kind: "brief", ...counts }));
  check(env.OPENAI_API_KEY, "AI is offline.");
  const r = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + env.OPENAI_API_KEY,
    },
    body: JSON.stringify({
      model: env.OPENAI_MODEL || "gpt-4.1-mini",
      store: false,
      max_output_tokens: 240,
      input:
        "Draft a concise three-line salon manager briefing using only these simulated counts. Booked is for today. Suggest actions without claiming actions taken. No markdown. " +
        JSON.stringify(counts),
    }),
  });
  check(r.ok, "AI could not prepare a briefing. Use the local summary.");
  const result = await r.json();
  const text = result.output
    ?.flatMap((i) => i.content || [])
    .find((c) => c.type === "output_text")?.text;
  check(text, "No briefing returned.");
  return json({ text });
}
export async function pilot(req, env, staff) {
  try {
    const { origin, pathname } = new URL(req.url);
    if (pathname === "/api/pilot/stripe" && req.method === "POST")
      return await webhook(req, env);
    const guest = pathname === "/api/pilot/guest";
    if (!guest && !staff) return json({ error: "Sign in as staff." }, 401);
    const manager =
      !!staff &&
      !env.SALON_DESK_EMAILS?.toLowerCase()
        .split(",")
        .map((x) => x.trim())
        .includes(staff.email);
    const flags = {
      manager,
      stripe: manager && stripeEnabled(env),
      ai: manager && (hasDrafts(env) || !!env.OPENAI_API_KEY),
      drafts: manager && hasDrafts(env),
    };
    if (!guest && req.method === "GET") {
      const record = await read(env.DB);
      if (!manager) {
        record.state.shifts = [];
        record.state.audit = [];
        record.state.stock = [];
        record.state.commissions = Object.fromEntries(
          Object.keys(record.state.commissions).map((k) => [k, 0]),
        );
        for (const visit of record.state.visits)
          if (visit.receipt) delete visit.receipt.splits;
      }
      return json({ ...record, ...flags });
    }
    if (
      req.method !== "POST" ||
      req.headers.get("origin") !== origin ||
      req.headers.get("content-type") !== "application/json"
    )
      return json({ error: "Request rejected." }, 403);
    if (Number(req.headers.get("content-length")) > 20000)
      return json({ error: "Request too large." }, 413);
    const a = await req.json().catch(() => null);
    check(a && typeof a.action === "string");
    const record = await read(env.DB),
      db = record.state;
    let input = a,
      ctx = { by: staff?.uid || "Invitation" };
    if (guest) {
      const link = db.links.find(
        (l) => l.token === a.token && l.expires > new Date().toISOString(),
      );
      check(
        link,
        "This invitation was used, revoked or expired. Ask for another pilot link.",
      );
      if (a.action === "open") {
        const version = record.version,
          day = dayOf(Date.now());
        if (a.version === version && a.day === day)
          return json({ version, day });
        return json({ version, day, state: guestView(db, link.client) });
      }
      check(a.action === "book");
      input = {
        action: "book",
        client: link.client,
        items: a.items,
        start: a.start,
        date: a.date,
        notes: a.notes,
      };
      ctx.clients = [{ id: link.client }];
      db.links = db.links.filter((l) => l !== link);
    } else {
      if (
        !manager &&
        ![
          "book",
          "move",
          "wait",
          "invite",
          "revoke",
          "cancel",
          "checkout",
          "deposit",
          "noShow",
        ].includes(a.action)
      )
        return json({ error: "Manager access required." }, 400);
      if (a.action === "brief") return await brief(env, db);
      if (a.action === "reviewDraft") {
        check(typeof a.id === "string" && a.id.length <= 36);
        const [records] = await env.DB.batch([
          env.DB.prepare("SELECT id,topic,rating FROM feedback"),
        ]);
        const row = records.results.find((f) => f.id === a.id);
        check(row, "Review no longer available.");
        return json(
          await createDraft(env, {
            kind: "review",
            topic: row.topic,
            rating: row.rating,
          }),
        );
      }
      if (a.action === "retentionDraft")
        return json(
          await createDraft(env, { kind: "retention", service: a.service }),
        );
      const [clients, passes] = await env.DB.batch([
        env.DB.prepare("SELECT id FROM salon_clients"),
        env.DB.prepare(
          "SELECT code,client,state,expires,amount,kind,service FROM salon_passes",
        ),
      ]);
      ctx.clients = [tester, ...clients.results];
      ctx.passes = passes.results;
    }
    if (a.version !== record.version) return stale();
    let target;
    if (input.action === "stripe") {
      await beginStripe(
        env,
        a,
        db.visits.find((x) => x.id === a.id),
        origin,
      );
      target = a.id;
    } else target = transition(db, input, ctx);
    if (!(await commit(env.DB, record))) {
      if (input.action === "stripe")
        await gateway(env).checkout.sessions.expire(
          db.visits.find((x) => x.id === target).pending.id,
        );
      return stale();
    }
    if (guest) return json({ ok: true, reference: target.slice(0, 8) });
    return json({ ok: true, target });
  } catch (e) {
    return e instanceof Rule
      ? json({ error: e.message }, 400)
      : json(
          {
            error:
              "Could not confirm the operation. Refresh and check the ledger.",
          },
          503,
        );
  }
}
