"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Menu, X } from "lucide-react";
import IdentityOverlayModal from "@/components/brand/IdentityOverlayModal";
import CompactParticleLogoCanvas from "@/components/brand/CompactParticleLogoCanvas";
import "@/components/hud/hud.css";

const NAV_ITEMS = [
  {
    id: "solar-system",
    code: "00",
    label: "SOLAR SYSTEM",
    href: "/",
  },
  {
    id: "explore",
    code: "01",
    label: "EXPLORE",
    children: [
      { code: "01", label: "SOLAR OBSERVATORY", href: "/solar-observatory" },
      { code: "02", label: "DEEP SPACE", href: "/deep-space" },
    ],
  },
  {
    id: "live-data",
    code: "02",
    label: "LIVE DATA",
    children: [
      { code: "01", label: "OBJECT TRACKER", href: "/object-tracker" },
      { code: "02", label: "EARTH MONITOR", href: "/earth-monitor" },
      { code: "03", label: "CELESTIAL EVENTS", href: "/celestial-events" },
    ],
  },
  {
    id: "mission-control",
    code: "03",
    label: "MISSION CONTROL",
    href: "/mission-control",
  },
];

export default function TopBar({ onOpenSearch }) {
  const pathname = usePathname();
  const navRef = useRef(null);
  const [openDropdown, setOpenDropdown] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [identityOpen, setIdentityOpen] = useState(false);

  // Preserve global Cmd+K / '/' search shortcut
  useEffect(() => {
    const handleKey = (e) => {
      if (
        (e.key === "k" && (e.metaKey || e.ctrlKey)) ||
        (e.key === "/" && document.activeElement?.tagName !== "INPUT")
      ) {
        e.preventDefault();
        onOpenSearch?.();
      } else if (e.key === "Escape") {
        setOpenDropdown(null);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onOpenSearch]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const isGroupActive = (item) => {
    if (item.href) return pathname === item.href;
    return item.children?.some((child) => pathname === child.href);
  };

  return (
    <>
      <header className="astrox-topbar">
        <div className="topbar-scanline" aria-hidden="true" />

        <div className="topbar-brand">
          <button
            type="button"
            className="topbar-logo-mark"
            onClick={() => setIdentityOpen(true)}
            title="Open Full-Screen ASTROX Particle Identity"
            aria-label="Open Full-Screen ASTROX Particle Identity"
          >
            <CompactParticleLogoCanvas cycleSeconds={12} />
          </button>
          <Link
            href="/"
            className="topbar-title-group"
            onClick={() => setOpenDropdown(null)}
          >
            <span className="topbar-title">ASTROX</span>
            <span className="topbar-tagline">BEYOND EARTH&apos;S HORIZON</span>
          </Link>
        </div>

        <nav
          ref={navRef}
          className="topbar-nav"
          aria-label="Primary observatory navigation"
        >
          {NAV_ITEMS.map((item) => {
            const active = isGroupActive(item);
            const isOpen = openDropdown === item.id;

            if (item.href) {
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={() => setOpenDropdown(null)}
                  className={`topbar-nav-link ${
                    active ? "topbar-nav-link--active" : ""
                  }`}
                >
                  <span className="topbar-nav-code">[{item.code}]</span>
                  <span>{item.label}</span>
                </Link>
              );
            }

            return (
              <div key={item.id} className="topbar-dropdown-wrap">
                <button
                  type="button"
                  onClick={() =>
                    setOpenDropdown((prev) => (prev === item.id ? null : item.id))
                  }
                  aria-expanded={isOpen}
                  aria-haspopup="menu"
                  className={`topbar-nav-link ${
                    active ? "topbar-nav-link--active" : ""
                  } ${isOpen ? "topbar-nav-link--open" : ""}`}
                >
                  <span className="topbar-nav-code">[{item.code}]</span>
                  <span>{item.label}</span>
                  <ChevronDown
                    size={12}
                    className={`topbar-chevron ${
                      isOpen ? "topbar-chevron--open" : ""
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.16, ease: "easeOut" }}
                      role="menu"
                      className="topbar-dropdown-panel"
                    >
                      {item.children.map((child) => {
                        const childActive = pathname === child.href;
                        return (
                          <Link
                            key={child.href}
                            href={child.href}
                            role="menuitem"
                            onClick={() => setOpenDropdown(null)}
                            className={`topbar-dropdown-item ${
                              childActive ? "topbar-dropdown-item--active" : ""
                            }`}
                          >
                            <span className="topbar-dropdown-code">
                              {child.code}
                            </span>
                            <span>{child.label}</span>
                          </Link>
                        );
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </nav>

        <div className="topbar-right">
          <div className="topbar-status" title="Observatory System Status">
            <span className="status-dot status-dot--pulse" />
            <span style={{ color: "var(--color-green)" }}>SYS // NOMINAL</span>
            <span className="topbar-signal-bars" aria-hidden="true">
              <span style={{ height: "4px" }} />
              <span style={{ height: "6px" }} />
              <span style={{ height: "9px" }} />
            </span>
          </div>

          <button
            type="button"
            className="topbar-menu-btn"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X size={16} /> : <Menu size={16} />}
          </button>
        </div>
      </header>

      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="topbar-mobile-drawer"
          >
            {NAV_ITEMS.map((item) => {
              if (item.href) {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`topbar-mobile-link ${
                      active ? "topbar-mobile-link--active" : ""
                    }`}
                  >
                    <span className="topbar-nav-code">[{item.code}]</span>
                    <span>{item.label}</span>
                  </Link>
                );
              }

              return (
                <div key={item.id} className="topbar-mobile-group">
                  <div className="topbar-mobile-group-label">
                    <span className="topbar-nav-code">[{item.code}]</span>
                    <span>{item.label}</span>
                  </div>
                  <div className="topbar-mobile-sublist">
                    {item.children.map((child) => {
                      const childActive = pathname === child.href;
                      return (
                        <Link
                          key={child.href}
                          href={child.href}
                          onClick={() => setMobileMenuOpen(false)}
                          className={`topbar-dropdown-item ${
                            childActive ? "topbar-dropdown-item--active" : ""
                          }`}
                        >
                          <span className="topbar-dropdown-code">
                            {child.code}
                          </span>
                          <span>{child.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      <IdentityOverlayModal
        isOpen={identityOpen}
        onClose={() => setIdentityOpen(false)}
      />
    </>
  );
}
