"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getPlanetTexture } from "@/lib/astronomy/proceduralTextures";
import MiniThreeCanvas from "./MiniThreeCanvas";

function MagnetosphereScene({ kpLevel = 3 }) {
  const earthRef = useRef();
  const auroraNorthRef = useRef();
  const auroraSouthRef = useRef();
  const windRef = useRef();

  const earthTex = useMemo(() => getPlanetTexture("earth"), []);

  const fieldLines = useMemo(() => {
    const lines = [];
    const azimuths = 8;
    for (let a = 0; a < azimuths; a += 1) {
      const phi = (a / azimuths) * Math.PI * 2;
      const pts = [];
      for (let t = -1.15; t <= 1.15; t += 0.08) {
        const lat = t;
        const L = 4.2;
        const r = L * Math.cos(lat) * Math.cos(lat);
        const x = r * Math.cos(lat) * Math.cos(phi);
        const y = r * Math.sin(lat);
        const z = r * Math.cos(lat) * Math.sin(phi);
        pts.push(new THREE.Vector3(x, y, z));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({
        color: "#00dccb",
        transparent: true,
        opacity: 0.34,
      });
      lines.push(new THREE.Line(geo, mat));
    }
    return lines;
  }, []);

  const windGeo = useMemo(() => {
    const count = 260;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      pos[i * 3] = -14 + ((i * 53) % 280) / 10;
      pos[i * 3 + 1] = (((i * 97) % 100) / 100 - 0.5) * 7.5;
      pos[i * 3 + 2] = (((i * 137) % 100) / 100 - 0.5) * 7.5;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);

  useEffect(() => {
    return () => {
      fieldLines.forEach((l) => {
        l.geometry.dispose();
        l.material.dispose();
      });
      windGeo.dispose();
    };
  }, [fieldLines, windGeo]);

  // Higher Kp expands the polar aurora oval toward lower latitudes
  const auroraScale = 0.72 + (kpLevel / 9) * 0.55;
  const auroraColor = kpLevel >= 6 ? "#ff7138" : "#38dccb";

  useFrame((_, delta) => {
    if (earthRef.current) {
      earthRef.current.rotation.y += delta * 0.16;
    }
    if (windRef.current) {
      const attr = windRef.current.geometry.attributes.position;
      const speed = 3.5 + kpLevel * 0.7;
      for (let i = 0; i < attr.count; i += 1) {
        let x = attr.getX(i) + delta * speed;
        if (x > 14) x = -14;
        attr.setX(i, x);
      }
      attr.needsUpdate = true;
    }
    if (auroraNorthRef.current && auroraSouthRef.current) {
      auroraNorthRef.current.rotation.z += delta * 0.5;
      auroraSouthRef.current.rotation.z -= delta * 0.5;
    }
  });

  return (
    <group>
      {/* Earth Globe */}
      <mesh ref={earthRef}>
        <sphereGeometry args={[2.0, 48, 48]} />
        <meshStandardMaterial map={earthTex} roughness={0.7} />
      </mesh>

      {/* Magnetospheric Dipole Field Lines */}
      {fieldLines.map((line, i) => (
        <primitive key={i} object={line} />
      ))}

      {/* North & South Aurora Ovals */}
      <mesh
        ref={auroraNorthRef}
        position={[0, 1.72, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[auroraScale, auroraScale, 1]}
      >
        <ringGeometry args={[0.72, 0.94, 48]} />
        <meshBasicMaterial color={auroraColor} transparent opacity={0.8} side={THREE.DoubleSide} />
      </mesh>

      <mesh
        ref={auroraSouthRef}
        position={[0, -1.72, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[auroraScale, auroraScale, 1]}
      >
        <ringGeometry args={[0.72, 0.94, 48]} />
        <meshBasicMaterial color={auroraColor} transparent opacity={0.8} side={THREE.DoubleSide} />
      </mesh>

      {/* Incoming Solar Wind Particles */}
      <points ref={windRef} geometry={windGeo}>
        <pointsMaterial color="#ff9c6e" size={0.09} transparent opacity={0.55} />
      </points>
    </group>
  );
}

export default function EarthMagnetosphere3DViewer({ kpLevel }) {
  return (
    <MiniThreeCanvas
      title="3D EARTH MAGNETOSPHERE & AURORA OVAL SIMULATOR"
      badge={`SIMULATED Kp ${kpLevel}`}
      height={340}
      cameraPosition={[0, 3.8, 10.5]}
    >
      <MagnetosphereScene kpLevel={kpLevel} />
    </MiniThreeCanvas>
  );
}
