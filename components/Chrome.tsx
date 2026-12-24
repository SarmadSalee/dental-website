"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { bookingLink, clinic, treatments } from "@clinic/shared";

const pages = [["/treatments", "Treatments"], ["/dentists", "Dentists"], ["/guides", "Guides"], ["/clinics", "Clinics"]] as const;
const tel = `tel:${clinic.phone.replace(/\s/g, "")}`;
export const ToothMark = ({ fill = "#c9a55c" }) => <svg viewBox="0 0 28 30" aria-hidden="true"><path fill={fill} d="M7 1c3 0 4 1.600 7 1.600S18 1 21 1c4 0 6 3.500 6 8 0 7-3 9-3.600 14-.4 3.500-1.200 6-3 6-3 0-2-9-6.400-9s-3.400 9-6.400 9c-1.800 0-2.600-2.500-3-6C4 18 1 16 1 9c0-4.500 2-8 6-8Z" /></svg>;

export function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  /** Already on the booking page, the link alone would change nothing, so go to the first field. */
  const toForm = (e: React.MouseEvent) => {
    const form = path === "/book" ? document.getElementById("form") : null;
    if (!form) return;
    e.preventDefault(); setOpen(false);
    form.scrollIntoView();
    document.getElementById("name")?.focus({ preventScroll: true });
  };
  return (<>
    <div className="topbar"><div className="wrap">
      <div className="topbar-places">{clinic.locations.map((l) => <a key={l.id} href={tel} className="topbar-pill"><span>{l.name}</span><b>{clinic.phone}</b></a>)}</div>
      <p className="topbar-note">{clinic.hoursText}</p>
    </div></div>
    <header className="top"><div className="wrap">
      <Link href="/" className="brand"><ToothMark fill="#c9a55c" />{clinic.name}</Link>
      <button className="menu" aria-expanded={open} aria-controls="nav" onClick={() => setOpen(!open)}>{open ? "Close" : "Menu"}</button>
      <nav id="nav" aria-label="Main" className={open ? "open" : ""}>
        {pages.map(([href, label]) => <Link key={href} href={href} aria-current={path.startsWith(href) ? "page" : undefined}>{label}</Link>)}
        <a className="tel" href={tel}>{clinic.phone}</a>
      </nav>
      <a className="btn small" href={bookingLink()} aria-label="Book a consultation" onClick={toForm}>Book<span>&nbsp;a consultation</span></a>
    </div></header>
  </>);
}

export function Footer() {
  return (
    <footer className="foot"><div className="wrap">
      <div className="cols">
        <div><p className="brand"><ToothMark fill="#c39a58" />{clinic.name}</p>
          <p><a href={tel}>{clinic.phone}</a></p><p><a href={`https://wa.me/${clinic.whatsapp}`}>Message on WhatsApp</a></p><p><a href={`mailto:${clinic.email}`}>{clinic.email}</a></p><p>{clinic.hoursText}</p></div>
        <div><h2>Treatments</h2>{treatments.map((t) => <p key={t.id}><Link href={`/treatments/${t.id}`}>{t.name}</Link></p>)}</div>
        <div><h2>Clinic</h2>{pages.slice(1).map(([h, l]) => <p key={h}><Link href={h}>{l}</Link></p>)}<p><a href={bookingLink()}>Book a consultation</a></p><p><a href={bookingLink().replace(/#form$/, "/terms")}>Terms and conditions</a></p></div>
      </div>
      <p className="base">For swelling that affects breathing or swallowing, call {clinic.emergencyNumber} or go to the nearest hospital.</p>
    </div></footer>);
}

const icons = {
  call: <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.5 21 3 13.5 3 4c0-.6.4-1 1-1h3.4c.6 0 1 .4 1 1 0 1.2.2 2.4.6 3.6.1.4 0 .8-.2 1l-2.2 2.2Z" /></svg>,
  chat: <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18a8 8 0 0 1-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 20Z" /><path fill="currentColor" d="M8.7 7.2c-.2-.5-.4-.5-.7-.5h-.5c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 2 3.2 5 4.4 2.5 1 3 .8 3.5.8.5-.1 1.7-.7 1.9-1.4.2-.7.2-1.3.1-1.4-.1-.1-.3-.2-.6-.4l-2-1c-.3-.1-.5-.2-.7.1l-1 1.2c-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6l.5-.6c.2-.2.2-.4.3-.6.1-.2 0-.4 0-.5l-1-2.2Z" /></svg>,
  calendar: <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" d="M7 2v2M17 2v2M4 9h16M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" /></svg>,
};

export function ContactDock() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  if (path.startsWith("/book")) return null;
  return (
    <aside className="dock" aria-label="Contact the clinic">
      {open && <div className="dock-panel" id="dock-panel">
        <p><b>Talk to the clinic</b><span>{clinic.hoursText}</span></p>
        <div className="dock-actions">
          <a href={tel}><span className="dock-ico">{icons.call}</span>Call</a>
          <a href={`https://wa.me/${clinic.whatsapp}`}><span className="dock-ico">{icons.chat}</span>WhatsApp</a>
          <a href={bookingLink()}><span className="dock-ico">{icons.calendar}</span>Book</a>
        </div>
      </div>}
      <button type="button" className="dock-toggle" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="dock-panel">{!open && icons.chat}{open ? "Close" : "Contact us"}</button>
    </aside>);
}

export function CallBand({ title = "Not sure what you need? Ask a dentist first.", treatment, place }: { title?: string; treatment?: string; place?: string }) {
  return <section className="band"><div className="wrap"><h2>{title}</h2><a className="btn" href={bookingLink({ treatment, clinic: place })}>Book a consultation</a></div></section>;
}
