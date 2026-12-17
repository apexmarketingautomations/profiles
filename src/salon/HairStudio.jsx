import React, { useState, useEffect } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  Heart,
  ArrowsOutSimple,
  DownloadSimple,
  ShareNetwork,
  Check,
  ArrowRight,
} from "@phosphor-icons/react";
import { groupFor, durationFor } from "./schedule";
import { owner } from "./data";
import { Dialog } from "./Elements";
import { DesignBooking } from "./DesignBooking";
import {
  tileStyle,
  cuts,
  lengths,
  methods,
  shades,
  shadeName,
  initial,
  valid,
  portrait,
  describe,
} from "./hair";

const storage = "profiles.hair.v1";
function read() {
  try {
    return JSON.parse(localStorage.getItem(storage)).filter(valid).slice(0, 12);
  } catch {
    return [];
  }
}
function usePortrait(h, original = false) {
  const [render, setRender] = useState({});
  useEffect(() => {
    if (!h) return;
    let active = true;
    const frame = requestAnimationFrame(() =>
      portrait(h, original)
        .then((c) => {
          if (active) setRender({ h, url: c.toDataURL("image/jpeg", 0.95) });
        })
        .catch(() => {
          if (active) setRender({ h, error: true });
        }),
    );
    return () => {
      active = false;
      cancelAnimationFrame(frame);
    };
  }, [h, original]);
  return render;
}
async function card(h) {
  const image = await portrait(h),
    out = document.createElement("canvas");
  out.width = 800;
  out.height = 1100;
  const c = out.getContext("2d");
  c.fillStyle = "#080608";
  c.fillRect(0, 0, 800, 1100);
  c.fillStyle = "#ff62ac";
  c.font = "bold 23px sans-serif";
  c.fillText("PROFILES DOWNTOWN    /    HAIR STUDIO", 60, 65);
  c.drawImage(image, 60, 105, 680, 680);
  c.font = "italic 60px Georgia";
  c.fillText(cuts[h.cut], 60, 866, 680);
  c.fillStyle = "#fffafd";
  c.font = "30px sans-serif";
  c.fillText(shadeName(h.color) + "   /   " + h.method, 60, 925, 680);
  c.font = "22px sans-serif";
  c.fillText(describe(h).split(" · ").slice(3).join(" · "), 60, 980, 680);
  c.fillText("Style reference only  ·  Fort Myers, FL", 60, 1055);
  return new Promise((resolve, reject) =>
    out.toBlob((b) => (b ? resolve(b) : reject(new Error("Export failed")))),
  );
}
function hairService(value) {
  return groupFor(value)?.id === "hair" && durationFor(value) ? value : "Cuts & Styling";
}
export default function HairStudio() {
  const [h, setH] = useState(() => {
    const cut = Number(
      new URLSearchParams(location.search).get("cut") ?? initial.cut,
    );
    return {
      ...initial,
      cut: cuts[cut] ? cut : initial.cut,
      color:
        Object.entries(shades).find(
          ([name]) =>
            name === new URLSearchParams(location.search).get("color"),
        )?.[1] || initial.color,
    };
  });
  const [saved, setSaved] = useState(read),
    [tab, setTab] = useState("Cut"),
    [msg, setMsg] = useState("");
  const [compare, setCompare] = useState("off"),
    [split, setSplit] = useState(50),
    [full, setFull] = useState(false);
  const [booking, setBooking] = useState(null),
    [preferences, setPreferences] = useState(null);
  const reduce = useReducedMotion();
  const image = usePortrait(h);
  const before = usePortrait(
    compare === "off"
      ? null
      : compare === "original"
        ? h
        : saved[Number(compare)],
    compare === "original",
  );
  const same = (x) => JSON.stringify(x) === JSON.stringify(h);
  const active = saved.some(same);
  function change(patch) {
    setH({ ...h, ...patch });
    setMsg("");
  }
  function save() {
    if (!active && saved.length >= 12) {
      setMsg("Remove a favorite before saving another.");
      return;
    }
    const list = active ? saved.filter((x) => !same(x)) : [h, ...saved];
    setSaved(list);
    setCompare("off");
    try {
      localStorage.setItem(storage, JSON.stringify(list));
      setMsg(active ? "Removed from favorites." : "Saved on this device.");
    } catch {
      setMsg("Storage unavailable. Favorites last until you leave this page.");
    }
  }
  async function exportCard(share) {
    try {
      const file = new File(
        [await card(h)],
        "Profiles-" + cuts[h.cut] + ".png",
        { type: "image/png" },
      );
      if (share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ title: "My hair inspiration", files: [file] });
        return;
      }
      const url = URL.createObjectURL(file),
        a = document.createElement("a");
      a.href = url;
      a.download = file.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      setMsg(
        share
          ? "Share unavailable here. Your card downloaded instead."
          : "Style card downloaded.",
      );
    } catch (e) {
      if (e.name !== "AbortError")
        setMsg("Could not save the card. Try again.");
    }
  }
  useEffect(() => {
    function attach(e) {
      if (image.url && image.h === h) {
        e.preventDefault();
        book(e.detail);
      }
    }
    window.addEventListener("profiles-book-look", attach);
    return () => window.removeEventListener("profiles-book-look", attach);
  }, [h, image]);
  useEffect(() => {
    function read(event) {
      event.detail.studio = {
        style: h,
        summary: [cuts[h.cut], shadeName(h.color), h.method].join(" · "),
        tip:
          h.volume > 62
            ? "That extra volume gives the ends movement. I’d keep the finish soft so the shape still shows."
            : "Try a touch more gloss to bring out the shade, then compare it with your original.",
        selection: {
          service: hairService(new URLSearchParams(location.search).get("service")),
          artist:
            new URLSearchParams(location.search).get("artist") === owner.id
              ? owner.name
              : "",
          cut: h.cut,
          color: shadeName(h.color),
        },
      };
    }
    function apply(event) {
      const { cut, color } = event.detail;
      const patch = {};
      if (Number.isInteger(cut) && cuts[cut]) patch.cut = cut;
      if (Object.hasOwn(shades, color)) patch.color = shades[color];
      if (!Object.keys(patch).length) return;
      setCompare("off");
      change(patch);
      event.preventDefault();
    }
    window.addEventListener("profiles-studio-read", read);
    window.addEventListener("profiles-studio-try", apply);
    return () => {
      window.removeEventListener("profiles-studio-read", read);
      window.removeEventListener("profiles-studio-try", apply);
    };
  }, [h]);
  function book(options = {}) {
    const requested =
      options.service || new URLSearchParams(location.search).get("service");
    const service = hairService(requested);
    setPreferences({
      artist:
        options.artist === owner.name ||
        (options.artist == null &&
          new URLSearchParams(location.search).get("artist") === owner.id)
          ? owner.name
          : "",
      service,
      notes: "Consultation for the attached style",
      fromChat: options.fromChat,
      followUp: options.followUp,
      date:
        options.date || new URLSearchParams(location.search).get("date") || "",
      time:
        options.time || new URLSearchParams(location.search).get("time") || "",
    });
    setBooking({ image: image.url, summary: describe(h) });
  }
  const length = Math.floor(h.cut / 5);
  const viewer = (
    <div className="hair-view">
      <div className="hair-frame">
        {image.error ? (
          <p role="alert">Portrait unavailable. Try another model.</p>
        ) : image.url ? (
          <motion.img
            key={h.model + "-" + h.cut + "-" + h.color + "-" + h.method}
            src={image.url}
            alt={describe(h)}
            initial={{ opacity: reduce ? 1 : 0.94, scale: reduce ? 1 : 1.012 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.192 }}
          />
        ) : (
          <p role="status">Preparing preview…</p>
        )}
        {compare !== "off" && before.url && (
          <>
            <img
              src={before.url}
              style={{ clipPath: "inset(0 " + (100 - split) + "% 0 0)" }}
              alt="Comparison on left"
            />
            <span className="hair-split" style={{ left: split + "%" }}>
              ↔
            </span>
            <input
              type="range"
              min="0"
              max="100"
              aria-label="Compare looks"
              value={split}
              onChange={(e) => setSplit(e.target.value)}
            />
          </>
        )}
        {!full && (
          <button
            className="round expand-hair"
            aria-label="Expand hair preview"
            onClick={() => setFull(true)}
          >
            <ArrowsOutSimple size={21} />
          </button>
        )}
      </div>
      <label>
        Compare with
        <select
          value={compare}
          onChange={(e) => {
            setCompare(e.target.value);
            setSplit(50);
          }}
        >
          <option value="off">Off</option>
          <option value="original">Original shade</option>
          {saved.map((s, i) => (
            <option value={i} key={i}>
              {i + 1}. {cuts[s.cut]} · {shadeName(s.color)}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
  return (
    <section className="wrap hair-studio">
      <div className="hair-title">
        <div className="overline">Interactive hair designer</div>
        <h1 className="display">
          Find your <em>style.</em>
        </h1>
      </div>
      <div className="hair-left">
        {viewer}
        <div className="hair-tools">
          <button aria-pressed={active} onClick={save}>
            <Heart weight={active ? "fill" : "regular"} />
            {active ? "Saved" : "Save look"}
          </button>
          <button onClick={() => exportCard(false)}>
            <DownloadSimple />
            Style card
          </button>
          <button onClick={() => exportCard(true)}>
            <ShareNetwork />
            Share
          </button>
        </div>
        <span role="status">{msg}</span>
      </div>
      <div className="hair-controls">
        <div className="models" role="group" aria-label="Models">
          {[0, 1, 2].map((m) => (
            <button
              key={m}
              aria-label={"Model " + (m + 1)}
              aria-pressed={h.model === m}
              style={tileStyle(m, 6)}
              onClick={() => change({ model: m })}
            />
          ))}
          <span>Choose a model</span>
        </div>
        <div className="hair-tabs">
          {image.url && (
            <button
              className="mini-hair"
              aria-label="Inspect preview"
              onClick={() => setFull(true)}
            >
              <img src={image.url} alt="" />
            </button>
          )}
          {["Cut", "Color", "Finish", "Saved"].map((t) => (
            <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>
              {t}
              {t === "Saved" ? " (" + saved.length + ")" : ""}
            </button>
          ))}
        </div>
        {tab === "Cut" && (
          <>
            <div className="hair-range">
              <label>
                Length
                <input
                  type="range"
                  aria-valuetext={lengths[length]}
                  min="0"
                  max="2"
                  value={length}
                  onChange={(e) =>
                    change({ cut: (h.cut % 5) + 5 * Number(e.target.value) })
                  }
                />
                <span>{lengths[length]}</span>
              </label>
            </div>
            <div className="hair-cuts">
              {cuts.map((cut, i) => (
                <button
                  key={cut}
                  aria-pressed={h.cut === i}
                  onClick={() => change({ cut: i })}
                >
                  <span style={tileStyle(h.model, i)} />
                  {cut}
                </button>
              ))}
            </div>
          </>
        )}
        {tab === "Color" && (
          <>
            <h2>Base shade</h2>
            <div className="hair-swatches">
              {Object.entries(shades).map(([n, v]) => (
                <motion.button
                  key={v}
                  whileTap={{ scale: 0.95 }}
                  aria-pressed={h.color === v}
                  onClick={() => change({ color: v })}
                >
                  <span style={{ background: v }}>
                    {h.color === v && <Check />}
                  </span>
                  {n}
                </motion.button>
              ))}
            </div>
            <label className="custom-shade">
              Custom mix{" "}
              <input
                type="color"
                value={h.color}
                onChange={(e) => change({ color: e.target.value })}
              />
              {h.color}
            </label>
            <h2>Placement</h2>
            <div className="hair-methods">
              {methods.map((m) => (
                <button
                  key={m}
                  aria-pressed={h.method === m}
                  onClick={() => change({ method: m })}
                >
                  {m}
                </button>
              ))}
            </div>
          </>
        )}
        {tab === "Finish" && (
          <>
            <div className="hair-range">
              {Object.entries({
                volume: "Volume",
                curl: "Wave intensity",
                shine: "Gloss",
                texture: "Texture",
                part: "Part position",
              }).map(([k, n]) => (
                <label key={k}>
                  {n}
                  <input
                    type="range"
                    value={h[k]}
                    onChange={(e) => change({ [k]: Number(e.target.value) })}
                  />
                  <span>{h[k]}</span>
                </label>
              ))}
            </div>
            <h2>Fringe styles</h2>
            <div className="hair-methods">
              {[1, 6, 7, 13].map((i) => (
                <button
                  key={i}
                  aria-pressed={h.cut === i}
                  onClick={() => change({ cut: i })}
                >
                  {cuts[i]}
                </button>
              ))}
            </div>
            <button
              className="hair-reset"
              onClick={() =>
                change({
                  volume: 50,
                  curl: 0,
                  shine: 45,
                  texture: 25,
                  part: 50,
                })
              }
            >
              Reset finish
            </button>
          </>
        )}
        {tab === "Saved" && (
          <>
            <p>
              Saved on this device. Load a favorite, then use Compare with to
              see two looks together.
            </p>
            <div className="hair-saved">
              {saved.map((s, i) => (
                <button
                  key={i}
                  aria-pressed={same(s)}
                  onClick={() => {
                    setH(s);
                    setCompare("off");
                    setMsg("");
                  }}
                >
                  {i + 1}. {cuts[s.cut]} · {shadeName(s.color)} · {s.method}
                </button>
              ))}
            </div>
          </>
        )}
        <div className="hair-summary" aria-live="polite">
          {cuts[h.cut]} · {shadeName(h.color)} · {h.method}
        </div>
        <button
          className="cta"
          disabled={!image.url || image.h !== h}
          onClick={() => book()}
        >
          Plan a hair consultation <ArrowRight />
        </button>
        <p>
          Style previews use generated models. Colors are approximate. Send your
          look directly to the salon’s hair team when requesting your
          consultation.
        </p>
      </div>
      {full && (
        <Dialog
          label="Hair preview"
          extra="hair-full"
          onClose={() => setFull(false)}
        >
          {viewer}
        </Dialog>
      )}
      {booking && (
        <DesignBooking
          hair={booking}
          preferences={preferences}
          setPreferences={setPreferences}
          onClose={() => setBooking(null)}
        />
      )}
    </section>
  );
}
