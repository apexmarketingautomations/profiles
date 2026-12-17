import React, { useState, useEffect, useRef } from "react";
import { appointment, visitPath } from "./appointments.js";
import { contact } from "./data";
import { prettyDay, prettyTime } from "./schedule";
import "./requests.css";

function findToken() {
  const token = new URLSearchParams(location.hash.slice(1)).get("visit");
  try {
    if (token) sessionStorage.setItem("salon-visit", token);
    return token || sessionStorage.getItem("salon-visit") || "";
  } catch {
    return token || "";
  }
}
export default function Requests() {
  const [token, setToken] = useState(""),
    [ready, setReady] = useState(false);
  useEffect(() => {
    function update() {
      setToken(findToken());
      setReady(true);
    }
    update();
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  return (
    <section className="wrap request-list">
      <div className="overline">Profiles Downtown · Fort Myers</div>
      <h1 className="display">
        My <em>appointment.</em>
      </h1>
      {ready &&
        (token ? (
          <Status key={token} token={token} />
        ) : (
          <div className="request-empty">
            <h2>Have a request?</h2>
            <p>
              Open the private link you saved after booking. If you lost your
              link, call the salon at <a href={contact.tel}>{contact.phone}</a>.
            </p>
            <a className="cta" href="/book/">
              Request an appointment
            </a>
          </div>
        ))}
    </section>
  );
}
function Status({ token }) {
  const [visit, save] = useState(null),
    [error, warn] = useState(""),
    [asking, ask] = useState(false),
    [busy, wait] = useState(false),
    [copied, notice] = useState("");
  const lock = useRef(false);
  async function check(cancel = false) {
    if (lock.current) return;
    lock.current = true;
    wait(true);
    warn("");
    try {
      const value = await appointment({
        action: cancel ? "cancel" : "status",
        token,
        version: visit?.version,
      });
      if (cancel || (visit && visit.version !== value.version)) ask(false);
      save(value);
    } catch (e) {
      warn(e.message);
      ask(false);
    } finally {
      wait(false);
      lock.current = false;
    }
  }
  useEffect(() => {
    if (asking) return;
    check();
    const poll = () => {
      if (!document.hidden) check();
    };
    const timer = setInterval(poll, 30000);
    document.addEventListener("visibilitychange", poll);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [asking]);
  const url = location.origin + visitPath(token);
  return (
    <article className="request-row">
      {visit && (
        <>
          <div className="request-meta">
            <strong aria-live="polite">{visit.status}</strong> · #
            {visit.id.slice(0, 8)}
          </div>
          <h2>
            {visit.service} · {visit.assignedArtist}
          </h2>
          {visit.estimate != null && (
            <p>
              Starting price at request · ${(visit.estimate / 100).toFixed(2)}
            </p>
          )}
          <p>
            {prettyDay(visit.date)} · {prettyTime(visit.time)} –{" "}
            {prettyTime(visit.endTime)} ET
          </p>
          <p>
            {
              {
                Pending:
                  "The salon has your request. Wait for confirmation here before visiting.",
                Confirmed:
                  "Your appointment is confirmed. Call the salon if you need to change it.",
                Cancelled: "Your visit was cancelled.",
                Declined:
                  "The salon couldn’t confirm this time. Please choose a different opening.",
                Completed: "Thank you for visiting Profiles Downtown.",
              }[visit.status]
            }
          </p>
          <div className="request-actions">
            {["Pending", "Confirmed"].includes(visit.status) &&
              (asking ? (
                <>
                  <p>This releases your time. Cancel this visit?</p>
                  <button
                    className="cta"
                    disabled={busy}
                    onClick={() => check(true)}
                  >
                    Yes, cancel visit
                  </button>
                  <button
                    className="request-tool"
                    disabled={busy}
                    onClick={() => ask(false)}
                  >
                    Keep visit
                  </button>
                </>
              ) : (
                <button
                  className="request-tool"
                  disabled={busy}
                  onClick={() => ask(true)}
                >
                  Cancel visit
                </button>
              ))}
            {!asking && (
              <button
                className="request-tool"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(url);
                    notice("Private link copied.");
                  } catch {
                    notice(url);
                  }
                }}
              >
                Copy private link
              </button>
            )}
          </div>
          <p role="status">
            {copied ||
              "Keep this link private. Anyone with it can check or cancel this visit."}
          </p>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="request-toolbar">
        <button
          className="request-tool"
          onClick={() => check()}
          disabled={busy}
        >
          {busy ? "Checking…" : "Refresh status"}
        </button>
        <a href={contact.tel}>Call {contact.phone}</a>
        <a href="/book/">Request another visit</a>
      </div>
    </article>
  );
}
