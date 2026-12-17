import React, { useState, useEffect } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarBlank,
  CaretDown,
  ArrowClockwise,
  Check,
} from "@phosphor-icons/react";
import { owner } from "./data";
import { daysFor, prettyTime, durationFor, artistsFor } from "./schedule.js";
import "./booking.css";
import { appointment } from "./appointments.js";

const PAGE = 5;
export function ArtistSelect({ service, artist, onChange }) {
  const artists = artistsFor(service);
  const person =
    artist === owner.name ? owner : artists.find((p) => p.name === artist);
  return (
    <label className="artist-label">
      Preferred artist
      <span className="artist-row">
        {person?.photo && (
          <img
            src={"/salon/" + person.photo + "-sm.webp"}
            width="32"
            height="32"
            alt=""
          />
        )}
        <select value={artist} onChange={(e) => onChange(e.target.value)}>
          <option value="">
            {artists[0]?.id
              ? "First available"
              : "First available hair stylist"}
          </option>
          {artists
            .filter((p) => p.id)
            .map((p) => (
              <option key={p.id}>{p.name}</option>
            ))}
          <optgroup label="By request only">
            <option value={owner.name}>Randi-Jo · owner</option>
          </optgroup>
        </select>
      </span>
    </label>
  );
}

// The same salon calendar serves the designers, service pages and assistant.
function useTimes(query) {
  const [response, setResponse] = useState({});
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let stopped = false,
      loading = false;
    async function refresh() {
      if (loading || stopped || document.hidden) return;
      loading = true;
      try {
        const options = Object.fromEntries(new URLSearchParams(query));
        const { slots, estimate, textUpdates, reviewTexts, offerTexts } =
          await appointment({
            action: "times",
            ...options,
          });
        if (!stopped)
          setResponse({
            query,
            slots,
            estimate,
            textUpdates,
            reviewTexts,
            offerTexts,
          });
      } catch (e) {
        if (!stopped)
          setResponse({
            query,
            error: e.message,
          });
      } finally {
        loading = false;
      }
    }
    refresh();
    window.addEventListener("pageshow", refresh);
    const timer = setInterval(refresh, 30000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      stopped = true;
      clearInterval(timer);
      window.removeEventListener("pageshow", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [query, tick]);
  return {
    ...(response.query === query ? response : {}),
    retry: () => setTick((n) => n + 1),
  };
}

export function SchedulePicker({
  service,
  artist,
  date,
  time,
  exclude = "",
  onChange,
  recheck,
  confirmLabel,
  onConfirm,
  busy = false,
  unchanged = false,
  error = "",
}) {
  const byRequest = artist === owner.name;
  const [days] = useState(() => daysFor());
  const selected = days.find((d) => d.id === date) || days[0];
  const index = days.indexOf(selected);
  const start = Math.floor(index / PAGE) * PAGE;
  const visible = days.slice(start, start + PAGE);
  const query = new URLSearchParams({
    service,
    artist,
    date: selected.id,
    exclude,
  }).toString();
  const {
    error: fetchError,
    slots,
    retry,
    estimate,
    textUpdates,
    reviewTexts,
    offerTexts,
  } = useTimes(query);
  const picked =
    date === selected.id && time && slots?.find((s) => s.time === time);
  const noLongerAvailable = date === selected.id && time && slots && !picked;
  // Only skip the duplicate date picker when the live query still validates
  // the exact chat selection. A taken slot or a change keeps the picker open.
  useEffect(() => {
    if (!recheck?.current || (!slots && !fetchError)) return;
    recheck.current = false;
    if (
      picked &&
      !error &&
      !fetchError &&
      (!artist || picked.assignedArtist === artist)
    )
      onConfirm(estimate, { textUpdates, reviewTexts, offerTexts });
  }, [
    recheck,
    slots,
    fetchError,
    picked,
    error,
    artist,
    estimate,
    textUpdates,
    reviewTexts,
    offerTexts,
    onConfirm,
  ]);
  const selectDate = (id) => {
    if (recheck) recheck.current = false;
    if (id !== selected.id) onChange({ date: id, time: "" });
  };
  const duration = durationFor(service);
  return (
    <div className="slot-picker">
      {estimate != null && (
        <p className="visit-summary">From ${(estimate / 100).toFixed(2)}</p>
      )}
      {byRequest && (
        <p className="visit-caption">
          These times follow salon hours. Randi-Jo’s availability and your
          service still need confirmation.
        </p>
      )}
      <div className="slot-label">
        <strong>Select a date</strong>
        <label className="all-days">
          <CalendarBlank size={17} />
          All dates
          <CaretDown size={13} />
          <select
            aria-label="All dates"
            value={selected.id}
            onChange={(e) => selectDate(e.target.value)}
            disabled={busy}
          >
            {days.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="dates-strip" role="group" aria-label="Appointment dates">
        <button
          type="button"
          className="stepper"
          aria-label="Earlier dates"
          disabled={busy || start === 0}
          onClick={() => selectDate(days[start - PAGE].id)}
        >
          <ArrowLeft size={18} />
        </button>
        {visible.map((d) => (
          <button
            type="button"
            key={d.id}
            className="day-option"
            aria-pressed={selected.id === d.id}
            disabled={busy}
            onClick={() => selectDate(d.id)}
          >
            <span>{d.weekday}</span>
            <b>{d.short}</b>
            <span className="sr-only"> {d.id.slice(0, 4)}</span>
          </button>
        ))}
        <button
          type="button"
          className="stepper"
          aria-label="Later dates"
          disabled={busy || start + PAGE >= days.length}
          onClick={() => selectDate(days[start + PAGE].id)}
        >
          <ArrowRight size={18} />
        </button>
      </div>
      <div className="slot-label times">
        <strong>{byRequest ? "Preferred time" : "Start time"}</strong>
        <span>Fort Myers, FL</span>
      </div>
      <span role="status" className="sr-only">
        {selected.name}
        {slots &&
          " · " +
            slots.length +
            (byRequest ? " times to request" : " available start times")}
      </span>
      {fetchError ? (
        <div className="load-times">
          <span role="alert">{fetchError}</span>{" "}
          <button className="try-again" type="button" onClick={retry}>
            <ArrowClockwise size={18} />
            Try again
          </button>
        </div>
      ) : !slots ? (
        <p className="load-times" role="status">
          Checking the salon calendar…
        </p>
      ) : !slots.length ? (
        <p className="load-times" role="status">
          No openings for this selection. Try another day or artist.
        </p>
      ) : (
        <div
          className="times-grid"
          role="group"
          aria-label={byRequest ? "Times to request" : "Available start times"}
        >
          {slots.map((s) => (
            <button
              key={s.time}
              type="button"
              aria-pressed={picked?.time === s.time}
              disabled={busy}
              onClick={() => onChange({ date: selected.id, time: s.time })}
            >
              {prettyTime(s.time)}
            </button>
          ))}
        </div>
      )}
      {noLongerAvailable ? (
        <p role="alert" className="slot-error">
          That time was just taken. Pick a new start time.
        </p>
      ) : error ? (
        <p role="alert" className="slot-error">
          {error}
        </p>
      ) : null}
      <div className="slot-caption" aria-live="polite">
        {picked ? (
          <>
            <Check weight="bold" size={15} /> {prettyTime(picked.time)} –{" "}
            {prettyTime(picked.endTime)} · {duration} min
          </>
        ) : (
          "Allow about " + duration + " min · Eastern time"
        )}
      </div>
      <button
        type="button"
        className="cta"
        disabled={busy || !picked || unchanged}
        onClick={() =>
          onConfirm(estimate, { textUpdates, reviewTexts, offerTexts })
        }
      >
        {confirmLabel}
        <ArrowRight weight="bold" size={18} />
      </button>
    </div>
  );
}
