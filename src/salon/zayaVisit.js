import { artistsFor, durationFor, groupFor, prettyTime } from "./schedule.js";
import { parentFor, treatmentFor, treatmentLink } from "./treatments.js";
import { cuts, initial, shades, describe } from "./hair.js";
import { presets } from "./presets.js";
import { bookingDraft } from "./zaya.js";

// A curated reference can be booked without overwriting a visitor's canvas.
// Only a matching studio selection can supply a live render.
export function visitLook(state, studio) {
  const { service, look, cut, color } = state;
  const group = groupFor(service)?.id;
  const active = studio?.selection;
  if (
    group === "nails" &&
    service === "Custom Nail Art" &&
    Object.hasOwn(presets, look)
  ) {
    const preset = presets[look];
    return {
      title: preset.name,
      kind: "nails",
      preset: look,
      tone: studio?.tone || "Caramel",
      summary: [preset.name, preset.length, preset.shape, preset.finish].join(
        " · ",
      ),
      matches: active?.look === look,
    };
  }
  if (group === "hair" && (cuts[cut] || Object.hasOwn(shades, color))) {
    const style = { ...initial, ...studio?.style };
    if (cuts[cut]) style.cut = cut;
    if (Object.hasOwn(shades, color)) style.color = shades[color];
    const title = [cuts[cut], color].filter(Boolean).join(" · ");
    return {
      kind: "hair",
      title,
      style,
      summary: describe(style),
      matches:
        !!active &&
        (!cuts[cut] || active.cut === cut) &&
        (!color || active.color === color),
    };
  }
  if (
    state.canvas &&
    active &&
    service === active.service &&
    parentFor(service) !== "Pedicures"
  )
    return {
      kind: group,
      title: "My current look",
      summary: studio.summary,
      matches: true,
    };
  return null;
}

export function visitHandoff(state, slot, studio, followUp) {
  const draft = bookingDraft(state, slot);
  const look = visitLook(state, studio);
  if (look && !look.matches) draft.inspiration = look;
  if (
    followUp &&
    !pairingFor(state)?.switchTo &&
    pairingFor(state)?.service === followUp
  )
    draft.followUp = followUp;
  return { draft, useStudio: !!look?.matches };
}

export function selectedSlot(raw, slots = []) {
  const q = raw
    .toLowerCase()
    .trim()
    .replace(/[.!?]+$/, "")
    .replace(/\s+/g, " ");
  const numbered = q.match(
    /^(?:option|slot|number|opcion|horario|numero) #?(\d{1,2})$/,
  );
  if (numbered) return slots[Number(numbered[1]) - 1];
  if (/^(the )?last( one| slot)?$/.test(q)) return slots.at(-1);
  const ordinal = q.match(
    /^(?:(?:i.ll take|book|choose|pick|the|option|slot|la|el|a|le) )*(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|primera|segunda|tercera|primeira|terceira|premiere|deuxieme|troisieme)(?: one| slot| please| works)?$/,
  );
  if (ordinal) {
    return slots[
      [
        ["first", "1", "primera", "primeira", "premiere"],
        ["second", "2", "segunda", "deuxieme"],
        ["third", "3", "tercera", "terceira", "troisieme"],
        ["fourth"],
        ["fifth"],
        ["sixth"],
        ["seventh"],
        ["eighth"],
        ["ninth"],
        ["tenth"],
      ].findIndex((a) => a.includes(ordinal[1]))
    ];
  }
  const text = q
    .replace(
      /^(?:(?:book|i.ll take|let.s do|i want|at|the|a las|a|as|reservar|agendar|reserver|appointment) )+/,
      "",
    )
    .replace(/(?: works for me| please| works| is good| por favor)$/, "")
    .replace(/[.\s]/g, "");
  const matches = slots.filter((s) => {
    const clock = prettyTime(s.time).toLowerCase().replace(" ", "");
    return [
      s.time,
      clock,
      clock.replace(":00", ""),
      clock.slice(0, -2),
      clock.slice(0, -2).replace(":00", ""),
    ].includes(text);
  });
  return matches.length === 1 ? matches[0] : undefined;
}

// The first two options replace a service. Pairings always require a second
// appointment. No service or permission is added to the original request.
const offers = {
  Manicures: {
    service: "Custom Nail Art",
    switchTo: "Pink French",
    pitch:
      "A fine pink French tip gives a little detail up close and still looks clean as it grows out.",
  },
  Blowouts: {
    service: "Cuts & Styling",
    switchTo: "Cuts & Styling",
    pitch:
      "If your ends need a refresh, a trim can help your style hold its shape between visits.",
  },
  "Custom Nail Art": {
    service: "Pedicures",
    pitch:
      "I’d pair your set with a sheer pedicure so the nail art gets the spotlight.",
  },
  "Acrylic & Gel Extensions": {
    service: "Pedicures",
    pitch: "A matching pedicure ties the look together for sandal season.",
  },
  Pedicures: {
    service: "Manicures",
    pitch:
      "Love that polish? A matching manicure brings the color to your hands, too.",
  },
  "Lash Extensions & Fills": {
    service: "Brow Shaping",
    pitch: "A softly shaped brow frames a fresh lash set without extra makeup.",
  },
  "Cuts & Styling": {
    service: "Color & Highlights",
    pitch:
      "Face-framing highlights can make the movement in your cut stand out.",
  },
};
export function pairingFor(state) {
  const offer = offers[state.service];
  if (!offer || !groupFor(offer.service)) return null;
  const duration = durationFor(offer.service);
  return {
    ...offer,
    duration,
    extra: offer.switchTo ? duration - durationFor(state.service) : 0,
  };
}
export function declinesExtras(q) {
  return /\b(no(?: thanks| thank you| upgrades?| extras?| add[- ]?ons?)?|skip|pass|decline|just|only|basic|budget|cheap|affordable|in a rush|in a hurry|little time|under \d+|keep (?:it|my)|no gracias|solo|sin extras|nao|so quero|apenas|non|seulement|pas besoin|sans extra)\b|\$\s*\d+/i.test(
    q.normalize("NFD").replace(/[\u0300-\u036f]/g, ""),
  );
}
export function nextVisitHref(service, artist) {
  const group = groupFor(service);
  if (!group) return "";
  const item = group.items.findIndex((s) => s.name === service);
  const person = artistsFor(service).find((p) => p.name === artist);
  const treatment = treatmentFor(service);
  if (treatment)
    return treatment.call ? "" : treatmentLink(treatment, person?.id);
  return (
    "/book/?service=" +
    group.id +
    "&item=" +
    item +
    (person?.id ? "&artist=" + person.id : "")
  );
}

// Decorative reactions stay out of the spoken response and booking details.
export function zayaMood(turn) {
  if (turn.fallback || turn.lookup || turn.conflict || turn.calendar) return "";
  if (turn.kind === "welcome" || turn.kind === "thanks") return "💕";
  if (turn.kind === "hi") return "💖";
  if (turn.kind === "looks" || turn.kind === "current") return "✨";
  if (turn.advice) {
    if (turn.state?.look === "blush") return "🎀";
    if (groupFor(turn.state?.service)?.id === "nails") return "💅";
    return "✨";
  }
  return "";
}
