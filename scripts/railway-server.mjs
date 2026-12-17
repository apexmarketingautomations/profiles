import express from "express";
import { accessSync } from "node:fs";
import { join } from "node:path";
import { sitesOrigin } from "../src/salon/host.js";
import { concierge } from "./concierge.mjs";
import { staffDrafts } from "./staff-drafts.mjs";

const client = join(import.meta.dirname, "../dist/client");
accessSync(join(client, "index.html"));
export const app = express();
app.disable("x-powered-by");
app.use((req, res, next) => {
  res.set("X-Content-Type-Options", "nosniff");
  res.set("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});
app.get("/healthz", (req, res) => res.type("text").send("ok"));
app.use("/api/concierge", concierge());
app.use("/api/staff-draft", staffDrafts());

// Keep all authenticated traffic on Sites. Never forward identity headers
// from the public internet or run the Sites worker without its host bindings.
app.use("/api", (req, res) =>
  res.set("Cache-Control", "no-store").sendStatus(404),
);
app.get(
  /^\/(back-office|feedback|signin-with-chatgpt|signout-with-chatgpt)(\/.*)?$/,
  (req, res) => {
    res.set("Cache-Control", "no-store");
    res.redirect(302, sitesOrigin + req.originalUrl);
  },
);
app.use(
  express.static(client, {
    setHeaders(res, path) {
      if (path.startsWith(join(client, "assets") + "/"))
        res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    },
  }),
);
app.use((req, res) => res.status(404).sendFile(join(client, "404.html")));

if (import.meta.main) {
  const port = Number(process.env.PORT || 8080);
  app.listen(port, "0.0.0.0", () =>
    console.log(`Profiles Downtown listening on port ${port}`),
  );
}
