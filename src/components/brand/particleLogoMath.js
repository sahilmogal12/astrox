/**
 * ASTROX — Deterministic Particle & Wireframe Geometry Generators
 *
 * Produces deterministic Float32Array morph targets for a single persistent
 * WebGL BufferGeometry particle system across all 5 animation stages:
 *   Stage 01: Cyan Wireframe Sphere (lat/lon grid)
 *   Stage 02: Fluid Blue/Cyan/Violet Particle Sphere
 *   Stage 03: Dense White Particle Cloud
 *   Stage 04: Orange Scientific Oscilloscope Waveform
 *   Stage 05: Particle Reconstruction back to Stage 01
 */

export const SPHERE_RADIUS = 2.15;
export const LAT_RINGS = 16;
export const LON_MERIDIANS = 24;

/**
 * Deterministic 32-bit PRNG (Mulberry32) so particle positions are identical
 * across renders and reconstruct Stage 01 with zero drift.
 */
function createRng(seed = 133742) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Stage 01 & 05: Deterministic positions along spherical latitude & longitude lines
 * for the glowing cyan/electric-blue wireframe globe.
 */
export function buildStage1WireframePositions(count, radius = SPHERE_RADIUS) {
  const positions = new Float32Array(count * 3);
  const rng = createRng(10101);

  const latCount = Math.floor(count * 0.45);
  const lonCount = count - latCount;

  // Latitude rings
  for (let i = 0; i < latCount; i++) {
    const ringIdx = i % LAT_RINGS;
    const v = (ringIdx + 1) / (LAT_RINGS + 1);
    const phi = v * Math.PI;
    const theta = ((Math.floor(i / LAT_RINGS) + rng() * 0.35) / (latCount / LAT_RINGS)) * Math.PI * 2;

    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);
    const idx = i * 3;
    positions[idx] = radius * sinPhi * Math.cos(theta);
    positions[idx + 1] = radius * cosPhi;
    positions[idx + 2] = radius * sinPhi * Math.sin(theta);
  }

  // Longitude meridians
  for (let j = 0; j < lonCount; j++) {
    const merIdx = j % LON_MERIDIANS;
    const theta = (merIdx / LON_MERIDIANS) * Math.PI * 2;
    const t = (Math.floor(j / LON_MERIDIANS) + rng() * 0.35) / (lonCount / LON_MERIDIANS);
    const phi = t * Math.PI;

    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);
    const idx = (latCount + j) * 3;
    positions[idx] = radius * sinPhi * Math.cos(theta);
    positions[idx + 1] = radius * cosPhi;
    positions[idx + 2] = radius * sinPhi * Math.sin(theta);
  }

  return positions;
}

/**
 * Stage 02: Uniform Fibonacci sphere distribution for organic fluid wave motion.
 */
export function buildStage2FluidPositions(count, radius = SPHERE_RADIUS) {
  const positions = new Float32Array(count * 3);
  const rng = createRng(20202);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < count; i++) {
    const y = 1 - (i / Math.max(1, count - 1)) * 2;
    const rSlice = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    const radialJitter = radius * (0.97 + rng() * 0.06);

    const idx = i * 3;
    positions[idx] = Math.cos(theta) * rSlice * radialJitter;
    positions[idx + 1] = y * radialJitter;
    positions[idx + 2] = Math.sin(theta) * rSlice * radialJitter;
  }

  return positions;
}

/**
 * Stage 03: Dense white particle cloud with polar concentration & shell thickness.
 */
export function buildStage3DenseCloudPositions(count, radius = SPHERE_RADIUS) {
  const positions = new Float32Array(count * 3);
  const rng = createRng(30303);

  for (let i = 0; i < count; i++) {
    // Bias slightly toward poles & outer shell for crisp luminous silhouette
    const u = rng();
    const poleBias = u < 0.32 ? (rng() < 0.5 ? rng() * 0.22 : 1 - rng() * 0.22) : u;
    const cosPhi = 1 - 2 * poleBias;
    const sinPhi = Math.sqrt(Math.max(0, 1 - cosPhi * cosPhi));
    const theta = rng() * Math.PI * 2;

    // Shell thickness: dense near surface, soft inner/outer scatter
    const shellOffset = (rng() - 0.5) * 0.22 + (rng() > 0.85 ? (rng() - 0.5) * 0.35 : 0);
    const r = radius * 0.99 + shellOffset;

    const idx = i * 3;
    positions[idx] = r * sinPhi * Math.cos(theta);
    positions[idx + 1] = r * cosPhi;
    positions[idx + 2] = r * sinPhi * Math.sin(theta);
  }

  return positions;
}

/**
 * Stage 03 (in 5-beat Solar System cycle):
 * Particles form the Solar System:
 *   - Central glowing Sun (~26%)
 *   - 6 concentric orbital rings (~44%)
 *   - 6 revolving planets (~30%)
 *
 * Returns waveMeta (vec4 per particle):
 *   x = role (0 = Sun, 1 = orbit ring, 2 = planet)
 *   y = orbitRadius (for ring/planet)
 *   z = orbitalSpeed (rad/sec)
 *   w = initialAngle (radians)
 */
