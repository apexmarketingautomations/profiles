import { appointment } from "./appointments.js";
import { matchTreatment, treatmentFor, treatments } from "./treatments.js";
import { hoursQuestion, hoursText } from "./zayaHours.js";
import { privateDetails } from "./zayaPrivacy.js";
// The live menu, profiles and calendar are the authority for salon facts.
// Only optional styling advice is delegated to the language model.
import {
  contact,
  profiles,
  services,
  shop,
  owner,
  ownerBooking,
  profileBooking,
  ownerNotice,
} from "./data.js";
import { groupFor, artistsFor, durationFor } from "./schedule.js";
import { presets } from "./presets.js";
import { shapes, lengths } from "../manicure.js";
import { cuts, shades, methods } from "./hair.js";
import { askForAdvice, canAskForAdvice } from "./askProfiles.js";
import { interpret, namedArtist } from "./serviceGuide.js";
import { findOpenings, whenRequested, wantsCalendar } from "./zayaSchedule.js";

const menu = services.flatMap((g) => g.items);
const categories = services.map((g) => g.name);
const call = ["Call the salon", contact.tel],
  visit = ["My appointment", "/requests/"];
const directions = ["Get directions", contact.directions],
  teamLink = ["Meet the team", "/team/"];
const policy = ["Privacy policy", "/privacy/"],
  terms = ["SMS terms", "/sms-terms/"];
const studios = [
  ["Nail designer", "/nail-designer/"],
  ["Hair studio", "/hair-designer/"],
];
const menuLink = ["Full service menu", "/services/"];
const starts = [
  "Help me pick a look",
  "Find an opening",
  "Match me with an artist",
  "Hours & directions",
];
const looks = [
  "Soft bridal nails",
  "Bold going-out nails",
  "Low-maintenance hair",
  "Copper French bob",
  "A polished pedicure",
];
const nailHelp =
  "Choose a shape and length, then a finish. Tap a nail to edit just that finger. Use Looks for recent sets and the heart to save a favorite on this device.";
const hairHelp =
  "Pick one of three models and a cut. Color lets you mix a shade and choose a technique. Adjust volume, wave or gloss in Finish. Save a look to compare it with your next idea.";
const nameLink = (p) => ["Meet " + p.name, "/team/" + p.id + "/"];
const prices =
  /\b(price[sd]?|pricing|costs?|rates?|charges?|how much|budget|expensive)\b/i;
const profileOf = (path) => profiles.find((p) => path === "/team/" + p.id);
const modelName = "Zaya";
const ownerLink = ["Request Randi-Jo", ownerBooking];

export function greeting(path, studio) {
  const person = profileOf(path),
    group = services.find((g) => g.path === path);
  const intro = "Hey, I’m " + modelName + "! ";
  if (person?.requestOnly)
    return {
      kind: "owner",
      text:
        intro +
        "Randi-Jo owns the salon and offers every service on our menu. " +
        ownerNotice,
      state: { artist: person.name },
      links: [ownerLink, call],
      options: categories,
    };
  if (person)
    return {
      text: intro + person.bio + " Want to see what you can book?",
      state: { artist: person.services.length ? person.name : "" },
      options: person.services.length
        ? person.services.map((k) => services.find((g) => g.id === k).name)
        : ["Meet the team", "Find an opening"],
    };
  if (group)
    return {
      text: intro + group.description + " What caught your eye?",
      state: { category: group.id },
      options: group.items.map((s) => s.name),
    };
  if (path === "/nail-designer")
    return {
      text:
        intro +
        (studio?.summary
          ? "You’ve got " + studio.summary + " on the canvas. "
          : "") +
        "Want my take on your set or a fresh idea?",
      options: [
        "What do you think?",
        "Soft bridal nails",
        "Cherry chrome",
        "Find a nail artist",
        "Help me pick a look",
      ],
      state: {
        ...studio?.selection,
        canvas: true,
        service: studio?.selection?.service || "Custom Nail Art",
      },
    };
  if (path === "/hair-designer")
    return {
      text:
        intro +
        (studio?.summary ? "You’re trying " + studio.summary + ". " : "") +
        "Want to play with a new shade or talk upkeep?",
      options: [
        "What do you think?",
        "Low-maintenance hair",
        "Copper French bob",
        "How do I compare looks?",
        "Help me pick a look",
      ],
      state: {
        ...studio?.selection,
        canvas: true,
        service: studio?.selection?.service || "Cuts & Styling",
      },
    };
  if (path === "/requests")
    return {
      text:
        intro +
        "Need a hand with a visit? Keep your private appointment link out of chat.",
      options: ["Check my appointment", "Reschedule", "Cancel my visit"],
      state: {},
    };
  if (path === "/book")
    return {
      text:
        intro +
        "Tell me the service, who you’d love to see and when you’re free. I’ll check the calendar for you.",
      options: categories,
      state: {},
    };
  return {
    text:
      intro +
      "Think of me as your beauty bestie at Profiles Downtown. Tell me the occasion, your vibe or a time that works. I’ll take it from there.",
    options: starts,
    state: {},
  };
}

