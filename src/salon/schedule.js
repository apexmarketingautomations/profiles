// Planning estimates used for appointment requests and conflict checks.
// The salon's published open days and artist specialties come from data.js.
import { treatmentFor, treatments } from "./treatments.js";
import { contact, services, team } from "./data.js";

const minutesByService = new Map([
  ["Pedicures", 60],
  ["Color & Highlights", 120],
  ["Gray Coverage", 90],
  ["Cuts & Styling", 60],
  ["Blowouts", 45],
  ["Circadia Signature Facials", 60],
  ["Dermaplaning", 45],
  ["Body Treatments", 90],
  ["Lash Extensions & Fills", 90],
  ["Brow Shaping", 30],
  ["Facial Waxing", 30],
  ["Body Waxing", 60],
  ["Manicures", 60],
  ["Acrylic & Gel Extensions", 120],
  ["Custom Nail Art", 90],
  ["Fills & Repairs", 60],
]);
export const nailServices = services
  .find((s) => s.id === "nails")
  .items.filter((s) => s.name !== "Pedicures");
export const nailArtists = team.filter((p) => p.services.includes("nails"));
export function groupFor(service) {
  const treatment = treatmentFor(service);
  return services.find((group) =>
    treatment
      ? group.id === treatment.group
      : group.items.some((item) => item.name === service),
  );
}
export const priceMenu = [
  ...treatments.map((t) => t.name),
  ...services.flatMap((g) => g.items.map((item) => item.name)),
];
export function artistsFor(service) {
  const id = groupFor(service)?.id;
  const roster = team.filter((person) => person.services.includes(id));
  return id === "hair" ? [{ name: "Hair stylist" }, ...roster] : roster;
}
export function durationFor(service) {
  const t = treatmentFor(service);
  if (t) return t.call ? undefined : t.minutes;
  return minutesByService.get(service);
}
// First available and the payment pilot use the scheduled roster only.
export function automaticArtistsFor(service) {
  return artistsFor(service).filter((person) => !person.requestOnly);
}
export const step = 30;
export const slotStep = (service) =>
  treatmentFor(service)?.minutes % step ? 15 : step;
export const horizon = 90;

const dayFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: contact.timeZone,
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
});
const localFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: contact.timeZone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const weekday = new Intl.DateTimeFormat("en-US", {
  timeZone: contact.timeZone,
  weekday: "short",
});
const monthDay = new Intl.DateTimeFormat("en-US", {
  timeZone: contact.timeZone,
  month: "short",
  day: "numeric",
});
const isoDay = (date) => date.toISOString().slice(0, 10);
export function floridaToday(now = new Date()) {
  const parts = Object.fromEntries(
    localFormatter.formatToParts(now).map((p) => [p.type, p.value]),
  );
  return [parts.year, parts.month, parts.day].join("-");
}
// Dates represent Florida civil days. Midday UTC stays on the same date
// in Florida in both daylight and standard time. Advance by calendar days.
const midday = (id) => new Date(id + "T12:00:00Z");
export const prettyDay = (id) => dayFormatter.format(midday(id));
export const periodOf = (time) =>
  time < "12:00" ? "Morning" : time < "18:00" ? "Afternoon" : "Evening";
export function asMinutes(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}
function two(v) {
  return String(v).padStart(2, "0");
}
function asTime(minutes) {
  return two(Math.floor(minutes / 60)) + ":" + two(minutes % 60);
}
export function prettyTime(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return (
    (hours % 12 || 12) + ":" + two(minutes) + " " + (hours < 12 ? "AM" : "PM")
  );
}
function salonHours(d) {
  return contact.hours[(d.getUTCDay() + 6) % 7];
}
export function daysFor(now = new Date()) {
  const d = midday(floridaToday(now)),
    days = [];
  for (let i = 1; i <= horizon; i++) {
    d.setUTCDate(d.getUTCDate() + 1);
    if (salonHours(d).opens)
      days.push({
        id: isoDay(d),
        name: dayFormatter.format(d),
        weekday: weekday.format(d),
        short: monthDay.format(d),
      });
  }
  return days;
}
export function hoursFor(date, now) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const day = midday(date),
    today = floridaToday(now);
  if (!Number.isFinite(day.getTime()) || isoDay(day) !== date || date <= today)
    return null;
  const max = midday(today);
  max.setUTCDate(max.getUTCDate() + horizon);
  const hours = salonHours(day);
  return day <= max && hours.opens ? hours : null;
}

// Existing records without a time are unscheduled preferences. Only exact
// reservations consume capacity. Half-open intervals allow back-to-back work.
export function availableStarts(
  { date, service, artist = "", exclude = "" },
  requests,
  now = new Date(),
) {
  const hours = hoursFor(date, now),
    duration = durationFor(service);
  if (!hours || !duration) return [];
  const reserved = requests.filter(
    (r) =>
      r.id !== exclude && r.date === date && r.time && r.status !== "Cancelled",
  );
  const candidates = (
    artist ? artistsFor(service) : automaticArtistsFor(service)
  )
    .filter((p) => !artist || p.name === artist)
    .map((p) => {
      const blocks = reserved
        .filter((r) => r.assignedArtist === p.name)
        .map((r) => ({ start: asMinutes(r.time), end: asMinutes(r.endTime) }));
      return {
        name: p.name,
        blocks,
        minutes: blocks.reduce((n, b) => n + b.end - b.start, 0),
      };
    })
    .sort((a, b) => a.minutes - b.minutes);
  const starts = [];
  for (
    let start = asMinutes(hours.opens);
    start + duration <= asMinutes(hours.closes);
    start += slotStep(service)
  ) {
    const end = start + duration;
    const free = candidates.find(
      (c) => !c.blocks.some((b) => start < b.end && end > b.start),
    );
    if (free)
      starts.push({
        time: asTime(start),
        endTime: asTime(end),
        assignedArtist: free.name,
        duration,
      });
  }
  return starts;
}
