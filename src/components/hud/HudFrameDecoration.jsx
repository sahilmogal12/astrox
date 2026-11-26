"use client";

import { useEffect, useId, useRef, useState } from "react";

/**
 * Cyberpunk Holographic SVG HUD frame overlay.
 * Renders stepped angular neon-green borders, restrained amber markers,
 * layered inner hairlines, and lightweight traveling light particles.
 */
export default function HudFrameDecoration({ mode = "panel" }) {
  const uid = useId().replace(/:/g, "");
  const hostRef = useRef(null);
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const host = hostRef.current?.parentElement;
    if (!host) return;

    const update = () => {
      const w = Math.round(host.clientWidth);
      const h = Math.round(host.clientHeight);
      setSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(host);
    return () => ro.disconnect();
  }, []);

  const { w, h } = size;
  if (w < 40 || h < 28) {
    return (
      <div
        ref={hostRef}
        aria-hidden="true"
        style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      />
    );
  }

  let outerPath = "";
  let innerPath = "";
  let circuitPath = "";

  if (mode === "description") {
    outerPath = [
      `M 18,2`,
      `L ${w - 14},2`,
      `L ${w - 2},14`,
      `L ${w - 2},${h - 16}`,
      `L ${w - 16},${h - 2}`,
      `L 16,${h - 2}`,
      `L 2,${h - 16}`,
      `L 2,18 Z`,
    ].join(" ");

    innerPath = [
      `M 20,7`,
      `L ${w - 17},7`,
      `L ${w - 7},17`,
      `L ${w - 7},${h - 18}`,
      `L ${w - 18},${h - 7}`,
      `L 18,${h - 7}`,
      `L 7,${h - 18}`,
      `L 7,20 Z`,
    ].join(" ");

    circuitPath = `M 64,6 L 20,6 L 6,20 L 6,${h - 26}`;
  } else if (mode === "bar") {
    const stepX = Math.min(Math.round(w * 0.24), 170);
    outerPath = [
      `M 14,2`,
      `L ${stepX},2`,
      `L ${stepX + 12},10`,
      `L ${w - 14},10`,
      `L ${w - 2},22`,
      `L ${w - 2},${h - 16}`,
      `L ${w - 14},${h - 4}`,
      `L 30,${h - 4}`,
      `L 20,${h - 14}`,
      `L 2,${h - 14}`,
      `L 2,14 Z`,
    ].join(" ");

    innerPath = [
      `M 17,6`,
      `L ${stepX - 2},6`,
      `L ${stepX + 10},14`,
      `L ${w - 16},14`,
      `L ${w - 6},24`,
      `L ${w - 6},${h - 18}`,
      `L ${w - 16},${h - 8}`,
      `L 32,${h - 8}`,
      `L 22,${h - 18}`,
      `L 6,${h - 18}`,
      `L 6,16 Z`,
    ].join(" ");
  } else {
    const stepX = Math.round(w * 0.44);
    outerPath = [
      `M 14,2`,
      `L ${stepX},2`,
      `L ${stepX + 12},10`,
      `L ${w - 14},10`,
      `L ${w - 2},22`,
      `L ${w - 2},${h - 16}`,
      `L ${w - 14},${h - 4}`,
      `L 30,${h - 4}`,
      `L 20,${h - 14}`,
      `L 2,${h - 14}`,
      `L 2,14 Z`,
    ].join(" ");

    innerPath = [
      `M 17,6`,
      `L ${stepX - 2},6`,
      `L ${stepX + 10},14`,
      `L ${w - 16},14`,
      `L ${w - 6},24`,
      `L ${w - 6},${h - 18}`,
      `L ${w - 16},${h - 8}`,
      `L 32,${h - 8}`,
      `L 22,${h - 18}`,
      `L 6,${h - 18}`,
      `L 6,16 Z`,
    ].join(" ");
  }

  const gradId = `astrox-grad-${uid}`;
  const glowId = `astrox-glow-${uid}`;
  const bgId = `astrox-bg-${uid}`;
  const traceId = `astrox-trace-${uid}`;

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        zIndex: 0,
      }}
    >
      <svg
        width={w}
        height={h}
        viewBox={`0 0 ${w} ${h}`}
        style={{ display: "block", overflow: "visible" }}
      >
        <defs>
          <linearGradient id={bgId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#020808" stopOpacity="0.94" />
            <stop offset="55%" stopColor="#020606" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#0e0704" stopOpacity="0.94" />
          </linearGradient>

          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#00DCCB" />
            <stop offset="62%" stopColor="#00B3A5" />
            <stop offset="100%" stopColor="#E56A35" />
          </linearGradient>

          <filter id={glowId} x="-15%" y="-15%" width="130%" height="130%">
            <feGaussianBlur stdDeviation="2.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Void Black Holographic Backing */}
        <path
          d={outerPath}
          fill={mode === "description" ? "rgba(2, 6, 6, 0.78)" : `url(#${bgId})`}
        />

        {/* Subtle Inner Layered Perimeter */}
        <path
          d={innerPath}
          fill="none"
          stroke="rgba(0, 179, 165, 0.2)"
          strokeWidth="1"
        />

        {/* Luminous Electric Cyan to Burnt Orange Outer Frame */}
        <path
          id={traceId}
          d={outerPath}
          fill="none"
          stroke={mode === "description" ? "rgba(0, 220, 203, 0.65)" : `url(#${gradId})`}
          strokeWidth={mode === "description" ? "1.2" : "1.5"}
          filter={`url(#${glowId})`}
          vectorEffect="non-scaling-stroke"
        />

        {/* Top-Left Illuminated Electric Cyan Bracket (or Orange Holographic Rail for description) */}
        {mode === "description" ? (
          <g>
            <path
              d={circuitPath}
              fill="none"
              stroke="#E56A35"
              strokeWidth="1.8"
              filter={`url(#${glowId})`}
            />
            <circle cx="6" cy="52" r="2.3" fill="#E56A35" filter={`url(#${glowId})`} />
            <circle cx="6" cy={h - 16} r="2" fill="#E56A35" opacity="0.9" />
            <path
              d={`M ${w - 28},2 L ${w - 14},2 L ${w - 2},14 L ${w - 2},28`}
              fill="none"
              stroke="#00DCCB"
              strokeWidth="2"
              filter={`url(#${glowId})`}
            />
          </g>
        ) : (
          <path
            d="M 2,26 L 2,14 L 14,2 L 30,2"
            fill="none"
            stroke="#00DCCB"
            strokeWidth="2.4"
            filter={`url(#${glowId})`}
          />
        )}

        {/* Bottom-Right Burnt Orange Bracket */}
        <path
          d={`M ${w - 28},${h - 2} L ${w - 14},${h - 2} L ${w - 2},${h - 14} L ${w - 2},${h - 28}`}
          fill="none"
          stroke="#E56A35"
          strokeWidth="2"
          opacity="0.92"
        />

        {/* Technical Slanted Hash Markers */}
        {mode !== "description" && (
          <g opacity="0.88">
            <polygon
              points={`4,${h - 10} 11,${h - 10} 16,${h - 3} 9,${h - 3}`}
              fill="#00DCCB"
            />
            <polygon
              points={`15,${h - 10} 19,${h - 10} 24,${h - 3} 20,${h - 3}`}
              fill="#E56A35"
            />
          </g>
        )}

        {/* Occasional Traveling Light Particle Along HUD Border */}
        <circle r="1.8" fill="#00DCCB" filter={`url(#${glowId})`} opacity="0.9">
          <animateMotion dur="11s" repeatCount="indefinite">
            <mpath href={`#${traceId}`} />
          </animateMotion>
        </circle>
      </svg>
    </div>
  );
}
