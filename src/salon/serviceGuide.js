import { team, services, contact, owner } from "./data.js";
import { matchTreatment, parentFor, treatmentFor } from "./treatments.js";
import { whenRequested } from "./zayaSchedule.js";
import { artistsFor, durationFor, groupFor } from "./schedule.js";
import { cuts, shades } from "./hair.js";
import { presets } from "./presets.js";
const patterns = [
  /manicure|\bmanis?\b|gel polish/,
  /pedicure|\bpedis?\b|toe(?:s|nail)/,
  /acrylic|gel extension|gel[ -]x/,
  /nail art|design.*nail|custom nail|french tip|chrome|glitter|nail design/,
  /repair|^(?!.*lash).*\bfills?\b/,
  /highlight|balayage|hair colou?r|colou?r my hair|dye/,
  /gr[ea]y coverage/,
  /haircut|hair cut|styling|trim|\bbob\b|\bbangs\b|\bpixie\b/,
  /blowout|blow dry/,
  /facial(?! wax)/,
  /dermaplan/,
  /body treatment/,
  /lash/,
  /brow/,
  /facial wax|lip wax/,
  /body wax|leg wax/,
];
const catalog = services.flatMap((g) => g.items);
export const namedArtist = (q) =>
  /\brandi(?:[ \u2010-\u2015-]?jo)?\b|\bowner\b|\bwho owns\b/i.test(q)
    ? owner
    : team.find((p) => new RegExp("\\b" + p.id + "\\b", "i").test(q));
