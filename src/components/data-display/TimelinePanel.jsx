"use client";

import { useState } from "react";
import { Clock } from "lucide-react";

export default function TimelinePanel({
  title = "HISTORICAL TIMELINE",
  statusBadge = "HISTORICAL RECORD",
  items = [],
}) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const activeItem = items[selectedIdx] || items[0];

  return (
    <section className="hud-panel hud-brackets" style={{ padding: "14px 16px" }}>
      <div className="hud-bracket-inner" />
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "8px",
          marginBottom: "10px",
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
          <Clock size={14} color="var(--color-solar)" />
          <h2 className="hud-title">{title}</h2>
        </div>
        <span className="hud-badge hud-badge--solar">{statusBadge}</span>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
          gap: "6px",
          marginBottom: "10px",
        }}
      >
        {items.map((item, idx) => {
          const active = idx === selectedIdx;
          return (
            <button
              key={`${item.date}-${item.title}`}
              type="button"
              className={`target-chip ${active ? "target-chip--active" : ""}`}
              onClick={() => setSelectedIdx(idx)}
              style={{ flexDirection: "column", alignItems: "flex-start", padding: "8px 9px" }}
            >
              <span
                style={{
                  fontSize: "9px",
                  color: active ? "var(--color-cyan)" : "var(--color-solar)",
                  letterSpacing: "0.1em",
                }}
              >
                {item.date}
              </span>
              <span style={{ fontSize: "11px", color: "var(--text-primary)" }}>
                {item.title}
              </span>
            </button>
          );
        })}
      </div>

      {activeItem && (
        <div
          className="telemetry-block"
          style={{
            borderLeft: "2px solid var(--color-cyan)",
            display: "flex",
            flexDirection: "column",
            gap: "4px",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "6px" }}>
            <span style={{ color: "var(--color-cyan)", fontSize: "12px" }}>
              {activeItem.date} — {activeItem.title}
            </span>
            {activeItem.metric && (
              <span className="hud-badge hud-badge--cyan">{activeItem.metric}</span>
            )}
          </div>
          <p style={{ fontSize: "11px", color: "var(--text-secondary)", lineHeight: 1.5 }}>
            {activeItem.summary}
          </p>
          {activeItem.source && (
            <div className="hud-label" style={{ fontSize: "9px", marginTop: "2px" }}>
              SOURCE: {activeItem.source}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
