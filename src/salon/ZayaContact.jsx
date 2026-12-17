import React, { useRef, useState } from "react";
import { LockKey } from "@phosphor-icons/react";
import { appointment } from "./appointments.js";
import { usPhone, validName } from "./chatContact.js";
import { label } from "./zayaLanguages.js";

export default function ZayaContact({ lang, onSave, onSkip }) {
  const t = (key) => label(key, lang);
  const [busy, wait] = useState(false);
  const [issue, warn] = useState("");
  const lock = useRef(false);
  async function submit(event) {
    event.preventDefault();
    if (lock.current) return;
    const data = new FormData(event.currentTarget);
    const name = data.get("guestName")?.trim();
    const phone = usPhone(data.get("guestPhone"));
    if (!validName(name) || !phone) {
      warn("Enter your name and a 10-digit US number.");
      return;
    }
    lock.current = true;
    wait(true);
    warn("");
    try {
      const result = await appointment({
        action: "introduce",
        name,
        phone,
        form: "zaya-v1",
        consent: true,
        website: data.get("website"),
      });
      if (!result.ok) throw Error();
      onSave({ name, phone });
    } catch {
      warn("Couldn’t save your details. Try again or skip for now.");
    } finally {
      wait(false);
      lock.current = false;
    }
  }
  return (
    <form
      className="z-contact"
      method="post"
      onSubmit={submit}
      aria-label={t("Contact details")}
      aria-busy={busy}
    >
      <div className="z-contact-title">
        <strong>{t("Who am I planning for?")} 💕</strong>
        <button type="button" disabled={busy} onClick={onSkip}>
          {t("Skip")}
        </button>
      </div>
      <div className="z-contact-fields">
        <label>
          {t("Your name")}
          <input
            name="guestName"
            autoComplete="name"
            required
            maxLength={80}
            disabled={busy}
          />
        </label>
        <label>
          {t("US phone number")}
          <input
            name="guestPhone"
            type="tel"
            autoComplete="tel"
            required
            maxLength={26}
            disabled={busy}
          />
        </label>
      </div>
      <input type="hidden" name="website" defaultValue="" />
      <p>
        {t(
          "Share with Profiles Downtown for help with this visit and to prefill booking. No marketing texts.",
        )}{" "}
        <a href="/privacy/" target="_blank" rel="noreferrer">
          {t("Privacy policy")}
        </a>
      </p>
      {issue && <p role="alert">{t(issue)}</p>}
      <button className="z-share" type="submit" disabled={busy}>
        <LockKey size={16} weight="bold" aria-hidden="true" />
        {busy ? t("Saving…") : t("Share with salon")}
      </button>
    </form>
  );
}
