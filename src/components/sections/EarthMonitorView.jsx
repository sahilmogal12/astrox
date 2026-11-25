"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Shield } from "lucide-react";
import ObservatorySectionLayout from "@/components/layout/ObservatorySectionLayout";
import TelemetryMetricCard from "@/components/data-display/TelemetryMetricCard";
import HudChartCard from "@/components/charts/HudChartCard";
import TimelinePanel from "@/components/data-display/TimelinePanel";
import {
  GEOMAGNETIC_STORM_PROFILE,
  SOLAR_HISTORICAL_STORMS,
} from "@/lib/astronomy/sectionsData";

const EarthMagnetosphere3DViewer = dynamic(
  () => import("@/components/visualizations/EarthMagnetosphere3DViewer"),
  { ssr: false }
);

function describeKpLevel(kp) {
  if (kp >= 9) return "G5 EXTREME — AURORA VISIBLE TO ~25°–40° LATITUDE";
  if (kp >= 8) return "G4 SEVERE — WIDESPREAD AURORA & GRID VOLTAGE ALERTS";
  if (kp >= 7) return "G3 STRONG — AURORA ACROSS NORTHERN/MID TIERS";
  if (kp >= 6) return "G2 MODERATE — HIGH-LATITUDE AURORA EXPANSION";
  if (kp >= 5) return "G1 MINOR — POLAR AURORAL OVAL ACTIVE";
  return "G0 QUIET — NOMINAL MAGNETOSPHERIC EQUILIBRIUM";
}

