import Desk from "./Desk";
import GalleryManager from "./GalleryManager";
import ZayaInbox from "./ZayaInbox";
import StripeSettings from "./StripeSettings";
import TextSettings from "./TextSettings";
import Appointments, { staffCalendar } from "./Appointments.jsx";
import Reputation from "./Reputation";
import Pricing, { Redeem, Receipt } from "./Pricing";
import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { services } from "./data";
import { treatmentSections } from "./treatments";
import "./office.css";

const value = (p) =>
  (p.kind === "percent" ? p.amount + "%" : "$" + p.amount) + " off";
const date = (s) =>
  new Date(s + "T12:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
const parseCode = (s) =>
  s.trim().split("#pass=").pop().replace(/[ -]/g, "").toUpperCase();
const directStudio = new URLSearchParams(location.search).has("studio");
const directReviews = new URLSearchParams(location.search).has("reviews");
const directPricing = new URLSearchParams(location.search).has("pricing");
const directCalendar = new URLSearchParams(location.search).has("calendar");
const directStripe = new URLSearchParams(location.search).has("stripe");
const directGallery = new URLSearchParams(location.search).has("gallery");
const directTexts = new URLSearchParams(location.search).has("texts");
const initialCode = parseCode(location.hash);
const signout = "/signout-with-chatgpt?return_to=/back-office/";

function Ticket({ pass }) {
  const [src, set] = useState("");
  useEffect(() => {
    QRCode.toDataURL(location.origin + "/back-office/#pass=" + pass.code, {
      width: 600,
      margin: 4,
    })
      .then(set)
      .catch(() => set("error"));
  }, [pass.code]);
  return (
    <div className="ticket">
      {src === "error"
        ? "Use the manual code"
        : src && (
            <>
              <img
                width="200"
                height="200"
                src={src}
                alt="Single-use discount QR"
              />
              <a download={"Profiles-" + pass.code + ".png"} href={src}>
                Download QR ↓
              </a>
            </>
          )}
      <code>{pass.code}</code>
    </div>
  );
}

async function scan(file) {
  const { default: read } = await import("jsqr");
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
  canvas.width = bitmap.width * scale;
  canvas.height = bitmap.height * scale;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return (
    read(
      ctx.getImageData(0, 0, canvas.width, canvas.height).data,
      canvas.width,
      canvas.height,
    )?.data || ""
  );
}

export default function Office() {
  const [data, set] = useState(null),
    [auth, gate] = useState(0),
    [busy, wait] = useState(true),
    [error, warn] = useState("");
  const [recovery, linkCase] = useState(null),
    [notice, notify] = useState("");
  const [page, view] = useState("Clients"),
    [id, select] = useState(""),
    [code, pick] = useState(""),
    [query, search] = useState(""),
    [confirm, ask] = useState("");
  const [kind, unit] = useState("percent");
  const [alerts, setAlerts] = useState([]);
  const [alertTick, updateAlerts] = useState(0);
  const [calendarTick, updateCalendar] = useState(0);
  useEffect(() => {
    if (!data) return;
    let stopped = false;
    async function poll() {
      if (document.hidden) return;
      try {
        const result = await staffCalendar("?alerts=1");
        if (!stopped) setAlerts(result.alerts);
      } catch (e) {
        if (!stopped && [401, 403].includes(e.status)) {
          set(null);
          gate(e.status);
        }
      }
    }
    poll();
    const timer = setInterval(poll, 20000);
    document.addEventListener("visibilitychange", poll);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [data, alertTick]);
  const client = data?.clients.find((c) => c.id === id);
  const pass = data?.passes.find((p) => p.code === code);
  const status = (p) =>
    p.state === "active" && p.expires < data.today ? "expired" : p.state;
  const active = data?.passes.filter((p) => status(p) === "active").length;
  const owner = (p) => data.clients.find((c) => c.id === p.client);
  function go(next, c = "", p = "") {
    linkCase(null);
    notify("");
    view(next);
    select(c);
    pick(p);
    ask("");
    warn("");
    search("");
    window.scrollTo(0, 0);
  }
  function lookup(input, db = data) {
    const p = db.passes.find((p) => p.code === parseCode(input));
    if (p) go("Review", p.client, p.code);
    else {
      go("Verify");
      warn("No matching discount. Check the code or try another photo.");
    }
  }
  async function sync(payload, first = false) {
    wait(true);
    notify("");
    warn("");
    ask("");
    try {
      const request = async (body) => {
        const r = await fetch(
          "/api/office",
          body
            ? {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
              }
            : { cache: "no-store" },
        );
        if ([401, 403].includes(r.status)) {
          gate(r.status);
          set(null);
          throw Error("");
        }
        const result = await r.json();
        if (!r.ok)
          throw Object.assign(Error(result.error), { status: r.status });
        return result;
      };
      const pending =
        first &&
        (initialCode ||
          (!directStudio &&
            !directReviews &&
            !directPricing &&
            !directCalendar &&
            !directStripe &&
            !directGallery &&
            !directTexts &&
            sessionStorage.getItem("officePass")));
      let saved, conflict;
      if (pending && /^[A-F0-9]{20}$/.test(pending)) {
        try {
          await request({ action: "verify", code: pending });
        } catch (e) {
          if (e.status !== 404) throw e;
        }
      }
      if (payload)
        try {
          saved = await request(payload);
        } catch (e) {
          if (e.status !== 409) throw e;
          conflict = e.message;
        }
      const db = await request();
      set(db);
      gate(0);
      if (first) {
        if (directStudio && !pending) go("Studio");
        else if (directReviews && !pending) go("Reviews");
        else if (directPricing && !pending) go("Pricing");
        else if (directCalendar && !pending) go("Appointments");
        else if (directStripe && db.canPrice && !pending) go("Stripe");
        else if (directGallery && !pending) go("Gallery");
        else if (directTexts && db.canPrice && !pending) go("Texts");
        sessionStorage.removeItem("officePass");
        if (pending) {
          history.replaceState(null, "", location.pathname);
          lookup(pending, db);
        }
      } else if (saved?.id) go("Client", saved.id);
      else if (saved?.code || code) lookup(saved?.code || code, db);
      else if (conflict && page !== "Reviews" && page !== "Pricing")
        go("Clients");
      if (conflict) warn(conflict);
      else if (payload?.action === "savePrice")
        notify("Price saved for " + payload.service);
      else if (page === "Reviews" && payload) notify("Saved");
      return !conflict;
    } catch (e) {
      warn(
        e.message
          ? e.status
            ? e.message
            : "Connection interrupted. Refresh and check the record before retrying."
          : "",
      );
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    if (/^[A-F0-9]{20}$/.test(initialCode))
      sessionStorage.setItem("officePass", initialCode);
    sync(null, true);
    const restore = (e) => {
      if (e.persisted) location.reload();
    };
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, []);
  // Merge new arrivals without replacing open cases or unsaved staff drafts.
  useEffect(() => {
    if (!data || busy) return;
    const controller = new AbortController();
    const timer = setInterval(async () => {
      if (document.hidden) return;
      try {
        const r = await fetch("/api/office?inbox=1", {
          cache: "no-store",
          signal: controller.signal,
        });
        if ([401, 403].includes(r.status)) {
          set(null);
          gate(r.status);
          return;
        }
        if (!r.ok) return;
        const { feedback, introductions = [] } = await r.json();
        const seen = new Set(data.feedback.map((f) => f.id));
        const incoming = feedback.filter((f) => !seen.has(f.id));
        const changedContacts =
          introductions.map((c) => c.id).join(",") !==
          (data.introductions || []).map((c) => c.id).join(",");
        if (
          (incoming.length || changedContacts) &&
          !controller.signal.aborted
        ) {
          set({
            ...data,
            introductions,
            feedback: [...incoming, ...data.feedback],
          });
          if (incoming.length) notify("New feedback received");
        }
      } catch {
        /* Keep the current view during a temporary outage. */
      }
    }, 30000);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [data, busy]);
  const button = (text, fn, cls = "") => (
    <button type="button" className={cls} disabled={busy} onClick={fn}>
      {text}
    </button>
  );
  const rows = (list) =>
    list.length ? (
      list.map((p) => (
        <button
          key={p.code}
          className="record"
          onClick={() => go("Review", p.client, p.code)}
        >
          <span>
            {p.title} · {value(p)}
            <small>
              {owner(p)?.name} · {p.service} · Through {date(p.expires)}
            </small>
          </span>
          <b data-state={status(p)}>{status(p)}</b>
        </button>
      ))
    ) : (
      <p>No discounts to show.</p>
    );
  const matches = (...fields) =>
    fields.join(" ").toLowerCase().includes(query.trim().toLowerCase());
  const editing = page === "Edit discount";
  const profile = page === "New client" || page === "Edit client";
  if (data && page === "Studio")
    return (
      <Desk
        defaultClient={id}
        data={data}
        leave={go}
        expired={(s) => {
          set(null);
          gate(s);
        }}
      />
    );
  return (
    <div className="office">
      <div className="office-bar">
        <a href="/" className="word">
          Profiles <em>Downtown</em>
        </a>
        {data ? (
          <a target="_top" href={signout}>
            Sign out
          </a>
        ) : (
          <a href="/">← Salon</a>
        )}
      </div>
      <main>
        <div className="eyebrow">Staff only &nbsp; / &nbsp; Fort Myers</div>
        <h1>
          Back <em>office.</em>
        </h1>
        {data && (
          <>
            <div className="office-bar office-tabs">
              {[
                "Appointments",
                ...(data.canPrice ? ["Texts", "Stripe"] : []),
                "Clients",
                "Discounts",
                "Verify",
                "Gallery",
                "Pricing",
                "Reviews",
              ].map((n) => (
                <React.Fragment key={n}>
                  {button(
                    n === "Clients" && data.introductions?.length
                      ? "Clients · " + data.introductions.length + " new"
                      : n === "Reviews"
                        ? "Reviews & Reputation" +
                          (data.feedback.some((f) => f.state === "New")
                            ? " •"
                            : "")
                        : n === "Pricing"
                          ? "Pricing & tracking"
                          : n,
                    () => go(n),
                    page === n ? "pink" : "",
                  )}
                </React.Fragment>
              ))}
              {button("Test workspace", () => go("Studio"))}
              {button(
                "Refresh",
                () => {
                  updateCalendar((n) => n + 1);
                  sync();
                },
                "link",
              )}
            </div>
            <div role="status" className="booking-alert">
              {alerts.length > 0 &&
                button(
                  "Pending visits · " +
                    alerts
                      .map((v) => v.artist + " (" + v.total + ")")
                      .join(" · "),
                  () => go("Appointments"),
                  "link",
                )}
            </div>
            <p>
              {data.clients.length}{" "}
              {data.clients.length === 1 ? "client" : "clients"} &nbsp; · &nbsp;{" "}
              {active} active {active === 1 ? "discount" : "discounts"}
              &nbsp; · &nbsp;{" "}
              {data.passes.filter((p) => p.state === "redeemed").length}{" "}
              redeemed
            </p>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="panel" aria-busy={busy}>
          {!data ? (
            <>
              <h2>
                {auth === 403
                  ? "Account not authorized"
                  : auth === 401
                    ? "Staff login"
                    : busy
                      ? "Checking access…"
                      : "Connection unavailable"}
              </h2>
              {auth ? (
                <>
                  <p>
                    {auth === 403
                      ? "Switch to the ChatGPT account approved by the salon."
                      : "Sign in with the ChatGPT account approved by the salon to open the back office."}
                  </p>
                  <a
                    className="pink"
                    target="_top"
                    href={
                      auth === 403
                        ? signout
                        : "/signin-with-chatgpt?return_to=" +
                          encodeURIComponent(
                            directStudio
                              ? "/back-office/?studio=1"
                              : directReviews
                                ? "/back-office/?reviews=1"
                                : directPricing
                                  ? "/back-office/?pricing=1"
                                  : directCalendar
                                    ? "/back-office/?calendar=1"
                                    : directStripe
                                      ? "/back-office/?stripe=1"
                                      : directGallery
                                        ? "/back-office/?gallery=1"
                                        : directTexts
                                          ? "/back-office/?texts=1"
                                          : "/back-office/",
                          )
                    }
                  >
                    {auth === 403
                      ? "Sign out to switch accounts"
                      : "Sign in with ChatGPT"}
                  </a>
                </>
              ) : (
                !busy && button("Retry", () => sync(null, true))
              )}
            </>
          ) : (
            <>
              {page === "Stripe" && data.canPrice && <StripeSettings />}
              {page === "Gallery" && <GalleryManager />}
              {page === "Texts" && data.canPrice && (
                <TextSettings key={calendarTick} />
              )}
              {page === "Appointments" && (
                <Appointments
                  clients={data.clients}
                  refreshAlerts={() => updateAlerts((n) => n + 1)}
                  refreshKey={calendarTick}
                  expired={(s) => {
                    set(null);
                    gate(s);
                  }}
                  openClient={async (key) => {
                    if (await sync()) go("Client", key);
                  }}
                />
              )}
              {page === "Pricing" && (
                <>
                  {notice && <p role="status">{notice}</p>}
                  <Pricing {...{ data, busy, sync }} />
                </>
              )}
              {page === "Reviews" && (
                <>
                  {notice && <p role="status">{notice}</p>}
                  <Reputation
                    data={data}
                    busy={busy}
                    sync={sync}
                    lookup={lookup}
                    recover={(ref) => {
                      unit("percent");
                      go("Issue discount");
                      linkCase(ref);
                    }}
                  />
                </>
              )}
              {["Clients", "Discounts"].includes(page) && (
                <>
                  <div className="office-bar">
                    <h2>{page}</h2>
                    {button(
                      page === "Clients" || !data.clients.length
                        ? "+ New client"
                        : "+ Issue discount",
                      () => {
                        unit("percent");
                        go(
                          page === "Clients" || !data.clients.length
                            ? "New client"
                            : "Issue discount",
                        );
                      },
                      "pink",
                    )}
                  </div>
                  <input
                    type="search"
                    aria-label="Search records"
                    placeholder={
                      page === "Clients"
                        ? "Search name or contact"
                        : "Search client, offer, service or code"
                    }
                    value={query}
                    onChange={(e) => search(e.target.value)}
                  />
                  {page === "Clients" && (
                    <ZayaInbox {...{ data, busy, sync, go, matches }} />
                  )}
                  {page === "Clients" ? (
                    data.clients.some((c) => matches(c.name, c.contact)) ? (
                      data.clients
                        .filter((c) => matches(c.name, c.contact))
                        .map((c) => (
                          <button
                            key={c.id}
                            className="record"
                            onClick={() => go("Client", c.id)}
                          >
                            <span>
                              {c.name}
                              <small>{c.contact}</small>
                            </span>
                            ›
                          </button>
                        ))
                    ) : (
                      <p>
                        {query
                          ? "No saved clients found."
                          : "Add a client to issue the first single-use discount."}
                      </p>
                    )
                  ) : (
                    rows(
                      data.passes.filter((p) =>
                        matches(owner(p)?.name, p.title, p.service, p.code),
                      ),
                    )
                  )}
                </>
              )}
              {profile && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    sync({
                      action: "client",
                      id: client?.id,
                      version: client?.version,
                      ...Object.fromEntries(new FormData(e.target)),
                    });
                  }}
                >
                  <h2>{page}</h2>
                  <label>
                    Name
                    <input
                      name="name"
                      required
                      maxLength={90}
                      defaultValue={client?.name}
                    />
                  </label>
                  <label>
                    Phone or email
                    <input
                      name="contact"
                      maxLength={150}
                      defaultValue={client?.contact}
                    />
                  </label>
                  <label>
                    Service preferences
                    <textarea
                      name="notes"
                      maxLength={600}
                      placeholder="Leave out payment and health information"
                      defaultValue={client?.notes}
                    />
                  </label>
                  <div className="office-actions">
                    <button className="pink" disabled={busy}>
                      Save client
                    </button>
                    {button("Cancel", () =>
                      go(client ? "Client" : "Clients", id),
                    )}
                  </div>
                </form>
              )}
              {page === "Client" && client && (
                <>
                  <div className="office-bar">
                    <h2>{client.name}</h2>
                    {button("Edit client", () => go("Edit client", id))}
                  </div>
                  <p>{client.contact}</p>
                  <p>{client.notes}</p>
                  {button("Plan pilot visit", () => go("Studio", id))}
                  <div className="office-bar">
                    <h3>Discount history</h3>
                    {button(
                      "+ Issue discount",
                      () => {
                        unit("percent");
                        go("Issue discount", id);
                      },
                      "pink",
                    )}
                  </div>
                  {rows(data.passes.filter((p) => p.client === id))}
                </>
              )}
              {(editing || page === "Issue discount") && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const fields = Object.fromEntries(new FormData(e.target));
                    sync({
                      ...fields,
                      amount: Number(fields.amount),
                      kind,
                      action: editing ? "edit" : "issue",
                      feedback_id: recovery,
                      code,
                      version: pass?.version,
                    });
                  }}
                >
                  <h2>{page}</h2>
                  {editing ? (
                    <p>
                      {client.name} · Changes apply to the existing QR code.
                    </p>
                  ) : (
                    <label>
                      Client
                      <select required name="client" defaultValue={id}>
                        <option value="">Choose a client</option>
                        {data.clients.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} {c.contact}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  <label>
                    Offer name
                    <input
                      name="title"
                      required
                      maxLength={60}
                      placeholder="Birthday treat"
                      defaultValue={recovery ? "Service recovery" : pass?.title}
                    />
                  </label>
                  <div className="office-actions">
                    <label>
                      Amount
                      <input
                        name="amount"
                        required
                        type="number"
                        min="1"
                        max={kind === "percent" ? 100 : 9999}
                        defaultValue={pass?.amount}
                      />
                    </label>
                    <label>
                      Type
                      <select
                        value={kind}
                        onChange={(e) => unit(e.target.value)}
                      >
                        <option value="percent">% off</option>
                        <option value="dollars">$ off</option>
                      </select>
                    </label>
                  </div>
                  <label>
                    Service
                    <select name="service" defaultValue={pass?.service}>
                      <option>All services</option>
                      {treatmentSections.map(({ section, entries }) => (
                        <optgroup key={section} label={section}>
                          {entries.map((t) => (
                            <option key={t.id}>{t.name}</option>
                          ))}
                        </optgroup>
                      ))}
                      {services.map((g) => (
                        <optgroup key={g.id} label={g.name}>
                          {g.items.map((i, j) => (
                            <option key={j}>{i.name}</option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </label>
                  <label>
                    Valid through (Fort Myers time)
                    <input
                      required
                      type="date"
                      name="expires"
                      min={data.today}
                      defaultValue={
                        pass?.expires >= data.today ? pass.expires : ""
                      }
                    />
                  </label>
                  <div className="office-actions">
                    <button disabled={busy} className="pink">
                      {editing ? "Save changes" : "Create single-use QR"}
                    </button>
                    {button("Cancel", () =>
                      go(
                        pass ? "Review" : client ? "Client" : "Discounts",
                        id,
                        code,
                      ),
                    )}
                  </div>
                </form>
              )}
              {page === "Verify" && (
                <>
                  <h2>Verify a discount</h2>
                  <p>
                    Scan with your phone camera or choose a QR image here.
                    Scanning only opens the offer for review.
                  </p>
                  <label>
                    QR photo
                    <input
                      type="file"
                      accept="image/*"
                      disabled={busy}
                      onChange={async (e) => {
                        const f = e.target.files[0];
                        if (!f) return;
                        e.target.value = "";
                        wait(true);
                        try {
                          const input = parseCode(await scan(f));
                          if (input)
                            await sync({ action: "verify", code: input });
                          else
                            warn("Could not read photo. Enter the code below.");
                        } catch {
                          warn("Could not read photo. Enter the code below.");
                        } finally {
                          wait(false);
                        }
                      }}
                    />
                  </label>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      sync({
                        action: "verify",
                        code: parseCode(e.target.elements.manual.value),
                      });
                    }}
                  >
                    <label>
                      Code or QR link
                      <input name="manual" required />
                    </label>
                    <button className="pink" disabled={busy}>
                      Look up discount
                    </button>
                  </form>
                </>
              )}
              {page === "Review" && pass && (
                <div className="review">
                  <div>
                    <b data-state={status(pass)}>{status(pass)}</b>
                    <h2>{value(pass)}</h2>
                    <h3>{pass.title}</h3>
                    <p>
                      {pass.service} · Valid through {date(pass.expires)}
                    </p>
                    {button(
                      client.name + " · View client",
                      () => go("Client", id),
                      "link",
                    )}
                    <p>{client.contact}</p>
                    {pass.checked && (
                      <small>
                        {pass.checks} staff checks · Last verified{" "}
                        {new Date(pass.checked).toLocaleString("en-US", {
                          timeZone: "America/New_York",
                        })}{" "}
                        ET
                      </small>
                    )}
                    {pass.amounts && (
                      <>
                        <h3>{pass.redeemed_service}</h3>
                        <Receipt amounts={pass.amounts} />
                      </>
                    )}
                    {pass.closed && (
                      <p>
                        Closed{" "}
                        {new Date(pass.closed).toLocaleString("en-US", {
                          timeZone: "America/New_York",
                        })}{" "}
                        ET
                      </p>
                    )}
                    {status(pass) === "active" &&
                      (confirm === "redeem" ? (
                        <Redeem
                          {...{ client, pass, sync, busy }}
                          prices={data.prices}
                          cancel={() => ask("")}
                        />
                      ) : confirm ? (
                        <>
                          <p>
                            Confirm cancellation for {client.name}? This
                            permanently closes the code.
                          </p>
                          <div className="office-actions">
                            {button(
                              "Confirm " + confirm,
                              () =>
                                sync({
                                  action: confirm,
                                  code,
                                  version: pass.version,
                                }),
                              "pink",
                            )}
                            {button("Cancel", () => ask(""))}
                          </div>
                        </>
                      ) : (
                        <div className="office-actions">
                          {button("Redeem", () => ask("redeem"), "pink")}
                          {button("Edit discount", () => {
                            unit(pass.kind);
                            go("Edit discount", id, code);
                          })}
                          {button("Void", () => ask("void"))}
                        </div>
                      ))}
                    {!confirm &&
                      button(
                        "Copy offer to a new QR",
                        () => {
                          unit(pass.kind);
                          go("Issue discount", "", code);
                        },
                        "link",
                      )}
                  </div>
                  {status(pass) === "active" ? (
                    <Ticket key={code} pass={pass} />
                  ) : (
                    <code>{code}</code>
                  )}
                </div>
              )}
            </>
          )}
        </div>
        {data && (
          <p>
            Apply redeemed discounts at the register. No card payment is taken
            here.
          </p>
        )}
      </main>
    </div>
  );
}
