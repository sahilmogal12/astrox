"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import MiniThreeCanvas from "./MiniThreeCanvas";

function SolarFlareScene({ cmeSpeedKms = 750, flareActive = true }) {
  const sunRef = useRef();
  const cmeWaveRef = useRef();
  const loopRefs = useRef([]);

  const loopGeometries = useMemo(() => {
    const curves = [
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(1.85, 0.25, 0.4),
        new THREE.Vector3(2.45, 0.9, 0.6),
        new THREE.Vector3(2.05, 1.35, 0.1),
        new THREE.Vector3(1.68, 0.85, -0.35),
      ]),
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.45, -0.45, 1.25),
        new THREE.Vector3(-2.1, -0.2, 1.95),
        new THREE.Vector3(-1.6, 0.35, 1.45),
      ]),
    ];
    return curves.map((c) => new THREE.TubeGeometry(c, 32, 0.035, 8, false));
  }, []);

  useEffect(() => {
    return () => {
      loopGeometries.forEach((g) => g.dispose());
    };
  }, [loopGeometries]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (sunRef.current) {
      sunRef.current.rotation.y = t * 0.12;
    }
    if (cmeWaveRef.current) {
      const rate = (cmeSpeedKms / 800) * 0.45;
      const cycle = (t * rate) % 1;
      const scale = 1.2 + cycle * 4.4;
      cmeWaveRef.current.scale.set(scale, scale * 0.7, scale);
      cmeWaveRef.current.material.opacity = Math.max(0, (1 - cycle) * 0.55);
    }
    loopRefs.current.forEach((mesh, idx) => {
      if (mesh) {
        mesh.material.opacity = flareActive ? 0.65 + 0.3 * Math.sin(t * 3 + idx) : 0.15;
      }
    });
  });

  return (
    <group>
      {/* Sun Core */}
      <mesh ref={sunRef}>
        <sphereGeometry args={[1.95, 48, 48]} />
        <meshStandardMaterial
          color="#ff8338"
          emissive="#ff5a1f"
          emissiveIntensity={1.65}
          roughness={0.5}
        />
      </mesh>

      {/* Corona Shell */}
      <mesh scale={[1.15, 1.15, 1.15]}>
        <sphereGeometry args={[1.95, 32, 32]} />
        <meshBasicMaterial
          color="#ff7138"
          transparent
          opacity={0.18}
          blending={THREE.AdditiveBlending}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {/* Coronal Magnetic Flare Loops */}
      {loopGeometries.map((geo, idx) => (
        <mesh
          key={idx}
          geometry={geo}
          ref={(el) => {
            loopRefs.current[idx] = el;
          }}
        >
          <meshBasicMaterial color="#ffd580" transparent opacity={0.8} />
        </mesh>
      ))}

      {/* Expanding CME Shock Cone */}
      <mesh ref={cmeWaveRef} position={[1.4, 0.2, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[1.1, 1.6, 32, 1, true]} />
        <meshBasicMaterial
          color="#00dccb"
          transparent
          opacity={0.4}
          wireframe
          depthWrite={false}
        />
      </mesh>

      {/* 1 AU Reference Orbit & Earth Marker */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[7.4, 7.45, 96]} />
        <meshBasicMaterial color="#00dccb" transparent opacity={0.32} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[7.42, 0, 0]}>
        <sphereGeometry args={[0.24, 24, 24]} />
        <meshStandardMaterial color="#3e8ede" emissive="#00dccb" emissiveIntensity={0.4} />
      </mesh>
    </group>
  );
}

export default function Solar3DViewer({ cmeSpeedKms, flareActive }) {
  return (
    <MiniThreeCanvas
      title="INTERACTIVE 3D SUN // CORONAL LOOPS & CME TRAJECTORY"
      badge="SIMULATED VISUALISATION"
      height={340}
      cameraPosition={[0, 5.5, 14.5]}
    >
      <SolarFlareScene cmeSpeedKms={cmeSpeedKms} flareActive={flareActive} />
    </MiniThreeCanvas>
  );
}