function facts(q, previous, path, studio, now) {
  const answer = (kind, text, links = [], options = []) => ({
    kind,
    text,
    state: previous,
    links,
    options,
  });
  const p = namedArtist(q);
  if (privateDetails(q.replace(/\b\d{4}-\d\d-\d\d\b/g, "")))
    return answer(
      "private",
      "Let’s keep your details private. Use the secure request form for contact info or open your saved visit link on your device.",
      [["Request a visit", "/book/"], visit],
    );
  if (
    /\b(who are you|what.s your name|your name|are you (real|human|a (bot|person))|what can you do|what are you|who is zaya)\b/.test(
      q,
    )
  )
    return answer(
      "identity",
      "I’m Zaya, the salon’s AI beauty concierge. I’ll give you an honest second opinion, pair you with an artist and check openings. You review the request and the salon confirms it.",
      [],
      starts,
    );
  if (
    /^(hey|hi|hello|english|speak english|in english|hiya|hey girl|hi girl|hey babe|hey zaya|zaya|hii+|good (morning|afternoon|evening))[.!? ]*$/.test(
      q,
    )
  )
    return answer(
      "hi",
      "Hey, love! Are we planning a little refresh or going all out?",
      [],
      starts,
    );
  if (
    /^(thanks|thank you|ty|perfect|love it|love that|you.re the best)[!. ]*$/.test(
      q,
    )
  )
    return answer(
      "thanks",
      "Anytime, love. Want me to check the calendar while you’re here?",
      [],
      ["Find an opening", "Help me pick a look"],
    );
  if (
    /\b(allerg\w*|infect\w*|bleeding|pregnan\w*|rash|fung\w*|irritation|medical|diagnos\w*)\b/.test(
      q,
    )
  )
    return answer(
      "health",
      "I’d rather you feel safe. Check with a qualified healthcare professional about that before booking. The salon can walk you through the products it uses.",
      [call],
    );
  if (
    /\b(reschedul\w*|move my (visit|appointment|booking)|change my (time|booking|appointment|visit))\b/.test(
      q,
    )
  )
    return answer(
      "move",
      "Call the salon to move an existing visit. Keep your current time until the team confirms a new one.",
      [call, visit],
    );
  if (
    /\b(cancel\w*|my (visit|request|booking|appointment)|check (my )?status|private link|am i booked|did (it|that) go through|confirmed|lost.*link)\b/.test(
      q,
    )
  )
    return answer(
      "visit",
      "Open My appointment on this device or use the private link you saved. Pending means the salon still needs to confirm. To cancel a future visit, select Cancel visit and confirm there. Lost your link? Call " +
        contact.phone +
        ".",
      [visit, call],
    );
  if (
    /\b(texts?|texting|sms|opt out|unsubscribe|stop|unstop|notifications?|reminders?)\b/.test(
      q,
    ) &&
    !/nail lettering/.test(q)
  )
    return answer(
      "sms",
      "Text choices appear at booking when enabled. Updates, one review invite and offers each have their own checkbox. Reply STOP to opt out or HELP for support. Stopping texts keeps your visit in place.",
      [terms, ["Text options", "/text-options/"]],
    );
  if (/privacy|personal data|delete my|my data/.test(q))
    return answer(
      "privacy",
      "Leave contact and payment details out of chat. With AI tips on, style questions and selected look details go to OpenAI. Switch them off to use the salon guide. Call for help with your records.",
      [policy, call],
    );
  if (/\b(reviews?|feedback|complain\w*|google rating)\b/.test(q))
    return answer(
      "feedback",
      "I’d love to know how your visit went. You can leave an honest Google review or tell the salon privately. Both choices are open to everyone.",
      [["Share feedback", "/feedback/"]],
    );
  const specific = matchTreatment(q);
  if (specific?.call) {
    return {
      ...answer(
        "phoneTreatment",
        specific.name + " · Please call the salon to confirm the details.",
        [call, ["Prices", "/prices/#" + specific.id]],
      ),
      phoneItem: specific.name,
    };
  }
  const ownerQuestion =
    p === owner ||
    (!p && previous.artist === owner.name && /\b(she|her)\b/.test(q));
  if (
    ownerQuestion &&
    !wantsCalendar(q) &&
    !prices.test(q) &&
    /\b(what (?:services|does|can)|special\w*|does .* (?:do|offer|perform|cut|color|take)|can .* (?:do|cut|color|style|wax)|hace|faz|fait|ofrece|oferece|propose)\b/.test(
      q,
    )
  ) {
    const choice = interpret(q);
    const group =
      groupFor(choice.state.service) ||
      services.find((g) => g.id === choice.state.category);
    return {
      ...answer(
        "owner",
        owner.bio + " " + ownerNotice,
        [nameLink(owner), ownerLink],
        group ? group.items.map((i) => i.name) : categories,
      ),
      state: { ...previous, artist: owner.name },
    };
  }
  if (
    /\b(qr|coupons?|promo\w*|discounts?|gift cards?|deals?|offers?|rewards?|memberships?)\b/.test(
      q,
    )
  )
    return answer(
      "discount",
      "If the salon issued you a one-time discount, show the QR code at checkout. The team checks the service and expiration before redeeming it. Call to check current offers or gift cards.",
      [call],
    );
  if (
    /\b(deposit|prepay|payment|pay online|credit card|refund|fees?|tip policy|tipping)\b/.test(
      q,
    )
  )
    return answer(
      "payment",
      "Requesting a visit here doesn’t take a payment. The salon confirms your final price. Call the team for payment, deposit or refund policies.",
      [call],
    );
  if (
    /\b(shop|products?|grit and glossy|retail)\b/.test(q) &&
    !/hair products?|what product/.test(q)
  )
    return answer(
      "shop",
      shop.name + " is our beauty shop. " + shop.description,
      [["Explore the shop", "/shop/"], directions],
    );
  if (
    /\b(park(ing)?|walk[ -]?ins?|wheelchair|accessible|pet policy|kids policy|policy on)\b/.test(
      q,
    )
  )
    return answer(
      "unknown",
      "I don’t have a verified answer for that one. Call " +
        contact.phone +
        " before you head over so there are no surprises.",
      [call, directions],
    );
  const hours = hoursQuestion(q, previous, now);
  if (
    ownerQuestion &&
    (hours || /\b(work(?:s|ing)?|shift[s]?|what days|schedule)\b/.test(q)) &&
    !/\b(book|request|reserve|appointment|schedule (?:a|my|me))\b/.test(q)
  )
    return {
      ...answer(
        "ownerHours",
        "Randi-Jo’s personal hours aren’t published. Choose a service and a preferred time, and the salon will confirm it with her.",
        [ownerLink, call],
        categories,
      ),
      state: { ...previous, artist: owner.name },
    };
  if (hours)
    return {
      ...answer(
        "hours",
        hoursText(hours),
        [directions, call],
        hours.days.length
          ? ["Weekly hours", "Find an opening"]
          : ["Find an opening"],
      ),
      state: { ...previous, hoursFocus: hours.focus },
      hours,
    };
  if (
    /\b(where (are you|is profiles|is the salon)|address|located|location|directions?|phone|call|contact|number|talk to (a )?(human|person)|map)\b/.test(
      q,
    )
  )
    return answer(
      "address",
      "You’ll find us at " +
        contact.address +
        ". Reach the team at " +
        contact.phone +
        ".",
      [directions, call],
    );
  if (/facebook|social media|instagram/.test(q))
    return answer(
      "social",
      "Find us on Instagram and Facebook, or browse the salon gallery.",
      [
        ["Instagram", contact.instagram],
        ["Facebook", contact.facebook],
        ["Gallery", "/gallery/"],
      ],
    );
  if (
    !q.includes("circadia signature facials") &&
    /\b(?:circadia|c2o2|luxe lift|swich|radiance c|dream facial|calming facial|which facials|what facials)\b/.test(
      q,
    ) &&
    !wantsCalendar(q) &&
    !prices.test(q) &&
    !p
  ) {
    return answer(
      "facials",
      "The salon’s Circadia guide shows C2O2, Calming, Luxe Lift, Dream, Radiance C and SWiCH. Ask Sarah or Randi-Jo which treatments are available.",
      [
        ["Skin services", "/services/skin/"],
        ["Meet Sarah", "/team/sarah/"],
        nameLink(owner),
      ],
      ["Circadia Signature Facials"],
    );
  }
  if (/about (profiles|the salon)|salon story|history of profiles/.test(q))
    return answer("story", owner.story, [
      ["Our story", "/about/"],
      nameLink(owner),
    ]);
  if (
    p &&
    /who owns|who is|who.s|about|tell me|special\w*|experience|how long has|bio|profile|what does|what can .* do/.test(
      q,
    ) &&
    !wantsCalendar(q) &&
    !prices.test(q)
  )
    return {
      ...answer(
        "profile",
        p.name +
          " · " +
          p.role +
          (p.experience ? " · " + p.experience : "") +
          "\n" +
          p.bio,
        p.requestOnly ? [nameLink(p), ownerLink, call] : [nameLink(p)],
        p === owner
          ? categories
          : p.services.flatMap((id) =>
              services.find((g) => g.id === id).items.map((i) => i.name),
            ),
      ),
      state: p === owner ? previous : { artist: p.name },
    };
  if (
    /\b(match me with an artist|meet the team|who works|staff|team members|all artists|who.s on the team)\b/.test(
      q,
    )
  )
    return answer(
      "team",
      "Tell me what you want done and I’ll match you by specialty. You can also ask about any artist by name.",
      [teamLink, nameLink(owner), ownerLink],
      categories,
    );
  if (
    /\b(gallery|inspo|inspiration photos?|portfolio|pictures|examples)\b/.test(
      q,
    )
  )
    return answer(
      "gallery",
      "Start in the gallery. Choose a design you like and use it as a reference in the nail designer.",
      [["Browse the gallery", "/gallery/"], studios[0]],
    );
  if (
    /\b(hairstyles|hair styles|haircuts|cuts(?! & styling)|hairstyle options|what styles)\b/.test(
      q,
    ) &&
    !wantsCalendar(q)
  )
    return answer(
      "cuts",
      "Here are the cuts in the hair studio. Pick one and I’ll set up a preview.",
      [studios[1]],
      cuts,
    );
  if (
    /\b(hair colou?rs|hair shades|colou?r options|what (shades|colou?rs))\b/.test(
      q,
    ) &&
    !/nail|mani|pedi/.test(q) &&
    !wantsCalendar(q)
  )
    return answer(
      "shades",
      "Pick a starting shade. In Color you can mix your own and try " +
        methods.join(", ") +
        ".",
      [studios[1]],
      Object.keys(shades),
    );
  if (/\b(nail shapes|shapes|nail lengths|nail finishes)\b/.test(q))
    return answer(
      "shapes",
      "Try " +
        shapes.map((x) => x.name).join(", ") +
        " in the nail designer. Length runs from " +
        lengths[0].name +
        " to " +
        lengths.at(-1).name +
        ". Tap one nail to make it your accent.",
      [studios[0]],
      ["Pink French", "Cherry chrome"],
    );
  if (
    /\b(compare|download|save|favorite|share|upload|selfie|try on|designer|design my|studio|preview|how (do|can) i (edit|change|mix|add|use))\b/.test(
      q,
    ) &&
    !/book|appointment/.test(q)
  ) {
    const hair =
      /hair|cut|curl|model|selfie/.test(q) ||
      (!/nail|mani|finger/.test(q) && path === "/hair-designer");
    if (/pedicure|toe/.test(q))
      return answer(
        "toes",
        "The nail preview is for hands. I can put your pedicure finish in the artist notes.",
        [],
        ["Pedicures"],
      );
    if (/selfie|upload/.test(q))
      return answer(
        "selfie",
        "Hair try-on uses three studio models. For a personal reference, bring your photo to the appointment.",
        [studios[1]],
      );
    if (hair)
      return answer(
        "hairGuide",
        hairHelp + " Download a style card or attach the preview to a request.",
        [studios[1]],
        ["Low-maintenance hair", "Copper French bob"],
      );
    if (/nail|finger|mani/.test(q) || path === "/nail-designer")
      return answer(
        "nailGuide",
        nailHelp + " Open Book this design to download or share your card.",
        [studios[0]],
        ["Pink French", "Cherry chrome"],
      );
    return answer(
      "guide",
      "We can try a manicure or a hairstyle. Both studios let you save a favorite and attach your look when requesting a visit.",
      studios,
    );
  }
  if (
    /^(?:(?:can|would|could) (?:you|u) |please )?(help me (?:pick|choose)(?: a| my)?(?: nail| hair)?(?: design| look| style| hairstyle)?|pick (?:a |my )?(?:look|design)(?: for me)?|suggest a (?:look|design)|help me decide|make me over|surprise me|i don.t know|i.m not sure|help)[!?. ]*$/.test(
      q,
    )
  )
    return answer(
      "looks",
      "Let’s start with the feeling. A soft glow, a little drama, or something that looks great with almost no upkeep?",
      [],
      /hair/.test(q)
        ? [
            "Low-maintenance hair",
            "Copper French bob",
            "Beach waves",
            "Layered curls",
          ]
        : /nail/.test(q)
          ? [
              "Soft bridal nails",
              "Bold going-out nails",
              "Cherry blossom",
              "Fuchsia wave",
            ]
          : looks,
    );
  if (
    /\b(services|service menu|what do you offer)\b/.test(q) &&
    !wantsCalendar(q) &&
    !prices.test(q) &&
    !p &&
    !/hair|nails?|lash|skin/.test(q)
  )
    return answer(
      "menu",
      "Here’s our menu. Pick a category and I’ll walk you through what’s included, timing and who to see.",
      [menuLink],
      categories,
    );
  if (
    /^(show me (the )?)?(menu|services|service menu|what (services )?do you (do|offer)|what can i book)[?. ]*$/.test(
      q,
    )
  )
    return answer(
      "menu",
      "Pick a category and I’ll walk you through the options, timing and who to see.",
      [menuLink],
      categories,
    );
  if (
    /\b(what do you think|my (current )?(look|design|set)|on (my|the) (canvas|screen))\b/.test(
      q,
    ) &&
    studio?.summary &&
    !wantsCalendar(q)
  ) {
    return answer(
      "current",
      "I’m looking at " + studio.summary + ". " + studio.tip,
      [],
      path === "/hair-designer"
        ? ["Copper", "Beach waves"]
        : ["Pink French", "Cherry chrome"],
    );
  }
}

