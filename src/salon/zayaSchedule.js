import { appointment } from "./appointments.js";
import { contact } from "./data.js";
import {
  daysFor,
  floridaToday,
  prettyDay,
  prettyTime,
  asMinutes,
  horizon,
} from "./schedule.js";

const iso = (d) => d.toISOString().slice(0, 10);
const noon = (day) => new Date(day + "T12:00:00Z");
const plus = (day, n) => iso(new Date(noon(day).valueOf() + n * 86400000));
const weekdays = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const months = [
  "jan",
  "feb",
  "mar",
  "apr",
  "may",
  "jun",
  "jul",
  "aug",
  "sep",
  "oct",
  "nov",
  "dec",
];

// Interpret guest dates as Fort Myers calendar days, regardless of device zone.
export function whenRequested(raw, previous = {}, now = new Date()) {
  const q = raw.toLowerCase().replace(/[.](?=[m\s]|$)/g, "");
  const today = floridaToday(now);
  const day = q.match(
    /\b(sun(?:day)?|mon(?:day)?|tue(?:s|sday)?|wed(?:nesday)?|thu(?:rs|rsday)?|fri(?:day)?|sat(?:urday)?)s?\b/,
  );
  const full = q.match(/\b\d{4}-\d\d-\d\d\b/)?.[0];
  const numeric = q.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\b/);
  const written = q.match(
    /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?\b/,
  );
  let date = "";
  if (full) date = full;
  else if (numeric || written) {
    const [, month, d, year] = numeric || written;
    const md = [numeric ? Number(month) : months.indexOf(month) + 1, Number(d)]
      .map((x) => String(x).padStart(2, "0"))
      .join("-");
    date =
      (year || Number(today.slice(0, 4)) + Number(md < today.slice(5))) +
      "-" +
      md;
  } else if (/\bday after tomorrow\b/.test(q)) date = plus(today, 2);
  else if (/\b(tomorrow|tmrw|tmr)\b/.test(q)) date = plus(today, 1);
  else if (/\b(today|tonight)\b/.test(q)) date = today;
  else if (day || /\bweekend\b/.test(q)) {
    const n = day ? weekdays.indexOf(day[1].slice(0, 3)) : 6;
    date = plus(today, (n - noon(today).getUTCDay() + 7) % 7 || 7);
  }
  const reset =
    /\b(earliest|next opening|soonest|any day|another day|next day|next week)\b/.test(
      q,
    );
  const period = /\bmorning\b/.test(q)
    ? "morning"
    : /\bafternoon\b/.test(q)
      ? "afternoon"
      : /\b(evening|after work|tonight)\b/.test(q)
        ? "evening"
        : "";
  const match =
    q.match(
      /\b(?:(at|after|before|around|from)\s+)?(1[0-2]|[1-9])(?::([0-5]\d))?\s*(am|pm)\b/,
    ) ||
    q.match(
      /\b(at|after|before|around|from)\s+(2[0-3]|1[0-9]|[1-9])(?::([0-5]\d))?\b(?![/-])/,
    );
  let time = "";
  if (match) {
    const hr = Number(match[2]);
    const pm = match[4] ? match[4] === "pm" : hr < 10 || hr >= 12;
    time =
      String((hr % 12) + (pm ? 12 : 0)).padStart(2, "0") +
      ":" +
      (match[3] || "00");
  } else if (/\bnoon\b/.test(q)) time = "12:00";
  const constraint = time
    ? ["after", "before", "from"].includes(match?.[1])
      ? match[1]
      : "exact"
    : period;
  const clearTime =
    reset || !!period || /\b(any time|anytime|other times)\b/.test(q);
  const nextDay = /\b(another day|next day)\b/.test(q);
  const week = /\bnext week\b/.test(q);
  const anchor = week
    ? plus(today, 8 - (noon(today).getUTCDay() || 7))
    : nextDay && previous.date && Number.isFinite(noon(previous.date).valueOf())
      ? plus(previous.date, 1)
      : "";
  return {
    date: date || (reset ? "" : previous.date || ""),
    time: time || (clearTime ? "" : previous.time || ""),
    constraint: constraint || (clearTime ? "" : previous.constraint || ""),
    anchor: anchor || (!date && !reset && previous.anchor) || "",
    specified: !!(date || reset || time || period || clearTime),
  };
}

