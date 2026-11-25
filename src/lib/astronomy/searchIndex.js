/**
 * ASTROX — Global Observatory Sections & Search Index
 */

import { SOLAR_SYSTEM_BODIES } from "./solarSystemData";

export const OBSERVATORY_SECTIONS = [
  {
    code: "00",
    id: "solar-system",
    label: "SOLAR SYSTEM",
    href: "/",
    summary: "Interactive 3D heliospheric observatory and Keplerian orbital simulation.",
  },
  {
    code: "01",
    id: "solar-observatory",
    label: "SOLAR OBSERVATORY",
    href: "/solar-observatory",
    summary: "Solar flares, CME trajectories, sunspot regions, X-ray flux, and solar wind.",
  },
  {
    code: "02",
    id: "object-tracker",
    label: "OBJECT TRACKER",
    href: "/object-tracker",
    summary: "Near-Earth Objects, asteroids, comets, close approaches, and orbital elements.",
  },
  {
    code: "03",
    id: "earth-monitor",
    label: "EARTH MONITOR",
    href: "/earth-monitor",
    summary: "Geomagnetic Kp/Dst indices, IMF Bz, aurora oval forecasts, and radiation belts.",
  },
  {
    code: "04",
    id: "celestial-events",
    label: "CELESTIAL EVENTS",
    href: "/celestial-events",
    summary: "Eclipses, meteor showers, planetary conjunctions, lunar phases, and visibility.",
  },
  {
    code: "05",
    id: "mission-control",
    label: "MISSION CONTROL",
    href: "/mission-control",
    summary: "Active deep-space probes, ISS orbital telemetry, Mars rovers, and launch schedule.",
  },
  {
    code: "06",
    id: "deep-space",
    label: "DEEP SPACE",
    href: "/deep-space",
    summary: "Galaxies, nebulae, stellar classification, exoplanets, and black hole archives.",
  },
];

export function searchObservatoryCatalog(query) {
  const q = (query || "").trim().toLowerCase();
  if (!q) return [];

  const bodyMatches = SOLAR_SYSTEM_BODIES.filter(
    (b) =>
      b.name.toLowerCase().includes(q) ||
      b.classification.toLowerCase().includes(q) ||
      b.code.toLowerCase().includes(q) ||
      b.missions.some((m) => m.toLowerCase().includes(q))
  ).map((b) => ({
    type: "BODY",
    id: b.id,
    code: b.code,
    title: b.name,
    subtitle: `${b.classification} · ${b.distanceAU === 0 ? "0.00 AU" : `${b.distanceAU.toFixed(2)} AU`}`,
    href: `/?body=${b.id}`,
  }));

  const sectionMatches = OBSERVATORY_SECTIONS.filter(
    (s) =>
      s.label.toLowerCase().includes(q) ||
      s.code.includes(q) ||
      s.summary.toLowerCase().includes(q)
  ).map((s) => ({
    type: "SECTOR",
    id: s.id,
    code: `SEC-${s.code}`,
    title: s.label,
    subtitle: s.summary,
    href: s.href,
  }));

  return [...bodyMatches, ...sectionMatches].slice(0, 10);
}
