"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import MiniThreeCanvas from "./MiniThreeCanvas";

function GalaxyScene({ arms = 4 }) {
  const galaxyRef = useRef();

  const geo = useMemo(() => {
    const count = 4200;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const coreColor = new THREE.Color("#ffd8a8");
    const armColor = new THREE.Color("#00dccb");
    const outerColor = new THREE.Color("#ff7138");

    for (let i = 0; i < count; i += 1) {
      const r = Math.pow(((i * 997) % 1000) / 1000, 0.72) * 8.5;
      const armAngle = ((i % arms) / arms) * Math.PI * 2;
      const spinAngle = r * 0.85;
      const jitter = ((((i * 313) % 200) / 100) - 1) * (0.28 + r * 0.06);
      const ySpread = ((((i * 617) % 200) / 100) - 1) * (0.55 / (1 + r * 0.35));

      const angle = armAngle + spinAngle + jitter;
      positions[i * 3] = Math.cos(angle) * r;
      positions[i * 3 + 1] = ySpread;
      positions[i * 3 + 2] = Math.sin(angle) * r;

      const mix = coreColor.clone();
      if (r > 1.8) {
        mix.lerp(i % 5 === 0 ? outerColor : armColor, Math.min(1, (r - 1.8) / 5.5));
      }
      colors[i * 3] = mix.r;
      colors[i * 3 + 1] = mix.g;
      colors[i * 3 + 2] = mix.b;
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return g;
  }, [arms]);

  useEffect(() => {
    return () => geo.dispose();
  }, [geo]);

  useFrame((_, delta) => {
    if (galaxyRef.current) {
      galaxyRef.current.rotation.y += delta * 0.06;
    }
  });

  return (
    <points ref={galaxyRef} geometry={geo}>
      <pointsMaterial
        size={0.09}
        vertexColors
        transparent
        opacity={0.9}
        depthWrite={false}
      />
    </points>
  );
}

export default function DeepSpaceGalaxy3DViewer({ arms = 4 }) {
  return (
    <MiniThreeCanvas
      title="3D SPIRAL GALAXY MORPHOLOGY EXPLORER"
      badge="PROCEDURAL GALACTIC MODEL"
      height={320}
      cameraPosition={[0, 7.5, 11.5]}
    >
      <GalaxyScene arms={arms} />
    </MiniThreeCanvas>
  );
}
