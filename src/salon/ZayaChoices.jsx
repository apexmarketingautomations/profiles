import React, { useEffect, useState } from "react";
import { CaretDown, CheckCircle, CalendarBlank } from "@phosphor-icons/react";
import { cuts, portrait, tileStyle } from "./hair";
import { services } from "./data";
import { presets } from "./presets";
import { artistsFor, durationFor, prettyTime } from "./schedule";
import { findOpenings } from "./zayaSchedule";
import { label } from "./zayaLanguages";

const thumbnails = {
  "Soft bridal nails": "blush",
  "Bold going-out nails": "wine",
  "A polished pedicure": "pedicure",
  ...Object.fromEntries(Object.entries(presets).map(([id, p]) => [p.name, id])),
};
function Thumb({ name }) {
  const key = thumbnails[name];
  const cut = cuts.indexOf(name === "Copper French bob" ? "French bob" : name);
  if (key && key !== "pedicure")
    return (
      <img
        alt=""
        src={"/salon/" + key + "-detail.webp"}
        width="42"
        height="42"
      />
    );
  if (cut >= 0)
    return (
      <span aria-hidden="true" className="z-cut" style={tileStyle(2, cut)} />
    );
  if (name === "Low-maintenance hair")
    return <img alt="" src="/salon/hair-sm.webp" width="42" height="42" />;
  return null;
}

// The same salon render is used for the chat thumbnail, review and optional attachment.
// Only built-in preset names and tone choices are cached, never a guest's canvas.
const nailRenders = new Map();
function presetImage(key) {
  if (!nailRenders.has(key)) {
    const { preset, tone } = JSON.parse(key);
    const render = import("../Photo")
      .then((m) => m.renderManicure(presets[preset], tone))
      .then((c) => c.toDataURL("image/jpeg", 0.94))
      .catch((error) => {
        nailRenders.delete(key);
        throw error;
      });
    if (nailRenders.size >= 4)
      nailRenders.delete(nailRenders.keys().next().value);
    nailRenders.set(key, render);
  }
  return nailRenders.get(key);
}
export function useLookImage(look) {
  const [render, setRender] = useState(null);
  const key = look?.preset
    ? JSON.stringify({ preset: look.preset, tone: look.tone })
    : look?.style
      ? JSON.stringify(look.style)
      : "";
  useEffect(() => {
    if (!key) return;
    let active = true;
    const config = JSON.parse(key);
    const work = config.preset
      ? presetImage(key)
      : portrait(config).then((c) => c.toDataURL("image/jpeg", 0.94));
    work
      .then((url) => {
        if (active) setRender({ key, url });
      })
      .catch(() => {
        if (active) setRender({ key, url: "" });
      });
    return () => {
      active = false;
    };
  }, [key]);
  return render?.key === key ? render.url : "";
}

function Suggestion({ look, t, tryLook, canTry, design, service, compact }) {
  const image = useLookImage(look);
  const title =
    look.kind === "hair"
      ? look.title.split(" · ").map(t).join(" · ")
      : t(look.title);
  return (
    <div className="z-look">
      {image ? (
        <img src={image} alt="" width="56" height="56" />
      ) : (
        <CheckCircle size={24} />
      )}
      <span>
        <small>
          {compact
            ? t(service) + " · " + durationFor(service) + " min"
            : t("Selected look")}
        </small>
        <b>{title}</b>
      </span>
      {!look.matches &&
        (canTry ? (
          <button onClick={tryLook}>{t("Try this look")}</button>
        ) : design ? (
          <a href={design}>{t("Preview")}</a>
        ) : null)}
    </div>
  );
}

