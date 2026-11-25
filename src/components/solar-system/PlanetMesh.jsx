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
  const bumpTexture = useMemo(
    () =>
      body.id === "mercury" || body.id === "mars"
        ? getNasaTexture(texturePath, false)
        : null,
    [body.id, texturePath]
  );
  const earthNormalTexture = useMemo(
    () => (isEarth ? getNasaTexture("/textures/earth_normal_2048.jpg", false) : null),
    [isEarth]
  );
  const earthSpecularTexture = useMemo(
    () => (isEarth ? getNasaTexture("/textures/earth_specular_2048.jpg", false) : null),
    [isEarth]
  );
  const earthCloudsTexture = useMemo(
    () => (isEarth ? getNasaTexture("/textures/earth_clouds_1024.png", true) : null),
    [isEarth]
  );
  const moonTexture = useMemo(
    () => (isEarth ? getNasaTexture("/textures/moon_1024.jpg", true) : null),
    [isEarth]
  );
  const moonBumpTexture = useMemo(
    () => (isEarth ? getNasaTexture("/textures/moon_1024.jpg", false) : null),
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
    venus: "#f2c97d",
    earth: "#4da6ff",
    mars: "#e07850",
    jupiter: "#f5d29b",
    saturn: "#ead6a8",
    uranus: "#7ee8f0",
    neptune: "#4b86ff",
  };
  const atmoHex = atmoColorMap[body.id] || null;

  const atmoUniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(atmoHex || "#00dccb") },
    }),
    [atmoHex]
  );

  const axialTiltRad = THREE.MathUtils.degToRad(body.axialTiltDeg || 0);
  const moonOrbitRadius = radius * (mode === "scientific" ? 2.5 : 2.35);
  const moonRadius = radius * 0.2727;
  const moonInclinationRad = THREE.MathUtils.degToRad(5.145);
  const spinDirection = body.rotationPeriodHours < 0 ? -1 : 1;
  // Normalize visual rotation rate so fast gas giants visibly spin faster than Venus
  const baseSpinRate =
    (24 / Math.max(8, Math.abs(body.rotationPeriodHours || 24))) * 0.45;

  useFrame((_, delta) => {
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
          {isEarth ? (
            <meshPhongMaterial
              map={surfaceTexture}
              normalMap={earthNormalTexture}
              normalScale={new THREE.Vector2(0.85, 0.85)}
              specularMap={earthSpecularTexture}
              specular={new THREE.Color("#4f7ca8")}
              shininess={20}
            />
          ) : (
            <meshStandardMaterial
              map={surfaceTexture}
              bumpMap={bumpTexture}
              bumpScale={body.id === "mercury" ? 0.032 : body.id === "mars" ? 0.028 : 0.0}
              color={surfaceTexture ? "#ffffff" : body.colorHex}
              roughness={body.id === "mercury" || body.id === "mars" ? 0.9 : 0.82}
              metalness={body.id === "mercury" ? 0.1 : 0.02}
            />
          )}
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
              <sphereGeometry args={[moonRadius, 28, 28]} />
              <meshStandardMaterial
                map={moonTexture}
                bumpMap={moonBumpTexture}
                bumpScale={0.018}
                color="#d8dce3"
                roughness={0.92}
                metalness={0.02}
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
