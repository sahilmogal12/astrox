"use client";

import { useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import HudLabelSprite from "./HudLabelSprite";

const SUN_VERTEX = `
  varying vec2 vUv;
  varying vec3 vObjPos;
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec3 vWorldNormal;
  void main() {
    vUv = uv;
    vObjPos = normalize(position);
    vNormal = normalize(normalMatrix * normal);
    vPosition = position;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SUN_FRAGMENT = `
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vObjPos;
  varying vec3 vNormal;
  varying vec3 vPosition;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = p * 2.05 + vec3(0.13, 0.27, 0.19);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 p = normalize(vPosition) * 3.8;
    float n1 = fbm(p + vec3(uTime * 0.08, -uTime * 0.05, uTime * 0.06));
    float n2 = fbm(p * 2.4 - vec3(uTime * 0.11, uTime * 0.07, 0.0));
    float granules = noise(p * 11.0 + vec3(uTime * 0.18, 0.0, -uTime * 0.14));
    float sunspotField = fbm(p * 1.45 + vec3(0.0, uTime * 0.02, 0.0));
    float sunspot = smoothstep(0.24, 0.16, sunspotField) * (1.0 - smoothstep(0.65, 0.9, abs(normalize(vPosition).y)));

    float plasma = clamp(n1 * 0.55 + n2 * 0.35 + granules * 0.18, 0.0, 1.0);

    vec3 umbra = vec3(0.26, 0.06, 0.02);
    vec3 deepRed = vec3(0.78, 0.21, 0.11);
    vec3 solarOrange = vec3(1.0, 0.48, 0.18);
    vec3 brightGold = vec3(1.0, 0.88, 0.56);
    vec3 hotCore = vec3(1.0, 0.98, 0.90);

    vec3 plasmaTint = mix(deepRed, solarOrange, smoothstep(0.22, 0.55, plasma));
    plasmaTint = mix(plasmaTint, brightGold, smoothstep(0.52, 0.78, plasma));
    plasmaTint = mix(plasmaTint, hotCore, smoothstep(0.78, 0.96, plasma));
    plasmaTint = mix(plasmaTint, umbra, sunspot * 0.72);

    // Luminous solar plasma interior (unmistakably a fiery glowing star)
    vec3 col = plasmaTint * 0.78;

    // 24 x 12 spherical latitude & longitude solar-amber wireframe graticule
    float latCos = max(0.18, sqrt(max(0.0, 1.0 - vObjPos.y * vObjPos.y)));
    float lonDist = abs(fract(vUv.x * 24.0) - 0.5) * latCos;
    float latDist = abs(fract(vUv.y * 12.0) - 0.5);

    float lonLine = smoothstep(0.028, 0.006, lonDist);
    float latLine = smoothstep(0.032, 0.008, latDist);
    float gridCore = max(lonLine, latLine);
    float gridGlow = max(smoothstep(0.08, 0.0, lonDist), smoothstep(0.09, 0.0, latDist)) * 0.25;

    vec3 wireAmber = vec3(1.0, 0.45, 0.12);
    col += wireAmber * (gridCore * 0.55 + gridGlow);

    // Bright white-gold animated solar-plasma contour filaments
    float contour = smoothstep(0.06, 0.012, abs(fract(plasma * 4.0) - 0.5));
    col += mix(brightGold, hotCore, 0.55) * contour * 0.65;

    // Limb darkening + bright golden corona rim
    float viewDot = max(dot(normalize(vNormal), vec3(0.0, 0.0, 1.0)), 0.0);
    float limb = pow(viewDot, 0.42);
    col *= (0.76 + 0.36 * limb);
    float rim = pow(1.0 - viewDot, 3.0);
    col += mix(solarOrange, brightGold, 0.5) * rim * 0.85;

    gl_FragColor = vec4(col, 1.0);
  }
`;

const CORONA_VERTEX = `
  varying vec3 vNormal;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const CORONA_FRAGMENT = `
  uniform vec3 uColor;
  uniform float uIntensity;
  varying vec3 vNormal;
  void main() {
    float viewDot = max(dot(normalize(vNormal), vec3(0.0, 0.0, 1.0)), 0.0);
    float glow = pow(1.0 - viewDot, 4.2) * pow(viewDot, 0.45) * 4.5 * uIntensity;
    gl_FragColor = vec4(uColor, clamp(glow, 0.0, 0.85));
  }
`;

function createSolarHaloTexture() {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 128);
  grad.addColorStop(0, "rgba(255, 225, 165, 0.92)");
  grad.addColorStop(0.28, "rgba(255, 130, 52, 0.52)");
  grad.addColorStop(0.6, "rgba(255, 85, 28, 0.16)");
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export default function SunMesh({
  body,
  mode = "visual",
  isSelected,
  showLabels,
  onSelect,
}) {
  const meshRef = useRef();
  const sunMatRef = useRef();
  const [hovered, setHovered] = useState(false);

  const radius = mode === "scientific" ? body.scientificRadius : body.visualRadius;
  const haloTexture = useMemo(() => createSolarHaloTexture(), []);

  const sunUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
    }),
    []
  );

  const coronaUniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color("#ff7138") },
      uIntensity: { value: 0.9 },
    }),
    []
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (sunMatRef.current) {
      sunMatRef.current.uniforms.uTime.value = t;
    }
    if (meshRef.current) {
      meshRef.current.rotation.y = t * 0.04;
    }
  });

  return (
    <group position={[0, 0, 0]}>
      {/* Central Heliocentric Light Source */}
      <pointLight
        position={[0, 0, 0]}
        intensity={3.4}
        distance={500}
        decay={0.05}
        color="#fff0d8"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0005}
      />

      {/* Soft Radial Volumetric Solar Halo Sprite */}
      {haloTexture && (
        <sprite scale={[radius * 4.6, radius * 4.6, 1]} raycast={() => null}>
          <spriteMaterial
            map={haloTexture}
            transparent
            opacity={0.85}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </sprite>
      )}

      {/* Photosphere Mesh */}
      <mesh
        ref={meshRef}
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
        <sphereGeometry args={[radius, 64, 64]} />
        <shaderMaterial
          ref={sunMatRef}
          vertexShader={SUN_VERTEX}
          fragmentShader={SUN_FRAGMENT}
          uniforms={sunUniforms}
        />
      </mesh>

      {/* Inner Corona Fresnel Glow */}
      <mesh scale={[1.18, 1.18, 1.18]} raycast={() => null}>
        <sphereGeometry args={[radius, 48, 48]} />
        <shaderMaterial
          vertexShader={CORONA_VERTEX}
          fragmentShader={CORONA_FRAGMENT}
          uniforms={coronaUniforms}
          transparent
          blending={THREE.AdditiveBlending}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {/* Outer Diffuse Corona Halo */}
      <mesh scale={[1.48, 1.48, 1.48]} raycast={() => null}>
        <sphereGeometry args={[radius, 32, 32]} />
        <meshBasicMaterial
          color="#ff7138"
          transparent
          opacity={0.075}
          blending={THREE.AdditiveBlending}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {/* Selection / Hover HUD Ring */}
      {(isSelected || hovered) && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
          <ringGeometry args={[radius * 1.32, radius * 1.38, 64]} />
          <meshBasicMaterial
            color={isSelected ? "#00dccb" : "#ff7138"}
            transparent
            opacity={0.85}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {/* Label */}
      {showLabels && (
        <HudLabelSprite
          position={[0, radius + 0.9, 0]}
          code="SOL-00 //"
          label="SUN"
          isSelected={isSelected}
          isHovered={hovered}
          isSun
        />
      )}
    </group>
  );
}
