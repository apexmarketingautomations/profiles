import React, { useState, useEffect, useRef } from "react";
import { owner } from "./data";
import { deskArtists as artists } from "./ledger";
import { daysFor, requestArtistsFor, prettyDay, prettyTime } from "./schedule";
import "./appointments.css";
import ArtistAlerts from "./ArtistAlerts";
export async function staffCalendar(query = "", payload) {
  const response = await fetch("/api/appointments/staff" + query, {
    cache: "no-store",
    ...(payload
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      : {}),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result)
    throw Object.assign(
      Error(result?.error || "Calendar unavailable. Refresh before retrying."),
      { status: response.status },
    );
  return result;
}

function Days({ day }) {
  return (
    <label>
      Date
      <select name="date" required defaultValue={day}>
        {daysFor().map((d) => (
          <option key={d.id} value={d.id}>
            {d.name}
          </option>
        ))}
      </select>
    </label>
  );
}
function ArtistField({ artist, options = artists }) {
  return (
    <label>
      Artist
      <select name="artist" required defaultValue={artist || ""}>
        <option value="">Choose an artist</option>
        {options.map((name) => (
          <option key={name}>{name}</option>
        ))}
      </select>
    </label>
  );
}
function ChangeTime({ entry, action, onSave, busy }) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave({
          action,
          ...Object.fromEntries(new FormData(e.currentTarget)),
        });
      }}
    >
      <div className="office-actions">
        <ArtistField
          artist={entry?.assignedArtist}
          options={
            entry
              ? requestArtistsFor(entry.service).map((p) => p.name)
              : artists
          }
        />
        <Days day={entry?.date} />
        <label>
          Start (ET)
          <input
            type="time"
            step={entry ? 1800 : 900}
            required
            defaultValue={entry?.time || "10:00"}
            name="time"
          />
        </label>
        {!entry && (
          <label>
            End (ET)
            <input
              type="time"
              step={900}
              required
              name="endTime"
              defaultValue="11:00"
            />
          </label>
        )}
      </div>
      {entry && (
        <p>
          Agree on a new time with the guest first. Saving updates their private
          link.
        </p>
      )}
      <button className="pink" disabled={busy}>
        {entry ? "Save new time" : "Reserve time"}
      </button>
    </form>
  );
}
function Visit({ entry: v, busy, onSave, openClient, clients }) {
  const [ask, setAsk] = useState(""),
    [preview, setPreview] = useState(""),
    [imageError, setError] = useState("");
  const save = (input) => onSave({ id: v.id, version: v.version, ...input });
  const pending = v.status === "Pending",
    approved = v.status === "Confirmed",
    blocked = v.status === "Blocked";
  const existing = clients.filter(
    (c) =>
      c.id === v.id ||
      (v.phone &&
        c.contact.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "") === v.phone),
  );
  return (
    <article className="appointment-row">
      <div className="office-bar">
        <b data-state={pending ? "active" : v.status}>{v.status}</b>
        <small>
          #{v.id.slice(0, 8)} · {v.assignedArtist}
        </small>
      </div>
      <h3>
        {prettyDay(v.date)} · {prettyTime(v.time)} – {prettyTime(v.endTime)} ET
      </h3>
      <p>
        {v.service}
        {v.name && " · " + v.name}{" "}
        {v.phone && <a href={"tel:+1" + v.phone}>{v.phone}</a>}
      </p>
      {pending && v.assignedArtist === owner.name && (
        <p>
          Owner request · Check the service and time with Randi-Jo before
          confirming.
        </p>
      )}
      {v.design && <p>{v.design}</p>}
      {v.estimate != null && (
        <p>Starting price shown · ${(v.estimate / 100).toFixed(2)}</p>
      )}
      {v.notes && <p>{v.notes}</p>}
      {!!v.hasPhoto && (
        <button
          className="link"
          onClick={async () => {
            try {
              setPreview(
                preview ? "" : (await staffCalendar("?photo=" + v.id)).photo,
              );
              setError("");
            } catch {
              setError("Could not load preview. Refresh and retry.");
            }
          }}
        >
          {preview ? "Hide design" : "View design"}
        </button>
      )}
      {imageError && <p role="alert">{imageError}</p>}
      {preview && <img alt="Attached salon design" src={preview} />}
      {ask ? (
        <>
          {ask === "move" ? (
            <ChangeTime entry={v} action="move" onSave={save} busy={busy} />
          ) : (
            <div>
              <p>
                {
                  {
                    Confirmed:
                      "Confirm this appointment after checking the artist’s availability?",
                    Cancelled: blocked
                      ? "Release this reserved time?"
                      : "Cancel this visit and release the time?",
                    Declined: "Decline the request and release the time?",
                    Completed: "Mark the visit complete?",
                  }[ask]
                }
              </p>
              <button
                disabled={busy}
                className="pink"
                onClick={() => save({ action: "status", status: ask })}
              >
                Yes, save
              </button>
            </div>
          )}
          <button className="link" disabled={busy} onClick={() => setAsk("")}>
            Go back
          </button>
        </>
      ) : (
        <div className="office-actions">
          {pending && (
            <button
              className="pink"
              disabled={busy}
              onClick={() => setAsk("Confirmed")}
            >
              Confirm
            </button>
          )}
          {approved && (
            <button
              className="pink"
              disabled={busy}
              onClick={() => setAsk("Completed")}
            >
              Complete visit
            </button>
          )}
          {(pending || approved) && (
            <button disabled={busy} onClick={() => setAsk("move")}>
              Reschedule
            </button>
          )}
          {pending && (
            <button disabled={busy} onClick={() => setAsk("Declined")}>
              Decline
            </button>
          )}
          {(approved || blocked) && (
            <button disabled={busy} onClick={() => setAsk("Cancelled")}>
              {blocked ? "Release time" : "Cancel visit"}
            </button>
          )}
          {(approved || v.status === "Completed") &&
            (existing.length ? (
              existing.map((c) => (
                <button
                  className="link"
                  key={c.id}
                  onClick={() => openClient(c.id)}
                >
                  View client · {c.name}
                </button>
              ))
            ) : (
              <button
                className="link"
                disabled={busy}
                onClick={() => save({ action: "saveClient" })}
              >
                Add to clients
              </button>
            ))}
        </div>
      )}
    </article>
  );
}

