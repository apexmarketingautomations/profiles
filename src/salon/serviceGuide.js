import { team, services, contact } from "./data.js";
import { artistsFor, daysFor, durationFor, groupFor } from "./schedule.js";
import { cuts, shades } from "./hair.js";
import { presets } from "./presets.js";
const patterns = [
  /manicure|\bmani\b/,
  /pedicure|\bpedi\b|toenail/,
  /acrylic|gel extension/,
  /nail art|design.*nail|custom nail|french tip|chrome|glitter/,
  /repair|^(?!.*lash).*\bfills?\b/,
  /highlight|balayage|ombr[eé]|hair colou?r|dye/,
  /gr[ea]y coverage/,
  /haircut|hair cut|styling|trim/,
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
export function interpret(raw, previous = {}, tip = {}) {
  const q = raw.toLowerCase().trim();
  const named = team.find((p) => new RegExp("\\b" + p.id + "\\b").test(q));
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
    tip.color || Object.keys(shades).find((c) => q.includes(c.toLowerCase()));
  const exact = catalog.find((s) => q.includes(s.name.toLowerCase()));
  const categoryOnly = services.find((g) => q === g.name.toLowerCase());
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
  let service = pedi
    ? "Pedicures"
    : hit?.name ||
      (preset
        ? "Custom Nail Art"
        : cut >= 0
          ? "Cuts & Styling"
          : color
            ? "Color & Highlights"
            : "");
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
  const requested =
    named ||
    (!/first available/.test(q) && previous.artist
      ? team.find((p) => p.name === previous.artist)
      : null);
  if (!group && requested)
    group = services.find((g) => requested.services.includes(g.id));
  const eligible = requested && group && requested.services.includes(group.id);
  const conflict = requested && group && !eligible;
  const artist = eligible ? requested.name : "";
  const day = daysFor().find(
    (d) =>
      q.includes(d.id) ||
      new RegExp(
        "\\b" + d.weekday.toLowerCase() + "(day|sday|nesday|rsday|urday)?\\b",
      ).test(q),
  );
  const time = q.match(/\b(1[0-2]|[1-9])(?::([0-5]\d))?\s*(am|pm)\b/);
  const chosenTime = time
    ? String((Number(time[1]) % 12) + (time[3] === "pm" ? 12 : 0)).padStart(
        2,
        "0",
      ) +
      ":" +
      (time[2] || "00")
    : "";
  const date = day?.id || previous.date || "";
  const notes = service === "Pedicures" ? pedi || previous.notes || "" : "";
  const look =
    group?.id === "nails" && service !== "Pedicures"
      ? preset || previous.look || ""
      : "";
  const state = {
    service,
    artist,
    date,
    look,
    notes,
    time: chosenTime || previous.time || "",
    cut: cut >= 0 ? cut : previous.cut,
    color: color || previous.color,
  };
  if (/\bhours|open|closing/.test(q) && !hit)
    return {
      text:
        contact.hours
          .map((d) => d.day.slice(0, 3) + " " + d.label)
          .join(" · ") + " (Fort Myers time)",
      state: previous,
    };
  if (/phone|address|location|directions/.test(q))
    return { text: contact.address + " · " + contact.phone, state: previous };
  if (/price|cost|how much/.test(q))
    return {
      text:
        "For current prices call " +
        contact.phone +
        " or ask your artist when requesting a visit.",
      state,
    };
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
      text: "I can help you pick a service, design a look or request a visit. What would you like to explore?",
      state: {},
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
        cut: state.cut ?? 10,
        color: state.color || "",
        service: service || "Cuts & Styling",
      })
    : group.id === "nails" && service !== "Pedicures"
      ? "/nail-designer?" +
        new URLSearchParams({
          ...timing,
          ...(look ? { look } : {}),
          artist: eligible ? requested.id : "",
          service: "nails",
          item: String(options.indexOf(service)),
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
      state,
      design,
    };
  const suggestions =
    service === "Pedicures"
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
      ? "Open the nail designer to customize " + presets[look].name + ". "
      : hair
        ? "Try a cut or shade in the hair studio before you book. "
        : "";
  const ask = hair
    ? "Our hair team shares a calendar."
    : artist
      ? "Your artist is " + artist + "."
      : "Pick an artist or choose first available.";
  return {
    text:
      warn +
      service +
      " · " +
      durationFor(service) +
      " min estimated. " +
      prompt +
      ask +
      (state.time ? " Check the calendar for that time." : ""),
    options: hair
      ? []
      : [...artistsFor(service).map((p) => p.name), "First available"],
    suggestions,
    state,
    design,
    book: true,
  };
}