export function interpret(raw, previous = {}, tip = {}) {
  const q = raw.toLowerCase().trim();
  const named = namedArtist(q);
  const preferNails = /nail|mani|pedi|toe/.test(q);
  const cut = tip.cut
    ? cuts.indexOf(tip.cut)
    : cuts.findIndex((c) =>
        new RegExp("\\b" + c.toLowerCase() + "s?\\b").test(q),
      );
  const preset =
    Object.keys(presets).find((k) => presets[k].name === tip.nails) ||
    Object.keys(presets).find((k) =>
      q.includes(presets[k].name.toLowerCase()),
    ) ||
    (/chrome/.test(q) ? "wine" : /french tip/.test(q) ? "blush" : "");
  const pedi =
    tip.pedicure ||
    ["Classic French", "Glossy red", "Sheer pink", "Bare buff"].find((n) =>
      q.includes(n.toLowerCase()),
    );
  const color =
    tip.color ||
    (!preferNails &&
      Object.keys(shades).find((c) => q.includes(c.toLowerCase()))) ||
    "";

  const treatment = matchTreatment(q);
  if (treatment?.call)
    return {
      state: previous,
      text:
        treatment.name + " · Please call the salon at " + contact.phone + ".",
      links: [["Call the salon", contact.tel]],
    };
  const exact = catalog.find((s) => q.includes(s.name.toLowerCase()));
  const categoryOnly = services.find(
    (g) => q === g.name.toLowerCase() || q === g.shortName.toLowerCase(),
  );
  const hit =
    catalog.find((s) => s.name === tip.service) ||
    (categoryOnly
      ? null
      : exact || catalog.find((s, i) => patterns[i].test(q)));
  const category =
    categoryOnly ||
    services.find((g) =>
      q.includes(g.id === "lashes" ? "lash" : g.id.replace(/s$/, "")),
    ) ||
    (/wax/.test(q) ? services[3] : null);
  let service = treatment
    ? treatment.name
    : pedi
      ? "Pedicures"
      : preset
        ? "Custom Nail Art"
        : hit?.name ||
          (cut >= 0 ? "Cuts & Styling" : color ? "Color & Highlights" : "");
  let group = groupFor(service) || category;
  if (!group && previous.service) {
    service = previous.service;
    group = groupFor(service);
  }
  if (
    !service &&
    previous.service &&
    groupFor(previous.service) === group &&
    !categoryOnly
  )
    service = previous.service;
  if (!service && group?.id === "hair" && /colou?r|ombre|ombré/.test(q))
    service = "Color & Highlights";
  const requested =
    named ||
    (!/first available|anyone|any artist|whoever/.test(q) && previous.artist
      ? team.find((p) => p.name === previous.artist)
      : null);
  if (!group && requested)
    group =
      services.find(
        (g) => g.id === previous.category && requested.services.includes(g.id),
      ) ||
      (!requested.requestOnly &&
        services.find((g) => requested.services.includes(g.id)));
  const eligible = requested && group && requested.services.includes(group.id);
  const conflict = named && group && !eligible;
  const artist =
    eligible || (!group && requested?.requestOnly) ? requested.name : "";
  const { date, time, constraint, anchor } = whenRequested(q, previous);
  const parent = parentFor(service);
  const selected = treatmentFor(service);
  const notes = parent === "Pedicures" ? pedi || previous.notes || "" : "";
  const look =
    service === "Custom Nail Art"
      ? preset || (previous.service === service && previous.look) || ""
      : "";
  const state = {
    service,
    artist,
    date,
    look,
    notes,
    time,
    ...(previous.canvas &&
    service === previous.service &&
    !preset &&
    cut < 0 &&
    !color
      ? { canvas: true }
      : {}),
    constraint,
    anchor,
    cut: group?.id === "hair" ? (cut >= 0 ? cut : previous.cut) : undefined,
    color: group?.id === "hair" ? color || previous.color : undefined,
  };
  if (/\b(hours|open|closing)\b/.test(q) && !hit && !previous.service)
    return {
      text:
        contact.hours
          .map((d) => d.day.slice(0, 3) + " " + d.label)
          .join(" · ") + " (Fort Myers time)",
      state: previous,
    };
  if (/phone|address|location|directions/.test(q))
    return { text: contact.address + " · " + contact.phone, state: previous };
  if (/real booking|official|live booking/.test(q))
    return {
      text: "Request your visit here. Choose a service and preferred artist, then save your private link to check for confirmation.",
      state: previous,
    };
  const warn = conflict
    ? requested.name + " isn’t listed for this service. "
    : "";
  if (!group)
    return {
      text: "Let’s narrow it down. Are we thinking nails, hair, skin or lashes?",
      state,
    };
  const options = group.items.map((i) => i.name);
  const hair = group.id === "hair";
  const timing = {
    ...(date ? { date } : {}),
    ...(state.time ? { time: state.time } : {}),
  };
  const design = hair
    ? "/hair-designer?" +
      new URLSearchParams({
        ...timing,
        ...(eligible ? { artist: requested.id } : {}),
        cut: state.cut ?? 10,
        color: state.color || "",
        service: service || "Cuts & Styling",
      })
    : group.id === "nails" && parent !== "Pedicures"
      ? "/nail-designer?" +
        new URLSearchParams({
          ...timing,
          ...(look ? { look } : {}),
          artist: eligible ? requested.id : "",
          service: "nails",
          ...(selected
            ? { option: selected.id }
            : { item: String(options.indexOf(service)) }),
        })
      : "";
  if (!service)
    return {
      text:
        warn +
        "Which " +
        group.shortName.toLowerCase() +
        " service would you like?" +
        (artist ? " I’ll keep " + artist + " selected." : ""),
      options,
      state: { ...state, category: group.id },
      design,
    };
  const suggestions =
    parent === "Pedicures"
      ? ["Classic French", "Glossy red", "Sheer pink", "Bare buff"]
      : service === "Custom Nail Art"
        ? Object.values(presets).map((p) => p.name)
        : hair && service === "Cuts & Styling"
          ? ["Pixie cut", "French bob", "Layered curls", "Beach waves"]
          : service === "Color & Highlights"
            ? ["Copper", "Honey blonde", "Rose gold"]
            : [];
  const prompt = notes
    ? "Finish preference · " + notes + ". "
    : look
      ? presets[look].name + " is ready to try. "
      : hair
        ? "Try a cut or shade in the hair studio before you book. "
        : "";
  const ask =
    artist && requested.requestOnly
      ? "I’ll keep Randi-Jo as your pick. The salon will confirm your time with her."
      : hair
        ? "You can request Randi-Jo or choose the first available hair stylist."
        : artist
          ? "I’ll keep " + artist + " as your pick."
          : "Choose an artist or let me find the first opening.";
  return {
    text:
      warn +
      service +
      " · " +
      durationFor(service) +
      " min estimated. " +
      prompt +
      ask,
    conflict: !!conflict,
    options: [
      ...artistsFor(service)
        .filter((p) => p.id)
        .map((p) => p.name),
      "First available",
    ],
    suggestions,
    state,
    design,
    book: true,
  };
}
