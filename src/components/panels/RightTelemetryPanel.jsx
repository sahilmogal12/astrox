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
import HudFrameDecoration from "@/components/hud/HudFrameDecoration";
import TelemetryCell from "@/components/hud/TelemetryCell";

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
        className="hud-panel hud-panel--chamfered hud-side-right"
        aria-label="Selected body orbital telemetry"
      >
        <HudFrameDecoration mode="panel" />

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
        <div className="hud-neon-strip" aria-hidden="true" />

        {selectedBody && (
          <div className="hud-panel-body">
            {/* Classification & Knowledge Depth Toggle */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "6px" }}>
              <span className="hud-badge hud-badge--cyan">{selectedBody.classification}</span>
              <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                <button
                  type="button"
                  className={`hud-btn hud-btn-toggle ${knowledgeMode === "beginner" ? "hud-btn--active" : ""}`}
                  onClick={() => onToggleKnowledgeMode("beginner")}
                >
                  BASIC
                </button>
                <button
                  type="button"
                  className={`hud-btn hud-btn-toggle ${knowledgeMode === "scientific" ? "hud-btn--active" : ""}`}
                  onClick={() => onToggleKnowledgeMode("scientific")}
                >
                  SCI
                </button>
              </div>
            </div>

            {/* Orbital Reference Summary */}
            <div className="telemetry-grid">
              <TelemetryCell
                label="MEAN DIST (AU)"
                side="left"
                tooltip="Average orbital distance (semi-major axis) from the Sun in Astronomical Units, where 1 AU equals Earth's mean distance (~149.6M km)."
              >
                <div className="telemetry-value telemetry-value--solar">
                  {selectedBody.distanceAU === 0 ? "0.00" : selectedBody.distanceAU.toFixed(3)}
                  <span className="hud-unit">AU</span>
                </div>
              </TelemetryCell>
              <TelemetryCell
                label="REFERENCE FRAME"
                side="left"
                tooltip="Standard J2000.0 heliocentric ecliptic coordinate system anchored to Earth's mean orbital plane on Jan 1, 2000."
              >
                <div className="telemetry-value telemetry-value--cyan" style={{ fontSize: "12px" }}>
                  J2000 ECLIPTIC
                </div>
              </TelemetryCell>
            </div>

            {/* Calculated Keplerian Ephemeris at Sim Epoch */}
            {liveTelemetry && (
              <div className="telemetry-block">
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "5px" }}>
                  <span className="hud-label">KEPLERIAN EPHEMERIS</span>
                  <span className="hud-badge hud-badge--solar">SIMULATED</span>
                </div>
                <div className="telemetry-grid">
                  <TelemetryCell
                    label="HELIOCENTRIC r"
                    side="left"
                    tooltip="Instantaneous distance from the Sun's center to this body at the current simulation date, varying along its elliptical orbit."
                  >
                    <div className="telemetry-value" style={{ fontSize: "12px" }}>
                      {liveTelemetry.radiusAU.toFixed(4)}
                      <span className="hud-unit">AU</span>
                    </div>
                  </TelemetryCell>
                  <TelemetryCell
                    label="EARTH RANGE"
                    side="left"
                    tooltip="Straight-line distance between Earth and this body at the current simulation epoch, measured in Astronomical Units (AU)."
                  >
                    <div className="telemetry-value telemetry-value--cyan" style={{ fontSize: "12px" }}>
                      {liveTelemetry.distEarthAU !== null
                        ? `${liveTelemetry.distEarthAU.toFixed(3)}`
                        : "—"}
                      <span className="hud-unit">AU</span>
                    </div>
                  </TelemetryCell>
                  <TelemetryCell
                    label="ECLIPTIC LON"
                    side="left"
                    tooltip="Orbital angle (0°–360°) around the Sun along the ecliptic plane, measured eastward from the J2000 vernal equinox."
                  >
                    <div className="telemetry-value" style={{ fontSize: "12px" }}>
                      {liveTelemetry.eclipticLonDeg.toFixed(2)}°
                    </div>
                  </TelemetryCell>
                  <TelemetryCell
                    label="EARTH DIST (KM)"
                    side="left"
                    tooltip="Current straight-line separation from Earth converted to millions of kilometers (1 AU ≈ 149.6M km)."
                  >
                    <div className="telemetry-value" style={{ fontSize: "12px" }}>
                      {liveTelemetry.distEarthAU !== null
                        ? `${auToMillionKm(liveTelemetry.distEarthAU).toFixed(1)}`
                        : "—"}
                      <span className="hud-unit">M km</span>
                    </div>
                  </TelemetryCell>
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
            <div className="hud-panel-actions">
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
