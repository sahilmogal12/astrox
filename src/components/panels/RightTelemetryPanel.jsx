"use client";

import { useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Crosshair,
  ExternalLink,
  Telescope,
} from "lucide-react";
import { SOLAR_BODY_MAP } from "@/lib/astronomy/solarSystemData";
import {
  auToMillionKm,
  computeDistanceFromEarthAU,
  computeHeliocentricState,
} from "@/lib/astronomy/orbitalMechanics";

export default function RightTelemetryPanel({
  collapsed,
  onToggleCollapse,
  selectedBody,
  simDate,
  knowledgeMode,
  onToggleKnowledgeMode,
  onFocusBody,
  onExplorePlanet,
}) {
  const earthBody = SOLAR_BODY_MAP.earth;

  const liveTelemetry = useMemo(() => {
    if (!selectedBody) return null;
    const state = computeHeliocentricState(selectedBody.elements, simDate);
    const distEarthAU = computeDistanceFromEarthAU(selectedBody, earthBody, simDate);
    return {
      ...state,
      distEarthAU,
    };
  }, [selectedBody, earthBody, simDate]);

  if (collapsed) {
    return (
      <button
        type="button"
        className="hud-collapsed-tab hud-collapsed-tab--right"
        onClick={onToggleCollapse}
        aria-label="Expand target telemetry panel"
      >
        <ChevronLeft size={13} />
        <span>TARGET TELEMETRY</span>
        <Telescope size={13} />
      </button>
    );
  }

  return (
    <AnimatePresence>
      <motion.aside
        initial={{ opacity: 0, x: 16 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.2 }}
        className="hud-panel hud-brackets hud-brackets--cyan hud-side-right"
        aria-label="Selected body orbital telemetry"
      >
        <div className="hud-bracket-inner" />

        <div className="hud-panel-header">
          <button
            type="button"
            className="hud-collapse-btn"
            onClick={onToggleCollapse}
            title="Collapse panel"
            aria-label="Collapse target telemetry panel"
          >
            <ChevronRight size={13} />
          </button>
          <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
            <span className="hud-title" style={{ color: "var(--color-cyan)" }}>
              {selectedBody ? `${selectedBody.code} // ${selectedBody.name}` : "NO TARGET"}
            </span>
            <Telescope size={14} color="var(--color-cyan)" />
          </div>
        </div>

        {selectedBody && (
          <div className="hud-panel-body">
            {/* Classification & Knowledge Depth Toggle */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "6px" }}>
              <span className="hud-badge hud-badge--cyan">{selectedBody.classification}</span>
              <div style={{ display: "flex", gap: "3px" }}>
                <button
                  type="button"
                  className={`hud-btn ${knowledgeMode === "beginner" ? "hud-btn--active" : ""}`}
                  style={{ padding: "3px 6px", fontSize: "9px" }}
                  onClick={() => onToggleKnowledgeMode("beginner")}
                >
                  BASIC
                </button>
                <button
                  type="button"
                  className={`hud-btn ${knowledgeMode === "scientific" ? "hud-btn--active" : ""}`}
                  style={{ padding: "3px 6px", fontSize: "9px" }}
                  onClick={() => onToggleKnowledgeMode("scientific")}
                >
                  SCI
                </button>
              </div>
            </div>

            {/* Scientific / Beginner Description */}
            <div className="telemetry-block" style={{ fontSize: "11px", color: "var(--text-secondary)" }}>
              {knowledgeMode === "scientific"
                ? selectedBody.scientificSummary
                : selectedBody.beginnerSummary}
            </div>

            {/* Physical & Orbital Parameters */}
            <div className="telemetry-grid">
              <div className="telemetry-cell">
                <div className="hud-label">DIAMETER</div>
                <div className="telemetry-value">
                  {selectedBody.diameterKm.toLocaleString()}
                  <span className="hud-unit">km</span>
                </div>
              </div>
              <div className="telemetry-cell">
                <div className="hud-label">MEAN DIST (SUN)</div>
                <div className="telemetry-value telemetry-value--solar">
                  {selectedBody.distanceAU === 0 ? "0.00" : selectedBody.distanceAU.toFixed(3)}
                  <span className="hud-unit">AU</span>
                </div>
              </div>
              <div className="telemetry-cell">
                <div className="hud-label">ORBITAL PERIOD</div>
                <div className="telemetry-value" style={{ fontSize: "12px" }}>
                  {selectedBody.orbitalPeriodLabel}
                </div>
              </div>
              <div className="telemetry-cell">
                <div className="hud-label">ROTATION</div>
                <div className="telemetry-value" style={{ fontSize: "12px" }}>
                  {selectedBody.rotationPeriodLabel}
                </div>
              </div>
              <div className="telemetry-cell">
                <div className="hud-label">KNOWN MOONS</div>
                <div className="telemetry-value telemetry-value--cyan">
                  {selectedBody.moons}
                </div>
              </div>
              <div className="telemetry-cell">
                <div className="hud-label">TEMPERATURE</div>
                <div className="telemetry-value" style={{ fontSize: "11px" }}>
                  {selectedBody.temperatureLabel}
                </div>
              </div>
            </div>

            {/* Calculated Keplerian Ephemeris at Sim Epoch */}
            {liveTelemetry && (
              <div className="telemetry-block">
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "5px" }}>
                  <span className="hud-label">KEPLERIAN EPHEMERIS</span>
                  <span className="hud-badge hud-badge--solar">SIMULATED</span>
                </div>
                <div className="telemetry-grid">
                  <div className="telemetry-cell">
                    <div className="hud-label">HELIOCENTRIC r</div>
                    <div className="telemetry-value" style={{ fontSize: "12px" }}>
                      {liveTelemetry.radiusAU.toFixed(4)}
                      <span className="hud-unit">AU</span>
                    </div>
                  </div>
                  <div className="telemetry-cell">
                    <div className="hud-label">EARTH RANGE</div>
                    <div className="telemetry-value telemetry-value--cyan" style={{ fontSize: "12px" }}>
                      {liveTelemetry.distEarthAU !== null
                        ? `${liveTelemetry.distEarthAU.toFixed(3)}`
                        : "—"}
                      <span className="hud-unit">AU</span>
                    </div>
                  </div>
                  <div className="telemetry-cell">
                    <div className="hud-label">ECLIPTIC LON</div>
                    <div className="telemetry-value" style={{ fontSize: "12px" }}>
                      {liveTelemetry.eclipticLonDeg.toFixed(2)}°
                    </div>
                  </div>
                  <div className="telemetry-cell">
                    <div className="hud-label">EARTH DIST (KM)</div>
                    <div className="telemetry-value" style={{ fontSize: "12px" }}>
                      {liveTelemetry.distEarthAU !== null
                        ? `${auToMillionKm(liveTelemetry.distEarthAU).toFixed(1)}`
                        : "—"}
                      <span className="hud-unit">M km</span>
                    </div>
                  </div>
                </div>

                {selectedBody.elements && (
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      marginTop: "6px",
                      fontSize: "10px",
                      color: "var(--text-muted)",
                    }}
                  >
                    <span>e = {selectedBody.elements.e.toFixed(4)}</span>
                    <span>i = {selectedBody.elements.i.toFixed(2)}°</span>
                    <span>TILT = {selectedBody.axialTiltDeg}°</span>
                  </div>
                )}
              </div>
            )}

            {/* Source Attribution */}
            <div style={{ fontSize: "9px", color: "var(--text-muted)", letterSpacing: "0.08em" }}>
              SOURCE: {selectedBody.source}
            </div>

            {/* Action Buttons */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px" }}>
              <button
                type="button"
                className="hud-btn"
                onClick={onFocusBody}
              >
                <Crosshair size={12} />
                <span>FOCUS CAM</span>
              </button>
              <button
                type="button"
                className="hud-btn hud-btn--solar"
                onClick={onExplorePlanet}
              >
                <ExternalLink size={12} />
                <span>EXPLORE PLANET</span>
              </button>
            </div>
          </div>
        )}
      </motion.aside>
    </AnimatePresence>
  );
}
