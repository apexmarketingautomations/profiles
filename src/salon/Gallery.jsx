import { categories, feedUrl, mediaKind, mediaUrl } from "./galleryMedia";
import { profiles, contact } from "./data";
import { useSwipe } from "./gestures";
import { motion } from "motion/react";
import {
  Heart,
  Play,
  InstagramLogo,
  FacebookLogo,
  UploadSimple,
} from "@phosphor-icons/react";
import { fluid } from "./Interactions";
import { savedIds, galleryItems } from "./collection";
import React, { useState, useEffect } from "react";
import { ArrowLeft, ArrowRight, ArrowsOutSimple } from "@phosphor-icons/react";
import { Dialog, Image, BookLink, TextLink, DesignerLink } from "./Elements";

const originals = [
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
    [selected, setSelected] = useState(null);
  const [uploads, setUploads] = useState([]);
  const [offline, warn] = useState(false);
  const collection = [...uploads, ...originals];
  const full = mode === "gallery",
    home = mode === "home";
  const key = "profiles.gallery.favorites";
  const [saved, setSaved] = useState([]);
  const [temporary, setTemporary] = useState(false);
  useEffect(() => {
    let active = true;
    function readSaved(media) {
      try {
        const raw = localStorage.getItem(key);
        if (!active) return;
        setSaved(savedIds(raw, [...media, ...originals]));
      } catch {
        setTemporary(true);
      }
    }
    async function refresh() {
      try {
        const result = await fetch(feedUrl, {
          credentials: "omit",
          cache: "no-store",
          redirect: "error",
        });
        if (!result.ok) throw Error();
        const data = await result.json();
        const media = data.items.map(({ id, title, mime, category }) => [
          id,
          category,
          title,
          null,
          mime,
        ]);
        if (!active) return;
        setUploads(media);
        warn(false);
        readSaved(media);
      } catch {
        if (active && full) warn(true);
      }
    }
    readSaved([]);
    refresh();
    window.addEventListener("pageshow", refresh);
    return () => {
      active = false;
      window.removeEventListener("pageshow", refresh);
    };
  }, [full]);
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
  const items = galleryItems(
    full ? collection : originals,
    mode,
    filter,
    saved,
  );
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
  const index = items.findIndex((item) => item[0] === selected);
  const current = items[index];
  const video = mediaKind(current?.[4]) === "video";
  const change = (dir) => {
    if (items.length)
      setSelected(items[(index + dir + items.length) % items.length][0]);
  };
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
          {[
            "All",
            ...categories.filter((cat) =>
              collection.some((item) => item[1] === cat),
            ),
            ...(uploads.some((item) => mediaKind(item[4]) === "video")
              ? ["Videos"]
              : []),
            "Saved",
          ].map((n) => (
            <button
              key={n}
              aria-pressed={filter === n}
              onClick={() => setFilter(n)}
            >
              {n}
              {n === "Saved" ? " (" + saved.length + ")" : ""}
            </button>
          ))}
        </div>
      )}
      {full && (
        <div className="gallery-tools">
          <a href={contact.instagram} target="_blank" rel="noopener noreferrer">
            <InstagramLogo size={19} />
            Instagram
          </a>
          <a href={contact.facebook} target="_blank" rel="noopener noreferrer">
            <FacebookLogo size={19} weight="fill" />
            Facebook
          </a>
          <a href="/back-office/?gallery=1" target="_top" rel="nofollow">
            <UploadSimple size={18} weight="bold" />
            Staff · Upload photos &amp; videos
          </a>
        </div>
      )}
      {full && offline && (
        <p role="status">
          The latest uploads couldn’t load. You can still browse the original
          collection.
        </p>
      )}
      {full && filter === "Saved" && (
        <p role="status">
          {items.length
            ? "Your favorite looks."
            : "Tap the heart on a photo or video to keep it here."}{" "}
          {temporary
            ? "Available until you leave this page."
            : "Saved on this device."}
        </p>
      )}
      <div className="photo-grid">
        {items.map(([id, cat, title, , mime], i) => (
          <motion.div
            className="print"
            layout="position"
            transition={fluid}
            key={id}
          >
            <button
              type="button"
              onClick={() => setSelected(id)}
              aria-haspopup="dialog"
              aria-label={
                (mediaKind(mime) === "video" ? "Play " : "Enlarge ") + title
              }
            >
              <div className={"photo-frame shot-" + id}>
                {mime ? (
                  <img
                    src={mediaUrl(id, true)}
                    alt={title}
                    loading={i < 4 ? "eager" : "lazy"}
                    decoding="async"
                  />
                ) : (
                  <Image
                    id={id}
                    urgent={full && i === 0}
                    sizes="(max-width:700px) 45vw, 32vw"
                  />
                )}
                <span>
                  {mediaKind(mime) === "video" ? (
                    <Play size={20} weight="fill" />
                  ) : (
                    <ArrowsOutSimple size={18} />
                  )}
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
          onClose={() => setSelected(null)}
          onKeyDown={(e) => {
            if (e.target.tagName === "VIDEO") return;
            if (e.key === "ArrowRight") change(1);
            if (e.key === "ArrowLeft") change(-1);
          }}
        >
          <div className="large-photo" {...(video ? {} : swipe)}>
            {video ? (
              <video
                key={current[0]}
                aria-label={current[2]}
                controls
                playsInline
                autoPlay
                muted
                poster={mediaUrl(current[0], true)}
                src={mediaUrl(current[0])}
              />
            ) : current[4] ? (
              <img
                key={current[0]}
                src={mediaUrl(current[0])}
                alt={current[2]}
              />
            ) : (
              <Image
                key={current[0]}
                id={current[0]}
                sizes="(max-width: 740px) 100vw, 740px"
                urgent
              />
            )}
            <button
              className="round prev"
              onClick={() => change(-1)}
              aria-label="Previous item"
            >
              <ArrowLeft size={21} />
            </button>
            <button
              className="round next"
              onClick={() => change(1)}
              aria-label="Next item"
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
            {current[4] ? (
              current[1] === "Team" ? (
                <TextLink href="/team/">Meet the team</TextLink>
              ) : current[1] === "Salon" ? (
                <TextLink href="/contact/">Visit the salon</TextLink>
              ) : (
                <BookLink href={"/book/?service=" + current[1].toLowerCase()}>
                  Book {current[1].toLowerCase()}
                </BookLink>
              )
            ) : current[1] === "Team" ? (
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
