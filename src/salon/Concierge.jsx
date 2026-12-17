import React, { useRef, useState, useEffect, lazy, Suspense } from "react";
import { ChatCircleDots, ArrowRight } from "@phosphor-icons/react";
import { Dialog } from "./Elements";
import { interpret } from "./serviceGuide.js";
import { askForAdvice, canAskForAdvice } from "./askProfiles.js";
import { officialBooking, services } from "./data";
import { groupFor } from "./schedule";
import { sitesOrigin } from "./host";
const Booking = lazy(() =>
  import("./DesignBooking").then((m) => ({ default: m.DesignBooking })),
);
const welcome = {
  text: "Hi! I can help you choose a service, design a look and try a booking. What are you planning?",
  state: {},
};
const hasStyleTips =
  import.meta.env?.VITE_RAILWAY === "true" ||
  globalThis.location?.origin === sitesOrigin;
export default function Concierge({ path }) {
  const [open, setOpen] = useState(false),
    [turns, setTurns] = useState([welcome]),
    [text, setText] = useState(""),
    [ai, setAI] = useState(hasStyleTips),
    [pending, setPending] = useState(""),
    [prefs, setPrefs] = useState(null);
  const log = useRef(null);
  const active = useRef(null);
  const current = turns.at(-1),
    state = current.state;
  const designer = path === "/hair-designer" || path === "/nail-designer";
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [open, turns, pending]);
  useEffect(() => () => active.current?.abort(), []);
  function cancel() {
    active.current?.abort();
    active.current = null;
    setPending("");
  }
  async function ask(q, typed = false) {
    q = q.trim();
    if (!q || active.current) return;
    setText("");
    let next = interpret(q, state);
    if (typed && hasStyleTips && ai && canAskForAdvice(q)) {
      const controller = new AbortController();
      active.current = controller;
      setPending(q);
      try {
        next = await askForAdvice(
          q,
          state,
          AbortSignal.any([controller.signal, AbortSignal.timeout(11000)]),
        );
      } catch {
        next.fallback = true;
      }
      if (active.current !== controller) return;
      active.current = null;
      setPending("");
    }
    if (
      path === "/nail-designer" &&
      next.state.artist &&
      !next.state.service &&
      next.design?.startsWith("/nail-designer")
    )
      next.book = true;
    setTurns((t) => [...t.slice(-7), { ...next, user: q }]);
  }
  function useLook() {
    const event = new CustomEvent("profiles-book-look", {
      detail: current.book ? state : {},
      cancelable: true,
    });
    window.dispatchEvent(event);
    if (event.defaultPrevented) setOpen(false);
    else
      setTurns((t) => [
        ...t,
        {
          ...current,
          user: "Use my look",
          text: "Let the preview finish loading, then use the booking button in your designer.",
        },
      ]);
  }
  const compatible =
    designer &&
    (!state.service
      ? !current.design || current.design.startsWith(path)
      : path === "/hair-designer"
        ? groupFor(state.service)?.id === "hair"
        : groupFor(state.service)?.id === "nails" &&
          state.service !== "Pedicures");
  return (
    <>
      <button
        className="ask-profiles"
        onClick={() => setOpen(true)}
        aria-label="Open salon assistant"
        aria-haspopup="dialog"
      >
        <ChatCircleDots size={25} />
        <span>Ask Profiles</span>
      </button>
      {open && (
        <Dialog
          label="Salon assistant"
          extra="concierge"
          onClose={() => {
            cancel();
            setOpen(false);
          }}
        >
          <header>
            <b>Ask Profiles</b>
            <small>Sample bookings only · Book on STX for a real visit</small>
            {hasStyleTips && (
              <label className="style-tips">
                <input
                  type="checkbox"
                  checked={ai}
                  disabled={!!pending}
                  onChange={(e) => setAI(e.target.checked)}
                />
                AI style tips
              </label>
            )}
            {ai && (
              <small>
                Style questions and selected looks go to OpenAI. Leave out
                personal details or turn off AI to use the guide.
              </small>
            )}
          </header>
          <div className="chat-log" ref={log} role="log">
            {turns.map((t, i) => (
              <React.Fragment key={i}>
                {t.user && <div className="said">{t.user}</div>}
                {t.advice && (
                  <div className="reply">
                    <strong>AI style tip</strong>
                    {t.advice}
                  </div>
                )}
                {t.fallback && (
                  <p>
                    AI tips are unavailable. You can still use the salon guide.
                  </p>
                )}
                <div className="reply">{t.text}</div>
              </React.Fragment>
            ))}
            {pending ? (
              <>
                <div className="said">{pending}</div>
                <div role="status" className="reply">
                  Choosing a look…
                </div>
              </>
            ) : (
              <>
                <div className="answers">
                  {(current.options || services.map((g) => g.name)).map(
                    (opt) => (
                      <button
                        key={opt}
                        onClick={() => ask(opt)}
                        aria-pressed={state.artist === opt}
                      >
                        {opt}
                      </button>
                    ),
                  )}
                </div>
                {!compatible && !!current.suggestions?.length && (
                  <>
                    <p>
                      {state.service === "Pedicures"
                        ? "Add a finish to your notes"
                        : "Choose a starting look"}
                    </p>
                    <div className="answers">
                      {current.suggestions.map((opt) => (
                        <button
                          key={opt}
                          onClick={() => ask(opt)}
                          aria-pressed={state.notes === opt}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </>
                )}
                {compatible && (
                  <button className="cta" onClick={useLook}>
                    Book my current look <ArrowRight />
                  </button>
                )}
                {current.design && !compatible && (
                  <a className="cta" href={current.design}>
                    {current.design.startsWith("/hair")
                      ? "Design your hair"
                      : "Design your nails"}{" "}
                    <ArrowRight />
                  </a>
                )}
                {current.book &&
                  !compatible &&
                  !state.look &&
                  !(
                    current.design?.startsWith("/hair") &&
                    (state.color || state.cut != null)
                  ) && (
                    <button
                      className="cta"
                      onClick={() => {
                        setOpen(false);
                        setPrefs({ ...state, notes: state.notes || "" });
                      }}
                    >
                      Check demo times
                      {state.artist ? " with " + state.artist : ""}{" "}
                      <ArrowRight />
                    </button>
                  )}
                {designer && (
                  <p>
                    {path === "/hair-designer"
                      ? "Choose a model and cut. Open Color to mix a shade, then Finish to tune volume and gloss. Save a style card or book your current look."
                      : "Choose a finish and shape. Tap a nail to edit it individually. Pick a color, add art or lettering, then book your look."}
                  </p>
                )}
                {state.service === "Pedicures" && (
                  <p>
                    Pedicure preferences go into your booking notes. The
                    designer previews hands only.
                  </p>
                )}
              </>
            )}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(text, true);
            }}
          >
            <input
              aria-label="Ask about services"
              maxLength={180}
              placeholder={
                ai
                  ? "Try “Soft nails for a wedding”"
                  : "Try “Pedicure with Jesse”"
              }
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <button aria-label="Send question" disabled={!!pending}>
              <ArrowRight size={22} />
            </button>
          </form>
          <footer>
            <button
              onClick={() => {
                cancel();
                setTurns([welcome]);
                setText("");
              }}
            >
              Start over
            </button>
            <a href={officialBooking} target="_blank" rel="noopener noreferrer">
              Real bookings on STX ↗
            </a>
          </footer>
        </Dialog>
      )}
      {prefs && (
        <Suspense fallback={<p>Loading schedule…</p>}>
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
