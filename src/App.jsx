import { Header } from "./salon/Elements";
import { DesignBooking, defaultPreferences } from "./salon/DesignBooking";
import { presets, references } from "./salon/presets";
import Reference from "./salon/Reference";
import { Inspect, useRevisions } from "./Inspect";
import {
  CalendarBlank,
  ArrowCounterClockwise,
  ArrowClockwise,
  ArrowsOutSimple,
  SquaresFour,
} from "@phosphor-icons/react";
import { inkDescription } from "./lettering.js";
import React, { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Heart,
  List,
  X,
} from "@phosphor-icons/react";
import {
  designs,
  palettes,
  initialLooks,
  paletteFor,
  designFor,
} from "./looks";
import {
  fingers,
  styleAt,
  normalizeLook,
  sameLook,
  lengthOf,
  shapeOf,
  mixed,
} from "./manicure";
import { LookControls, FingerPicker } from "./LookControls";
import { asset } from "./assets";
import Photo from "./Photo";

const savedKey = "profiles.finish-looks.v1";
const site = "";
const booking = "/book";
const finishes = [
  {
    id: "chrome",
    name: "Chrome",
    service: "Manicures",
    action: "Explore manicures",
    guidance:
      "Ask your artist about chrome over a gel base. The base shade affects the final reflection.",
  },
  {
    id: "glitter",
    name: "Glitter",
    service: "Manicures",
    action: "Explore manicures",
    guidance:
      "Choose a sheer shimmer or a full coat of glitter. Your artist can help you pick a base shade and coverage.",
  },
  {
    id: "matte",
    name: "Matte",
    service: "Manicures",
    action: "Explore manicures",
    guidance:
      "Show your artist the length, shape and colors you picked and ask about a matte top coat.",
  },
  {
    id: "art",
    name: "Nail art",
    service: "Custom nail art",
    action: "Explore nail art",
    guidance:
      "Tell your artist how many nails you’d like decorated so they can plan time for the detail.",
  },
];
const tones = {
  Porcelain: "#f1c6ad",
  Honey: "#d69a73",
  Caramel: "#a9603e",
  Cocoa: "#693729",
};
const examples = [
  [
    "painted",
    "Pink and coral nail art with glitter accents",
    "Color & sparkle",
  ],
  ["marble", "Marbled nail art with fine metallic accents", "Marble swirls"],
  [
    "brush",
    "Warm-toned manicure with expressive painted brushstrokes",
    "Brushstroke art",
  ],
];
const links = [
  ["Services", "/services"],
  ["Our work", "/gallery"],
  ["Our team", "/team"],
  ["Visit", "/contact"],
];
function readSavedLooks() {
  try {
    const raw = JSON.parse(localStorage.getItem(savedKey)) || {},
      result = {};
    for (const { id } of finishes) {
      const item = normalizeLook(raw[id]);
      if (item)
        result[id] = {
          ...item,
          reference: Object.hasOwn(references, raw[id].reference)
            ? raw[id].reference
            : "",
        };
    }
    return result;
  } catch {
    return {};
  }
}
function readTone() {
  try {
    const saved = localStorage.getItem("profiles.hand-tone");
    if (Object.hasOwn(tones, saved)) return saved;
  } catch {}
  return "Caramel";
}
function Overlay({ onClose, titleId, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    const previous = document.activeElement;
    dialog.showModal();
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = before;
      previous?.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      className="sheet"
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) {
          const rect = ref.current.getBoundingClientRect();
          if (
            e.clientX < rect.left ||
            e.clientX > rect.right ||
            e.clientY < rect.top ||
            e.clientY > rect.bottom
          )
            onClose();
        }
      }}
    >
      <button
        autoFocus
        className="icon close"
        aria-label="Close dialog"
        onClick={onClose}
      >
        <X size={22} />
      </button>
      {children}
    </dialog>
  );
}