export default function EarthMonitorView() {
  const [knowledgeMode, setKnowledgeMode] = useState("beginner");
  const [kpLevel, setKpLevel] = useState(3);

  return (
    <ObservatorySectionLayout
      code="03"
      title="EARTH MONITOR"
      subtitle={
        knowledgeMode === "scientific"
          ? "Magnetospheric coupling monitor tracking planetary Kp/Dst geomagnetic indices, southward interplanetary magnetic field (IMF Bz), solar wind ram pressure, and auroral oval expansion."
          : "Observe Earth's protective magnetic shield, explore how solar wind storms expand the Northern and Southern Lights, and track geomagnetic storm scales."
      }
      dataNote="Interactive 3D aurora oval scales with your Kp slider. Storm curve & baseline metrics are labeled Reference Model pending Phase 3 NOAA SWPC feeds."
      knowledgeMode={knowledgeMode}
      onChangeKnowledgeMode={setKnowledgeMode}
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
          gap: "14px",
          marginBottom: "16px",
        }}
      >
        <div>
          <EarthMagnetosphere3DViewer kpLevel={kpLevel} />
          <div
            className="hud-panel"
            style={{
              padding: "10px 12px",
              marginTop: "8px",
              display: "flex",
              flexDirection: "column",
              gap: "6px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
              <span className="hud-label">SIMULATE AURORA / KP STORM INTENSITY:</span>
              <span className="hud-readout" style={{ color: kpLevel >= 5 ? "var(--color-solar)" : "var(--color-cyan)" }}>
                Kp {kpLevel}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={9}
              step={1}
              value={kpLevel}
              onChange={(e) => setKpLevel(Number(e.target.value))}
              aria-label="Simulated Kp storm level"
            />
            <div style={{ fontSize: "10px", color: "var(--text-secondary)" }}>
              {describeKpLevel(kpLevel)}
            </div>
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
            label="KP INDEX (QUIET REF)"
            value="0–2"
            unit="QUIET"
            source="NOAA SWPC Planetary K-Index"
            observationTime="QUIET BASELINE"
            updatedTime="PHASE 3 LIVE FEED PENDING"
            dataStatus="REFERENCE MODEL"
            tone="cyan"
          />
          <TelemetryMetricCard
            label="DST INDEX (QUIET REF)"
            value="-5"
            unit="nT"
            source="Kyoto WDC Dst"
            observationTime="QUIET RING CURRENT REF"
            updatedTime="PHASE 3 LIVE FEED PENDING"
            dataStatus="REFERENCE MODEL"
          />
          <TelemetryMetricCard
            label="IMF Bz (QUIET REF)"
            value="0 ± 3"
            unit="nT"
            source="DSCOVR L1 Magnetometer"
            observationTime="QUIET BASELINE"
            updatedTime="PHASE 3 LIVE FEED PENDING"
            dataStatus="REFERENCE MODEL"
            tone="cyan"
          />
          <TelemetryMetricCard
            label="SOLAR WIND SPEED"
            value="~400"
            unit="km/s"
            source="DSCOVR / NOAA SWPC"
            observationTime="QUIET BASELINE"
            updatedTime="PHASE 3 LIVE FEED PENDING"
            dataStatus="REFERENCE MODEL"
          />
          <TelemetryMetricCard
            label="SOLAR WIND DENSITY"
            value="~4.5"
            unit="p/cm³"
            source="DSCOVR SWEPAM"
            observationTime="QUIET BASELINE"
            updatedTime="PHASE 3 LIVE FEED PENDING"
            dataStatus="REFERENCE MODEL"
          />
          <TelemetryMetricCard
            label="SURFACE DIPOLE FIELD"
            value="25–65"
            unit="μT"
            source="IGRF-13 Earth Reference"
            observationTime="GEOMAGNETIC REF"
            dataStatus="HISTORICAL"
            tone="solar"
          />
        </div>
      </div>

      {/* Storm Profile Chart + Explanation */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
          gap: "14px",
          marginBottom: "16px",
        }}
      >
        <HudChartCard
          title="REFERENCE G4 GEOMAGNETIC STORM PROFILE"
          subtitle="Illustrative Kp rise & Dst ring-current depression during a strong CME impact"
          statusBadge="REFERENCE STORM MODEL"
          source="NOAA SWPC / Kyoto Dst Physics Model"
          height={250}
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={GEOMAGNETIC_STORM_PROFILE}>
              <CartesianGrid stroke="rgba(0,220,203,0.12)" strokeDasharray="3 3" />
              <XAxis dataKey="hour" stroke="#a8b0b8" tick={{ fontSize: 10 }} />
              <YAxis yAxisId="left" stroke="#ff7138" tick={{ fontSize: 10 }} domain={[0, 9]} />
              <YAxis yAxisId="right" orientation="right" stroke="#00dccb" tick={{ fontSize: 10 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0a0b0c",
                  border: "1px solid #00dccb",
                  fontSize: "11px",
                  color: "#f2ede6",
                }}
              />
              <Line yAxisId="left" type="monotone" dataKey="kp" name="Kp Index" stroke="#ff7138" strokeWidth={2} />
              <Line yAxisId="right" type="monotone" dataKey="dst" name="Dst (nT)" stroke="#00dccb" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </HudChartCard>

        <section className="hud-panel hud-brackets" style={{ padding: "14px 16px" }}>
          <div className="hud-bracket-inner" />
          <div style={{ display: "flex", alignItems: "center", gap: "7px", marginBottom: "10px" }}>
            <Shield size={14} color="var(--color-cyan)" />
            <h2 className="hud-title" style={{ color: "var(--color-cyan)" }}>
              MAGNETOSPHERE &amp; RADIATION BELT DYNAMICS
            </h2>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "11px", color: "var(--text-secondary)" }}>
            <div className="telemetry-block">
              <strong style={{ color: "var(--color-solar)" }}>SOUTHWARD IMF Bz COUPLING:</strong>{" "}
              When the solar wind&apos;s magnetic field points southward (negative Bz), magnetic reconnection opens Earth&apos;s dayside magnetopause, funneling plasma energy into the magnetotail and triggering substorms.
            </div>
            <div className="telemetry-block">
              <strong style={{ color: "var(--color-cyan)" }}>VAN ALLEN RADIATION BELTS:</strong>{" "}
              Two toroidal zones of magnetically trapped energetic electrons and protons (inner belt ~1,000–6,000 km; outer belt ~13,000–60,000 km) intensify during geomagnetic storms, requiring spacecraft hardening.
            </div>
            <div className="telemetry-block">
              <strong style={{ color: "var(--text-primary)" }}>DST RING CURRENT INDEX:</strong>{" "}
              Measured in nanotesla (nT) by equatorial magnetometers. Values below -100 nT indicate intense storms; -250 nT+ signifies severe G4/G5 events.
            </div>
          </div>
        </section>
      </div>

      <TimelinePanel
        title="HISTORICAL GEOMAGNETIC STORMS"
        statusBadge="HISTORICAL RECORD"
        items={SOLAR_HISTORICAL_STORMS}
      />
    </ObservatorySectionLayout>
  );
}
