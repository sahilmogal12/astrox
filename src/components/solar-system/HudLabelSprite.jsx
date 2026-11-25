"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";

/**
 * Pure Three.js Sprite HUD label that avoids @react-three/drei <Html>
 * secondary ReactDOM roots (which trigger synchronous root unmount errors in React 19).
 */
export default function HudLabelSprite({
  position = [0, 1, 0],
  code = "",
  label = "",
  isSelected = false,
  isHovered = false,
  isSun = false,
}) {
  const { texture, aspect } = useMemo(() => {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    const dpr = 2;
    const fontSize = 11 * dpr;
    const padX = 8 * dpr;
    const padY = 5 * dpr;
    const gap = code && label ? 6 * dpr : 0;

    ctx.font = `700 ${fontSize}px "Silkscreen", "Share Tech Mono", monospace`;
    const codeWidth = code ? ctx.measureText(code).width : 0;
    const labelWidth = label ? ctx.measureText(label).width : 0;

    const totalW = Math.ceil(padX * 2 + codeWidth + gap + labelWidth);
    const totalH = Math.ceil(fontSize + padY * 2);

    canvas.width = totalW;
    canvas.height = totalH;

    // Background
    ctx.fillStyle = isSelected ? "rgba(0, 26, 26, 0.9)" : "rgba(5, 5, 5, 0.82)";
    ctx.fillRect(0, 0, totalW, totalH);

    // Border
    const borderColor = isSelected
      ? "#00dccb"
      : isHovered
      ? "#ff7138"
      : isSun
      ? "rgba(255, 113, 56, 0.55)"
      : "rgba(166, 106, 56, 0.55)";
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = dpr;
    ctx.strokeRect(dpr * 0.5, dpr * 0.5, totalW - dpr, totalH - dpr);

    // Text
    ctx.font = `700 ${fontSize}px "Silkscreen", "Share Tech Mono", monospace`;
    ctx.textBaseline = "middle";
    const midY = totalH / 2 + dpr * 0.5;

    let cursorX = padX;
    if (code) {
      ctx.fillStyle = isSelected ? "#00dccb" : isSun ? "#ff9c6e" : "#ff7138";
      ctx.fillText(code, cursorX, midY);
      cursorX += codeWidth + gap;
    }

    if (label) {
      ctx.fillStyle = isSelected ? "#00dccb" : isSun ? "#ff9c6e" : "#f2ede6";
      ctx.fillText(label, cursorX, midY);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;

    return { texture: tex, aspect: totalW / totalH };
  }, [code, label, isSelected, isHovered, isSun]);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  const spriteHeight = 0.017;

  return (
    <sprite
      position={position}
      scale={[spriteHeight * aspect, spriteHeight, 1]}
      raycast={() => null}
    >
      <spriteMaterial
        map={texture}
        transparent
        depthTest={false}
        depthWrite={false}
        sizeAttenuation={false}
      />
    </sprite>
  );
}
