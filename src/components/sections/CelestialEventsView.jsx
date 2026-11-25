"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Calendar, Eye, MapPin, Moon } from "lucide-react";
import ObservatorySectionLayout from "@/components/layout/ObservatorySectionLayout";
import HudChartCard from "@/components/charts/HudChartCard";
import TimelinePanel from "@/components/data-display/TimelinePanel";
import {
  CELESTIAL_EVENTS_CATALOG,
  METEOR_SHOWERS,
  OBSERVER_LOCATIONS,
} from "@/lib/astronomy/sectionsData";

function getLunarPhaseName(deg) {
  if (deg < 22.5 || deg >= 337.5) return "NEW MOON";
  if (deg < 67.5) return "WAXING CRESCENT";
  if (deg < 112.5) return "FIRST QUARTER";
  if (deg < 157.5) return "WAXING GIBBOUS";
  if (deg < 202.5) return "FULL MOON";
  if (deg < 247.5) return "WANING GIBBOUS";
  if (deg < 292.5) return "LAST QUARTER";
  return "WANING CRESCENT";
}

const HISTORICAL_EVENT_MILESTONES = [
  {
    date: "1919-05-29",
    title: "EDDINGTON SOLAR ECLIPSE",
    metric: "1.75 ARCSEC DEFLECTION",
    summary:
      "Total solar eclipse observations in Sobral & Príncipe measured gravitational starlight bending near the Sun, confirming Einstein's General Relativity.",
    source: "Royal Society Historical Archive",
  },
  {
    date: "1833-11-12",
    title: "GREAT LEONID METEOR STORM",
    metric: "EST. >50,000 METEORS/HR",
    summary:
      "Historic meteor outburst over North America demonstrating a single radiant point in Leo and launching modern meteor astronomy.",
    source: "IMO Historical Record",
  },
  {
    date: "2020-12-21",
    title: "GREAT JUPITER–SATURN CONJUNCTION",
    metric: "0.1° SEPARATION",
    summary:
      "Closest visible Jupiter–Saturn conjunction since 1623, separated by just one-fifth of a full Moon diameter.",
    source: "JPL Horizons Ephemeris",
  },
  {
    date: "2024-04-08",
    title: "NORTH AMERICAN TOTAL SOLAR ECLIPSE",
    metric: "4M 28S MAX TOTALITY",
    summary:
      "Path of totality crossed Mexico, the United States, and Canada during high Solar Cycle 25 coronal streamer activity.",
    source: "NASA Eclipse Archive",
  },
];

