"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import HudLabelSprite from "./HudLabelSprite";
import {
  computeHeliocentricState,
  mapAUtoScenePosition,
} from "@/lib/astronomy/orbitalMechanics";
import { getRingTexture } from "@/lib/astronomy/proceduralTextures";

const HOLO_PLANET_VERTEX = `
  varying vec2 vUv;
  varying vec3 vObjPos;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  void main() {
    vUv = uv;
    vObjPos = normalize(position);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const HOLO_PLANET_FRAGMENT = `
  uniform sampler2D uMap;
  uniform vec3 uRimColor;
  uniform vec3 uHotColor;
  uniform vec3 uWireColor;
  uniform float uTime;

  varying vec2 vUv;
  varying vec3 vObjPos;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  void main() {
    float eps = 0.0018;
    vec3 c  = texture2D(uMap, vUv).rgb;
    vec3 cL = texture2D(uMap, vUv - vec2(eps, 0.0)).rgb;
    vec3 cR = texture2D(uMap, vUv + vec2(eps, 0.0)).rgb;
    vec3 cD = texture2D(uMap, vUv - vec2(0.0, eps)).rgb;
    vec3 cU = texture2D(uMap, vUv + vec2(0.0, eps)).rgb;

    // Sharp vector contour detection (coastlines, craters, cloud bands)
    float gx = length(cR - cL);
    float gy = length(cU - cD);
    float edgeMag = sqrt(gx * gx + gy * gy);
    float contour = smoothstep(0.055, 0.22, edgeMag);

    // Spherical latitude & longitude graticule lines (24 meridians x 12 parallels)
    float latCos = max(0.18, sqrt(max(0.0, 1.0 - vObjPos.y * vObjPos.y)));
    float lonDist = abs(fract(vUv.x * 24.0) - 0.5) * latCos;
    float latDist = abs(fract(vUv.y * 12.0) - 0.5);

    float lonLine = smoothstep(0.032, 0.006, lonDist);
    float latLine = smoothstep(0.038, 0.008, latDist);
    float gridCore = max(lonLine, latLine);
    float gridGlow = max(smoothstep(0.09, 0.0, lonDist), smoothstep(0.10, 0.0, latDist)) * 0.38;

    // Sunlit side slightly brighter while keeping full wireframe globe readable
    vec3 sunDir = normalize(-vWorldPos + vec3(0.0001));
    float sunDot = dot(normalize(vWorldNormal), sunDir);
    float dayLight = 0.52 + 0.58 * smoothstep(-0.35, 0.65, sunDot);

    // Deep dark-space globe interior
    vec3 col = vec3(0.008, 0.014, 0.035) + c * 0.06;

    // Planet-specific wireframe graticule
    col += uWireColor * (gridCore * 0.85 + gridGlow);

    // Glowing neon vector contour outlines (lime-cyan / planet accent)
    vec3 contourColor = mix(uRimColor, uHotColor, 0.28);
    col += contourColor * contour * 1.25;

    col *= dayLight;

    // Soft outer glowing atmospheric rim
    float viewDot = max(dot(normalize(vNormal), normalize(vViewDir)), 0.0);
    float rim = pow(1.0 - viewDot, 3.2);
    col += uRimColor * rim * 1.15;

    gl_FragColor = vec4(col, 1.0);
  }
