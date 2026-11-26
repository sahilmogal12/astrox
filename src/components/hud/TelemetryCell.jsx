"use client";

import { useCallback, useRef, useState } from "react";
import { createPortal } from "react-dom";

/**
 * Interactive telemetry cell that displays a retro-futuristic HUD tooltip
 * explaining the metric when hovered or focused.
 */
export default function TelemetryCell({
  label,
  tooltip,
  side = "right",
  children,
}) {
  const cellRef = useRef(null);
  const [coords, setCoords] = useState(null);

  const show = useCallback(() => {
    const el = cellRef.current;
    if (!el || !tooltip) return;
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const tipW = 248;

    let x = side === "left" ? rect.left - tipW - 10 : rect.right + 10;
    if (x < 12) x = rect.right + 10;
    if (x + tipW > vw - 12) x = rect.left - tipW - 10;
    x = Math.max(12, Math.min(vw - tipW - 12, x));

    const y = Math.max(66, Math.min(vh - 110, rect.top));
    setCoords({ x, y });
  }, [side, tooltip]);

  const hide = useCallback(() => setCoords(null), []);

  return (
    <>
      <div
        ref={cellRef}
        className={`telemetry-cell ${tooltip ? "telemetry-cell--interactive" : ""}`}
        tabIndex={tooltip ? 0 : undefined}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
      >
        <div className="telemetry-cell-head">
          <div className="hud-label">{label}</div>
          {tooltip && (
            <span className="telemetry-info-mark" aria-hidden="true">
              ?
            </span>
          )}
        </div>
        {children}
      </div>

      {coords &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="hud-tooltip"
            role="tooltip"
            style={{ left: `${coords.x}px`, top: `${coords.y}px` }}
          >
            <div className="hud-tooltip-title">{label}</div>
            <div className="hud-tooltip-body">{tooltip}</div>
          </div>,
          document.body
        )}
    </>
  );
}
