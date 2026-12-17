import React, { useState } from "react";
import { motion } from "motion/react";
import { CalendarCheck } from "@phosphor-icons/react";
import {
  artists,
  clock,
  salonWeek,
  time,
  weekdays,
  workingHours,
} from "./ledger.js";
import { asMinutes } from "./schedule.js";
import { Button, Portrait } from "./Pilot";

const normal = salonWeek();
const hoursLabel = (shift) =>
  shift ? clock(shift.start) + " – " + clock(shift.end) : "Off";

export function OnDuty({ db, date, artist, choose, go, manager }) {
  const shifts = artists.map((name) => ({
    name,
    shift: workingHours(db, name, date),
  }));
  const selected = shifts.find((s) => s.name === artist);
  return (
    <details className="pd-duty">
      <summary>
        {selected
          ? selected.name + " · " + hoursLabel(selected.shift)
          : shifts.filter((s) => s.shift).length +
            " of " +
            artists.length +
            " scheduled"}
        <small>View shifts and filter visits</small>
      </summary>
      <div className="pd-people">
        {shifts.map(({ name, shift }) => (
          <Button
            key={name}
            aria-pressed={name === artist}
            onClick={() => choose(name === artist ? "" : name)}
          >
            <Portrait artist={name} />
            <span>
              {name}
              <small>{hoursLabel(shift)}</small>
            </span>
          </Button>
        ))}
      </div>
      {manager && (
        <Button onClick={() => go("Weekly hours", artist)}>
          Edit weekly hours
        </Button>
      )}
    </details>
  );
}

export default function Roster({ db, busy, run, id, flags, go }) {
  const [artist, choose] = useState(artists.includes(id) ? id : artists[0]);
  const [draft, edit] = useState(null);
  const saved = db.rosters?.[artist] ?? normal;
  const week = draft ?? saved;
  const dirty = JSON.stringify(week) !== JSON.stringify(saved);
  const minutes = week.reduce(
    (total, day) => total + (day ? day.end - day.start : 0),
    0,
  );
  const invalid = week.some(
    (day) =>
      day &&
      (!Number.isInteger(day.start) ||
        !Number.isInteger(day.end) ||
        day.start >= day.end),
  );
  function change(index, value) {
    edit(week.map((current, i) => (i === index ? value : current)));
  }
  if (!flags.manager) return null;
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (
          !busy &&
          dirty &&
          !invalid &&
          (await run({ action: "roster", artist, week }))
        )
          edit(null);
      }}
    >
      <div className="office-bar">
        <div className="pd-pair">
          <Portrait artist={artist} />
          <label>
            Technician
            <select
              value={artist}
              disabled={busy || dirty}
              onChange={(e) => {
                choose(e.target.value);
                edit(null);
              }}
            >
              {artists.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="pd-week-summary" role="status">
          <span className="eyebrow">Weekly schedule</span>
          <h3>
            {invalid
              ? "Check times"
              : week.filter(Boolean).length +
                " days · " +
                minutes / 60 +
                " hours"}
          </h3>
        </div>
      </div>
      <p>
        Fort Myers time. Set recurring hours here and use the day book to block
        individual dates. Existing visits stay protected.
      </p>
      <motion.div
        key={artist}
        initial={{ opacity: 0.6 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.16 }}
      >
        {normal.map((limits, i) => {
          const day = week[i];
          return (
            <div className="pd-week-day" key={weekdays[i]}>
              <strong>{weekdays[i]}</strong>
              {!limits ? (
                <small>Salon closed</small>
              ) : (
                <>
                  <Button
                    disabled={busy}
                    aria-label={weekdays[i] + " working"}
                    aria-pressed={!!day}
                    onClick={() => change(i, day ? null : limits)}
                  >
                    {day ? "Working" : "Off"}
                  </Button>
                  {day && (
                    <div className="pd-shift">
                      {["start", "end"].map((field) => (
                        <label key={field}>
                          {field === "start" ? "From" : "Until"}
                          <input
                            type="time"
                            aria-label={weekdays[i] + " " + field}
                            min={time(limits.start)}
                            max={time(limits.end)}
                            step="900"
                            required
                            disabled={busy}
                            value={
                              Number.isInteger(day[field])
                                ? time(day[field])
                                : ""
                            }
                            onChange={(e) =>
                              change(i, {
                                ...day,
                                [field]: e.target.value
                                  ? asMinutes(e.target.value)
                                  : null,
                              })
                            }
                          />
                        </label>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
      </motion.div>
      {invalid && (
        <p role="alert">
          Choose a start time earlier than the end of each shift.
        </p>
      )}
      {dirty && (
        <p role="status">
          Save or discard changes before switching technicians.
        </p>
      )}
      <div className="office-actions">
        <Button type="submit" primary disabled={!dirty || busy || invalid}>
          <CalendarCheck />
          Save hours
        </Button>
        {dirty && (
          <Button disabled={busy} onClick={() => edit(null)}>
            Discard
          </Button>
        )}
        <Button disabled={busy} onClick={() => edit(normal)}>
          Use salon hours
        </Button>
        {!dirty && <Button onClick={() => go("Day book")}>Day book</Button>}
      </div>
    </form>
  );
}
