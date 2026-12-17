import { tileStyle } from "./hair";
import React from "react";
import { ArrowUpRight } from "@phosphor-icons/react";
import { Image, BookLink, TextLink } from "./Elements";
import { officialBooking } from "./data";

export function ArtistPage({ person: p }) {
  const [primary] = p.services;
  return (
    <section className="profile-page">
      <div className="wrap">
        <Image id={p.photo} urgent sizes="(max-width:740px) 92vw, 42vw" />
        <div>
          <a href={"/team" + (primary ? "#" + p.id : "")}>← All artists</a>
          <div className="overline">{p.role}</div>
          <h1 className="display">
            {p.name}
            <em>.</em>
          </h1>
          {p.experience && (
            <strong>
              {p.experience}
              {/^\d/.test(p.experience) ? " of experience" : ""}
            </strong>
          )}
          <p>{p.bio}</p>
          {p.story && <p>{p.story}</p>}
          {p.services.map((id) => (
            <BookLink
              key={id}
              href={"/book?artist=" + p.id + "&service=" + id + "&start=1"}
            >
              Book {id} with {p.name}
            </BookLink>
          ))}
          {primary === "nails" && (
            <TextLink href={"/nail-designer?artist=" + p.id}>
              Design nails with {p.name}
            </TextLink>
          )}
          <aside className="stx">
            <a href={officialBooking} target="_blank" rel="noopener noreferrer">
              Official salon booking ↗
            </a>
            <p>
              Real appointments are made in STX. Choose your professional there.
              This preview sends no details.
            </p>
          </aside>
        </div>
      </div>
    </section>
  );
}
export function HairFeature() {
  return (
    <section className="wrap hair-entry">
      <div>
        <div className="overline">Interactive hair designer</div>
        <h2 className="display">
          Find your <em>style.</em>
        </h2>
        <p>
          Explore 15 cuts on three models. Mix shades, try highlights and save a
          look for your stylist.
        </p>
        <a className="cta" href="/hair-designer">
          Design your hair <ArrowUpRight />
        </a>
      </div>
      <a
        href="/hair-designer"
        className="hair-triptych"
        aria-label="Open hair studio"
      >
        {[0, 1, 2].map((m, i) => (
          <span key={m} style={tileStyle(m, [8, 1, 12][i])} />
        ))}
      </a>
    </section>
  );
}
