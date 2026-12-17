// Service labels and times from the guest menu. Prices live in salon_prices.
// A phone-only listing never creates a slot, even if it lists a duration.
const groups = [
  {
    group: "nails",
    parent: "Manicures",
    section: "Manicures & polish",
    entries: [
      {
        id: "classic-mani",
        name: "Classic Mani",
        minutes: 30,
        note: "Classic polish, sugar scrub and hand massage.",
        aliases: ["classic manicure", "regular manicure"],
      },
      {
        id: "stay-glossy-mani",
        name: "Stay Glossy Mani",
        minutes: 45,
        note: "UV-cured polish.",
        aliases: ["stay glossy manicure", "gel manicure"],
      },
      {
        id: "fluff-and-buff",
        name: "Fluff and Buff",
        minutes: 30,
        note: "Minor adjustments and fresh polish.",
      },
      {
        id: "pretty-in-polish",
        name: "Pretty in Polish",
        minutes: 30,
        note: "Polish refresh.",
      },
      {
        id: "mini-me-manicure",
        name: "Mini Me Manicure",
        minutes: 30,
        note: "Ages 12 and under.",
        aliases: ["kids manicure", "mini me mani"],
      },
      {
        id: "mini-me-polish",
        name: "Mini Me Polish",
        minutes: 15,
        note: "Ages 12 and under.",
      },
      {
        id: "mini-me-shellac",
        name: "Mini Me Shellac",
        minutes: 30,
        note: "Ages 12 and under.",
      },
    ],
  },
  {
    group: "nails",
    parent: "Acrylic & Gel Extensions",
    section: "Full sets & overlays",
    entries: [
      {
        id: "sculpted-gel-or-acrylic-full-set",
        name: "Sculpted Gel or Acrylic Full Set",
        minutes: 120,
        note: "Art and enhancements may cost extra.",
        aliases: [
          "full set of sculpted gel or acrylic nails",
          "acrylic full set",
          "full set of acrylics",
          "sculpted full set",
          "full set of acrylic nails",
        ],
      },
      { id: "couture-full-set", name: "Couture Full Set", minutes: 150 },
      {
        id: "full-set-gel-x",
        name: "Full Set Gel X",
        minutes: 60,
        aliases: ["gel x full set", "gel x", "gelx"],
      },
      { id: "acrylic-overlay", name: "Acrylic Overlay", minutes: 60 },
      {
        id: "strengthening-gel-overlay",
        name: "Strengthening Gel Overlay",
        minutes: 45,
        note: "For natural nails.",
        aliases: ["strengthing gel overlay", "gel overlay"],
      },
    ],
  },
  {
    group: "nails",
    parent: "Custom Nail Art",
    section: "Designs & custom work",
    entries: [
      {
        id: "design-change-or-colored-acrylic",
        name: "Design Change or Colored Acrylic",
        minutes: 90,
        note: "Call for an estimate based on shape, color and design.",
        call: true,
        aliases: ["design change", "colored acrylic"],
      },
      {
        id: "couture-nails",
        name: "Couture Nails",
        minutes: 120,
        note: "Call for a quote on stilettos or intricate designs.",
        call: true,
        aliases: ["coutoure nails"],
      },
    ],
  },
  {
    group: "nails",
    parent: "Fills & Repairs",
    section: "Fills, repairs & removal",
    entries: [
      {
        id: "acrylic-or-gel-fill-with-stay-glossy-polish",
        name: "Acrylic or Gel Fill with Stay Glossy Polish",
        minutes: 60,
        note: "Includes one gel color.",
        aliases: [
          "acrylic fill",
          "gel fill",
          "acrylic gel fill",
          "stay glossy fill",
        ],
      },
      {
        id: "a-fresh-start",
        name: "A Fresh Start",
        minutes: 30,
        note: "Set or polish removal.",
        aliases: ["nail removal", "polish removal"],
      },
      {
        id: "nail-rescue",
        name: "Nail Rescue",
        minutes: 30,
        note: "Chipped or broken nail. Ask about repair coverage.",
        aliases: ["nail rescue", "broken nail", "nail repair"],
      },
    ],
  },
  {
    group: "nails",
    parent: "Pedicures",
    section: "Pedicures & toes",
    entries: [
      {
        id: "classic-pedicure",
        name: "Classic Pedicure",
        minutes: 60,
        note: "Regular polish.",
        aliases: ["classic pedi", "regular pedicure"],
      },
      {
        id: "glossy-toes",
        name: "Glossy Toes",
        minutes: 60,
        note: "Pedicure with gel polish.",
        aliases: ["gel pedicure"],
      },
      {
        id: "gel-toes",
        name: "Gel Toes",
        minutes: 45,
        note: "Gel polish for toes.",
      },
      {
        id: "oh-so-jelly-pedicure",
        name: "Oh So Jelly Pedicure",
        minutes: 75,
        note: "Jelly soak.",
        aliases: ["jelly pedicure"],
      },
      { id: "mineral-mud-pedicure", name: "Mineral Mud Pedicure", minutes: 75 },
      {
        id: "cbd-gel-pedicure",
        name: "CBD Gel Pedicure",
        minutes: 75,
        note: "Topical soak, scrub, mask and massage.",
        aliases: ["cbd pedicure"],
      },
      {
        id: "mini-me-pedi",
        name: "Mini Me Pedi",
        minutes: 30,
        note: "Children’s pedicure.",
        aliases: ["mini me pedicure", "kids pedicure"],
      },
      {
        id: "mini-me-gel-toes",
        name: "Mini Me Gel Toes",
        minutes: 30,
        note: "Children’s gel polish.",
      },
      {
        id: "a-little-sole-love",
        name: "A Little Sole Love",
        minutes: 15,
        note: "Extra massage time with a pedicure. Call to add it.",
        call: true,
      },
    ],
  },
  {
    group: "hair",
    parent: "Cuts & Styling",
    section: "Cuts, styling & consultations",
    entries: [
      {
        id: "womens-cut-and-style",
        name: "Women’s Cut and Style",
        minutes: 60,
        note: "Shampoo, haircut and blow-dry.",
        aliases: [
          "women's cut",
          "womens cut",
          "womens haircut",
          "women’s haircut",
          "ladies cut",
        ],
      },
      {
        id: "mens-cut",
        name: "Men’s Cut",
        minutes: null,
        note: "Call to confirm the length of the visit.",
        call: true,
        aliases: ["mens cut", "mens haircut", "men's haircut"],
      },
      {
        id: "kid-cut",
        name: "Kid Cut",
        minutes: 30,
        aliases: ["kids cut", "kids haircut", "child haircut"],
      },
      { id: "updo", name: "Updo", minutes: 45, aliases: ["up do"] },
      {
        id: "lets-talk-hair",
        name: "Let’s Talk Hair",
        minutes: 15,
        note: "Hair consultation. Confirm pricing with the salon.",
        aliases: ["hair consultation"],
      },
    ],
  },
  {
    group: "hair",
    parent: "Blowouts",
    section: "Wash & finish",
    entries: [
      { id: "wash-and-style", name: "Wash and Style", minutes: 60 },
      {
        id: "conditioning-treatment",
        name: "Conditioning Treatment",
        minutes: 60,
        note: "Includes styling.",
      },
    ],
  },
  {
    group: "hair",
    parent: "Color & Highlights",
    section: "Color & highlights",
    entries: [
      {
        id: "the-total-refresh",
        name: "The Total Refresh",
        minutes: 90,
        note: "Color, cut and style. Starting price.",
        aliases: ["total refresh", "color cut and style"],
      },
      {
        id: "partial-highlight",
        name: "Partial Highlight",
        minutes: 120,
        aliases: ["partial highlights"],
      },
      {
        id: "all-over-glow",
        name: "All-Over Glow",
        minutes: 120,
        note: "Full highlights.",
        aliases: ["full highlight", "full highlights", "all over highlights"],
      },
    ],
  },
  {
    group: "hair",
    parent: "Cuts & Styling",
    section: "Hair packages",
    entries: [
      {
        id: "six-cut-package",
        name: "Six-Cut Package",
        minutes: null,
        note: "Five women’s cuts and styles, plus a sixth cut at no extra charge.",
        call: true,
        aliases: ["haircut package", "hair package"],
      },
    ],
  },
  {
    group: "skin",
    parent: null,
    section: "Skin treatments",
    entries: [
      { id: "blemish-blaster", name: "Blemish Blaster", minutes: 60 },
      { id: "face-neck-only", name: "Face & Neck Only", minutes: 30 },
      {
        id: "the-glow-lift",
        name: "The Glow Lift",
        minutes: 60,
        aliases: ["glow lift"],
      },
    ],
  },
  {
    group: "skin",
    parent: "Body Treatments",
    section: "Body sculpting",
    entries: [
      {
        id: "body-sculpting-single",
        name: "Body Sculpting Single",
        minutes: 60,
        note: "One session.",
        aliases: ["body sculpting"],
      },
    ],
  },
  {
    group: "skin",
    parent: "Body Treatments",
    section: "Skincare packages",
    entries: [
      {
        id: "6-session-package",
        name: "6-Session Package",
        minutes: 60,
        note: "Package price. Call to confirm which treatment is included.",
        call: true,
        aliases: ["six session package"],
      },
      {
        id: "12-session-package",
        name: "12-Session Package",
        minutes: 60,
        note: "Package price. Call to confirm which treatment is included.",
        call: true,
        aliases: ["twelve session package"],
      },
      {
        id: "the-contour-starter-series",
        name: "The Contour Starter Series",
        minutes: null,
        note: "Six body sculpting sessions. Call to plan your series.",
        call: true,
        aliases: ["contour starter series"],
      },
    ],
  },
  {
    group: "lashes",
    parent: "Lash Extensions & Fills",
    section: "Lash sets & fills",
    entries: [
      {
        id: "classic-lashes",
        name: "Classic Lashes",
        minutes: 135,
        aliases: ["classic lash set", "classic lash extensions"],
      },
      {
        id: "hybrid-lashes",
        name: "Hybrid Lashes",
        minutes: 135,
        aliases: ["hybrid lash set", "hybrid lash extensions"],
      },
      {
        id: "volume-lashes",
        name: "Volume Lashes",
        minutes: 135,
        aliases: ["volume lash set", "volume lash extensions"],
      },
      {
        id: "mega-volume-lashes",
        name: "Mega Volume Lashes",
        minutes: 135,
        aliases: ["mega volume"],
      },
      {
        id: "lash-fill",
        name: "Lash Fill",
        minutes: 60,
        aliases: ["lash fills", "lash refill", "lash refills"],
      },
      {
        id: "lashes-120-min",
        name: "Lashes · 120 min",
        minutes: 120,
        note: "Confirm your preferred style with the artist.",
      },
      {
        id: "lash-specials",
        name: "Lash Specials",
        minutes: 135,
        note: "Call to confirm the current offer.",
        call: true,
      },
    ],
  },
  {
    group: "lashes",
    parent: "Lash Extensions & Fills",
    section: "Lash lifts, tints & bundles",
    entries: [
      { id: "lash-lift", name: "Lash Lift", minutes: 45 },
      { id: "lash-lift-tint", name: "Lash Lift & Tint", minutes: 60 },
      { id: "lash-tint", name: "Lash Tint", minutes: 30 },
      {
        id: "lash-lift-and-brow-lamination-bundle",
        name: "Lash Lift and Brow Lamination Bundle",
        minutes: 60,
        aliases: [
          "lash lift brow lamination bundle",
          "lash lift and brow lamination",
        ],
      },
      {
        id: "ultimate-eye-package",
        name: "Ultimate Eye Package",
        minutes: 60,
        note: "Call to verify what’s included.",
        call: true,
      },
    ],
  },
  {
    group: "lashes",
    parent: "Brow Shaping",
    section: "Brows",
    entries: [
      {
        id: "brow-goals",
        name: "Brow Goals",
        minutes: 30,
        note: "Brow wax and tint.",
        aliases: ["brow wax and tint", "eyebrow wax and tint"],
      },
      {
        id: "brow-tint",
        name: "Brow Tint",
        minutes: 30,
        aliases: ["eyebrow tint"],
      },
      { id: "brow-lamination", name: "Brow Lamination", minutes: 45 },
      {
        id: "brow-lamination-tint",
        name: "Brow Lamination & Tint",
        minutes: 60,
      },
    ],
  },
  {
    group: "lashes",
    parent: "Facial Waxing",
    section: "Facial waxing",
    entries: [
      {
        id: "face-wax",
        name: "Face Wax",
        minutes: 15,
        aliases: ["facial wax"],
      },
    ],
  },
  {
    group: "lashes",
    parent: "Body Waxing",
    section: "Body waxing",
    entries: [
      {
        id: "bikini-line-wax",
        name: "Bikini Line Wax",
        minutes: 15,
        aliases: ["bikini line"],
      },
      { id: "bikini-wax", name: "Bikini Wax", minutes: 30 },
      {
        id: "bare-beauty",
        name: "Bare Beauty",
        minutes: 45,
        note: "Front, bikini line and between the cheeks.",
      },
      { id: "underarm-wax", name: "Underarm Wax", minutes: 30 },
      {
        id: "half-arm-wax",
        name: "Half Arm Wax",
        minutes: 30,
        aliases: ["half arm"],
      },
      {
        id: "full-arm-wax",
        name: "Full Arm Wax",
        minutes: 45,
        aliases: ["full arm"],
      },
      {
        id: "half-leg-wax",
        name: "Half Leg Wax",
        minutes: 30,
        aliases: ["half leg"],
      },
      {
        id: "full-leg-wax",
        name: "Full Leg Wax",
        minutes: 45,
        aliases: ["full leg"],
      },
    ],
  },
];

