import React, { useEffect, useState, useRef } from "react";
import Lettering from "./LetteringControls.jsx";
import { Check, Palette, X, TextAa, PaintBrush } from "@phosphor-icons/react";
import {
  designs,
  palettes,
  paletteFor,
  designFor,
  drawFlatSwatch,
} from "./looks";
import { lengths, shapes, styleAt, applyStyle, fingers } from "./manicure";

// Let urgent pointer and text input run between groups of texture thumbnails.
// A newer selection cancels an older queued job for the same canvas.
const thumbnails = new Map();
let scheduled = false;
function paintThumbnails() {
  const start = performance.now();
  try {
    for (const [canvas, paint] of thumbnails) {
      thumbnails.delete(canvas);
      if (canvas.isConnected) paint();
      if (performance.now() - start >= 4) break;
    }
  } finally {
    scheduled = thumbnails.size > 0;
    if (scheduled) setTimeout(paintThumbnails, 0);
  }
}
export function Swatch({ look, finish, index = 1, width = 64, height = 88 }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    thumbnails.set(canvas, () =>
      drawFlatSwatch(canvas, look, finish, index, width, height),
    );
    if (!scheduled) {
      scheduled = true;
      setTimeout(paintThumbnails, 0);
    }
    return () => {
      thumbnails.delete(canvas);
    };
  }, [
    look.color,
    look.design,
    look.accent,
    look.letter?.text,
    look.letter?.ink,
    look.letter?.font,
    look.letter?.place,
    look.letter?.size,
    finish,
    index,
    width,
    height,
  ]);
  return <canvas ref={ref} width={width} height={height} aria-hidden="true" />;
}
function Proportion({ title, options, value, onPick }) {
  return (
    <fieldset className="dimension">
      <legend>{title}</legend>
      <div>
        {options.map((o) => (
          <label key={o.id}>
            <input
              type="radio"
              name={title}
              value={o.id}
              checked={value === o.id}
              onChange={() => onPick(o.id)}
            />
            <span>
              {o.outline && (
                <svg
                  width={16}
                  height={23}
                  viewBox="0 0 20 30"
                  aria-hidden="true"
                >
                  <path d={o.outline} />
                </svg>
              )}
              {o.name}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
const groups = ["Classics", "Fine art", "Trends", "Garden", "Charms", "Studio"];
const designGroup = (id) => Math.floor(designs.indexOf(designFor(id)) / 8);
function Designs({ style, finish, onPick, uniform }) {
  const [group, setGroup] = useState(() => designGroup(style.design));
  useEffect(() => {
    setGroup(designGroup(style.design));
  }, [style.design]);
  return (
    <fieldset className="designs">
      <legend className="sr-only">Design</legend>
      <div className="row-head">
        <div className="groups" role="group" aria-label="Design collections">
          {groups.map((name, i) => (
            <button
              key={name}
              aria-pressed={group === i}
              onClick={() => setGroup(i)}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      <div className="pattern-list">
        {designs.slice(group * 8, group * 8 + 8).map((d) => (
          <label className="pattern-choice" key={d.id}>
            <input
              type="radio"
              name="studio-design"
              value={d.id}
              checked={uniform && d.id === style.design}
              onChange={() => onPick({ design: d.id })}
            />
            <span className="pattern-tile">
              <Swatch
                look={{ ...style, letter: null, design: d.id }}
                finish={finish}
              />
              <span>{d.name}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Colors({ style, onPick, uniform }) {
  const [accent, setAccent] = useState(false),
    [custom, setCustom] = useState(false);
  const secondary = accent && style.design !== "solid";
  useEffect(() => {
    if (style.design === "solid") setAccent(false);
  }, [style.design]);
  const value = secondary ? style.accent : style.color;
  const color = value ? paletteFor(value) : null;
  const currentHex = color?.tones[1] || "#fff0e3";
  const [draft, setDraft] = useState(currentHex);
  useEffect(() => setDraft(currentHex), [currentHex]);
  const [shelf, setShelf] = useState(() => {
    try {
      const raw = JSON.parse(localStorage.getItem("profiles.shades"));
      const valid = (values) =>
        Array.isArray(values)
          ? values
              .filter((v) => typeof v === "string" && /^#[a-f0-9]{6}$/i.test(v))
              .slice(0, 6)
          : [];
      return { recent: valid(raw?.recent), favorites: valid(raw?.favorites) };
    } catch {
      return { recent: [], favorites: [] };
    }
  });
  const [temporary, setTemporary] = useState(false);
  function remember(group, hex) {
    const others = shelf[group].filter((item) => item !== hex);
    const next = {
      ...shelf,
      [group]:
        group === "favorites" && others.length < shelf[group].length
          ? others
          : [hex, ...others].slice(0, 6),
    };
    setShelf(next);
    try {
      localStorage.setItem("profiles.shades", JSON.stringify(next));
    } catch {
      setTemporary(true);
    }
  }
  function choose(hex, id = hex) {
    if (hex) remember("recent", hex);
    const next = secondary ? { accent: hex } : { color: id };
    onPick(next);
  }
  const consistent = uniform(secondary ? "accent" : "color");
  const matched =
    consistent &&
    palettes.find(
      (p) =>
        p.id === value || p.tones[1].toLowerCase() === value?.toLowerCase(),
    );
  return (
    <fieldset className="colors">
      <legend className="sr-only">{secondary ? "Accent" : "Color"}</legend>
      <div className="row-head">
        <div className="color-target">
          <button aria-pressed={!secondary} onClick={() => setAccent(false)}>
            Color
          </button>
          {style.design !== "solid" && (
            <button aria-pressed={secondary} onClick={() => setAccent(true)}>
              Accent
            </button>
          )}
        </div>
        <div className="color-name">
          {secondary && value && (
            <button className="auto" onClick={() => choose(null)}>
              Reset accent
            </button>
          )}
          {!consistent ? "Mixed" : matched?.name || color?.name || "Automatic"}
        </div>
      </div>
      <div className="color-list">
        {palettes.map((p) => (
          <label key={p.id} className="color-choice" title={p.name}>
            <input
              type="radio"
              name="studio-color"
              aria-label={p.name}
              checked={matched?.id === p.id}
              onChange={() => choose(p.tones[1], p.id)}
            />
            <span
              className="color-chip"
              style={{ backgroundColor: p.tones[1] }}
            >
              {p.id === matched?.id && <Check weight="bold" size={17} />}
            </span>
          </label>
        ))}
        <button
          className="color-choice"
          aria-expanded={custom}
          aria-label="Custom color"
          title="Choose a custom color"
          onClick={() => setCustom(!custom)}
        >
          <span className="color-chip spectrum">
            {!matched && color ? (
              <span style={{ background: currentHex }} />
            ) : (
              <Palette weight="fill" size={16} />
            )}
          </span>
        </button>
      </div>
      <details className="shade-shelf">
        <summary>My colors</summary>
        <button
          type="button"
          aria-pressed={shelf.favorites.includes(currentHex)}
          onClick={() => remember("favorites", currentHex)}
        >
          {shelf.favorites.includes(currentHex)
            ? "Remove shade"
            : "Save current shade"}
        </button>
        <small>
          {temporary
            ? "Available while editing."
            : "Last six of each on this device."}
        </small>
        {["favorites", "recent"].map((group) => (
          <div key={group}>
            {group === "favorites" ? "Saved" : "Recent"}
            {shelf[group].map((hex) => (
              <button
                type="button"
                key={hex}
                aria-label={group + " " + hex}
                style={{ "--shade": hex }}
                onClick={() =>
                  choose(
                    hex,
                    palettes.find((p) => p.tones[1] === hex)?.id || hex,
                  )
                }
              />
            ))}
          </div>
        ))}
      </details>
      {custom && (
        <div className="custom-color">
          <label title="Pick a custom shade">
            <input
              type="color"
              aria-label="Pick a custom shade"
              value={currentHex}
              onChange={(e) => choose(e.target.value)}
            />
          </label>
          <label>
            Hex
            <input
              type="text"
              spellCheck={false}
              aria-label="Hex color"
              maxLength={7}
              value={draft}
              onChange={(e) => {
                const raw = e.target.value;
                setDraft(raw);
                if (/^#?[0-9a-f]{6}$/i.test(raw))
                  choose("#" + raw.replace("#", ""));
              }}
              onBlur={() => setDraft(currentHex)}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.target.blur();
              }}
            />
          </label>
          <button
            aria-label="Close custom color"
            onClick={() => setCustom(false)}
          >
            <X size={17} />
          </button>
        </div>
      )}
    </fieldset>
  );
}
export function LookControls({ look, finish, onChange, finger }) {
  const [typing, setTyping] = useState(false);
  const style = styleAt(look, finger);
  const hasText = fingers.some((_, i) => styleAt(look, i).letter?.text?.trim());
  const change = (delta) => onChange(applyStyle(look, finger, delta));
  const uniform = (key) =>
    finger !== -1 || look.nails.every((n) => !(key in n));
  return (
    <div className="look-controls">
      <Proportion
        title="Length"
        options={lengths}
        value={look.length}
        onPick={(length) => change({ length })}
      />
      <Proportion
        title="Shape"
        options={shapes}
        value={look.shape}
        onPick={(shape) => change({ shape })}
      />
      <div
        className="tool-picker"
        role="group"
        aria-label="Customization tools"
      >
        <button aria-pressed={!typing} onClick={() => setTyping(false)}>
          <PaintBrush size={17} />
          Designs <span>{designs.length}</span>
        </button>
        <button aria-pressed={typing} onClick={() => setTyping(true)}>
          <TextAa size={20} weight="bold" /> Lettering{" "}
          {hasText && <Check size={14} weight="bold" />}
        </button>
      </div>
      <div hidden={typing}>
        <Designs
          uniform={uniform("design")}
          style={style}
          finish={finish}
          onPick={change}
        />
        <Colors uniform={uniform} style={style} key={finger} onPick={change} />
      </div>
      {typing && (
        <Lettering look={look} style={style} finger={finger} onPick={change} />
      )}
    </div>
  );
}

export function FingerPicker({ finger, look, finish, onSelect }) {
  return (
    <div className="fingers" role="group" aria-label="Choose nails to paint">
      {["All nails", ...fingers].map((name, i) => {
        const n = i - 1,
          s = styleAt(look, n);
        return (
          <button
            key={name}
            aria-label={name}
            title={
              name +
              " · " +
              designFor(s.design).name +
              " · " +
              paletteFor(s.color).name +
              (s.letter?.text ? " · " + s.letter.text : "")
            }
            aria-pressed={finger === n}
            onClick={() => onSelect(n)}
          >
            {n >= 0 && <Swatch look={s} finish={finish} />}
            <span>{name}</span>
          </button>
        );
      })}
    </div>
  );
}
