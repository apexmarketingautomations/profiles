import React, { useEffect, useRef, useState } from "react";
import {
  ArrowClockwise,
  ArrowsOutSimple,
  Check,
  Trash,
  CalendarBlank,
  MagnifyingGlass,
  X,
} from "@phosphor-icons/react";
import { DesignerLink, Dialog } from "./Elements";
import { contact } from "./data";
import { ArtistSelect, SchedulePicker } from "./SchedulePicker";
import { prettyTime, prettyDay, daysFor } from "./schedule";
import "./requests.css";
import { team } from "./data";
import Reference from "./Reference";

import { visits, changeVisit } from "./demo.js";
const receivedAt = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: contact.timeZone,
});

const visitWindow = (entry) =>
  entry.time
    ? prettyTime(entry.time) + " – " + prettyTime(entry.endTime) + " ET"
    : entry.period;
function Request({ entry, busy, onAction, onUpdate }) {
  const {
    id,
    name,
    phone,
    status,
    date,
    service,
    artist,
    assignedArtist,
    notes,
    image,
    summary,
    tone,
    finish,
    createdAt,
    time,
  } = entry;
  const [enlarge, setEnlarge] = useState(false);
  const reviewed = status === "Reviewed";
  const alt = "Style preview for " + name;
  const change = (status) => onUpdate(entry, { status });
  const cancelled = status === "Cancelled";
  return (
    <article aria-labelledby={"guest-" + id} className="request-row">
      <div className="request-meta">
        <strong className={"visit-status " + status.toLowerCase()}>
          {(reviewed || status === "Approved") && (
            <Check aria-hidden weight="bold" />
          )}
          {status}
        </strong>
        <span>#{id}</span>
        <time dateTime={createdAt}>
          Received {receivedAt.format(new Date(createdAt))}
        </time>
      </div>
      <div className="request-body">
        {image && (
          <button
            className="request-image"
            type="button"
            aria-label={"Enlarge style preview for " + name}
            aria-haspopup="dialog"
            onClick={() => setEnlarge(true)}
          >
            <img src={image} alt={alt} loading="lazy" />
            <ArrowsOutSimple size={32} aria-hidden />
          </button>
        )}
        <div className="request-info">
          <h2 id={"guest-" + id}>{name}</h2>
          <p className="when">
            <CalendarBlank size={18} />
            <time dateTime={date}>
              {prettyDay(date)} · {visitWindow(entry)}
            </time>
          </p>
          <dl>
            <dt>Service</dt>
            <dd>
              {service}
              {entry.duration && " · " + entry.duration + " min"}
            </dd>
            <dt>Artist</dt>
            <dd>
              {assignedArtist || artist || "No preference"}
              {assignedArtist && !artist && " · First available"}
            </dd>
            <dt>Phone</dt>
            <dd>{phone}</dd>
            {notes && (
              <>
                <dt>Notes</dt>
                <dd>{notes}</dd>
              </>
            )}
            {(summary || finish || tone) && (
              <>
                <dt>Design</dt>
                <dd>
                  {summary || finish}
                  {finish &&
                    summary &&
                    !summary.toLowerCase().includes(finish.toLowerCase()) && (
                      <div>{finish}</div>
                    )}
                  {tone && !summary?.includes(tone) && (
                    <div className="request-tone">{tone} skin tone</div>
                  )}
                </dd>
              </>
            )}
          </dl>
          <Reference id={entry.reference} />
          <div className="request-actions">
            {time && !cancelled && (
              <>
                {status === "Pending" && (
                  <button
                    className="cta"
                    type="button"
                    disabled={busy}
                    aria-describedby={"guest-" + id}
                    onClick={() => change("Approved")}
                  >
                    <Check size={17} weight="bold" />
                    Approve request
                  </button>
                )}
                <button
                  className="cta secondary"
                  type="button"
                  disabled={busy}
                  aria-haspopup="dialog"
                  onClick={() => onAction(entry, "reschedule")}
                >
                  Reschedule
                </button>
                <button
                  className="request-tool"
                  type="button"
                  disabled={busy}
                  aria-haspopup="dialog"
                  onClick={() => onAction(entry, "cancel")}
                >
                  Cancel visit
                </button>
              </>
            )}
            {!time && (
              <button
                className="cta secondary"
                type="button"
                disabled={busy}
                aria-describedby={"guest-" + id}
                onClick={() => change(reviewed ? "Pending" : "Reviewed")}
              >
                {reviewed ? "Mark pending" : "Mark reviewed"}
              </button>
            )}
            <button
              className="request-tool"
              type="button"
              aria-haspopup="dialog"
              aria-describedby={"guest-" + id}
              disabled={busy}
              onClick={() => onAction(entry, "delete")}
            >
              <Trash size={18} aria-hidden />
              Delete
            </button>
          </div>
        </div>
      </div>
      {enlarge && (
        <Dialog
          label={alt}
          onClose={() => setEnlarge(false)}
          extra="request-zoom"
        >
          <img src={image} alt={alt} />
        </Dialog>
      )}
    </article>
  );
}
function ChangeDialog({
  entry,
  kind,
  busy,
  error,
  onClose,
  onUpdate,
  resetError,
}) {
  const deleting = kind === "delete",
    moving = kind === "reschedule";
  const [slot, setSlot] = useState(() => ({
    date: daysFor().find((d) => d.id === entry.date)?.id || "",
    time: "",
    artist: entry.assignedArtist || entry.artist || "",
  }));
  const title = deleting
    ? "Delete request"
    : moving
      ? "Reschedule"
      : "Cancel visit";
  const change = (patch) => {
    resetError();
    setSlot((v) => ({ ...v, ...patch }));
  };
  const unchanged =
    slot.time === entry.time &&
    slot.date === entry.date &&
    slot.artist === entry.assignedArtist;
  return (
    <Dialog
      label={title}
      extra={moving ? "request-change" : "request-confirm"}
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <h2>
        {title}
        {moving ? "" : "?"}
      </h2>
      {moving ? (
        <>
          <p>
            {entry.name} · {entry.service}
            <br />
            Current time · {prettyDay(entry.date)} · {visitWindow(entry)}
          </p>
          <p className="reschedule-note">
            A new time returns this preview request to pending review.
          </p>
          <ArtistSelect
            service={entry.service}
            artist={slot.artist}
            onChange={(artist) => change({ artist, time: "" })}
          />
          <SchedulePicker
            key={error || "ready"}
            {...slot}
            service={entry.service}
            exclude={entry.id}
            busy={busy}
            unchanged={unchanged}
            error={unchanged ? "Choose a new time or artist." : error}
            onChange={change}
            onConfirm={() => {
              if (!unchanged) onUpdate(entry, slot);
            }}
            confirmLabel={busy ? "Saving…" : "Save new time"}
          />
        </>
      ) : (
        <>
          <p>
            {deleting
              ? "This permanently removes the sample request for " +
                entry.name +
                (entry.image ? " and the attached preview." : ".")
              : "This releases the preview time for " +
                entry.name +
                " on " +
                prettyDay(entry.date) +
                " at " +
                prettyTime(entry.time) +
                ". The record will remain in this inbox. No one will be contacted."}
          </p>
          {error && <p role="alert">{error}</p>}
          <div className="request-actions">
            <button
              type="button"
              className="cta secondary"
              disabled={busy}
              onClick={onClose}
            >
              {deleting ? "Cancel" : "Keep visit"}
            </button>
            <button
              type="button"
              className="cta"
              disabled={busy}
              onClick={() =>
                onUpdate(entry, deleting ? null : { status: "Cancelled" })
              }
            >
              {deleting ? "Delete request" : "Confirm cancellation"}
            </button>
          </div>
        </>
      )}
    </Dialog>
  );
}

