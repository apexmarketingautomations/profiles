import React, { useRef, useState, useEffect, lazy, Suspense } from "react";
import {
  PaperPlaneTilt,
  GlobeHemisphereWest,
  ArrowCounterClockwise,
  ChatCircleDots,
} from "@phosphor-icons/react";
import { motion } from "motion/react";
import { Dialog } from "./Elements";
import { ZayaChoices, NextStep } from "./ZayaChoices";
import {
  declinesExtras,
  pairingFor,
  selectedSlot,
  visitHandoff,
  visitLook,
  zayaMood,
} from "./zayaVisit";
import { greeting, answerQuestion } from "./zaya.js";
import {
  languages,
  label,
  localize,
  detectLanguage,
  normalizeQuestion,
} from "./zayaLanguages.js";
import ZayaContact from "./ZayaContact";
import { bookingContact, rememberContact } from "./chatContact.js";
import { privateDetails } from "./zayaPrivacy.js";
import { ZayaVoice } from "./ZayaVoice";
import { wantsCalendar, whenRequested } from "./zayaSchedule.js";
import { owner, services } from "./data";
import { prettyTime } from "./schedule";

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
  return { ...localize({ ...step, kind: step.kind || "welcome" }, lang), lang };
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
  const [guest, setGuest] = useState(null);
  const [skipContact, skip] = useState(false);
  const [promptContact, prompt] = useState(false);
  const [offerState, setOfferState] = useState(null);
  const [studio, setStudio] = useState(null);
  const log = useRef(null),
    active = useRef(null),
    input = useRef(null);
  const t = (key) => label(key, lang);
  const current = turns.at(-1) || welcome(path, lang);
  const state = current.state;
  const hair = path === "/hair-designer",
    nails = path === "/nail-designer",
    designer = hair || nails;
  const look = visitLook(state, studio);
  // The date and zone are already above the time buttons. Keep exceptions,
  // pricing, spoken dates and the full chat history intact.
  const compactTimes =
    !pending &&
    current.slots?.length &&
    current.calendar?.date &&
    !current.calendar.price &&
    !current.calendar.alternative &&
    !current.calendar.today &&
    !current.calendar.closed;
  const canTry = designer && current.design?.startsWith(path);
  const offer =
    current.book &&
    state.artist !== owner.name &&
    !current.conflict &&
    !current.pricingOnly &&
    (!current.lookup || current.slots?.length) &&
    !current.kind &&
    !offerState
      ? pairingFor(state)
      : null;
  const followUp =
    offerState && offerState.source === state.service
      ? offerState.followUp
      : null;
  function decline() {
    setOfferState({ dismissed: true });
  }
  function accept() {
    if (!offer) return;
    setOfferState({
      source: state.service,
      followUp: offer.switchTo ? null : offer.service,
    });
    if (offer.switchTo) ask(offer.switchTo);
  }
  function reset() {
    cancel();
    rememberContact(null);
    setGuest(null);
    skip(false);
    prompt(false);
    setText("");
    setOfferState(null);
    const live = studioInfo();
    setStudio(live);
    setTurns([welcome(path, lang, live)]);
  }
  function editService() {
    if (offerState?.followUp) decline();
    setTurns((list) => [
      ...list.slice(-8),
      {
        ...localize(
          {
            kind: "menu",
            state: {},
            text: "What would you like instead?",
            options: services.map((g) => g.name),
          },
          lang,
        ),
        lang,
      },
    ]);
  }
  function launch(language) {
    setGuest(bookingContact());
    const live = studioInfo();
    setStudio(live);
    if (turns.length <= 1) setTurns([welcome(path, language, live)]);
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
    if (
      !pending &&
      !el.closest("dialog")?.contains(document.activeElement) &&
      turns.length > 1
    ) {
      bubble?.focus({ preventScroll: true });
    }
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
  async function ask(raw, typed = false, dateChoice) {
    const q = raw.trim();
    if (!q || active.current) return;
    const language = typed ? detectLanguage(q, lang) : lang;
    const query = typed ? normalizeQuestion(q, language) : q;
    if (typed) {
      const slot = selectedSlot(query, current.slots);
      if (slot) {
        setText("");
        book(slot);
        return;
      }
      if (declinesExtras(q)) {
        decline();
        if (
          /^(?:no|no thanks|no thank you|skip|pass|no gracias|non merci|nao|não)[.! ]*$/i.test(
            q,
          ) &&
          offer
        ) {
          setText("");
          report(label("We’ll stick with your first choice.", language));
          return;
        }
      }
    }
    // A guest who continues past a suggestion has already made a choice.
    if (offer && q !== offer.switchTo) decline();
    const controller = new AbortController();
    active.current = controller;
    setLang(language);
    setText("");
    report("");
    const sensitive =
      typed && privateDetails(q.replace(/\b\d{4}-\d\d-\d\d\b/g, ""));
    const shown = sensitive
      ? "•••"
      : dateChoice?.caption || (typed ? q : label(q, language));
    prompt(sensitive && !guest);
    const calendar = wantsCalendar(query) || whenRequested(query).specified;
    setPending({ user: shown, calendar });
    const timeout = window.setTimeout(() => controller.abort(), 16000);
    let next;
    try {
      const studio = studioInfo();
      setStudio(studio);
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
          day: dateChoice?.day,
          lang: language,
        },
        controller.signal,
      );
      if (
        next.book &&
        next.state.service &&
        next.state.service !== state.service &&
        offerState?.followUp
      )
        decline();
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
    const { draft, useStudio } = visitHandoff(
      state,
      slot,
      studioInfo(),
      followUp,
    );
    if (useStudio) sendStudio("profiles-book-look", draft);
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
                  tabIndex={-1}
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
                  <div
                    className={
                      compactTimes && i === turns.length - 1
                        ? "reply z-schedule-title"
                        : "reply"
                    }
                  >
                    {turn.advice && (
                      <p className="z-advice">
                        {turn.advice}
                        {zayaMood(turn) && (
                          <span aria-hidden="true"> {zayaMood(turn)}</span>
                        )}
                      </p>
                    )}
                    {!(
                      i === turns.length - 1 &&
                      turn.advice &&
                      turn.book &&
                      look &&
                      !turn.conflict &&
                      !turn.state.artist
                    ) &&
                      (compactTimes && i === turns.length - 1
                        ? turn.text.split("\n")[0]
                        : turn.text)}
                    {!turn.advice && zayaMood(turn) && (
                      <span aria-hidden="true"> {zayaMood(turn)}</span>
                    )}
                  </div>
                </motion.div>
              </div>
            ))}
            {!pending &&
              !guest &&
              (promptContact || (!skipContact && turns.length === 1)) && (
                <ZayaContact
                  lang={lang}
                  onSkip={() => {
                    skip(true);
                    prompt(false);
                    input.current?.focus({ preventScroll: true });
                  }}
                  onSave={(details) => {
                    rememberContact(details);
                    setGuest(details);
                    prompt(false);
                    log.current?.scrollTo(0, 0);
                  }}
                />
              )}
            {!pending && guest && turns.length === 1 && (
              <p className="z-meta" role="status">
                {t("Thanks")}, {guest.name.split(/\s/)[0]}!{" "}
                {t("Your details are ready for booking.")} 💕
              </p>
            )}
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
              <ZayaChoices
                key={turns.length + ":" + current.user + ":" + state.service}
                turn={current}
                {...{
                  lang,
                  look,
                  canTry,
                  tryLook,
                  book,
                  ask,
                  offer,
                  accept,
                  decline,
                  followUp,
                  editService,
                }}
              />
            )}
          </div>
          {!pending && <NextStep turn={current} {...{ lang, ask, designer }} />}
          {notice && (
            <div role="status" className="z-notice">
              {notice}
            </div>
          )}
          <form
            className="z-compose"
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
            <button onClick={reset}>
              <ArrowCounterClockwise />
              {t("Start over")}
            </button>
            {!guest &&
              !pending &&
              !promptContact &&
              (skipContact || turns.length > 1) && (
                <button
                  type="button"
                  onClick={() => {
                    prompt(true);
                    requestAnimationFrame(() =>
                      log.current
                        ?.querySelector(".z-contact")
                        ?.scrollIntoView({ block: "nearest" }),
                    );
                  }}
                >
                  {t("Contact details")}
                </button>
              )}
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
            onClose={(done) => {
              setPrefs(null);
              if (done) reset();
              else setOpen(true);
            }}
          />
        </Suspense>
      )}
    </>
  );
}
