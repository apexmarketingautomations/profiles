import { ownerBooking, ownerNotice, services } from "./data";
import { TreatmentList } from "./TreatmentList";
import { MenuPrice, useMenuPrices } from "./MenuPrice";
import { tileStyle } from "./hair";
import React from "react";
import { ArrowUpRight } from "@phosphor-icons/react";
import { Image, BookLink, TextLink } from "./Elements";

export function ArtistPage({ person: p }) {
  const prices = useMenuPrices(!!p.services.length);
  return (
    <section className="profile-page">
      <div className="wrap">
        <Image id={p.photo} urgent sizes="(max-width:740px) 92vw, 42vw" />
        <div>
          <a href={"/team#" + p.id}>← All artists</a>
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
          {p.requestOnly ? (
            <>
              <BookLink href={ownerBooking}>
                Request a visit with {p.name}
              </BookLink>
              <p className="fine">{ownerNotice}</p>
            </>
          ) : (
            p.services.map((id) => (
              <BookLink
                key={id}
                href={"/book?artist=" + p.id + "&service=" + id + "&start=1"}
              >
                Book {id} with {p.name}
              </BookLink>
            ))
          )}
          {!!p.services.length && (
            <nav className="artist-menu" aria-label={"Services with " + p.name}>
              {services
                .filter((g) => p.services.includes(g.id))
                .map((g) => (
                  <details key={g.id} name="artist-services">
                    <summary>
                      {g.name}
                      <span aria-hidden="true">+</span>
                    </summary>
                    <TreatmentList group={g.id} prices={prices} artist={p.id} />
                    <div className="overline">General requests</div>
                    {g.items.map((item, i) => (
                      <a
                        key={item.name}
                        href={
                          "/book/?artist=" +
                          p.id +
                          "&service=" +
                          g.id +
                          "&item=" +
                          i +
                          "&start=1"
                        }
                      >
                        <span>
                          {item.name} <MenuPrice cents={prices[item.name]} />
                        </span>
                        <ArrowUpRight size={17} aria-hidden="true" />
                      </a>
                    ))}
                  </details>
                ))}
            </nav>
          )}
          {p.services.includes("nails") && (
            <TextLink href={"/nail-designer?artist=" + p.id}>
              Design nails with {p.name}
            </TextLink>
          )}
          {p.services.includes("hair") && (
            <TextLink href={"/hair-designer?artist=" + p.id}>
              Design hair with {p.name}
            </TextLink>
          )}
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
