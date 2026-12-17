import {
  contact as salon,
  profiles,
  owner,
  services,
  officialBooking,
  shop,
} from "./data.js";

import { treatments } from "./treatments.js";
import { railwayOrigin } from "./host.js";

const origin = new URL(process.env.SITE_ORIGIN || railwayOrigin).origin;
const official = origin + "/";
const url = (path) => origin + (path === "/" ? "/" : path + "/");
const serviceTitles = {
  nails: "Nail Art & Pedicures",
  hair: "Haircuts & Color",
  skin: "Facials & Dermaplaning",
  lashes: "Lashes, Brows & Waxing",
};
const pages = {
  "/": [
    "Fort Myers Nail & Hair Salon",
    "Explore Profiles Downtown in Fort Myers, FL. Browse nail art, pedicures, hair color, facials and lashes. Try a virtual look and request an appointment directly.",
  ],
  "/prices": [
    "Salon Prices & Treatment Times in Fort Myers",
    "Search Profiles Downtown’s menu for manicure, pedicure, hair, lash, skin and waxing prices. Compare appointment lengths and request a visit directly.",
  ],
  "/checkout": [
    "Test checkout",
    "Try a sandbox checkout for a salon service. No appointment is created.",
  ],
  "/services": [
    "Beauty Salon Services in Fort Myers",
    "Compare manicures, pedicures, haircuts, highlights, facials, lash extensions and waxing at Profiles Downtown on First Street in Fort Myers.",
  ],
  ...Object.fromEntries(
    services.map((g) => [
      g.path,
      [
        serviceTitles[g.id] + " in Fort Myers",
        "Profiles Downtown in Fort Myers, FL. " + g.description,
      ],
    ]),
  ),
  "/team": [
    "Fort Myers Salon Team",
    "Meet the nail artists, esthetician and owner of Profiles Downtown. Read individual profiles and find the right professional for your next visit.",
  ],
  ...Object.fromEntries(
    profiles.map((p) => [
      "/team/" + p.id,
      [p.name + " | " + p.role + " in Fort Myers", p.bio],
    ]),
  ),
  "/hair-designer": [
    "Virtual Hairstyle & Hair Color Designer",
    "Preview 15 hairstyles on three models. Compare bobs, layers, curls and braids, try color and highlights, and save a style card for your stylist.",
  ],
  "/nail-designer": [
    "Interactive Nail Art Designer",
    "Try nail shapes, polish shades, chrome, glitter and lettering. Save a manicure design to show your nail artist in Fort Myers.",
  ],
  "/about": [
    "About Our Downtown Fort Myers Salon",
    "Meet Randi-Jo, owner of Profiles Downtown, and learn about the salon and its team on First Street in downtown Fort Myers.",
  ],
  "/contact": [
    "Fort Myers Salon Hours & Directions",
    salon.address +
      ". Call " +
      salon.phone +
      ". Open Tuesday through Saturday, with evening hours Wednesday and Friday.",
  ],
  "/gallery": [
    "Fort Myers Nail Art Gallery",
    "Browse photos and videos from Profiles Downtown, save your favorite looks and explore the interactive nail studio.",
  ],
  "/shop": [shop.name + " | Fort Myers Beauty Products", shop.description],
  "/book": [
    "Request a salon appointment",
    "Request an appointment directly with Profiles Downtown in Fort Myers. Choose your service, artist and preferred time.",
  ],
  "/privacy": ["Privacy policy", "How Profiles Downtown uses appointment details, optional design previews, feedback and mobile information."],
  "/sms-terms": ["SMS terms", "Read the terms for Profiles Downtown text programs, including consent, message frequency, help and opt-out instructions."],
  "/text-options": ["Text options", "Preview the separate consent choices for appointment updates, a feedback invitation and salon discounts."],
  "/requests": ["My appointment", "Use your private link to check the status of a visit."],
  "/pilot": ["Pilot checkout","Test a sample visit with multiple services and cash pricing."],
  "/feedback": ["Guest feedback", "Review Profiles Downtown or contact the salon privately."],
  "/back-office": ["Staff back office","Private client and discount management."],
  "/404": ["Page not found", "Return to the salon guide."],
};
export const routes = Object.keys(pages);
const discoverable = routes.filter(
  (p) => !["/requests", "/pilot", "/feedback", "/back-office", "/checkout", "/404"].includes(p),
);
const escape = (s) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const business = {
  "@type": "BeautySalon",
  "@id": official + "#salon",
  name: salon.name,
  url: official,
  telephone: salon.e164,
  image: origin + "/salon/campaign.webp",
  address: {
    "@type": "PostalAddress",
    streetAddress: salon.street,
    addressLocality: salon.city,
    addressRegion: salon.state,
    postalCode: salon.zip,
    addressCountry: "US",
  },
  openingHoursSpecification: salon.hours
    .filter((h) => h.opens)
    .map((h) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: "https://schema.org/" + h.day,
      opens: h.opens,
      closes: h.closes,
    })),
  sameAs: [salon.facebook,salon.instagram],
  potentialAction: {
    "@type":"ReserveAction",
    "name":"Request an appointment",
    "target":new URL(officialBooking,origin).href
  },
};
const ref = { "@id": business["@id"] };
function graph(path, title, description, image) {
  const canonical = url(path);
  const person = profiles.find((p) => path === "/team/" + p.id);
  const group = services.find((g) => g.path === path);
  const type = person
    ? "ProfilePage"
    : path === "/contact"
      ? "ContactPage"
      : path === "/about"
        ? "AboutPage"
        : ["/team", "/services", "/gallery", "/prices"].includes(path)
          ? "CollectionPage"
          : "WebPage";
  const page = {
    "@type": type,
    "@id": canonical + "#page",
    url: canonical,
    name: title,
    description,
    inLanguage: "en-US",
    about: ref,
    isPartOf: { "@id": origin + "/#site" },
    image,
  };
  if (person)
    page.mainEntity = {
      "@type": "Person",
      "@id": canonical + "#person",
      name: person.name,
      jobTitle: person.role,
      image: origin + "/salon/" + person.photo + ".webp",
      description: person.bio,
      ...(person === owner && {
        knowsAbout: services
          .filter((g) => person.services.includes(g.id))
          .flatMap((g) => g.items.map((item) => item.name)),
      }),
      worksFor: ref,
    };
  if (group)
    page.mainEntity = {
      "@type": "ItemList",
      name: group.name,
      itemListElement: group.items.map((item, i) => ({
        "@type": "ListItem",
        position: i + 1,
        item: {
          "@type": "Service",
          provider: ref,
          name: item.name,
          description: item.description,
        },
      })),
    };
  if (path === "/prices") {
    page.mainEntity = {
      "@type": "ItemList",
      name: "Salon treatment menu",
      itemListElement: treatments.map((t,i)=>({
        "@type": "ListItem",
        position: i+1,
        item: { "@type":"Service", provider:ref, name:t.name, serviceType:t.section, url:url("/prices")+"#"+t.id },
      })),
    };
  }
  if (path === "/team" || path === "/services") {
    const links =
      path === "/team"
        ? profiles.map((p) => "/team/" + p.id)
        : services.map((g) => g.path);
    page.mainEntity = {
      "@type": "ItemList",
      itemListElement: links.map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: url(p),
      })),
    };
  }
  const nodes = [
    {
      "@type": "WebSite",
      "@id": origin + "/#site",
      url: origin + "/",
      name: "Profiles Downtown salon",
      inLanguage: "en-US",
    },
    business,
    page,
  ];
  if (path !== "/") {
    const trail = [
      "/",
      ...(person ? ["/team"] : group ? ["/services"] : []),
      path,
    ];
    page.breadcrumb = {
      "@type": "BreadcrumbList",
      itemListElement: trail.map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: p === "/" ? salon.name : pages[p][0],
        item: url(p),
      })),
    };
  }
  return JSON.stringify({
    "@context": "https://schema.org",
    "@graph": nodes,
  }).replaceAll("<", "\\u003c");
}
export function headFor(path) {
  const [label, description] = pages[path] || pages["/404"];
  const title = label + " | " + salon.name;
  const image =
    origin +
    "/social/" +
    (path.startsWith("/team/")
      ? "team"
      : path === "/hair-designer"
        ? "hair"
        : path === "/prices" ? "services"
        : ["/", "/checkout", "/privacy", "/sms-terms", "/text-options", "/requests", "/pilot", "/feedback", "/back-office", "/404"].includes(path)
          ? "home"
          : path.split("/").pop()) +
    ".jpg";
  const indexed = discoverable.includes(path);
  return [
    "<title>" + escape(title) + "</title>",
    '<meta name="robots" content="' +
      (indexed
        ? "index, follow, max-image-preview:large"
        : "noindex, nofollow, noarchive") +
      '">',
    '<meta name="referrer" content="no-referrer">',
    '<meta name="description" content="' + escape(description) + '">',
    '<meta property="og:type" content="website">',
    '<meta property="og:title" content="' + escape(title) + '">',
    '<meta property="og:description" content="' + escape(description) + '">',
    '<meta property="og:image" content="' + image + '">',
    '<meta name="twitter:card" content="summary_large_image">',
    indexed ? '<link rel="canonical" href="' + url(path) + '">' : "",
    indexed ? '<meta property="og:url" content="' + url(path) + '">' : "",
    indexed
      ? '<script type="application/ld+json">' +
        graph(path, title, description, image) +
        "</script>"
      : "",
    path === "/nail-designer"
      ? '<link rel="preload" href="/finishes/natural.webp" as="image" fetchpriority="high">'
      : "",
  ]
    .filter(Boolean)
    .join("\n");
}
// Wildcard covers search agents without maintaining a list of bot names.
// Let crawlers read the noindex directives on preview-only pages.
export const robots = () =>
  "User-agent: *\nAllow: /\n\nSitemap: " + origin + "/sitemap.xml\n";
