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

async function office(req, env) {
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
  const db = env.DB;
  const now = new Date(),
    today = dateInFlorida.format(now),
    stamp = now.toISOString();
  if (req.method === "GET") {
    const [clients, passes] = await db.batch([
      db.prepare("SELECT * FROM salon_clients ORDER BY updated DESC"),
      db.prepare(
        "SELECT code,client,title,kind,amount,service,expires,state,version,created,closed FROM salon_passes ORDER BY created DESC",
      ),
    ]);
    return reply({
      clients: clients.results,
      passes: passes.results,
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
        "INSERT INTO salon_passes (title,service,kind,amount,expires,created,code,client) SELECT ?,?,?,?,?,?,?,id FROM salon_clients WHERE id=?",
        ...fields,
        stamp,
        key,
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
    // Single conditional write also checks the exact terms that the cashier reviewed.
    const r = await run(
      "UPDATE salon_passes SET state=?,closed=?,actor=?,version=version+1 WHERE code=? AND version=? AND state='active' AND expires>=?",
      action === "redeem" ? "redeemed" : "void",
      stamp,
      uid,
      code,
      version,
      today,
    );
    return r.meta.changes ? reply({ code }) : conflict();
  }
  return fail("Unknown action.");
}
export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== "/api/office")
      return env.ASSETS.fetch(request);
    try {
      return await office(request, env);
    } catch {
      return fail(
        "Could not verify the database. Refresh before trying again.",
        503,
      );
    }
  },
};
