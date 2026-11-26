"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

const CANVAS_W = 960;
const CANVAS_H = 540;

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 3) {
  const words = String(text || "").split(" ");
  let line = "";
  let lineCount = 0;
  let curY = y;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, curY);
      line = words[i];
      curY += lineHeight;
      lineCount += 1;
      if (lineCount >= maxLines - 1) {
        // Fit remaining words with ellipsis on final line
        let rem = words.slice(i).join(" ");
        while (rem.length > 3 && ctx.measureText(`${rem}...`).width > maxWidth) {
          rem = rem.slice(0, -1);
        }
        ctx.fillText(i < words.length - 1 ? `${rem}...` : rem, x, curY);
        return curY + lineHeight;
      }
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, curY);
    curY += lineHeight;
  }
  return curY;
}

function drawHudCanvas(canvas, body, knowledgeMode) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

  // Feathered Void-Black holographic gradient backing (keeps text legible over bright planets without a hard box)
  const bgGrad = ctx.createLinearGradient(16, 0, CANVAS_W, 0);
  bgGrad.addColorStop(0, "rgba(2, 6, 6, 0.88)");
  bgGrad.addColorStop(0.55, "rgba(2, 8, 8, 0.78)");
  bgGrad.addColorStop(0.88, "rgba(2, 6, 6, 0.42)");
  bgGrad.addColorStop(1, "rgba(2, 6, 6, 0)");

  const vFade = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  vFade.addColorStop(0, "rgba(2, 6, 6, 0)");
  vFade.addColorStop(0.08, "rgba(2, 6, 6, 1)");
  vFade.addColorStop(0.9, "rgba(2, 6, 6, 1)");
  vFade.addColorStop(1, "rgba(2, 6, 6, 0)");

  ctx.save();
  ctx.fillStyle = bgGrad;
  ctx.fillRect(16, 10, CANVAS_W - 16, CANVAS_H - 20);
  ctx.globalCompositeOperation = "destination-in";
  ctx.fillStyle = vFade;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.restore();

  // Open Burnt-Orange L-shaped Holographic Vector Rail
  ctx.save();
  ctx.strokeStyle = "#E56A35";
  ctx.lineWidth = 3.5;
  ctx.shadowColor = "rgba(229, 106, 53, 0.85)";
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(120, 18);
  ctx.lineTo(44, 18);
  ctx.lineTo(18, 44);
  ctx.lineTo(18, CANVAS_H - 36);
  ctx.stroke();

  // Glowing orange rail nodes
  ctx.fillStyle = "#E56A35";
  ctx.beginPath();
  ctx.arc(18, 96, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(18, CANVAS_H - 20, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const leftX = 58;

  // Header: Planet Dot + Code + Name + Classification
  ctx.save();
  ctx.fillStyle = body.colorHex || "#00DCCB";
  ctx.shadowColor = body.colorHex || "#00DCCB";
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.arc(leftX + 10, 58, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.font = "700 28px monospace";
  ctx.fillStyle = "#e8eeee";
  ctx.fillText(body.code || "SOL", leftX + 32, 67);
  const codeW = ctx.measureText(body.code || "SOL").width;

  ctx.save();
  ctx.font = "700 32px monospace";
  ctx.fillStyle = "#00DCCB";
  ctx.shadowColor = "rgba(0, 220, 203, 0.65)";
  ctx.shadowBlur = 12;
  ctx.fillText(body.name.toUpperCase(), leftX + 48 + codeW, 68);
  ctx.restore();

  // Classification badge below header
  ctx.font = "600 18px monospace";
  const badgeText = (body.classification || "").toUpperCase();
  const badgeW = ctx.measureText(badgeText).width + 24;
  ctx.strokeStyle = "rgba(229, 106, 53, 0.72)";
  ctx.lineWidth = 1.8;
  ctx.fillStyle = "rgba(151, 68, 36, 0.24)";
  ctx.fillRect(leftX, 86, badgeW, 30);
  ctx.strokeRect(leftX, 86, badgeW, 30);
  ctx.fillStyle = "#ffd8c4";
  ctx.fillText(badgeText, leftX + 12, 107);

  // Top-right LOCK & X buttons (interactive via UV click)
  ctx.strokeStyle = "rgba(0, 220, 203, 0.75)";
  ctx.fillStyle = "rgba(0, 179, 165, 0.2)";
  ctx.fillRect(692, 34, 130, 42);
  ctx.strokeRect(692, 34, 130, 42);
  ctx.font = "700 20px monospace";
  ctx.fillStyle = "#c2fff9";
  ctx.fillText("◎ LOCK", 714, 62);

  ctx.strokeStyle = "rgba(229, 106, 53, 0.75)";
  ctx.fillStyle = "rgba(151, 68, 36, 0.25)";
  ctx.fillRect(838, 34, 56, 42);
  ctx.strokeRect(838, 34, 56, 42);
  ctx.fillStyle = "#ffd8c4";
  ctx.fillText("✕", 857, 62);

  // 3 Glowing Orange Indicator Dots
  ctx.save();
  ctx.fillStyle = "#E56A35";
  ctx.shadowColor = "rgba(229, 106, 53, 0.85)";
  ctx.shadowBlur = 10;
  for (let i = 0; i < 3; i++) {
    ctx.fillRect(leftX + i * 20, 136, 9, 9);
  }
  ctx.restore();

  // Description Text
  const desc =
    knowledgeMode === "scientific"
      ? body.scientificSummary
      : body.beginnerSummary;
  ctx.font = "400 23px monospace";
  ctx.fillStyle = "#d2dedc";
  const afterDescY = wrapText(ctx, desc, leftX, 184, 835, 32, 3);

  // Thin Cyan Separator Line
  const sepY = Math.max(afterDescY + 12, 286);
  ctx.strokeStyle = "rgba(0, 220, 203, 0.35)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(leftX, sepY);
  ctx.lineTo(894, sepY);
  ctx.stroke();

  // 2x2 Hairline Telemetry Grid
  const metrics = [
    {
      label: "DIAMETER",
      value: `${body.diameterKm.toLocaleString()} km`,
      color: "#E56A35",
    },
    {
      label: "DIST FROM SUN",
      value:
        body.distanceAU === 0 ? "0.00 AU" : `${body.distanceMillionKm} M km`,
      color: "#E56A35",
    },
    {
      label: "ORBITAL / ROT",
      value: `${body.orbitalPeriodDays ? `${body.orbitalPeriodDays} d` : "GALACTIC"} / ${Math.abs(body.rotationPeriodHours).toFixed(1)} h`,
      color: "#e8eeee",
    },
    {
      label: "MOONS / TEMP",
      value: `${body.moons} MOONS · ${body.temperatureK} K`,
      color: "#00DCCB",
    },
  ];

  metrics.forEach((m, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const cellX = leftX + col * 425;
    const cellY = sepY + 22 + row * 82;

    ctx.strokeStyle = "rgba(0, 220, 203, 0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cellX, cellY);
    ctx.lineTo(cellX, cellY + 54);
    ctx.stroke();

    ctx.font = "700 18px monospace";
    ctx.fillStyle = "#00B3A5";
    ctx.fillText(m.label, cellX + 16, cellY + 18);

    ctx.font = "700 24px monospace";
    ctx.fillStyle = m.color;
    ctx.fillText(m.value, cellX + 16, cellY + 50);
  });

  // Footer Tag
  ctx.font = "600 18px monospace";
  ctx.fillStyle = "rgba(232, 238, 238, 0.8)";
  ctx.fillText(`[${body.code} // 3D HOLOGRAPHIC TELEMETRY]`, leftX, CANVAS_H - 16);
}

/**
 * Pure Three.js 3D holographic telemetry plane anchored beside the selected planet.
 * Avoids @react-three/drei <Html> so it renders natively inside WebGL with true 3D depth.
 */
export default function PlanetHud3D({
  body,
  visible,
  mode,
  knowledgeMode,
  bodyPositionsRef,
  onFocus,
  onDismiss,
}) {
  const { camera } = useThree();
  const groupRef = useRef(null);
  const shaft1Ref = useRef(null);
  const shaft2Ref = useRef(null);
  const elbowDotRef = useRef(null);
  const reticleRef = useRef(null);
  const chevTopRef = useRef(null);
  const chevBotRef = useRef(null);

  const rightVec = useMemo(() => new THREE.Vector3(), []);
  const upVec = useMemo(() => new THREE.Vector3(), []);
  const targetPos = useMemo(() => new THREE.Vector3(), []);
  const planeRight = useMemo(() => new THREE.Vector3(), []);
  const railAnchor = useMemo(() => new THREE.Vector3(), []);
  const elbowPos = useMemo(() => new THREE.Vector3(), []);
  const dirToHud = useMemo(() => new THREE.Vector3(), []);
  const tipPos = useMemo(() => new THREE.Vector3(), []);
  const midPos = useMemo(() => new THREE.Vector3(), []);
  const segDir = useMemo(() => new THREE.Vector3(), []);
  const perpVec = useMemo(() => new THREE.Vector3(), []);
  const wingDir = useMemo(() => new THREE.Vector3(), []);
  const wingPos = useMemo(() => new THREE.Vector3(), []);
  const upAxis = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const tiltQuat = useMemo(
    () => new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, -0.42, 0)),
    []
  );

  const texture = useMemo(() => {
    if (!body || !visible || typeof document === "undefined") return null;
    const c = document.createElement("canvas");
    c.width = CANVAS_W;
    c.height = CANVAS_H;
    drawHudCanvas(c, body, knowledgeMode);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }, [body, visible, knowledgeMode]);

  useEffect(() => {
    return () => {
      if (texture) texture.dispose();
    };
  }, [texture]);

  useFrame(() => {
    const group = groupRef.current;
    if (!group || !body || !visible) return;

    const worldPos = bodyPositionsRef.current[body.id];
    if (!worldPos) return;

    const radius =
      mode === "scientific" ? body.scientificRadius : body.visualRadius;

    rightVec.set(1, 0, 0).applyQuaternion(camera.quaternion);
    upVec.set(0, 1, 0).applyQuaternion(camera.quaternion);

    const distToPlanet = camera.position.distanceTo(worldPos);
    const scale = Math.max(0.20, distToPlanet * 0.195);
    const scaleX = scale * (CANVAS_W / CANVAS_H);

    // Always place 3D HUD on the right side of the planet with a clean gap for the 3D arrow
    const dirSign = 1;
    const sideOffset = radius * 1.45 + scaleX * 0.5 + distToPlanet * 0.04;
    const verticalOffset = radius * 0.3 + distToPlanet * 0.015;

    targetPos
      .copy(worldPos)
      .addScaledVector(rightVec, sideOffset)
      .addScaledVector(upVec, verticalOffset);

    group.position.copy(targetPos);
    group.quaternion.copy(camera.quaternion).multiply(tiltQuat);
    group.scale.set(scaleX, scale, 1);

    // Anchor pointer from the HUD edge closest to the planet
    planeRight.set(1, 0, 0).applyQuaternion(group.quaternion);
    railAnchor.copy(targetPos).addScaledVector(planeRight, -scaleX * 0.48 * dirSign);

    dirToHud.copy(railAnchor).sub(worldPos);
    const len = dirToHud.length();
    if (len > 0.001) {
      dirToHud.divideScalar(len);
      const stopOffset = radius * 1.24;
      tipPos.copy(worldPos).addScaledVector(dirToHud, stopOffset);

      // 45-degree retro-futuristic step out from the HUD rail before angling toward the planet
      const elbowOffset = Math.min(len * 0.28, distToPlanet * 0.032);
      elbowPos.copy(railAnchor).addScaledVector(rightVec, -elbowOffset * dirSign);

      // Razor-thin hairline beam
      const lineThickness = Math.max(0.003, distToPlanet * 0.00065);

      // Segment 1: railAnchor -> elbowPos
      const s1 = shaft1Ref.current;
      if (s1) {
        segDir.copy(elbowPos).sub(railAnchor);
        const l1 = segDir.length();
        if (l1 > 0.001) {
          segDir.divideScalar(l1);
          midPos.copy(railAnchor).add(elbowPos).multiplyScalar(0.5);
          s1.position.copy(midPos);
          s1.quaternion.setFromUnitVectors(upAxis, segDir);
          s1.scale.set(lineThickness, l1, lineThickness);
        }
      }

      // Segment 2: elbowPos -> tipPos
      const s2 = shaft2Ref.current;
      if (s2) {
        segDir.copy(tipPos).sub(elbowPos);
        const l2 = segDir.length();
        if (l2 > 0.001) {
          segDir.divideScalar(l2);
          midPos.copy(elbowPos).add(tipPos).multiplyScalar(0.5);
          s2.position.copy(midPos);
          s2.quaternion.setFromUnitVectors(upAxis, segDir);
          s2.scale.set(lineThickness, l2, lineThickness);
        }
      }

      // Small glowing square telemetry node at the elbow bend
      const dot = elbowDotRef.current;
      if (dot) {
        dot.position.copy(elbowPos);
        dot.quaternion.copy(camera.quaternion);
        const dotScale = Math.max(0.012, distToPlanet * 0.0024);
        dot.scale.set(dotScale, dotScale, dotScale);
      }

      // Sleek holographic target reticle ring at tipPos
      const ret = reticleRef.current;
      if (ret) {
        ret.position.copy(tipPos);
        ret.quaternion.copy(camera.quaternion);
        const retScale = Math.max(0.05, distToPlanet * 0.011);
        ret.scale.set(retScale, retScale, 1);
      }

      // Razor-thin retro-futuristic chevron "<" at tipPos
      const wingLen = Math.max(0.055, distToPlanet * 0.011);
      const wingThick = lineThickness * 1.25;
      perpVec.copy(camera.position).sub(tipPos).normalize().cross(segDir).normalize();

      const cTop = chevTopRef.current;
      if (cTop) {
        wingDir.copy(segDir).multiplyScalar(-0.78).addScaledVector(perpVec, 0.62).normalize();
        wingPos.copy(tipPos).addScaledVector(wingDir, wingLen * 0.5);
        cTop.position.copy(wingPos);
        cTop.quaternion.setFromUnitVectors(upAxis, wingDir);
        cTop.scale.set(wingThick, wingLen, wingThick);
      }

      const cBot = chevBotRef.current;
      if (cBot) {
        wingDir.copy(segDir).multiplyScalar(-0.78).addScaledVector(perpVec, -0.62).normalize();
        wingPos.copy(tipPos).addScaledVector(wingDir, wingLen * 0.5);
        cBot.position.copy(wingPos);
        cBot.quaternion.setFromUnitVectors(upAxis, wingDir);
        cBot.scale.set(wingThick, wingLen, wingThick);
      }
    }
  });

  if (!body || !visible) return null;

  const handlePlaneClick = (e) => {
    e.stopPropagation();
    if (!e.uv) return;
    const px = e.uv.x * CANVAS_W;
    const py = (1 - e.uv.y) * CANVAS_H;

    if (py >= 28 && py <= 84) {
      if (px >= 686 && px <= 828 && onFocus) {
        onFocus();
      } else if (px >= 832 && px <= 902 && onDismiss) {
        onDismiss();
      }
    }
  };

  return (
    <>
      <mesh ref={shaft1Ref} renderOrder={21}>
        <cylinderGeometry args={[1, 1, 1, 6]} />
        <meshBasicMaterial color="#00DCCB" transparent opacity={0.9} toneMapped={false} />
      </mesh>
      <mesh ref={shaft2Ref} renderOrder={21}>
        <cylinderGeometry args={[1, 1, 1, 6]} />
        <meshBasicMaterial color="#00DCCB" transparent opacity={0.9} toneMapped={false} />
      </mesh>
      <mesh ref={elbowDotRef} renderOrder={22}>
        <boxGeometry args={[1, 1, 0.2]} />
        <meshBasicMaterial color="#E56A35" toneMapped={false} />
      </mesh>
      <mesh ref={reticleRef} renderOrder={22}>
        <ringGeometry args={[0.78, 1.0, 24]} />
        <meshBasicMaterial color="#00DCCB" transparent opacity={0.85} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      <mesh ref={chevTopRef} renderOrder={22}>
        <cylinderGeometry args={[1, 1, 1, 6]} />
        <meshBasicMaterial color="#E56A35" toneMapped={false} />
      </mesh>
      <mesh ref={chevBotRef} renderOrder={22}>
        <cylinderGeometry args={[1, 1, 1, 6]} />
        <meshBasicMaterial color="#E56A35" toneMapped={false} />
      </mesh>
      <group ref={groupRef}>
        <mesh renderOrder={20} onClick={handlePlaneClick}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            map={texture}
            transparent
            depthWrite={false}
            depthTest={false}
            side={THREE.DoubleSide}
            toneMapped={false}
          />
        </mesh>
      </group>
    </>
  );
}
