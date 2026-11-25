"use client";

export default function HudChartCard({
  title,
  subtitle,
  statusBadge = "REFERENCE DATA",
  source,
  height = 240,
  children,
}) {
  return (
    <section className="hud-panel hud-brackets hud-brackets--cyan" style={{ padding: "14px 16px" }}>
      <div className="hud-bracket-inner" />
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: "8px",
          marginBottom: "10px",
          flexWrap: "wrap",
        }}
      >
        <div>
          <h2 className="hud-title" style={{ color: "var(--color-cyan)" }}>
            {title}
          </h2>
          {subtitle && (
            <p style={{ fontSize: "11px", color: "var(--text-secondary)", marginTop: "2px" }}>
              {subtitle}
            </p>
          )}
        </div>
        <span className="hud-badge hud-badge--solar">{statusBadge}</span>
      </div>

      <div style={{ width: "100%", height: `${height}px` }}>{children}</div>

      {source && (
        <div
          className="hud-label"
          style={{
            marginTop: "8px",
            paddingTop: "6px",
            borderTop: "1px solid var(--border-subtle)",
            fontSize: "9px",
          }}
        >
          DATA SOURCE: {source}
        </div>
      )}
    </section>
  );
}
