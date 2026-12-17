import { SalonPolicy } from "./TextChoices";
import { tileStyle } from "./hair";
import Concierge from "./Concierge";
import { MotionConfig, motion } from "motion/react";
import { fluid } from "./Interactions";
import React, { useState, useEffect } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  MapPin,
  Clock,
  FacebookLogo,
  InstagramLogo,
} from "@phosphor-icons/react";
import {
  Dialog,
  Header,
  StaffLogin,
  Footer,
  MobileActions,
  BookLink,
  DesignerLink,
  TextLink,
  Directions,
  Call,
  Image,
} from "./Elements";
import {
  contact,
  services,
  team,
  owner,
  ownerBooking,
  ownerNotice,
  profileBooking,
  shop,
  profiles,
  officialBooking,
} from "./data";
import { enterSections } from "./motion";
import Gallery from "./Gallery";
import Requests from "./Requests";
import { lazy, Suspense } from "react";
const BookingDialog = lazy(() =>
  import("./DesignBooking.jsx").then((m) => ({ default: m.DesignBooking })),
);

import TestCheckout from "./TestCheckout";
import { PriceFinder, TreatmentList } from "./TreatmentList";
import { optionFor, parentFor } from "./treatments";
import { MenuPrice, useMenuPrices } from "./MenuPrice";
import { ArtistPage, HairFeature } from "./StudioLinks";
const HairStudio = lazy(() => import("./HairStudio"));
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
            <div className="cta-row"><TextLink href="/prices/">View prices</TextLink><TextLink href="/services">All services</TextLink></div>
          </>
        ) : (
          <>
          <h1 className="display">
            Salon <em>services.</em>
          </h1>
          <a className="cta" href="/prices/">View prices <ArrowUpRight/></a>
          </>
        )}
      </div>
      {!home && (
        <p className="lede">
          Explore treatments, prices and appointment lengths. For help planning
          your visit, call{" "}
          <a className="inline-link" href={contact.tel}>
            {contact.phone}
          </a>
          .
        </p>
      )}
      <div className="menu-list">
        {services.map((s, i) => (
          <a className={"menu-row service-" + s.id} href={s.path} key={s.id}>
            <div className="menu-photo">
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
            <div className="menu-title">
              {home ? <h3>{s.name}</h3> : <h2>{s.name}</h2>}
              <ArrowUpRight weight="bold" size={21} />
            </div>
            <p>{s.description}</p>
          </a>
        ))}
      </div>

    </section>
  );
}
function VisitQuestions() {
  const nails = team.filter((p) => p.services.includes("nails"));
  const evening = contact.hours.filter((h) => h.closes > "18:00");
  return (
    <section className="visit-questions" aria-labelledby="visit-questions">
      <div className="wrap">
        <div>
          <div className="overline">Fort Myers, Florida</div>
          <h2 id="visit-questions" className="display">
            Before your <em>visit.</em>
          </h2>
          <TextLink href="/contact">Hours &amp; directions</TextLink>
        </div>
        <div>
          <details open>
            <summary>Where is Profiles Downtown?</summary>
            <p>
              Profiles Downtown is a nail and hair salon at {contact.address}.
              The salon also offers{" "}
              <a href="/services/skin">facials and dermaplaning</a>,{" "}
              <a href="/services/lashes">
                lash extensions, brow shaping and waxing
              </a>
              .
            </p>
          </details>
          <details>
            <summary>Which nights is the salon open late?</summary>
            <p>
              {evening.map((h) => h.day + "s").join(" and ")} have the latest
              hours, {evening[0].label} local time. Check the{" "}
              <a href="/contact">weekly schedule</a> or call{" "}
              <a href={contact.tel}>{contact.phone}</a> for availability.
            </p>
          </details>
          <details>
            <summary>Who does nail art and pedicures?</summary>
            <p>
              Explore{" "}
              <a href="/services/nails">
                manicures, pedicures and custom nail art
              </a>
              . The nail team includes{" "}
              {nails.map((p, i) => (
                <React.Fragment key={p.id}>
                  {i === 0 ? "" : i === nails.length - 1 ? ", and " : ", "}
                  <a href={"/team/" + p.id}>{p.name}</a>
                </React.Fragment>
              ))}
              . Confirm your preferred artist’s services when booking.
            </p>
          </details>
          <details>
            <summary>Can I preview a style before I book?</summary>
            <p>
              Try shapes and finishes in the{" "}
              <a href="/nail-designer">nail designer</a> or compare cuts and
              colors on three models in the{" "}
              <a href="/hair-designer">hair designer</a>. Save your favorite or
              attach your preview when requesting a visit.
            </p>
          </details>
          <details>
            <summary>How do I book an appointment?</summary>
            <p>
              <a href={officialBooking}>Request your appointment</a> directly
              with Profiles Downtown. Choose a service, an artist and a
              preferred time. Save your private link to check for confirmation.
              Check <a href="/prices/">prices and treatment times</a> before you book.
            </p>
          </details>
        </div>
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
  const prices = useMenuPrices();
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
              {nail ? (
                <DesignerLink />
              ) : s.id === "hair" ? (
                <DesignerLink href="/hair-designer">
                  Design your hair
                </DesignerLink>
              ) : (
                <Call />
              )}
            </div>
            <div className="overline treatment-title">Prices &amp; appointment lengths</div>
            <p className="fine">Select a treatment to request a visit. Your artist confirms the final price.</p>
            <TreatmentList group={s.id} prices={prices}/>
            <div className="overline">General requests</div>
            <div className="servicelist">
              {s.items.map((item, i) => (
                <a
                  key={item.name}
                  href={"/book?service=" + s.id + "&item=" + i}
                >
                  <div>
                    <h2>
                      {item.name} <MenuPrice cents={prices[item.name]} />
                    </h2>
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
      {s.id === "skin" && (
        <section className="wrap facial-guide">
          <Image id="skin" sizes="(max-width: 740px) 90vw, 360px" />
          <div>
            <div className="overline">Circadia Signature Facials</div>
            <h2>Find your facial</h2>
            <p>
              The salon’s guide features C2O2, Calming, Luxe Lift, Dream,
              Radiance C and SWiCH. Ask Sarah or Randi-Jo which options are
              available for your visit.
            </p>
            <TextLink href="/book/?artist=sarah&service=skin&item=0&start=1">
              Request a facial with Sarah
            </TextLink>
          </div>
        </section>
      )}
      <div className="wrap related cta-row">
        {s.id !== "hair" ? (
          <TextLink href={nail ? "/team?service=nails" : "/team/sarah"}>
            {nail ? "Meet our nail artists" : "Meet Sarah, our esthetician"}
          </TextLink>
        ) : (
          <TextLink href="/team/randi-jo">Meet Randi-Jo</TextLink>
        )}
        {owner.services.includes(s.id) && (
          <TextLink href={profileBooking(owner, s.id)}>
            Request Randi-Jo
          </TextLink>
        )}
      </div>
      <VisitBand />
    </>
  );
}
function Team() {
  const [selected, setSelected] = useState(owner.id);
  const [profile, setProfile] = useState(null);
  const [area, setArea] = useState("all");
  useEffect(() => {
    if (team.some((p) => p.id === location.hash.slice(1)))
      setSelected(location.hash.slice(1));
    const group = new URLSearchParams(location.search).get("service");
    if (!location.hash && services.some((s) => s.id === group)) setArea(group);
  }, []);
  const filtered = profiles.filter(
    (p) => area === "all" || p.services.includes(area),
  );
  const person = filtered.find((p) => p.id === selected) || filtered[0];
  return (
    <section className="team">
      <div className="wrap cast">
        <div className="cast-intro">
          <div className="overline">Profiles Downtown · Fort Myers</div>
          <h1 className="display">
            Meet the <em>artists.</em>
          </h1>
          <div className="filters" role="group" aria-label="Specialty">
            {[
              ["all", "All artists"],
              ...services.map((s) => [s.id, s.shortName]),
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
        </div>
        <div className="feature">
          <motion.div
            key={person.id}
            className="feature-art"
            initial={{ opacity: 0.75 }}
            animate={{ opacity: 1 }}
            transition={fluid}
          >
            <button
              className="portrait"
              aria-label={"Meet " + person.name}
              aria-haspopup="dialog"
              onClick={() => setProfile(person)}
            >
              <Image
                id={person.photo}
                urgent
                sizes="(max-width:740px) 88vw, 42vw"
              />
            </button>
            <span aria-hidden="true">{person.name}</span>
          </motion.div>
          <div className="feature-bio" aria-live="polite">
            <div className="overline">{person.role}</div>
            <p>{person.bio}</p>
            <a className="profile-name" href={"/team/" + person.id}>
              View {person.name}’s profile <ArrowUpRight />
            </a>
            <BookLink href={profileBooking(person, area)}>
              {person.requestOnly ? "Request " : "Book with "}
              {person.name}
            </BookLink>
          </div>
        </div>
        <div className="roster" role="group" aria-label="Choose your artist">
          {filtered.map((p) => (
            <motion.button
              key={p.id}
              layout="position"
              transition={fluid}
              aria-pressed={person.id === p.id}
              onClick={() => setSelected(p.id)}
            >
              <Image id={p.photo} sizes="64px" alt="" />
              <span>{p.name}</span>
              <small>{p.role}</small>
              <ArrowUpRight size={20} />
            </motion.button>
          ))}
        </div>
      </div>
      <nav
        className="artist-index wrap"
        aria-label="Individual artist profiles"
      >
        <strong>Artist profiles</strong>
        {filtered.map((p) => (
          <a key={p.id} href={"/team/" + p.id}>
            {p.name}
          </a>
        ))}
      </nav>
      {profile && (
        <Dialog
          label={"Meet " + profile.name}
          extra="artist-profile"
          onClose={() => setProfile(null)}
        >
          <Image id={profile.photo} urgent />
          <div>
            <span className="overline">{profile.role}</span>
            <h2 className="display">
              {profile.name}
              <em>.</em>
            </h2>
            <p>{profile.bio}</p>
            <TextLink href={"/team/" + profile.id}>View full profile</TextLink>
            {profile.services.map((id) => (
              <TextLink key={id} href={"/services/" + id}>
                {services.find((s) => s.id === id).name}
              </TextLink>
            ))}
            <BookLink href={profileBooking(profile, area)}>
              {profile.requestOnly ? "Request " : "Book with "}
              {profile.name}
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
                <BookLink href={ownerBooking}>Request Randi-Jo</BookLink>
                <TextLink href="/team/randi-jo">View owner profile</TextLink>
                <TextLink href="/team">Meet the team</TextLink>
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
            <a className="text-link" href={contact.instagram} target="_blank" rel="noopener noreferrer">
              <InstagramLogo size={21} /> Instagram <ArrowUpRight />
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
      (p) =>
        p.id === query.get("artist") &&
        (service ? p.services.includes(service.id) : p.requestOnly),
    );
    const option = optionFor(query.get("option"),service?.id);
    const item = option || service?.items.find((_, i) => String(i) === query.get("item"));
    setChoice({ service, artist, item });
    if ((artist || option) && (!query.has("option") || option) && query.get("start") === "1")
      setPreferences({
        service: item?.name || service?.items[0].name || "",
        artist: artist?.name || "",
        notes: "",
        date: "",
        time: "",
      });
  }, []);
  const { service, artist, item } = choice;
  const isNails =
    (!service || service.id === "nails") && parentFor(item?.name) !== "Pedicures";
  const params = new URLSearchParams();
  if (service) params.set("service", service.id);
  if (artist) params.set("artist", artist.id);
  if (item?.id) params.set("option",item.id);
  else if (item) params.set("item", String(service.items.indexOf(item)));
  function start() {
    setPreferences({
      service:
        item?.name ||
        service?.items[0].name ||
        (artist?.requestOnly ? "" : "Manicures"),
      artist: artist?.name || "",
      notes: "",
      date: "",
      time: "",
    });
  }
  return (
    <section className="wrap duo story section-space booking-page">
      <Image id={artist?.requestOnly ? artist.photo : "salon"} urgent />
      <div className="booking-copy">
        <div className="overline">Direct booking</div>
        <h1 className="display">
          {artist?.requestOnly ? (
            <>
              Request <em>{artist.name}.</em>
            </>
          ) : (
            <>
              Your <em>visit.</em>
            </>
          )}
        </h1>
        {service && (
          <div className="preference">
            {item?.name || service.name}
            {artist && " with " + artist.name}
          </div>
        )}
        <p>
          {artist?.requestOnly
            ? ownerNotice
            : "Choose your service, artist and preferred time. Your request goes to the salon."}{" "}
          You’ll get a private link to check your appointment status.
        </p>
        <div className="cta-row">
          <button
            className="cta"
            type="button"
            onClick={start}
            aria-haspopup="dialog"
          >
            Request an appointment
          </button>
          <TextLink href="/requests">Check my visit</TextLink>
        </div>
        <p>
          <a className="inline-link" href="/prices/">See prices and treatment times</a> or call{" "}
          <a href={contact.tel}>{contact.phone}</a>.
        </p>
        {preferences && (
          <Suspense fallback={<p role="status">Opening calendar…</p>}>
            <BookingDialog
              preferences={preferences}
              setPreferences={setPreferences}
              onClose={() => setPreferences(null)}
            />
          </Suspense>
        )}
        {service?.id === "hair" && (
          <DesignerLink
            href={"/hair-designer?" + new URLSearchParams({
              ...(artist ? {artist:artist.id} : {}),
              ...(item ? {service:item.name} : {})
            })}
          >
            Open hair studio
          </DesignerLink>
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
function HairDesigner() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const intro = (
    <section className="wrap hair-studio">
      <div className="hair-title">
        <div className="overline">Interactive hair designer</div>
        <h1 className="display">
          Find your <em>style.</em>
        </h1>
        <p>
          Preview 15 haircuts and styles on three models. Try highlights,
          compare colors and download a style card to bring to your{" "}
          <a href="/services/hair">Fort Myers hair appointment</a>.
        </p>
        <p role="status">Loading hair studio…</p>
      </div>
      <div className="hair-left">
        <div className="hair-frame" style={tileStyle(2, 10)} />
      </div>
    </section>
  );
  return ready ? (
    <Suspense fallback={intro}>
      <HairStudio />
    </Suspense>
  ) : (
    intro
  );
}
function Page({ path }) {
  const profile = profiles.find((p) => path === "/team/" + p.id);
  if (profile) return <ArtistPage person={profile} />;
  if (path === "/hair-designer") return <HairDesigner />;
  const service = services.find((s) => s.path === path);
  if (service) return <ServicePage service={service} />;
  switch (path) {
    case "/":
      return (
        <>
          <Campaign />
          <nav aria-label="Explore the salon" className="ribbon">
            {[
              ["Nail art", "/services/nails"],
              ["Hair", "/services/hair"],
              ["Skin", "/services/skin"],
              ["Lashes", "/services/lashes"],
              ["Our artists", "/team"],
              ["Prices", "/prices/"],
            ].map(([label, url]) => (
              <a key={url} href={url}>
                {label}
              </a>
            ))}
          </nav>
          <TryOn />
          <HairFeature />
          <Services home />
          <Gallery mode="home" />
          <section className="cast-link">
            <div className="wrap">
              <div>
                <div className="overline">Behind the chair</div>
                <h2 className="display">
                  Meet the <em>artists.</em>
                </h2>
                <p className="owner-intro">
                  Our owner, Randi-Jo, is a licensed cosmetologist who offers
                  every service on our menu.
                </p>
                <div className="cta-row">
                  <BookLink href={ownerBooking}>Request Randi-Jo</BookLink>
                  <TextLink href="/team">Explore the team</TextLink>
                </div>
              </div>
              <div className="fan">
                {[team[1], team[2], team[3]].map((p) => (
                  <a key={p.id} href={"/team/" + p.id}>
                    <Image id={p.photo} sizes="300px" alt={p.name} />
                    <span>{p.name}</span>
                  </a>
                ))}
              </div>
            </div>
            <nav aria-label="Meet the team" className="artist-index wrap">
              {profiles.map((p) => (
                <a key={p.id} href={"/team/" + p.id}>
                  {p.name}
                </a>
              ))}
            </nav>
          </section>
          <VisitQuestions />
          <VisitBand />
        </>
      );
    case "/checkout":
      return <TestCheckout/>;
    case "/prices":
      return <><div className="wrap section-space"><PriceFinder/></div><VisitBand/></>;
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
    case "/privacy":
    case "/text-options":
    case "/sms-terms":
      return <SalonPolicy path={path} />;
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
function PublicSite({ path }) {
  useEffect(() => enterSections(), []);
  const designer = path === "/nail-designer";
  const quick =
    !designer &&
    !["/book", "/requests", "/contact", "/hair-designer"].includes(path);
  return (
    <MotionConfig
      reducedMotion="user"
      transition={{
        scale: {
          type: "spring",
          stiffness: 859.375,
          damping: 37.5,
          restSpeed: 12.5,
        },
      }}
    >
      <div
        data-route={path}
        className={(quick ? "has-quick " : "") + (designer ? "" : "edition")}
      >
        <a className="skip" href="#main">
          Skip to main content
        </a>
        <nav className="concept-note" aria-label="Appointments and staff access">
          <div className="wrap">
            <span className="salon-location">
              Fort Myers, FL{" "}
              <span className="demo-explainer">
                · Book directly with the salon
              </span>
            </span>
            <div className="access-links">
              <a href={path === "/requests" ? "/book" : "/requests"}>
                {path === "/requests" ? "Book a visit" : "My appointment"}
              </a>
              <StaffLogin />
            </div>
          </div>
        </nav>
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
        <Concierge path={path} />
      </div>
    </MotionConfig>
  );
}

function OfficeShell({ path }) {
  const [Editor, setEditor] = useState(null);
  useEffect(() => {
    (path === "/pilot"
      ? import("./Pilot.jsx")
      : path === "/feedback"
        ? import("./Feedback.jsx")
        : import("./Office.jsx")
    )
      .then((module) => setEditor(() => module.default))
      .catch(() => setEditor(() => () => <a href={path}>Retry</a>));
  }, []);
  return (
    <div data-route={path}>
      {Editor ? <Editor /> : <p role="status">Loading…</p>}
    </div>
  );
}

export function Site({ path }) {
  return ["/pilot", "/feedback", "/back-office"].includes(path) ? (
    <OfficeShell path={path} />
  ) : (
    <PublicSite path={path} />
  );
}
