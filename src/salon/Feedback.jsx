import React, { useState, useEffect } from "react";
import { team, contact } from "./data";
import { feedbackTopics } from "./draftTypes";
import "./office.css";
import { sitesOrigin, railwayOrigin } from "./host.js";
const feedbackUrl =
  (globalThis.location?.origin === railwayOrigin ? sitesOrigin : "") +
  "/api/feedback";
const feedbackOptions = {
  credentials: "omit",
  referrerPolicy: "origin",
  redirect: "error",
  cache: "no-store",
};
export const maps =
  "https://www.google.com/maps/search/?api=1&query=" +
  encodeURIComponent(
    contact.name + " " + contact.street + " " + contact.city + " FL",
  );
export const techName = (id) => team.find((p) => p.id === id)?.name || "Salon";
export function Technician({ value = "", change }) {
  return (
    <label>
      Technician
      <select
        name="tech"
        defaultValue={value}
        onChange={(e) => change?.(e.target.value)}
      >
        <option value="">Salon / unspecified</option>
        {team.map((t) => (
          <option key={t.id} value={t.id}>
            {t.name}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Fields({ tech, manual = false }) {
  return (
    <>
      <div className="office-actions">
        <Technician value={tech} />
        <label>
          Topic
          <select name="topic">
            {feedbackTopics.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Rating
        <select required name="rating" defaultValue="">
          <option value="" disabled>
            Choose a rating
          </option>
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>
              {n} out of 5
            </option>
          ))}
        </select>
      </label>
      <label>
        {manual ? "Review text" : "How was your visit?"}
        <textarea
          required
          rows={4}
          maxLength={1500}
          name="message"
          placeholder="Please leave out health and payment details."
        />
      </label>
      <label>
        {manual
          ? "Public reviewer name (optional)"
          : "Email or phone for a reply (optional)"}
        <input name="contact" maxLength={150} />
      </label>
    </>
  );
}
export const fields = (e) => {
  const f = Object.fromEntries(new FormData(e.currentTarget));
  return { ...f, rating: Number(f.rating) };
};
export default function Feedback() {
  const [link, set] = useState(""),
    [status, update] = useState("");
  const params = new URLSearchParams(location.search);
  const token = params.get("r") || "";
  useEffect(() => {
    fetch(feedbackUrl, feedbackOptions)
      .then((r) => r.json())
      .then((d) => set(d.link || ""))
      .catch(() => {});
  }, []);
  const post = (data) =>
    fetch(feedbackUrl, {
      ...feedbackOptions,
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, token }),
    });
  async function submit(e) {
    e.preventDefault();
    const body = fields(e);
    update("Sending…");
    try {
      const r = await post(body);
      const result = await r.json();
      update(r.ok && result.ok ? "done" : result.error || "Please try again.");
    } catch {
      update("Could not confirm delivery. Check your connection.");
    }
  }
  return (
    <div className="office">
      <div className="office-bar">
        <a href="/" className="word">
          Profiles <em>Downtown</em>
        </a>
        <a href="/">Back to salon</a>
      </div>
      <main>
        <div className="eyebrow">Fort Myers · Guest feedback</div>
        <h1>
          How did <em>we do?</em>
        </h1>
        <div className="panel">
          <h2>Share on Google</h2>
          <p>
            We welcome honest reviews of every visit.{" "}
            {link
              ? ""
              : "Choose Profiles Downtown at 2282 First St in Maps, then select Reviews and Write a review."}
          </p>
          <a
            className="pink"
            href={link || maps}
            target="_blank"
            rel="noreferrer"
            onClick={() => {
              if (token) post({ action: "click" }).catch(() => {});
            }}
          >
            {link ? "Review on Google" : "Open Google Maps"}
          </a>
        </div>
        <br />
        <div className="panel">
          <h2>Tell us privately</h2>
          {status === "done" ? (
            <p role="status">
              Thank you. Your message is in the salon’s private inbox.
            </p>
          ) : (
            <form onSubmit={submit}>
              <p>
                This goes directly to salon staff and stays off Google. Both
                options are open to everyone.
              </p>
              <Fields tech={params.get("tech") || ""} />
              <p>
                Leave contact information only if you agree to a follow-up about
                this visit.
              </p>
              <button className="pink" disabled={status === "Sending…"}>
                Send privately
              </button>
              <p role="status">{status}</p>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
