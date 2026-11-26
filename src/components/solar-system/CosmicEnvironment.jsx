"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const GALAXY_SKY_VERTEX = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const GALAXY_SKY_FRAGMENT = /* glsl */ `
  varying vec3 vWorldDir;

  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float noise3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);

    float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
    float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
    float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
    float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
    float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
    float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
    float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
    float n111 = hash31(i + vec3(1.0, 1.0, 1.0));

    float nx00 = mix(n000, n100, f.x);
    float nx10 = mix(n010, n110, f.x);
    float nx01 = mix(n001, n101, f.x);
    float nx11 = mix(n011, n111, f.x);

    float nxy0 = mix(nx00, nx10, f.y);
    float nxy1 = mix(nx01, nx11, f.y);

    return mix(nxy0, nxy1, f.z);
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * noise3(p);
      p = p * 2.06 + vec3(13.1, 7.7, 5.3);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);

    // Tilt into galactic plane (0.48 rad)
    float tilt = 0.48;
    float c = cos(tilt);
    float s = sin(tilt);
    vec3 gDir = vec3(dir.x, dir.y * c + dir.z * s, -dir.y * s + dir.z * c);

    // Galactic equator band & central bulge
    float band = exp(-pow(gDir.y * 4.4, 2.0));
    float core = exp(-pow(length(gDir - vec3(0.75, 0.0, 0.65)) * 1.9, 2.0));

    float nLarge = fbm(gDir * 3.2);
    float nFine = fbm(gDir * 9.5 + vec3(4.2));
    float dustLane = smoothstep(0.38, 0.68, fbm(gDir * 6.5 + vec3(11.3)));

    // Matte dark charcoal-olive CRT glass base -> subtle teal/cyan & warm burnt-amber nebula clouds
    vec3 spaceVoid = vec3(0.032, 0.034, 0.025);
    vec3 tealNebula = vec3(0.012, 0.125, 0.145);
    vec3 warmCore = vec3(0.24, 0.105, 0.045);
    vec3 starHaze = vec3(0.11, 0.16, 0.21);

    float glowMask = band * (0.42 + 0.85 * nLarge) * (1.0 - 0.52 * dustLane);
    vec3 col = spaceVoid;
    col += tealNebula * glowMask * (0.5 + 0.65 * nFine);
    col += warmCore * (core * 0.55 + band * 0.22) * nLarge * (1.0 - 0.45 * dustLane);
    col += starHaze * pow(band, 1.6) * nFine * 0.45;

    gl_FragColor = vec4(col, 1.0);
  }
