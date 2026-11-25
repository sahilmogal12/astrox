"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  SPHERE_RADIUS,
  buildParticleSeeds,
  buildStage1WireframePositions,
  buildStage2FluidPositions,
  buildStage3DenseCloudPositions,
  buildStage4WaveformPositions,
  buildWireframeLineSegments,
} from "./particleLogoMath";

const DEFAULT_CYCLE_SECONDS = 16;

// ============================================================================
// CUSTOM GLSL SHADERS
// ============================================================================

const PARTICLE_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uCycle;
  uniform float uIntro;
  uniform float uPixelRatio;
  uniform float uPointScale;

  attribute vec3 aPosStage1;
  attribute vec3 aPosStage2;
  attribute vec3 aPosStage3;
  attribute vec3 aPosStage4;
  attribute vec4 aWaveMeta;
  attribute vec3 aSeed;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vHotCore;

  // Smooth hermite interpolation helper
  float bandWeight(float x, float inStart, float inEnd, float outStart, float outEnd) {
    return smoothstep(inStart, inEnd, x) * (1.0 - smoothstep(outStart, outEnd, x));
  }

  // Deterministic 3D curl-like harmonic displacement
  vec3 harmonicFlow(vec3 p, float t, float amp) {
    float fx = sin(p.y * 2.3 + t * 1.4) * cos(p.z * 2.1 - t * 1.1);
    float fy = sin(p.z * 2.5 - t * 1.2) * cos(p.x * 2.2 + t * 1.3);
    float fz = sin(p.x * 2.1 + t * 1.5) * cos(p.y * 2.4 - t * 0.9);
    return vec3(fx, fy, fz) * amp;
  }

  void main() {
    float c = uCycle;

    // Stage weights across [0.0, 1.0] strictly normalized (every particle morphs cleanly)
    float rawP1 = bandWeight(c, 0.18, 0.27, 0.27, 0.36);
    float rawSolar = bandWeight(c, 0.27, 0.37, 0.65, 0.74);
    float rawP2 = bandWeight(c, 0.65, 0.74, 0.74, 0.84);
    float rawPieces = rawP1 + rawP2;
    float rawGlobe = max(0.0, 1.0 - (rawPieces + rawSolar));
    float wSum = max(0.0001, rawGlobe + rawPieces + rawSolar);
    float wGlobe = rawGlobe / wSum;
    float wPieces = rawPieces / wSum;
    float wSolar = rawSolar / wSum;

    // Stage 1 & 5: Subtle radial pulse on wireframe globe
    float s1Pulse = 1.0 + sin(uTime * 2.2 + aPosStage1.y * 2.0) * 0.008;
    vec3 p1 = aPosStage1 * s1Pulse;

    // Stage 2 & 4: Dispersed white/cyan particle cloud ("pieces") with organic drift
    float breath3 = 1.0 + sin(uTime * 1.8 + aSeed.x * 6.2831) * 0.03;
    vec3 pPieces = aPosStage3 * breath3 + harmonicFlow(aPosStage3 * 1.3, uTime * 0.8, 0.16);

    // Stage 3: Solar System (Sun core + Orbit rings + Revolving planets)
    vec3 pSolar = aPosStage4;
    float role = aWaveMeta.x;
    float orbR = aWaveMeta.y;
    float orbSpeed = aWaveMeta.z;
    float orbPhase = aWaveMeta.w;

    if (role < 0.5) {
      // Glowing Sun core with subtle solar surface turbulence
      pSolar += harmonicFlow(aPosStage4 * 2.5, uTime * 1.4, 0.03);
    } else if (role < 1.5) {
      // Concentric orbital rings rotating gently
      float ringAng = orbPhase + uTime * orbSpeed;
      pSolar = vec3(cos(ringAng) * orbR, aPosStage4.y, sin(ringAng) * orbR);
    } else {
      // Revolving planets: orbit center + local sphere offset
      float pAng = orbPhase + uTime * orbSpeed;
      vec3 planetCenter = vec3(cos(pAng) * orbR, 0.0, sin(pAng) * orbR);
      pSolar = planetCenter + aPosStage4;
    }

    // Tilt Solar System plane so orbits & planets read clearly in 3D
    float tiltAng = 0.55;
    float ct = cos(tiltAng);
    float st = sin(tiltAng);
    pSolar = vec3(pSolar.x, pSolar.y * ct - pSolar.z * st, pSolar.y * st + pSolar.z * ct);

    vec3 pos = p1 * wGlobe + pPieces * wPieces + pSolar * wSolar;

    // Initial mount emergence from center (uIntro: 0 -> 1 once on load)
    float introEase = smoothstep(0.0, 1.0, uIntro);
    float particleDelay = clamp((introEase - aSeed.x * 0.35) / 0.65, 0.0, 1.0);
    pos *= mix(0.02, 1.0, smoothstep(0.0, 1.0, particleDelay));

    // Color choreography
    vec3 cyanCore = vec3(0.0, 0.88, 0.92);
    vec3 electricBlue = vec3(0.10, 0.48, 1.0);
    vec3 pureWhite = vec3(0.95, 0.98, 1.0);
    vec3 sunGold = vec3(1.0, 0.55, 0.18);
    vec3 orbitSilver = vec3(0.62, 0.70, 0.82);

    vec3 cGlobe = mix(electricBlue, cyanCore, 0.55 + 0.45 * sin(aPosStage1.y * 1.8 + uTime));
    vec3 cPieces = mix(pureWhite, vec3(0.72, 0.92, 1.0), aSeed.z * 0.38);

    // Distinct planet colors encoded in fractional part of role (2.0, 2.1, 2.2, 2.3, 2.4, 2.5)
    vec3 cSolar = sunGold;
    if (role >= 0.5 && role < 1.5) {
      cSolar = orbitSilver;
    } else if (role >= 1.5) {
      float pIdx = floor((role - 2.0) * 10.0 + 0.5);
      if (pIdx < 0.5) cSolar = vec3(0.84, 0.65, 0.48);       // Mercury/Venus
      else if (pIdx < 1.5) cSolar = vec3(0.24, 0.80, 1.0);  // Earth
      else if (pIdx < 2.5) cSolar = vec3(1.0, 0.48, 0.30);  // Mars
      else if (pIdx < 3.5) cSolar = vec3(0.96, 0.72, 0.42); // Jupiter
      else if (pIdx < 4.5) cSolar = vec3(0.92, 0.82, 0.58); // Saturn
      else cSolar = vec3(0.54, 0.91, 1.0);                  // Uranus/Neptune
    }

    vColor = cGlobe * wGlobe + cPieces * wPieces + cSolar * wSolar;

    float baseSize = mix(14.0, 22.0, aSeed.z);
    float stageSizeBoost = 1.0 * wGlobe + 1.2 * wPieces + (role >= 1.5 ? 1.45 : role < 0.5 ? 1.25 : 0.75) * wSolar;
    float alphaBase = 0.72 * wGlobe + 0.92 * wPieces + (role >= 0.5 && role < 1.5 ? 0.48 : 0.95) * wSolar;

    vAlpha = alphaBase * smoothstep(0.0, 0.15, particleDelay);
    vHotCore = wPieces * 0.35 + (role < 0.5 ? 0.35 : 0.15) * wSolar + wGlobe * 0.15;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = clamp((baseSize * stageSizeBoost * uPixelRatio * uPointScale) / max(1.0, -mvPosition.z), 1.0, 22.0);
  }