function localStyle(q, previous) {
  if (/low[ -]maintenance hair|hair.*low[ -]maintenance/.test(q))
    return {
      service: "Color & Highlights",
      color: "Chocolate brunette",
      advice:
        "I’d keep your natural root and melt the color into the ends with balayage. The softer transition gives you room between touch-ups.",
    };
  if (
    q.includes("soft bridal nails") ||
    /(?:wedding|bridal|soft|minimal).*(?:nail|mani)|(?:nail|mani).*(?:wedding|bridal)/.test(
      q,
    )
  )
    return {
      service: "Custom Nail Art",
      nails: "Pink French",
      advice:
        "I’d do a sheer blush base and a skinny French tip. It’ll catch the light in photos and still let your ring shine.",
    };
  if (q.includes("bold going-out nails") || /bold.*nail|cherry chrome/.test(q))
    return {
      service: "Custom Nail Art",
      nails: "Cherry chrome",
      advice:
        "My pick is black cherry chrome on a medium almond. You get that little flash of red when you move your hands.",
    };
  if (q.includes("polished pedicure"))
    return {
      service: "Pedicures",
      pedicure: "Glossy red",
      advice:
        "Glossy red looks so good with a strappy sandal. I’d keep the shape short and softly squared.",
    };
  if (/copper french bob|french bob copper/.test(q))
    return {
      service: "Cuts & Styling",
      cut: "French bob",
      color: "Copper",
      advice:
        "That copper will really show off the clean line of a French bob. Ask your stylist about color upkeep before you commit.",
    };
  if (!previous.service && /\b(blonde|brunette|balayage)\b/.test(q))
    return { service: "Color & Highlights" };
  return {};
}

