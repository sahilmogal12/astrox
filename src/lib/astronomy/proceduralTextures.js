import * as THREE from "three";

/**
 * Deterministic PRNG for repeatable planetary surface synthesis
 */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2D(ix, iy, seed) {
  const n = Math.sin(ix * 127.1 + iy * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2D(x, y, seed) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2D(ix, iy, seed);
  const b = hash2D(ix + 1, iy, seed);
  const c = hash2D(ix, iy + 1, seed);
  const d = hash2D(ix + 1, iy + 1, seed);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x, y, seed, octaves = 4) {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i += 1) {
    value += amp * valueNoise2D(x * freq, y * freq, seed + i * 19);
    freq *= 2.02;
    amp *= 0.5;
  }
  return value;
}

function lerpColor(c1, c2, t) {
  const k = Math.max(0, Math.min(1, t));
  return [
    Math.round(c1[0] + (c2[0] - c1[0]) * k),
    Math.round(c1[1] + (c2[1] - c1[1]) * k),
    Math.round(c1[2] + (c2[2] - c1[2]) * k),
  ];
}

const textureCache = new Map();

export function getPlanetTexture(planetId) {
  if (typeof document === "undefined") return null;
  if (textureCache.has(planetId)) return textureCache.get(planetId);

  const width = 1024;
  const height = 512;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(width, height);
  const data = img.data;

  const rand = mulberry32(
    planetId.split("").reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 17)
  );

  for (let y = 0; y < height; y += 1) {
    const v = y / (height - 1);
    const lat = (v - 0.5) * Math.PI; // -pi/2 to pi/2
    const absLat = Math.abs(v - 0.5) * 2;

    for (let x = 0; x < width; x += 1) {
      const u = x / width;
      // Tile horizontally seamlessly using cylindrical mapping
      const angle = u * Math.PI * 2;
      const nx = Math.cos(angle) * 2.2 + 4.0;
      const nz = Math.sin(angle) * 2.2 + 4.0;
      const ny = v * 4.4;

      let rgb = [160, 160, 160];

      if (planetId === "mercury") {
        const n = fbm(nx + ny * 0.4, nz + ny * 0.9, 11, 5);
        const craters = Math.pow(valueNoise2D(nx * 5, nz * 5 + ny * 4, 29), 3);
        const shade = n * 0.72 + (1 - craters) * 0.28;
        rgb = lerpColor([72, 68, 64], [186, 178, 168], shade);
      } else if (planetId === "venus") {
        const swirl = fbm(nx * 1.4 + Math.sin(v * 8) * 0.4, ny * 2.6 + nz * 0.7, 33, 4);
        const band = 0.5 + 0.5 * Math.sin(v * Math.PI * 7 + swirl * 3.2);
        rgb = lerpColor([168, 118, 62], [242, 210, 148], band * 0.65 + swirl * 0.35);
      } else if (planetId === "earth") {
        const continent = fbm(nx * 1.5, nz * 1.5 + ny * 1.3, 42, 5);
        const detail = fbm(nx * 4.0, nz * 4.0 + ny * 3.5, 99, 3);
        const polar = absLat + (detail - 0.5) * 0.14 > 0.84;
        if (polar) {
          rgb = [232, 240, 248];
        } else if (continent > 0.52) {
          const elev = (continent - 0.52) / 0.48;
          const dry = Math.max(0, 1 - Math.abs(lat) * 2.1) * detail;
          const forest = lerpColor([36, 92, 54], [122, 136, 78], elev * 1.4);
          rgb = lerpColor(forest, [186, 158, 108], Math.max(0, dry - 0.35) * 1.6);
        } else {
          const depth = continent / 0.52;
          rgb = lerpColor([10, 34, 78], [30, 106, 168], Math.pow(depth, 1.5));
        }
      } else if (planetId === "mars") {
        const terrain = fbm(nx * 1.8, nz * 1.8 + ny * 1.6, 71, 5);
        const polar = absLat + (terrain - 0.5) * 0.1 > 0.9;
        if (polar) {
          rgb = [238, 232, 226];
        } else {
          rgb = lerpColor([112, 46, 28], [218, 112, 66], terrain);
        }
      } else if (planetId === "jupiter") {
        const turb = fbm(nx * 2.6, ny * 6.0 + nz * 1.2, 85, 4);
        const bandPattern =
          Math.sin(v * Math.PI * 16 + turb * 2.4) * 0.5 +
          Math.cos(v * Math.PI * 7 - turb * 1.5) * 0.3 +
          0.5;
        rgb = lerpColor([154, 98, 62], [234, 214, 184], bandPattern);
        // Great Red Spot near southern tropical belt
        const spotDx = (u - 0.35) * 3.2;
        const spotDy = (v - 0.63) * 8.5;
        const spotDist = Math.sqrt(spotDx * spotDx + spotDy * spotDy);
        if (spotDist < 0.42) {
          const spotFactor = 1 - spotDist / 0.42;
          rgb = lerpColor(rgb, [202, 74, 48], Math.pow(spotFactor, 0.7) * 0.85);
        }
      } else if (planetId === "saturn") {
        const turb = fbm(nx * 1.6, ny * 5.0 + nz * 0.8, 108, 3);
        const band = 0.5 + 0.5 * Math.sin(v * Math.PI * 18 + turb * 1.1);
        rgb = lerpColor([176, 146, 98], [236, 214, 164], band * 0.7 + turb * 0.3);
      } else if (planetId === "uranus") {
        const haze = fbm(nx * 1.2, ny * 3.2 + nz, 121, 3);
        const band = 0.5 + 0.5 * Math.cos(v * Math.PI * 6 + haze * 0.5);
        rgb = lerpColor([98, 194, 206], [168, 232, 238], band * 0.65 + haze * 0.35);
      } else if (planetId === "neptune") {
        const swirl = fbm(nx * 2.1, ny * 5.0 + nz * 1.4, 144, 4);
        const band = 0.5 + 0.5 * Math.sin(v * Math.PI * 10 + swirl * 1.8);
        rgb = lerpColor([32, 66, 168], [86, 148, 242], band * 0.7 + swirl * 0.3);
      }

      const idx = (y * width + x) * 4;
      data[idx] = rgb[0];
      data[idx + 1] = rgb[1];
      data[idx + 2] = rgb[2];
      data[idx + 3] = 255;
    }
  }

  // Add subtle crater rings on Mercury & Mars
  ctx.putImageData(img, 0, 0);
  if (planetId === "mercury" || planetId === "mars") {
    const count = planetId === "mercury" ? 48 : 20;
    for (let i = 0; i < count; i += 1) {
      const cx = rand() * width;
      const cy = (0.12 + rand() * 0.76) * height;
      const r = 2 + rand() * 8;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle =
        planetId === "mercury"
          ? "rgba(215, 208, 198, 0.22)"
          : "rgba(90, 36, 22, 0.2)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  textureCache.set(planetId, texture);
  return texture;
}

export function getPlanetBumpTexture(planetId) {
  if (typeof document === "undefined") return null;
  const key = `bump-${planetId}`;
  if (textureCache.has(key)) return textureCache.get(key);

  if (planetId !== "mercury" && planetId !== "earth" && planetId !== "mars") {
    return null;
  }

  const width = 512;
  const height = 256;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(width, height);
  const data = img.data;

  for (let y = 0; y < height; y += 1) {
    const v = y / (height - 1);
    const ny = v * 4.4;
    for (let x = 0; x < width; x += 1) {
      const u = x / width;
      const angle = u * Math.PI * 2;
      const nx = Math.cos(angle) * 2.2 + 4.0;
      const nz = Math.sin(angle) * 2.2 + 4.0;

      let elev = 0.5;
      if (planetId === "mercury") {
        const n = fbm(nx + ny * 0.4, nz + ny * 0.9, 11, 5);
        const craters = Math.pow(valueNoise2D(nx * 5, nz * 5 + ny * 4, 29), 3);
        elev = n * 0.65 + (1 - craters) * 0.35;
      } else if (planetId === "earth") {
        const continent = fbm(nx * 1.5, nz * 1.5 + ny * 1.3, 42, 5);
        elev = continent > 0.52 ? 0.45 + ((continent - 0.52) / 0.48) * 0.55 : 0.15;
      } else if (planetId === "mars") {
        elev = fbm(nx * 1.8, nz * 1.8 + ny * 1.6, 71, 5);
      }

      const val = Math.max(0, Math.min(255, Math.round(elev * 255)));
      const idx = (y * width + x) * 4;
      data[idx] = val;
      data[idx + 1] = val;
      data[idx + 2] = val;
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  textureCache.set(key, texture);
  return texture;
}

export function getEarthRoughnessTexture() {
  if (typeof document === "undefined") return null;
  const key = "earth-roughness";
  if (textureCache.has(key)) return textureCache.get(key);

  const width = 512;
  const height = 256;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(width, height);
  const data = img.data;

  for (let y = 0; y < height; y += 1) {
    const v = y / (height - 1);
    const absLat = Math.abs(v - 0.5) * 2;
    const ny = v * 4.4;
    for (let x = 0; x < width; x += 1) {
      const u = x / width;
      const angle = u * Math.PI * 2;
      const nx = Math.cos(angle) * 2.2 + 4.0;
      const nz = Math.sin(angle) * 2.2 + 4.0;

      const continent = fbm(nx * 1.5, nz * 1.5 + ny * 1.3, 42, 5);
      const detail = fbm(nx * 4.0, nz * 4.0 + ny * 3.5, 99, 3);
      const polar = absLat + (detail - 0.5) * 0.14 > 0.84;

      // Glossy oceans (~0.22), matte land/ice (~0.88)
      const roughVal = polar || continent > 0.52 ? 224 : 56;
      const idx = (y * width + x) * 4;
      data[idx] = roughVal;
      data[idx + 1] = roughVal;
      data[idx + 2] = roughVal;
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  textureCache.set(key, texture);
  return texture;
}

export function getEarthCloudsTexture() {
  if (typeof document === "undefined") return null;
  const key = "earth-clouds";
  if (textureCache.has(key)) return textureCache.get(key);

  const width = 1024;
  const height = 512;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(width, height);
  const data = img.data;

  for (let y = 0; y < height; y += 1) {
    const v = y / (height - 1);
    for (let x = 0; x < width; x += 1) {
      const u = x / width;
      const angle = u * Math.PI * 2;
      const nx = Math.cos(angle) * 2.8 + 7.0;
      const nz = Math.sin(angle) * 2.8 + 7.0;
      const n = fbm(nx, nz + v * 5.2, 211, 4);
      const alpha = n > 0.54 ? Math.min(220, Math.round(((n - 0.54) / 0.36) * 220)) : 0;
      const idx = (y * width + x) * 4;
      data[idx] = 242;
      data[idx + 1] = 248;
      data[idx + 2] = 255;
      data[idx + 3] = alpha;
    }
  }

  ctx.putImageData(img, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  textureCache.set(key, texture);
  return texture;
}

export function getRingTexture(planetId = "saturn") {
  if (typeof document === "undefined") return null;
  const key = `ring-${planetId}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const width = 512;
  const height = 16;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  for (let x = 0; x < width; x += 1) {
    const t = x / (width - 1);
    let alpha = 0;
    let color = "224, 198, 148";

    if (planetId === "saturn") {
      // C ring (0.0 - 0.22), B ring (0.22 - 0.58), Cassini Division (0.58 - 0.65), A ring (0.65 - 0.92)
      const fine = 0.8 + 0.2 * Math.sin(t * 170) * Math.cos(t * 73);
      if (t > 0.04 && t < 0.22) {
        alpha = 0.24 * fine;
        color = "168, 144, 112";
      } else if (t >= 0.22 && t < 0.58) {
        alpha = (0.72 + 0.16 * Math.sin(t * 45)) * fine;
        color = "232, 206, 158";
      } else if (t >= 0.58 && t < 0.65) {
        // Cassini Division
        alpha = 0.06;
        color = "110, 96, 78";
      } else if (t >= 0.65 && t < 0.91) {
        // Encke gap at ~0.84
        if (t > 0.83 && t < 0.85) {
          alpha = 0.08;
        } else {
          alpha = 0.55 * fine;
        }
        color = "208, 186, 148";
      } else if (t >= 0.94 && t < 0.96) {
        alpha = 0.28;
        color = "218, 196, 158";
      }
    } else {
      // Uranus subtle epsilon/delta rings
      const band = Math.sin(t * 50) > 0.45 ? 0.28 : 0.05;
      alpha = t > 0.2 && t < 0.9 ? band : 0;
      color = "126, 214, 223";
    }

    ctx.fillStyle = `rgba(${color}, ${Math.max(0, Math.min(1, alpha))})`;
    ctx.fillRect(x, 0, 1, height);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  textureCache.set(key, texture);
  return texture;
}

export function disposeCachedTextures() {
  textureCache.forEach((tex) => tex.dispose());
  textureCache.clear();
}