`;

const STIPPLE_RING_VERTEX = `
  varying vec2 vUv;
  varying vec3 vObjPos;
  void main() {
    vUv = uv;
    vObjPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const STIPPLE_RING_FRAGMENT = `
  uniform sampler2D uMap;
  uniform vec3 uInnerColor;
  uniform vec3 uOuterColor;
  varying vec2 vUv;
  varying vec3 vObjPos;

  void main() {
    vec4 tex = texture2D(uMap, vUv);
    float radial = vUv.x;
    float ringLine = smoothstep(0.14, 0.02, abs(fract(radial * 18.0) - 0.5));
    float spoke = smoothstep(0.06, 0.01, abs(fract(atan(vObjPos.y, vObjPos.x) * 3.8197) - 0.5));
    vec3 col = mix(uInnerColor, uOuterColor, radial) * (0.35 + 0.9 * max(ringLine, spoke * 0.45));
    float alpha = tex.a * (0.25 + 0.7 * ringLine);
    if (alpha < 0.04) discard;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
  }
`;

const ATMO_VERTEX = `
  varying vec3 vNormal;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ATMO_FRAGMENT = `
  uniform vec3 uColor;
  varying vec3 vNormal;
  void main() {
    float viewDot = max(dot(normalize(vNormal), vec3(0.0, 0.0, 1.0)), 0.0);
    float intensity = pow(0.62 - viewDot, 4.0);
    gl_FragColor = vec4(uColor, clamp(intensity * 0.72, 0.0, 0.65));
  }
`;

const PLANET_TEXTURE_PATHS = {
  mercury: "/textures/2k_mercury.jpg",
  venus: "/textures/2k_venus_atmosphere.jpg",
  earth: "/textures/earth_atmos_2048.jpg",
  mars: "/textures/2k_mars.jpg",
  jupiter: "/textures/2k_jupiter.jpg",
  saturn: "/textures/2k_saturn.jpg",
  uranus: "/textures/2k_uranus.jpg",
  neptune: "/textures/2k_neptune.jpg",
};

const nasaTextureCache = new Map();
function getNasaTexture(path, isColor = true) {
  if (typeof window === "undefined") return null;
  if (nasaTextureCache.has(path)) return nasaTextureCache.get(path);
  const loader = new THREE.TextureLoader();
  const tex = loader.load(path);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 8;
  nasaTextureCache.set(path, tex);
  return tex;
}

function buildRadialRingGeometry(innerRadius, outerRadius, segments = 96) {
  const geo = new THREE.RingGeometry(innerRadius, outerRadius, segments);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const v3 = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 1) {
    v3.fromBufferAttribute(pos, i);
    const radius = v3.length();
    const u = (radius - innerRadius) / (outerRadius - innerRadius);
    uv.setXY(i, u, 0.5);
  }
  return geo;
}

export default function PlanetMesh({
  body,
  mode,
  isSelected,
  showLabels,
  simTimeMsRef,
  simSpeedRef,
  isPausedRef,
  bodyPositionsRef,
  onSelect,
}) {
  const groupRef = useRef();
  const spinRef = useRef();
  const holoMatRef = useRef();
  const moonHoloMatRef = useRef();
  const cloudRef = useRef();
  const moonRef = useRef();
  const reticleRef = useRef();
  const [hovered, setHovered] = useState(false);

  const radius = mode === "scientific" ? body.scientificRadius : body.visualRadius;
  const hitRadius = mode === "scientific" ? Math.max(radius * 3.2, 0.85) : radius * 1.35;

  const isEarth = body.id === "earth";
  const texturePath = PLANET_TEXTURE_PATHS[body.id];
  const surfaceTexture = useMemo(
    () => (texturePath ? getNasaTexture(texturePath, true) : null),
    [texturePath]
  );
  const earthCloudsTexture = useMemo(
    () => (isEarth ? getNasaTexture("/textures/earth_clouds_1024.png", true) : null),
    [isEarth]
  );
  const moonTexture = useMemo(
    () => (isEarth ? getNasaTexture("/textures/moon_1024.jpg", true) : null),
    [isEarth]
  );
  const ringTexture = useMemo(() => {
    if (body.hasRings) return getNasaTexture("/textures/2k_saturn_ring_alpha.png", true);
    if (body.hasSubtleRing) return getRingTexture(body.id);
    return null;
  }, [body.id, body.hasRings, body.hasSubtleRing]);

  const ringGeo = useMemo(() => {
    if (body.hasRings) {
      return buildRadialRingGeometry(radius * 1.32, radius * 2.38, 128);
    }
    if (body.hasSubtleRing) {
      return buildRadialRingGeometry(radius * 1.48, radius * 1.92, 96);
    }
    return null;
  }, [body.hasRings, body.hasSubtleRing, radius]);

  useEffect(() => {
    return () => {
      if (ringGeo) ringGeo.dispose();
    };
  }, [ringGeo]);

  const atmoColorMap = {
    mercury: "#5ce1e6",
    venus: "#ffd166",
    earth: "#48f59b",
    mars: "#ff7b54",
    jupiter: "#ffbe5c",
    saturn: "#ffe082",
    uranus: "#5ef2f2",
    neptune: "#4da6ff",
  };
  const hotColorMap = {
    mercury: "#8ef9ff",
    venus: "#ff9f43",
    earth: "#c8ff4d",
    mars: "#ff5733",
    jupiter: "#ff8c42",
    saturn: "#ffb347",
    uranus: "#80ffea",
    neptune: "#66d9ff",
  };
  const wireColorMap = {
    mercury: "#8ca4bf",
    venus: "#e8a848",
    earth: "#2e7bff",
    mars: "#d94e28",
    jupiter: "#e09145",
    saturn: "#d8b467",
    uranus: "#38d4d8",
    neptune: "#3468ff",
  };
  const atmoHex = atmoColorMap[body.id] || "#00e5ff";
  const hotHex = hotColorMap[body.id] || "#ff5a3c";
  const wireHex = wireColorMap[body.id] || "#2e7bff";

  const atmoUniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(atmoHex) },
    }),
    [atmoHex]
  );

  const holoUniforms = useMemo(
    () => ({
      uMap: { value: surfaceTexture },
      uRimColor: { value: new THREE.Color(atmoHex) },
      uHotColor: { value: new THREE.Color(hotHex) },
      uWireColor: { value: new THREE.Color(wireHex) },
      uTime: { value: 0 },
    }),
    [surfaceTexture, atmoHex, hotHex, wireHex]
  );

  const moonHoloUniforms = useMemo(
    () => ({
      uMap: { value: moonTexture },
      uRimColor: { value: new THREE.Color("#52e5ff") },
      uHotColor: { value: new THREE.Color("#ff8c5a") },
      uWireColor: { value: new THREE.Color("#8ea4bf") },
      uTime: { value: 0 },
    }),
    [moonTexture]
  );

  const axialTiltRad = THREE.MathUtils.degToRad(body.axialTiltDeg || 0);
  const moonOrbitRadius = radius * (mode === "scientific" ? 2.5 : 2.35);
  const moonRadius = radius * 0.2727;
  const moonInclinationRad = THREE.MathUtils.degToRad(5.145);
  const spinDirection = body.rotationPeriodHours < 0 ? -1 : 1;
  // Normalize visual rotation rate so fast gas giants visibly spin faster than Venus
  const baseSpinRate =
    (24 / Math.max(8, Math.abs(body.rotationPeriodHours || 24))) * 0.45;

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    if (holoMatRef.current) {
      holoMatRef.current.uniforms.uTime.value = t;
    }
    if (moonHoloMatRef.current) {
      moonHoloMatRef.current.uniforms.uTime.value = t;
    }
    const simDate = new Date(simTimeMsRef.current);
    const state = computeHeliocentricState(body.elements, simDate);
    const [sx, sy, sz] = mapAUtoScenePosition(state, mode);

    if (groupRef.current) {
      groupRef.current.position.set(sx, sy, sz);
    }
    if (bodyPositionsRef.current[body.id]) {
      bodyPositionsRef.current[body.id].set(sx, sy, sz);
    } else {
      bodyPositionsRef.current[body.id] = new THREE.Vector3(sx, sy, sz);
    }

    if (moonRef.current && body.id === "earth") {
      // Sidereal lunar orbital period: 27.321661 days
      const lunarPeriodMs = 27.321661 * 86400 * 1000;
      const moonAngle = ((simTimeMsRef.current / lunarPeriodMs) * Math.PI * 2) % (Math.PI * 2);
      moonRef.current.position.set(
        Math.cos(moonAngle) * moonOrbitRadius,
        0,
        -Math.sin(moonAngle) * moonOrbitRadius
      );
      // Tidally locked to Earth
      moonRef.current.rotation.y = moonAngle;
    }

    if (!isPausedRef.current && spinRef.current) {
      const speedBoost = Math.min(8, 1 + Math.log10(Math.max(1, simSpeedRef.current)) * 0.65);
      spinRef.current.rotation.y += delta * baseSpinRate * speedBoost * spinDirection;
      if (cloudRef.current) {
        cloudRef.current.rotation.y += delta * baseSpinRate * speedBoost * 1.18;
      }
    }

    if (reticleRef.current && (isSelected || hovered)) {
      reticleRef.current.rotation.z += delta * 0.55;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Invisible Larger Hitbox for Easy Selection in Scientific Mode */}
      <mesh
        onClick={(e) => {
          e.stopPropagation();
          onSelect(body.id);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = "auto";
        }}
      >
        <sphereGeometry args={[hitRadius, 16, 16]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Axial Tilt Frame */}
      <group rotation={[0, 0, axialTiltRad]}>
        <mesh ref={spinRef} castShadow receiveShadow raycast={() => null}>
          <sphereGeometry args={[radius, 64, 64]} />
          <shaderMaterial
            ref={holoMatRef}
            vertexShader={HOLO_PLANET_VERTEX}
            fragmentShader={HOLO_PLANET_FRAGMENT}
            uniforms={holoUniforms}
          />
        </mesh>

        {/* Earth Cloud Deck */}
        {body.id === "earth" && (
          <mesh ref={cloudRef} scale={[1.018, 1.018, 1.018]} raycast={() => null}>
            <sphereGeometry args={[radius, 40, 40]} />
            <meshStandardMaterial
              map={earthCloudsTexture}
              transparent
              opacity={0.78}
              depthWrite={false}
              roughness={0.9}
            />
          </mesh>
        )}

        {/* Atmospheric Limb Scattering Halo (Venus, Earth, Mars, Gas & Ice Giants) */}
        {atmoHex && (
          <mesh scale={[1.06, 1.06, 1.06]} raycast={() => null}>
            <sphereGeometry args={[radius, 40, 40]} />
            <shaderMaterial
              vertexShader={ATMO_VERTEX}
              fragmentShader={ATMO_FRAGMENT}
              uniforms={atmoUniforms}
              transparent
              blending={THREE.AdditiveBlending}
              side={THREE.BackSide}
              depthWrite={false}
            />
          </mesh>
        )}

        {/* Planetary Rings (Saturn & Uranus) */}
        {ringGeo && ringTexture && (
          <mesh
            geometry={ringGeo}
            rotation={[Math.PI / 2, 0, 0]}
            castShadow
            receiveShadow
            raycast={() => null}
          >
            <meshStandardMaterial
              map={ringTexture}
              transparent
              opacity={body.hasRings ? 0.92 : 0.55}
              side={THREE.DoubleSide}
              depthWrite={false}
              roughness={0.85}
            />
          </mesh>
        )}
      </group>

      {/* Earth's Moon (27.32-day sidereal orbit, 5.145° inclination, tidally locked) */}
      {body.id === "earth" && (
        <group rotation={[moonInclinationRad, 0, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
            <ringGeometry args={[moonOrbitRadius - 0.012, moonOrbitRadius + 0.012, 64]} />
            <meshBasicMaterial
              color="#7b8fa3"
              transparent
              opacity={0.3}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
          <group ref={moonRef}>
            <mesh castShadow receiveShadow raycast={() => null}>
              <sphereGeometry args={[moonRadius, 32, 32]} />
              <shaderMaterial
                ref={moonHoloMatRef}
                vertexShader={HOLO_PLANET_VERTEX}
                fragmentShader={HOLO_PLANET_FRAGMENT}
                uniforms={moonHoloUniforms}
              />
            </mesh>
            {showLabels && (
              <HudLabelSprite
                position={[0, moonRadius + 0.34, 0]}
                code="LUN-01"
                label="MOON"
                isSelected={false}
                isHovered={false}
              />
            )}
          </group>
        </group>
      )}

      {/* HUD Targeting Reticle */}
      {(isSelected || hovered) && (
        <mesh
          ref={reticleRef}
          rotation={[-Math.PI / 2, 0, 0]}
          raycast={() => null}
        >
          <ringGeometry args={[radius * 1.65, radius * 1.76, 48]} />
          <meshBasicMaterial
            color={isSelected ? "#00dccb" : "#ff7138"}
            transparent
            opacity={0.9}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Toggleable Spacecraft HUD Label */}
      {showLabels && (
        <HudLabelSprite
          position={[0, radius + (mode === "scientific" ? 0.55 : 0.68), 0]}
          code={body.code}
          label={body.name}
          isSelected={isSelected}
          isHovered={hovered}
        />
      )}
    </group>
  );
}