export function buildStage4WaveformPositions(count) {
  const positions = new Float32Array(count * 3);
  const waveMeta = new Float32Array(count * 4);
  const rng = createRng(40404);

  const sunCount = Math.floor(count * 0.26);
  const ringCount = Math.floor(count * 0.44);
  const planetCount = count - sunCount - ringCount;

  const orbits = [
    { r: 0.95, speed: 2.2, phase: 0.5, pr: 0.085 },
    { r: 1.32, speed: 1.6, phase: 2.2, pr: 0.11 },
    { r: 1.72, speed: 1.15, phase: 4.1, pr: 0.125 },
    { r: 2.12, speed: 0.82, phase: 1.2, pr: 0.16 },
    { r: 2.55, speed: 0.55, phase: 5.0, pr: 0.14 },
    { r: 2.95, speed: 0.38, phase: 3.1, pr: 0.115 },
  ];

  // 1. Central Sun sphere
  for (let i = 0; i < sunCount; i++) {
    const u = rng();
    const cosPhi = 1 - 2 * u;
    const sinPhi = Math.sqrt(Math.max(0, 1 - cosPhi * cosPhi));
    const th = rng() * Math.PI * 2;
    const r = 0.52 * Math.cbrt(rng());

    const pIdx = i * 3;
    positions[pIdx] = r * sinPhi * Math.cos(th);
    positions[pIdx + 1] = r * cosPhi;
    positions[pIdx + 2] = r * sinPhi * Math.sin(th);

    const mIdx = i * 4;
    waveMeta[mIdx] = 0.0;
    waveMeta[mIdx + 1] = 0.0;
    waveMeta[mIdx + 2] = 0.0;
    waveMeta[mIdx + 3] = 0.0;
  }

  // 2. Concentric orbital rings
  for (let j = 0; j < ringCount; j++) {
    const idx = sunCount + j;
    const orb = orbits[j % orbits.length];
    const th = ((Math.floor(j / orbits.length) + rng() * 0.4) / (ringCount / orbits.length)) * Math.PI * 2;

    const pIdx = idx * 3;
    positions[pIdx] = Math.cos(th) * orb.r;
    positions[pIdx + 1] = (rng() - 0.5) * 0.02;
    positions[pIdx + 2] = Math.sin(th) * orb.r;

    const mIdx = idx * 4;
    waveMeta[mIdx] = 1.0;
    waveMeta[mIdx + 1] = orb.r;
    waveMeta[mIdx + 2] = orb.speed * 0.12;
    waveMeta[mIdx + 3] = th;
  }

  // 3. Revolving planets (local sphere offset around planet center; orbit solved in GLSL)
  for (let k = 0; k < planetCount; k++) {
    const idx = sunCount + ringCount + k;
    const orbIdx = k % orbits.length;
    const orb = orbits[orbIdx];

    const u = rng();
    const cosPhi = 1 - 2 * u;
    const sinPhi = Math.sqrt(Math.max(0, 1 - cosPhi * cosPhi));
    const th = rng() * Math.PI * 2;
    const r = orb.pr * Math.cbrt(rng());

    const pIdx = idx * 3;
    positions[pIdx] = r * sinPhi * Math.cos(th);
    positions[pIdx + 1] = r * cosPhi;
    positions[pIdx + 2] = r * sinPhi * Math.sin(th);

    const mIdx = idx * 4;
    waveMeta[mIdx] = 2.0 + orbIdx * 0.1; // encodes planet index in fractional part
    waveMeta[mIdx + 1] = orb.r;
    waveMeta[mIdx + 2] = orb.speed;
    waveMeta[mIdx + 3] = orb.phase;
  }

  return { positions, waveMeta };
}

/**
 * Deterministic per-particle random seeds (vec3) for organic shader motion & size.
 */
export function buildParticleSeeds(count) {
  const seeds = new Float32Array(count * 3);
  const rng = createRng(90909);
  for (let i = 0; i < count * 3; i++) {
    seeds[i] = rng();
  }
  return seeds;
}

/**
 * Builds exact LineSegments positions for the Stage 01 / Stage 05 glowing wireframe sphere.
 */
export function buildWireframeLineSegments(
  radius = SPHERE_RADIUS,
  latRings = LAT_RINGS,
  lonMeridians = LON_MERIDIANS,
  curveSegments = 72
) {
  const verts = [];

  // Latitude circles
  for (let r = 1; r <= latRings; r++) {
    const phi = (r / (latRings + 1)) * Math.PI;
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);

    for (let s = 0; s < curveSegments; s++) {
      const t0 = (s / curveSegments) * Math.PI * 2;
      const t1 = ((s + 1) / curveSegments) * Math.PI * 2;
      verts.push(
        radius * sinPhi * Math.cos(t0),
        radius * cosPhi,
        radius * sinPhi * Math.sin(t0),
        radius * sinPhi * Math.cos(t1),
        radius * cosPhi,
        radius * sinPhi * Math.sin(t1)
      );
    }
  }

  // Longitude meridians
  for (let m = 0; m < lonMeridians; m++) {
    const theta = (m / lonMeridians) * Math.PI * 2;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);

    for (let s = 0; s < curveSegments; s++) {
      const p0 = (s / curveSegments) * Math.PI;
      const p1 = ((s + 1) / curveSegments) * Math.PI;
      verts.push(
        radius * Math.sin(p0) * cosT,
        radius * Math.cos(p0),
        radius * Math.sin(p0) * sinT,
        radius * Math.sin(p1) * cosT,
        radius * Math.cos(p1),
        radius * Math.sin(p1) * sinT
      );
    }
  }

  return new Float32Array(verts);
}
