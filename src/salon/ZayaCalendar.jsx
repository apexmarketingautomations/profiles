import React, { useState } from "react";
import { CaretLeft, CaretRight, CalendarBlank } from "@phosphor-icons/react";
import { owner } from "./data";
import { daysFor, prettyTime } from "./schedule.js";
import { label, locales } from "./zayaLanguages.js";

const size = 5;
const dayText = (id, lang, options) =>
  new Intl.DateTimeFormat(locales[lang], {
    ...options,
    timeZone: "UTC",
  }).format(new Date(id + "T12:00:00Z"));
export function ZayaCalendar({ turn, lang, ask, book }) {
  const t = (key) => label(key, lang);
  const { state, slots = [] } = turn;
  const [days] = useState(() => daysFor());
  const [start, setStart] = useState(
    () =>
      Math.floor(
        Math.max(
          0,
          days.findIndex((d) => d.id === state.date),
        ) / size,
      ) * size,
  );
  const visible = days.slice(start, start + size);
  const firstDay = visible[0].id;
  const lastDay = visible.at(-1).id;
  const monthLabel =
    firstDay.slice(0, 7) === lastDay.slice(0, 7)
      ? dayText(firstDay, lang, { month: "long", year: "numeric" })
      : new Intl.DateTimeFormat(locales[lang], {
          month: "short",
          year: "numeric",
          timeZone: "UTC",
        }).formatRange(new Date(firstDay), new Date(lastDay));
  const dateLabel = (id) =>
    dayText(id, lang, {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  const showDay = (id) =>
    ask(id + " any time", false, { day: id, caption: dateLabel(id) });
  const sameArtist =
    slots.length &&
    slots.every((s) => s.assignedArtist === slots[0].assignedArtist);
  return (
    <section className="z-calendar" aria-label={t("Choose a date and time")}>
      {state.artist === owner.name && (
        <p className="z-meta">
          {t(
            "Preferred times only. The salon confirms the service and time with Randi-Jo.",
          )}
        </p>
      )}
      <div className="z-month">
        <strong>{monthLabel}</strong>
        <label>
          <CalendarBlank aria-hidden="true" />
          {t("All dates")}
          <select
            value={state.date}
            aria-label={t("All dates")}
            onChange={(e) => showDay(e.target.value)}
          >
            {days.map((d) => (
              <option key={d.id} value={d.id}>
                {dateLabel(d.id)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="z-days">
        <button
          disabled={!start}
          aria-label={t("Earlier dates")}
          onClick={() => setStart(Math.max(0, start - size))}
        >
          <CaretLeft />
        </button>
        {visible.map((d) => (
          <button
            key={d.id}
            aria-pressed={d.id === state.date}
            aria-label={dateLabel(d.id)}
            onClick={() => showDay(d.id)}
          >
            <span>{dayText(d.id, lang, { weekday: "short" })}</span>
            <b>{Number(d.id.slice(-2))}</b>
          </button>
        ))}
        <button
          disabled={start + size >= days.length}
          aria-label={t("Later dates")}
          onClick={() => setStart(start + size)}
        >
          <CaretRight />
        </button>
      </div>
      <div className="z-count">
        <b>
          {dateLabel(state.date)} · {slots.length}{" "}
          {t(slots.length === 1 ? "time" : "times")} (ET)
        </b>
        {state.constraint && (
          <button onClick={() => showDay(state.date)}>{t("All times")}</button>
        )}
      </div>
      {slots.length > 0 && (
        <>
          {sameArtist && !state.artist && (
            <div className="z-meta">{t(slots[0].assignedArtist)}</div>
          )}
          <div className="z-times">
            {slots.map((s) => (
              <button
                key={s.time}
                aria-label={prettyTime(s.time) + " · " + t(s.assignedArtist)}
                onClick={() => book(s)}
              >
                <b>{prettyTime(s.time)}</b>
                {!sameArtist && <small>{t(s.assignedArtist)}</small>}
              </button>
            ))}
          </div>
          <p className="z-meta">
            {t("Choose a time to review your request.")}{" "}
            {t("Times are in Fort Myers. The salon confirms your request.")}
          </p>
        </>
      )}
    </section>
  );
}