const recipients = [...team.map((p) => p.name), "Hair stylist"];
export default function Requests() {
  const [rows, setRows] = useState(null),
    [busy, setBusy] = useState(true),
    [action, setAction] = useState(null);
  const [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [refresh, setRefresh] = useState(0);
  const [filter, setFilter] = useState("All"),
    [query, setQuery] = useState("");
  const heading = useRef(null);
  const returnToList = useRef(false);
  useEffect(() => {
    if (!action && returnToList.current) {
      heading.current?.focus({ preventScroll: true });
      returnToList.current = false;
    }
  }, [action, rows]);
  useEffect(() => {
    function read() {
      setError("");
      setNotice("");
      try {
        setRows(visits());
      } catch {
        setError("Allow storage in this tab to view the sample inbox.");
      } finally {
        setBusy(false);
      }
    }
    read();
    window.addEventListener("pageshow", read);
    return () => window.removeEventListener("pageshow", read);
  }, [refresh]);
  async function update(entry, change) {
    if (busy) return;
    const { id, name } = entry;
    const deleting = !change;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const patch = changeVisit(entry, change);
      setRows((list) =>
        deleting
          ? list.filter((r) => r.id !== id)
          : list.map((r) => (r.id === id ? { ...r, ...patch } : r)),
      );
      setNotice(
        deleting
          ? "Request deleted."
          : change.time
            ? "New time saved for " + name + "."
            : name + " marked " + patch.status.toLowerCase() + ".",
      );
      returnToList.current =
        deleting ||
        !!action ||
        filter !== "All" ||
        change.status === "Approved";
      setAction(null);
    } catch (e) {
      setError(
        e.message ||
          "Couldn’t update this request. Refresh the list and try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  const [tech, setTech] = useState("");
  useEffect(() => {
    const value = new URLSearchParams(location.search).get("tech");
    if (recipients.includes(value)) setTech(value);
  }, []);
  const inbox = rows?.filter((r) => !tech || r.assignedArtist === tech);
  const pending = inbox?.find(
    (r) => r.status === "Pending" && r.date && r.time,
  );
  const statusList = ["All", "Pending", "Approved", "Cancelled"];
  if (rows?.some((r) => r.status === "Reviewed")) statusList.push("Reviewed");
  const matches = inbox?.filter(
    (r) =>
      (filter === "All" || filter === r.status) &&
      [r.name, r.assignedArtist, r.artist, r.service, r.date, "#" + r.id].some(
        (v) => v?.toLowerCase().includes(query.trim().toLowerCase()),
      ),
  );
  const onAction = (entry, kind) => {
    setAction({ entry, kind });
    setError("");
  };
  return (
    <section
      className="wrap request-list"
      aria-labelledby="inbox-title"
      aria-busy={busy}
    >
      <h1 className="display" id="inbox-title" tabIndex={-1} ref={heading}>
        Appointment <em>requests.</em>
      </h1>
      <p>
        Salon preview · Fort Myers time. Only requests created in this tab
        appear here. Nothing is sent to the salon.
      </p>
      <label className="tech-filter">
        Demo notifications
        <select
          value={tech}
          onChange={(e) => {
            setTech(e.target.value);
            setFilter("All");
            setQuery("");
          }}
        >
          <option value="">All technicians</option>
          {recipients.map((name) => (
            <option key={name} value={name}>
              {name} ·{" "}
              {rows?.filter(
                (r) => r.assignedArtist === name && r.status === "Pending",
              ).length || 0}{" "}
              pending
            </option>
          ))}
        </select>
      </label>
      {tech && pending && (
        <p className="alert-line" role="status">
          New for {tech} · {pending.service} · {prettyDay(pending.date)} ·{" "}
          {prettyTime(pending.time)}
        </p>
      )}
      <div className="request-toolbar">
        {!!rows?.length && (
          <label className="request-search">
            <MagnifyingGlass size={20} />
            <input
              type="search"
              aria-label="Search requests"
              placeholder="Name, artist, service or reference"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        )}
        <button
          type="button"
          className="request-tool"
          onClick={() => setRefresh((n) => n + 1)}
          disabled={busy}
        >
          <ArrowClockwise size={17} aria-hidden />
          Refresh
        </button>
      </div>
      {!!rows?.length && (
        <div
          role="group"
          aria-label="Request status"
          className="request-filter"
        >
          {statusList.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={filter === s}
              onClick={() => setFilter(s)}
            >
              {s}{" "}
              <span>
                {s === "All"
                  ? inbox.length
                  : inbox.filter((r) => r.status === s).length}
              </span>
            </button>
          ))}
        </div>
      )}
      <div className="request-feedback" role="status">
        {notice}
      </div>
      {error && !action && <p role="alert">{error}</p>}
      {rows?.length === 0 ? (
        <div className="request-empty">
          <h2>No requests yet</h2>
          <p>Design a manicure and save a sample request to see it here.</p>
          <DesignerLink className="cta" />
        </div>
      ) : (
        matches?.length === 0 && (
          <div className="request-empty">
            <h2>No matches</h2>
            <button
              className="request-tool"
              onClick={() => {
                setQuery("");
                setFilter("All");
              }}
            >
              <X size={17} />
              Clear filters
            </button>
          </div>
        )
      )}
      {matches?.map((entry) => (
        <Request
          key={entry.id}
          entry={entry}
          busy={busy}
          onUpdate={update}
          onAction={onAction}
        />
      ))}
      {action && (
        <ChangeDialog
          {...action}
          busy={busy}
          error={error}
          resetError={() => setError("")}
          onClose={() => {
            setAction(null);
            setError("");
          }}
          onUpdate={update}
        />
      )}
    </section>
  );
}