`;

function createStarSpriteTexture() {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255, 255, 255, 1)");
  grad.addColorStop(0.22, "rgba(255, 255, 255, 0.88)");
  grad.addColorStop(0.55, "rgba(205, 232, 255, 0.22)");
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createFlareStarTexture() {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");

  // Core halo
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 58);
  grad.addColorStop(0, "rgba(255, 255, 255, 1)");
  grad.addColorStop(0.14, "rgba(230, 248, 255, 0.88)");
  grad.addColorStop(0.4, "rgba(120, 210, 235, 0.18)");
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  // Subtle 4-point telescope diffraction spikes
  ctx.save();
  const hSpike = ctx.createLinearGradient(8, 64, 120, 64);
  hSpike.addColorStop(0, "rgba(255,255,255,0)");
  hSpike.addColorStop(0.5, "rgba(225,248,255,0.72)");
  hSpike.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = hSpike;
  ctx.fillRect(8, 62.5, 112, 3);

  const vSpike = ctx.createLinearGradient(64, 8, 64, 120);
  vSpike.addColorStop(0, "rgba(255,255,255,0)");
  vSpike.addColorStop(0.5, "rgba(225,248,255,0.72)");
  vSpike.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = vSpike;
  ctx.fillRect(62.5, 8, 3, 112);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export default function CosmicEnvironment({ mode = "visual" }) {
  const dustRef = useRef();
  const beltRef = useRef();
  const kuiperRef = useRef();

  const starSprite = useMemo(() => createStarSpriteTexture(), []);
  const flareSprite = useMemo(() => createFlareStarTexture(), []);

  useEffect(() => {
    return () => {
      if (starSprite) starSprite.dispose();
      if (flareSprite) flareSprite.dispose();
    };
  }, [starSprite, flareSprite]);

  // Multi-layer deep starfield + bright beacon stars + Main & Kuiper Belts
  const { starGeo, flareGeo, dustGeo, beltGeo, kuiperGeo } = useMemo(() => {
    const starCount = 9500;
    const positions = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);

    const palette = [
      new THREE.Color("#dbe9ff"), // O/B blue-white
      new THREE.Color("#fff4e4"), // F/G warm white
      new THREE.Color("#ffd2a1"), // K orange-gold
      new THREE.Color("#9bb8ff"), // Blue giant
      new THREE.Color("#a8f2ee"), // Faint cyan tint
    ];

    const galacticTilt = 0.48;
    const cosG = Math.cos(galacticTilt);
    const sinG = Math.sin(galacticTilt);

    for (let i = 0; i < starCount; i += 1) {
      const r = 215 + ((i * 7919) % 210);
      const theta = (((i * 104729) % 100000) / 100000) * Math.PI * 2;
      let u = (((i * 3571) % 100000) / 100000) * 2 - 1;
      // Concentrate ~52% of stars toward the Milky Way galactic band
      if (i % 10 < 5) {
        u *= 0.2;
      }
      const phi = Math.acos(Math.max(-1, Math.min(1, u)));

      const x0 = r * Math.sin(phi) * Math.cos(theta);
      const y0 = r * Math.cos(phi);
      const z0 = r * Math.sin(phi) * Math.sin(theta);

      positions[i * 3] = x0;
      positions[i * 3 + 1] = y0 * cosG - z0 * sinG;
      positions[i * 3 + 2] = y0 * sinG + z0 * cosG;

      const c = palette[i % palette.length];
      const brightness = 0.48 + ((i * 17) % 52) / 100;
      colors[i * 3] = c.r * brightness;
      colors[i * 3 + 1] = c.g * brightness;
      colors[i * 3 + 2] = c.b * brightness;
    }

    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    sGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    // Bright Observatory Beacon Stars with subtle 4-point diffraction spikes
    const flareCount = 180;
    const fPos = new Float32Array(flareCount * 3);
    const fCol = new Float32Array(flareCount * 3);
    for (let i = 0; i < flareCount; i += 1) {
      const r = 225 + ((i * 5381) % 170);
      const theta = (((i * 61333) % 10000) / 10000) * Math.PI * 2;
      let u = (((i * 2903) % 10000) / 10000) * 2 - 1;
      if (i % 3 !== 0) u *= 0.34;
      const phi = Math.acos(Math.max(-1, Math.min(1, u)));

      const x0 = r * Math.sin(phi) * Math.cos(theta);
      const y0 = r * Math.cos(phi);
      const z0 = r * Math.sin(phi) * Math.sin(theta);

      fPos[i * 3] = x0;
      fPos[i * 3 + 1] = y0 * cosG - z0 * sinG;
      fPos[i * 3 + 2] = y0 * sinG + z0 * cosG;

      const c = palette[(i * 3) % palette.length];
      fCol[i * 3] = c.r;
      fCol[i * 3 + 1] = c.g;
      fCol[i * 3 + 2] = c.b;
    }
    const flGeo = new THREE.BufferGeometry();
    flGeo.setAttribute("position", new THREE.BufferAttribute(fPos, 3));
    flGeo.setAttribute("color", new THREE.BufferAttribute(fCol, 3));

    // Main Asteroid Belt between Mars and Jupiter
    const beltCount = 2400;
    const bPos = new Float32Array(beltCount * 3);
    const bCol = new Float32Array(beltCount * 3);
    const beltMin = mode === "scientific" ? 8.8 : 19.2;
    const beltMax = mode === "scientific" ? 13.2 : 24.4;

    for (let i = 0; i < beltCount; i += 1) {
      const t = ((i * 4999) % 10000) / 10000;
      const rad = beltMin + t * (beltMax - beltMin);
      const ang = (((i * 7919) % 36000) / 36000) * Math.PI * 2;
      const yOff = ((((i * 193) % 200) / 100) - 1) * (mode === "scientific" ? 0.35 : 0.7);

      bPos[i * 3] = Math.cos(ang) * rad;
      bPos[i * 3 + 1] = yOff;
      bPos[i * 3 + 2] = Math.sin(ang) * rad;

      const shade = 0.45 + ((i * 37) % 45) / 100;
      bCol[i * 3] = 0.78 * shade;
      bCol[i * 3 + 1] = 0.64 * shade;
      bCol[i * 3 + 2] = 0.54 * shade;
    }
    const aGeo = new THREE.BufferGeometry();
    aGeo.setAttribute("position", new THREE.BufferAttribute(bPos, 3));
    aGeo.setAttribute("color", new THREE.BufferAttribute(bCol, 3));

    // Outer Kuiper Belt beyond Neptune
    const kuiperCount = 1200;
    const kPos = new Float32Array(kuiperCount * 3);
    const kCol = new Float32Array(kuiperCount * 3);
    const kMin = mode === "scientific" ? 124 : 58;
    const kMax = mode === "scientific" ? 156 : 74;

    for (let i = 0; i < kuiperCount; i += 1) {
      const t = ((i * 6173) % 10000) / 10000;
      const rad = kMin + t * (kMax - kMin);
      const ang = (((i * 9311) % 36000) / 36000) * Math.PI * 2;
      const yOff = ((((i * 257) % 200) / 100) - 1) * 1.6;

      kPos[i * 3] = Math.cos(ang) * rad;
      kPos[i * 3 + 1] = yOff;
      kPos[i * 3 + 2] = Math.sin(ang) * rad;

      const shade = 0.38 + ((i * 29) % 40) / 100;
      kCol[i * 3] = 0.48 * shade;
      kCol[i * 3 + 1] = 0.78 * shade;
      kCol[i * 3 + 2] = 0.85 * shade;
    }
    const kuGeo = new THREE.BufferGeometry();
    kuGeo.setAttribute("position", new THREE.BufferAttribute(kPos, 3));
    kuGeo.setAttribute("color", new THREE.BufferAttribute(kCol, 3));

    // Subtle cosmic dust particles in ecliptic plane
    const dustCount = 720;
    const dPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i += 1) {
      const rad = 8 + ((i * 293) % 95);
      const ang = ((i * 997) % 3600) * (Math.PI / 1800);
      const yOff = (((i * 131) % 200) / 100 - 1) * 5.2;
      dPos[i * 3] = Math.cos(ang) * rad;
      dPos[i * 3 + 1] = yOff;
      dPos[i * 3 + 2] = Math.sin(ang) * rad;
    }
    const dGeo = new THREE.BufferGeometry();
    dGeo.setAttribute("position", new THREE.BufferAttribute(dPos, 3));

    return {
      starGeo: sGeo,
      flareGeo: flGeo,
      dustGeo: dGeo,
      beltGeo: aGeo,
      kuiperGeo: kuGeo,
    };
  }, [mode]);

  useEffect(() => {
    return () => {
      starGeo.dispose();
      flareGeo.dispose();
      dustGeo.dispose();
      beltGeo.dispose();
      kuiperGeo.dispose();
    };
  }, [starGeo, flareGeo, dustGeo, beltGeo, kuiperGeo]);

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
    if (kuiperRef.current) {
      kuiperRef.current.rotation.y += delta * 0.004;
    }
  });

  return (
    <group>
      {/* Procedural Milky Way Galactic Nebula Sky-Dome */}
      <mesh scale={460} frustumCulled={false}>
        <sphereGeometry args={[1, 48, 48]} />
        <shaderMaterial
          vertexShader={GALAXY_SKY_VERTEX}
          fragmentShader={GALAXY_SKY_FRAGMENT}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {/* Distant Multi-Spectral Starfield */}
      <points geometry={starGeo} frustumCulled={false}>
        <pointsMaterial
          map={starSprite}
          size={1.05}
          sizeAttenuation
          vertexColors
          transparent
          opacity={0.92}
          alphaTest={0.02}
          depthWrite={false}
        />
      </points>

      {/* Bright Beacon Stars with 4-Point Diffraction Spikes */}
      <points geometry={flareGeo} frustumCulled={false}>
        <pointsMaterial
          map={flareSprite}
          size={4.4}
          sizeAttenuation
          vertexColors
          transparent
          opacity={0.95}
          blending={THREE.AdditiveBlending}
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
          opacity={0.68}
          depthWrite={false}
        />
      </points>

      {/* Outer Kuiper Belt (icy outer rim beyond Neptune) */}
      <points ref={kuiperRef} geometry={kuiperGeo}>
        <pointsMaterial
          map={starSprite}
          size={0.28}
          sizeAttenuation
          vertexColors
          transparent
          opacity={0.42}
          depthWrite={false}
        />
      </points>

      {/* Subtle Cosmic Dust Particles */}
      <points ref={dustRef} geometry={dustGeo}>
        <pointsMaterial
          map={starSprite}
          color="#ff9c6e"
          size={0.22}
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
              color="#974424"
              transparent
              opacity={0.14}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}
