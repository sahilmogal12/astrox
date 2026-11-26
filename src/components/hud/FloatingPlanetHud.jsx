"use client";

import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Crosshair, X } from "lucide-react";

/**
 * Open holographic planet HUD anchored to the selected planet's live 3D position
 * in the solar system without a modal backdrop or heavy boxed container.
 */
export default function FloatingPlanetHud({
  body,
  visible,
  knowledgeMode,
  targetScreenPosRef,
  onFocus,
  onDismiss,
}) {
  const hudRef = useRef(null);

  useEffect(() => {
    if (!body || !visible || !targetScreenPosRef) return undefined;

    let rafId = 0;
    const tick = () => {
      const target = targetScreenPosRef.current;
      const hudEl = hudRef.current;

      if (target && target.visible && hudEl) {
        const hudW = hudEl.offsetWidth || 340;
        const hudH = hudEl.offsetHeight || 200;
        const vw = window.innerWidth;
        const vh = window.innerHeight;

        // Place HUD beside the 3D planet (flip left if near right panel)
        const preferRight = target.x + 56 + hudW < vw - 336;
        let hudX = preferRight ? target.x + 44 : target.x - hudW - 44;
        let hudY = target.y - hudH * 0.42;

        // Clamp within viewport below TopBar
        hudX = Math.max(14, Math.min(vw - hudW - 14, hudX));
        hudY = Math.max(66, Math.min(vh - hudH - 22, hudY));

        hudEl.style.transform = `translate3d(${hudX.toFixed(1)}px, ${hudY.toFixed(1)}px, 0)`;
        hudEl.style.opacity = "1";
      } else if (hudEl) {
        hudEl.style.opacity = "0";
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [body, visible, targetScreenPosRef]);

  if (!body || !visible) return null;

  return (
    <div
      ref={hudRef}
      className="floating-planet-hud"
      role="region"
      aria-label={`Selected body telemetry for ${body.name}`}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={body.id}
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          style={{ position: "relative", width: "100%" }}
        >
          {/* Open Holographic Orange Vector Rail */}
          <svg
            className="floating-planet-rail"
            viewBox="0 0 60 220"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M 54,4 L 20,4 L 6,18 L 6,198"
              fill="none"
              stroke="#E56A35"
              strokeWidth="1.6"
            />
            <circle cx="6" cy="42" r="2.5" fill="#E56A35" />
            <circle cx="6" cy="210" r="2.2" fill="#E56A35" />
          </svg>

          <div className="floating-planet-content">
            {/* Header Row */}
            <div className="floating-planet-header">
              <div style={{ display: "flex", alignItems: "center", gap: "7px", flexWrap: "wrap" }}>
                <span
                  className="target-dot"
                  style={{ backgroundColor: body.colorHex, boxShadow: `0 0 8px ${body.colorHex}` }}
                />
                <span className="floating-planet-code">{body.code}</span>
                <span className="hud-title" style={{ fontSize: "14px", color: "var(--color-cyan)" }}>
                  {body.name}
                </span>
                <span className="hud-badge hud-badge--solar">{body.classification}</span>
              </div>

              <div className="floating-planet-actions">
                <button
                  type="button"
                  className="hud-btn"
                  onClick={onFocus}
                >
                  <Crosshair size={11} />
                  <span>LOCK</span>
                </button>
                <button
                  type="button"
                  className="hud-collapse-btn"
                  onClick={onDismiss}
                  title="Dismiss planet HUD"
                  aria-label="Dismiss planet HUD"
                >
                  <X size={12} />
                </button>
              </div>
            </div>

            {/* 3 Glowing Orange Indicator Dots */}
            <div className="floating-planet-dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>

            {/* Projected Scientific Description */}
            <p className="floating-planet-desc">
              {knowledgeMode === "scientific" ? body.scientificSummary : body.beginnerSummary}
            </p>

            {/* Hairline-Separated Telemetry Grid */}
            <div className="floating-planet-meta">
              <div className="floating-planet-stat">
                <span className="hud-label">DIAMETER</span>
                <span className="hud-readout" style={{ fontSize: "11.5px" }}>
                  {body.diameterKm.toLocaleString()} km
                </span>
              </div>
              <div className="floating-planet-stat">
                <span className="hud-label">DIST FROM SUN</span>
                <span className="hud-readout" style={{ fontSize: "11.5px", color: "var(--color-solar)" }}>
                  {body.distanceAU === 0 ? "0.00 AU" : `${body.distanceMillionKm} M km`}
                </span>
              </div>
              <div className="floating-planet-stat">
                <span className="hud-label">ORBITAL / ROT</span>
                <span className="hud-readout" style={{ fontSize: "10.5px" }}>
                  {body.orbitalPeriodDays ? `${body.orbitalPeriodDays} d` : "GALACTIC"} /{" "}
                  {Math.abs(body.rotationPeriodHours).toFixed(1)} h
                </span>
              </div>
              <div className="floating-planet-stat">
                <span className="hud-label">MOONS / TEMP</span>
                <span className="hud-readout" style={{ fontSize: "10.5px", color: "var(--color-cyan)" }}>
                  {body.moons} MOONS · {body.temperatureK} K
                </span>
              </div>
            </div>

            <div className="floating-planet-footer">
              {`[${body.code} // LIVE TELEMETRY]`}
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
