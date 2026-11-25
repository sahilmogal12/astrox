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
        className="hud-panel hud-brackets hud-bottom-bar"
      >
        <div className="hud-bracket-inner" />

        {/* Play / Pause & Speed */}
        <div className="bottom-group">
          <button
            type="button"
            className={`hud-btn ${!isPaused ? "hud-btn--active" : "hud-btn--solar"}`}
            onClick={onTogglePause}
            title={isPaused ? "Resume orbital simulation" : "Pause orbital simulation"}
          >
            {isPaused ? <Play size={12} /> : <Pause size={12} />}
            <span>{isPaused ? "RESUME" : "LIVE SIM"}</span>
          </button>

          {SIMULATION_SPEEDS.map((sp) => (
            <button
              key={sp.id}
              type="button"
              className={`hud-btn ${simSpeedId === sp.id ? "hud-btn--active" : ""}`}
              onClick={() => onChangeSpeed(sp.id)}
              style={{ padding: "5px 7px", fontSize: "10px" }}
            >
              {sp.label}
            </button>
          ))}
        </div>

        {/* Simulation Epoch Date */}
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
            style={{ padding: "5px 7px", fontSize: "10px" }}
          >
            NOW
          </button>
          <span
            className="hud-badge hud-badge--solar"
            title="Planetary coordinates are computed via J2000 Keplerian propagation"
          >
            SIM EPOCH
          </span>
        </div>

        {/* Overlays & Visual/Scientific Mode */}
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
            className={`hud-btn ${mode === "visual" ? "hud-btn--active" : ""}`}
            onClick={() => onChangeMode("visual")}
            title="Visual Mode: compressed spacing & enhanced planet radii for exploration"
          >
            VISUAL
          </button>
          <button
            type="button"
            className={`hud-btn ${mode === "scientific" ? "hud-btn--active" : ""}`}
            onClick={() => onChangeMode("scientific")}
            title="Scientific Mode: linear 4 units = 1 AU orbital distances"
          >
            SCIENTIFIC
          </button>
        </div>

        {/* Camera Reset & Collapse */}
        <div className="bottom-group">
          <button
            type="button"
            className="hud-btn"
            onClick={onResetCamera}
            title="Reset camera to heliospheric overview"
          >
            <Compass size={12} />
            <span>RESET CAM</span>
          </button>

          <button
            type="button"
            className="hud-collapse-btn"
            onClick={onToggleCollapse}
            title="Collapse simulation controls"
            aria-label="Collapse simulation controls"
          >
            <ChevronDown size={13} />
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
