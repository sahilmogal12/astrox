"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Crosshair, ExternalLink, X } from "lucide-react";

export default function FloatingPlanetHud({
  body,
  visible,
  knowledgeMode,
  onFocus,
  onExplore,
  onDismiss,
}) {
  if (!body || !visible) return null;

  return (
    <AnimatePresence>
      <motion.div
        key={body.id}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 12 }}
        transition={{ duration: 0.18 }}
        className="hud-panel hud-brackets hud-brackets--cyan floating-planet-card"
        role="region"
        aria-label={`Selected body summary for ${body.name}`}
      >
        <div className="hud-bracket-inner" />

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "10px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            <span
              className="target-dot"
              style={{ backgroundColor: body.colorHex, boxShadow: `0 0 8px ${body.colorHex}` }}
            />
            <span className="hud-title" style={{ fontSize: "15px", color: "var(--color-cyan)" }}>
              {body.name}
            </span>
            <span className="hud-badge hud-badge--solar">{body.classification}</span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <button
              type="button"
              className="hud-btn"
              onClick={onFocus}
              style={{ padding: "4px 8px", fontSize: "10px" }}
            >
              <Crosshair size={11} />
              <span>LOCK</span>
            </button>
            <button
              type="button"
              className="hud-btn hud-btn--solar"
              onClick={onExplore}
              style={{ padding: "4px 9px", fontSize: "10px" }}
            >
              <ExternalLink size={11} />
              <span>EXPLORE PLANET</span>
            </button>
            <button
              type="button"
              className="hud-collapse-btn"
              onClick={onDismiss}
              title="Hide floating callout"
              aria-label="Hide floating callout"
            >
              <X size={12} />
            </button>
          </div>
        </div>

        <p
          style={{
            marginTop: "6px",
            fontSize: "11px",
            color: "var(--text-secondary)",
            lineHeight: 1.4,
          }}
        >
          {knowledgeMode === "scientific" ? body.scientificSummary : body.beginnerSummary}
        </p>

        <div className="floating-planet-meta">
          <div className="telemetry-cell">
            <div className="hud-label">DIAMETER</div>
            <div className="hud-readout" style={{ fontSize: "12px" }}>
              {body.diameterKm.toLocaleString()} km
            </div>
          </div>
          <div className="telemetry-cell">
            <div className="hud-label">DIST FROM SUN</div>
            <div className="hud-readout" style={{ fontSize: "12px", color: "var(--color-solar)" }}>
              {body.distanceAU === 0 ? "0.00 AU" : `${body.distanceMillionKm} M km`}
            </div>
          </div>
          <div className="telemetry-cell">
            <div className="hud-label">ORBITAL / ROT</div>
            <div className="hud-readout" style={{ fontSize: "11px" }}>
              {body.orbitalPeriodDays ? `${body.orbitalPeriodDays} d` : "GALACTIC"} /{" "}
              {Math.abs(body.rotationPeriodHours).toFixed(1)} h
            </div>
          </div>
          <div className="telemetry-cell">
            <div className="hud-label">MOONS / TEMP</div>
            <div className="hud-readout" style={{ fontSize: "11px", color: "var(--color-cyan)" }}>
              {body.moons} MOONS · {body.temperatureK} K
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
