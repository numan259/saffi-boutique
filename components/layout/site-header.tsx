"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { BrandLockup } from "./brand";

export function SiteHeader({ emblemSrc }: { emblemSrc?: string | null }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = usePathname();
  const navItems = [
    ["Collection", "/collection"],
    ["How it works", "/how-it-works"],
    ["About the maker", "/about"],
  ];

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link
          href="/"
          className="wordmark"
          aria-label="Saffi Boutique home"
          onClick={() => setMenuOpen(false)}
        >
          <BrandLockup emblemSrc={emblemSrc} />
        </Link>
        <nav
          className={`main-nav ${menuOpen ? "main-nav--open" : ""}`}
          id="primary-navigation"
          aria-label="Primary navigation"
        >
          {navItems.map(([label, href]) => (
            <Link
              href={href}
              key={href}
              className={
                location === href ? "nav-link nav-link--active" : "nav-link"
              }
              onClick={() => setMenuOpen(false)}
            >
              {label}
            </Link>
          ))}
          <Link
            href="/collection"
            className="header-cta"
            onClick={() => setMenuOpen(false)}
          >
            Browse pieces
          </Link>
        </nav>
        <button
          className="menu-button"
          aria-controls="primary-navigation"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          onClick={() => setMenuOpen(open => !open)}
        >
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </div>
    </header>
  );
}
