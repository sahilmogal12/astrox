/**
 * ASTROX — Keplerian J2000 Orbital Mechanics Engine
 * Computes heliocentric ecliptic coordinates (AU) and maps between
 * Visual Exploration Mode and Scientific Scale Mode.
 */

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const J2000_MS = Date.UTC(2000, 0, 1, 12, 0, 0);
const MS_PER_DAY = 86400000;
const AU_IN_MILLION_KM = 149.5978707;

export function dateToJulianCenturies(date) {
  const daysSinceJ2000 = (date.getTime() - J2000_MS) / MS_PER_DAY;
  return daysSinceJ2000 / 36525.0;
}

/**
 * Solve Kepler's Equation M = E - e * sin(E) via Newton-Raphson iteration.
 */
export function solveKepler(meanAnomalyRad, eccentricity) {
  let E = meanAnomalyRad;
  for (let iter = 0; iter < 10; iter += 1) {
    const f = E - eccentricity * Math.sin(E) - meanAnomalyRad;
    const fPrime = 1 - eccentricity * Math.cos(E);
    const delta = f / fPrime;
    E -= delta;
    if (Math.abs(delta) < 1e-8) break;
  }
  return E;
}

/**
 * Compute true heliocentric ecliptic coordinates in AU (X, Y, Z)
 * plus orbital telemetry (true anomaly, heliocentric radius r).
 */
export function computeHeliocentricState(elements, date) {
  if (!elements) {
    return {
      xAU: 0,
      yAU: 0,
      zAU: 0,
      radiusAU: 0,
      trueAnomalyDeg: 0,
      eclipticLonDeg: 0,
    };
  }

  const T = dateToJulianCenturies(date);
  const a = elements.a + elements.aRate * T;
  const e = Math.max(0, elements.e + elements.eRate * T);
  const i = (elements.i + elements.iRate * T) * DEG_TO_RAD;
  const L = elements.L + elements.LRate * T;
  const wBar = elements.wBar + elements.wBarRate * T;
  const omega = (elements.omega + elements.omegaRate * T) * DEG_TO_RAD;
  const w = (wBar - (elements.omega + elements.omegaRate * T)) * DEG_TO_RAD;

  // Mean anomaly normalized to [-pi, pi]
  let Mdeg = (L - wBar) % 360;
  if (Mdeg > 180) Mdeg -= 360;
  if (Mdeg < -180) Mdeg += 360;
  const M = Mdeg * DEG_TO_RAD;

  const E = solveKepler(M, e);

  // Orbital plane coordinates
  const xPrime = a * (Math.cos(E) - e);
  const yPrime = a * Math.sqrt(1 - e * e) * Math.sin(E);

  const cosO = Math.cos(omega);
  const sinO = Math.sin(omega);
  const cosW = Math.cos(w);
  const sinW = Math.sin(w);
  const cosI = Math.cos(i);
  const sinI = Math.sin(i);

  const xEcl =
    (cosO * cosW - sinO * sinW * cosI) * xPrime +
    (-cosO * sinW - sinO * cosW * cosI) * yPrime;
  const yEcl =
    (sinO * cosW + cosO * sinW * cosI) * xPrime +
    (-sinO * sinW + cosO * cosW * cosI) * yPrime;
  const zEcl = sinW * sinI * xPrime + cosW * sinI * yPrime;

  const radiusAU = Math.sqrt(xEcl * xEcl + yEcl * yEcl + zEcl * zEcl);
  const trueAnomalyDeg =
    ((Math.atan2(yPrime, xPrime) * RAD_TO_DEG) + 360) % 360;
  const eclipticLonDeg =
    ((Math.atan2(yEcl, xEcl) * RAD_TO_DEG) + 360) % 360;

  return {
    xAU: xEcl,
    yAU: yEcl,
    zAU: zEcl,
    radiusAU,
    trueAnomalyDeg,
    eclipticLonDeg,
  };
}

/**
 * Convert ecliptic AU coordinates to Three.js scene coordinates
 * (Y-up right-handed: X_scene = X_ecl, Y_scene = Z_ecl, Z_scene = -Y_ecl)
 */
