"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { SOLAR_BODY_MAP } from "@/lib/astronomy/solarSystemData";
import { SIMULATION_SPEEDS } from "@/lib/astronomy/orbitalMechanics";
import TopBar from "@/components/navigation/TopBar";
import LeftObservatoryPanel from "@/components/panels/LeftObservatoryPanel";
import RightTelemetryPanel from "@/components/panels/RightTelemetryPanel";
import BottomControlBar from "@/components/hud/BottomControlBar";
import FloatingPlanetHud from "@/components/hud/FloatingPlanetHud";
import PlanetDetailModal from "@/components/planets/PlanetDetailModal";
import GlobalSearchModal from "@/components/hud/GlobalSearchModal";

const SolarSystemCanvas = dynamic(
  () => import("@/components/solar-system/SolarSystemCanvas"),
  {
    ssr: false,
    loading: () => (
      <div
        className="hud-grid-bg"
        style={{
          position: "fixed",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#050505",
        }}
      >
        <div className="hud-panel hud-brackets" style={{ padding: "18px 24px" }}>
          <div className="hud-bracket-inner" />
          <div className="hud-label" style={{ color: "var(--color-solar)" }}>
            INITIALIZING HELIOSPHERIC RENDERER
          </div>
          <div className="hud-title" style={{ marginTop: "6px", color: "var(--color-cyan)" }}>
            COMPUTING J2000 KEPLERIAN EPHEMERIS...
          </div>
        </div>
      </div>
    ),
  }
);

export default function ObservatoryWorkspace({
  initialBodyId = null,
  initialTimeMs = 1795605541000,
}) {
  const [selectedId, setSelectedId] = useState(initialBodyId || "earth");
  const [showFloatingCard, setShowFloatingCard] = useState(Boolean(initialBodyId));
  const [detailBodyId, setDetailBodyId] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);

  // HUD collapse states (respect mobile viewports on initial mount via CSS/effect)
  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(false);
  const [bottomCollapsed, setBottomCollapsed] = useState(false);

  // Simulation controls
  const [isPaused, setIsPaused] = useState(false);
  const [simSpeedId, setSimSpeedId] = useState("1d");
  const [mode, setMode] = useState("visual");
  const [showOrbits, setShowOrbits] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [knowledgeMode, setKnowledgeMode] = useState("beginner");

  const [focusTrigger, setFocusTrigger] = useState(initialBodyId ? 1 : 0);
  const [resetTrigger, setResetTrigger] = useState(0);

  const simTimeMsRef = useRef(initialTimeMs);
  const [simDate, setSimDate] = useState(() => new Date(initialTimeMs));

  // Sync simulation clock to current UTC & auto-collapse side panels on narrow mobile viewports
  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      const now = Date.now();
      simTimeMsRef.current = now;
      setSimDate(new Date(now));
      if (window.innerWidth < 768) {
        setLeftCollapsed(true);
        setRightCollapsed(true);
      }
    });
    return () => window.cancelAnimationFrame(id);
  }, []);

  const simSpeedSeconds = useMemo(() => {
    const found = SIMULATION_SPEEDS.find((s) => s.id === simSpeedId);
    return found ? found.secondsPerSecond : 86400;
  }, [simSpeedId]);

  const handleSelectBody = useCallback((id) => {
    setSelectedId(id);
    setShowFloatingCard(true);
    setFocusTrigger((n) => n + 1);
  }, []);

  const handleTickHudDate = useCallback((ms) => {
    setSimDate(new Date(ms));
  }, []);

  const handleChangeSimDate = useCallback((nextDate) => {
    simTimeMsRef.current = nextDate.getTime();
    setSimDate(nextDate);
  }, []);

  const handleSyncNow = useCallback(() => {
    const now = new Date();
    simTimeMsRef.current = now.getTime();
    setSimDate(now);
  }, []);

  const handleResetCamera = useCallback(() => {
    setResetTrigger((n) => n + 1);
  }, []);

  const selectedBody = SOLAR_BODY_MAP[selectedId] || SOLAR_BODY_MAP.earth;
  const detailBody = detailBodyId ? SOLAR_BODY_MAP[detailBodyId] : null;

  return (
    <main className="observatory-shell">
      <TopBar onOpenSearch={() => setSearchOpen(true)} />

      {/* Full-Screen 3D Solar System Centerpiece */}
      <SolarSystemCanvas
        mode={mode}
        selectedId={selectedId}
        focusTrigger={focusTrigger}
        resetTrigger={resetTrigger}
        showOrbits={showOrbits}
        showLabels={showLabels}
        isPaused={isPaused}
        simSpeed={simSpeedSeconds}
        simTimeMsRef={simTimeMsRef}
        onSelectBody={handleSelectBody}
        onTickHudDate={handleTickHudDate}
      />

      {/* Scientific Mode Scale & Visual Compromise Disclosure */}
      {mode === "scientific" && (
        <div className="scientific-scale-banner">
          SCIENTIFIC SCALE MODE · 4 SCENE UNITS = 1.000 AU (LINEAR HELIOCENTRIC DISTANCE) ·
          COMPROMISE: PLANETARY RADII EXAGGERATED ~180× FOR OPTICAL VISIBILITY AT INTERPLANETARY SCALE
        </div>
      )}

      <LeftObservatoryPanel
        collapsed={leftCollapsed}
        onToggleCollapse={() => setLeftCollapsed((v) => !v)}
        selectedId={selectedId}
        onSelectBody={handleSelectBody}
        simDate={simDate}
        isPaused={isPaused}
      />

      <RightTelemetryPanel
        collapsed={rightCollapsed}
        onToggleCollapse={() => setRightCollapsed((v) => !v)}
        selectedBody={selectedBody}
        simDate={simDate}
        knowledgeMode={knowledgeMode}
        onToggleKnowledgeMode={setKnowledgeMode}
        onFocusBody={() => setFocusTrigger((n) => n + 1)}
        onExplorePlanet={() => setDetailBodyId(selectedBody.id)}
      />

      <FloatingPlanetHud
        body={selectedBody}
        visible={showFloatingCard}
        knowledgeMode={knowledgeMode}
        onFocus={() => setFocusTrigger((n) => n + 1)}
        onExplore={() => setDetailBodyId(selectedBody.id)}
        onDismiss={() => setShowFloatingCard(false)}
      />

      <BottomControlBar
        collapsed={bottomCollapsed}
        onToggleCollapse={() => setBottomCollapsed((v) => !v)}
        isPaused={isPaused}
        onTogglePause={() => setIsPaused((v) => !v)}
        simSpeedId={simSpeedId}
        onChangeSpeed={setSimSpeedId}
        simDate={simDate}
        onChangeSimDate={handleChangeSimDate}
        onSyncNow={handleSyncNow}
        showOrbits={showOrbits}
        onToggleOrbits={() => setShowOrbits((v) => !v)}
        showLabels={showLabels}
        onToggleLabels={() => setShowLabels((v) => !v)}
        mode={mode}
        onChangeMode={(nextMode) => {
          setMode(nextMode);
          setResetTrigger((n) => n + 1);
        }}
        onResetCamera={handleResetCamera}
      />

      <PlanetDetailModal
        body={detailBody}
        simDate={simDate}
        knowledgeMode={knowledgeMode}
        onToggleKnowledgeMode={setKnowledgeMode}
        onClose={() => setDetailBodyId(null)}
      />

      <GlobalSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectBodyOnHome={handleSelectBody}
      />
    </main>
  );
}
