"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { SOLAR_SYSTEM_BODIES } from "@/lib/astronomy/solarSystemData";
import CosmicEnvironment from "./CosmicEnvironment";
import SunMesh from "./SunMesh";
import PlanetMesh from "./PlanetMesh";
import OrbitPath from "./OrbitPath";
import PlanetHud3D from "./PlanetHud3D";

const DEFAULT_CAMERA_POS = new THREE.Vector3(0, 34, 62);
const DEFAULT_TARGET = new THREE.Vector3(0, 0, 0);

export default function SolarSystemScene({
  mode,
  selectedId,
  focusTrigger,
  resetTrigger,
  showOrbits,
  showLabels,
  isPaused,
  simSpeed,
  simTimeMsRef,
  selectedScreenPosRef,
  showPlanetHud3D,
  knowledgeMode,
  onFocusBody,
  onDismissPlanetHud,
  onSelectBody,
  onTickHudDate,
}) {
  const { camera, size } = useThree();
  const controlsRef = useRef();
  const bodyPositionsRef = useRef({ sun: new THREE.Vector3(0, 0, 0) });
  const projVecRef = useRef(new THREE.Vector3());

  const isPausedRef = useRef(isPaused);
  const simSpeedRef = useRef(simSpeed);
  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);
  useEffect(() => {
    simSpeedRef.current = simSpeed;
  }, [simSpeed]);

  // Camera transition & planet-following state
  const isTransitioningRef = useRef(false);
  const followIdRef = useRef(null);
  const lastTargetPosRef = useRef(new THREE.Vector3(0, 0, 0));
  const desiredCamPosRef = useRef(DEFAULT_CAMERA_POS.clone());
  const desiredTargetRef = useRef(DEFAULT_TARGET.clone());
  const hudSyncAccumRef = useRef(0);

  // Focus on selected planet whenever focusTrigger increments
  useEffect(() => {
    if (!focusTrigger) return;
    const id = selectedId || "sun";
    followIdRef.current = id;
    const targetVec = bodyPositionsRef.current[id]
      ? bodyPositionsRef.current[id].clone()
      : new THREE.Vector3(0, 0, 0);

    const body = SOLAR_SYSTEM_BODIES.find((b) => b.id === id);
    const radius = body
      ? mode === "scientific"
        ? body.scientificRadius
        : body.visualRadius
      : 2;

    const offsetDist = id === "sun" ? 18 : Math.max(radius * 5.2, mode === "scientific" ? 2.8 : 4.2);
    desiredTargetRef.current.copy(targetVec);
    desiredCamPosRef.current
      .copy(targetVec)
      .add(new THREE.Vector3(offsetDist * 0.72, offsetDist * 0.45, offsetDist));
    lastTargetPosRef.current.copy(targetVec);
    isTransitioningRef.current = true;
  }, [focusTrigger, selectedId, mode]);

  // Reset camera to full Solar System overview
  useEffect(() => {
    if (!resetTrigger) return;
    followIdRef.current = null;
    desiredTargetRef.current.copy(DEFAULT_TARGET);
    desiredCamPosRef.current.copy(
      mode === "scientific"
        ? new THREE.Vector3(0, 58, 128)
        : DEFAULT_CAMERA_POS
    );
    isTransitioningRef.current = true;
  }, [resetTrigger, mode]);

  // Cancel camera glide when user interacts manually
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return undefined;
    const handleStart = () => {
      isTransitioningRef.current = false;
    };
    controls.addEventListener("start", handleStart);
    return () => controls.removeEventListener("start", handleStart);
  }, []);

  const planets = useMemo(
    () => SOLAR_SYSTEM_BODIES.filter((b) => b.category === "planet"),
    []
  );
  const sun = useMemo(
    () => SOLAR_SYSTEM_BODIES.find((b) => b.id === "sun"),
    []
  );
  const selectedBody = useMemo(
    () => SOLAR_SYSTEM_BODIES.find((b) => b.id === selectedId) || null,
    [selectedId]
  );

  // Orbit curves epoch (Keplerian ellipses evolve imperceptibly on human timescales)
  const [orbitEpochDate] = useState(() => new Date());

  useFrame((_, delta) => {
    // Advance simulation clock smoothly
    if (!isPausedRef.current) {
      simTimeMsRef.current += delta * 1000 * simSpeedRef.current;
    }

    // Throttled ~4Hz sync to HUD clock & distance calculations
    hudSyncAccumRef.current += delta;
    if (hudSyncAccumRef.current >= 0.25) {
      hudSyncAccumRef.current = 0;
      onTickHudDate(simTimeMsRef.current);
    }

    // Project selected body's 3D world position to 2D viewport coordinates for HUD pointer arrow
    const activeWorldPos = bodyPositionsRef.current[selectedId || "sun"];
    if (activeWorldPos && selectedScreenPosRef?.current) {
      projVecRef.current.copy(activeWorldPos).project(camera);
      selectedScreenPosRef.current.x = (projVecRef.current.x * 0.5 + 0.5) * size.width;
      selectedScreenPosRef.current.y = (-projVecRef.current.y * 0.5 + 0.5) * size.height;
      selectedScreenPosRef.current.visible = projVecRef.current.z < 1;
    }

    const controls = controlsRef.current;
    if (!controls) return;

    // Follow moving focused body smoothly
    if (followIdRef.current && bodyPositionsRef.current[followIdRef.current]) {
      const currentBodyPos = bodyPositionsRef.current[followIdRef.current];
      const deltaMove = currentBodyPos.clone().sub(lastTargetPosRef.current);
      if (deltaMove.lengthSq() > 0) {
        controls.target.add(deltaMove);
        camera.position.add(deltaMove);
        desiredTargetRef.current.add(deltaMove);
        desiredCamPosRef.current.add(deltaMove);
        lastTargetPosRef.current.copy(currentBodyPos);
      }
    }

    if (isTransitioningRef.current) {
      const lerpAlpha = 1 - Math.exp(-delta * 4.5);
      controls.target.lerp(desiredTargetRef.current, lerpAlpha);
      camera.position.lerp(desiredCamPosRef.current, lerpAlpha);
      if (
        camera.position.distanceTo(desiredCamPosRef.current) < 0.08 &&
        controls.target.distanceTo(desiredTargetRef.current) < 0.05
      ) {
        isTransitioningRef.current = false;
      }
    }

    controls.update();
  });

  return (
    <>
      <color attach="background" args={["#10110c"]} />
      {/* Subtle fill ambient so night sides remain faintly readable like spacecraft optical sensors */}
      <ambientLight intensity={0.22} color="#b8c8e0" />
      <hemisphereLight args={["#3c4e6b", "#090909", 0.24]} />

      <CosmicEnvironment mode={mode} />

      {sun && (
        <SunMesh
          body={sun}
          mode={mode}
          isSelected={selectedId === "sun"}
          showLabels={showLabels}
          onSelect={onSelectBody}
        />
      )}

      {planets.map((planet) => (
        <group key={planet.id}>
          <OrbitPath
            body={planet}
            epochDate={orbitEpochDate}
            mode={mode}
            isSelected={selectedId === planet.id}
            visible={showOrbits}
          />
          <PlanetMesh
            body={planet}
            mode={mode}
            isSelected={selectedId === planet.id}
            showLabels={showLabels}
            simTimeMsRef={simTimeMsRef}
            simSpeedRef={simSpeedRef}
            isPausedRef={isPausedRef}
            bodyPositionsRef={bodyPositionsRef}
            onSelect={onSelectBody}
          />
        </group>
      ))}

      <PlanetHud3D
        body={selectedBody}
        visible={showPlanetHud3D}
        mode={mode}
        knowledgeMode={knowledgeMode}
        bodyPositionsRef={bodyPositionsRef}
        onFocus={onFocusBody}
        onDismiss={onDismissPlanetHud}
      />

      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.07}
        rotateSpeed={0.65}
        zoomSpeed={0.95}
        panSpeed={0.8}
        minDistance={1.4}
        maxDistance={mode === "scientific" ? 280 : 175}
      />
    </>
  );
}
