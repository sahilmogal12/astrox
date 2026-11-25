"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, Rocket, X } from "lucide-react";
import { auToMillionKm, computeDistanceFromEarthAU } from "@/lib/astronomy/orbitalMechanics";
import { SOLAR_BODY_MAP } from "@/lib/astronomy/solarSystemData";

export default function PlanetDetailModal({
  body,
  simDate,
  knowledgeMode,
  onToggleKnowledgeMode,
  onClose,
}) {
  if (!body) return null;

  const distEarthAU = computeDistanceFromEarthAU(body, SOLAR_BODY_MAP.earth, simDate);

  const relatedSection =
    body.id === "sun"
      ? { href: "/solar-observatory", label: "OPEN 01 // SOLAR OBSERVATORY" }
      : body.id === "earth"
      ? { href: "/earth-monitor", label: "OPEN 03 // EARTH MONITOR" }
      : { href: "/mission-control", label: "OPEN 05 // MISSION CONTROL" };

  return (
    <div className="hud-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.18 }}
        className="hud-modal-window hud-brackets"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="hud-bracket-inner" />

        <div className="hud-panel-header" style={{ padding: "12px 16px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span
              className="target-dot"
              style={{
                width: "10px",
                height: "10px",
                backgroundColor: body.colorHex,
                boxShadow: `0 0 10px ${body.colorHex}`,
              }}
            />
            <div>
              <div className="hud-label">PLANETARY DOSSIER // {body.code}</div>
              <h2 className="hud-title" style={{ fontSize: "20px", color: "var(--text-primary)" }}>
                {body.name} — <span style={{ color: "var(--color-cyan)" }}>{body.classification}</span>
              </h2>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <button
              type="button"
              className={`hud-btn ${knowledgeMode === "beginner" ? "hud-btn--active" : ""}`}
              onClick={() => onToggleKnowledgeMode("beginner")}
            >
              BEGINNER
            </button>
            <button
              type="button"
              className={`hud-btn ${knowledgeMode === "scientific" ? "hud-btn--active" : ""}`}
              onClick={() => onToggleKnowledgeMode("scientific")}
            >
              SCIENTIFIC
            </button>
            <button
              type="button"
              className="hud-collapse-btn"
              onClick={onClose}
              aria-label="Close planetary dossier"
            >
              <X size={15} />
            </button>
          </div>
        </div>

        <div style={{ padding: "16px", display: "flex", flexDirection: "column", gap: "14px" }}>
          <div className="telemetry-block" style={{ fontSize: "12px", lineHeight: 1.6 }}>
            <div className="hud-label" style={{ marginBottom: "4px", color: "var(--color-solar)" }}>
              {knowledgeMode === "scientific" ? "SCIENTIFIC BRIEFING" : "EXPLORER BRIEFING"}
            </div>
            <p style={{ color: "var(--text-primary)" }}>
              {knowledgeMode === "scientific" ? body.scientificSummary : body.beginnerSummary}
            </p>
          </div>

          {/* Comprehensive Physical & Orbital Telemetry Grid */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
              gap: "8px",
            }}
          >
            <div className="telemetry-cell">
              <div className="hud-label">EQUATORIAL DIAMETER</div>
              <div className="telemetry-value">{body.diameterKm.toLocaleString()} km</div>
            </div>
            <div className="telemetry-cell">
              <div className="hud-label">MASS</div>
              <div className="telemetry-value" style={{ fontSize: "13px" }}>{body.massLabel}</div>
            </div>
            <div className="telemetry-cell">
              <div className="hud-label">MEAN SOLAR DISTANCE</div>
              <div className="telemetry-value telemetry-value--solar">
                {body.distanceAU === 0 ? "0.000 AU" : `${body.distanceAU.toFixed(4)} AU (${body.distanceMillionKm} M km)`}
              </div>
            </div>
            <div className="telemetry-cell">
              <div className="hud-label">CURRENT EARTH RANGE</div>
              <div className="telemetry-value telemetry-value--cyan">
                {distEarthAU !== null
                  ? `${distEarthAU.toFixed(3)} AU (${auToMillionKm(distEarthAU).toFixed(1)} M km)`
                  : "0.000 AU"}
              </div>
            </div>
            <div className="telemetry-cell">
              <div className="hud-label">ORBITAL PERIOD</div>
              <div className="telemetry-value" style={{ fontSize: "13px" }}>{body.orbitalPeriodLabel}</div>
            </div>
            <div className="telemetry-cell">
              <div className="hud-label">SIDEREAL ROTATION</div>
              <div className="telemetry-value" style={{ fontSize: "13px" }}>{body.rotationPeriodLabel}</div>
            </div>
            <div className="telemetry-cell">
              <div className="hud-label">AXIAL OBLIQUITY</div>
              <div className="telemetry-value">{body.axialTiltDeg}°</div>
            </div>
            <div className="telemetry-cell">
              <div className="hud-label">SURFACE GRAVITY</div>
              <div className="telemetry-value">{body.gravityMs2} m/s²</div>
            </div>
            <div className="telemetry-cell">
              <div className="hud-label">ESCAPE VELOCITY</div>
              <div className="telemetry-value">{body.escapeVelocityKms} km/s</div>
            </div>
            <div className="telemetry-cell">
              <div className="hud-label">KNOWN MOONS</div>
              <div className="telemetry-value telemetry-value--cyan">{body.moons}</div>
            </div>
            <div className="telemetry-cell">
              <div className="hud-label">TEMPERATURE</div>
              <div className="telemetry-value" style={{ fontSize: "12px" }}>{body.temperatureLabel}</div>
            </div>
            {body.elements && (
              <div className="telemetry-cell">
                <div className="hud-label">ECCENTRICITY / INCL</div>
                <div className="telemetry-value" style={{ fontSize: "12px" }}>
                  e={body.elements.e.toFixed(4)} · i={body.elements.i.toFixed(2)}°
                </div>
              </div>
            )}
          </div>

          <div className="telemetry-block">
            <div className="hud-label" style={{ marginBottom: "4px" }}>ATMOSPHERIC / EXOSPHERIC COMPOSITION</div>
            <div style={{ color: "var(--text-primary)", fontSize: "12px" }}>{body.atmosphere}</div>
          </div>

          <div className="telemetry-block">
            <div className="hud-label" style={{ marginBottom: "6px", display: "flex", alignItems: "center", gap: "5px" }}>
              <Rocket size={11} color="var(--color-solar)" />
              KEY OBSERVATION MISSIONS
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
              {body.missions.map((mission) => (
                <span key={mission} className="hud-badge hud-badge--cyan">
                  {mission}
                </span>
              ))}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "10px",
              paddingTop: "6px",
              borderTop: "1px solid var(--border-subtle)",
            }}
          >
            <div className="hud-label">
              DATA ATTRIBUTION: {body.source} · STATUS: AUTHORITATIVE PHYSICAL REFERENCE
            </div>
            <Link href={relatedSection.href} className="hud-btn hud-btn--solar" onClick={onClose}>
              <span>{relatedSection.label}</span>
              <ArrowUpRight size={13} />
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
