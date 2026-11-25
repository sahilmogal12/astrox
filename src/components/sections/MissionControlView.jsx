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
import { Cpu, Rocket } from "lucide-react";
import ObservatorySectionLayout from "@/components/layout/ObservatorySectionLayout";
import HudChartCard from "@/components/charts/HudChartCard";
import TimelinePanel from "@/components/data-display/TimelinePanel";
import { SPACE_MISSIONS } from "@/lib/astronomy/sectionsData";

const MissionISS3DViewer = dynamic(
  () => import("@/components/visualizations/MissionISS3DViewer"),
  { ssr: false }
);

const MISSION_TIMELINE = [
  {
    date: "1977-09-05",
    title: "VOYAGER 1 LAUNCH",
    metric: "INTERSTELLAR PIONEER",
    summary: "Completed Jupiter and Saturn flybys before crossing the heliopause into interstellar space in August 2012.",
    source: "NASA / JPL",
  },
  {
    date: "1998-11-20",
    title: "ISS ZARYA LAUNCH",
    metric: "51.6° LEO ASSEMBLY",
    summary: "First module launched, inaugurating continuous multi-agency orbital assembly and uninterrupted human presence since 2000.",
    source: "NASA / ESA / JAXA / CSA / Roscosmos",
  },
  {
    date: "2021-12-25",
    title: "JAMES WEBB LAUNCH",
    metric: "ARIANE 5 // L2 HALO",
    summary: "Deployed its 6.5 m segmented gold-coated beryllium mirror at Sun–Earth L2 for deep infrared astrophysics.",
    source: "NASA / ESA / CSA",
  },
  {
    date: "2024-10-14",
    title: "EUROPA CLIPPER LAUNCH",
    metric: "FALCON HEAVY // JUPITER",
    summary: "Dedicated astrobiology orbiter en route to characterize Europa's subsurface ocean.",
    source: "NASA / JPL",
  },
];

