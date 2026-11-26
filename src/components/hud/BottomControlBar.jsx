"use client";

import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  EyeOff,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Tag,
} from "lucide-react";
import {
  SIMULATION_SPEEDS,
  formatSimDateUTC,
} from "@/lib/astronomy/orbitalMechanics";
import HudFrameDecoration from "@/components/hud/HudFrameDecoration";

export default function BottomControlBar({
  collapsed,
  onToggleCollapse,
  isPaused,
  onTogglePause,
  simSpeedId,
  onChangeSpeed,
  simDate,
  onChangeSimDate,
  onSyncNow,
  showOrbits,
  onToggleOrbits,
  showLabels,
  onToggleLabels,
  mode,
  onChangeMode,
  onResetCamera,
}) {
  const dateInputVal = simDate.toISOString().slice(0, 10);

  if (collapsed) {
    return (
      <button
        type="button"
        className="hud-panel hud-bottom-collapsed"
        onClick={onToggleCollapse}
      >
        <SlidersHorizontal size={13} />
        <span>SIMULATION CONTROLS</span>
        <ChevronUp size={13} />
      </button>
    );
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="hud-panel hud-panel--chamfered hud-bottom-bar"
      >
        <HudFrameDecoration mode="bar" />

        {/* Single Slim Control Row */}
        <div className="bottom-row">
          <div className="bottom-group">
            <button
              type="button"
              className={`hud-btn ${!isPaused ? "hud-btn--active" : "hud-btn--solar"}`}
              onClick={onTogglePause}
              title={isPaused ? "Resume orbital simulation" : "Pause orbital simulation"}
            >
              {isPaused ? <Play size={12} /> : <Pause size={12} />}
              <span>{isPaused ? "RESUME" : "LIVE"}</span>
            </button>

            <select
              value={simSpeedId}
              onChange={(e) => onChangeSpeed(e.target.value)}
              aria-label="Simulation speed"
              className="hud-select"
            >
              {SIMULATION_SPEEDS.map((sp) => (
                <option key={sp.id} value={sp.id}>
                  {sp.label}
                </option>
              ))}
            </select>
          </div>

          <div className="bottom-group">
            <input
              type="date"
              className="hud-date-input"
              value={dateInputVal}
              onChange={(e) => {
                if (e.target.value) {
                  onChangeSimDate(new Date(`${e.target.value}T12:00:00Z`));
                }
              }}
              aria-label="Simulation epoch date"
            />
            <button
              type="button"
              className="hud-btn"
              onClick={onSyncNow}
              title={`Reset simulation epoch to current UTC (${formatSimDateUTC(simDate)})`}
            >
              NOW
            </button>
          </div>

          <div className="bottom-group">
            <button
              type="button"
              className={`hud-btn ${showOrbits ? "hud-btn--active" : ""}`}
              onClick={onToggleOrbits}
              title="Toggle Keplerian orbital trajectories"
            >
              {showOrbits ? <Eye size={12} /> : <EyeOff size={12} />}
              <span>ORBITS</span>
            </button>

            <button
              type="button"
              className={`hud-btn ${showLabels ? "hud-btn--active" : ""}`}
              onClick={onToggleLabels}
              title="Toggle body designations"
            >
              <Tag size={12} />
              <span>LABELS</span>
            </button>

            <button
              type="button"
              className={`hud-btn ${mode === "scientific" ? "hud-btn--active" : ""}`}
              onClick={() => onChangeMode(mode === "visual" ? "scientific" : "visual")}
              title="Toggle between Visual Mode and Scientific 1 AU Scale Mode"
            >
              <span>{mode === "visual" ? "VISUAL" : "SCIENTIFIC"}</span>
            </button>
          </div>

          <div className="bottom-group">
            <button
              type="button"
              className="hud-btn"
              onClick={onResetCamera}
              title="Reset camera to heliospheric overview"
            >
              <Compass size={12} />
              <span>RESET</span>
            </button>

            <button
              type="button"
              className="hud-collapse-btn"
              style={{ width: "28px", height: "28px" }}
              onClick={onToggleCollapse}
              title="Collapse simulation controls"
              aria-label="Collapse simulation controls"
            >
              <ChevronDown size={13} />
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