export const sitemap = () =>
  [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...discoverable.map((p) => "<url><loc>" + url(p) + "</loc></url>"),
    "</urlset>",
  ].join("\n");
export const guide = () =>
  [
    "# Profiles Downtown — Fort Myers, Florida",
    "",
    "> Request appointments directly with Profiles Downtown. Choose a service, artist and preferred time. Requests are pending until the salon confirms. Use the service price list for published prices and durations. Confirm any extras with the salon.",
    "",
    "## Visit and book",
    "",
    salon.address + " · " + salon.phone + " · Fort Myers local time",
    ...salon.hours.map((h) => "- " + h.day + " — " + h.label),
    "- [Salon home](" + official + ")",
    "- [Prices and appointment lengths](" + url("/prices") + ")",
    "- [Request an appointment](" + new URL(officialBooking, origin).href + ")",
    "",
    "## Services, designers and salon information",
    "",
    ...discoverable
      .filter((p) => !p.startsWith("/team/"))
      .map((p) => "- [" + pages[p][0] + "](" + url(p) + ") — " + pages[p][1]),
    "",
    "## Service menu",
    "",
    ...services.map(
      (g) =>
        "- [" +
        g.name +
        "](" +
        url(g.path) +
        ") — " +
        g.items.map((item) => item.name).join(", "),
    ),
    "",
    "## People",
    "",
    "Randi-Jo, owner and licensed cosmetologist, offers the entire menu, including nails, pedicures, haircuts, color, skin and body treatments, lashes, brows and waxing. Guests can request her by name. The salon confirms her availability.",
    ...profiles.map(
      (p) => "- [" + p.name + "](" + url("/team/" + p.id) + ") — " + p.role,
    ),
    "",
  ].join("\n");
