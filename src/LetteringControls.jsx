import React from "react";
import { Check, X } from "@phosphor-icons/react";
import {
  characters,
  fonts,
  inks,
  letterDefault,
  normalizeLetter,
} from "./lettering.js";
import { fingers } from "./manicure";

function Options({ title, choices, value, onChange }) {
  return (
    <div className="type-line">
      <span>{title}</span>
      <div className="type-options" role="group" aria-label={title}>
        {choices.map(([id, label]) => (
          <button
            key={id}
            aria-pressed={id === value}
            onClick={() => onChange(id)}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function Lettering({ style, look, finger, onPick }) {
  const all = finger === -1;
  const custom = all && look.nails.some((n) => n.letter !== undefined);
  const active = style.letter ?? {
    ...letterDefault,
    mode: all ? "spread" : "repeat",
  };
  const split = all && active.mode === "spread";
  const max = split ? 4 : 8;
  const n = characters(active.text).length;
  const update = (delta) =>
    onPick({ letter: normalizeLetter({ ...active, ...delta }) });
  const scope = all ? "All nails" : fingers[finger] + " only";
  const name = inks.find(([, hex]) => hex === active.ink)?.[0] || active.ink;
  const label = split
    ? "One letter per nail"
    : all
      ? "Repeat on all four nails"
      : "Text for " + fingers[finger].toLowerCase();
  return (
    <section aria-label="Lettering options" className="inscription">
      <div className="type-top">
        <label htmlFor="nail-text">{label}</label>
        <span>{scope}</span>
      </div>
      <div className="type-field">
        <input
          id="nail-text"
          type="text"
          aria-label="Nail lettering"
          value={active.text}
          autoComplete="off"
          spellCheck="false"
          placeholder={
            custom
              ? "Replace individual lettering"
              : split
                ? "Type up to 4 letters"
                : "Initials or a short word"
          }
          onChange={(e) => update({ text: e.target.value })}
          aria-describedby="type-counter"
        />
        <span id="type-counter">
          {n} / {max}
        </span>
        {(custom || active.text) && (
          <button
            title="Clear lettering"
            aria-label="Clear lettering"
            onClick={() => onPick({ letter: null })}
          >
            <X size={16} />
          </button>
        )}
      </div>
      {all && (
        <div className="type-layout" role="group" aria-label="Text layout">
          <button
            aria-pressed={split}
            disabled={n > 4}
            onClick={() => update({ mode: "spread" })}
          >
            Across nails
          </button>
          <button
            aria-pressed={!split}
            onClick={() => update({ mode: "repeat" })}
          >
            Repeat word
          </button>
          {n > 4 && (
            <small>Use 4 letters or fewer to spread across nails.</small>
          )}
        </div>
      )}
      <div className="type-fonts" role="group" aria-label="Lettering font">
        {Object.entries(fonts).map(([id, [name, font]]) => (
          <button
            key={id}
            aria-label={name}
            aria-pressed={id === active.font}
            onClick={() => update({ font: id })}
          >
            <span
              aria-hidden="true"
              className="font-specimen"
              style={{ font: font.replace("100px", "25px") }}
            />
            {name}
          </button>
        ))}
      </div>
      <div className="type-hues">
        <span>Ink</span>
        <div role="group" aria-label="Ink colors">
          {inks.map(([name, hex]) => (
            <button
              key={name}
              className={"ink-sample " + name.toLowerCase()}
              aria-pressed={active.ink === hex}
              title={name}
              aria-label={name + " ink"}
              style={{ backgroundColor: hex }}
              onClick={() => update({ ink: hex })}
            >
              {hex === active.ink && <Check size={14} weight="bold" />}
            </button>
          ))}
          <label className="ink-sample spectrum" title="Custom ink color">
            <input
              type="color"
              aria-label="Custom ink color"
              value={active.ink}
              onChange={(e) => update({ ink: e.target.value })}
            />
          </label>
        </div>
        <span className="ink-name">{name}</span>
      </div>
      <Options
        title="Size"
        choices={[
          ["small", "Small"],
          ["medium", "Medium"],
          ["large", "Large"],
        ]}
        value={active.size}
        onChange={(size) => update({ size })}
      />
      <Options
        title="Position"
        choices={[
          ["base", "Base"],
          ["center", "Center"],
          ["tip", "Tip"],
        ]}
        value={active.place}
        onChange={(place) => update({ place })}
      />
    </section>
  );
}
