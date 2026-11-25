"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import {
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import { Sparkles, Telescope } from "lucide-react";
import ObservatorySectionLayout from "@/components/layout/ObservatorySectionLayout";
import HudChartCard from "@/components/charts/HudChartCard";
import {
  DEEP_SPACE_OBJECTS,
  EXOPLANETS_CATALOG,
  HR_STARS,
} from "@/lib/astronomy/sectionsData";

const DeepSpaceGalaxy3DViewer = dynamic(
  () => import("@/components/visualizations/DeepSpaceGalaxy3DViewer"),
  { ssr: false }
);

const COSMIC_SCALE_TIERS = [
  { id: "solar", label: "LOCAL INTERSTELLAR", span: "10 LIGHT-YEARS", desc: "Proxima Centauri (4.24 ly) & Sirius (8.6 ly)" },
  { id: "mw", label: "MILKY WAY DISK", span: "105,700 LIGHT-YEARS", desc: "Orion Spur, Galactic Bulge & Sagittarius A*" },
  { id: "local", label: "LOCAL GROUP", span: "10 MILLION LIGHT-YEARS", desc: "Milky Way, Andromeda (M31) & Triangulum (M33)" },
  { id: "universe", label: "OBSERVABLE COSMOS", span: "93 BILLION LIGHT-YEARS", desc: "Cosmic filaments, galaxy superclusters & CMB horizon" },
];