export default function CelestialEventsView() {
  const [knowledgeMode, setKnowledgeMode] = useState("beginner");
  const [phaseDeg, setPhaseDeg] = useState(135);
  const [eclipseMode, setEclipseMode] = useState("solar");
  const [selectedLocId, setSelectedLocId] = useState("delhi");
  const [customLat, setCustomLat] = useState(28.6);

  const illuminationPct = Math.round(((1 - Math.cos((phaseDeg * Math.PI) / 180)) / 2) * 100);
  const phaseName = getLunarPhaseName(phaseDeg);

  const visibleEvents = useMemo(() => {
    return CELESTIAL_EVENTS_CATALOG.map((ev) => ({
      ...ev,
      visibleAtLat: customLat >= ev.latMin && customLat <= ev.latMax,
    }));
  }, [customLat]);

  const visibleShowers = useMemo(() => {
    return METEOR_SHOWERS.filter(
      (s) => customLat >= s.latRange[0] && customLat <= s.latRange[1]
    );
  }, [customLat]);

  return (
    <ObservatorySectionLayout
      code="04"
      title="CELESTIAL EVENTS"
      subtitle={
        knowledgeMode === "scientific"
          ? "Ephemeris planning module covering syzygy eclipse geometry, synodic lunar phase illumination, meteor stream Zenithal Hourly Rates (ZHR), and observer latitude visibility."
          : "Explore upcoming eclipses, meteor showers, Moon phases, and check which celestial events are visible from your location on Earth."
      }
      dataNote="Eclipse windows & meteor shower calendars sourced from NASA Eclipse Archive and IMO. Local visibility checks use observer latitude bounds."
      knowledgeMode={knowledgeMode}
      onChangeKnowledgeMode={setKnowledgeMode}
    >
      {/* Moon Phase & Eclipse Simulators */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(330px, 1fr))",
          gap: "14px",
          marginBottom: "16px",
        }}
      >
        <section className="hud-panel hud-brackets" style={{ padding: "14px 16px" }}>
          <div className="hud-bracket-inner" />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
              <Moon size={14} color="var(--color-cyan)" />
              <h2 className="hud-title" style={{ color: "var(--color-cyan)" }}>
                MOON PHASE EXPLORER
              </h2>
            </div>
            <span className="hud-badge hud-badge--cyan">{illuminationPct}% LIT</span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "18px", flexWrap: "wrap" }}>
            <svg width="118" height="118" viewBox="0 0 120 120" aria-label="Lunar phase diagram">
              <circle cx="60" cy="60" r="46" fill="#121418" stroke="#a66a38" strokeWidth="1.5" />
              <circle
                cx="60"
                cy="60"
                r="44"
                fill="#f2ede6"
                fillOpacity={illuminationPct / 100}
              />
              <circle cx="60" cy="60" r="54" fill="none" stroke="rgba(0,220,203,0.25)" strokeDasharray="3 4" />
            </svg>

            <div style={{ flex: 1, minWidth: "180px" }}>
              <div className="hud-label">CURRENT SIMULATED PHASE</div>
              <div className="hud-title" style={{ fontSize: "17px", marginTop: "2px" }}>
                {phaseName}
              </div>
              <div style={{ fontSize: "11px", color: "var(--text-secondary)", marginTop: "6px" }}>
                ELONGATION ANGLE: <span style={{ color: "var(--color-cyan)" }}>{phaseDeg}°</span>
              </div>
              <input
                type="range"
                min={0}
                max={359}
                value={phaseDeg}
                onChange={(e) => setPhaseDeg(Number(e.target.value))}
                style={{ width: "100%", marginTop: "8px" }}
                aria-label="Lunar elongation angle"
              />
              <div style={{ fontSize: "10px", color: "var(--text-muted)", marginTop: "4px" }}>
                0° NEW MOON · 90° FIRST QUARTER · 180° FULL · 270° LAST QUARTER
              </div>
            </div>
          </div>
        </section>

        <section className="hud-panel hud-brackets" style={{ padding: "14px 16px" }}>
          <div className="hud-bracket-inner" />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px", flexWrap: "wrap", gap: "6px" }}>
            <h2 className="hud-title">ECLIPSE SYZYGY SIMULATOR</h2>
            <div style={{ display: "flex", gap: "4px" }}>
              <button
                type="button"
                className={`hud-btn ${eclipseMode === "solar" ? "hud-btn--active" : ""}`}
                onClick={() => setEclipseMode("solar")}
                style={{ padding: "3px 8px", fontSize: "10px" }}
              >
                SOLAR ECLIPSE
              </button>
              <button
                type="button"
                className={`hud-btn ${eclipseMode === "lunar" ? "hud-btn--active" : ""}`}
                onClick={() => setEclipseMode("lunar")}
                style={{ padding: "3px 8px", fontSize: "10px" }}
              >
                LUNAR ECLIPSE
              </button>
            </div>
          </div>

          <svg width="100%" height="128" viewBox="0 0 420 128" role="img" aria-label="Eclipse alignment geometry">
            <rect x="0" y="0" width="420" height="128" fill="#050505" stroke="rgba(166,106,56,0.3)" />
            {/* Sun */}
            <circle cx="48" cy="64" r="26" fill="#ff7138" />
            <text x="48" y="106" textAnchor="middle" fill="#ff9c6e" fontSize="9">SUN</text>

            {/* Shadow cone */}
            <polygon
              points={
                eclipseMode === "solar"
                  ? "210,55 340,63 340,65 210,73"
                  : "240,46 370,61 370,67 240,82"
              }
              fill="rgba(0,220,203,0.18)"
            />

            {eclipseMode === "solar" ? (
              <>
                <circle cx="210" cy="64" r="9" fill="#d8dee8" />
                <text x="210" y="96" textAnchor="middle" fill="#a8b0b8" fontSize="9">MOON (NEW)</text>
                <circle cx="340" cy="64" r="18" fill="#3e8ede" stroke="#00dccb" strokeWidth="1.5" />
                <text x="340" y="102" textAnchor="middle" fill="#00dccb" fontSize="9">EARTH (UMBRA SPOT)</text>
              </>
            ) : (
              <>
                <circle cx="240" cy="64" r="18" fill="#3e8ede" stroke="#00dccb" strokeWidth="1.5" />
                <text x="240" y="102" textAnchor="middle" fill="#00dccb" fontSize="9">EARTH</text>
                <circle cx="335" cy="64" r="9" fill="#c83b30" />
                <text x="335" y="96" textAnchor="middle" fill="#ff9c6e" fontSize="9">MOON (FULL IN UMBRA)</text>
              </>
            )}
          </svg>

          <p style={{ marginTop: "8px", fontSize: "11px", color: "var(--text-secondary)" }}>
            {eclipseMode === "solar"
              ? "Solar Eclipse: Moon passes directly between Sun and Earth at New Moon, casting a narrow ~100–250 km umbra track of totality."
              : "Lunar Eclipse: Earth's shadow envelops the Full Moon; refracted red sunlight through Earth's atmosphere gives totality its copper hue."}
          </p>
        </section>
      </div>

      {/* WHERE CAN I SEE IT Feature */}
      <section className="hud-panel hud-brackets hud-brackets--cyan" style={{ padding: "16px", marginBottom: "16px" }}>
        <div className="hud-bracket-inner" />
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "10px",
            marginBottom: "12px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <MapPin size={15} color="var(--color-cyan)" />
            <h2 className="hud-title" style={{ color: "var(--color-cyan)" }}>
              WHERE CAN I SEE IT // LOCATION VISIBILITY PLANNER
            </h2>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            {OBSERVER_LOCATIONS.map((loc) => (
              <button
                key={loc.id}
                type="button"
                className={`hud-btn ${selectedLocId === loc.id ? "hud-btn--active" : ""}`}
                onClick={() => {
                  setSelectedLocId(loc.id);
                  setCustomLat(loc.lat);
                }}
                style={{ padding: "4px 8px", fontSize: "10px" }}
              >
                {loc.name}
              </button>
            ))}
            <label style={{ display: "flex", alignItems: "center", gap: "5px", fontSize: "10px" }}>
              <span className="hud-label">LAT°:</span>
              <input
                type="number"
                min={-90}
                max={90}
                step={0.5}
                value={customLat}
                onChange={(e) => {
                  setSelectedLocId("custom");
                  setCustomLat(Math.max(-90, Math.min(90, Number(e.target.value) || 0)));
                }}
                className="hud-date-input"
                style={{ width: "68px" }}
              />
            </label>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: "10px",
          }}
        >
          {visibleEvents.map((ev) => (
            <div
              key={ev.id}
              className="telemetry-block"
              style={{
                borderColor: ev.visibleAtLat ? "var(--border-cyan)" : "var(--border-subtle)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "6px" }}>
                <span className="hud-badge hud-badge--solar">{ev.date}</span>
                <span className={`hud-badge ${ev.visibleAtLat ? "hud-badge--cyan" : ""}`}>
                  <Eye size={10} />
                  {ev.visibleAtLat ? "VISIBLE AT LATITUDE" : "OUTSIDE LAT BAND"}
                </span>
              </div>
              <div style={{ marginTop: "7px", fontSize: "12px", color: "var(--text-primary)" }}>
                {ev.title}
              </div>
              <div style={{ marginTop: "4px", fontSize: "10px", color: "var(--text-secondary)" }}>
                {ev.lonNote}
              </div>
              <div className="hud-label" style={{ marginTop: "5px", fontSize: "9px" }}>
                LAT BAND: {ev.latMin}° TO {ev.latMax}° · {ev.source}
              </div>
            </div>
          ))}
        </div>

        <div className="telemetry-block" style={{ marginTop: "10px", fontSize: "11px" }}>
          <Calendar size={12} style={{ display: "inline", marginRight: "6px", color: "var(--color-solar)" }} />
          <strong>METEOR SHOWERS VISIBLE FROM {customLat.toFixed(1)}° LAT:</strong>{" "}
          {visibleShowers.map((s) => `${s.name} (${s.peak})`).join(" · ")}
        </div>
      </section>

      {/* Meteor Shower Chart + Historical Timeline */}
      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        <HudChartCard
          title="MAJOR METEOR SHOWERS // PEAK ZENITHAL HOURLY RATE (ZHR)"
          subtitle="Ideal dark-sky hourly meteor rates across annual orbital debris streams"
          statusBadge="IMO CALENDAR REF"
          source="International Meteor Organization"
          height={230}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={METEOR_SHOWERS}>
              <CartesianGrid stroke="rgba(255,113,56,0.12)" strokeDasharray="3 3" />
              <XAxis dataKey="name" stroke="#a8b0b8" tick={{ fontSize: 10 }} />
              <YAxis stroke="#a8b0b8" tick={{ fontSize: 10 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0a0b0c",
                  border: "1px solid #ff7138",
                  fontSize: "11px",
                  color: "#f2ede6",
                }}
              />
              <Bar dataKey="zhr" name="Peak ZHR (meteors/hr)" fill="#ff7138" />
            </BarChart>
          </ResponsiveContainer>
        </HudChartCard>

        <TimelinePanel
          title="LANDMARK CELESTIAL OBSERVATIONS"
          statusBadge="HISTORICAL RECORD"
          items={HISTORICAL_EVENT_MILESTONES}
        />
      </div>
    </ObservatorySectionLayout>
  );
}