export default function MissionControlView() {
  const [knowledgeMode, setKnowledgeMode] = useState("beginner");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedMissionId, setSelectedMissionId] = useState("iss");

  const filteredMissions = useMemo(() => {
    if (statusFilter === "ALL") return SPACE_MISSIONS;
    return SPACE_MISSIONS.filter((m) => m.status.includes(statusFilter));
  }, [statusFilter]);

  const selectedMission =
    SPACE_MISSIONS.find((m) => m.id === selectedMissionId) || SPACE_MISSIONS[0];

  const distanceChartData = useMemo(
    () =>
      SPACE_MISSIONS.map((m) => ({
        name: m.name.split(" ").slice(0, 2).join(" "),
        logKm: Number(Math.log10(Math.max(10, m.distanceLogKm)).toFixed(2)),
      })),
    []
  );

  return (
    <ObservatorySectionLayout
      code="05"
      title="MISSION CONTROL"
      subtitle={
        knowledgeMode === "scientific"
          ? "Spacecraft operations registry tracking Low Earth Orbit platforms, Sun–Earth L2 observatories, inner-heliospheric probes, Martian surface rovers, and outer-system cruisers."
          : "Follow humanity's active spacecraft from the International Space Station orbiting Earth to Voyager 1 in interstellar space."
      }
      dataNote="Mission specifications & instruments are authoritative agency records. Live CelesTrak TLE & ISS lat/lon stream integrates in Phase 3."
      knowledgeMode={knowledgeMode}
      onChangeKnowledgeMode={setKnowledgeMode}
    >
      {/* 3D LEO Tracker + Mission Profile Inspector */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
          gap: "14px",
          marginBottom: "16px",
        }}
      >
        <MissionISS3DViewer />

        <section className="hud-panel hud-brackets hud-brackets--cyan" style={{ padding: "14px 16px" }}>
          <div className="hud-bracket-inner" />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px", flexWrap: "wrap" }}>
            <div>
              <div className="hud-label">MISSION PROFILE DOSSIER</div>
              <h2 className="hud-title" style={{ fontSize: "18px", color: "var(--color-cyan)", marginTop: "2px" }}>
                {selectedMission.name}
              </h2>
            </div>
            <span className="hud-badge hud-badge--cyan">{selectedMission.status}</span>
          </div>

          <div className="telemetry-grid" style={{ marginTop: "10px" }}>
            <div className="telemetry-cell">
              <div className="hud-label">SPACE AGENCY</div>
              <div style={{ fontSize: "11px", color: "var(--text-primary)", marginTop: "3px" }}>
                {selectedMission.agency}
              </div>
            </div>
            <div className="telemetry-cell">
              <div className="hud-label">LAUNCH DATE</div>
              <div className="hud-readout" style={{ fontSize: "13px", color: "var(--color-solar)", marginTop: "3px" }}>
                {selectedMission.launchDate}
              </div>
            </div>
            <div className="telemetry-cell" style={{ gridColumn: "1 / -1" }}>
              <div className="hud-label">DESTINATION / ORBIT</div>
              <div style={{ fontSize: "12px", color: "var(--text-primary)", marginTop: "2px" }}>
                {selectedMission.destination}
              </div>
            </div>
          </div>

          <div className="telemetry-block" style={{ marginTop: "10px" }}>
            <div className="hud-label">MISSION OBJECTIVES</div>
            <p style={{ marginTop: "4px", fontSize: "11px", color: "var(--text-secondary)", lineHeight: 1.5 }}>
              {selectedMission.objectives}
            </p>
          </div>

          <div className="telemetry-block" style={{ marginTop: "8px" }}>
            <div className="hud-label" style={{ display: "flex", alignItems: "center", gap: "5px" }}>
              <Cpu size={11} color="var(--color-solar)" />
              SCIENTIFIC INSTRUMENTS
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "5px", marginTop: "6px" }}>
              {selectedMission.instruments.map((inst) => (
                <span key={inst} className="hud-badge hud-badge--solar">
                  {inst}
                </span>
              ))}
            </div>
          </div>

          <div className="telemetry-block" style={{ marginTop: "8px", borderLeft: "2px solid var(--color-cyan)" }}>
            <div className="hud-label" style={{ color: "var(--color-cyan)" }}>STATUS SUMMARY</div>
            <div style={{ fontSize: "11px", color: "var(--text-primary)", marginTop: "3px" }}>
              {selectedMission.latestUpdate}
            </div>
            <div className="hud-label" style={{ fontSize: "9px", marginTop: "4px" }}>
              SOURCE: {selectedMission.source}
            </div>
          </div>
        </section>
      </div>

      {/* Mission Fleet Selector + Distance Scale Chart */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
          gap: "14px",
          marginBottom: "16px",
        }}
      >
        <section className="hud-panel hud-brackets" style={{ padding: "14px 16px" }}>
          <div className="hud-bracket-inner" />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px", marginBottom: "10px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
              <Rocket size={14} color="var(--color-solar)" />
              <h2 className="hud-title">SPACECRAFT FLEET REGISTRY</h2>
            </div>
            <div style={{ display: "flex", gap: "4px", flexWrap: "wrap" }}>
              {["ALL", "LEO", "L2", "SURFACE", "CRUISE", "INTERSTELLAR"].map((f) => (
                <button
                  key={f}
                  type="button"
                  className={`hud-btn ${statusFilter === f ? "hud-btn--active" : ""}`}
                  onClick={() => setStatusFilter(f)}
                  style={{ padding: "3px 6px", fontSize: "9px" }}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            {filteredMissions.map((m) => {
              const active = m.id === selectedMission.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  className={`hud-btn ${active ? "hud-btn--active" : ""}`}
                  onClick={() => setSelectedMissionId(m.id)}
                  style={{ width: "100%", justifyContent: "space-between", padding: "8px 10px" }}
                >
                  <span>{m.name}</span>
                  <span style={{ fontSize: "10px", color: "var(--text-secondary)" }}>
                    {m.status}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <HudChartCard
          title="MISSION OPERATIONAL RANGE (LOG₁₀ KM FROM EARTH)"
          subtitle="Logarithmic distance scale from Low Earth Orbit (2.6) to Interstellar Space (10.4)"
          statusBadge="NASA / JPL MISSION REF"
          source="NASA Open Mission Registry"
          height={260}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={distanceChartData}>
              <CartesianGrid stroke="rgba(0,220,203,0.12)" strokeDasharray="3 3" />
              <XAxis dataKey="name" stroke="#a8b0b8" tick={{ fontSize: 9 }} />
              <YAxis stroke="#a8b0b8" tick={{ fontSize: 10 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0a0b0c",
                  border: "1px solid #00dccb",
                  fontSize: "11px",
                  color: "#f2ede6",
                }}
              />
              <Bar dataKey="logKm" name="Log10 Distance (km)" fill="#00dccb" />
            </BarChart>
          </ResponsiveContainer>
        </HudChartCard>
      </div>

      <TimelinePanel
        title="KEY EXPLORATION MILESTONES"
        statusBadge="MISSION ARCHIVE"
        items={MISSION_TIMELINE}
      />
    </ObservatorySectionLayout>
  );
}