function Preview({
  saved,
  reset,
  look,
  finish,
  tone,
  onToneChange,
  finger,
  onSelect,
  onClear,
  reference,
  removeReference,
  tools,
}) {
  const [comparison, setComparison] = useState("");
  const [split, setSplit] = useState(50);
  const compare =
    comparison === "natural" || saved[comparison] ? comparison : "";
  const custom = mixed(look);
  return (
    <div className="preview">
      <div className="visual" style={{ "--split": split + "%" }}>
        <Photo
          look={look}
          finish={finish.id}
          tone={tone}
          onFinger={onSelect}
          compare={compare}
          comparisonLook={saved[compare]}
        />
        {compare && (
          <div className="split-zone">
            <span aria-hidden="true">↔</span>
            <input
              type="range"
              min="0"
              max="100"
              aria-label="Reveal comparison on left"
              value={split}
              onChange={(e) => setSplit(Number(e.target.value))}
            />
          </div>
        )}
        {tools}
      </div>
      <div className="preview-foot">
        <fieldset className="tone-picker">
          <legend>Skin tone</legend>
          {Object.entries(tones).map(([name, color]) => (
            <label key={name} title={name}>
              <input
                type="radio"
                name="hand-skin-tone"
                aria-label={name}
                checked={tone === name}
                onChange={() => onToneChange(name)}
              />
              <span style={{ backgroundColor: color }} />
            </label>
          ))}
        </fieldset>
        <span className="preview-help" role="status">
          {custom ? (
            <button className="restore clear-nails" onClick={onClear}>
              Reset individual nails
            </button>
          ) : finger < 0 ? (
            "Tap a nail to customize"
          ) : (
            "Editing " + fingers[finger].toLowerCase() + " only"
          )}
        </span>
      </div>
      <FingerPicker
        finger={finger}
        look={look}
        finish={finish.id}
        onSelect={onSelect}
      />
      <div className="compare-controls">
        <label>
          Compare{" "}
          <select
            aria-label="Compare manicure with"
            value={compare}
            onChange={(e) => {
              setComparison(e.target.value);
              setSplit(50);
            }}
          >
            <option value="">Off</option>
            <option value="natural">Original photo</option>
            {finishes
              .filter((f) => saved[f.id])
              .map((f) => (
                <option key={f.id} value={f.id}>
                  Saved {f.name}
                </option>
              ))}
          </select>
        </label>
        {compare ? (
          <button onClick={() => setComparison("")}>Done</button>
        ) : (
          <button onClick={reset}>Reset look</button>
        )}
      </div>
      {compare && (
        <div className="compare-guide">
          Drag to compare · Your current look is on the right.
        </div>
      )}
      <Reference id={reference} onRemove={removeReference} />
    </div>
  );
}

