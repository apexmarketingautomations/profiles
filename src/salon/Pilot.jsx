import React, { useEffect, useState } from "react";
import {
  CalendarBlank,
  Clock,
  Plus,
  ArrowRight,
  CheckCircle,
  Trash,
} from "@phosphor-icons/react";
import { services, team, officialBooking } from "./data";
import {
  automaticArtistsFor,
  durationFor,
  prettyDay,
  floridaToday,
  groupFor,
} from "./schedule";
import {
  initial,
  transition,
  slots,
  itinerary,
  sum,
  clock,
  money,
  addDays,
  suggestedDate,
  nextOpening,
  firstOpen,
  menu,
  quote,
  time,
} from "./ledger";
import "./office.css";
import "./pilot.css";

export function Button({ children, onClick, primary = false, ...rest }) {
  return (
    <button
      type="button"
      className={primary ? "pink" : ""}
      onClick={onClick}
      {...rest}
    >
      {children}
    </button>
  );
}
export function Amount({ label, value, change, max = 10000, min = 0 }) {
  return (
    <label>
      {label}
      <input
        type="number"
        required
        min={min}
        max={max}
        step=".01"
        value={value}
        onChange={(e) => change(e.target.value)}
      />
    </label>
  );
}
export const cents = (value) => Math.round(Number(value) * 100);
export function Line({ label, value, highlight = false }) {
  return (
    <div className={"pd-line" + (highlight ? " pd-total" : "")}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
export function GuestChoice({
  clients,
  value,
  change,
  blank = "Select a client",
}) {
  return (
    <label>
      Client
      <select
        aria-label="Client"
        value={value}
        onChange={(e) => change(e.target.value)}
      >
        <option value="">{blank}</option>
        {clients.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name} {c.contact}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Portrait({ artist }) {
  const photo = team.find((p) => p.name === artist)?.photo || "hair";
  return (
    <img className="pd-avatar" alt="" src={"/salon/" + photo + "-sm.webp"} />
  );
}
const newItem = (name, artist) => {
  const service = menu.includes(name) ? name : menu[0];
  const options = automaticArtistsFor(service);
  return {
    service,
    artist: options.find((p) => p.name === artist)?.name || options[0].name,
  };
};
export function Planner({
  db,
  clients,
  existing,
  date: day,
  submit,
  busy,
  defaultClient = "",
  seed = {},
  invite = false,
}) {
  const today = floridaToday();
  const [items, edit] = useState(
    existing?.items || [newItem(seed.service, seed.artist)],
  );
  const [client, choose] = useState(existing?.client || defaultClient);
  const [date, setDate] = useState(() =>
    suggestedDate(
      db,
      day || firstOpen(addDays(today, 1)),
      items,
      existing?.id,
      new Date(),
      client,
    ),
  );
  const [notes, describe] = useState(existing?.notes || seed.notes || "");
  const [start, pick] = useState(null);
  const available = slots(db, date, items, existing?.id, new Date(), client);
  const selected = available.includes(start);
  const later = React.useMemo(() => {
    if (available.length || !date || date < today || date >= addDays(today, 90))
      return null;
    return nextOpening(
      db,
      addDays(date, 1),
      items,
      existing?.id,
      new Date(),
      client,
    );
  }, [available.length, date, today, db, items, existing?.id, client]);
  useEffect(() => {
    if (!selected && start !== null) pick(null);
  }, [selected, start]);
  const plan = itinerary(db, items, start ?? 600);
  if (existing)
    plan.forEach((i, n) => {
      i.price = existing.items[n].price;
      i.cash = existing.items[n].cash;
    });
  const update = (next) => {
    edit(next);
    pick(null);
  };
  const ready = !!date && (!clients || client);
  const save = (action) =>
    submit({ action, id: existing?.id, items, client, date, start, notes });
  return (
    <div className="pd-grid">
      <div>
        {clients && !existing && (
          <GuestChoice
            clients={clients}
            value={client}
            change={(value) => {
              choose(value);
              pick(null);
            }}
          />
        )}
        <div className="eyebrow">01 &nbsp; Services</div>
        {items.map(({ service, artist }, index) => (
          <div key={index} className="pd-item">
            <div className="pd-pair">
              <Portrait artist={artist} />
              <strong>{durationFor(service)} min</strong>
              {!existing && items.length > 1 && (
                <Button
                  aria-label={"Remove " + service}
                  onClick={() => update(items.filter((_, i) => i !== index))}
                >
                  <Trash />
                </Button>
              )}
            </div>
            <label>
              Service
              <select
                disabled={!!existing}
                value={service}
                onChange={(e) =>
                  update(
                    items.map((s, i) =>
                      i === index ? newItem(e.target.value, artist) : s,
                    ),
                  )
                }
              >
                {services.map((g) => (
                  <optgroup key={g.id} label={g.name}>
                    {g.items.map((s) => (
                      <option key={s.name}>{s.name}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
            <label>
              Artist
              <select
                disabled={!!existing}
                value={artist}
                onChange={(e) =>
                  update(
                    items.map((s, i) =>
                      i === index ? newItem(service, e.target.value) : s,
                    ),
                  )
                }
              >
                {automaticArtistsFor(service).map((p) => (
                  <option key={p.name}>{p.name}</option>
                ))}
              </select>
            </label>
          </div>
        ))}
        {!existing && items.length < 5 && (
          <Button
            onClick={() =>
              update([
                ...items,
                newItem(
                  items[0].service === "Manicures" ? "Pedicures" : menu[0],
                  items[0].artist,
                ),
              ])
            }
          >
            <Plus /> Add service
          </Button>
        )}
        <div className="eyebrow">02 &nbsp; Time in Fort Myers</div>
        <label>
          Visit date
          <input
            type="date"
            value={date}
            min={today}
            max={addDays(today, 90)}
            onChange={(e) => {
              setDate(e.target.value);
              pick(null);
            }}
          />
        </label>
        <div className="pd-times">
          {available.map((m) => (
            <Button
              key={m}
              primary={m === start}
              aria-pressed={m === start}
              onClick={() => pick(m)}
            >
              {clock(m)}
            </Button>
          ))}
        </div>
        {!available.length && (
          <div role="status">
            <p>
              {date
                ? "No openings for this combination on the selected date."
                : "Choose a visit date."}
            </p>
            {later && (
              <Button
                onClick={() => {
                  setDate(later.date);
                  pick(later.start);
                }}
              >
                Next opening · {prettyDay(later.date)} at {clock(later.start)}
              </Button>
            )}
          </div>
        )}
        {!existing && (
          <label>
            Look or service notes
            <textarea
              rows={3}
              maxLength={500}
              placeholder="Describe the finish or style. Use sample details only."
              value={notes}
              onChange={(e) => describe(e.target.value)}
            />
          </label>
        )}
      </div>
      <div className="pd-bill">
        <img
          className="pd-cover"
          alt=""
          src={"/salon/" + groupFor(items[0].service).id + "-sm.webp"}
        />
        <div className="eyebrow">Pilot estimate</div>
        <h3>
          {date && Number.isFinite(Date.parse(date))
            ? prettyDay(date)
            : "Select a date"}
        </h3>
        <div className="pd-pair">
          <Clock />
          {selected
            ? clock(start) + " – " + clock(plan.at(-1).end)
            : "Choose a start time"}
        </div>
        {plan.map((i, n) => (
          <Line
            key={n}
            label={i.service + " · " + i.artist}
            value={money(i.price)}
          />
        ))}
        <Line
          label="Regular total"
          value={money(sum(plan, "price"))}
          highlight
        />
        {!existing?.deposit && (
          <Line
            label="Paid entirely in cash"
            value={money(sum(plan, "cash"))}
          />
        )}
        <small>
          Sample prices before tip. The cash discount is available to everyone
          paying the full amount in cash. An online deposit uses regular
          pricing.
        </small>
        <div className="office-actions">
          <Button
            disabled={busy || !ready || !selected}
            primary
            onClick={() => save(existing ? "move" : "book")}
          >
            {existing ? "Confirm new time" : "Confirm pilot visit"}{" "}
            <ArrowRight />
          </Button>
          {clients && !existing && (
            <Button disabled={!ready || busy} onClick={() => save("wait")}>
              Join waitlist
            </Button>
          )}
        </div>
        <small>
          {invite || clients
            ? "Saves to the private pilot calendar."
            : "Saved in this tab only."}{" "}
          No real reservation or charge.
        </small>
      </div>
    </div>
  );
}
export async function request(path, body) {
  const res = await fetch(
    "/api/pilot" + path,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : { cache: "no-store" },
  );
  const result = await res.json();
  if (!res.ok)
    throw Object.assign(new Error(result.error || "Unable to load pilot."), {
      status: res.status,
    });
  return result;
}
export function Download({ name, text, children, type = "text/plain" }) {
  return (
    <a
      download={name}
      href={"data:" + type + ";charset=utf-8," + encodeURIComponent(text)}
    >
      {children} ↓
    </a>
  );
}
export function CalendarFile({ visit: v }) {
  const d = v.date.replaceAll("-", "");
  const at = (m) => d + "T" + time(m).replace(":", "") + "00";
  const data = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Profiles//Pilot//EN",
    "BEGIN:VEVENT",
    "UID:" + v.id + "@profiles-pilot",
    "DTSTAMP:" +
      new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) +
      "Z",
    "DTSTART;TZID=America/New_York:" + at(v.start),
    "DTEND;TZID=America/New_York:" + at(v.items.at(-1).end),
    "SUMMARY:Pilot only - Profiles Downtown sample visit",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
  return (
    <Download type="text/calendar" name="Profiles-pilot.ics" text={data}>
      Sample calendar file
    </Download>
  );
}
export function Receipt({ visit: v }) {
  const r = v.receipt;
  const rows = [
    ["Regular price", r.price],
    ["Cash discount", -r.discount],
    ["Offer", -r.promo],
    ["Service total", r.sales],
    ["Deposit paid", -r.deposit],
    ["Gift / member credit", -r.used],
    ["Tip", r.tip],
    ["Final payment", r.due],
  ];
  const text = [
    "PROFILES DOWNTOWN · SIMULATION ONLY",
    v.status + " · " + v.id,
    v.date,
    ...v.items.map((i) => i.service + " / " + i.artist + "  " + money(i.price)),
    ...rows.map(([k, n]) => k + "  " + money(n)),
    "Method · " + r.method,
    "No funds collected.",
  ].join("\n");
  return (
    <div className="pd-bill">
      <div className="eyebrow">Pilot receipt · {v.status}</div>
      <h3>
        {v.id.slice(0, 8)} · {r.method}
      </h3>
      {rows.map(([k, n]) => (
        <Line
          key={k}
          label={k}
          value={money(n)}
          highlight={k === "Final payment"}
        />
      ))}
      <Download name={"Pilot-" + v.id.slice(0, 8) + ".txt"} text={text}>
        Download receipt
      </Download>
      <p>Simulation only. No funds collected.</p>
    </div>
  );
}
export function Checkout({
  db,
  v,
  passes = [],
  submit,
  busy,
  publicDemo = false,
}) {
  const [method, pay] = useState("card"),
    [tip, setTip] = useState("0"),
    [credit, useCredit] = useState(""),
    [code, apply] = useState("");
  const eligible = passes.filter(
    (p) =>
      p.client === v.client &&
      p.state === "active" &&
      p.expires >= floridaToday() &&
      v.items.some(
        (i) => p.service === "All services" || p.service === i.service,
      ),
  );
  const input = { method, tip: cents(tip), credit, code };
  let bill, error;
  try {
    if (code && !eligible.some((p) => p.code === code))
      throw new Error("Reselect the offer.");
    bill = quote(db, v, {
      ...input,
      pass: eligible.find((p) => p.code === code),
    });
  } catch (e) {
    error = e.message;
  }
  return (
    <form
      className="pd-bill"
      onSubmit={(e) => {
        e.preventDefault();
        if (bill) submit({ action: "checkout", id: v.id, ...input });
      }}
    >
      <div className="eyebrow">Simulated checkout</div>
      <h3>Payment method</h3>
      <div className="office-actions">
        {[
          ["card", "Card at desk"],
          ["cash", "Cash"],
          ["online", "Online"],
        ].map(([m, l]) => (
          <Button primary={method === m} key={m} onClick={() => pay(m)}>
            {l}
          </Button>
        ))}
      </div>
      <small>
        Regular price applies to credit and debit. Cash savings apply to full
        cash payments without an online deposit or gift or member credit.
      </small>
      {eligible.length > 0 && (
        <label>
          Offer preview · original stays valid
          <select value={code} onChange={(e) => apply(e.target.value)}>
            <option value="">No offer</option>
            {eligible.map((p) => (
              <option key={p.code} value={p.code}>
                {p.title} · {p.code.slice(-5)}
              </option>
            ))}
          </select>
        </label>
      )}
      {!publicDemo && (
        <label>
          Gift or member credit
          <select value={credit} onChange={(e) => useCredit(e.target.value)}>
            <option value="">No credit</option>
            {db.credits
              .filter((c) => c.balance && (!c.client || c.client === v.client))
              .map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} · {money(c.balance)}
                </option>
              ))}
          </select>
        </label>
      )}
      <Amount label="Tip ($)" value={tip} change={setTip} max={1000} />
      {bill ? (
        <>
          <Line label="Regular price" value={money(bill.price)} />
          <Line label="Cash savings" value={money(bill.discount)} />
          {!!bill.promo && (
            <Line label="Offer savings" value={money(bill.promo)} />
          )}
          {!!bill.deposit && (
            <Line label="Deposit" value={money(-bill.deposit)} />
          )}
          {!!bill.used && <Line label="Credit" value={money(-bill.used)} />}
          <Line label="Due with tip" value={money(bill.due)} highlight />
          {!publicDemo && (
            <>
              <Line
                label="Estimated fees incl. deposit"
                value={money(bill.processing)}
              />
              <Line label="Service sales less fees" value={money(bill.net)} />
            </>
          )}
          <button className="pink" disabled={busy}>
            Simulate payment · {money(bill.due)}
          </button>
        </>
      ) : (
        <p role="alert">{error}</p>
      )}
      <small>No card details required. No funds collected.</small>
    </form>
  );
}
const demoKey = "profiles-preview-book";
export default function GuestPilot() {
  const [token] = useState(() =>
    new URLSearchParams(location.hash.slice(1)).get("invite"),
  );
  const [data, set] = useState(null),
    [update, notify] = useState(""),
    [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [visit, select] = useState(null),
    [seed] = useState(() => {
      try {
        return JSON.parse(sessionStorage.getItem("pilot-look")) || {};
      } catch {
        return {};
      }
    });
  async function load() {
    try {
      warn("");
      if (token) set(await request("/guest", { action: "open", token }));
      else
        set({
          state: JSON.parse(sessionStorage.getItem(demoKey)) || initial(),
        });
    } catch (e) {
      warn(e.message);
    }
  }
  useEffect(() => {
    sessionStorage.removeItem("pilot-look");
    load();
  }, []);
  useEffect(() => {
    if (!data || !token || busy || visit) return;
    let cancelled = false,
      refreshing = false;
    const refresh = async () => {
      if (document.hidden || refreshing) return;
      refreshing = true;
      try {
        const response = await request("/guest", {
          action: "open",
          token,
          version: data.version,
          day: data.day,
        });
        if (cancelled) return;
        if (response.state) {
          set(response);
          notify(
            "The calendar changed. Check the time and estimate before confirming.",
          );
        } else notify("");
      } catch (e) {
        if (cancelled) return;
        if (e.status === 400) {
          set(null);
          warn(e.message);
        } else notify("Calendar refresh paused. We’ll check again shortly.");
      } finally {
        refreshing = false;
      }
    };
    const timer = setInterval(refresh, 20000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [data, token, busy, visit]);
  async function submit(a) {
    wait(true);
    warn("");
    try {
      if (token) {
        const result = await request("/guest", {
          ...a,
          token,
          version: data.version,
        });
        select({
          id: result.reference,
          date: a.date,
          start: a.start,
          items: itinerary(data.state, a.items, a.start),
        });
      } else {
        const db = structuredClone(data.state);
        const id = transition(
          db,
          { ...a, client: "guest" },
          { clients: [{ id: "guest" }] },
        );
        sessionStorage.setItem(demoKey, JSON.stringify(db));
        set({ state: db });
        select(db.visits.find((v) => v.id === id));
      }
      window.scrollTo(0, 0);
    } catch (e) {
      if (e.status === 409) await load();
      warn(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="office pd-guest">
      <div className="office-bar">
        <a className="word" href="/">
          Profiles <em>Downtown</em>
        </a>
        <a href={officialBooking} rel="noreferrer" target="_blank">
          Request a salon visit
        </a>
      </div>
      <main>
        <div className="eyebrow">
          Fort Myers · {token ? "Invited pilot" : "Interactive demo"}
        </div>
        <h1>
          {visit ? "Visit " : "Plan your "}
          <em>{visit ? "preview." : "visit."}</em>
        </h1>
        <p>
          Sample appointments and prices only.{" "}
          <a href={officialBooking} target="_blank" rel="noreferrer">
            Request an appointment with the salon.
          </a>
        </p>
        {error && <p role="alert">{error}</p>}
        {update && !visit && data && <p role="status">{update}</p>}
        {data && !visit && (
          <Planner
            db={data.state}
            defaultClient={token ? "" : "guest"}
            seed={seed}
            invite={!!token}
            submit={submit}
            busy={busy}
          />
        )}
        {!data && !error && <p>Opening calendar…</p>}
        {visit && (
          <div className="pd-grid">
            <div>
              <CheckCircle size={38} color="#ff72b6" />
              <h2>
                {visit.status === "Cancelled"
                  ? "Sample cancelled"
                  : "Pilot " + visit.id.slice(0, 8)}
              </h2>
              <h3>{prettyDay(visit.date)}</h3>
              {visit.items.map((i, n) => (
                <Line
                  key={n}
                  label={i.service + " · " + i.artist}
                  value={clock(i.begin)}
                />
              ))}
              {visit.status !== "Cancelled" && <CalendarFile visit={visit} />}
              {token ? (
                <p>
                  Added to the shared pilot calendar. This invitation is now
                  closed.
                </p>
              ) : (
                <div className="office-actions">
                  <Button onClick={() => select(null)}>Plan another</Button>
                  {visit.status === "Booked" && (
                    <Button
                      onClick={() => submit({ action: "cancel", id: visit.id })}
                    >
                      Cancel sample
                    </Button>
                  )}
                </div>
              )}
            </div>
            {visit.status === "Booked" && (
              <Checkout
                db={data.state}
                v={visit}
                submit={submit}
                busy={busy}
                publicDemo
              />
            )}
            {visit.receipt && <Receipt visit={visit} />}
          </div>
        )}
      </main>
    </div>
  );
}
