import React from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { Site } from "./salon/Site.jsx";
import "./styles.css";
import "./salon/site.css";
import "./salon/editorial.css";

const root = document.getElementById("root");
const route =
  location.pathname.replace(/\/index\.html$/, "").replace(/\/+$/, "") || "/";
const site = <Site path={route} />;
if (root.querySelector("[data-route]")?.dataset.route === route)
  hydrateRoot(root, site);
else createRoot(root).render(site);
import "./salon/after-dark.css";
import "./salon/edition.css";
import "./salon/studio.css";
import "./salon/hover.css";
