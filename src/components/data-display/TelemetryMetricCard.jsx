"use client";

export default function TelemetryMetricCard({
  label,
  value,
  unit,
  source,
  observationTime,
  updatedTime,
  dataStatus = "REFERENCE MODEL",
  tone = "default",
}) {
  const statusBadgeClass =
    dataStatus === "LIVE OBSERVATION"
      ? "hud-badge--cyan"
      : dataStatus === "HISTORICAL" || dataStatus === "SIMULATED"
      ? "hud-badge--solar"
      : dataStatus === "WARNING"
      ? "hud-badge--red"
      : "";

  const valueClass =
    tone === "cyan"
      ? "telemetry-value--cyan"
      : tone === "solar"
      ? "telemetry-value--solar"
      : "";

  return (
    <div className="hud-panel" style={{ padding: "10px 12px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "6px",
          flexWrap: "wrap",
        }}
      >
        <span className="hud-label">{label}</span>
        <span className={`hud-badge ${statusBadgeClass}`}>{dataStatus}</span>
      </div>

      <div
        className={`telemetry-value ${valueClass}`}
        style={{ fontSize: "20px", marginTop: "6px" }}
      >
        {value}
        {unit && <span className="hud-unit">{unit}</span>}
      </div>

      <div
        style={{
          marginTop: "8px",
          paddingTop: "6px",
          borderTop: "1px solid var(--border-subtle)",
          display: "flex",
          flexDirection: "column",
          gap: "2px",
          fontSize: "9px",
          color: "var(--text-muted)",
          letterSpacing: "0.06em",
        }}
      >
        <div>SOURCE: {source}</div>
        {observationTime && <div>OBS EPOCH: {observationTime}</div>}
        {updatedTime && <div>UPDATED: {updatedTime}</div>}
      </div>
    </div>
  );
}