function SuggestExtra({ offer, accept, decline, t }) {
  const [price, quote] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    findOpenings(
      { service: offer.service },
      { pricingOnly: true, signal: controller.signal },
    )
      .then((result) => {
        if (!controller.signal.aborted) quote(result.amount);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [offer.service]);
  return (
    <aside className="z-offer" aria-label={t("Zaya’s suggestion")}>
      <b>
        {t(offer.service)} · {offer.duration} min
      </b>
      <p>{t(offer.pitch)}</p>
      <small>
        {offer.switchTo
          ? "+" + offer.extra + " min"
          : t("Separate appointment")}{" "}
        ·{" "}
        {price == null
          ? t("Ask for price")
          : t("From") + " $" + (price / 100).toFixed(2)}
      </small>
      <div>
        <button onClick={accept}>
          {offer.switchTo ? t("Switch service") : t("Plan it next")}
        </button>
        <button onClick={decline}>{t("No thanks")}</button>
      </div>
    </aside>
  );
}

export function ZayaChoices({
  turn,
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
}) {
  const t = (key) => label(key, lang);
  const {
    state,
    options = services.map((g) => g.name),
    slots = [],
    suggestions = [],
    design,
    conflict,
  } = turn;
  function reveal(event) {
    if (event.currentTarget.open)
      event.currentTarget.scrollIntoView({ block: "nearest" });
  }
  const service = state.service;
  const roster = service ? artistsFor(service).filter((p) => p.id) : [];
  const chips = (items, photo = false) => (
    <div className={"answers" + (photo ? " z-picks" : "")}>
      {items.map((name) => (
        <button
          key={name}
          aria-pressed={
            name === state.artist || name === state.notes || undefined
          }
          onClick={() => ask(name)}
        >
          {photo && <Thumb name={name} />}
          {t(name)}
        </button>
      ))}
    </div>
  );
  const href = design ? design + "&lang=" + lang : "";
  return (
    <>
      {turn.book && look && (
        <Suggestion
          {...{ look, t, canTry, tryLook, service }}
          compact={!!turn.advice}
          design={href}
        />
      )}
      {slots.length > 0 && (
        <div className="z-times">
          {slots.map((s) => (
            <button key={s.time} onClick={() => book(s)}>
              <b>{prettyTime(s.time)}</b>
              <small>{t(s.assignedArtist)}</small>
            </button>
          ))}
          <p className="z-meta">
            {t("Choose a time to review your request.")}{" "}
            {t("Times are in Fort Myers. The salon confirms your request.")}
          </p>
        </div>
      )}
      {!!turn.links?.length && (
        <div className="z-links">
          {turn.links.map(([name, url]) => (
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
      {!turn.book &&
        chips(
          options,
          turn.kind === "looks" ||
            turn.kind === "cuts" ||
            options.some((x) => thumbnails[x]),
        )}
      {turn.book && (
        <>
          {!!slots.length &&
            chips(options.filter((x) => x !== "First available"))}
          {!slots.length &&
            !look &&
            suggestions.length > 0 &&
            !state.notes &&
            chips(suggestions, true)}
          <div className="z-edits">
            {roster.length > 0 && (
              <details open={conflict || undefined} onToggle={reveal}>
                <summary>
                  <CaretDown />
                  {t(state.artist ? "Change artist" : "Choose an artist")}
                </summary>
                {chips([...roster.map((p) => p.name), "First available"])}
              </details>
            )}
            {!!suggestions.length && (look || state.notes) && (
              <details onToggle={reveal}>
                <summary>
                  <CaretDown />
                  {t("Other looks")}
                </summary>
                {chips(suggestions, true)}
              </details>
            )}
            <button onClick={editService}>{t("Change service")}</button>
            {design && !look && !canTry && (
              <a href={href}>
                {t(
                  design.startsWith("/hair") ? "Hair studio" : "Nail designer",
                )}
              </a>
            )}
            {(!look || turn.lookup) && (
              <button onClick={() => book()}>{t("Full calendar")}</button>
            )}
          </div>
          {offer && (
            <SuggestExtra
              key={offer.service}
              {...{ offer, accept, decline, t }}
            />
          )}
          {followUp && (
            <div className="z-next" role="status">
              {t(followUp)} · {t("Separate appointment")}{" "}
              <button onClick={decline}>{t("Remove")}</button>
            </div>
          )}
        </>
      )}
    </>
  );
}

export function NextStep({ turn, lang, ask, designer }) {
  const t = (key) => label(key, lang);
  const currentLook = designer && ["welcome", "current"].includes(turn.kind);
  if (!currentLook && (!turn.book || turn.slots?.length)) return null;
  return (
    <div className="z-primary">
      <button className="cta" onClick={() => ask("Find an opening")}>
        <CalendarBlank size={19} />
        {t(currentLook ? "Find times for my look" : "Find an opening")}
      </button>
    </div>
  );
}
