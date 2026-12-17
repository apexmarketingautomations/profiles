import React, { useState } from "react";
import {
  artists,
  menu,
  regular,
  fee,
  money,
  clock,
  report,
  addDays,
  dayOf,
  sum,
} from "./ledger";
import { floridaToday, prettyDay } from "./schedule";
import {
  Button,
  Amount,
  GuestChoice,
  Line,
  Portrait,
  Download,
  request,
  cents,
} from "./Pilot";
const form = (e) => {
  e.preventDefault();
  return Object.fromEntries(new FormData(e.currentTarget));
};
const fmt = (s) =>
  new Date(s).toLocaleString("en-US", {
    timeZone: "America/New_York",
    dateStyle: "short",
    timeStyle: "short",
  });
const dollars = (n) => (n / 100).toFixed(2);
function Range({ from, to, start, end }) {
  return (
    <div className="office-actions">
      <label>
        From
        <input
          type="date"
          value={from}
          max={to}
          onChange={(e) =>
            e.target.value && e.target.value <= to && start(e.target.value)
          }
        />
      </label>
      <label>
        Through
        <input
          type="date"
          min={from}
          value={to}
          onChange={(e) => e.target.value >= from && end(e.target.value)}
        />
      </label>
    </div>
  );
}
function useReport(db) {
  const today = floridaToday(),
    [from, start] = useState(addDays(today, -6)),
    [to, end] = useState(today);
  return {
    ...report(db, from, to),
    from,
    to,
    range: <Range {...{ from, to, start, end }} />,
  };
}
export function Pricing({ db, busy, run }) {
  const [service, choose] = useState(menu[0]),
    [cash, setCash] = useState(dollars(db.prices[service]));
  const [r, edit] = useState(
    Object.fromEntries(
      Object.entries(db.rates).map(([k, v]) => [k, dollars(v)]),
    ),
  );
  const rates = Object.fromEntries(
    Object.entries(r).map(([k, v]) => [k, cents(v)]),
  );
  const [posted, override] = useState(
    db.posted[service] ? dollars(db.posted[service]) : "",
  );
  const [split, allowSplit] = useState(!!db.split[service]);
  const price = posted ? cents(posted) : regular(rates, cents(cash), split);
  const settings = [
    ["online", "Online rate (%)"],
    ["onlineFixed", "Online fixed ($)"],
    ["card", "In person (%)"],
    ["cardFixed", "In person fixed ($)"],
  ];
  return (
    <>
      <div className="pd-grid">
        <div>
          <div className="eyebrow">Price calculator</div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run({
                action: "price",
                split,
                service,
                cash: cents(cash),
                posted: posted ? cents(posted) : null,
              });
            }}
          >
            <label>
              Service
              <select
                value={service}
                onChange={(e) => {
                  choose(e.target.value);
                  allowSplit(!!db.split[e.target.value]);
                  override(
                    db.posted[e.target.value]
                      ? dollars(db.posted[e.target.value])
                      : "",
                  );
                  setCash(dollars(db.prices[e.target.value]));
                }}
              >
                {menu.map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <Amount
              label="Target after processing / cash price ($)"
              value={cash}
              min={1}
              max={1000}
              change={setCash}
            />
            <label>
              Automatic pricing basis
              <select
                value={split ? "two" : "one"}
                onChange={(e) => allowSplit(e.target.value === "two")}
              >
                <option value="one">One payment</option>
                <option value="two">Deposit + balance</option>
              </select>
            </label>
            <label>
              Custom regular price ($) · optional
              <input
                type="number"
                step="0.01"
                min={cash}
                max="1200"
                value={posted}
                placeholder={
                  "Automatic · " + money(regular(rates, cents(cash), split))
                }
                onChange={(e) => override(e.target.value)}
              />
            </label>
            <button disabled={busy} className="pink">
              Save service price
            </button>
          </form>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run({ action: "rates", rates });
            }}
          >
            <h3>Domestic card estimates</h3>
            <div className="office-actions">
              {settings.map(([k, label]) => (
                <Amount
                  key={k}
                  label={label}
                  value={r[k]}
                  change={(x) => edit({ ...r, [k]: x })}
                  max={k.endsWith("Fixed") ? 5 : 10}
                />
              ))}
            </div>
            <button disabled={busy}>Save processing rates</button>
          </form>
        </div>
        <div className="pd-bill">
          <div className="eyebrow">Preview · {service}</div>
          <Line label="Regular price" value={money(price)} highlight />
          <Line label="Full cash price" value={money(cents(cash))} />
          <Line label="Cash discount" value={money(price - cents(cash))} />
          {price < regular(rates, cents(cash), split) && (
            <p role="alert">This price may leave you below your target.</p>
          )}
          <Line
            label="Net online"
            value={money(price - fee(rates, "online", price))}
          />
          <Line
            label="Net at desk"
            value={money(price - fee(rates, "card", price))}
          />
          <small>
            {split
              ? "The two-payment estimate covers an online deposit and one balance payment with a cent for rounding."
              : "Automatic pricing uses the higher cost of a single online or in-person charge, rounded up to the cent."}{" "}
            Credit and debit use the same posted price. No surcharge. Tips,
            offers, split payments and refunds can change the actual net.
          </small>
        </div>
      </div>
      <p>
        Save rates and service prices separately. The pilot locks prices at
        booking. The public demo uses sample defaults.
      </p>
      <details>
        <summary>Saved menu · regular / cash</summary>
        {menu.map((n) => (
          <Line
            key={n}
            label={n}
            value={
              money(
                db.posted[n] ?? regular(db.rates, db.prices[n], db.split[n]),
              ) +
              " / " +
              money(db.prices[n])
            }
          />
        ))}
      </details>
    </>
  );
}
export function Inventory({ db, busy, run }) {
  return (
    <>
      <div className="pd-stats">
        <div>
          <small>Products</small>
          <strong>{db.stock.length}</strong>
        </div>
        <div>
          <small>Low stock</small>
          <strong>{db.stock.filter((i) => i.count <= i.low).length}</strong>
        </div>
        <div>
          <small>At cost</small>
          <strong>
            {money(db.stock.reduce((s, i) => s + i.cost * i.count, 0))}
          </strong>
        </div>
      </div>
      <form
        onSubmit={async (e) => {
          const el = e.currentTarget,
            f = form(e);
          if (
            await run({
              action: "product",
              ...f,
              count: +f.count,
              cost: cents(f.cost),
              low: +f.low,
            })
          )
            el.reset();
        }}
      >
        <div className="office-actions">
          <label>
            Product
            <input required name="name" maxLength={80} />
          </label>
          <label>
            Vendor
            <input name="vendor" maxLength={80} />
          </label>
        </div>
        <div className="office-actions">
          <label>
            Unit cost ($)
            <input name="cost" type="number" required step=".01" min={0} />
          </label>
          <label>
            On hand
            <input name="count" type="number" required min={0} />
          </label>
          <label>
            Reorder at
            <input name="low" type="number" min={0} required defaultValue={3} />
          </label>
        </div>
        <button className="pink" disabled={busy}>
          Add product
        </button>
      </form>
      {db.stock.map((i) => (
        <form
          className="case-row"
          key={i.id}
          onSubmit={(e) => {
            const f = form(e);
            run({
              action: "stock",
              id: i.id,
              change: (f.op === "Receive" ? 1 : -1) * Number(f.qty),
            });
          }}
        >
          <div className="office-bar">
            <h3>{i.name}</h3>
            <b data-state={i.count <= i.low ? "active" : ""}>
              {i.count} on hand {i.count <= i.low ? "· Reorder" : ""}
            </b>
          </div>
          <small>
            {i.vendor} · {money(i.cost)} per unit
          </small>
          <div className="office-actions">
            <label>
              Movement
              <select name="op">
                <option>Receive</option>
                <option>Use</option>
              </select>
            </label>
            <label>
              Units
              <input
                type="number"
                name="qty"
                required
                min="1"
                defaultValue={1}
              />
            </label>
            <button disabled={busy}>Update stock</button>
          </div>
        </form>
      ))}
    </>
  );
}
export function Credits({ clients, client, db, run, busy }) {
  const [id, choose] = useState(""),
    [amount, set] = useState("25");
  return (
    <>
      <h3>Gift cards &amp; member balances</h3>
      <p>
        Create simulated stored value. Choose a client to restrict it to that
        member. No purchase, auto-renewal or real gift liability.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run({ action: "credit", client: id, amount: cents(amount) });
        }}
      >
        <GuestChoice
          clients={clients}
          value={id}
          change={choose}
          blank="Gift card · any pilot guest"
        />
        <Amount
          label="Credit ($)"
          value={amount}
          change={set}
          min={0.01}
          max={1000}
        />
        <button disabled={busy} className="pink">
          Issue pilot credit
        </button>
      </form>
      {db.credits.map((c) => (
        <div key={c.code} className="case-row">
          <Line
            label={c.kind + " · " + (c.client ? client(c.client) : "Any guest")}
            value={money(c.balance)}
          />
          <code>{c.code}</code>
          <small>
            Issued {money(c.amount)} · {fmt(c.stamp)}
          </small>
        </div>
      ))}
    </>
  );
}
export function Team({ db, run, busy }) {
  const { payroll, range, from, to } = useReport(db);
  const csv = [
    "Artist,Hours,Service sales USD,Commission USD,Tips USD,Commission plus tips USD",
    ...payroll.map((p) =>
      [
        p.artist,
        (p.minutes / 60).toFixed(2),
        dollars(p.sales),
        dollars(p.commission),
        dollars(p.tip),
        dollars(p.commission + p.tip),
      ].join(","),
    ),
  ].join("\r\n");
  return (
    <>
      {range}
      <Download
        text={csv}
        type="text/csv"
        name={"Team-" + from + "-" + to + ".csv"}
      >
        Export payroll inputs
      </Download>
      <p>
        Completed shifts count on their start date. Commissions use discounted
        service sales at checkout. Tips split by service price. No wage, tax or
        payroll processing.
      </p>
      {payroll.map((p) => {
        const artist = p.artist,
          shift = db.shifts.find((i) => i.artist === artist && !i.end);
        return (
          <div key={artist} className="case-row">
            <div className="office-bar">
              <div className="pd-pair">
                <Portrait artist={artist} />
                <strong>{artist}</strong>
              </div>
              <Button
                primary={!!shift}
                disabled={busy}
                onClick={() => run({ action: "shift", artist })}
              >
                {shift ? "Clock out" : "Clock in"}
              </Button>
            </div>
            {shift && <small>On shift since {fmt(shift.start)} ET</small>}
            <Line
              label={
                (p.minutes / 60).toFixed(2) +
                " hours · " +
                money(p.sales) +
                " sales"
              }
              value={
                money(p.commission) + " commission + " + money(p.tip) + " tips"
              }
            />
            <details>
              <summary>Commission rate · {db.commissions[artist]}%</summary>
              <form
                className="office-actions"
                onSubmit={(e) => {
                  const f = form(e);
                  run({ action: "commission", artist, percent: +f.percent });
                }}
              >
                <label>
                  Future checkouts (%)
                  <input
                    type="number"
                    name="percent"
                    defaultValue={db.commissions[artist]}
                    min="0"
                    max="100"
                    required
                  />
                </label>
                <button disabled={busy}>Update rate</button>
              </form>
            </details>
          </div>
        );
      })}
    </>
  );
}
function Trend({ db, from, to }) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(to, i - 6))
    .filter((d) => d >= from)
    .map((d) => ({ d, n: report(db, d, d).totals.services }));
  const peak = Math.max(1, ...days.map((x) => Math.abs(x.n)));
  return (
    <div className="pd-trend">
      <h3>Daily service sales</h3>
      <small>
        Last {days.length} {days.length === 1 ? "day" : "days"} of the selected
        period, after reversals
      </small>
      {days.map(({ d, n }) => (
        <div key={d}>
          <span>{d.slice(5).replace("-", "/")}</span>
          <span className="pd-track">
            <i
              style={{
                width: (Math.abs(n) / peak) * 100 + "%",
                background: n < 0 ? "#f1b980" : "var(--accent)",
              }}
            />
          </span>
          <span>{money(n)}</span>
        </div>
      ))}
    </div>
  );
}
export function Sales({ db }) {
  const { totals: t, from, to, range } = useReport(db);
  const labels = {
    services: "Completed services less reversals",
    retained: "Retained no-show deposits",
    deposits: "Deposits received",
    tips: "Tips",
    credit: "Credit redeemed",
    cash: "Cash savings",
    received: "Payments less refunds",
    refunds: "Refunds issued",
    uplift: "Regular price above cash before offers",
    fees: "Estimated processing fees",
    net: "Service and no-show revenue less fees",
  };
  const csv = [
    "Metric,USD",
    ...Object.keys(labels).map((k) => labels[k] + "," + dollars(t[k])),
  ].join("\r\n");
  return (
    <>
      {range}
      <div className="pd-grid">
        <div>
          {Object.keys(labels).map((k) => (
            <Line
              key={k}
              label={labels[k]}
              value={money(t[k])}
              highlight={k === "net"}
            />
          ))}
        </div>
        <div className="pd-bill">
          <div className="eyebrow">Fee recovery estimate</div>
          <h2>{money(t.uplift - t.fees)}</h2>
          <p>
            Difference between the regular price premium and estimated
            processing costs. Deposits post on collection, services on
            completion. Refunds reverse sales on the refund date. Original fees
            stay in costs.
          </p>
          <Download
            name={"Sales-" + from + "-" + to + ".csv"}
            type="text/csv"
            text={csv}
          >
            Export sales
          </Download>
        </div>
      </div>
      <Trend db={db} from={from} to={to} />
      <details className="case-row">
        <summary>Recent pilot activity</summary>
        {db.audit.slice(0, 50).map((a, i) => (
          <Line
            key={i}
            label={fmt(a.stamp) + " · " + a.by.slice(0, 12)}
            value={a.action}
          />
        ))}
      </details>
    </>
  );
}
function RebookingDraft({ service }) {
  const [busy, wait] = useState(false),
    [draft, set] = useState(""),
    [error, warn] = useState("");
  async function generate() {
    wait(true);
    warn("");
    try {
      set((await request("", { action: "retentionDraft", service })).text);
    } catch (e) {
      warn(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="pd-item">
      <Button onClick={generate} disabled={busy}>
        {busy ? "Writing…" : "Draft a rebooking invitation"}
      </Button>
      <small>
        Only the service name goes to OpenAI. Review before sharing.
      </small>
      {error && <p role="alert">{error}</p>}
      {draft && (
        <>
          <label>
            Rebooking message
            <textarea
              rows={4}
              value={draft}
              onChange={(e) => set(e.target.value)}
            />
          </label>
          <Button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(draft);
                warn("Copied");
              } catch {
                warn("Select the draft to copy it.");
              }
            }}
          >
            Copy draft
          </Button>
        </>
      )}
    </div>
  );
}
export function Brief({ db, flags, go, client }) {
  const [message, set] = useState(""),
    [busy, wait] = useState(false);
  const today = floridaToday(),
    open = db.visits.filter((v) => v.date === today && v.status === "Booked"),
    waits = db.visits.filter((v) => v.status === "Waiting"),
    low = db.stock.filter((i) => i.count <= i.low);
  const upcoming = db.visits.filter(
    (v) => v.status === "Booked" && v.date === addDays(today, 1),
  );
  const last = new Map();
  for (const v of db.visits.filter((v) => v.status === "Paid"))
    if (!last.has(v.client) || last.get(v.client).closed < v.closed)
      last.set(v.client, v);
  const due = [...last.values()].filter(
    (v) =>
      dayOf(v.closed) <= addDays(today, -30) &&
      !db.visits.some((b) => b.client === v.client && b.status === "Booked"),
  );
  async function generate() {
    wait(true);
    try {
      set((await request("", { action: "brief" })).text);
    } catch (e) {
      set(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <div className="eyebrow">{prettyDay(today)} · Local summary</div>
      <h2>
        {open.length} visits <em>ahead.</em>
      </h2>
      <p>
        Scheduled service value today is{" "}
        {money(open.reduce((s, v) => s + sum(v.items, "price"), 0))}.{" "}
        {waits.length} on the waitlist.{" "}
        {low.length
          ? "Reorder " + low.map((i) => i.name).join(", ") + "."
          : "No low-stock alerts."}
      </p>
      <div className="office-actions">
        <Button onClick={() => go("Day book")}>Review day book</Button>
        <Button onClick={() => go("Stock")}>Review stock</Button>
      </div>
      <div className="pd-item">
        <h3>Manager briefing</h3>
        {flags.ai ? (
          <>
            <small>Only anonymous pilot counts are sent to OpenAI.</small>
            <Button disabled={busy} onClick={generate}>
              {busy ? "Preparing…" : "Draft with OpenAI"}
            </Button>
            <p>{message}</p>
          </>
        ) : (
          <small>
            OpenAI is disconnected. Counts and reminders use the pilot calendar.
          </small>
        )}
      </div>
      <h3>Tomorrow’s reminders · {upcoming.length}</h3>
      {upcoming.map((v) => (
        <p key={v.id}>
          Pilot draft for {client(v.client)} — Your visit is scheduled for
          tomorrow at {clock(v.start)} ET with {v.items[0].artist} for{" "}
          {v.items.map((i) => i.service).join(" and ")}.
        </p>
      ))}
      <h3>Rebooking opportunities · {due.length}</h3>
      <small>
        Last completed pilot visit at least 30 days ago with no future booking.
        Check consent before outreach.
      </small>
      {due.map((v) => (
        <div key={v.id}>
          <p>
            Draft · Hi {client(v.client)}, ready to plan your next visit for{" "}
            {v.items[0].service.toLowerCase()}?
          </p>
          {flags.drafts && <RebookingDraft service={v.items[0].service} />}
        </div>
      ))}
      <h3>Connections</h3>
      <Line
        label="Stripe"
        value={flags.stripe ? "Sandbox deposits" : "Simulation"}
      />
      <Line label="Salon bookings" value="Managed in the CRM calendar" />
      <Line label="SMS and email" value="Drafts only" />
    </>
  );
}
