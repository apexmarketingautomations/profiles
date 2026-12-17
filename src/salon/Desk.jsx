import React, { useEffect, useRef, useState } from "react";
import {
  CalendarBlank,
  CalendarCheck,
  Plus,
  UsersThree,
  Package,
  Gift,
  ChartBar,
  Sparkle,
  Sliders,
  ArrowLeft,
  CaretLeft,
  CaretRight,
  ArrowRight,
  LinkSimple,
  ArrowsClockwise,
  Receipt as BillIcon,
} from "@phosphor-icons/react";
import { floridaToday, prettyDay, asMinutes } from "./schedule";
import {
  money,
  slots,
  addDays,
  sum,
  clock,
  artists,
  tester,
  business,
} from "./ledger";
import {
  Button,
  Amount,
  Line,
  GuestChoice,
  Portrait,
  Planner,
  Checkout,
  Receipt,
  CalendarFile,
  request,
  cents,
} from "./Pilot";
import { Inventory, Credits, Sales, Team, Pricing, Brief } from "./Management";
import Roster, { OnDuty } from "./Roster";

export const tabs = [
  ["Day book", CalendarBlank],
  ["Weekly hours", CalendarCheck],
  ["New visit", Plus],
  ["Checkout", BillIcon],
  ["Invitations", LinkSimple],
  ["Team & pay", UsersThree],
  ["Stock", Package],
  ["Credits", Gift],
  ["Sales", ChartBar],
  ["Briefing", Sparkle],
  ["Pricing", Sliders],
];
function VisitRow({ visit: v, client, go }) {
  return (
    <button type="button" className="pd-row" onClick={() => go("Visit", v.id)}>
      <span>
        {v.start === null ? "Waitlist" : clock(v.start)}
        <small>{v.date}</small>
      </span>
      <Portrait artist={v.items[0].artist} />
      <span>
        {client(v.client)}
        <small>
          {v.items.map((i) => i.service + " · " + i.artist).join(" + ")}
        </small>
      </span>
      <span data-state={v.status === "Booked" ? "active" : ""}>{v.status}</span>
      <ArrowRight />
    </button>
  );
}
function DayBook(props) {
  const { db, date, setDate, go, client, busy, run, flags } = props;
  const [artist, choose] = useState("");
  const hours = business(date);
  const show = (v) => !artist || v.items.some((i) => i.artist === artist);
  const list = db.visits
    .filter((v) => v.date === date && show(v) && v.status !== "Waiting")
    .sort((a, b) => a.start - b.start);
  const waits = db.visits.filter((v) => v.status === "Waiting" && show(v));
  const blocks = db.blocks.filter(
    (b) => b.date === date && (!artist || artist === b.artist),
  );
  return (
    <>
      <div className="pd-toolbar">
        <Button
          aria-label="Previous day"
          onClick={() => setDate(addDays(date, -1))}
        >
          <CaretLeft />
        </Button>
        <input
          type="date"
          aria-label="Calendar date"
          value={date}
          onChange={(e) => e.target.value && setDate(e.target.value)}
        />
        <Button aria-label="Next day" onClick={() => setDate(addDays(date, 1))}>
          <CaretRight />
        </Button>
        <Button onClick={() => setDate(floridaToday())}>Today</Button>
        <select
          aria-label="Filter by artist"
          value={artist}
          onChange={(e) => choose(e.target.value)}
        >
          <option value="">All artists</option>
          {artists.map((a) => (
            <option key={a}>{a}</option>
          ))}
        </select>
      </div>
      <div className="pd-stats">
        {[
          [list.filter((v) => v.status === "Booked").length, "Booked"],
          [waits.length, "Waitlist · all days"],
          [
            money(
              list
                .filter((v) => ["Booked", "Paid"].includes(v.status))
                .reduce(
                  (s, v) => s + (v.receipt?.sales ?? sum(v.items, "price")),
                  0,
                ),
            ),
            "Service value",
          ],
        ].map(([n, t]) => (
          <div key={t}>
            <small>{t}</small>
            <strong>{n}</strong>
          </div>
        ))}
      </div>
      <div className="office-bar">
        <div>
          <h3>{prettyDay(date)}</h3>
          <small>
            {hours
              ? clock(hours.start) + " – " + clock(hours.end) + " ET"
              : "Closed"}
          </small>
        </div>
        <Button primary onClick={() => go("New visit")}>
          <Plus /> New visit
        </Button>
      </div>
      {hours && (
        <OnDuty
          db={db}
          date={date}
          artist={artist}
          choose={choose}
          go={go}
          manager={flags.manager}
        />
      )}
      {list.map((v) => (
        <VisitRow key={v.id} {...props} visit={v} />
      ))}
      {!list.length && (
        <div className="pd-empty">
          <div className="pd-faces">
            {artists.slice(0, 4).map((a) => (
              <Portrait key={a} artist={a} />
            ))}
          </div>
          <h3>Clear calendar</h3>
          <p>No pilot visits for {artist || "the team"} on this date.</p>
        </div>
      )}
      {blocks.map((b) => (
        <div key={b.id} className="office-bar">
          <p>
            {b.artist} unavailable · {clock(b.begin)} – {clock(b.end)}
          </p>
          {flags.manager && (
            <Button
              disabled={busy}
              onClick={() => run({ action: "unblock", id: b.id })}
            >
              Remove block
            </Button>
          )}
        </div>
      ))}
      {hours && flags.manager && (
        <details className="case-row">
          <summary>Block time for a technician</summary>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = Object.fromEntries(new FormData(e.currentTarget));
              run({
                action: "block",
                date,
                artist: f.artist,
                begin: asMinutes(f.start),
                end: asMinutes(f.end),
              });
            }}
          >
            <div className="office-actions">
              <label>
                Artist
                <select name="artist" defaultValue={artist || artists[0]}>
                  {artists.map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </select>
              </label>
              <label>
                From
                <input type="time" required name="start" defaultValue="12:00" />
              </label>
              <label>
                Until
                <input type="time" required name="end" defaultValue="13:00" />
              </label>
            </div>
            <button disabled={busy}>Block time</button>
          </form>
        </details>
      )}
      {waits.length > 0 && (
        <>
          <h3>Waitlist</h3>
          {waits.map((v) => (
            <div key={v.id}>
              <VisitRow {...props} visit={v} />
              {!!slots(db, v.date, v.items, "", new Date(), v.client)
                .length && (
                <small>Opening available · select to schedule</small>
              )}
            </div>
          ))}
        </>
      )}
    </>
  );
}
function Visits(props) {
  const [filter, search] = useState("");
  const { db, client } = props;
  const rows = db.visits.filter((v) =>
    (
      client(v.client) +
      " " +
      v.status +
      " " +
      v.date +
      " " +
      v.items.map((i) => i.artist + " " + i.service).join(" ")
    )
      .toLowerCase()
      .includes(filter.toLowerCase()),
  );
  return (
    <>
      <input
        type="search"
        aria-label="Find visits"
        placeholder="Client, date, service, artist or status"
        value={filter}
        onChange={(e) => search(e.target.value)}
      />
      <p>Select a visit to check out, reschedule or view a receipt.</p>
      {rows.map((v) => (
        <VisitRow key={v.id} visit={v} {...props} />
      ))}
      {!rows.length && <p>No matching visits.</p>}
    </>
  );
}
function Deposit({ v, flags, run, busy }) {
  const [amount, change] = useState("10");
  const valid = cents(amount) > 0 && cents(amount) < sum(v.items, "price");
  if (v.pending)
    return (
      <>
        <p>
          Waiting for a signed Stripe sandbox event. Return here and refresh
          after completing the test.
        </p>
        <a target="_blank" rel="noreferrer" href={v.pending.url}>
          Open Stripe sandbox
        </a>
      </>
    );
  if (v.deposit)
    return (
      <p>
        {v.stripe ? "Stripe sandbox" : "Simulated"} online deposit ·{" "}
        {money(v.deposit)}. Regular pricing applies.
      </p>
    );
  return (
    <details className="case-row">
      <summary>Take an online deposit</summary>
      <p>
        Online deposits use regular pricing. Cash savings require full payment
        in cash.
      </p>
      <Amount label="Deposit ($)" value={amount} change={change} min={0.01} />
      <div className="office-actions">
        <Button
          disabled={busy || !valid}
          onClick={() =>
            run({ action: "deposit", id: v.id, amount: cents(amount) })
          }
        >
          Simulate deposit
        </Button>
        {flags.stripe && (
          <Button
            disabled={busy || !valid || cents(amount) < 50}
            onClick={() =>
              run({ action: "stripe", id: v.id, amount: cents(amount) })
            }
          >
            Create Stripe test link
          </Button>
        )}
      </div>
    </details>
  );
}
function Detail(props) {
  const { db, run, client, go, busy, id, flags, passes } = props;
  const v = db.visits.find((x) => x.id === id);
  const [ask, confirm] = useState(null);
  if (!v) return <Button onClick={() => go("Checkout")}>Find a visit</Button>;
  const booked = v.status === "Booked" && !v.pending;
  const message =
    "Pilot only — no real booking. " +
    prettyDay(v.date) +
    " · " +
    v.items
      .map(
        (i) =>
          i.service + " with " + i.artist + " at " + clock(i.begin) + " ET",
      )
      .join(", ");
  return (
    <>
      <Button onClick={() => go("Day book")}>
        <ArrowLeft /> Calendar
      </Button>
      <div className="pd-grid">
        <div>
          <h2>{client(v.client)}</h2>
          <b data-state="active">{v.status}</b>
          <h3>{prettyDay(v.date)}</h3>
          {v.items.map((i, n) => (
            <div key={n} className="pd-item">
              <div className="pd-pair">
                <Portrait artist={i.artist} />
                {i.artist}
                {v.start !== null && (
                  <small>
                    {clock(i.begin)} – {clock(i.end)}
                  </small>
                )}
              </div>
              <Line label={i.service} value={money(i.price)} />
            </div>
          ))}
          <p>{v.notes}</p>
          {booked && (
            <>
              <CalendarFile visit={v} />
              <details className="case-row">
                <summary>Confirmation draft</summary>
                <p>{message}</p>
                <small>Copy only for a test. No message sent.</small>
              </details>
            </>
          )}
          {v.status === "Booked" && <Deposit {...props} v={v} />}
          <div className="office-actions">
            {(booked || v.status === "Waiting") && (
              <>
                <Button onClick={() => go("Move", id)}>
                  {booked ? "Reschedule" : "Schedule visit"}
                </Button>
                {!v.stripe && (
                  <Button onClick={() => confirm("cancel")}>
                    Cancel visit
                  </Button>
                )}
              </>
            )}
            {booked && !v.stripe && (
              <Button onClick={() => confirm("noShow")}>No-show</Button>
            )}
            {v.status === "Paid" && !v.stripe && flags.manager && (
              <Button onClick={() => confirm("refund")}>Refund in full</Button>
            )}
          </div>
          {ask && (
            <div className="pd-item">
              <p>
                {
                  {
                    cancel:
                      "Cancel this visit and return any simulated deposit?",
                    noShow:
                      "Record a missed visit and retain any simulated deposit?",
                    refund:
                      "Reverse the service, tips and commissions and restore applied credit? Processing costs stay on the report.",
                  }[ask]
                }
              </p>
              <div className="office-actions">
                <Button
                  primary
                  disabled={busy}
                  onClick={async () => {
                    if (await run({ action: ask, id })) confirm(null);
                  }}
                >
                  Confirm
                </Button>
                <Button onClick={() => confirm(null)}>Go back</Button>
              </div>
            </div>
          )}
          {v.stripe && (
            <p>
              Stripe test deposit attached. Use the Stripe sandbox to refund the
              full deposit before cancelling an open visit. This pilot does not
              reverse settled Stripe transactions.
            </p>
          )}
          {v.status === "Cancelled" && !!v.returned && (
            <p>Simulated deposit returned · {money(v.returned)}</p>
          )}
          {v.status === "No-show" && !!v.deposit && (
            <p>Simulated deposit retained · {money(v.deposit)}</p>
          )}
        </div>
        {booked && (
          <Checkout db={db} v={v} passes={passes} busy={busy} submit={run} />
        )}
        {v.receipt && <Receipt visit={v} />}
      </div>
    </>
  );
}
function Invites({ clients, db, client, busy, run }) {
  const [id, select] = useState(tester.id);
  return (
    <>
      <h3>One-use booking link</h3>
      <p>
        Share only with a tester. The guest can reserve a pilot time once within
        24 hours. They see availability and sample prices. Your client records
        stay private.
      </p>
      <GuestChoice clients={clients} value={id} change={select} />
      <Button
        primary
        disabled={!id || busy}
        onClick={() => run({ action: "invite", client: id })}
      >
        Generate link
      </Button>
      {db.links
        .filter((l) => Date.parse(l.expires) > Date.now())
        .map((l) => {
          const url = location.origin + "/pilot/#invite=" + l.token;
          return (
            <div className="case-row" key={l.token}>
              <strong>{client(l.client)}</strong>
              <small>
                Expires{" "}
                {new Date(l.expires).toLocaleString("en-US", {
                  timeZone: "America/New_York",
                })}{" "}
                ET
              </small>
              <input
                aria-label="One-time link"
                readOnly
                value={url}
                onFocus={(e) => e.target.select()}
              />
              <div className="office-actions">
                <a href={url} target="_blank" rel="noreferrer">
                  Open preview
                </a>
                <Button
                  disabled={busy}
                  onClick={() => run({ action: "revoke", token: l.token })}
                >
                  Revoke
                </Button>
              </div>
            </div>
          );
        })}
    </>
  );
}
const pages = {
  "Day book": DayBook,
  "Weekly hours": Roster,
  Checkout: Visits,
  Visit: Detail,
  Invitations: Invites,
  "Team & pay": Team,
  Stock: Inventory,
  Credits,
  Sales,
  Briefing: Brief,
  Pricing,
};
export default function Desk({ data, leave, expired, defaultClient }) {
  const [startId] = useState(() =>
    new URLSearchParams(location.search).get("visit"),
  );
  const [page, view] = useState(
      defaultClient ? "New visit" : startId ? "Visit" : "Day book",
    ),
    [id, select] = useState(startId);
  const [date, setDate] = useState(floridaToday());
  const [record, set] = useState(null),
    [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [notice, say] = useState("");
  const [changed, alert] = useState(false);
  const lock = useRef(false);
  function go(next, key = "") {
    view(next);
    select(key);
    warn("");
    say("");
    window.scrollTo(0, 0);
  }
  async function run(input) {
    if (lock.current) return;
    lock.current = true;
    wait(true);
    warn("");
    say("");
    try {
      const result =
        input && (await request("", { ...input, version: record.version }));
      const latest = await request("");
      set(latest);
      alert(false);
      const target = latest.state.visits.find((v) => v.id === result?.target);
      if (target) {
        setDate(target.date);
        go("Visit", target.id);
      }
      say(input ? "Saved to pilot" : "Calendar updated");
      return true;
    } catch (e) {
      if (e.status === 401 || e.status === 403) {
        expired(e.status);
        return;
      }
      if (e.status === 409) alert(true);
      warn(e.message);
      window.scrollTo(0, 0);
    } finally {
      lock.current = false;
      wait(false);
    }
  }
  useEffect(() => {
    run();
  }, []);
  useEffect(() => {
    if (!record || busy || changed) return;
    let cancelled = false,
      loading = false;
    const refresh = async () => {
      if (document.hidden || loading || lock.current) return;
      loading = true;
      try {
        const latest = await request("");
        if (cancelled || lock.current) return;
        if (latest.manager !== record.manager) {
          set(latest);
          go("Day book");
        } else if (latest.version !== record.version) {
          if (page === "Day book" || page === "New visit") {
            set(latest);
            say("Availability refreshed");
          } else alert(true);
        }
      } catch (e) {
        if (!cancelled && [401, 403].includes(e.status)) expired(e.status);
      } finally {
        loading = false;
      }
    };
    const timer = setInterval(refresh, 20000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [record, busy, changed, page]);
  const db = record?.state;
  const v = db?.visits.find((x) => x.id === id);
  const clients = [tester, ...data.clients];
  const client = (key) =>
    clients.find((c) => c.id === key)?.name || "Unknown client";
  const props = {
    data,
    db,
    id,
    date,
    setDate,
    go,
    clients,
    passes: data.passes,
    client,
    flags: record,
    run,
    busy,
  };
  const Page = pages[page];
  return (
    <div className="office pd-desk">
      <div className="office-bar">
        <a href="/" className="word">
          Profiles <em>Downtown</em>
        </a>
        <div className="pd-pair">
          <Button onClick={() => leave("Clients")}>
            <ArrowLeft /> CRM
          </Button>
          <a href="/signout-with-chatgpt?return_to=/back-office/" target="_top">
            Sign out
          </a>
        </div>
      </div>
      <main className="pd-layout">
        <nav aria-label="Pilot tools">
          <div className="eyebrow">Salon pilot</div>
          {tabs
            .filter(
              ([n]) =>
                record?.manager ||
                ["Day book", "New visit", "Checkout", "Invitations"].includes(
                  n,
                ),
            )
            .map(([n, Icon]) => (
              <Button key={n} primary={page === n} onClick={() => go(n)}>
                <Icon size={19} />
                {n}
              </Button>
            ))}
          <a href="/pilot/" target="_blank" rel="noreferrer">
            Guest demo
          </a>
        </nav>
        <div className="pd-body">
          <div className="office-bar">
            <h1>
              {page}
              <em>.</em>
            </h1>
            <Button disabled={busy} onClick={() => run()}>
              <ArrowsClockwise /> Refresh
            </Button>
          </div>
          <div className="pd-banner">
            Pilot only · Sample prices · Separate from salon bookings and payments
          </div>
          {error && <p role="alert">{error}</p>}
          {changed ? (
            <p role="alert">Changes available. Refresh before saving.</p>
          ) : (
            <small role="status">{busy ? "Checking calendar…" : notice}</small>
          )}
          {record && (
            <section
              key={page + id + (page === "Weekly hours" ? record.version : "")}
              className="pd-paper"
            >
              {["New visit", "Invitations"].includes(page) &&
                !data.clients.length && (
                  <div className="office-actions">
                    <p>You can test with Sample guest or add a client.</p>
                    <Button primary onClick={() => leave("New client")}>
                      Add client
                    </Button>
                  </div>
                )}
              {Page ? (
                <Page {...props} />
              ) : (
                <Planner
                  db={db}
                  clients={clients}
                  existing={page === "Move" ? v : null}
                  defaultClient={defaultClient || tester.id}
                  date={page === "Move" ? v?.date : date}
                  submit={run}
                  busy={busy}
                />
              )}
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
