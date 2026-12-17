// Presentation metadata is separate from the salon's production search pages.
import {profiles} from "./data.js";
const pages = {
 "/hair-designer":"Hair designer",
 ...Object.fromEntries(profiles.map(p=>["/team/"+p.id,p.name+" · "+p.role])),
  "/": "Salon preview",
  "/services": "Services",
  "/services/nails": "Nails and pedicures",
  "/services/hair": "Hair",
  "/services/skin": "Facials and body treatments",
  "/services/lashes": "Lashes, brows and waxing",
  "/about": "Our story",
  "/team": "Meet the team",
  "/contact": "Visit",
  "/shop": "Grit and Glossy",
  "/gallery": "Gallery",
  "/nail-designer": "Nail designer",
  "/book": "Sample booking",
  "/requests": "Demo inbox",
  "/404": "Page not found",
};
export const routes = Object.keys(pages);
export function headFor(path) {
  const title = "Profiles Downtown · " + (pages[path] || pages["/404"]) + (path === "/" ? "" : " · Preview");
  const description = "Meet the artists, design hair and nails, and try a sample booking. No appointment is made.";
  const image = "/social/" + (path.startsWith("/team/")?"team":path==="/hair-designer"?"hair":path === "/requests" || path === "/404" ? "home" : path.split("/").pop() || "home") + ".jpg";
  return [
    `<title>${title}</title>`,
    '<meta name="robots" content="noindex, nofollow, noarchive">',
    '<meta name="referrer" content="no-referrer">',
    `<meta name="description" content="${description}">`,
    '<meta property="og:type" content="website">',
    `<meta property="og:title" content="${title}">`,
    `<meta property="og:description" content="${description}">`,
    `<meta property="og:image" content="${image}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    path === "/nail-designer" ? '<link rel="preload" href="/finishes/natural.webp" as="image" fetchpriority="high">' : "",
  ].join("\n");
}
export const robots = () => "User-agent: *\nAllow: /\n";