export default function DeepSpaceView() {
  const [knowledgeMode, setKnowledgeMode] = useState("beginner");
  const [galaxyArms, setGalaxyArms] = useState(4);
  const [scaleTierId, setScaleTierId] = useState("mw");
  const [categoryFilter, setCategoryFilter] = useState("ALL");

  const activeTier =
    COSMIC_SCALE_TIERS.find((t) => t.id === scaleTierId) || COSMIC_SCALE_TIERS[1];

  const filteredCatalog = useMemo(() => {
    if (categoryFilter === "ALL") return DEEP_SPACE_OBJECTS;
    return DEEP_SPACE_OBJECTS.filter((d) => d.category === categoryFilter);
  }, [categoryFilter]);

  const hrPlotData = useMemo(
    () =>
      HR_STARS.map((s) => ({
        name: s.name,
        tempK: s.tempK,
        logLum: Number(Math.log10(s.lumSolar).toFixed(2)),
        class: s.class,
      })),
    []
  );

  return (
    <ObservatorySectionLayout
      code="06"
      title="DEEP SPACE"
      subtitle={
        knowledgeMode === "scientific"
          ? "Extragalactic and stellar astrophysics explorer featuring spiral morphology modeling, Hertzsprung–Russell diagram mapping, confirmed exoplanet archives, and relativistic compact objects."
          : "Journey beyond our Solar System to explore spiral galaxies, star-forming nebulae, black holes, distant stars, and potentially habitable exoplanets."
      }
      dataNote="Stellar, exoplanet, and extragalactic entries reflect authoritative Gaia/NASA Exoplanet Archive/EHT catalogs. Live NASA APOD & Image Archive link in Phase 3."
      knowledgeMode={knowledgeMode}
      onChangeKnowledgeMode={setKnowledgeMode}
    >
      {/* 3D Galaxy + Cosmic Distance Explorer */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
          gap: "14px",
          marginBottom: "16px",
        }}
      >
        <div>
          <DeepSpaceGalaxy3DViewer arms={galaxyArms} />
          <div
            className="hud-panel"
            style={{
              padding: "9px 12px",
              marginTop: "8px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "8px",
            }}
          >
            <span className="hud-label">SPIRAL ARMS:</span>
            <div style={{ display: "flex", gap: "4px" }}>
              {[2, 4, 6].map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`hud-btn ${galaxyArms === n ? "hud-btn--active" : ""}`}
                  onClick={() => setGalaxyArms(n)}
                  style={{ padding: "4px 8px", fontSize: "10px" }}
                >
                  {n} ARMS
                </button>
              ))}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          <section className="hud-panel hud-brackets hud-brackets--cyan" style={{ padding: "14px 16px" }}>
            <div className="hud-bracket-inner" />
            <div className="hud-label" style={{ color: "var(--color-cyan)" }}>
              COSMIC DISTANCE SCALE EXPLORER
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "6px",
                marginTop: "10px",
              }}
            >
              {COSMIC_SCALE_TIERS.map((tier) => (
                <button
                  key={tier.id}
                  type="button"
                  className={`target-chip ${scaleTierId === tier.id ? "target-chip--active" : ""}`}
                  onClick={() => setScaleTierId(tier.id)}
                  style={{ flexDirection: "column", alignItems: "flex-start", padding: "8px" }}
                >
                  <span style={{ fontSize: "10px", color: "var(--color-solar)" }}>{tier.span}</span>
                  <span style={{ fontSize: "11px", color: "var(--text-primary)" }}>{tier.label}</span>
                </button>
              ))}
            </div>

            <div className="telemetry-block" style={{ marginTop: "10px", borderLeft: "2px solid var(--color-cyan)" }}>
              <div className="hud-title" style={{ color: "var(--color-cyan)" }}>
                {activeTier.label} — {activeTier.span}
              </div>
              <p style={{ fontSize: "11px", color: "var(--text-secondary)", marginTop: "4px" }}>
                {activeTier.desc}
              </p>
            </div>
          </section>

          <HudChartCard
            title="HERTZSPRUNG–RUSSELL STELLAR CLASSIFICATION"
            subtitle="Effective temperature (K, hotter left) vs. Log₁₀ Solar Luminosity"
            statusBadge="GAIA / HIPPARCOS REF"
            source="ESA Gaia & Stellar Catalog"
            height={210}
          >
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 12, bottom: 5, left: 0 }}>
                <CartesianGrid stroke="rgba(255,113,56,0.12)" strokeDasharray="3 3" />
                <XAxis
                  type="number"
                  dataKey="tempK"
                  name="Temp (K)"
                  reversed
                  domain={[2500, 27000]}
                  stroke="#a8b0b8"
                  tick={{ fontSize: 10 }}
                />
                <YAxis
                  type="number"
                  dataKey="logLum"
                  name="Log10 Lum (L☉)"
                  stroke="#a8b0b8"
                  tick={{ fontSize: 10 }}
                />
                <ZAxis range={[60, 140]} />
                <Tooltip
                  cursor={{ strokeDasharray: "3 3" }}
                  contentStyle={{
                    backgroundColor: "#0a0b0c",
                    border: "1px solid #ff7138",
                    fontSize: "11px",
                    color: "#f2ede6",
                  }}
                />
                <Scatter name="Stars" data={hrPlotData} fill="#ff7138" />
              </ScatterChart>
            </ResponsiveContainer>
          </HudChartCard>
        </div>
      </div>

      {/* Deep Space Objects + Exoplanet Archive */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
          gap: "14px",
        }}
      >
        <section className="hud-panel hud-brackets" style={{ padding: "14px 16px" }}>
          <div className="hud-bracket-inner" />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px", marginBottom: "10px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
              <Telescope size={14} color="var(--color-solar)" />
              <h2 className="hud-title">DEEP SPACE OBJECTS</h2>
            </div>
            <div style={{ display: "flex", gap: "4px", flexWrap: "wrap" }}>
              {["ALL", "BLACK HOLE", "GALAXY", "NEBULA", "STAR CLUSTER"].map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`hud-btn ${categoryFilter === c ? "hud-btn--active" : ""}`}
                  onClick={() => setCategoryFilter(c)}
                  style={{ padding: "3px 6px", fontSize: "9px" }}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {filteredCatalog.map((obj) => (
              <div key={obj.id} className="telemetry-block">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                  <span style={{ color: "var(--color-cyan)", fontSize: "12px" }}>{obj.name}</span>
                  <span className="hud-badge hud-badge--solar">{obj.distanceLabel} · {obj.metric}</span>
                </div>
                <p style={{ marginTop: "4px", fontSize: "11px", color: "var(--text-secondary)" }}>
                  {obj.summary}
                </p>
                <div className="hud-label" style={{ marginTop: "4px", fontSize: "9px" }}>
                  {obj.category} · {obj.constellation} · {obj.source}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="hud-panel hud-brackets hud-brackets--cyan" style={{ padding: "14px 16px" }}>
          <div className="hud-bracket-inner" />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
              <Sparkles size={14} color="var(--color-cyan)" />
              <h2 className="hud-title" style={{ color: "var(--color-cyan)" }}>
                CONFIRMED EXOPLANET COMPARISON
              </h2>
            </div>
            <span className="hud-badge hud-badge--cyan">NASA EXOPLANET ARCHIVE</span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {EXOPLANETS_CATALOG.map((ex) => (
              <div key={ex.name} className="telemetry-block">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "6px" }}>
                  <span style={{ color: "var(--text-primary)", fontSize: "12px" }}>{ex.name}</span>
                  <span className="hud-badge hud-badge--cyan">
                    {ex.radiusEarth} R⊕ · {ex.periodDays} d · {ex.eqTempK} K
                  </span>
                </div>
                <p style={{ marginTop: "4px", fontSize: "11px", color: "var(--text-secondary)" }}>
                  {ex.notes}
                </p>
                <div className="hud-label" style={{ marginTop: "4px", fontSize: "9px" }}>
                  HOST: {ex.hostStar} · DISTANCE: {ex.distLy} LY · {ex.source}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </ObservatorySectionLayout>
  );
}
