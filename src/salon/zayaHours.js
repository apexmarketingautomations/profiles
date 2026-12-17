import { contact } from "./data.js";
import { floridaToday } from "./schedule.js";
import { whenRequested } from "./zayaSchedule.js";

const localTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: contact.timeZone,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
const dayOf = (date) => (new Date(date + "T12:00Z").getUTCDay() + 6) % 7;
const time = (value) =>
  new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: value.endsWith(":00") ? undefined : "2-digit",
    timeZone: "UTC",
  }).format(new Date("2024-01-01T" + value + "Z"));

// Use the salon's published weekly schedule, independently of appointment availability.
// A bare weekday after an hours question is a follow-up, never a booking instruction.
export function hoursQuestion(q, previous, now = new Date()) {
  const closing =
    /\b(close|closes|closing|clsoe|closs|shut|how late|open (?:until|till)|until (?:what|when))\b/.test(
      q,
    );
  const opening =
    /\b(opens?|opening (?:time|hours)|how early)\b/.test(q) &&
    !/\bopen (?:slots?|times?|appointments?|spots?|my|the app|the designer|the studio)\b/.test(
      q,
    );
  const schedule =
    /\b(hours?|closed|late nights?|business hrs|store hrs)\b/.test(q);
  const { date } = whenRequested(q, {}, now);
  const follow =
    previous.hoursFocus &&
    date &&
    /^(?:(?:what about|how about|and|on|y|el|e|et|le|para|na|no|en|ou|o|que tal) )*(?:today|tomorrow|tonight|tmrw|tmr|(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*)\s*[.!?]*$/.test(
      q,
    );
  if (!closing && !opening && !schedule && !follow) return null;
  if (
    /\b(how many hours|in an hour|in \d+ hours?|hours? (?:long|of work)|close (?:to|by)|\d+ hours? (?:before|after))\b/.test(
      q,
    )
  )
    return null;
  const askingStatus =
    /\b(now|currently|still open|already closed|are you (?:guys )?(?:open|closed)\s*[?!.]*$)\b/.test(
      q,
    );
  const focus = closing
    ? "close"
    : opening && !askingStatus
      ? "open"
      : follow
        ? previous.hoursFocus
        : "hours";
  const today = floridaToday(now);
  const todayIndex = dayOf(today);
  const weekdays = contact.hours.flatMap((d, i) =>
    q.includes(d.day.toLowerCase()) ? [i] : [],
  );
  let days = weekdays.length
    ? weekdays
    : date && Number.isFinite(dayOf(date))
      ? [dayOf(date)]
      : [];
  if (!weekdays.length && /weekend/.test(q)) days = [5, 6];
  if (
    !days.length &&
    (closing || opening || /\b(now|currently|closed)\b/.test(q)) &&
    !/\b(week|weekly|which days|what days|late nights)\b/.test(q)
  )
    days = [todayIndex];
  const single = days.length === 1;
  const todayOnly =
    single &&
    (!date || date === today) &&
    days[0] === todayIndex &&
    !weekdays.length;
  const current = localTime.format(now);
  const d = contact.hours[todayIndex];
  const status =
    todayOnly && askingStatus
      ? d.opens && current >= d.opens && current < d.closes
        ? "open"
        : "closed"
      : "";
  return {
    focus,
    days,
    todayOnly,
    status,
    current,
    showAddress: /direction|address|located/.test(q),
  };
}

export function hoursText(info, lang = "en") {
  const { focus, days, todayOnly, status, showAddress } = info;
  const say = (en, es, pt, fr) => ({ en, es, pt, fr })[lang];
  const weekday = (i) =>
    new Intl.DateTimeFormat(lang, { weekday: "long", timeZone: "UTC" }).format(
      Date.UTC(2024, 0, 1 + i),
    );
  const closed = say("Closed", "Cerrado", "Fechado", "Fermé");
  const lines = [];
  if (status)
    lines.push(
      status === "open"
        ? say(
            "We’re open now.",
            "Estamos abiertos ahora.",
            "Estamos abertos agora.",
            "Le salon est ouvert en ce moment.",
          )
        : say(
            "We’re closed right now.",
            "Ahora estamos cerrados.",
            "Estamos fechados agora.",
            "Le salon est fermé en ce moment.",
          ),
    );
  if (days.length === 1) {
    const i = days[0],
      d = contact.hours[i];
    const when = todayOnly
      ? say("Today", "Hoy", "Hoje", "Aujourd’hui") + " (" + weekday(i) + ")"
      : weekday(i);
    let answer = closed;
    if (d.opens) {
      const end = time(d.closes),
        start = time(d.opens);
      answer =
        focus === "close"
          ? say(
              "We close at " + end,
              "Cerramos a las " + end,
              "Fechamos às " + end,
              "Fermeture à " + end,
            )
          : focus === "open"
            ? say(
                "We open at " + start,
                "Abrimos a las " + start,
                "Abrimos às " + start,
                "Ouverture à " + start,
              )
            : d.label;
    }
    lines.push(when + " · " + answer + ".");
    if (
      (!d.opens || (status === "closed" && info.current >= d.closes)) &&
      todayOnly
    ) {
      for (let offset = 1; offset <= 7; offset++) {
        const j = (i + offset) % 7;
        const next = contact.hours[j];
        if (next.opens) {
          lines.push(
            say(
              "Next opening",
              "Próxima apertura",
              "Próxima abertura",
              "Prochaine ouverture",
            ) +
              " · " +
              weekday(j) +
              " " +
              time(next.opens) +
              ".",
          );
          break;
        }
      }
    }
  } else {
    for (const [i, d] of contact.hours.entries())
      if (!days.length || days.includes(i))
        lines.push(weekday(i) + " · " + (d.opens ? d.label : closed));
  }
  lines.push(
    say(
      "Fort Myers time (ET).",
      "Hora de Fort Myers (ET).",
      "Horário de Fort Myers (ET).",
      "Heure de Fort Myers (ET).",
    ),
  );
  if (showAddress) lines.push(contact.address);
  return lines.join("\n");
}
