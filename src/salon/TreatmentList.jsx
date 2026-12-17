import React, { useState, useEffect } from "react";
import {
  ArrowUpRight,
  CaretDown,
  Phone,
  MagnifyingGlass,
} from "@phosphor-icons/react";
import { contact, services } from "./data";
import { treatmentSections, treatmentLink } from "./treatments";
import { useMenuPrices, formatPrice } from "./MenuPrice";
import "./treatments.css";

export function TreatmentList({ group, prices, artist, filter = "" }) {
  const words = filter.toLowerCase().trim().split(/\s+/);
  const sections = treatmentSections
    .filter((s) => !group || s.group === group)
    .map((s) => ({
      ...s,
      entries: s.entries.filter((t) => {
        const keywords = [
          t.name,
          t.parent,
          t.section,
          t.group,
          t.note,
          ...(t.aliases || []),
        ]
          .join(" ")
          .toLowerCase();
        return words.every((w) => keywords.includes(w));
      }),
    }))
    .filter((s) => s.entries.length);
  if (!sections.length)
    return (
      <p role="status">
        No matching treatments. Try a shorter name or{" "}
        <a className="inline-link" href={contact.tel}>
          call the salon
        </a>
        .
      </p>
    );
  return (
    <div className="treatment-list">
      {sections.map(({ section, entries }, i) => (
        <details key={section} open={!!filter || i === 0}>
          <summary>
            <span>{section}</span>
            <small>{entries.length}</small>
            <CaretDown size={18} aria-hidden="true" />
          </summary>
          {entries.map((t) => (
            <a
              key={t.id}
              id={t.id}
              className="treatment-link"
              href={t.call ? contact.tel : treatmentLink(t, artist)}
            >
              <span>
                <b>{t.name}</b>
                <small>
                  {[
                    t.minutes && t.minutes + " min",
                    t.call && "Call salon",
                    t.note,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </small>
              </span>
              <span className="treatment-cost">
                {prices[t.name] ? formatPrice(prices[t.name]) : "Ask salon"}
                {t.call ? (
                  <Phone aria-label="Call" size={16} />
                ) : (
                  <ArrowUpRight aria-label="Request a visit" size={16} />
                )}
              </span>
            </a>
          ))}
        </details>
      ))}
    </div>
  );
}

export function PriceFinder() {
  const prices = useMenuPrices();
  const [term, setTerm] = useState("");
  const [group, setGroup] = useState("");
  useEffect(() => {
    function reveal() {
      const target = document.getElementById(location.hash.slice(1));
      if (!target?.classList.contains("treatment-link")) return;
      target.closest("details").open = true;
      target.scrollIntoView({ block: "center" });
    }
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, []);
  return (
    <section className="price-finder" id="prices" aria-label="Service prices">
      <div>
        <div className="overline">Plan your visit</div>
        <h1 className="display">
          Service <em>prices.</em>
        </h1>
        <p>
          Select a treatment to request a visit. Prices are in USD. Your artist
          will confirm the final total, including any extras.
        </p>
        <label className="treatment-search">
          <MagnifyingGlass aria-hidden="true" size={21} />
          <input
            type="search"
            aria-label="Search treatments"
            value={term}
            placeholder="Try gel, highlights or brows"
            onChange={(e) => setTerm(e.target.value)}
          />
        </label>
        <div className="filters" role="group" aria-label="Filter treatments">
          {[{ id: "", shortName: "All" }, ...services].map((g) => (
            <button
              key={g.id}
              type="button"
              aria-pressed={group === g.id}
              onClick={() => setGroup(g.id)}
            >
              {g.shortName}
            </button>
          ))}
        </div>
      </div>
      <TreatmentList
        key={group + Boolean(term)}
        prices={prices}
        group={group}
        filter={term.trim()}
      />
    </section>
  );
}
