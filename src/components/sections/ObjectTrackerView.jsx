"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertTriangle, Orbit, Search, ShieldCheck } from "lucide-react";
import ObservatorySectionLayout from "@/components/layout/ObservatorySectionLayout";
import TelemetryMetricCard from "@/components/data-display/TelemetryMetricCard";
import HudChartCard from "@/components/charts/HudChartCard";
import { TRACKED_SOLAR_OBJECTS } from "@/lib/astronomy/sectionsData";

const ObjectTracker3DViewer = dynamic(
  () => import("@/components/visualizations/ObjectTracker3DViewer"),
  { ssr: false }
);

export default function ObjectTrackerView() {
  const [knowledgeMode, setKnowledgeMode] = useState("beginner");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("e");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState("apophis");
  const [phaseOffset, setPhaseOffset] = useState(0);

  const filteredObjects = useMemo(() => {
    return TRACKED_SOLAR_OBJECTS.filter((obj) => {
      const catOk = categoryFilter === "ALL" || obj.category === categoryFilter;
      const qOk =
        !searchQuery.trim() ||
        obj.designation.toLowerCase().includes(searchQuery.toLowerCase()) ||
        obj.hazardNote.toLowerCase().includes(searchQuery.toLowerCase());
      return catOk && qOk;
    }).sort((a, b) => b[sortBy] - a[sortBy]);
  }, [categoryFilter, sortBy, searchQuery]);

  const selectedObject =
    TRACKED_SOLAR_OBJECTS.find((o) => o.id === selectedId) || TRACKED_SOLAR_OBJECTS[0];

  return (
    <ObservatorySectionLayout
      code="02"
      title="OBJECT TRACKER"
      subtitle={
        knowledgeMode === "scientific"
          ? "Small-body orbital catalog tracking Near-Earth Objects (NEOs), Potentially Hazardous Asteroids (PHAs), and periodic comets using JPL Small-Body Database Keplerian elements."
          : "Explore famous asteroids and comets passing near Earth, inspect their tilted orbits in 3D, and understand why close approaches are not collision threats."
      }
      dataNote="Orbital elements sourced from JPL SBDB. Live daily NASA NeoWs close-approach feed connects in Phase 3."
      knowledgeMode={knowledgeMode}
      onChangeKnowledgeMode={setKnowledgeMode}
    >
      {/* Close Approach vs Threat Distinction */}
      <div
        className="hud-panel"
        style={{
          padding: "10px 14px",
          marginBottom: "14px",
          borderLeft: "3px solid var(--color-cyan)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "10px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "9px" }}>
          <ShieldCheck size={16} color="var(--color-cyan)" />
          <span style={{ fontSize: "11px", color: "var(--text-primary)" }}>
            <strong>CLOSE APPROACH ≠ IMPACT THREAT:</strong> PHA designation means MOID ≤ 0.05 AU &amp; diameter ≥ 140 m over centuries — NOT an imminent collision. All catalogued objects below currently carry Torino Scale 0.
          </span>
        </div>
        <span className="hud-badge hud-badge--cyan">TORINO SCALE 0</span>
      </div>

      {/* 3D Orbit Viewer + Object Details */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
          gap: "14px",
          marginBottom: "16px",
        }}
      >
        <div>
          <ObjectTracker3DViewer selectedObject={selectedObject} phaseOffset={phaseOffset} />
          <div
            className="hud-panel"
            style={{
              padding: "9px 12px",
              marginTop: "8px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "10px",
              flexWrap: "wrap",
            }}
          >
            <span className="hud-label">ORBITAL EPOCH SCRUB:</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={phaseOffset}
              onChange={(e) => setPhaseOffset(Number(e.target.value))}
              style={{ flex: 1, minWidth: "140px" }}
              aria-label="Scrub orbital phase"
            />
            <span className="hud-badge hud-badge--solar">BLUE = EARTH // ORANGE = TARGET</span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
              gap: "8px",
            }}
          >
            <TelemetryMetricCard
              label="EST. DIAMETER"
              value={selectedObject.diameterKm}
              unit="km"
              source={selectedObject.source}
              observationTime="JPL SBDB REF"
              dataStatus="HISTORICAL"
              tone="solar"
            />
            <TelemetryMetricCard
              label="ECCENTRICITY (e)"
              value={selectedObject.e.toFixed(4)}
              source={selectedObject.source}
              observationTime="J2000 ELEMENT"
              dataStatus="CALCULATED"
              tone="cyan"
            />
            <TelemetryMetricCard
              label="INCLINATION (i)"
              value={selectedObject.i.toFixed(2)}
              unit="deg"
              source={selectedObject.source}
              observationTime="ECLIPTIC PLANE"
              dataStatus="CALCULATED"
            />
            <TelemetryMetricCard
              label="SEMI-MAJOR AXIS (a)"
              value={selectedObject.a.toFixed(3)}
              unit="AU"
              source={selectedObject.source}
              observationTime="J2000 ELEMENT"
              dataStatus="CALCULATED"
            />
            <TelemetryMetricCard
              label="REL. VELOCITY"
              value={selectedObject.relVelocityKms.toFixed(2)}
              unit="km/s"
              source={selectedObject.source}
              observationTime="ENCOUNTER REF"
              dataStatus="CALCULATED"
              tone="solar"
            />
            <TelemetryMetricCard
              label="ORBITAL PERIOD"
              value={selectedObject.periodYears}
              unit="YR"
              source={selectedObject.source}
              observationTime="KEPLERIAN"
              dataStatus="CALCULATED"
            />
          </div>

          <div className="hud-panel hud-brackets" style={{ padding: "12px 14px" }}>
            <div className="hud-bracket-inner" />
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span className="hud-title">{selectedObject.designation}</span>
              <span className="hud-badge hud-badge--cyan">{selectedObject.category}</span>
            </div>
            <div style={{ marginTop: "6px", fontSize: "11px", color: "var(--color-solar)" }}>
              NOTABLE APPROACH: {selectedObject.notableApproach}
            </div>
            <p style={{ marginTop: "6px", fontSize: "11px", color: "var(--text-secondary)" }}>
              {selectedObject.hazardNote}
            </p>
          </div>
        </div>
      </div>

      {/* Filterable Object Registry & Comparison Chart */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
          gap: "14px",
        }}
      >
        <section className="hud-panel hud-brackets" style={{ padding: "14px 16px" }}>
          <div className="hud-bracket-inner" />
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "8px",
              marginBottom: "10px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
              <Orbit size={14} color="var(--color-solar)" />
              <h2 className="hud-title">SMALL-BODY REGISTRY</h2>
            </div>

            <div style={{ display: "flex", gap: "4px", flexWrap: "wrap" }}>
              {["ALL", "PHA", "NEO", "COMET"].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`hud-btn ${categoryFilter === cat ? "hud-btn--active" : ""}`}
                  onClick={() => setCategoryFilter(cat)}
                  style={{ padding: "3px 7px", fontSize: "9px" }}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: "flex", gap: "8px", marginBottom: "10px", flexWrap: "wrap" }}>
            <div
              style={{
                flex: 1,
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "5px 8px",
                border: "1px solid var(--border-bronze)",
                background: "var(--bg-input)",
              }}
            >
              <Search size={12} color="var(--color-solar)" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="FILTER DESIGNATION..."
                style={{
                  background: "transparent",
                  border: "none",
                  outline: "none",
                  fontSize: "11px",
                  width: "100%",
                }}
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="hud-date-input"
              aria-label="Sort objects"
            >
              <option value="e">SORT: ECCENTRICITY</option>
              <option value="diameterKm">SORT: DIAMETER</option>
              <option value="a">SORT: SEMI-MAJOR AXIS</option>
            </select>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            {filteredObjects.map((obj) => {
              const active = obj.id === selectedObject.id;
              return (
                <button
                  key={obj.id}
                  type="button"
                  className={`hud-btn ${active ? "hud-btn--active" : ""}`}
                  onClick={() => setSelectedId(obj.id)}
                  style={{
                    width: "100%",
                    justifyContent: "space-between",
                    padding: "8px 10px",
                    textAlign: "left",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <AlertTriangle
                      size={12}
                      color={obj.category === "PHA" ? "var(--color-solar)" : "var(--color-cyan)"}
                    />
                    <span>{obj.designation}</span>
                  </div>
                  <span style={{ fontSize: "10px", color: "var(--text-secondary)" }}>
                    e={obj.e.toFixed(2)} · i={obj.i.toFixed(1)}° · {obj.diameterKm} km
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <HudChartCard
          title="ORBITAL ECCENTRICITY COMPARISON"
          subtitle="Higher eccentricity (0 -> 1) indicates more elongated asteroid/comet trajectories"
          statusBadge="JPL SBDB ELEMENTS"
          source="NASA JPL Small-Body Database"
          height={280}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={TRACKED_SOLAR_OBJECTS} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid stroke="rgba(0,220,203,0.12)" strokeDasharray="3 3" />
              <XAxis type="number" domain={[0, 1]} stroke="#a8b0b8" tick={{ fontSize: 10 }} />
              <YAxis
                type="category"
                dataKey="designation"
                width={118}
                stroke="#a8b0b8"
                tick={{ fontSize: 9 }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0a0b0c",
                  border: "1px solid #00dccb",
                  fontSize: "11px",
                  color: "#f2ede6",
                }}
              />
              <Bar dataKey="e" name="Eccentricity (e)" fill="#00dccb" />
            </BarChart>
          </ResponsiveContainer>
        </HudChartCard>
      </div>
    </ObservatorySectionLayout>
  );
}
