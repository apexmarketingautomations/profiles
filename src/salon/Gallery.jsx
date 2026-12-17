import { profiles } from "./data";
import { useSwipe } from "./gestures";
import { motion } from "motion/react";
import { Heart } from "@phosphor-icons/react";
import { fluid } from "./Interactions";
import { savedIds, galleryItems } from "./collection";
import React, { useState, useEffect } from "react";
import { ArrowLeft, ArrowRight, ArrowsOutSimple } from "@phosphor-icons/react";
import { Dialog, Image, BookLink, TextLink, DesignerLink } from "./Elements";

const collection = [
  ["marble", "Nails", "Champagne swirls"],
  ["hair", "Hair", "Soft layers"],
  ["brush", "Nails", "Gilded brushstrokes"],
  ["lashes", "Lashes", "Lash extensions"],
  ["nails", "Nails", "Neon confetti"],
  ["maple", "Nails", "Copper leaf"],
  ["chandelier", "Salon", "Under the chandelier"],
  ["polka", "Nails", "Bronze dots"],
  ["pumpkin", "Nails", "Pumpkin spice"],
  ["window", "Salon", "On First Street"],
  ...profiles.map((p) => [p.photo, "Team", p.name, p.id]),
  ["salon", "Salon", "A welcome from Randi-Jo"],
];
export default function Gallery({ mode = "gallery" }) {
  const [filter, setFilter] = useState("All"),
    [index, setIndex] = useState(null);
  const full = mode === "gallery",
    home = mode === "home";
  const key = "profiles.gallery.favorites";
  const [saved, setSaved] = useState([]);
  const [temporary, setTemporary] = useState(false);
  useEffect(() => {
    try {
      setSaved(savedIds(localStorage.getItem(key), collection));
    } catch {
      setTemporary(true);
    }
  }, []);
  function toggle(id) {
    const next = saved.includes(id)
      ? saved.filter((item) => item !== id)
      : [...saved, id];
    setSaved(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      setTemporary(true);
    }
  }
  const items = galleryItems(collection, mode, filter, saved);
  function heart(id, title) {
    const active = saved.includes(id);
    return (
      <motion.button
        type="button"
        whileTap={{ scale: 0.87 }}
        className="collect"
        aria-label={"Save " + title}
        aria-pressed={active}
        onClick={() => toggle(id)}
      >
        <Heart size={20} weight={active ? "fill" : "regular"} />
      </motion.button>
    );
  }
  const current = items[index];
  const change = (dir) =>
    setIndex((i) => (i + dir + items.length) % items.length);
  const swipe = useSwipe(change);
  return (
    <section
      className={"wrap portfolio section-space " + (full ? "gallery-page" : "")}
      aria-labelledby="portfolio-title"
    >
      <div className="section-head">
        {full ? (
          <h1 className="display" id="portfolio-title">
            Our <em>work.</em>
          </h1>
        ) : (
          <h2 className="display" id="portfolio-title">
            {home ? "Our " : "Nail "}
            <em>{home ? "work." : "inspiration."}</em>
          </h2>
        )}
        {full ? (
          <DesignerLink />
        ) : (
          <TextLink href="/gallery">View gallery</TextLink>
        )}
      </div>
      {full && (
        <div className="filters" role="group" aria-label="Gallery filters">
          {["All", "Nails", "Hair", "Lashes", "Salon", "Team", "Saved"].map(
            (n) => (
              <button
                key={n}
                aria-pressed={filter === n}
                onClick={() => setFilter(n)}
              >
                {n}
                {n === "Saved" ? " (" + saved.length + ")" : ""}
              </button>
            ),
          )}
        </div>
      )}
      {full && filter === "Saved" && (
        <p role="status">
          {items.length
            ? "Your favorite photos."
            : "Tap the heart on a photo to keep it here."}{" "}
          {temporary
            ? "Available until you leave this page."
            : "Saved on this device."}
        </p>
      )}
      <div className="photo-grid">
        {items.map(([id, cat, title], i) => (
          <motion.div
            className="print"
            layout="position"
            transition={fluid}
            key={id}
          >
            <button
              type="button"
              onClick={() => setIndex(i)}
              aria-haspopup="dialog"
              aria-label={"Enlarge " + title}
            >
              <div className={"photo-frame shot-" + id}>
                <Image
                  id={id}
                  urgent={full && i === 0}
                  sizes="(max-width:700px) 45vw, 32vw"
                />
                <span>
                  <ArrowsOutSimple size={18} />
                </span>
              </div>
              <span className="shot-title">{title}</span>
            </button>
            {heart(id, title)}
          </motion.div>
        ))}
      </div>
      {current && (
        <Dialog
          label="Gallery viewer"
          extra="viewer"
          onClose={() => setIndex(null)}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") change(1);
            if (e.key === "ArrowLeft") change(-1);
          }}
        >
          <div className="large-photo" {...swipe}>
            <Image
              key={current[0]}
              id={current[0]}
              sizes="(max-width: 740px) 100vw, 740px"
              urgent
            />
            <button
              className="round prev"
              onClick={() => change(-1)}
              aria-label="Previous photo"
            >
              <ArrowLeft size={21} />
            </button>
            <button
              className="round next"
              onClick={() => change(1)}
              aria-label="Next photo"
            >
              <ArrowRight size={21} />
            </button>
          </div>
          <div className="light-caption">
            <div aria-live="polite">
              <small>
                {current[1]} &nbsp; {index + 1} / {items.length}
              </small>
              <h2>{current[2]}</h2>
            </div>
            {current[1] === "Team" ? (
              <TextLink href={"/team/" + current[3]}>
                Meet {current[2]}
              </TextLink>
            ) : current[1] === "Nails" ? (
              <DesignerLink
                className="cta"
                href={"/nail-designer?inspiration=" + current[0]}
              >
                Use as inspiration
              </DesignerLink>
            ) : current[1] === "Hair" ? (
              <DesignerLink href="/hair-designer?cut=11">
                Try a layered look
              </DesignerLink>
            ) : current[1] === "Salon" ? (
              <TextLink href="/contact">Visit the salon</TextLink>
            ) : (
              <BookLink href={"/book?service=" + current[1].toLowerCase()}>
                Book {current[1].toLowerCase()}
              </BookLink>
            )}
          </div>
        </Dialog>
      )}
    </section>
  );
}
