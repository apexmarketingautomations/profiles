import { MotionConfig, motion } from "motion/react";
import { fluid } from "./Interactions";
import React, { useState, useEffect } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  MapPin,
  Clock,
  FacebookLogo,
} from "@phosphor-icons/react";
import {
  Dialog,
  Header,
  Footer,
  MobileActions,
  BookLink,
  DesignerLink,
  TextLink,
  Directions,
  Call,
  Image,
} from "./Elements";
import { contact, services, team, owner, shop } from "./data";
import { enterSections } from "./motion";
import Gallery from "./Gallery";
import Requests from "./Requests";
import { lazy, Suspense } from "react";
const BookingDialog = lazy(() =>
  import("./DesignBooking.jsx").then((m) => ({ default: m.DesignBooking })),
);

import { Campaign, TryOn } from "./Campaign";
function Services({ home = false }) {
  return (
    <section
      className={"wrap service-block section-space " + (home ? "is-home" : "")}
    >
      <div className="section-head">
        {home ? (
          <>
            <h2 className="display">
              Our <em>services.</em>
            </h2>
            <TextLink href="/services">All services</TextLink>
          </>
        ) : (
          <h1 className="display">
            Salon <em>services.</em>
          </h1>
        )}
      </div>
      {!home && (
        <p className="lede">
          Choose a service to explore your options. For pricing or help planning
          your visit, call{" "}
          <a className="inline-link" href={contact.tel}>
            {contact.phone}
          </a>
          .
        </p>
      )}
      <div className="services-grid">
        {services.map((s, i) => (
          <a
            className={"service-tile service-" + s.id}
            href={s.path}
            key={s.id}
          >
            <div className="tile-image">
              <span className="folio" aria-hidden="true">
                0{i + 1}
              </span>
              <Image
                id={s.id === "skin" ? "sarah" : s.id}
                sizes={
                  s.id === "lashes" ? "100vw" : "(max-width:950px) 46vw, 25vw"
                }
                urgent={!home && i === 0}
                alt=""
              />
            </div>
            <div className="tile-details">
              {home ? <h3>{s.name}</h3> : <h2>{s.name}</h2>}
              <ArrowUpRight weight="bold" size={21} />
            </div>
            {!home && <p>{s.description}</p>}
          </a>
        ))}
      </div>
    </section>
  );
}
function VisitBand() {
  return (
    <aside className="visit-band">
      <div className="wrap">
        <div>
          <h2 className="display">
            See you <em>downtown.</em>
          </h2>
          <p>{contact.address}</p>
        </div>
        <div className="cta-row">
          <Directions />
          <BookLink>Book a visit</BookLink>
        </div>
      </div>
    </aside>
  );
}
function ServicePage({ service: s }) {
  const nail = s.id === "nails";
  return (
    <>
      <div className="wrap page-top">
        <a className="crumb" href="/services">
          <ArrowLeft />
          All services
        </a>
        <section className="duo menu-panel">
          <Image
            id={s.id === "skin" ? "sarah" : s.id}
            urgent
            className={"menu-shot menu-" + s.id}
          />
          <div>
            <h1 className="display">
              {s.name}
              <em>.</em>
            </h1>
            <p>{s.description}</p>
            <div className="cta-row">
              <BookLink href={"/book?service=" + s.id}>
                Book {s.shortName.toLowerCase()}
              </BookLink>
              {nail ? <DesignerLink /> : <Call />}
            </div>
            <div className="servicelist">
              {s.items.map((item, i) => (
                <a
                  key={item.name}
                  href={"/book?service=" + s.id + "&item=" + i}
                >
                  <div>
                    <h2>{item.name}</h2>
                    <p>{item.description}</p>
                  </div>
                  <ArrowUpRight size={19} />
                </a>
              ))}
            </div>
            <p className="fine">
              For timing and a price based on your visit, call{" "}
              <a className="inline-link" href={contact.tel}>
                {contact.phone}
              </a>
              .
            </p>
          </div>
        </section>
      </div>
      {nail ? (
        <>
          <TryOn />
          <Gallery mode="nails" />
        </>
      ) : null}
      {s.id !== "hair" && (
        <div className="wrap related">
          <TextLink href={nail ? "/team?service=nails" : "/team#sarah"}>
            {nail ? "Meet our nail artists" : "Meet Sarah, our esthetician"}
          </TextLink>
        </div>
      )}
      <VisitBand />
    </>
  );
}
function Team() {
  const [profile, setProfile] = useState(null);
  const [area, setArea] = useState("all");
  useEffect(() => {
    if (
      new URLSearchParams(location.search).get("service") === "nails" &&
      !location.hash
    )
      setArea("nails");
  }, []);
  const filtered = team.filter(
    (p) => area === "all" || p.services.includes(area),
  );
  return (
    <section className="wrap section-space team">
      <div className="section-head">
        <h1 className="display">
          Meet the <em>team.</em>
        </h1>
        <TextLink href="/about">Our story</TextLink>
      </div>
      <div className="filters" role="group" aria-label="Specialty">
        {[
          ["all", "All artists"],
          ["nails", "Nails"],
          ["skin", "Skin & lashes"],
        ].map(([id, label]) => (
          <button
            key={id}
            aria-pressed={area === id}
            onClick={() => setArea(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="artists">
        {filtered.map((person, i) => (
          <motion.article
            layout="position"
            transition={fluid}
            key={person.id}
            id={person.id}
          >
            <button
              className="portrait"
              aria-label={"Meet " + person.name}
              aria-haspopup="dialog"
              onClick={() => setProfile(person)}
            >
              <Image
                id={person.id}
                urgent={i === 0}
                sizes="(max-width:540px) 90vw, (max-width:850px) 45vw, 23vw"
              />
            </button>
            <h2>{person.name}</h2>
            <div>{person.role}</div>
            <p>{person.bio}</p>
            <TextLink
              href={
                "/book?artist=" + person.id + "&service=" + person.services[0]
              }
            >
              Book with {person.name}
            </TextLink>
          </motion.article>
        ))}
      </div>
      {profile && (
        <Dialog
          label={"Meet " + profile.name}
          extra="artist-profile"
          onClose={() => setProfile(null)}
        >
          <Image id={profile.id} urgent />
          <div>
            <span className="overline">{profile.role}</span>
            <h2 className="display">
              {profile.name}
              <em>.</em>
            </h2>
            <p>{profile.bio}</p>
            {profile.services.map((id) => (
              <TextLink key={id} href={"/services/" + id}>
                {services.find((s) => s.id === id).name}
              </TextLink>
            ))}
            <BookLink
              href={
                "/book?artist=" + profile.id + "&service=" + profile.services[0]
              }
            >
              Book with {profile.name}
            </BookLink>
          </div>
        </Dialog>
      )}
    </section>
  );
}
function Info({ isShop }) {
  return (
    <>
      <section className="wrap duo story section-space">
        <Image id={isShop ? "chandelier" : "window"} urgent />
        <div>
          <span className="eyebrow">Profiles Downtown</span>
          <h1 className="display">
            {isShop ? (
              <>
                Grit and <em>Glossy.</em>
              </>
            ) : (
              <>
                Our <em>story.</em>
              </>
            )}
          </h1>
          {isShop ? (
            <>
              <p>{shop.description}</p>
              <p>
                Find us at {contact.address}. Call ahead to ask about a product.
              </p>
              <div className="cta-row">
                <BookLink href="/contact">Hours & location</BookLink>
                <Call />
              </div>
            </>
          ) : (
            <>
              <h2>Meet {owner.name}</h2>
              <p>{owner.story}</p>
              <div className="cta-row">
                <BookLink href="/team">Meet the team</BookLink>
                <TextLink href="/services">Our services</TextLink>
              </div>
            </>
          )}
        </div>
      </section>
      <VisitBand />
    </>
  );
}
function Contact() {
  const [map, setMap] = useState(false);
  return (
    <section className="wrap section-space location">
      <div className="section-head">
        <h1 className="display">
          Visit <em>us.</em>
        </h1>
        <BookLink>Book a visit</BookLink>
      </div>
      <div className="location-grid">
        <div>
          <h2>
            <MapPin />
            Profiles Downtown
          </h2>
          <address>
            {contact.street}
            <br />
            {contact.locality}
          </address>
          <Directions />
          <h2>
            <Clock />
            Salon hours
          </h2>
          <dl>
            {contact.hours.map((h) => (
              <div key={h.day}>
                <dt>{h.day}</dt>
                <dd>{h.label}</dd>
              </div>
            ))}
          </dl>
          <div className="cta-row">
            <Call />
            <a
              className="text-link"
              href={contact.facebook}
              target="_blank"
              rel="noopener noreferrer"
            >
              <FacebookLogo size={21} />
              Facebook <ArrowUpRight />
            </a>
          </div>
        </div>
        {map ? (
          <iframe
            className="map"
            title="Profiles Downtown on Google Maps"
            src={contact.mapEmbed}
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="location-image">
            <Image id="window" urgent />
            <button className="cta" onClick={() => setMap(true)}>
              <MapPin size={19} />
              Show map
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
function Booking() {
  const [choice, setChoice] = useState({});
  const [preferences, setPreferences] = useState(null);
  useEffect(() => {
    const query = new URLSearchParams(location.search);
    const service = services.find((s) => s.id === query.get("service"));
    const artist = team.find(
      (p) => p.id === query.get("artist") && p.services.includes(service?.id),
    );
    const item = service?.items.find((_, i) => String(i) === query.get("item"));
    setChoice({ service, artist, item });
  }, []);
  const { service, artist, item } = choice;
  const isNails =
    (!service || service.id === "nails") && item?.name !== "Pedicures";
  const params = new URLSearchParams();
  if (service) params.set("service", service.id);
  if (artist) params.set("artist", artist.id);
  if (item) params.set("item", String(service.items.indexOf(item)));
  function start() {
    setPreferences({
      service: item?.name || service?.items[0].name || "Manicures",
      artist: artist?.name || "",
      notes: "",
      date: "",
      time: "",
    });
  }
  return (
    <section className="wrap duo story section-space booking-page">
      <Image id="salon" urgent />
      <div>
        <div className="eyebrow">Booking demo</div>
        <h1 className="display">
          Book a <em>visit.</em>
        </h1>
        {service && (
          <div className="preference">
            {item?.name || service.name}
            {artist && " with " + artist.name}
          </div>
        )}
        <p>
          Choose a service, an artist and a time. This preview uses a sample
          guest and calendar. Nothing is sent to the salon.
        </p>
        <div className="cta-row">
          <button
            className="cta"
            type="button"
            onClick={start}
            aria-haspopup="dialog"
          >
            Try a booking
          </button>
          <TextLink href="/requests">View demo inbox</TextLink>
        </div>
        {preferences && (
          <Suspense fallback={<p role="status">Opening calendar…</p>}>
            <BookingDialog
              preferences={preferences}
              setPreferences={setPreferences}
              onClose={() => setPreferences(null)}
            />
          </Suspense>
        )}
        {isNails && (
          <div className="booking-entry">
            <h2>Planning custom nail art?</h2>
            <p>
              Design each nail and save a picture with the colors and lettering
              for your artist.
            </p>
            <DesignerLink
              href={"/nail-designer" + (params.size ? "?" + params : "")}
            >
              Open nail designer
            </DesignerLink>
          </div>
        )}
      </div>
    </section>
  );
}
function Designer() {
  const [Editor, setEditor] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    Promise.all([
      import("../App.jsx"),
      ...[
        "700 24px InkScript",
        "700 24px InkGothic",
        "850 24px Montserrat",
        "24px Marker",
      ].map((f) => document.fonts?.load(f).catch(() => {})),
    ])
      .then(([m]) => setEditor(() => m.App))
      .catch(() => setFailed(true));
  }, []);
  if (Editor) return <Editor embedded />;
  return (
    <>
      <Header path="/nail-designer" />
      <main id="main" className="wrap designer-loading">
        <h1 className="display">
          Find your <em>finish.</em>
        </h1>
        <p>
          Preview 48 nail designs, colors and lettering. Choose a length and
          shape, then book your design in Fort Myers.
        </p>
        <p role="status">
          {failed
            ? "The designer couldn’t load. Refresh to try again."
            : "Loading the nail designer…"}
        </p>
        <TextLink href="/services/nails">View nail services</TextLink>
        <noscript>
          Enable JavaScript to use the interactive nail preview.
        </noscript>
      </main>
    </>
  );
}
function Page({ path }) {
  const service = services.find((s) => s.path === path);
  if (service) return <ServicePage service={service} />;
  switch (path) {
    case "/":
      return (
        <>
          <Campaign />
          <TryOn />
          <Services home />
          <Gallery mode="home" />
          <VisitBand />
        </>
      );
    case "/services":
      return (
        <>
          <Services />
          <TryOn />
          <VisitBand />
        </>
      );
    case "/team":
      return (
        <>
          <Team />
          <VisitBand />
        </>
      );
    case "/gallery":
      return (
        <>
          <Gallery />
          <TryOn />
        </>
      );
    case "/about":
    case "/shop":
      return <Info isShop={path === "/shop"} />;
    case "/contact":
      return <Contact />;
    case "/book":
      return <Booking />;
    case "/requests":
      return <Requests />;
    default:
      return (
        <div className="wrap section-space">
          <h1 className="display">Page not found.</h1>
          <p>Try our menu or return to the salon home page.</p>
          <BookLink href="/">Back to home</BookLink>
        </div>
      );
  }
}
export function Site({ path }) {
  useEffect(() => enterSections(), []);
  const designer = path === "/nail-designer";
  const quick = !designer && !["/book", "/requests", "/contact"].includes(path);
  return (
    <MotionConfig reducedMotion="user">
      <div data-route={path} className={quick ? "has-quick" : ""}>
        <a className="skip" href="#main">
          Skip to main content
        </a>
        <aside className="concept-note" aria-label="Website preview">
          <div className="wrap">
            <span>
              Website preview{" "}
              <span className="demo-explainer">· Sample appointments only</span>
            </span>
            <a href={path === "/requests" ? "/book" : "/requests"}>
              {path === "/requests" ? "Try a booking" : "Demo inbox"}
            </a>
          </div>
        </aside>
        {designer ? (
          <Designer />
        ) : (
          <>
            <Header path={path} />
            <main className="content" id="main" tabIndex={-1}>
              <Page path={path} />
            </main>
          </>
        )}
        <Footer />
        {quick && <MobileActions path={path} />}
      </div>
    </MotionConfig>
  );
}
