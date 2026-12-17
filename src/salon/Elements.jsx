import React, { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  List,
  X,
  House,
  Images,
  ListBullets,
  Phone,
  FacebookLogo,
  InstagramLogo,
  Sparkle,
  MapPin,
  CalendarBlank,
  LockKey,
} from "@phosphor-icons/react";
import { contact, services } from "./data";
import photos from "./photos.json";

export function Image({
  id,
  urgent = false,
  sizes = "(max-width: 700px) 93vw, 44vw",
  alt,
  ...rest
}) {
  const [label, width, height, small] = photos[id];
  return (
    <img
      src={"/salon/" + id + ".webp"}
      alt={alt ?? label}
      srcSet={
        "/salon/" +
        id +
        "-sm.webp " +
        small +
        "w, /salon/" +
        id +
        ".webp " +
        width +
        "w"
      }
      sizes={sizes}
      width={width}
      height={height}
      loading={urgent ? "eager" : "lazy"}
      fetchPriority={urgent ? "high" : undefined}
      decoding="async"
      {...rest}
    />
  );
}
export function Dialog({ label, children, onClose, extra = "", onKeyDown }) {
  const ref = useRef();
  useEffect(() => {
    const modal = ref.current,
      previous = document.activeElement,
      original = document.body.style.overflow;
    modal.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      modal.close();
      document.body.style.overflow = original;
      previous?.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={"popup " + extra}
      aria-label={label}
      onKeyDown={onKeyDown}
      onCancel={(e) => {
        e.stopPropagation();
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target !== ref.current) return;
        const b = ref.current.getBoundingClientRect();
        if (
          e.clientX < b.left ||
          e.clientX > b.right ||
          e.clientY < b.top ||
          e.clientY > b.bottom
        )
          onClose();
      }}
    >
      <button
        autoFocus
        type="button"
        className="round dialog-close"
        onClick={onClose}
        aria-label="Close dialog"
      >
        <X size={20} />
      </button>
      {children}
    </dialog>
  );
}
export const nav = [
  ["Services", "/services"],
  ["Prices", "/prices"],
  ["Nail designer", "/nail-designer"],["Hair studio","/hair-designer"],
  ["Gallery", "/gallery"],
  ["Team", "/team"],
  ["About", "/about"],
  ["Shop", "/shop"],
  ["Visit", "/contact"],
];
export function Logo() {
  return (
    <a href="/" className="brand">
      <span>Profiles </span>
      <small>Downtown</small>
      <span className="sr-only"> home</span>
    </a>
  );
}
export function StaffLogin() {
  return (
    <a className="staff-login" href="/back-office/" rel="nofollow" target="_top">
      <LockKey size={16} weight="bold" aria-hidden="true" />
      Staff login
    </a>
  );
}
export function Header({ path, onDesign }) {
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  useEffect(() => {
    const update = () => setPinned(window.scrollY > 48);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  function links(mobile) {
    return nav.map(([name, p]) => (
      <a
        key={p}
        href={p}
        aria-current={
          path === p
            ? "page"
            : path.startsWith(p + "/")
              ? "location"
              : undefined
        }
      >
        {p === "/nail-designer" && !mobile && (
          <Sparkle size={15} weight="fill" className="nav-spark" />
        )}
        {name}
        {mobile ? <ArrowRight size={20} /> : null}
      </a>
    ));
  }
  return (
    <header className="mast" data-pinned={pinned}>
      <div className="wrap mast-inner">
        <Logo />
        <nav className="main-links" aria-label="Main">
          {links(false)}
        </nav>
        <div className="mast-tools">
          {onDesign ? (
            <button className="cta compact" onClick={onDesign}>
              Book this design <ArrowRight weight="bold" />
            </button>
          ) : (
            <a className="cta compact" href="/book">
              Book now <ArrowUpRight weight="bold" />
            </a>
          )}
          <button
            aria-label="Open menu"
            className="round small-menu"
            aria-expanded={open}
            aria-haspopup="dialog"
            onClick={() => setOpen(true)}
          >
            <List weight="bold" size={20} />
          </button>
        </div>
      </div>
      {open && (
        <Dialog
          label="Main menu"
          extra="mobile-nav"
          onClose={() => setOpen(false)}
        >
          <Logo />
          <StaffLogin />
          <nav aria-label="Mobile">{links(true)}</nav>
          <a className="text-link" href={contact.tel}>
            <Phone size={18} />
            {contact.phone}
          </a>
        </Dialog>
      )}
    </header>
  );
}
export function Footer() {
  return (
    <footer className="salon-footer">
      <div className="wrap">
        <div className="footer-grid">
          <div>
            <Logo />
            <p>Downtown Fort Myers, FL</p>
            <a
              className="social"
              href={contact.facebook}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Profiles Downtown on Facebook"
            >
              <FacebookLogo size={23} weight="fill" /> Facebook
            </a>
            <a className="social" href={contact.instagram} target="_blank" rel="noopener noreferrer" aria-label="Profiles Downtown on Instagram">
              <InstagramLogo size={23} weight="bold" /> Instagram
            </a>
          </div>
          <div>
            <h2>Services</h2>
            <a href="/prices/">Prices &amp; treatment times</a>
            {services.map((s) => (
              <a key={s.id} href={s.path}>
                {s.name}
              </a>
            ))}
            <a href="/nail-designer">Design your nails</a><a href="/hair-designer">Design your hair</a>
          </div>
          <div>
            <h2>Salon</h2>
            <StaffLogin />
            {nav.slice(4).map(([n, p]) => (
              <a key={p} href={p}>
                {n}
              </a>
            ))}
          </div>
          <div>
            <h2>Plan your visit</h2>
            <a
              href={contact.directions}
              target="_blank"
              rel="noopener noreferrer"
            >
              {contact.street}
              <br />
              {contact.locality}
            </a>
            <a className="call-link" href={contact.tel}>
              {contact.phone}
            </a>
            <a href="/privacy/">Privacy policy</a>
            <a href="/sms-terms/">SMS terms</a>
            <a href="/text-options/">Text options</a>
            <a className="text-link" href="/book">
              Book a visit <ArrowRight />
            </a>
          </div>
        </div>
        <small>
          Profiles Downtown · Fort Myers, FL ·{" "}
          <a href="/requests">My appointment</a> ·{" "}
          <a href="/feedback/" rel="nofollow">Leave feedback</a>
        </small>
      </div>
    </footer>
  );
}
export function DesignerLink({
  children = "Design your nails",
  className = "cta secondary",
  href = "/nail-designer",
}) {
  return (
    <a className={className} href={href}>
      <Sparkle size={19} weight="fill" />
      {children}
    </a>
  );
}
export function TextLink({ href, children, ...other }) {
  return (
    <a className="text-link" href={href} {...other}>
      {children}
      <ArrowRight size={18} weight="bold" />
    </a>
  );
}
export function Directions() {
  return (
    <a
      className="text-link"
      href={contact.directions}
      target="_blank"
      rel="noopener noreferrer"
    >
      <MapPin weight="fill" size={19} />
      Get directions <ArrowUpRight />
    </a>
  );
}
export function BookLink({ href = "/book", children = "Book an appointment" }) {
  return (
    <a className="cta" href={href}>
      {children}
      <ArrowRight size={19} weight="bold" />
    </a>
  );
}
export function Call() {
  return (
    <a className="cta secondary" href={contact.tel}>
      <Phone size={18} />
      {contact.phone}
    </a>
  );
}
export function MobileActions({ path }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const target =
      document.querySelector(".home-hero") ||
      document.querySelector(".concept-note");
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(!entry.isIntersecting),
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, []);
  return (
    <nav
      className="quick-actions"
      aria-label="Quick navigation"
      hidden={!visible}
    >
      {[
        [House, "Home", "/"],
        [ListBullets, "Services", "/services"],
        [Sparkle, "Design", "/nail-designer"],
        [Images, "Gallery", "/gallery"],
        [Phone, "Call", contact.tel],
        [CalendarBlank, "Book", "/book"],
      ].map(([Icon, label, url]) => (
        <a
          key={url}
          href={url}
          aria-current={url === path ? "page" : undefined}
        >
          <Icon weight={label === "Design" ? "fill" : "regular"} />
          {label}
        </a>
      ))}
    </nav>
  );
}