`;

const PARTICLE_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vHotCore;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float dist = length(uv);
    if (dist > 0.5) discard;

    // Multi-layered radial Gaussian bloom for soft cinematic glow + crisp core
    float core = exp(-dist * dist * 28.0);
    float halo = exp(-dist * dist * 7.5) * 0.55;
    float intensity = core + halo;

    vec3 finalColor = mix(vColor, vec3(1.0), core * (0.42 + vHotCore));
    gl_FragColor = vec4(finalColor * intensity, intensity * vAlpha);
  }
`;

const WIREFRAME_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  varying vec3 vPos;

  void main() {
    vPos = position;
    float pulse = 1.0 + sin(uTime * 2.2 + position.y * 2.0) * 0.008;
    vec3 pos = position * pulse;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const WIREFRAME_FRAGMENT_SHADER = /* glsl */ `
  uniform float uWireAlpha;
  uniform float uTime;
  varying vec3 vPos;

  void main() {
    if (uWireAlpha <= 0.005) discard;
    float polarGlow = smoothstep(1.1, 2.15, abs(vPos.y));
    float scan = 0.82 + 0.18 * sin(vPos.y * 3.5 - uTime * 2.5);
    vec3 cyan = vec3(0.05, 0.88, 0.92);
    vec3 electricBlue = vec3(0.12, 0.52, 1.0);
    vec3 col = mix(electricBlue, cyan, 0.55 + 0.45 * polarGlow);
    col = mix(col, vec3(0.85, 0.98, 1.0), polarGlow * 0.35);
    gl_FragColor = vec4(col * scan, uWireAlpha * (0.45 + polarGlow * 0.35));
  }
`;

const AURA_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const AURA_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uAuraColor;
  uniform float uAuraAlpha;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    float rim = 1.0 - max(0.0, dot(normalize(vNormal), normalize(vViewDir)));
    float glow = pow(rim, 3.2) * uAuraAlpha;
    gl_FragColor = vec4(uAuraColor, glow);
  }
