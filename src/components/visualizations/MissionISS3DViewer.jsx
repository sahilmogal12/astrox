"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getPlanetTexture } from "@/lib/astronomy/proceduralTextures";
import MiniThreeCanvas from "./MiniThreeCanvas";

function ISSOrbitScene() {
  const earthRef = useRef();
  const craftRef = useRef();
  const earthTex = useMemo(() => getPlanetTexture("earth"), []);

  const orbitLine = useMemo(() => {
    const pts = [];
    const r = 3.1;
    const incl = THREE.MathUtils.degToRad(51.6);
    for (let s = 0; s <= 128; s += 1) {
      const th = (s / 128) * Math.PI * 2;
      const x = r * Math.cos(th);
      const zPlane = r * Math.sin(th);
      pts.push(new THREE.Vector3(x, zPlane * Math.sin(incl), zPlane * Math.cos(incl)));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({ color: "#00dccb", transparent: true, opacity: 0.75 });
    return new THREE.Line(geo, mat);
  }, []);

  useEffect(() => {
    return () => {
      orbitLine.geometry.dispose();
      orbitLine.material.dispose();
    };
  }, [orbitLine]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime() * 0.45;
    if (earthRef.current) {
      earthRef.current.rotation.y += delta * 0.1;
    }
    if (craftRef.current) {
      const r = 3.1;
      const incl = THREE.MathUtils.degToRad(51.6);
      const x = r * Math.cos(t);
      const zPlane = r * Math.sin(t);
      craftRef.current.position.set(x, zPlane * Math.sin(incl), zPlane * Math.cos(incl));
      craftRef.current.lookAt(0, 0, 0);
    }
  });

  return (
    <group>
      <mesh ref={earthRef}>
        <sphereGeometry args={[2.2, 48, 48]} />
        <meshStandardMaterial map={earthTex} roughness={0.7} />
      </mesh>

      <primitive object={orbitLine} />

      {/* 3D Spacecraft Model (Truss + Pressurized Modules + Solar Arrays) */}
      <group ref={craftRef}>
        <mesh>
          <boxGeometry args={[0.42, 0.08, 0.08]} />
          <meshStandardMaterial color="#d8dee8" metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.06, 0.06, 0.3, 12]} />
          <meshStandardMaterial color="#f2ede6" metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[-0.26, 0, 0]}>
          <boxGeometry args={[0.08, 0.42, 0.02]} />
          <meshStandardMaterial color="#ff9c6e" emissive="#a66a38" emissiveIntensity={0.4} />
        </mesh>
        <mesh position={[0.26, 0, 0]}>
          <boxGeometry args={[0.08, 0.42, 0.02]} />
          <meshStandardMaterial color="#ff9c6e" emissive="#a66a38" emissiveIntensity={0.4} />
        </mesh>
      </group>
    </group>
  );
}

export default function MissionISS3DViewer() {
  return (
    <MiniThreeCanvas
      title="3D LEO SPACECRAFT TRACKER // 51.6° INCLINED ORBIT"
      badge="SIMULATED ORBITAL MODEL"
      height={320}
      cameraPosition={[0, 3.5, 9.2]}
    >
      <ISSOrbitScene />
    </MiniThreeCanvas>
  );
}