function LookSummary({ look, finish }) {
  const customInk = look.nails.some((n) => n.letter !== undefined);
  const detail = (i) => {
    const style = styleAt(look, i);
    return [
      designFor(style.design).name,
      paletteFor(style.color).name,
      style.design !== "solid" && style.accent
        ? paletteFor(style.accent)?.name
        : null,
      customInk && inkDescription(style.letter),
    ]
      .filter(Boolean)
      .join(" · ");
  };
  return (
    <div className="chosen-look">
      {lengthOf(look).name} · {shapeOf(look).name} · {finish.name}
      {mixed(look) ? (
        <dl>
          {fingers.map((n, i) => (
            <div key={n}>
              <dt>{n}</dt>
              <dd>{detail(i)}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <div>{detail(-1)}</div>
      )}
      {!customInk && look.letter?.text.trim() && (
        <div className="ink-line">{inkDescription(look.letter, true)}</div>
      )}
    </div>
  );
}

function initialDesign(embedded, saved) {
  if (!embedded)
    return {
      look: saved.glitter || normalizeLook(initialLooks.glitter),
      selected: 1,
    };
  const params = new URLSearchParams(location.search);
  const key = params.get("look");
  const shot = params.get("inspiration");
  if (Object.hasOwn(references, shot)) {
    return {
      look: normalizeLook(references[shot]),
      selected: 3,
      reference: shot,
    };
  }
  if (!Object.hasOwn(presets, key)) {
    try {
      const last = JSON.parse(sessionStorage.getItem("profiles.draft"));
      const look = normalizeLook(last?.look);
      if (look && Number.isInteger(last.selected) && finishes[last.selected])
        return {
          look,
          selected: last.selected,
          reference: Object.hasOwn(references, last.reference)
            ? last.reference
            : "",
        };
    } catch {}
  }
  const chosen = Object.hasOwn(presets, key) ? presets[key] : presets.fuchsia;
  return {
    look: normalizeLook(chosen),
    selected: finishes.findIndex((f) => f.id === chosen.finish),
  };
}
export function App({ embedded = false }) {
  const [saved, setSaved] = useState(readSavedLooks);
  const [draft] = useState(() => initialDesign(embedded, saved));
  const [look, setLook] = useState(draft.look);
  const [preferences, setPreferences] = useState(() => ({
    ...defaultPreferences(),
    reference: draft.reference || "",
  }));
  useEffect(() => {
    if (!embedded) return;
    // Preserve the edited draft on refresh after entering from a gallery or preset.
    const url = new URL(location.href);
    if (url.searchParams.has("look") || url.searchParams.has("inspiration")) {
      url.searchParams.delete("look");
      url.searchParams.delete("inspiration");
      history.replaceState(history.state, "", url.href);
    }
  }, [embedded]);
  const [detail, setDetail] = useState(null);
  function inspect() {
    const c = editor.current?.querySelector(
      '.close-up canvas[aria-hidden="false"]',
    );
    if (!c) {
      setWarning(
        editor.current?.querySelector(".close-up[data-failed]")
          ? "Refresh the preview to restore your manicure."
          : "Wait for your manicure to load before zooming.",
      );
      return;
    }
    setDetail({
      url: c.toDataURL("image/jpeg", 0.98),
      label: c.getAttribute("aria-label"),
    });
    setOverlay("detail");
  }
  const [bookingCanvas, setBookingCanvas] = useState(null);
  const editor = useRef(null);
  function bookDesign() {
    const canvas = editor.current?.querySelector(
      '.close-up canvas[aria-hidden="false"]',
    );
    if (!canvas) {
      setWarning(
        editor.current?.querySelector(".close-up[data-failed]")
          ? "Refresh the preview to restore your manicure."
          : "Wait for your manicure to load before booking.",
      );
      return;
    }
    setBookingCanvas(canvas);
    setOverlay("booking");
    setWarning("");
  }
  useEffect(() => {
    if (!embedded) return;
    function attach(event) {
      if (
        !editor.current?.querySelector('.close-up canvas[aria-hidden="false"]')
      )
        return;
      event.preventDefault();
      const { artist, service, date, time } = event.detail;
      if (service || artist)
        setPreferences((v) => ({
          ...v,
          artist,
          service: service || v.service,
          fromChat: event.detail.fromChat,
          followUp: event.detail.followUp,
          date,
          time,
        }));
      bookDesign();
    }
    window.addEventListener("profiles-book-look", attach);
    return () => window.removeEventListener("profiles-book-look", attach);
  }, [embedded]);
  const [finger, setFinger] = useState(-1);
  const [selected, setSelected] = useState(draft.selected);
  useEffect(() => {
    if (embedded)
      try {
        sessionStorage.setItem(
          "profiles.draft",
          JSON.stringify({ look, selected, reference: preferences.reference }),
        );
      } catch {}
  }, [embedded, look, selected, preferences.reference]);
  const [tone, setTone] = useState(readTone);
  const [overlay, setOverlay] = useState("");
  const [warning, setWarning] = useState("");
  const tabs = useRef([]);
  const finish = finishes[selected];
  const [recent, setRecent] = useState([]);
  useEffect(() => {
    // Group rapid color-picker edits into one restorable look.
    const timer = setTimeout(() => {
      const current = {
        look,
        selected,
        tone,
        reference: preferences.reference,
      };
      setRecent((items) =>
        [
          current,
          ...items.filter(
            (item) =>
              item.selected !== selected ||
              item.tone !== tone ||
              item.reference !== current.reference ||
              !sameLook(item.look, look),
          ),
        ].slice(0, 5),
      );
    }, 650);
    return () => clearTimeout(timer);
  }, [look, selected, tone, preferences.reference]);
  const chosen = saved[finish.id];
  const isSaved =
    sameLook(chosen, look) &&
    (chosen?.reference || "") === preferences.reference;
  const close = () => setOverlay("");
  function changeTone(value) {
    setTone(value);
    try {
      localStorage.setItem("profiles.hand-tone", value);
    } catch {}
  }
  function applyRevision(item) {
    setLook(item.look);
    setSelected(item.selected);
    if (item.tone) changeTone(item.tone);
    setPreferences((v) => ({ ...v, reference: item.reference || "" }));
    setFinger(-1);
    setWarning("");
  }
  const { undo, redo } = useRevisions(
    { look, selected, tone, reference: preferences.reference },
    applyRevision,
  );
  useEffect(() => {
    if (!embedded) return;
    function read(event) {
      const match = Object.values(presets).find(
        (p) => p.finish === finish.id && sameLook(normalizeLook(p), look),
      );
      event.detail.studio = {
        tone,
        summary: [
          lengthOf(look).name,
          shapeOf(look).name,
          mixed(look) ? "mixed colors" : paletteFor(look.color)?.name,
          finish.name,
        ].join(" · "),
        tip: finish.guidance,
        selection: {
          service: preferences.service,
          artist: preferences.artist,
          look: match
            ? Object.keys(presets).find((key) => presets[key] === match)
            : "",
        },
      };
    }
    function apply(event) {
      const { key } = event.detail;
      if (!Object.hasOwn(presets, key)) return;
      const preset = presets[key];
      applyRevision({
        look: normalizeLook(preset),
        selected: finishes.findIndex((f) => f.id === preset.finish),
      });
      event.preventDefault();
    }
    window.addEventListener("profiles-studio-read", read);
    window.addEventListener("profiles-studio-try", apply);
    return () => {
      window.removeEventListener("profiles-studio-read", read);
      window.removeEventListener("profiles-studio-try", apply);
    };
  }, [embedded, look, finish, preferences, tone]);
  function toggleSave() {
    const next = { ...saved };
    if (isSaved) delete next[finish.id];
    else next[finish.id] = { ...look, reference: preferences.reference };
    setSaved(next);
    try {
      localStorage.setItem(savedKey, JSON.stringify(next));
      setWarning(
        isSaved
          ? "Removed from this device."
          : "Saved on this device. One look per finish.",
      );
    } catch {
      setWarning("Saved looks are available in this tab only.");
    }
  }
  function selectFinish(index) {
    setSelected(index);
    setWarning("");
  }
  function handleKey(e) {
    let index;
    if (e.key === "ArrowLeft")
      index = (selected + finishes.length - 1) % finishes.length;
    else if (e.key === "ArrowRight") index = (selected + 1) % finishes.length;
    else if (e.key === "Home") index = 0;
    else if (e.key === "End") index = finishes.length - 1;
    else return;
    e.preventDefault();
    selectFinish(index);
    tabs.current[index].focus();
  }
  return (
    <>
      {embedded ? (
        <Header path="/nail-designer" onDesign={bookDesign} />
      ) : (
        <header>
          <div className="header-inner">
            <a className="brand" href={site}>
              <span>Profiles </span>
              <small>Downtown</small>
              <span className="sr-only"> home</span>
            </a>
            <nav className="links">
              {links.map(([text, url]) => (
                <a key={url} href={site + url}>
                  {text}
                </a>
              ))}
            </nav>
            <div className="header-actions">
              <a
                href={booking}
                className="button book"
                target="_blank"
                rel="noreferrer"
              >
                Book now <ArrowUpRight weight="bold" />
              </a>
              <button
                className="icon menu"
                aria-label="Open navigation"
                aria-haspopup="dialog"
                onClick={() => setOverlay("menu")}
              >
                <List weight="bold" size={21} />
              </button>
            </div>
          </div>
        </header>
      )}
      <main ref={editor} id="main" tabIndex={-1} className="designer">
        <h1>
          Find your <em>finish.</em>
        </h1>
        <Preview
          saved={saved}
          reset={() => applyRevision(draft)}
          tools={
            <div className="photo-tools" role="group" aria-label="Design tools">
              {embedded && (
                <button onClick={() => setOverlay("looks")}>
                  <SquaresFour /> Looks
                </button>
              )}
              <button
                title="Undo"
                aria-label="Undo edit"
                disabled={!undo}
                onClick={undo}
              >
                <ArrowCounterClockwise />
              </button>
              <button
                title="Redo"
                aria-label="Redo edit"
                disabled={!redo}
                onClick={redo}
              >
                <ArrowClockwise />
              </button>
              <button
                title="View close-up"
                aria-label="View close-up"
                onClick={inspect}
              >
                <ArrowsOutSimple />
              </button>
            </div>
          }
          finish={finish}
          look={look}
          tone={tone}
          reference={preferences.reference}
          removeReference={() =>
            setPreferences((v) => ({ ...v, reference: "" }))
          }
          onToneChange={changeTone}
          finger={finger}
          onSelect={setFinger}
          onClear={() => {
            setFinger(-1);
            setLook({ ...look, nails: fingers.map(() => ({})) });
          }}
        />
        <section className="controls" aria-label="Customize your manicure">
          <div
            className="tabs"
            role="tablist"
            aria-label="Nail finish"
            onKeyDown={handleKey}
          >
            {finishes.map((f, i) => (
              <button
                className="tab"
                key={f.id}
                role="tab"
                id={"tab-" + f.id}
                aria-selected={selected === i}
                aria-controls="finish-panel"
                tabIndex={selected === i ? 0 : -1}
                ref={(el) => (tabs.current[i] = el)}
                onClick={() => selectFinish(i)}
              >
                {f.name}
              </button>
            ))}
          </div>
          <div
            id="finish-panel"
            role="tabpanel"
            aria-labelledby={"tab-" + finish.id}
          >
            <LookControls
              finger={finger}
              look={look}
              finish={finish.id}
              onChange={setLook}
            />
            <div className="actions">
              <button className="button primary" onClick={bookDesign}>
                <CalendarBlank weight="bold" size={18} /> Book this design
              </button>
              <button
                className="save"
                onClick={toggleSave}
                aria-pressed={isSaved}
                aria-label={isSaved ? "Remove saved look" : "Save look"}
              >
                <Heart size={19} weight={isSaved ? "fill" : "regular"} />
                {isSaved ? "Saved" : "Save look"}
              </button>
            </div>
            <div className="designer-more">
              <button onClick={() => setOverlay("service")}>
                {finish.action} <ArrowRight weight="bold" size={15} />
              </button>
              <a href={(embedded ? "" : site) + "/services/nails"}>
                Full nail menu <ArrowRight size={15} />
              </a>
            </div>
            {chosen && !isSaved && (
              <button
                className="restore"
                onClick={() => {
                  setLook(chosen);
                  setPreferences((v) => ({
                    ...v,
                    reference: chosen.reference || "",
                  }));
                  setFinger(-1);
                }}
              >
                Restore saved {finish.name.toLowerCase()} look
              </button>
            )}
            {warning && <p role="status">{warning}</p>}
          </div>
        </section>
      </main>
      {overlay === "detail" && detail && (
        <Overlay onClose={close} titleId="inspect-title">
          <Inspect image={detail}>
            <LookSummary finish={finish} look={look} />
          </Inspect>
        </Overlay>
      )}
      {overlay === "looks" && (
        <Overlay onClose={close} titleId="choose-look">
          <h2 id="choose-look">Signature looks</h2>
          <button
            className="shuffle"
            onClick={() => {
              const pick = (values) =>
                values[Math.floor(Math.random() * values.length)].id;
              applyRevision({
                selected: 3,
                look: normalizeLook({
                  ...look,
                  color: pick(palettes),
                  design: pick(designs),
                  accent: null,
                  letter: null,
                  nails: [],
                }),
              });
              close();
            }}
          >
            Surprise me <ArrowRight />
          </button>
          <div className="preset-options">
            {Object.entries(presets).map(([key, item]) => (
              <button
                key={key}
                onClick={() => {
                  applyRevision({
                    look: normalizeLook(item),
                    selected: finishes.findIndex((x) => x.id === item.finish),
                  });
                  close();
                }}
              >
                <img
                  src={"/salon/" + key + ".webp"}
                  width="960"
                  height="800"
                  alt=""
                />
                {item.name}
              </button>
            ))}
          </div>
          {recent.length > 1 && (
            <>
              <h3>Recent looks</h3>
              <div className="saved-options">
                {recent.slice(1).map((item, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      applyRevision(item);
                      close();
                    }}
                  >
                    {paletteFor(item.look.color).name} ·{" "}
                    {designFor(item.look.design).name} ·{" "}
                    {finishes[item.selected].name}
                  </button>
                ))}
              </div>
            </>
          )}
          <h3>Seasonal inspiration</h3>
          <div className="saved-options">
            {Object.entries({
              bloom: "Spring · Blossom",
              fuchsia: "Summer · Fuchsia",
              maple: "Fall · Copper",
              wine: "Winter · Cherry",
            }).map(([key, title]) => (
              <button
                key={key}
                onClick={() => {
                  const item = presets[key] || references[key];
                  applyRevision({
                    look: normalizeLook(item),
                    selected: item.finish === "chrome" ? 0 : 3,
                    reference: references[key] ? key : "",
                  });
                  close();
                }}
              >
                {title}
              </button>
            ))}
          </div>
          {Object.keys(saved).length > 0 && (
            <>
              <h3>Saved looks</h3>
              <div className="saved-options">
                {finishes.map(
                  ({ id, name }, i) =>
                    saved[id] && (
                      <button
                        key={id}
                        onClick={() => {
                          applyRevision({
                            look: saved[id],
                            selected: i,
                            reference: saved[id].reference,
                          });
                          close();
                        }}
                      >
                        {name} · {designFor(saved[id].design).name}
                      </button>
                    ),
                )}
              </div>
            </>
          )}
        </Overlay>
      )}
      {overlay === "booking" && bookingCanvas && (
        <DesignBooking
          canvas={bookingCanvas}
          look={look}
          finish={finish}
          tone={tone}
          preferences={preferences}
          setPreferences={setPreferences}
          onClose={close}
        >
          <LookSummary look={look} finish={finish} />
        </DesignBooking>
      )}
      {overlay === "menu" && (
        <Overlay onClose={close} titleId="nav-title">
          <h2 id="nav-title">Explore.</h2>
          <nav>
            {links.map(([n, p]) => (
              <a key={p} href={site + p}>
                {n}
                <ArrowUpRight />
              </a>
            ))}
          </nav>
        </Overlay>
      )}
      {overlay === "service" && (
        <Overlay onClose={close} titleId="service-title">
          <h2 id="service-title">{finish.service}</h2>
          <LookSummary look={look} finish={finish} />
          <p>{finish.guidance}</p>
          <h3>From the salon’s portfolio</h3>
          <div className="examples">
            {examples.map(([id, alt, caption]) => (
              <figure key={id}>
                <img src={asset(id + ".jpg")} alt={alt} />
                <figcaption>{caption}</figcaption>
              </figure>
            ))}
          </div>
          <div className="service-actions">
            <button className="button" onClick={bookDesign}>
              Book this design <ArrowRight />
            </button>
            <a href={(embedded ? "" : site) + "/services/nails"}>
              Full nail menu
            </a>
          </div>
          <p className="note">
            Save a copy of your design to share with your artist and confirm the
            time and price.
          </p>
        </Overlay>
      )}
    </>
  );
}
