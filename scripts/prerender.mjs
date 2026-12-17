// Render one complete document per public route. Interactivity hydrates in the browser.
import { build } from "esbuild";
import { readFile, writeFile, rm, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { routes, headFor, robots, sitemap, guide } from "../src/salon/seo.js";

const out = "dist/client";
const template = await readFile(join(out, "index.html"), "utf8");
if (
  !template.includes("<!--page-html-->") ||
  !template.includes("<!--page-head-->")
)
  throw new Error("Missing build markers");
const entry = "dist/render.mjs";
await build({
  stdin: {
    contents:
      'import {renderToString} from "react-dom/server"; import {Site} from "./src/salon/Site.jsx";export function render(path){return renderToString(<Site path={path}/>)}',
    resolveDir: process.cwd(),
    loader: "jsx",
  },
  outfile: entry,
  bundle: true,
  platform: "node",
  format: "esm",
  external: ["react", "react-dom", "react-dom/server", "react/jsx-runtime"],
  jsx: "automatic",
  loader: { ".css": "empty" },
  define: { "process.env.NODE_ENV": '"production"' },
});
process.env.NODE_ENV = "production";
try {
  const { render } = await import(pathToFileURL(entry));
  for (const path of routes) {
    const dir = path === "/404" ? out : join(out, path);
    await mkdir(dir, { recursive: true });
    const rendered = render(path);
    const earlyImage =
      rendered.match(/^<link rel="preload" as="image"[^>]*>/)?.[0] || "";
    const html = template
      .replace('<link rel="icon"', () => earlyImage + '\n    <link rel="icon"')
      .replace("<!--page-head-->", () =>
        headFor(path) +
        (path === "/back-office"
          ? '\n<link rel="manifest" href="/back-office/manifest.webmanifest">\n<link rel="apple-touch-icon" href="/icon.png">'
          : ""),
      )
      .replace("<!--page-html-->", () => rendered.slice(earlyImage.length));
    await writeFile(
      join(dir, path === "/404" ? "404.html" : "index.html"),
      html,
    );
  }
  await writeFile(join(out, "robots.txt"), robots());
  await writeFile(join(out, "sitemap.xml"), sitemap());
  await writeFile(join(out, "llms.txt"), guide());
  console.log("Rendered " + routes.length + " salon routes");
} finally {
  await rm(entry, { force: true });
}
// Historical comparisons and uncompressed source files are not site assets.
for (const file of [
  "review",
  "finishes/manicure.png",
  "finishes/montserrat.font",
  "finishes/marker.font",
  "finishes/natural.png",
  "finishes/glitter.webp",
  "finishes/art.webp",
  "finishes/chrome.webp",
])
  await rm(join(out, file), { force: true, recursive: true });