export function wantsCalendar(q) {
  return /\b(book(?:ing)?|availability|available|appointments?|openings?|slots?|times?|schedule|fit me in|squeeze me in|reserve|next day|next week|another day|anytime|soonest|earliest|when can|free on)\b/i.test(
    q,
  );
}

function rankSlots(slots, { time, constraint }) {
  if (time && constraint === "exact") {
    const difference = (s) => Math.abs(asMinutes(s.time) - asMinutes(time));
    return [...slots].sort((a, b) => difference(a) - difference(b));
  }
  return slots.filter((s) => {
    if (constraint === "morning") return s.time < "12:00";
    if (constraint === "afternoon")
      return s.time >= "12:00" && s.time < "17:00";
    if (constraint === "evening") return s.time >= "17:00";
    if (constraint === "after") return s.time > time;
    if (constraint === "from") return s.time >= time;
    if (constraint === "before") return s.time < time;
    return true;
  });
}

export async function findOpenings(
  state,
  {
    signal,
    now = new Date(),
    read = appointment,
    pricingOnly = false,
    exactDay = false,
  } = {},
) {
  const days = daysFor(now),
    today = floridaToday(now);
  const { date, time, constraint, artist, service, anchor } = state;
  if (
    date &&
    (!/^\d{4}-\d\d-\d\d$/.test(date) ||
      !Number.isFinite(noon(date).valueOf()) ||
      iso(noon(date)) !== date ||
      date < today ||
      date > plus(today, horizon))
  )
    return {
      invalid: true,
      message:
        "Let’s try a date in the next " +
        horizon +
        " days. What day works for you?",
      slots: [],
    };
  const context = {
    today: date === today,
    closed: !!date && date !== today && !days.some((d) => d.id === date),
  };
  let reason = "";
  if (date === today)
    reason =
      "For today, call " + contact.phone + ". Online requests start tomorrow. ";
  else if (context.closed) reason = "We’re closed on " + prettyDay(date) + ". ";
  const start = date || anchor || today;
  const candidates = days
    .filter((d) => (exactDay ? d.id === date : d.id >= start))
    .slice(0, pricingOnly ? 1 : 5);
  let price = "";
  for (const d of candidates) {
    signal?.throwIfAborted();
    const result = await read(
      { action: "times", date: d.id, service, artist: artist || "" },
      signal,
    );
    if (!Array.isArray(result.slots)) throw Error("No calendar response");
    price =
      Number.isSafeInteger(result.estimate) && result.estimate >= 0
        ? "From $" +
          (result.estimate / 100).toFixed(2) +
          ". Your artist confirms the final price."
        : "I don’t see a published price for that service. Call " +
          contact.phone +
          " for a quote.";
    if (pricingOnly)
      return {
        price,
        amount:
          Number.isSafeInteger(result.estimate) && result.estimate >= 0
            ? result.estimate
            : null,
        slots: [],
      };
    const valid = result.slots.filter(
      (s) =>
        s.time && s.assignedArtist && (!artist || s.assignedArtist === artist),
    );
    const ranked = rankSlots(valid, state);
    if (!ranked.length) {
      if (d.id === date)
        reason = "I couldn’t find a match for " + d.name + ". ";
      continue;
    }
    const other = date && d.id !== date;
    const exact = time && constraint === "exact" && ranked[0].time === time;
    if (!other && time && constraint === "exact" && !exact)
      reason =
        prettyTime(time) + " isn’t open that day. Here are nearby times. ";
    return {
      ...context,
      alternative: !!(other || (time && constraint === "exact" && !exact)),
      date: d.id,
      price: result.estimate != null ? price : "",
      slots: ranked,
      message:
        reason +
        (other ? "I found an alternative on " : "Here’s what’s open on ") +
        d.name +
        " (ET).",
    };
  }
  if (exactDay && date)
    return {
      ...context,
      price: "",
      slots: [],
      empty: true,
      date,
      message:
        "No openings on " + prettyDay(date) + ". Choose another day or artist.",
    };
  return {
    ...context,
    // Stay in chat even if all the days checked were sold out or filtered out.
    date: candidates[0]?.id,
    empty: true,
    price,
    message:
      reason +
      "I couldn’t find a match in the dates I checked. Try a different day or artist.",
    slots: [],
  };
}
