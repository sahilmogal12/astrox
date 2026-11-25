"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Activity, ChevronLeft, ChevronRight, Radio, Sun, Wind } from "lucide-react";
import { SOLAR_SYSTEM_BODIES } from "@/lib/astronomy/solarSystemData";
import { formatSimDateUTC } from "@/lib/astronomy/orbitalMechanics";

export default function LeftObservatoryPanel({
  collapsed,
  onToggleCollapse,
  selectedId,
  onSelectBody,
  simDate,
  isPaused,
}) {
  if (collapsed) {
    return (
      <button
        type="button"
        className="hud-collapsed-tab hud-collapsed-tab--left"
        onClick={onToggleCollapse}
        aria-label="Expand solar and space weather panel"
      >
        <Activity size={13} />
        <span>HELIOSPHERE HUD</span>
        <ChevronRight size={13} />
      </button>
    );
  }

  return (
    <AnimatePresence>
      <motion.aside
        initial={{ opacity: 0, x: -16 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.2 }}
        className="hud-panel hud-brackets hud-side-left"
        aria-label="Solar activity and target acquisition"
      >
        <div className="hud-bracket-inner" />

        <div className="hud-panel-header">
          <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
            <Sun size={14} color="var(--color-solar)" />
            <span className="hud-title">HELIOSPHERE // WEATHER</span>
          </div>
          <button
            type="button"
            className="hud-collapse-btn"
            onClick={onToggleCollapse}
            title="Collapse panel"
            aria-label="Collapse heliosphere panel"
          >
            <ChevronLeft size={13} />
          </button>
        </div>

        <div className="hud-panel-body">
          {/* Simulation Epoch vs Live Distinction */}
          <div className="telemetry-block">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span className="hud-label">SIMULATION EPOCH</span>
              <span className={`hud-badge ${isPaused ? "hud-badge--solar" : "hud-badge--cyan"}`}>
                {isPaused ? "PAUSED" : "KEPLERIAN J2000"}
              </span>
            </div>
            <div className="hud-readout" style={{ marginTop: "4px", fontSize: "12px", color: "var(--color-cyan)" }}>
              {formatSimDateUTC(simDate)}
            </div>
          </div>

          {/* Solar Activity & Solar Wind Conditions (Baseline awaiting Phase 3 APIs) */}
          <div className="telemetry-block">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
              <span className="hud-label" style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                <Wind size={11} color="var(--color-solar)" />
                SOLAR WIND &amp; ACTIVITY
              </span>
              <span className="hud-badge hud-badge--solar">BASELINE REF</span>
            </div>

            <div className="telemetry-grid">
              <div className="telemetry-cell">
                <div className="hud-label">WIND VELOCITY</div>
                <div className="telemetry-value">
                  ~400<span className="hud-unit">km/s</span>
                </div>
                <div className="hud-label" style={{ fontSize: "8px", marginTop: "2px" }}>
                  QUIET REF · NOAA SWPC
                </div>
              </div>
              <div className="telemetry-cell">
                <div className="hud-label">X-RAY FLUX</div>
                <div className="telemetry-value">
                  A–B<span className="hud-unit">CLASS</span>
                </div>
                <div className="hud-label" style={{ fontSize: "8px", marginTop: "2px" }}>
                  QUIET REF · GOES
                </div>
              </div>
              <div className="telemetry-cell">
                <div className="hud-label">IMF Bz</div>
                <div className="telemetry-value telemetry-value--cyan">
                  0 ± 3<span className="hud-unit">nT</span>
                </div>
                <div className="hud-label" style={{ fontSize: "8px", marginTop: "2px" }}>
                  NOMINAL REF · DSCOVR
                </div>
              </div>
              <div className="telemetry-cell">
                <div className="hud-label">KP INDEX</div>
                <div className="telemetry-value telemetry-value--cyan">
                  0–2<span className="hud-unit">QUIET</span>
                </div>
                <div className="hud-label" style={{ fontSize: "8px", marginTop: "2px" }}>
                  NOMINAL REF · NOAA
                </div>
              </div>
            </div>

            <div
              style={{
                marginTop: "7px",
                padding: "5px 7px",
                borderLeft: "2px solid var(--color-solar)",
                background: "rgba(255, 113, 56, 0.05)",
                fontSize: "10px",
                color: "var(--text-secondary)",
              }}
            >
              <Radio size={10} style={{ display: "inline", marginRight: "5px", color: "var(--color-solar)" }} />
              Reference quiet-Sun baseline shown. Live NASA DONKI &amp; NOAA SWPC telemetry streams activate in Phase 3.
            </div>
          </div>

          {/* Target Acquisition Selector */}
          <div className="telemetry-block">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
              <span className="hud-label">TARGET ACQUISITION</span>
              <span className="hud-label" style={{ color: "var(--color-cyan)" }}>9 BODIES</span>
            </div>

            <div className="target-list">
              {SOLAR_SYSTEM_BODIES.map((body) => {
                const active = selectedId === body.id;
                return (
                  <button
                    key={body.id}
                    type="button"
                    className={`target-chip ${active ? "target-chip--active" : ""}`}
                    onClick={() => onSelectBody(body.id)}
                  >
                    <span
                      className="target-dot"
                      style={{
                        backgroundColor: body.colorHex,
                        boxShadow: active ? `0 0 8px ${body.colorHex}` : "none",
                      }}
                    />
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
                      {body.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </motion.aside>
    </AnimatePresence>
  );
}