export function planQuestion(
  question,
  previous = {},
  { path = "", studio, typed = false, ai = false, now } = {},
) {
  const q = question.toLowerCase().trim();
  if (
    /^(?:book|book it|book this|book (?:my|this) (?:current )?(?:look|design)|lets book|let.s book|i want to book|find an opening|yes please|yes)[.!? ]*$/.test(
      q,
    ) &&
    !previous.service
  )
    return {
      kind: "pick",
      state: { ...previous, searching: "times" },
      text: "What are we booking? Choose a service and I’ll check the salon calendar.",
      options: previous.category
        ? services
            .find((g) => g.id === previous.category)
            ?.items.map((i) => i.name)
        : categories,
    };

  const reply = facts(q, previous, path, studio, now);
  if (reply) return reply;
  if (
    /^(yes|sure|yes please|please do|sure thing|ok|okay|si|sim|oui|claro|por favor)[!. ]*$/.test(
      q,
    ) &&
    previous.service
  )
    return planQuestion("Find an opening", previous, { path, studio });
  const price = prices.test(q) && !/how much time/.test(q);
  const when = whenRequested(q, previous);
  const timing =
    (!/how much time|how long|duration/.test(q) && wantsCalendar(q)) ||
    when.specified ||
    /\b(check openings|first available|other times|other days)\b/.test(q);
  const tip = localStyle(q, previous);
  const step = interpret(q, previous, tip);
  if (!step.state.service && !step.options && previous.category) {
    const g = services.find((x) => x.id === previous.category);
    if (g) step.options = g.items.map((s) => s.name);
  }
  const group = groupFor(step.state.service);
  const named = namedArtist(q);
  const match =
    /\b(who|artist|tech|technician|specialist|stylist|recommend someone)\b/.test(
      q,
    ) &&
    !named &&
    !timing;
  if (!group && step.state.artist === owner.name) {
    return {
      ...step,
      kind: "owner",
      text: step.state.category
        ? step.text
        : "Randi-Jo owns the salon and offers every service on our menu. " +
          ownerNotice,
      options: step.options || categories,
      links: [nameLink(owner), ownerLink, call],
      state: {
        ...step.state,
        searching: price
          ? "price"
          : timing
            ? "times"
            : previous.searching || "",
      },
    };
  }
  if (match) {
    const category =
      group || services.find((g) => g.id === step.state.category);
    if (category) {
      const eligible = artistsFor(step.state.service || category.items[0].name);
      const byName = eligible.filter((a) => a.id);
      const specialists = byName.filter((a) => !a.requestOnly);
      const preferred = specialists.find(
        (a) =>
          a.name ===
          (/glitter/.test(q)
            ? "Alisa"
            : /evening|late/.test(q)
              ? "Rachael"
              : /pedicure|pedi/.test(q)
                ? "Jesse"
                : /intricate|detail/.test(q)
                  ? "Taylor"
                  : /trends/.test(q)
                    ? "Lily"
                    : specialists.length === 1
                      ? specialists[0].name
                      : ""),
      );
      const hair = category.id === "hair";
      return {
        ...step,
        kind: "match",
        text: hair
          ? "Randi-Jo offers cuts, styling, color, highlights, gray coverage and blowouts. Request her by name or choose first available on the shared hair calendar."
          : preferred
            ? "I’d start with " +
              preferred.name +
              ". " +
              preferred.bio +
              (byName.includes(owner) ? " You can also request Randi-Jo." : "")
            : "For " +
              (step.state.service || category.shortName).toLowerCase() +
              ", your options are " +
              byName.map((a) => a.name).join(", ") +
              ". Who caught your eye?",
        links: hair
          ? [nameLink(owner), [ownerLink[0], profileBooking(owner, "hair")]]
          : preferred
            ? [nameLink(preferred), nameLink(owner)]
            : [teamLink],
        options: step.state.service
          ? step.options
          : category.items.map((i) => i.name),
        suggestions: [],
        state: {
          ...step.state,
          artist: preferred?.id ? preferred.name : step.state.artist,
        },
      };
    }
    return {
      kind: "team",
      text: "What are we booking? I’ll match you with someone who offers that service.",
      options: categories,
      state: previous,
      links: [teamLink],
    };
  }
  if (!group && (price || timing || previous.searching)) {
    return {
      ...step,
      kind: "pick",
      ...(price ? { links: [["Prices", "/prices/"]] } : {}),
      text: step.conflict
        ? step.text
        : price
          ? "Which service should I check a starting price for?"
          : "What would you like to book? I’ll check openings as soon as we pick a service.",
      options: step.options || categories,
      state: {
        ...step.state,
        searching: price ? "price" : previous.searching || "times",
      },
    };
  }
  if (
    group &&
    !step.conflict &&
    (timing ||
      price ||
      previous.searching ||
      (previous.checking && (named || step.state.service !== previous.service)))
  ) {
    const pricingOnly = (price || previous.searching === "price") && !timing;
    return {
      ...step,
      lookup: true,
      pricingOnly,
      state: { ...step.state, checking: !pricingOnly },
    };
  }
  const treatment = treatmentFor(step.state.service);
  const item = treatment || menu.find((i) => i.name === step.state.service);
  if (
    item &&
    /how long|what is|what.s (a|an|included)|what does|include|tell me|explain|what are|how much time|describe|duration/.test(
      q,
    )
  )
    return {
      ...step,
      kind: "detail",
      text:
        (item.description || item.note || item.name + ".") +
        " I’d allow about " +
        durationFor(item.name) +
        " minutes.",
      links: [[group.name, group.path + "/"]],
    };
  if (tip.advice) return { ...step, advice: tip.advice };
  const simple =
    menu.some((i) => q === i.name.toLowerCase()) ||
    categories.some((n) => q === n.toLowerCase()) ||
    /^(mani|pedi|manicure|pedicure|hair|skin|nails?|lashes|facials?|haircut|blowout|waxing|brows?|hair color)$/.test(
      q,
    ) ||
    Object.values(presets).some((p) => q === p.name.toLowerCase()) ||
    [...cuts, ...Object.keys(shades)].some((x) => q === x.toLowerCase());
  if (
    typed &&
    ai &&
    !simple &&
    !treatment &&
    !named &&
    !step.conflict &&
    canAskForAdvice(question)
  )
    return { ...step, styleQuery: true };
  return step;
}

