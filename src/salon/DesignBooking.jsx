import { useLookImage } from "./ZayaChoices";
import { nextVisitHref } from "./zayaVisit";
import { TextChoices, PolicyLinks } from "./TextChoices";
import { motion } from "motion/react";
import { fluid } from "./Interactions";
import React, { useRef, useState, useEffect } from "react";
import {
  ArrowLeft,
  ArrowRight,
  DownloadSimple,
  Copy,
  CheckCircle,
  ShareNetwork,
} from "@phosphor-icons/react";
import { bookingContact, rememberContact } from "./chatContact.js";
import { useMenuPrices, formatPrice } from "./MenuPrice";
import { optionFor, treatmentFor, treatmentSections } from "./treatments";
import { services, owner, ownerNotice } from "./data";
import { appointment, visitPath, previewJPEG } from "./appointments.js";
import {
  groupFor,
  nailServices,
  nailArtists,
  prettyDay,
  prettyTime,
} from "./schedule";
import { ArtistSelect, SchedulePicker } from "./SchedulePicker";
import Reference from "./Reference";
import { references } from "./presets";
import { Dialog, TextLink } from "./Elements";
import { designText, designCard } from "../designCard";

export function DesignBooking({
  hair,
  canvas,
  look,
  finish,
  tone,
  onClose,
  children,
  preferences,
  setPreferences,
}) {
  const [stage, setStage] = useState(
      preferences.fromChat && preferences.date && preferences.time
        ? "time"
        : "design",
    ),
    [studioImage] = useState(
      () => hair?.image || canvas?.toDataURL("image/jpeg", 0.87),
    );
  const inspiration = preferences.inspiration;
  const referenceImage = useLookImage(inspiration);
  const image = studioImage || referenceImage;
  const recheck = useRef(
    !!(preferences.fromChat && preferences.date && preferences.time),
  );
  const [error, setError] = useState(""),
    [saving, setSaving] = useState(false),
    [receipt, setReceipt] = useState(null);
  const [notice, setNotice] = useState(""),
    [fallback, setFallback] = useState(false),
    [busy, setBusy] = useState(false);
  const heading = useRef(null);
  const token = useRef("");
  const [estimate, quote] = useState(null);
  const [programs, offer] = useState({});
  const [guest, setGuest] = useState(
    () => bookingContact() || { name: "", phone: "" },
  );
  const galleryReturn = useRef(null);
  // A nested dialog can scroll its parent while restoring focus on phones.
  // Keep the visitor at the original offset, including on a short screen.
  function rememberGalleryPosition({ target, currentTarget }) {
    const source = target.closest(".reference button");
    const modal = currentTarget.closest("dialog");
    if (source && source.closest("dialog") === modal)
      galleryReturn.current = { source, modal, offset: modal.scrollTop };
  }
  function restoreGalleryPosition({ target }) {
    const saved = galleryReturn.current;
    if (saved?.source !== target) return;
    galleryReturn.current = null;
    requestAnimationFrame(() => {
      if (saved.modal.open && document.activeElement === saved.source)
        saved.modal.scrollTop = saved.offset;
    });
  }
  const { artist, service, notes, date, time } = preferences;
  const design = { look, finish: finish?.name, tone };
  const group = groupFor(service);
  const prices = useMenuPrices();
  const selected = treatmentFor(service);
  const byRequest = artist === owner.name;
  const preview = byRequest
    ? owner.photo
    : group?.id === "skin"
      ? "sarah"
      : group?.id || "salon";
  const options = {
    ...design,
    service,
    artist,
    notes,
    reference: references[preferences.reference]?.title,
  };
  function update(key, value) {
    setPreferences((v) => ({
      ...v,
      [key]: value,
      ...(key === "service" && v.service !== value
        ? {
            followUp: null,
            inspiration: null,
            ...(v.inspiration ? { notes: "" } : {}),
          }
        : {}),
      ...(key === "service" && !byRequest && groupFor(value) !== group
        ? { artist: "" }
        : {}),
      ...(key === "artist" || key === "service" ? { time: "" } : {}),
    }));
  }
  function go(target, message = "") {
    recheck.current = false;
    setNotice("");
    setFallback(false);
    setError(message);
    setStage(target);
  }
  function pick(slot) {
    setError("");
    setPreferences((v) => ({ ...v, ...slot }));
  }
  const bind = (key) => ({
    value: preferences[key],
    onChange: (e) => update(key, e.target.value),
  });
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    const dialog = heading.current?.closest("dialog");
    if (dialog) dialog.scrollTop = 0;
  }, [stage]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(designText(options));
      setNotice("Design details copied.");
      setFallback(false);
    } catch {
      setFallback(true);
      setNotice("Select the text below to copy your design.");
    }
  }
  async function download(share = false) {
    setBusy(true);
    setNotice("");
    try {
      const blob = await designCard(canvas, options);
      const file = new File([blob], "profiles-manicure.png", {
        type: "image/png",
      });
      if (share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: "My Profiles Downtown manicure",
        });
        return;
      }
      const url = URL.createObjectURL(blob),
        a = document.createElement("a");
      a.href = url;
      a.download = file.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      setNotice("Your design card is ready. Keep it for your appointment.");
    } catch (e) {
      if (e.name !== "AbortError")
        setNotice("Couldn’t create a picture. Copy the details instead.");
    } finally {
      setBusy(false);
    }
  }
  async function submit(e) {
    e.preventDefault();
    if (saving || receipt) return;
    setSaving(true);
    try {
      const fields = new FormData(e.currentTarget);
      token.current ||= crypto.randomUUID();
      const result = await appointment({
        action: "request",
        token: token.current,
        name: guest.name,
        phone: guest.phone,
        consent: fields.has("consent"),
        smsForm: "booking-v2",
        textConsent: !!programs.textUpdates && fields.has("textConsent"),
        reviewConsent: !!programs.reviewTexts && fields.has("reviewConsent"),
        offerConsent: !!programs.offerTexts && fields.has("offerConsent"),
        website: fields.get("website"),
        service,
        artist: artist || "",
        date,
        time,
        notes: notes || "",
        estimate,
        photo: image && fields.has("preview") ? await previewJPEG(image) : null,
        design: [
          hair?.summary ||
            inspiration?.summary ||
            (canvas ? designText(design) : ""),
          options.reference,
        ]
          .filter(Boolean)
          .join(" · ")
          .slice(0, 1000),
      });
      try {
        sessionStorage.setItem("salon-visit", token.current);
      } catch {
        /* The private link is always displayed. */
      }
      rememberContact(null);
      setReceipt(result);
      go("done");
    } catch (err) {
      if (err.conflict) {
        pick({ time: "" });
        go("time", err.message);
      } else setError(err.message || "Couldn’t send your request.");
    } finally {
      setSaving(false);
    }
  }
  const done = stage === "done",
    when = stage === "time",
    review = stage === "review",
    first = stage === "design";
  const index = when ? 2 : first ? 1 : 3;
  const [title, emphasis] = done
    ? ["Request", "received."]
    : when
      ? ["Choose your", "time."]
      : review
        ? ["Your", "visit."]
        : canvas
          ? ["Book this", "design."]
          : ["Plan your", "visit."];
  function close() {
    if (saving) return;
    if (done)
      setPreferences((v) => ({
        ...v,
        date: "",
        time: "",
        notes: "",
      }));
    onClose(done);
  }
  const back = (target) => (
    <button
      type="button"
      className="visit-back"
      onClick={() => go(target)}
      disabled={saving}
    >
      <ArrowLeft size={16} />
      {target === "time" ? "Change time" : "Service details"}
    </button>
  );
  return (
    <Dialog
      label={canvas ? "Book this design" : "Plan your visit"}
      extra="booking-studio"
      onClose={close}
    >
      <div className="visit-shell">
        <div className="visit-top">
          <div className="visit-progress">
            <span>
              {done ? "Profiles Downtown" : "Step " + index + " of 3"}
            </span>
            {!done && (
              <div aria-hidden="true">
                {[1, 2, 3].map((n) => (
                  <span key={n} className={n <= index ? "filled" : ""} />
                ))}
              </div>
            )}
          </div>
          <h2 className="display" tabIndex={-1} ref={heading}>
            {title} <em>{emphasis}</em>
          </h2>
        </div>
        <div className="visit-layout">
          <div
            className="visit-proof"
            onClickCapture={rememberGalleryPosition}
            onFocusCapture={restoreGalleryPosition}
          >
            {inspiration && !image ? (
              <div className="z-proof" role="status">
                Style reference · {inspiration.title}
              </div>
            ) : (
              <img
                className="preview-shot"
                src={image || "/salon/" + preview + ".webp"}
                style={image ? undefined : { objectFit: "cover" }}
                alt={
                  hair || inspiration?.kind === "hair"
                    ? "Hair preview"
                    : image
                      ? "Your selected manicure"
                      : ""
                }
              />
            )}
            {hair || inspiration ? (
              <p className="chosen-look">
                {hair?.summary || inspiration.summary}
              </p>
            ) : (
              children || (
                <p className="chosen-look">
                  {byRequest
                    ? "Randi-Jo · Owner & Licensed Cosmetologist"
                    : service + " · " + group?.name}
                </p>
              )
            )}
            <Reference id={preferences.reference} />
            {canvas && (first || done) && (
              <div className="visit-tools">
                <button
                  type="button"
                  onClick={() => download()}
                  disabled={busy}
                >
                  <DownloadSimple /> Save image
                </button>
                <button type="button" onClick={copy}>
                  <Copy /> Copy details
                </button>
                {navigator.share && navigator.canShare && (
                  <button
                    type="button"
                    onClick={() => download(true)}
                    disabled={busy}
                  >
                    <ShareNetwork /> Share
                  </button>
                )}
              </div>
            )}
            <div className="visit-help" role="status">
              {notice}
            </div>
            {(first || done) && fallback && (
              <textarea
                aria-label="Design details"
                rows={5}
                readOnly
                value={designText(options)}
                onFocus={(e) => e.target.select()}
              />
            )}
          </div>
          <motion.div
            initial={{ opacity: 0.55, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={fluid}
            className="visit-fields"
            key={stage}
          >
            {first && (
              <>
                <label>
                  Service
                  <select {...bind("service")} required>
                    {!service && (
                      <option disabled value="">
                        Choose a service to request
                      </option>
                    )}
                    {treatmentSections
                      .filter((s) =>
                        hair
                          ? s.group === "hair"
                          : canvas
                            ? s.group === "nails" && s.parent !== "Pedicures"
                            : true,
                      )
                      .map(({ section, entries }) => {
                        const choices = entries.filter((t) => !t.call);
                        return (
                          choices.length > 0 && (
                            <optgroup key={section} label={section}>
                              {choices.map((t) => (
                                <option key={t.id} value={t.name}>
                                  {t.name} · {t.minutes} min
                                  {prices[t.name]
                                    ? " · " + formatPrice(prices[t.name])
                                    : ""}
                                </option>
                              ))}
                            </optgroup>
                          )
                        );
                      })}
                    {hair
                      ? services
                          .find((g) => g.id === "hair")
                          .items.map((item) => (
                            <option key={item.name}>{item.name}</option>
                          ))
                      : canvas
                        ? nailServices.map((item) => (
                            <option key={item.name}>{item.name}</option>
                          ))
                        : services.map((g) => (
                            <optgroup label={g.name} key={g.id}>
                              {g.items.map((item) => (
                                <option key={item.name}>{item.name}</option>
                              ))}
                            </optgroup>
                          ))}
                  </select>
                </label>
                {selected && (
                  <p className="visit-caption">
                    {selected.minutes} min ·{" "}
                    {prices[service]
                      ? "From " + formatPrice(prices[service])
                      : "Confirm price with the salon"}
                    {selected.note && " · " + selected.note}
                  </p>
                )}
                <ArtistSelect
                  service={service}
                  artist={artist}
                  onChange={(v) => update("artist", v)}
                />
                <label>
                  Notes for your artist <span>Optional</span>
                  <textarea
                    {...bind("notes")}
                    maxLength={240}
                    rows={2}
                    placeholder={
                      canvas
                        ? "Try “Match both thumbs to the ring finger”"
                        : "Tell us about your preferred style…"
                    }
                  />
                </label>

                <button
                  type="button"
                  className="cta"
                  disabled={!service}
                  onClick={() => go("time")}
                >
                  Choose a time <ArrowRight weight="bold" size={18} />
                </button>
                <p className="visit-caption">
                  {byRequest
                    ? ownerNotice
                    : "Request a time directly with the salon. Your artist will review your preferences before confirming."}
                </p>
              </>
            )}
            {when && (
              <>
                {back("design")}
                <p className="visit-summary">
                  {service} · {artist || "First available"}
                </p>
                {preferences.fromChat && notes && !inspiration && (
                  <p className="visit-caption">{notes}</p>
                )}
                <SchedulePicker
                  {...{ service, artist, date, time, error }}
                  recheck={recheck}
                  onChange={pick}
                  onConfirm={(value, enabled) => {
                    recheck.current = false;
                    offer(enabled);
                    quote(value);
                    go("review");
                  }}
                  confirmLabel="Review request"
                />
                <p className="visit-caption">
                  {byRequest
                    ? "Your preferred time will go to Randi-Jo for review."
                    : "Choose a preferred start time. The salon will confirm your visit."}
                </p>
              </>
            )}
            {review && (
              <form onSubmit={submit}>
                {back("time")}
                <p className="visit-summary">
                  {prettyDay(date)} · {prettyTime(time)} ET
                </p>
                <p className="visit-artist">
                  {service} · {artist || "First available artist"}
                </p>
                {preferences.fromChat && notes && !inspiration && (
                  <p className="visit-caption">{notes}</p>
                )}
                {preferences.followUp && (
                  <p className="visit-caption z-separate">
                    {preferences.followUp} will need a separate request. Only{" "}
                    {service} is included here.
                  </p>
                )}
                {estimate != null && (
                  <p className="visit-caption">
                    From ${(estimate / 100).toFixed(2)} · Your artist will
                    confirm the final price.
                  </p>
                )}
                <label>
                  Your name
                  <input
                    autoComplete="name"
                    name="name"
                    required
                    maxLength={80}
                    value={guest.name}
                    onChange={(e) =>
                      setGuest({ ...guest, name: e.target.value })
                    }
                  />
                </label>
                <label>
                  US phone number
                  <input
                    autoComplete="tel"
                    type="tel"
                    name="phone"
                    required
                    maxLength={26}
                    value={guest.phone}
                    onChange={(e) =>
                      setGuest({ ...guest, phone: e.target.value })
                    }
                  />
                </label>
                <input type="hidden" name="website" defaultValue="" />
                {image && (
                  <label className="visit-consent">
                    <input type="checkbox" name="preview" defaultChecked />
                    Attach this design preview for my artist.
                  </label>
                )}
                <label className="visit-consent">
                  <input type="checkbox" name="consent" required />I agree to
                  share my details and any design notes with Profiles Downtown
                  so the salon can contact me about this request.
                </label>
                <TextChoices programs={programs} />
                {!programs.textUpdates &&
                  !programs.reviewTexts &&
                  !programs.offerTexts && <PolicyLinks />}
                <p className="visit-caption">
                  {byRequest
                    ? "Your request is pending until the salon confirms your time with Randi-Jo."
                    : "Your request is pending until the salon confirms it."}{" "}
                  No payment is taken.
                </p>
                {error && (
                  <p className="slot-error" id="booking-error" role="alert">
                    {error}
                  </p>
                )}
                <button className="cta" type="submit" disabled={saving}>
                  {saving ? "Sending…" : "Request appointment"}
                  <ArrowRight weight="bold" size={18} />
                </button>
              </form>
            )}
            {done && (
              <div className="visit-success">
                <CheckCircle size={32} weight="fill" />
                <h3>
                  {receipt.status} · #{receipt.id.slice(0, 8)}
                </h3>
                <p className="visit-summary">
                  {prettyDay(receipt.date)}
                  <br />
                  {prettyTime(receipt.time)} – {prettyTime(receipt.endTime)} ET
                </p>
                <p>
                  {receipt.service} with {receipt.assignedArtist}
                </p>
                <p className="visit-caption">
                  Save this private link to check your status or cancel. Anyone
                  with the link can manage this visit.
                </p>
                <TextLink href={visitPath(token.current)}>
                  View my appointment
                </TextLink>
                <div className="visit-tools">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(
                          location.origin + visitPath(token.current),
                        );
                        setNotice("Private appointment link copied.");
                      } catch {
                        setNotice(
                          "Open your appointment and bookmark the page.",
                        );
                      }
                    }}
                  >
                    Copy private link
                  </button>
                </div>
                {preferences.followUp && (
                  <div className="z-follow">
                    <strong>Next up · {preferences.followUp}</strong>
                    <p>
                      Save your private link first. This service needs a
                      separate request.
                    </p>
                    <a
                      className="cta secondary"
                      target="_blank"
                      rel="noreferrer"
                      href={nextVisitHref(
                        preferences.followUp,
                        receipt.assignedArtist,
                      )}
                    >
                      Plan {preferences.followUp}
                    </a>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </Dialog>
  );
}
export function defaultPreferences() {
  const params = new URLSearchParams(location.search);
  const service = params.get("service") === "nails" ? params.get("item") : null;
  const selected = optionFor(params.get("option"), "nails");
  return {
    artist: nailArtists.find((a) => a.id === params.get("artist"))?.name || "",
    service:
      (selected && selected.parent !== "Pedicures" && selected.name) ||
      {
        0: "Manicures",
        2: "Acrylic & Gel Extensions",
        3: "Custom Nail Art",
        4: "Fills & Repairs",
      }[Number(service ?? -1)] ||
      "Custom Nail Art",
    date: params.get("date") || "",
    time: params.get("time") || "",
    notes: "",
  };
}
