import { privateDetails } from "./zayaPrivacy.js";
import { interpret } from "./serviceGuide.js";
import { cuts } from "./hair.js";
import { presets } from "./presets.js";
import { sitesOrigin, railwayOrigin } from "./host.js";

// Scheduling details, contact information and service buttons stay local.
export function canAskForAdvice(question) {
  return (
    !privateDetails(question) &&
    !/\b(?:price|prices|cost|costs|hours|open|close|closing|directions|location|address|phone|payment|deposit|booking|reservation|available|availability|book|cancel|reschedule|appointment|confirm|tomorrow|today|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b|how much|\d\s*(?:am|pm)\b/i.test(
      question,
    )
  );
}

export async function askForAdvice(question, state, signal, page, language) {
  const endpoint =
    globalThis.location?.origin === sitesOrigin
      ? railwayOrigin + "/api/concierge"
      : "/api/concierge";
  const response = await fetch(endpoint, {
    method: "POST",
    credentials: "omit",
    referrerPolicy: "no-referrer",
    headers: { "Content-Type": "application/json" },
    signal,
    body: JSON.stringify({
      question,
      page,
      language,
      selection: {
        service: state.service,
        cut: cuts[state.cut],
        color: state.color,
        nails: presets[state.look]?.name,
        pedicure: state.service === "Pedicures" ? state.notes : undefined,
      },
    }),
  });
  if (!response.ok) throw new Error("Style tips unavailable");
  const tip = await response.json();
  // Build booking links, dates, and technician eligibility from the local menu.
  // The model can suggest a starting point, never a URL, time or staff member.
  const step = interpret(question, state, tip);
  return { ...step, advice: tip.advice };
}
