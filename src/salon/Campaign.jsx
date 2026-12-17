import { MagneticLink } from "./Interactions";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import React, { useEffect, useState, useRef } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "@phosphor-icons/react";
import { Image } from "./Elements";
import useCoverFilm from "./useCoverFilm";
import { presets } from "./presets";
import { useSwipe } from "./gestures";

const chapters = [
  {
    image: "campaign",
    label: "Downtown Fort Myers, FL",
    title: "Beauty,",
    accent: "your way.",
    description:
      "Custom nails, hair, skin and lashes in the heart of downtown Fort Myers.",
    cta: "Book a visit",
    url: "/book",
    secondary: "Design your nails",
    next: "/nail-designer",
    caption: "Fuchsia wave",
    feature: "/nail-designer?look=fuchsia",
  },
  {
    image: "brush",
    label: "The nail studio",
    title: "Nail art,",
    accent: "all yours.",
    description:
      "Start with a manicure from our gallery. Choose a finish, add your initials and bring your idea to an artist.",
    cta: "Design your nails",
    url: "/nail-designer?inspiration=brush",
    secondary: "See the gallery",
    next: "/gallery",
    caption: "Gilded tips",
    feature: "/nail-designer?inspiration=brush",
  },
  {
    image: "chandelier",
    label: "Profiles Downtown",
    title: "Meet the",
    accent: "artists.",
    description:
      "Find the person behind your next look. Meet Randi-Jo and the team on First Street.",
    cta: "Meet our team",
    url: "/team",
    secondary: "Plan a visit",
    next: "/contact",
    caption: "Our story",
    feature: "/about",
  },
];
export function Campaign() {
  const cover = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: cover,
    offset: ["start start", "end start"],
  });
  const shift = useTransform(scrollYProgress, [0, 1], [0, -44]);
  const [index, setIndex] = useState(0);
  const [last, setLast] = useState(null);
  const [ready, setReady] = useState(0);
  const [failed, setFailed] = useState(false);
  const now = chapters[index];
  const frame = useRef(null);
  useEffect(() => {
    const image = frame.current?.querySelector("img");
    if (image?.complete) {
      if (image.naturalWidth) setReady(index);
      else setFailed(true);
    }
  }, [index]);
  const [direction, setDirection] = useState(1);
  const move = (delta) => {
    setDirection(Math.sign(delta));
    setLast(ready);
    setFailed(false);
    setIndex((i) => (i + delta + chapters.length) % chapters.length);
  };
  const swipe = useSwipe(move);
  const film = useCoverFilm(index === 0, () => move(-index));
  const paint = (i, back = false) => (
    <div
      key={i}
      ref={back ? undefined : frame}
      className={
        "cover-image shot-" +
        chapters[i].image +
        (back ? " retiring" : ready === i ? " revealed" : " waiting")
      }
      aria-hidden={back || undefined}
    >
      <Image
        id={chapters[i].image}
        urgent
        sizes="(max-width: 740px) 100vw, 84vw"
        onLoad={() => {
          if (!back) setReady(i);
        }}
        onError={() => {
          if (!back) setFailed(true);
        }}
      />
    </div>
  );
  return (
    <section
      className="cover home-hero"
      ref={cover}
      style={{ "--drift": direction * 1.5 + "%" }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") move(1);
        if (e.key === "ArrowLeft") move(-1);
      }}
      aria-label="Discover Profiles Downtown"
      aria-roledescription="carousel"
      {...swipe}
    >
      <div className="wrap cover-grid">
        <div className="cover-copy" key={index}>
          <div className="overline">{now.label}</div>
          <h1 aria-live="polite">
            <span>{now.title}</span> <em>{now.accent}</em>
            <span className="sr-only">
              {" "}
              Profiles Downtown beauty salon in Fort Myers
            </span>
          </h1>
          <p>{now.description}</p>
          <div className="cover-links">
            <MagneticLink href={now.url} className="cta">
              {now.cta}
              <ArrowUpRight size={18} weight="bold" />
            </MagneticLink>
            <a href={now.next}>
              {now.secondary}
              <ArrowRight size={17} />
            </a>
          </div>
        </div>
        <div className="cover-art">
          <div className="arch">
            {last !== null &&
              last !== index &&
              ready !== index &&
              paint(last, true)}
            {paint(index)}
            {film.video}
            {failed && <span role="status">Photo unavailable</span>}
          </div>
          <svg className="orbit" viewBox="0 0 120 120" aria-hidden="true">
            <defs>
              <path
                id="circle-type"
                d="M60 60m-44 0a44 44 0 1 1 88 0a44 44 0 1 1 -88 0"
              />
            </defs>
            <text>
              <textPath href="#circle-type" textLength="275">
                PROFILES DOWNTOWN ✦ FORT MYERS ✦{" "}
              </textPath>
            </text>
            <path
              fill="currentColor"
              d="M60 25Q62 58 88 60Q62 62 60 95Q58 62 32 60Q58 58 60 25M81 34Q82 44 91 45Q82 46 81 56Q80 46 71 45Q80 44 81 34"
            />
          </svg>
          <motion.a
            className="snapshot"
            style={{ y: reduce ? 0 : shift, rotate: -8 }}
            key={now.feature}
            href={now.feature}
          >
            <img
              alt=""
              src={"/salon/" + ["fuchsia", "brush", "window"][index] + ".webp"}
            />
            <span>
              {now.caption} <ArrowUpRight size={16} />
            </span>
          </motion.a>
        </div>
        <div className="scene-controls">
          <button
            className="round"
            aria-label="Previous salon photo"
            onClick={() => move(-1)}
          >
            <ArrowLeft size={18} />
          </button>
          <button
            className="round"
            aria-label="Next salon photo"
            onClick={() => move(1)}
          >
            <ArrowRight size={18} />
          </button>
          {film.control}
          <div className="filmstrip">
            {chapters.map((c, i) => (
              <button
                type="button"
                key={c.image}
                aria-label={"Show " + c.caption}
                aria-pressed={i === index}
                onClick={() => {
                  if (i !== index) move(i - index);
                }}
              >
                <img src={"/salon/" + c.image + "-sm.webp"} alt="" />
              </button>
            ))}
          </div>
          <span className="counter">0{index + 1}</span>
          <span className="bar">
            <i style={{ transform: "translateX(" + index * 100 + "%)" }} />
          </span>
          <span className="counter total">03</span>
        </div>
      </div>
    </section>
  );
}
export function TryOn() {
  const [choice, setChoice] = useState("fuchsia");
  const keys = Object.keys(presets);
  const preview = useRef(null);
  const swipe = useSwipe((d) =>
    setChoice(
      (old) => keys[(keys.indexOf(old) + d + keys.length) % keys.length],
    ),
  );
  useEffect(() => {
    if (preview.current?.complete) preview.current.classList.add("ready");
  }, [choice]);
  return (
    <section
      className="wrap fitting"
      aria-label="Try a manicure"
      data-reveal=""
    >
      <div className="fitting-photo" {...swipe}>
        <img
          src={"/salon/" + choice + ".webp"}
          width="960"
          height="800"
          loading="lazy"
          ref={preview}
          key={choice}
          alt={presets[choice].name + " manicure preview"}
          onLoad={(e) => e.currentTarget.classList.add("ready")}
        />
        <div className="plate-caption" aria-live="polite">
          {presets[choice].name}{" "}
          <span>
            {" "}
            / {presets[choice].length} {presets[choice].shape}
          </span>
        </div>
      </div>
      <div className="fitting-copy">
        <div className="overline">Interactive nail designer</div>
        <h2 className="display">
          Make it <em>yours.</em>
        </h2>
        <p>
          Try a look on the hand, then make it your own with 48 designs, custom
          colors and lettering.
        </p>
        <div
          className="mini-collection"
          role="group"
          aria-label="Sample nail designs"
        >
          {keys.map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={choice === k}
              onClick={() => setChoice(k)}
            >
              <img
                alt=""
                width="94"
                height="76"
                loading="lazy"
                src={"/salon/" + k + "-detail.webp"}
              />
              <span>{presets[k].name}</span>
            </button>
          ))}
        </div>
        <a className="cta" href={"/nail-designer?look=" + choice}>
          Customize this look <ArrowRight size={18} />
        </a>
      </div>
    </section>
  );
}
