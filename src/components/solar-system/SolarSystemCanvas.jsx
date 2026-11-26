"use client";

import { useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { disposeCachedTextures } from "@/lib/astronomy/proceduralTextures";
import SolarSystemScene from "./SolarSystemScene";

function checkWebGLSupport() {
  if (typeof window === "undefined") return true;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

export default function SolarSystemCanvas(props) {
  const [webglSupported] = useState(() => checkWebGLSupport());

  useEffect(() => {
    return () => {
      disposeCachedTextures();
    };
  }, []);

  if (!webglSupported) {
    return (
      <div
        className="hud-grid-bg"
        style={{
          position: "fixed",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
        }}
      >
        <div
          className="hud-panel hud-brackets"
          style={{ maxWidth: "460px", padding: "24px" }}
        >
          <div className="hud-bracket-inner" />
          <div className="hud-label" style={{ color: "var(--color-red)" }}>
            OPTICAL RENDERER OFFLINE // WEBGL UNAVAILABLE
          </div>
          <h2 className="hud-title" style={{ marginTop: "8px", fontSize: "16px" }}>
            3D SOLAR SYSTEM FALLBACK MODE
          </h2>
          <p style={{ marginTop: "10px", color: "var(--text-secondary)" }}>
            Hardware-accelerated WebGL is unavailable in this browser context.
            You can still browse all planetary telemetry in the HUD panels or
            navigate to the six ASTROX observatory modules above.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="solar-crt-viewport"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: "var(--z-canvas)",
      }}
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 34, 62], fov: 45, near: 0.1, far: 900 }}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.14,
        }}
        onPointerMissed={() => {
          // Clicking empty space keeps controls active without breaking state
        }}
      >
        <SolarSystemScene {...props} />
      </Canvas>
      <div className="solar-crt-phosphor-bloom" aria-hidden="true" />
    </div>
  );
}
