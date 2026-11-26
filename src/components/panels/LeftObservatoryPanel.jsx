"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Activity, ChevronLeft, ChevronRight, Radio, Sun, Wind } from "lucide-react";
import { SOLAR_SYSTEM_BODIES } from "@/lib/astronomy/solarSystemData";
import { formatSimDateUTC } from "@/lib/astronomy/orbitalMechanics";
import HudFrameDecoration from "@/components/hud/HudFrameDecoration";
import TelemetryCell from "@/components/hud/TelemetryCell";

export default function LeftObservatoryPanel({
  collapsed,
  onToggleCollapse,
  selectedId,
  onSelectBody,
  simDate,
  isPaused,
}) {
  const [weather, setWeather] = useState(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch("/api/space-weather");
        if (!res.ok) return;
        const data = await res.json();
        if (active) setWeather(data);
      } catch {
        // Keep baseline fallback when offline
      }
    };
    load();
    const id = setInterval(load, 60_000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  const isLive = Boolean(weather?.live);
  const kpVal = weather?.kpIndex;
  const kpStatus =
    kpVal == null ? "QUIET" : kpVal >= 5 ? "STORM" : kpVal >= 4 ? "ACTIVE" : "QUIET";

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
        className="hud-panel hud-panel--chamfered hud-side-left"
        aria-label="Solar activity and target acquisition"
      >
        <HudFrameDecoration mode="panel" />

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
        <div className="hud-neon-strip" aria-hidden="true" />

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
              <span className={`hud-badge ${isLive ? "hud-badge--cyan" : "hud-badge--solar"}`}>
                {isLive ? "LIVE · NOAA" : "BASELINE REF"}
              </span>
            </div>

            <div className="telemetry-grid">
              <TelemetryCell
                label="WIND VELOCITY"
                side="right"
                tooltip="Speed of charged solar wind plasma streaming outward from the Sun. Typical quiet speed is ~350–450 km/s; coronal mass ejections can exceed 1,000 km/s."
              >
                <div className="telemetry-value">
                  {isLive ? Math.round(weather.windSpeedKms) : "~400"}
                  <span className="hud-unit">km/s</span>
                </div>
                <div className="hud-label" style={{ fontSize: "8px", marginTop: "2px" }}>
                  {isLive ? "LIVE · NOAA SWPC" : "QUIET REF · NOAA SWPC"}
                </div>
              </TelemetryCell>
              <TelemetryCell
                label="X-RAY FLUX"
                side="right"
                tooltip="Peak solar X-ray flare intensity measured by GOES satellites. A/B is quiet, C is minor, M is moderate, and X is major radio-blackout class."
              >
                <div className="telemetry-value">
                  {isLive ? weather.xrayClass : "A–B"}
                  <span className="hud-unit">CLASS</span>
                </div>
                <div className="hud-label" style={{ fontSize: "8px", marginTop: "2px" }}>
                  {isLive ? "LIVE · GOES" : "QUIET REF · GOES"}
                </div>
              </TelemetryCell>
              <TelemetryCell
                label="IMF Bz"
                side="right"
                tooltip="North–south component of the Interplanetary Magnetic Field (nT). Strongly negative (southward) Bz values couple with Earth's magnetosphere to trigger geomagnetic storms."
              >
                <div className="telemetry-value telemetry-value--cyan">
                  {isLive ? weather.bzNt.toFixed(1) : "0 ± 3"}
                  <span className="hud-unit">nT</span>
                </div>
                <div className="hud-label" style={{ fontSize: "8px", marginTop: "2px" }}>
                  {isLive ? "LIVE · DSCOVR" : "NOMINAL REF · DSCOVR"}
                </div>
              </TelemetryCell>
              <TelemetryCell
                label="KP INDEX"
                side="right"
                tooltip="Global geomagnetic disturbance scale from 0 (calm) to 9 (extreme storm). Values of 5+ indicate active aurora and satellite/grid storm conditions."
              >
                <div className="telemetry-value telemetry-value--cyan">
                  {isLive ? weather.kpIndex.toFixed(1) : "0–2"}
                  <span className="hud-unit">{kpStatus}</span>
                </div>
                <div className="hud-label" style={{ fontSize: "8px", marginTop: "2px" }}>
                  {isLive ? "LIVE · NOAA" : "NOMINAL REF · NOAA"}
                </div>
              </TelemetryCell>
            </div>

            <div
              style={{
                marginTop: "7px",
                padding: "5px 7px",
                borderLeft: `2px solid ${isLive ? "var(--color-cyan)" : "var(--color-solar)"}`,
                background: isLive ? "rgba(0, 220, 203, 0.05)" : "rgba(255, 113, 56, 0.05)",
                fontSize: "10px",
                color: "var(--text-secondary)",
              }}
            >
              <Radio
                size={10}
                style={{
                  display: "inline",
                  marginRight: "5px",
                  color: isLive ? "var(--color-cyan)" : "var(--color-solar)",
                }}
              />
              {isLive
                ? "Live NOAA SWPC & GOES space-weather telemetry stream active (60s refresh)."
                : "Reference quiet-Sun baseline shown. Live NOAA SWPC telemetry activates automatically when reachable."}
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
