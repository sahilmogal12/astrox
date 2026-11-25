"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Flame, Sun, Wind } from "lucide-react";
import ObservatorySectionLayout from "@/components/layout/ObservatorySectionLayout";
import TelemetryMetricCard from "@/components/data-display/TelemetryMetricCard";
import HudChartCard from "@/components/charts/HudChartCard";
import TimelinePanel from "@/components/data-display/TimelinePanel";
import {
  SOLAR_CYCLE_25_REFERENCE,
  SOLAR_FLARE_CLASSES,
  SOLAR_HISTORICAL_STORMS,
} from "@/lib/astronomy/sectionsData";

const Solar3DViewer = dynamic(
  () => import("@/components/visualizations/Solar3DViewer"),
  { ssr: false }
);

export default function SolarObservatoryView() {
  const [knowledgeMode, setKnowledgeMode] = useState("beginner");
  const [cmeSpeedKms, setCmeSpeedKms] = useState(750);
  const [flareActive, setFlareActive] = useState(true);

  return (
    <ObservatorySectionLayout
      code="01"
      title="SOLAR OBSERVATORY"
      subtitle={
        knowledgeMode === "scientific"
          ? "Heliospheric monitoring console tracking photospheric active regions, GOES soft X-ray flux classification, coronal mass ejection (CME) kinematics, and Solar Cycle 25 magnetic progression."
          : "Monitor the Sun's magnetic storms, solar flares, coronal mass ejections (CMEs), solar wind streams, and the 11-year solar activity cycle."
      }
      dataNote="Solar Cycle 25 milestones & historical storms are factual records. Quiet-Sun baselines are labeled Reference Model pending Phase 3 live NOAA/NASA APIs."
      knowledgeMode={knowledgeMode}
      onChangeKnowledgeMode={setKnowledgeMode}
    >
      {/* Top 3D Sun + Telemetry Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
          gap: "14px",
          marginBottom: "16px",
        }}
      >
        <div>
          <Solar3DViewer cmeSpeedKms={cmeSpeedKms} flareActive={flareActive} />
          <div
            className="hud-panel"
            style={{
              padding: "10px 12px",
              marginTop: "8px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "10px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span className="hud-label">SIMULATED CME SPEED:</span>
              <input
                type="range"
                min={350}
                max={2200}
                step={50}
                value={cmeSpeedKms}
                onChange={(e) => setCmeSpeedKms(Number(e.target.value))}
                aria-label="Simulated CME propagation speed"
              />
              <span className="hud-readout" style={{ color: "var(--color-cyan)" }}>
                {cmeSpeedKms} km/s
              </span>
            </div>
            <button
              type="button"
              className={`hud-btn ${flareActive ? "hud-btn--active" : ""}`}
              onClick={() => setFlareActive((v) => !v)}
              style={{ padding: "4px 8px", fontSize: "10px" }}
            >
              <Flame size={11} />
              <span>{flareActive ? "FLARE LOOPS ON" : "FLARE LOOPS DIM"}</span>
            </button>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(185px, 1fr))",
            gap: "10px",
            alignContent: "start",
          }}
        >
          <TelemetryMetricCard
            label="X-RAY FLUX (QUIET REF)"
            value="1.4 × 10⁻⁷"
            unit="W/m²"
            source="NOAA SWPC / GOES Reference"
            observationTime="QUIET SUN BASELINE"
            updatedTime="PHASE 3 LIVE FEED PENDING"
            dataStatus="REFERENCE MODEL"
            tone="solar"
          />
          <TelemetryMetricCard
            label="SOLAR WIND SPEED"
            value="~400"
            unit="km/s"
            source="DSCOVR / NOAA SWPC"
            observationTime="QUIET SUN BASELINE"
            updatedTime="PHASE 3 LIVE FEED PENDING"
            dataStatus="REFERENCE MODEL"
            tone="cyan"
          />
          <TelemetryMetricCard
            label="SOLAR WIND DENSITY"
            value="~4.5"
            unit="p/cm³"
            source="DSCOVR / ACE Baseline"
            observationTime="QUIET SUN BASELINE"
            updatedTime="PHASE 3 LIVE FEED PENDING"
            dataStatus="REFERENCE MODEL"
          />
          <TelemetryMetricCard
            label="PROTON FLUX (>10 MeV)"
            value="< 1.0"
            unit="pfu"
            source="NOAA GOES Proton Monitor"
            observationTime="QUIET BACKGROUND REF"
            updatedTime="PHASE 3 LIVE FEED PENDING"
            dataStatus="REFERENCE MODEL"
          />
          <TelemetryMetricCard
            label="PHOTOSPHERE TEMP"
            value="5,772"
            unit="K"
            source="NASA Solar Fact Sheet"
            observationTime="PHYSICAL CONSTANT"
            updatedTime="AUTHORITATIVE REF"
            dataStatus="HISTORICAL"
            tone="solar"
          />
          <TelemetryMetricCard
            label="CARRINGTON ROTATION"
            value="25.38"
            unit="DAYS"
            source="NASA Goddard"
            observationTime="EQUATORIAL SYNODIC REF"
            updatedTime="AUTHORITATIVE REF"
            dataStatus="HISTORICAL"
          />
        </div>
      </div>

      {/* Charts + Flare Scale Row */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
          gap: "14px",
          marginBottom: "16px",
        }}
      >
        <HudChartCard
          title="SOLAR CYCLE 25 // SUNSPOT PROGRESSION"
          subtitle="Smoothed international sunspot number (SSN) progression across Solar Cycle 25"
          statusBadge="HISTORICAL & CYCLE REF"
          source="SILSO / NOAA Space Weather Prediction Center"
          height={240}
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={SOLAR_CYCLE_25_REFERENCE}>
              <CartesianGrid stroke="rgba(255,113,56,0.12)" strokeDasharray="3 3" />
              <XAxis dataKey="period" stroke="#a8b0b8" tick={{ fontSize: 10 }} />
              <YAxis stroke="#a8b0b8" tick={{ fontSize: 10 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0a0b0c",
                  border: "1px solid #ff7138",
                  fontSize: "11px",
                  color: "#f2ede6",
                }}
              />
              <Area
                type="monotone"
                dataKey="ssn"
                name="Smoothed SSN"
                stroke="#ff7138"
                fill="rgba(255, 113, 56, 0.22)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </HudChartCard>

        <section className="hud-panel hud-brackets" style={{ padding: "14px 16px" }}>
          <div className="hud-bracket-inner" />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
              <Sun size={14} color="var(--color-solar)" />
              <h2 className="hud-title">SOLAR FLARE CLASSIFICATION SCALE</h2>
            </div>
            <span className="hud-badge hud-badge--cyan">GOES X-RAY STANDARD</span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "7px" }}>
            {SOLAR_FLARE_CLASSES.map((fc) => (
              <div
                key={fc.class}
                className="telemetry-block"
                style={{
                  display: "grid",
                  gridTemplateColumns: "56px 145px 1fr",
                  gap: "10px",
                  alignItems: "center",
                }}
              >
                <span
                  className="hud-title"
                  style={{
                    fontSize: "16px",
                    color: fc.class === "X" ? "var(--color-red)" : fc.class === "M" ? "var(--color-solar)" : "var(--color-cyan)",
                  }}
                >
                  {fc.class}-CLASS
                </span>
                <span className="hud-readout" style={{ fontSize: "11px", color: "var(--text-primary)" }}>
                  {fc.flux}
                </span>
                <span style={{ fontSize: "11px", color: "var(--text-secondary)" }}>
                  {fc.impact}
                </span>
              </div>
            ))}
          </div>

          <div
            style={{
              marginTop: "10px",
              padding: "7px 9px",
              borderLeft: "2px solid var(--color-solar)",
              background: "var(--color-solar-faint)",
              fontSize: "11px",
              color: "var(--text-secondary)",
            }}
          >
            <Wind size={11} style={{ display: "inline", marginRight: "6px", color: "var(--color-solar)" }} />
            Each letter class represents a 10× increase in peak 1–8 Å soft X-ray flux; a 1,500 km/s halo CME reaches 1 AU in ~28 hours.
          </div>
        </section>
      </div>

      {/* Historical Timeline */}
      <TimelinePanel
        title="HISTORICAL SOLAR STORMS ARCHIVE"
        statusBadge="HISTORICAL RECORD"
        items={SOLAR_HISTORICAL_STORMS}
      />
    </ObservatorySectionLayout>
  );
}
