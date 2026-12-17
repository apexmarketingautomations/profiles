import React, { useRef, useState, useEffect, lazy, Suspense } from "react";
import {
  PaperPlaneTilt,
  GlobeHemisphereWest,
  ArrowCounterClockwise,
  ChatCircleDots,
  CalendarBlank,
} from "@phosphor-icons/react";
import { motion } from "motion/react";
import { Dialog } from "./Elements";
import { greeting, answerQuestion, bookingDraft } from "./zaya.js";
import {
  languages,
  label,
  localize,
  detectLanguage,
  normalizeQuestion,
} from "./zayaLanguages.js";
import { ZayaVoice } from "./ZayaVoice";
import { wantsCalendar, whenRequested } from "./zayaSchedule.js";
import { services } from "./data";
import { groupFor, prettyTime } from "./schedule";
import { presets } from "./presets";
import { cuts } from "./hair";
import { sitesOrigin } from "./host";
const Booking = lazy(() =>
  import("./DesignBooking").then((m) => ({ default: m.DesignBooking })),
);
const hasStyleTips =
  import.meta.env?.VITE_RAILWAY === "true" ||
  globalThis.location?.origin === sitesOrigin;
const avatar = (
  <img className="z-avatar" alt="" width="54" height="54" src="/zaya.svg" />
);
function studioInfo() {
  const detail = {};
  window.dispatchEvent(new CustomEvent("profiles-studio-read", { detail }));
  return detail.studio;
}
function welcome(path, lang, studio) {
  const step = greeting(path, studio);
  return { ...localize({ ...step, kind: "welcome" }, lang), lang };
}