`;

// ============================================================================
// SCENE COMPONENT
// ============================================================================

function ParticleLogoScene({
  cycleDuration = DEFAULT_CYCLE_SECONDS,
  interactive = true,
  compact = false,
}) {
  const groupRef = useRef(null);
  const pointsMatRef = useRef(null);
  const wireMatRef = useRef(null);
  const auraMatRef = useRef(null);
  const { size, gl, pointer } = useThree();
  const isMobile = size.width < 640;
  const particleCount = compact ? 1400 : isMobile ? 6000 : 12000;

  const introRef = useRef(0);
  const startTimeRef = useRef(null);

  // Build deterministic buffers once per particleCount
  const { particleGeo, wireframeGeo } = useMemo(() => {
    const pGeo = new THREE.BufferGeometry();
    const pos1 = buildStage1WireframePositions(particleCount, SPHERE_RADIUS);
    const pos2 = buildStage2FluidPositions(particleCount, SPHERE_RADIUS);
    const pos3 = buildStage3DenseCloudPositions(particleCount, SPHERE_RADIUS);
    const { positions: pos4, waveMeta } = buildStage4WaveformPositions(particleCount);
    const seeds = buildParticleSeeds(particleCount);

    pGeo.setAttribute("position", new THREE.BufferAttribute(pos1, 3));
    pGeo.setAttribute("aPosStage1", new THREE.BufferAttribute(pos1, 3));
    pGeo.setAttribute("aPosStage2", new THREE.BufferAttribute(pos2, 3));
    pGeo.setAttribute("aPosStage3", new THREE.BufferAttribute(pos3, 3));
    pGeo.setAttribute("aPosStage4", new THREE.BufferAttribute(pos4, 3));
    pGeo.setAttribute("aWaveMeta", new THREE.BufferAttribute(waveMeta, 4));
    pGeo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 3));

    const wGeo = new THREE.BufferGeometry();
    const wireVerts = buildWireframeLineSegments(SPHERE_RADIUS);
    wGeo.setAttribute("position", new THREE.BufferAttribute(wireVerts, 3));

    return { particleGeo: pGeo, wireframeGeo: wGeo };
  }, [particleCount]);

  // Cleanup GPU buffers on unmount
  useEffect(() => {
    return () => {
      particleGeo.dispose();
      wireframeGeo.dispose();
    };
  }, [particleGeo, wireframeGeo]);

  const particleUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uCycle: { value: 0 },
      uIntro: { value: 0 },
      uPixelRatio: { value: Math.min(gl.getPixelRatio(), 2) },
      uPointScale: { value: compact ? 0.34 : 1.0 },
    }),
    [gl, compact]
  );

  const wireframeUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uWireAlpha: { value: 1 },
    }),
    []
  );

  const auraUniforms = useMemo(
    () => ({
      uAuraColor: { value: new THREE.Color("#00dccb") },
      uAuraAlpha: { value: 0.42 },
    }),
    []
  );

  const colorCyan = useMemo(() => new THREE.Color("#00dccb"), []);
  const colorBlue = useMemo(() => new THREE.Color("#1f6fff"), []);
  const colorWhite = useMemo(() => new THREE.Color("#e8f4ff"), []);
  const colorOrange = useMemo(() => new THREE.Color("#ff7138"), []);

  useFrame((state) => {
    const elapsed = state.clock.getElapsedTime();
    if (startTimeRef.current === null) {
      startTimeRef.current = elapsed;
    }
    const localTime = elapsed - startTimeRef.current;

    // One-time smooth emergence on mount (1.4s)
    if (introRef.current < 1) {
      introRef.current = Math.min(1, localTime / 1.4);
    }

    // Periodic cycle uCycle in [0, 1)
    const uCycle = (localTime % cycleDuration) / cycleDuration;

    if (pointsMatRef.current) {
      pointsMatRef.current.uniforms.uTime.value = localTime;
      pointsMatRef.current.uniforms.uCycle.value = uCycle;
      pointsMatRef.current.uniforms.uIntro.value = introRef.current;
      pointsMatRef.current.uniforms.uPixelRatio.value = Math.min(gl.getPixelRatio(), 2);
      pointsMatRef.current.uniforms.uPointScale.value = compact ? 0.34 : 1.0;
    }

    // Wireframe visibility: strong in Blue Globe (0..0.21 & 0.84..1.0)
    const fadeOut = 1 - THREE.MathUtils.smoothstep(uCycle, 0.19, 0.27);
    const fadeIn = THREE.MathUtils.smoothstep(uCycle, 0.80, 0.90);
    const wireAlpha = Math.max(fadeOut, fadeIn) * THREE.MathUtils.smoothstep(introRef.current, 0.25, 1.0);

    if (wireMatRef.current) {
      wireMatRef.current.uniforms.uTime.value = localTime;
      wireMatRef.current.uniforms.uWireAlpha.value = wireAlpha;
    }

    // Atmospheric halo color & intensity synchronized with Globe -> Fast Burst -> Solar -> Fast Burst -> Globe
    const wPieces1 =
      THREE.MathUtils.smoothstep(uCycle, 0.20, 0.28) *
      (1 - THREE.MathUtils.smoothstep(uCycle, 0.28, 0.37));
    const wSolar =
      THREE.MathUtils.smoothstep(uCycle, 0.28, 0.38) *
      (1 - THREE.MathUtils.smoothstep(uCycle, 0.66, 0.75));
    const wPieces2 =
      THREE.MathUtils.smoothstep(uCycle, 0.66, 0.75) *
      (1 - THREE.MathUtils.smoothstep(uCycle, 0.75, 0.85));
    const wPieces = Math.min(1, wPieces1 + wPieces2);
    const wGlobe = Math.max(0, 1 - (wPieces + wSolar));

    if (auraMatRef.current) {
      const auraCol = auraMatRef.current.uniforms.uAuraColor.value;
      auraCol.setRGB(0, 0, 0);
      auraCol.addScaledVector(colorCyan, wGlobe);
      auraCol.addScaledVector(colorWhite, wPieces);
      auraCol.addScaledVector(colorOrange, wSolar);

      auraMatRef.current.uniforms.uAuraAlpha.value =
        (0.46 * wGlobe + 0.32 * wPieces + 0.22 * wSolar) * introRef.current;
    }

    // Periodic 3D rotation: completes exact 2*PI per cycle so uCycle 1.0 -> 0.0 is seamless
    if (groupRef.current) {
      const rotY = uCycle * Math.PI * 2;
      const tiltX = Math.sin(uCycle * Math.PI * 2) * 0.12 * (1 - wSolar);
      const pointerX = interactive ? pointer.x * 0.14 : 0;
      const pointerY = interactive ? pointer.y * 0.1 : 0;

      groupRef.current.rotation.y = rotY + pointerX;
      groupRef.current.rotation.x = tiltX - pointerY;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Atmospheric Halo Sphere */}
      <mesh renderOrder={0}>
        <sphereGeometry args={[SPHERE_RADIUS * 1.18, 48, 32]} />
        <shaderMaterial
          ref={auraMatRef}
          vertexShader={AURA_VERTEX_SHADER}
          fragmentShader={AURA_FRAGMENT_SHADER}
          uniforms={auraUniforms}
          transparent
          depthWrite={false}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Stage 01 / 05 Glowing Cyan Wireframe Sphere */}
      <lineSegments geometry={wireframeGeo} renderOrder={1}>
        <shaderMaterial
          ref={wireMatRef}
          vertexShader={WIREFRAME_VERTEX_SHADER}
          fragmentShader={WIREFRAME_FRAGMENT_SHADER}
          uniforms={wireframeUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </lineSegments>

      {/* Persistent Morphing Particle System (Stages 01 -> 05) */}
      <points geometry={particleGeo} renderOrder={2}>
        <shaderMaterial
          ref={pointsMatRef}
          vertexShader={PARTICLE_VERTEX_SHADER}
          fragmentShader={PARTICLE_FRAGMENT_SHADER}
          uniforms={particleUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}

// ============================================================================
// PUBLIC COMPONENT
// ============================================================================

export default function AstroxParticleLogo({
  className = "",
  style = {},
  cycleDuration = DEFAULT_CYCLE_SECONDS,
  interactive = true,
  compact = false,
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => setMounted(true));
    return () => window.cancelAnimationFrame(id);
  }, []);

  return (
    <div
      className={className}
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        background: "#000000",
        overflow: "hidden",
        ...style,
      }}
      aria-label="ASTROX kinetic particle identity animation"
    >
      {mounted && (
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 0, compact ? 5.6 : 6.8], fov: 42, near: 0.1, far: 50 }}
          gl={{
            antialias: true,
            alpha: false,
            powerPreference: "high-performance",
          }}
          style={{ width: "100%", height: "100%", display: "block", background: "#000000" }}
        >
          <color attach="background" args={["#000000"]} />
          <ParticleLogoScene
            cycleDuration={cycleDuration}
            interactive={interactive}
            compact={compact}
          />
        </Canvas>
      )}
    </div>
  );
}
