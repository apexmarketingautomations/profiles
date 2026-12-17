import { services } from "./data.js";

export const feedbackTopics = [
  "Overall visit",
  "Service quality",
  "Wait time",
  "Booking",
  "Pricing",
  "Cleanliness",
  "Team",
  "Other",
];
const menu = services.flatMap((group) => group.items.map((item) => item.name));
// Only predefined choices and small counts can cross the staff service boundary.
export function draftInput(data) {
  if (data?.kind === "brief") {
    const result = { kind: "brief" };
    for (const field of [
      "booked",
      "waiting",
      "shiftsOpen",
      "lowStock",
      "rebook",
      "tomorrow",
    ]) {
      if (
        !Number.isSafeInteger(data[field]) ||
        data[field] < 0 ||
        data[field] > 100000
      )
        return null;
      result[field] = data[field];
    }
    return result;
  }
  if (
    data?.kind === "review" &&
    Number.isInteger(data.rating) &&
    data.rating >= 1 &&
    data.rating <= 5
  ) {
    return {
      kind: "review",
      rating: data.rating,
      topic: feedbackTopics.includes(data.topic) ? data.topic : "Overall visit",
    };
  }
  if (data?.kind === "retention" && menu.includes(data.service))
    return { kind: "retention", service: data.service };
  return null;
}
