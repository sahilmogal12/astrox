"use client";

import { useEffect, useRef } from "react";

/**
 * ASTROX 34x34 TopBar Kinetic Particle Logo:
 * Every particle physically morphs through the continuous cycle:
 *   Blue/Cyan Wireframe Globe -> Fast Particle Burst -> Solar System
 *   (Sun + Orbit Rings + Revolving Planets formed by the particles) -> Fast Particle Burst -> Blue Globe
 */
export default function CompactParticleLogoCanvas({ cycleSeconds = 12 }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const cssSize = 34;
    const scale = 4;
    canvas.width = cssSize * scale;
    canvas.height = cssSize * scale;

    // Pre-rendered optical-bloom particle sprite
    const spriteSize = 24;
    const sprite = document.createElement("canvas");
    sprite.width = spriteSize;
    sprite.height = spriteSize;
    const sCtx = sprite.getContext("2d");
    const sGrad = sCtx.createRadialGradient(
      spriteSize / 2,
      spriteSize / 2,
      0,
      spriteSize / 2,
      spriteSize / 2,
      spriteSize / 2
    );
    sGrad.addColorStop(0, "rgba(255, 255, 255, 1.0)");
    sGrad.addColorStop(0.28, "rgba(255, 255, 255, 0.75)");
    sGrad.addColorStop(0.65, "rgba(255, 255, 255, 0.16)");
    sGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
    sCtx.fillStyle = sGrad;
    sCtx.fillRect(0, 0, spriteSize, spriteSize);

    // Deterministic PRNG
    let seed = 918273;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const COUNT = 520;
    const R = 10.6;
    const TILT_X = 0.38;

    const ORBITS = [
      { r: 5.0, speed: 3.2, phase: 0.4, pr: 0.78, rgb: [214, 165, 122] },
      { r: 7.2, speed: 2.2, phase: 2.1, pr: 0.98, rgb: [62, 203, 255] },
      { r: 9.4, speed: 1.55, phase: 4.0, pr: 0.88, rgb: [255, 122, 77] },
      { r: 11.7, speed: 1.05, phase: 1.1, pr: 1.18, rgb: [244, 184, 106] },
      { r: 14.0, speed: 0.7, phase: 5.2, pr: 0.96, rgb: [138, 232, 255] },
    ];

    const particles = Array.from({ length: COUNT }, (_, i) => {
      // Stage 1 & 5: Lat/Lon wireframe globe nodes
      const isLat = i % 2 === 0;
      const latIdx = (i % 9) + 1;
      const phi1 = isLat ? (latIdx / 10) * Math.PI : ((Math.floor(i / 14) + 0.5) / 18) * Math.PI;
      const theta1 = isLat
        ? ((Math.floor(i / 9) + 0.5) / 29) * Math.PI * 2
        : ((i % 14) / 14) * Math.PI * 2;
      const globe = {
        x: R * Math.sin(phi1) * Math.cos(theta1),
        y: R * Math.cos(phi1),
        z: R * Math.sin(phi1) * Math.sin(theta1),
      };

      // Stage 2 & 4: Dispersed white/cyan particle burst ("pieces")
      const u2 = rand();
      const cosP2 = 1 - 2 * u2;
      const sinP2 = Math.sqrt(Math.max(0, 1 - cosP2 * cosP2));
      const th2 = rand() * Math.PI * 2;
      const r2 = R * (0.95 + (rand() - 0.5) * 0.48);
      const pieces = {
        x: r2 * sinP2 * Math.cos(th2),
        y: r2 * cosP2,
        z: r2 * sinP2 * Math.sin(th2),
      };

      // Stage 3: Solar System formed directly by the particles
      let solarRole = "orbit";
      let orbitIdx = i % ORBITS.length;
      let localOffset = { x: 0, y: 0, z: 0 };
      let orbitAngle = rand() * Math.PI * 2;
      let solarColor = [165, 182, 208];

      if (i < COUNT * 0.22) {
        // Central glowing Sun
        solarRole = "sun";
        const uS = rand();
        const cosS = 1 - 2 * uS;
        const sinS = Math.sqrt(Math.max(0, 1 - cosS * cosS));
        const thS = rand() * Math.PI * 2;
        const rS = 2.55 * Math.cbrt(rand());
        localOffset = {
          x: rS * sinS * Math.cos(thS),
          y: rS * cosS,
          z: rS * sinS * Math.sin(thS),
        };
        solarColor = [255, 162, 62];
      } else if (i < COUNT * 0.50) {
        // Revolving planets (each planet is a dense cluster of ~29 particles)
        solarRole = "planet";
        orbitIdx = i % ORBITS.length;
        const orb = ORBITS[orbitIdx];
        const uP = rand();
        const cosP = 1 - 2 * uP;
        const sinP = Math.sqrt(Math.max(0, 1 - cosP * cosP));
        const thP = rand() * Math.PI * 2;
        const rP = orb.pr * Math.cbrt(rand());
        localOffset = {
          x: rP * sinP * Math.cos(thP),
          y: rP * cosP,
          z: rP * sinP * Math.sin(thP),
        };
        solarColor = orb.rgb;
      }

      return {
        globe,
        pieces,
        solarRole,
        orbitIdx,
        localOffset,
        orbitAngle,
        solarColor,
        seedA: rand(),
        seedB: rand(),
      };
    });

    const smootherstep = (e0, e1, x) => {
      const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
      return t * t * t * (t * (t * 6 - 15) + 10);
    };
    const band = (x, a, b, c, d) => smootherstep(a, b, x) * (1 - smootherstep(c, d, x));

    let rafId = 0;
    const start = performance.now();

    const project = (x, y, z, cosR, sinR, tiltAmount) => {
      const x1 = x * cosR - z * sinR;
      const z1 = x * sinR + z * cosR;
      const cT = Math.cos(tiltAmount);
      const sT = Math.sin(tiltAmount);
      const y2 = y * cT - z1 * sT;
      const z2 = y * sT + z1 * cT;

      const fov = 58;
      const pScale = fov / (fov - z2);
      return {
        px: cssSize / 2 + x1 * pScale,
        py: cssSize / 2 + y2 * pScale,
        depth: Math.max(0.2, Math.min(1, (z2 + R) / (2 * R))),
      };
    };

    const render = (now) => {
      const t = (now - start) / 1000;
      const cyc = (t % cycleSeconds) / cycleSeconds;

      ctx.save();
      ctx.scale(scale, scale);

      // Clear to transparent so the logo floats seamlessly without a square box
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, cssSize, cssSize);

      // Strictly normalized weights: Globe -> Fast Burst -> Solar System -> Fast Burst -> Globe
      const rawP1 = band(cyc, 0.18, 0.27, 0.27, 0.36);
      const rawSolar = band(cyc, 0.27, 0.37, 0.65, 0.74);
      const rawP2 = band(cyc, 0.65, 0.74, 0.74, 0.84);
      const rawPieces = rawP1 + rawP2;
      const rawGlobe = Math.max(0, 1 - (rawPieces + rawSolar));
      const wSum = Math.max(0.0001, rawGlobe + rawPieces + rawSolar);

      const wGlobe = rawGlobe / wSum;
      const wPieces = rawPieces / wSum;
      const wSolar = rawSolar / wSum;

      const rotY = cyc * Math.PI * 2;
      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);
      const tiltAmount = TILT_X + wSolar * 0.56;

      // Subtle atmospheric halo
      const grad = ctx.createRadialGradient(
        cssSize / 2,
        cssSize / 2,
        1.2,
        cssSize / 2,
        cssSize / 2,
        R * 1.22
      );
      if (wSolar > 0.3) {
        grad.addColorStop(0, `rgba(255, 165, 65, ${0.34 * wSolar})`);
        grad.addColorStop(0.32, `rgba(255, 95, 32, ${0.14 * wSolar})`);
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      } else {
        grad.addColorStop(0, `rgba(0, 190, 255, ${0.1 * wGlobe})`);
        grad.addColorStop(0.75, `rgba(0, 220, 235, ${0.2 * wGlobe})`);
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, cssSize, cssSize);

      ctx.globalCompositeOperation = "lighter";

      // Wireframe lines on the Blue Globe (dissolves cleanly as wGlobe drops)
      if (wGlobe > 0.04) {
        for (let r = 1; r <= 7; r++) {
          const phi = (r / 8) * Math.PI;
          const ry = R * Math.cos(phi);
          const rr = R * Math.sin(phi);
          for (let s = 0; s < 26; s++) {
            const a0 = (s / 26) * Math.PI * 2;
            const a1 = ((s + 1) / 26) * Math.PI * 2;
            const p0 = project(rr * Math.cos(a0), ry, rr * Math.sin(a0), cosR, sinR, tiltAmount);
            const p1 = project(rr * Math.cos(a1), ry, rr * Math.sin(a1), cosR, sinR, tiltAmount);
            const segA = (0.14 + 0.72 * p0.depth) * wGlobe;
            ctx.lineWidth = 0.75;
            ctx.strokeStyle = `rgba(0, 155, 255, ${segA * 0.34})`;
            ctx.beginPath();
            ctx.moveTo(p0.px, p0.py);
            ctx.lineTo(p1.px, p1.py);
            ctx.stroke();

            ctx.lineWidth = 0.3;
            ctx.strokeStyle = `rgba(95, 240, 255, ${segA})`;
            ctx.stroke();
          }
        }

        for (let m = 0; m < 10; m++) {
          const th = (m / 10) * Math.PI * 2;
          const cTh = Math.cos(th);
          const sTh = Math.sin(th);
          for (let s = 0; s < 20; s++) {
            const ph0 = (s / 20) * Math.PI;
            const ph1 = ((s + 1) / 20) * Math.PI;
            const p0 = project(R * Math.sin(ph0) * cTh, R * Math.cos(ph0), R * Math.sin(ph0) * sTh, cosR, sinR, tiltAmount);
            const p1 = project(R * Math.sin(ph1) * cTh, R * Math.cos(ph1), R * Math.sin(ph1) * sTh, cosR, sinR, tiltAmount);
            const segA = (0.14 + 0.72 * p0.depth) * wGlobe;
            ctx.lineWidth = 0.75;
            ctx.strokeStyle = `rgba(0, 140, 255, ${segA * 0.32})`;
            ctx.beginPath();
            ctx.moveTo(p0.px, p0.py);
            ctx.lineTo(p1.px, p1.py);
            ctx.stroke();

            ctx.lineWidth = 0.3;
            ctx.strokeStyle = `rgba(55, 232, 248, ${segA})`;
            ctx.stroke();
          }
        }
      }

      // Every single particle physically transforms:
      // Blue Globe -> Swirling Burst Pieces -> Solar System (Sun + Orbits + Revolving Planets) -> Burst Pieces -> Blue Globe
      const cS = Math.cos(tiltAmount);
      const sS = Math.sin(tiltAmount);

      for (let i = 0; i < COUNT; i++) {
        const p = particles[i];

        // 1. Solar System 3D position for this particle
        let sx = 0;
        let sy = 0;
        let sz = 0;
        if (p.solarRole === "sun") {
          sx = p.localOffset.x;
          sy = p.localOffset.y;
          sz = p.localOffset.z;
        } else if (p.solarRole === "planet") {
          const orb = ORBITS[p.orbitIdx];
          const ang = orb.phase + t * orb.speed;
          sx = Math.cos(ang) * orb.r + p.localOffset.x;
          sy = p.localOffset.y;
          sz = Math.sin(ang) * orb.r + p.localOffset.z;
        } else {
          const orb = ORBITS[p.orbitIdx];
          const ang = p.orbitAngle + t * orb.speed * 0.22;
          sx = Math.cos(ang) * orb.r;
          sz = Math.sin(ang) * orb.r;
        }

        const solarProjX = cssSize / 2 + sx;
        const solarProjY = cssSize / 2 + sy * sS + sz * cS;

        // 2. Burst Pieces position
        const pxPiece = p.pieces.x + Math.sin(t * 2.8 + p.seedA * 6.28) * 1.4;
        const pyPiece = p.pieces.y + Math.cos(t * 2.4 + p.seedB * 6.28) * 1.4;
        const pzPiece = p.pieces.z;

        const gProj = project(p.globe.x, p.globe.y, p.globe.z, cosR, sinR, tiltAmount);
        const pcProj = project(pxPiece, pyPiece, pzPiece, cosR, sinR, tiltAmount);

        const fx = gProj.px * wGlobe + pcProj.px * wPieces + solarProjX * wSolar;
        const fy = gProj.py * wGlobe + pcProj.py * wPieces + solarProjY * wSolar;

        // Smooth particle color morphing
        const rCol = Math.round(30 * wGlobe + 225 * wPieces + p.solarColor[0] * wSolar);
        const gCol = Math.round(220 * wGlobe + 245 * wPieces + p.solarColor[1] * wSolar);
        const bCol = Math.round(248 * wGlobe + 255 * wPieces + p.solarColor[2] * wSolar);

        const depth = gProj.depth * wGlobe + pcProj.depth * wPieces + 0.9 * wSolar;
        const roleBoost = p.solarRole === "sun" ? 1.15 : p.solarRole === "planet" ? 1.15 : 0.55;
        const alpha = Math.max(
          0.18,
          Math.min(1, depth * (0.5 * wGlobe + 0.92 * wPieces + 0.95 * roleBoost * wSolar))
        );
        const pSize = (0.72 + depth * 0.52) * (1 + (p.solarRole === "orbit" ? -0.28 : 0.25) * wSolar);

        // Soft colored outer glow + crisp colored core (keeps Solar System colors vivid, never washed to white)
        ctx.globalCompositeOperation = wSolar > 0.45 && p.solarRole !== "orbit" ? "source-over" : "lighter";
        ctx.globalAlpha = alpha * (wSolar > 0.45 ? 0.32 : 0.45);
        ctx.fillStyle = `rgb(${rCol}, ${gCol}, ${bCol})`;
        ctx.beginPath();
        ctx.arc(fx, fy, pSize * 0.92, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(fx, fy, pSize * 0.46, 0, Math.PI * 2);
        ctx.fill();

        // White optical bloom sprite only during Globe / Burst Pieces (not washing out planet colors)
        if (wSolar < 0.55) {
          ctx.globalCompositeOperation = "lighter";
          ctx.globalAlpha = alpha * 0.48 * (1 - wSolar);
          ctx.drawImage(sprite, fx - pSize * 0.65, fy - pSize * 0.65, pSize * 1.3, pSize * 1.3);
        }
      }
      ctx.globalAlpha = 1;

      ctx.restore();
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [cycleSeconds]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        width: "34px",
        height: "34px",
        display: "block",
        background: "transparent",
      }}
      aria-label="ASTROX animated solar system particle logo"
    />
  );
}