export default function Appointments({
  clients,
  openClient,
  expired,
  refreshAlerts,
  refreshKey,
}) {
  const [data, set] = useState(null),
    [date, day] = useState(""),
    [status, filter] = useState(""),
    [artist, pick] = useState("");
  const [error, warn] = useState(""),
    [notice, say] = useState(""),
    [busy, wait] = useState(false);
  const rev = useRef(0),
    lock = useRef(false),
    block = useRef(null);
  async function load() {
    const id = ++rev.current;
    try {
      const next = await staffCalendar(date ? "?date=" + date : "");
      if (id === rev.current) set(next);
    } catch (e) {
      if (id === rev.current) {
        if ([401, 403].includes(e.status)) expired(e.status);
        else warn("Unable to refresh. Check the calendar before saving.");
      }
    }
  }
  useEffect(() => {
    set(null);
    load();
    const timer = setInterval(() => {
      if (!document.hidden && !lock.current) load();
    }, 20000);
    return () => {
      rev.current++;
      clearInterval(timer);
    };
  }, [date, refreshKey]);
  async function run(payload) {
    if (lock.current) return;
    lock.current = true;
    wait(true);
    warn("");
    say("");
    try {
      const result = await staffCalendar("", payload);
      if (result.client) {
        await openClient(result.client);
        return;
      }
      if (payload.action === "block" && block.current)
        block.current.open = false;
      say(
        payload.action === "block"
          ? "Time reserved."
          : "Calendar updated. The guest can check their private link.",
      );
      refreshAlerts();
    } catch (e) {
      if ([401, 403].includes(e.status)) expired(e.status);
      else warn(e.message);
    } finally {
      await load();
      lock.current = false;
      wait(false);
      document
        .getElementById("appointment-title")
        ?.scrollIntoView({ block: "nearest" });
    }
  }
  const results = data?.appointments
    .filter(
      (v) =>
        (!artist || artist === v.assignedArtist) &&
        (!status || v.status === status),
    )
    .sort(
      (a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time),
    );
  return (
    <section className="appointments">
      <div className="office-bar">
        <h2 id="appointment-title">
          Salon <em>calendar.</em>
        </h2>
        <button
          disabled={busy}
          onClick={() => {
            warn("");
            say("");
            load();
            refreshAlerts();
          }}
        >
          Refresh visits
        </button>
      </div>
      <p>
        Check the artist’s schedule before confirming. Guest links update when
        you save. Check the Texts tab for delivery attempts. Call the guest if
        needed.
      </p>
      <ArtistAlerts />
      <details ref={block}>
        <summary>Reserve time for an existing booking or time off</summary>
        <ChangeTime action="block" onSave={run} busy={busy} />
      </details>
      <div className="office-actions">
        <label>
          Artist
          <select
            disabled={busy}
            value={artist}
            onChange={(e) => pick(e.target.value)}
          >
            <option value="">All artists</option>
            {artists.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        </label>
        <label>
          Day
          <input
            disabled={busy}
            value={date}
            type="date"
            onChange={(e) => day(e.target.value)}
          />
        </label>
        <label>
          Status
          <select
            disabled={busy}
            value={status}
            onChange={(e) => filter(e.target.value)}
          >
            <option value="">All statuses</option>
            {[
              "Pending",
              "Confirmed",
              "Completed",
              "Declined",
              "Cancelled",
              "Blocked",
            ].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="office-bar">
        <small>
          {date
            ? prettyDay(date)
            : "Today, upcoming visits and pending requests"}{" "}
          · Eastern time
        </small>
        <button
          className="link"
          disabled={busy}
          onClick={() => {
            day("");
            pick("");
            filter("");
          }}
        >
          Clear filters
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {!data ? (
        <p>{!error && "Updating calendar…"}</p>
      ) : (
        <>
          {data.appointments.length === 300 && (
            <p>
              Showing the first 300 records. Select a date to narrow the search.
            </p>
          )}
          {!results.length && <p>No visits match this view.</p>}
          {results.map((v) => (
            <Visit
              key={v.id + "-" + v.version}
              entry={v}
              onSave={run}
              {...{ clients, busy, openClient }}
            />
          ))}
        </>
      )}
    </section>
  );
}
