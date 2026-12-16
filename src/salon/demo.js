// The presentation never uses the salon's calendar or a shared database.
// This tab owns a short-lived sample schedule, including any design snapshots.
import { availableStarts } from "./schedule.js";

const key = "profiles.visit-preview.v1";
export const guest = { name: "Jamie Taylor", phone: "(239) 555-0148" };
export function visits() {
  const rows = JSON.parse(sessionStorage.getItem(key) || "[]");
  if (!Array.isArray(rows))
    throw new Error("Open the demo in a new tab to start over.");
  return rows;
}
function write(rows) {
  try {
    sessionStorage.setItem(key, JSON.stringify(rows));
  } catch {
    throw new Error(
      "This tab couldn’t save another preview. Remove a sample visit or try a new tab.",
    );
  }
}
function position({ date, time, artist, service }, rows, exclude = "") {
  const slot = availableStarts({ date, service, artist, exclude }, rows).find(
    (option) => option.time === time,
  );
  if (!slot) {
    const error = new Error(
      "That time is unavailable. Please choose another time.",
    );
    error.conflict = true;
    throw error;
  }
  return { date, artist, ...slot };
}
export function saveVisit({
  service,
  artist,
  date,
  time,
  notes,
  image,
  summary,
  reference,
  tone,
  finish,
}) {
  const rows = visits();
  const row = {
    ...guest,
    service,
    notes,
    image,
    summary,
    reference,
    tone,
    finish,
    ...position({ service, artist, date, time }, rows),
    id: crypto.randomUUID().slice(0, 8).toUpperCase(),
    status: "Pending",
    createdAt: new Date().toISOString(),
    version: 1,
  };
  write([row, ...rows]);
  return row;
}
export function changeVisit(entry, change) {
  const rows = visits();
  const row = rows.find((r) => r.id === entry.id);
  if (!row || row.version !== entry.version)
    throw new Error("This preview has changed. Refresh the list.");
  if (!change) {
    write(rows.filter((r) => r !== row));
    return;
  }
  if (row.status === "Cancelled") throw new Error("That visit was cancelled.");
  if (change.time) {
    Object.assign(
      row,
      position({ ...change, service: row.service }, rows, row.id),
      { status: "Pending" },
    );
  } else if (["Approved", "Cancelled"].includes(change.status)) {
    row.status = change.status;
  } else throw new Error("Choose a different action.");
  row.version++;
  write(rows);
  return row;
}