export default function Concierge({ path }) {
  const [open, setOpen] = useState(false),
    [turns, setTurns] = useState([]),
    [text, setText] = useState(""),
    [lang, setLang] = useState("en"),
    [ai, setAI] = useState(hasStyleTips),
    [pending, setPending] = useState(null),
    [prefs, setPrefs] = useState(null),
    [notice, report] = useState("");
  const log = useRef(null),
    active = useRef(null),
    input = useRef(null);
  const t = (key) => label(key, lang);
  const current = turns.at(-1) || welcome(path, lang);
  const state = current.state;
  const hair = path === "/hair-designer",
    nails = path === "/nail-designer",
    designer = hair || nails;
  const compatible =
    designer &&
    ![
      "private",
      "health",
      "visit",
      "move",
      "payment",
      "sms",
      "privacy",
    ].includes(current.kind) &&
    (!state.service
      ? !current.design || current.design.startsWith(path)
      : hair
        ? groupFor(state.service)?.id === "hair"
        : groupFor(state.service)?.id === "nails" &&
          state.service !== "Pedicures");
  const tryName =
    compatible &&
    current.book &&
    (hair
      ? [cuts[state.cut], state.color].filter(Boolean).map(t).join(" · ")
      : state.look && t(presets[state.look].name));
  function launch(language) {
    if (turns.length <= 1) setTurns([welcome(path, language, studioInfo())]);
    setOpen(true);
  }
  useEffect(() => {
    const browser = navigator.language?.slice(0, 2);
    const search = new URLSearchParams(location.search);
    const pref = search.get("lang") || browser;
    const language = Object.hasOwn(languages, pref) ? pref : "en";
    setLang(language);
    if (search.get("chat") === "zaya") launch(language);
    return () => active.current?.abort();
  }, []);
  useEffect(() => {
    if (!log.current) return;
    const el = log.current;
    const bubble = el.querySelector("[data-latest]");
    el.scrollTop =
      turns.length === 1 && !pending
        ? 0
        : Math.min(
            el.scrollHeight - el.clientHeight,
            Math.max(0, (bubble?.offsetTop || 0) - 10),
          );
  }, [open, turns, pending]);
  function cancel() {
    active.current?.abort();
    active.current = null;
    setPending(null);
    report("");
  }
  function changeLanguage(next) {
    cancel();
    setLang(next);
    const start = welcome(path, next, studioInfo());
    if (turns.length <= 1) setTurns([start]);
    else {
      const change = {
        ...current,
        kind: "switch",
        user: undefined,
        advice: undefined,
        lang: next,
        text:
          "Of course! Let’s continue in English." +
          (state.service
            ? "\n" + state.service + (state.artist ? " · " + state.artist : "")
            : ""),
      };
      setTurns((list) => [...list.slice(-7), localize(change, next)]);
    }
  }
  async function ask(raw, typed = false) {
    const q = raw.trim();
    if (!q || active.current) return;
    const language = typed ? detectLanguage(q, lang) : lang;
    const query = typed ? normalizeQuestion(q, language) : q;
    const controller = new AbortController();
    active.current = controller;
    setLang(language);
    setText("");
    report("");
    const shown = typed ? q : label(q, language);
    const calendar = wantsCalendar(query) || whenRequested(query).specified;
    setPending({ user: shown, calendar });
    const timeout = window.setTimeout(() => controller.abort(), 16000);
    let next;
    try {
      const studio = studioInfo();
      const previous =
        turns.length === 1 && studio
          ? { ...state, ...studio.selection }
          : state;
      next = await answerQuestion(
        query,
        previous,
        {
          path,
          studio,
          typed,
          ai: ai && hasStyleTips,
          original: q,
          lang: language,
        },
        controller.signal,
      );
      next = localize(next, language);
    } catch {
      next = localize(
        {
          kind: "offline",
          text: "That didn’t go through. Let’s try again.",
          state,
          options: ["Find an opening", "Help me pick a look"],
        },
        language,
      );
    }
    window.clearTimeout(timeout);
    if (active.current !== controller) return;
    active.current = null;
    setPending(null);
    setTurns((list) => [
      ...list.slice(-9),
      {
        ...next,
        lang: language,
        user: next.kind === "private" ? "•••" : shown,
      },
    ]);
  }
  function close() {
    cancel();
    setOpen(false);
  }
  function sendStudio(name, detail) {
    const event = new CustomEvent(name, { detail, cancelable: true });
    window.dispatchEvent(event);
    if (event.defaultPrevented) close();
    else report(t("Try again when the preview is ready."));
  }
  function book(slot) {
    const draft = current.book ? bookingDraft(state, slot) : {};
    if (compatible) sendStudio("profiles-book-look", draft);
    else {
      close();
      setPrefs(draft);
    }
  }
  function tryLook() {
    sendStudio("profiles-studio-try", {
      key: state.look,
      cut: state.cut,
      color: state.color,
    });
  }
  const speech = [
    current.advice,
    current.text,
    ...(current.slots || []).map(
      (s) => prettyTime(s.time) + " " + t(s.assignedArtist),
    ),
  ]
    .filter(Boolean)
    .join(". ");
  const launcherLabel = [t("Ask Zaya"), t("Multilingual")].join(" · ");
  const links = current.links || [];
  const actions = current.options || services.map((g) => g.name);
  return (
    <>
      <button
        className="ask-profiles"
        onClick={() => launch(lang)}
        aria-label={launcherLabel}
        aria-haspopup="dialog"
        title={launcherLabel}
      >
        {avatar}
        <span className="z-launch-copy">
          <span>{t("Ask Zaya")}</span>
          <small>{t("Multilingual")}</small>
        </span>
        <ChatCircleDots weight="fill" size={21} />
      </button>
      {open && (
        <Dialog label={t("Ask Zaya")} extra="concierge" onClose={close}>
          <header>
            <div className="z-head">
              {avatar}
              <div>
                <b>Zaya</b>
                <small>
                  {t("AI beauty concierge")} · {t("Multilingual")}
                </small>
              </div>
            </div>
            <div className="z-tools">
              <label className="z-lang">
                <GlobeHemisphereWest />
                <select
                  aria-label="Language / Idioma / Langue"
                  value={lang}
                  onChange={(e) => changeLanguage(e.target.value)}
                >
                  {Object.entries(languages).map(([k, name]) => (
                    <option key={k} value={k}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              <ZayaVoice
                language={lang}
                message={speech}
                disabled={!!pending}
                report={report}
                onDictate={(value) => {
                  setText(value);
                  input.current?.focus();
                }}
              />
            </div>
          </header>
          <div
            className="chat-log"
            ref={log}
            role="log"
            aria-live="polite"
            lang={lang}
          >
            {turns.map((turn, i) => (
              <div key={i} lang={turn.lang}>
                {turn.user && <div className="said">{turn.user}</div>}
                <motion.div
                  key={turn.text}
                  data-latest={
                    !pending && i === turns.length - 1 ? "" : undefined
                  }
                  initial={{ opacity: 0.5, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.17 }}
                >
                  {turn.fallback && (
                    <p className="z-meta">
                      {label(
                        "AI tips are offline. I can still help with the menu.",
                        turn.lang,
                      )}
                    </p>
                  )}
                  <div className="reply">
                    {turn.advice && <p className="z-advice">{turn.advice}</p>}
                    {turn.text}
                  </div>
                </motion.div>
              </div>
            ))}
            {pending ? (
              <div data-latest="">
                <div className="said">{pending.user}</div>
                <div className="reply" role="status">
                  {t(
                    pending.calendar
                      ? "Checking the salon calendar…"
                      : "Thinking it through…",
                  )}
                </div>
              </div>
            ) : (
              <>
                {!!current.slots?.length && (
                  <div className="z-times">
                    {current.slots.map((s) => (
                      <button key={s.time} onClick={() => book(s)}>
                        <b>{prettyTime(s.time)}</b>
                        <small>{t(s.assignedArtist)}</small>
                      </button>
                    ))}
                    <p className="z-meta">
                      {t(
                        "Times are in Fort Myers. The salon confirms your request.",
                      )}
                    </p>
                  </div>
                )}
                {links.length > 0 && (
                  <div className="z-links">
                    {links.map(([name, url]) => (
                      <a
                        key={url}
                        href={url}
                        target={url.startsWith("https") ? "_blank" : undefined}
                        rel="noreferrer"
                      >
                        {t(name)}
                      </a>
                    ))}
                  </div>
                )}
                {tryName && (
                  <button className="z-try" onClick={tryLook}>
                    {!hair && (
                      <img
                        src={"/salon/" + state.look + "-detail.webp"}
                        alt=""
                        width="50"
                        height="50"
                      />
                    )}
                    <span>
                      {t("Try this look")}
                      <strong>{tryName}</strong>
                    </span>
                  </button>
                )}
                {actions.length > 0 && (
                  <div className="answers">
                    {actions.map((opt) => (
                      <button
                        key={opt}
                        onClick={() => ask(opt)}
                        aria-pressed={state.artist === opt || undefined}
                      >
                        {t(opt)}
                      </button>
                    ))}
                  </div>
                )}
                {!!current.suggestions?.length && !current.slots?.length && (
                  <div className="answers z-suggestions">
                    {current.suggestions.map((opt) => (
                      <button
                        key={opt}
                        onClick={() => ask(opt)}
                        aria-pressed={state.notes === opt || undefined}
                      >
                        {t(opt)}
                      </button>
                    ))}
                  </div>
                )}
                {current.design && !compatible && (
                  <a className="cta secondary" href={current.design}>
                    {t(
                      current.design.startsWith("/hair")
                        ? "Hair studio"
                        : "Nail designer",
                    )}
                  </a>
                )}
                {current.book && !current.slots?.length && (
                  <button
                    className="cta"
                    onClick={() => ask("Find an opening")}
                  >
                    <CalendarBlank size={20} />
                    {t("Find an opening")}
                  </button>
                )}
                {compatible && (
                  <button className="cta secondary" onClick={() => book()}>
                    {t("Book my current look")}
                  </button>
                )}
                {!compatible && current.book && (
                  <button className="z-schedule" onClick={() => book()}>
                    {t("Check salon times")}
                  </button>
                )}
              </>
            )}
          </div>
          {notice && (
            <div role="status" className="z-notice">
              {notice}
            </div>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(text, true);
            }}
          >
            <input
              ref={input}
              aria-label={t("Ask Zaya")}
              lang={lang}
              autoComplete="off"
              maxLength={180}
              placeholder={t("Ask me anything about the salon…")}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <button
              type="submit"
              aria-label={t("Send")}
              disabled={!!pending || !text.trim()}
            >
              <PaperPlaneTilt size={21} weight="fill" />
            </button>
          </form>
          <footer>
            <button
              onClick={() => {
                cancel();
                setTurns([welcome(path, lang, studioInfo())]);
                setText("");
              }}
            >
              <ArrowCounterClockwise />
              {t("Start over")}
            </button>
            {hasStyleTips && (
              <label className="style-tips">
                <input
                  type="checkbox"
                  checked={ai}
                  disabled={!!pending}
                  onChange={(e) => setAI(e.target.checked)}
                />
                {t("AI style tips")}
              </label>
            )}
          </footer>
          {ai && (
            <small className="z-info">
              {t(
                "Style questions and selected looks go to OpenAI. Omit personal details.",
              )}
            </small>
          )}
        </Dialog>
      )}
      {prefs && (
        <Suspense
          fallback={<p role="status">{t("Checking the salon calendar…")}</p>}
        >
          <Booking
            preferences={prefs}
            setPreferences={setPrefs}
            onClose={() => {
              setPrefs(null);
              setOpen(true);
            }}
          />
        </Suspense>
      )}
    </>
  );
}
