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
import { services, officialBooking } from "./data";
import { guest, saveVisit } from "./demo";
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
  const [stage, setStage] = useState("design"),
    [image] = useState(
      () => hair?.image || canvas?.toDataURL("image/jpeg", 0.87),
    );
  const [error, setError] = useState(""),
    [saving, setSaving] = useState(false),
    [receipt, setReceipt] = useState(null);
  const [notice, setNotice] = useState(""),
    [fallback, setFallback] = useState(false),
    [busy, setBusy] = useState(false);
  const heading = useRef(null);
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
  const preview = group?.id === "skin" ? "sarah" : group?.id || "salon";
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
      ...(key === "service" && groupFor(value) !== group ? { artist: "" } : {}),
      ...(key === "artist" || key === "service" ? { time: "" } : {}),
    }));
  }
  function go(target, message = "") {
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
  function submit(e) {
    e.preventDefault();
    if (saving || receipt) return;
    setSaving(true);
    try {
      const result = saveVisit({
        ...design,
        ...preferences,
        image,
        summary: hair?.summary || (canvas ? designText(design) : ""),
      });
      setReceipt(result);
      go("done");
    } catch (err) {
      if (err.conflict) {
        pick({ time: "" });
        go("time", err.message);
      } else setError(err.message || "Couldn’t save this sample visit.");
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
    ? ["Request", "saved."]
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
    onClose();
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
              {done ? "Booking demo" : "Demo · Step " + index + " of 3"}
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
            <img
              className="preview-shot"
              src={image || "/salon/" + preview + ".webp"}
              style={image ? undefined : { objectFit: "cover" }}
              alt={
                hair ? "Hair preview" : image ? "Your selected manicure" : ""
              }
            />
            {hair ? (
              <p className="chosen-look">{hair.summary}</p>
            ) : (
              children || (
                <p className="chosen-look">
                  {service} · {group?.name}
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
                  <select {...bind("service")}>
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
                        : "Add a sample preference…"
                    }
                  />
                </label>

                <button
                  type="button"
                  className="cta"
                  onClick={() => go("time")}
                >
                  Choose a time <ArrowRight weight="bold" size={18} />
                </button>
                <p className="visit-caption">
                  <a
                    style={{ textDecoration: "underline" }}
                    href="/pilot/"
                    onClick={() => {
                      sessionStorage.setItem(
                        "pilot-look",
                        JSON.stringify({
                          artist,
                          service,
                          notes: [
                            hair?.summary || (canvas ? designText(design) : ""),
                            notes,
                          ]
                            .filter(Boolean)
                            .join(" · ")
                            .slice(0, 500),
                        }),
                      );
                    }}
                  >
                    Try this look with pilot checkout
                  </a>
                  <br />
                  For a real visit,{" "}
                  <a
                    style={{ textDecoration: "underline" }}
                    href={officialBooking}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    open STX
                  </a>{" "}
                  and choose your professional there. Your design stays here.
                </p>
                <p className="visit-caption">
                  Try a sample appointment. Use fictional details only.{" "}
                  {canvas && "Notes appear on your design card."}
                </p>
              </>
            )}
            {when && (
              <>
                {back("design")}
                <p className="visit-summary">
                  {service} · {artist || "First available"}
                </p>
                <SchedulePicker
                  {...{ service, artist, date, time, error }}
                  onChange={pick}
                  onConfirm={() => go("review")}
                  confirmLabel="Review request"
                />
                <p className="visit-caption">
                  These sample times are separate from the salon’s calendar.
                </p>
              </>
            )}
            {review && (
              <form onSubmit={submit} noValidate>
                {back("time")}
                <p className="visit-summary">
                  {prettyDay(date)} · {prettyTime(time)} ET
                </p>
                <p className="visit-artist">
                  {service} · {artist || "First available artist"}
                </p>
                <div className="demo-guest">
                  <span>Sample guest</span>
                  <strong>{guest.name}</strong>
                  <span>{guest.phone}</span>
                </div>
                <p className="visit-caption">
                  This saves a demo request in this tab only. No appointment is
                  made and no one is contacted.
                </p>
                {error && (
                  <p className="slot-error" id="booking-error" role="alert">
                    {error}
                  </p>
                )}
                <button className="cta" type="submit" disabled={saving}>
                  {saving ? "Saving…" : "Save preview request"}
                  <ArrowRight weight="bold" size={18} />
                </button>
              </form>
            )}
            {done && (
              <div className="visit-success">
                <CheckCircle size={32} weight="fill" />
                <h3>Sample request · #{receipt.id}</h3>
                <p className="visit-summary">
                  {prettyDay(receipt.date)}
                  <br />
                  {prettyTime(receipt.time)} – {prettyTime(receipt.endTime)} ET
                </p>
                <p>
                  {service} with {receipt.assignedArtist}
                </p>
                <p className="visit-caption">
                  Your sample request is in this tab’s salon inbox. Try
                  approving or rescheduling it there. No real appointment was
                  made.
                </p>
                <TextLink
                  href={
                    "/requests?tech=" +
                    encodeURIComponent(receipt.assignedArtist)
                  }
                >
                  View {receipt.assignedArtist}’s demo alert
                </TextLink>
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
  return {
    artist: nailArtists.find((a) => a.id === params.get("artist"))?.name || "",
    service:
      {
        0: "Manicures",
        2: "Acrylic & Gel Extensions",
        3: "Custom Nail Art",
        4: "Fills & Repairs",
      }[Number(service ?? -1)] || "Custom Nail Art",
    date: params.get("date") || "",
    time: params.get("time") || "",
    notes: "",
  };
}
