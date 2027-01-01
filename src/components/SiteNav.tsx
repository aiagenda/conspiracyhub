"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/**
 * The site asks nothing of its readers, so the nav offers nothing to sign into.
 * Auth itself is still there — the admin desk runs on it and /account is still
 * reachable by URL — it simply is not a thing the public is prompted with.
 *
 * Five places, one of them a group. Everything else is in the footer.
 */
type NavLink = { href: string; label: string };
const BEFORE: NavLink[] = [
  { href: "/", label: "News" },
  { href: "/dossiers", label: "Dossiers" },
  { href: "/blog", label: "Analysis" },
];
const MONITORS: (NavLink & { note: string })[] = [
  { href: "/uap", label: "UAP files", note: "Sightings and official records" },
  { href: "/outbreaks", label: "Outbreaks", note: "Disease reports by country" },
  { href: "/seismic", label: "Earthquakes", note: "Live, worldwide" },
  { href: "/storms", label: "Storms", note: "Hurricanes and tornadoes" },
];
const AFTER: NavLink[] = [{ href: "/documents", label: "Documents" }];

export default function SiteNav() {
  const pathname = usePathname() ?? "";
  const [menuOpen, setMenuOpen] = useState(false);
  const [mapsOpen, setMapsOpen] = useState(false);
  const [menuTop, setMenuTop] = useState(64);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const maps = useRef<HTMLDivElement>(null);
  const mapsBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    menu.current?.querySelector<HTMLElement>("a,button")?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setMenuOpen(false); menuBtn.current?.focus(); }
      if (event.key !== "Tab" || !menu.current) return;
      const controls = Array.from(menu.current.querySelectorAll<HTMLElement>("a[href],button:not([disabled])"));
      const first = controls[0]; const last = controls.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = previous; document.removeEventListener("keydown", onKey); };
  }, [menuOpen]);

  useEffect(() => {
    if (!mapsOpen) return;
    const outside = (event: Event) => { if (!maps.current?.contains(event.target as Node)) setMapsOpen(false); };
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") { setMapsOpen(false); mapsBtn.current?.focus(); } };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", onKey);
    };
  }, [mapsOpen]);

  const active = (href: string) => href === "/" ? pathname === "/" || pathname.startsWith("/article/") : pathname === href || pathname.startsWith(href + "/");
  const close = () => { setMenuOpen(false); setMapsOpen(false); };
  const link = ({ href, label }: NavLink) => <Link key={href} href={href} aria-current={active(href) ? "page" : undefined} onClick={close}>{label}</Link>;
  const searchIcon = <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" /><path d="m13 13 4.5 4.5" /></svg>;

  return <>
    <nav className="publication-nav publication-nav-desktop" aria-label="Main navigation">
      {BEFORE.map(link)}
      <div ref={maps} className="nav-group">
        <button ref={mapsBtn} type="button" aria-expanded={mapsOpen} aria-controls="nav-live-maps" data-current={MONITORS.some(({ href }) => active(href)) || undefined} onClick={() => setMapsOpen(!mapsOpen)}>Live maps <span aria-hidden="true">▾</span></button>
        {mapsOpen ? <div id="nav-live-maps" className="nav-group-panel">{MONITORS.map(({ href, label, note }) => <Link key={href} href={href} aria-current={active(href) ? "page" : undefined} onClick={close}>{label}<small>{note}</small></Link>)}</div> : null}
      </div>
      {AFTER.map(link)}
      <Link href="/search" className="nav-search" aria-label="Search" title="Search" aria-current={active("/search") ? "page" : undefined}>{searchIcon}</Link>
    </nav>
    <button ref={menuBtn} className="publication-menu-button" type="button" aria-label={menuOpen ? "Close navigation" : "Open navigation"} aria-expanded={menuOpen} aria-controls="publication-mobile-menu" onClick={() => { if (!menuOpen) setMenuTop(menuBtn.current?.closest("header")?.getBoundingClientRect().bottom ?? 64); setMenuOpen(!menuOpen); }}>{menuOpen ? "Close" : "Menu"}<span aria-hidden="true">{menuOpen ? "×" : "☰"}</span></button>
    {menuOpen ? <><div className="publication-menu-backdrop" style={{ top: menuTop }} onClick={() => setMenuOpen(false)} aria-hidden="true" /><div ref={menu} id="publication-mobile-menu" className="publication-mobile-menu" style={{ top: menuTop, maxHeight: `calc(100dvh - ${menuTop}px)` }}><nav aria-label="Mobile main navigation">
      {[...BEFORE, ...AFTER, { href: "/search", label: "Search" }].map(link)}
      <p>Live maps</p>
      {MONITORS.map(link)}
    </nav></div></> : null}
  </>;
}