export async function answerQuestion(
  question,
  previous,
  ctx = {},
  signal,
  read,
) {
  const step = planQuestion(question, previous, ctx);
  async function menuRates() {
    try {
      return (
        (await (read || appointment)({ action: "prices" }, signal)).prices || {}
      );
    } catch (error) {
      if (signal?.aborted) throw error;
      return {};
    }
  }
  if (step.phoneItem) {
    const t = treatmentFor(step.phoneItem);
    const price = (await menuRates())[t.name];
    const line = [
      t.name,
      price && "$" + (price / 100).toFixed(2),
      t.minutes && t.minutes + " min",
    ]
      .filter(Boolean)
      .join(" · ");
    return {
      ...step,
      priceLines: line,
      text: line + "\n" + (t.note || "Call the salon to confirm the details."),
    };
  }
  if (step.lookup) {
    const { service, artist } = step.state;
    const title =
      service +
      (artist ? " with " + artist : "") +
      " · about " +
      durationFor(service) +
      " min";
    try {
      const result = await findOpenings(step.state, {
        signal,
        read,
        pricingOnly: step.pricingOnly,
        exactDay: !!ctx.day && ctx.day === step.state.date,
      });
      if (
        step.pricingOnly &&
        !result.invalid &&
        result.amount == null &&
        !treatmentFor(service)
      ) {
        const rates = await menuRates();
        const choices = treatments
          .filter((t) => t.parent === service && !t.call && rates[t.name])
          .slice(0, 5);
        if (choices.length) {
          const priceLines = choices
            .map(
              (t) =>
                t.name +
                " · $" +
                (rates[t.name] / 100).toFixed(2) +
                " · " +
                t.minutes +
                " min",
            )
            .join("\n");
          return {
            kind: "menuRates",
            priceLines,
            text: priceLines + "\nPick a treatment to see times.",
            state: { ...step.state, searching: "times" },
            options: choices.map((t) => t.name),
            links: [["Prices", "/prices/"]],
          };
        }
      }
      const { message, price, slots, date } = result;
      const ownerPreference = artist === owner.name && slots.length;
      const timing = ownerPreference
        ? (result.alternative
            ? "Another date or time to request"
            : "Preferred times") +
          " · " +
          date +
          " (ET). The salon will confirm your time with Randi-Jo."
        : message;
      const state = { ...step.state, date: date || step.state.date };
      return {
        ...step,
        calendar: result,
        state,
        slots,
        text: [title, timing, price].filter(Boolean).join("\n"),
        options: step.pricingOnly
          ? []
          : ["Another day", "Any time", ...(artist ? ["First available"] : [])],
        suggestions: [],
      };
    } catch (error) {
      if (signal?.aborted) throw error;
      return {
        ...step,
        kind: "offline",
        text:
          title +
          "\nI couldn’t reach the calendar just now. I can try again or connect you with the salon.",
        links: [call],
        options: [],
        suggestions: [],
      };
    }
  }
  if (step.styleQuery && canAskForAdvice(ctx.original || question)) {
    try {
      return {
        ...(await askForAdvice(
          ctx.original || question,
          previous,
          signal,
          ctx.path,
          ctx.lang,
        )),
        generated: true,
      };
    } catch (error) {
      if (signal?.aborted) throw error;
      return { ...step, fallback: true };
    }
  }
  return step;
}

export function bookingDraft(state, slot) {
  const hair = groupFor(state.service)?.id === "hair";
  const artist =
    state.artist === owner.name
      ? owner.name
      : hair
        ? ""
        : slot?.assignedArtist || state.artist || "";
  const notes = hair
    ? [cuts[state.cut], state.color, state.method].filter(Boolean).join(" · ")
    : presets[state.look]?.name || state.notes || "";
  return {
    service: state.service,
    artist,
    date: state.date || "",
    time: slot?.time || (state.constraint === "exact" ? state.time : "") || "",
    notes,
    fromChat: !!slot,
  };
}
