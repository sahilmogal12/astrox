"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

function createStarSpriteTexture() {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255, 255, 255, 1)");
  grad.addColorStop(0.25, "rgba(255, 255, 255, 0.85)");
  grad.addColorStop(0.6, "rgba(220, 235, 255, 0.2)");
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export default function CosmicEnvironment({ mode = "visual" }) {
  const dustRef = useRef();
  const beltRef = useRef();

  const starSprite = useMemo(() => createStarSpriteTexture(), []);

  useEffect(() => {
    return () => {
      if (starSprite) starSprite.dispose();
    };
  }, [starSprite]);

  // Multi-temperature deep starfield + Milky Way galactic band + Main Asteroid Belt
  const { starGeo, dustGeo, beltGeo } = useMemo(() => {
    const starCount = 4600;
    const positions = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);

    const palette = [
      new THREE.Color("#dbe9ff"), // O/B blue-white
      new THREE.Color("#fff4e4"), // F/G warm white
      new THREE.Color("#ffd2a1"), // K orange-gold
      new THREE.Color("#9bb8ff"), // Blue giant
    ];

    const galacticTilt = 0.48;
    const cosG = Math.cos(galacticTilt);
    const sinG = Math.sin(galacticTilt);

    for (let i = 0; i < starCount; i += 1) {
      const r = 210 + ((i * 7919) % 210);
      const theta = (((i * 104729) % 10000) / 10000) * Math.PI * 2;
      let u = (((i * 3571) % 10000) / 10000) * 2 - 1;
      // Concentrate ~42% of stars toward a faint Milky Way galactic band
      if (i % 5 < 2) {
        u *= 0.22;
      }
      const phi = Math.acos(Math.max(-1, Math.min(1, u)));

      const x0 = r * Math.sin(phi) * Math.cos(theta);
      const y0 = r * Math.cos(phi);
      const z0 = r * Math.sin(phi) * Math.sin(theta);

      positions[i * 3] = x0;
      positions[i * 3 + 1] = y0 * cosG - z0 * sinG;
      positions[i * 3 + 2] = y0 * sinG + z0 * cosG;

      const c = palette[i % palette.length];
      const brightness = 0.52 + ((i * 17) % 48) / 100;
      colors[i * 3] = c.r * brightness;
      colors[i * 3 + 1] = c.g * brightness;
      colors[i * 3 + 2] = c.b * brightness;
    }

    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    sGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    // Main Asteroid Belt between Mars and Jupiter
    const beltCount = 1400;
    const bPos = new Float32Array(beltCount * 3);
    const bCol = new Float32Array(beltCount * 3);
    const beltMin = mode === "scientific" ? 8.8 : 19.2;
    const beltMax = mode === "scientific" ? 13.2 : 24.4;

    for (let i = 0; i < beltCount; i += 1) {
      const t = ((i * 4999) % 10000) / 10000;
      const rad = beltMin + t * (beltMax - beltMin);
      const ang = (((i * 7919) % 36000) / 36000) * Math.PI * 2;
      const yOff = ((((i * 193) % 200) / 100) - 1) * (mode === "scientific" ? 0.35 : 0.65);

      bPos[i * 3] = Math.cos(ang) * rad;
      bPos[i * 3 + 1] = yOff;
      bPos[i * 3 + 2] = Math.sin(ang) * rad;

      const shade = 0.45 + ((i * 37) % 45) / 100;
      bCol[i * 3] = 0.72 * shade;
      bCol[i * 3 + 1] = 0.62 * shade;
      bCol[i * 3 + 2] = 0.54 * shade;
    }
    const aGeo = new THREE.BufferGeometry();
    aGeo.setAttribute("position", new THREE.BufferAttribute(bPos, 3));
    aGeo.setAttribute("color", new THREE.BufferAttribute(bCol, 3));

    // Subtle cosmic dust particles in ecliptic plane
    const dustCount = 520;
    const dPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i += 1) {
      const rad = 8 + ((i * 293) % 95);
      const ang = ((i * 997) % 3600) * (Math.PI / 1800);
      const yOff = (((i * 131) % 200) / 100 - 1) * 4.5;
      dPos[i * 3] = Math.cos(ang) * rad;
      dPos[i * 3 + 1] = yOff;
      dPos[i * 3 + 2] = Math.sin(ang) * rad;
    }
    const dGeo = new THREE.BufferGeometry();
    dGeo.setAttribute("position", new THREE.BufferAttribute(dPos, 3));

    return { starGeo: sGeo, dustGeo: dGeo, beltGeo: aGeo };
  }, [mode]);

  useEffect(() => {
    return () => {
      starGeo.dispose();
      dustGeo.dispose();
      beltGeo.dispose();
    };
  }, [starGeo, dustGeo, beltGeo]);

  // Faint radar reference rings on the ecliptic plane
  const radarRings = useMemo(() => {
    return mode === "scientific" ? [20, 40, 80, 120] : [14, 28, 44, 62];
  }, [mode]);

  useFrame((_, delta) => {
    if (dustRef.current) {
      dustRef.current.rotation.y += delta * 0.008;
    }
    if (beltRef.current) {
      beltRef.current.rotation.y += delta * 0.015;
    }
  });

  return (
    <group>
      {/* Distant Starfield with soft circular star sprites */}
      <points geometry={starGeo} frustumCulled={false}>
        <pointsMaterial
          map={starSprite}
          size={1.35}
          sizeAttenuation
          vertexColors
          transparent
          opacity={0.95}
          alphaTest={0.02}
          depthWrite={false}
        />
      </points>

      {/* Main Asteroid Belt (between Mars & Jupiter) */}
      <points ref={beltRef} geometry={beltGeo}>
        <pointsMaterial
          map={starSprite}
          size={0.22}
          sizeAttenuation
          vertexColors
          transparent
          opacity={0.62}
          depthWrite={false}
        />
      </points>

      {/* Subtle Cosmic Dust Particles */}
      <points ref={dustRef} geometry={dustGeo}>
        <pointsMaterial
          map={starSprite}
          color="#ff9c6e"
          size={0.2}
          transparent
          opacity={0.28}
          depthWrite={false}
        />
      </points>

      {/* Faint Spacecraft Ecliptic Radar Rings */}
      <group position={[0, -0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        {radarRings.map((r) => (
          <mesh key={r}>
            <ringGeometry args={[r - 0.03, r + 0.03, 128]} />
            <meshBasicMaterial
              color="#a66a38"
              transparent
              opacity={0.08}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}