export const treatments = groups.flatMap(({ entries, ...section }) =>
  entries.map((entry) => ({ ...section, ...entry })),
);
export const treatmentSections = groups.map(({ section, group, parent }) => ({
  parent,
  section,
  group,
  entries: treatments.filter((t) => t.section === section),
}));
const byName = new Map(treatments.map((t) => [t.name, t]));
export const treatmentFor = (name) => byName.get(name);
export const parentFor = (name) => treatmentFor(name)?.parent || name;
export function optionFor(id, group) {
  return treatments.find((t) => t.id === id && t.group === group && !t.call);
}
export function treatmentLink(t, artistId) {
  const query = new URLSearchParams({ service: t.group, option: t.id });
  if (artistId) query.set("artist", artistId);
  query.set("start", "1");
  return "/book/?" + query;
}

const normalize = (text) =>
  " " +
  text
    .toLowerCase()
    .replace(/['’]/g, "")
    .replaceAll("&", " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim() +
  " ";
const phrases = treatments
  .flatMap((t) =>
    [t.name, ...(t.aliases || [])].map((word) => [normalize(word), t]),
  )
  .sort(([a], [b]) => b.length - a.length);
export function matchTreatment(text) {
  const message = normalize(text);
  return phrases.find(([word]) => message.includes(word))?.[1];
}
