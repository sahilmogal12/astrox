"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { buildOrbitCurvePoints } from "@/lib/astronomy/orbitalMechanics";

export default function OrbitPath({
  body,
  epochDate,
  mode,
  isSelected,
  visible,
}) {
  const lineObject = useMemo(() => {
    if (!body?.elements) return null;
    const pts = buildOrbitCurvePoints(body.elements, epochDate, mode, 320);
    const vectors = pts.map(([x, y, z]) => new THREE.Vector3(x, y, z));
    const geometry = new THREE.BufferGeometry().setFromPoints(vectors);
    const material = new THREE.LineBasicMaterial({
      color: isSelected ? "#00dccb" : body.accentHex || "#a66a38",
      transparent: true,
      opacity: isSelected ? 0.78 : 0.24,
      depthWrite: false,
    });
    return new THREE.Line(geometry, material);
  }, [body, epochDate, mode, isSelected]);

  useEffect(() => {
    return () => {
      if (lineObject) {
        lineObject.geometry.dispose();
        lineObject.material.dispose();
      }
    };
  }, [lineObject]);

  if (!visible || !lineObject) return null;

  return <primitive object={lineObject} />;
}
