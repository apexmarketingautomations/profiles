import React from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.jsx";
import "./styles.css";

// Load the two custom faces before restoring a previously saved inscription.
const faces = [
  "700 24px InkScript",
  "700 24px InkGothic",
  "850 24px Montserrat",
  "24px Marker",
];
const ready = document.fonts
  ? Promise.allSettled(faces.map((face) => document.fonts.load(face)))
  : Promise.resolve();
ready.then(() =>
  createRoot(document.getElementById("root")).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  ),
);
