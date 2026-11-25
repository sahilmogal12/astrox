"use client";

import { useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";

function checkWebGL() {
  if (typeof window === "undefined") return true;
  try {
    const c = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

export default function MiniThreeCanvas({
  title,
  badge = "SIMULATED 3D",
  height = 340,
  cameraPosition = [0, 7, 16],
  maxDistance = 55,
  children,
}) {
  const [supported] = useState(() => checkWebGL());

  return (
    <section className="hud-panel hud-brackets" style={{ overflow: "hidden" }}>
      <div className="hud-bracket-inner" />
      <div className="hud-panel-header">
        <span className="hud-title">{title}</span>
        <span className="hud-badge hud-badge--cyan">{badge}</span>
      </div>

      <div style={{ width: "100%", height: `${height}px`, position: "relative", background: "#050505" }}>
        {!supported ? (
          <div
            className="hud-grid-bg"
            style={{
              height: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "20px",
              color: "var(--text-secondary)",
              fontSize: "12px",
            }}
          >
            WEBGL UNAVAILABLE — 3D VIEWPORT IN FALLBACK MODE
          </div>
        ) : (
          <Canvas
            dpr={[1, 2]}
            camera={{ position: cameraPosition, fov: 42, near: 0.1, far: 300 }}
            gl={{
              antialias: true,
              powerPreference: "high-performance",
              toneMapping: THREE.ACESFilmicToneMapping,
            }}
          >
            <color attach="background" args={["#050505"]} />
            <ambientLight intensity={0.3} color="#b8c8e0" />
            <pointLight position={[15, 12, 15]} intensity={1.8} color="#fff2de" />
            {children}
            <OrbitControls
              enableDamping
              dampingFactor={0.08}
              minDistance={2.5}
              maxDistance={maxDistance}
            />
          </Canvas>
        )}
      </div>
    </section>
  );
}