export function mapAUtoScenePosition(state, mode = "visual") {
  const { xAU, yAU, zAU, radiusAU } = state;
  if (radiusAU === 0) return [0, 0, 0];

  const dirX = xAU / radiusAU;
  const dirY = zAU / radiusAU; // ecliptic inclination elevation -> Y
  const dirZ = -yAU / radiusAU; // counter-clockwise prograde orbit viewed from +Y

  let sceneRadius;
  if (mode === "scientific") {
    // Representative linear AU scale: 1 scene unit = 0.25 AU (4 units = 1 AU; Neptune ~120 units)
    sceneRadius = radiusAU * 4.0;
  } else {
    // Visual exploration compression keeping inner & outer planets readable
    sceneRadius = 6.2 + Math.pow(radiusAU, 0.56) * 7.6;
  }

  return [dirX * sceneRadius, dirY * sceneRadius, dirZ * sceneRadius];
}

/**
 * Generate full 3D orbital ellipse points for a body at the current epoch.
 */
export function buildOrbitCurvePoints(elements, date, mode = "visual", segments = 192) {
  if (!elements) return [];
  const T = dateToJulianCenturies(date);
  const a = elements.a + elements.aRate * T;
  const e = Math.max(0, elements.e + elements.eRate * T);
  const i = (elements.i + elements.iRate * T) * DEG_TO_RAD;
  const omega = (elements.omega + elements.omegaRate * T) * DEG_TO_RAD;
  const w = (elements.wBar + elements.wBarRate * T - (elements.omega + elements.omegaRate * T)) * DEG_TO_RAD;

  const cosO = Math.cos(omega);
  const sinO = Math.sin(omega);
  const cosW = Math.cos(w);
  const sinW = Math.sin(w);
  const cosI = Math.cos(i);
  const sinI = Math.sin(i);

  const points = [];
  for (let s = 0; s <= segments; s += 1) {
    const E = (s / segments) * Math.PI * 2;
    const xPrime = a * (Math.cos(E) - e);
    const yPrime = a * Math.sqrt(1 - e * e) * Math.sin(E);

    const xEcl =
      (cosO * cosW - sinO * sinW * cosI) * xPrime +
      (-cosO * sinW - sinO * cosW * cosI) * yPrime;
    const yEcl =
      (sinO * cosW + cosO * sinW * cosI) * xPrime +
      (-sinO * sinW + cosO * cosW * cosI) * yPrime;
    const zEcl = sinW * sinI * xPrime + cosW * sinI * yPrime;

    const r = Math.sqrt(xEcl * xEcl + yEcl * yEcl + zEcl * zEcl);
    const [sx, sy, sz] = mapAUtoScenePosition(
      { xAU: xEcl, yAU: yEcl, zAU: zEcl, radiusAU: r },
      mode
    );
    points.push([sx, sy, sz]);
  }
  return points;
}

/**
 * Compute live distance between any selected body and Earth at the simulation date.
 */
export function computeDistanceFromEarthAU(body, earthBody, date) {
  if (!body || !earthBody) return null;
  if (body.id === "earth") return 0;
  const bodyState = computeHeliocentricState(body.elements, date);
  const earthState = computeHeliocentricState(earthBody.elements, date);
  const dx = bodyState.xAU - earthState.xAU;
  const dy = bodyState.yAU - earthState.yAU;
  const dz = bodyState.zAU - earthState.zAU;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

export function auToMillionKm(au) {
  return au * AU_IN_MILLION_KM;
}

export function formatSimDateUTC(date) {
  return date.toISOString().replace("T", " ").slice(0, 19) + " UTC";
}

export const SIMULATION_SPEEDS = [
  { id: "realtime", label: "1x LIVE", secondsPerSecond: 1 },
  { id: "1h", label: "1 HR/S", secondsPerSecond: 3600 },
  { id: "1d", label: "1 DAY/S", secondsPerSecond: 86400 },
  { id: "1w", label: "1 WK/S", secondsPerSecond: 604800 },
  { id: "1m", label: "1 MO/S", secondsPerSecond: 2592000 },
  { id: "1y", label: "1 YR/S", secondsPerSecond: 31557600 },
];
