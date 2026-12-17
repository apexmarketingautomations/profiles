import React from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { Site } from "./salon/Site.jsx";
import { sitesOrigin } from "./salon/host.js";
import "./styles.css";
import "./salon/site.css";
import "./salon/editorial.css";

const root = document.getElementById("root");
const route =
  location.pathname.replace(/\/index\.html$/, "").replace(/\/+$/, "") || "/";
const site = <Site path={route} />;
// Only the browser can see an invitation fragment. Keep ordinary demo visits
// on Railway so the guest's sessionStorage still contains their design.
if (
  import.meta.env.VITE_RAILWAY === "true" &&
  route === "/pilot" &&
  new URLSearchParams(location.hash.slice(1)).has("invite")
)
  location.replace(sitesOrigin + "/pilot/" + location.search + location.hash);
else if (root.querySelector("[data-route]")?.dataset.route === route)
  hydrateRoot(root, site);
else createRoot(root).render(site);
import "./salon/after-dark.css";
import "./salon/edition.css";
import "./salon/studio.css";
import "./salon/hover.css";
