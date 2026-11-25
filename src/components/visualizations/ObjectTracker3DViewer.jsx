"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import MiniThreeCanvas from "./MiniThreeCanvas";

function buildEllipsePoints(a, e, inclDeg, scale = 5.2, segments = 160) {
  const inc = THREE.MathUtils.degToRad(inclDeg);
  const clampedA = Math.min(a, 4.5); // compress long-period comets cleanly in viewer
  const b = clampedA * Math.sqrt(Math.max(0.05, 1 - e * e));
  const c = clampedA * e;
  const pts = [];
  for (let s = 0; s <= segments; s += 1) {
    const theta = (s / segments) * Math.PI * 2;
    const x = (clampedA * Math.cos(theta) - c) * scale;
    const zPlane = b * Math.sin(theta) * scale;
    const y = zPlane * Math.sin(inc);
    const z = zPlane * Math.cos(inc);
    pts.push(new THREE.Vector3(x, y, z));
  }
  return pts;
}

function AsteroidOrbitScene({ selectedObject, phaseOffset }) {
  const earthRef = useRef();
  const objectRef = useRef();

  const { earthLine, objLine, earthPts, objPts } = useMemo(() => {
    const ePts = buildEllipsePoints(1.0, 0.0167, 0);
    const oPts = buildEllipsePoints(
      selectedObject.a,
      Math.min(selectedObject.e, 0.92),
      selectedObject.i
    );
    const eGeo = new THREE.BufferGeometry().setFromPoints(ePts);
    const oGeo = new THREE.BufferGeometry().setFromPoints(oPts);
    const eMat = new THREE.LineBasicMaterial({ color: "#00dccb", transparent: true, opacity: 0.65 });
    const oMat = new THREE.LineBasicMaterial({ color: "#ff7138", transparent: true, opacity: 0.9 });
    return {
      earthLine: new THREE.Line(eGeo, eMat),
      objLine: new THREE.Line(oGeo, oMat),
      earthPts: ePts,
      objPts: oPts,
    };
  }, [selectedObject]);

  useEffect(() => {
    return () => {
      earthLine.geometry.dispose();
      earthLine.material.dispose();
      objLine.geometry.dispose();
      objLine.material.dispose();
    };
  }, [earthLine, objLine]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime() * 0.14 + phaseOffset;
    const eIdx = Math.floor(((t % 1) + 1) % 1 * (earthPts.length - 1));
    const oRate = 1 / Math.max(0.5, Math.min(selectedObject.periodYears, 6));
    const oIdx = Math.floor((((t * oRate) % 1) + 1) % 1 * (objPts.length - 1));

    if (earthRef.current && earthPts[eIdx]) {
      earthRef.current.position.copy(earthPts[eIdx]);
    }
    if (objectRef.current && objPts[oIdx]) {
      objectRef.current.position.copy(objPts[oIdx]);
    }
  });

  return (
    <group>
      {/* Sun */}
      <mesh>
        <sphereGeometry args={[0.75, 32, 32]} />
        <meshBasicMaterial color="#ff8a3d" />
      </mesh>
      <primitive object={earthLine} />
      <primitive object={objLine} />

      {/* Earth */}
      <mesh ref={earthRef}>
        <sphereGeometry args={[0.26, 24, 24]} />
        <meshStandardMaterial color="#3e8ede" emissive="#00dccb" emissiveIntensity={0.35} />
      </mesh>

      {/* Target Asteroid / Comet */}
      <mesh ref={objectRef}>
        <dodecahedronGeometry args={[0.24, 0]} />
        <meshStandardMaterial color="#ff7138" emissive="#c83b30" emissiveIntensity={0.45} />
      </mesh>
    </group>
  );
}

export default function ObjectTracker3DViewer({ selectedObject, phaseOffset = 0 }) {
  return (
    <MiniThreeCanvas
      title={`ORBITAL INTERSECTION VIEW // ${selectedObject.designation}`}
      badge="SIMULATED KEPLERIAN VIEW"
      height={340}
      cameraPosition={[0, 11, 17]}
    >
      <AsteroidOrbitScene selectedObject={selectedObject} phaseOffset={phaseOffset} />
    </MiniThreeCanvas>
  );
}
