import * as THREE from 'three';

/**
 * Organic non-square irregular canyon perimeter radius at a given polar angle (radians).
 * Produces a winding desert basin between ~47m and ~71m radius (never a square box).
 */
export function arenaRadiusAt(angle: number): number {
  return (
    56 +
    Math.sin(angle * 2 + 0.15) * 11.5 +
    Math.cos(angle * 3 - 0.55) * 8.2 +
    Math.sin(angle * 4 + 0.9) * 4.5 +
    Math.cos(angle * 5 - 1.2) * 2.6
  );
}

/**
 * Deterministic continuous heightfield for the tactical shooter arena.
 * Features:
 * - Elongated non-square canyon perimeter
 * - Deep sunken central combat pit/valley (~ -2.9m) with smooth walkable slopes
 * - Secondary sunken drainage trench on the west/east mid approaches
 * - Elevated North sniper ridge & South command plateau
 * - Clear walkable Left (x ~ -38) and Right (x ~ +38) flanking paths
 */
export function terrainHeightAt(x: number, z: number): number {
  const distFromCenter = Math.hypot(x, z);
  const angle = Math.atan2(z, x);
  const borderR = arenaRadiusAt(angle);

  // Subtle natural rolling desert terrain
  const wave1 = Math.sin(x * 0.052 + 0.4) * Math.cos(z * 0.048 - 0.25) * 1.45;
  const wave2 = Math.sin((x - z) * 0.08) * 0.55;

  // Raised northern sniper ridge & southern vantage plateau
  const northRidge = Math.exp(-((z + 36) ** 2) / 160) * Math.exp(-(x ** 2) / 1500) * 3.6;
  const southHill = Math.exp(-((z - 36) ** 2) / 190) * Math.exp(-(x ** 2) / 1500) * 2.6;

  // Pronounced sunken central lower pit/trench (walkable lower deck!)
  const centerPit = -Math.exp(-((x ** 2) / 165 + (z ** 2) / 120)) * 2.95;

  // Sunken east-west connecting trench leading into the pit
  const crossTrench =
    -Math.exp(-(z ** 2) / 26) * Math.exp(-(x ** 2) / 680) * 1.35;

  // Flank elevated berms framing the left/right corridors
  const eastBerm = Math.exp(-((x - 26) ** 2 + (z + 6) ** 2) / 150) * 2.4;
  const westBerm = Math.exp(-((x + 26) ** 2 + (z - 6) ** 2) / 150) * 2.4;

  // Smooth carved Left & Right side flanking lanes (x ≈ -38 and x ≈ +38)
  const leftLaneMask = Math.exp(-((x + 39) ** 2) / 36) * Math.exp(-(z ** 2) / 1100);
  const rightLaneMask = Math.exp(-((x - 39) ** 2) / 36) * Math.exp(-(z ** 2) / 1100);
  const flankCarve = -(leftLaneMask + rightLaneMask) * 1.05;

  // Natural rocky canyon bowl rising steeply beyond the irregular perimeter
  const outerDist = distFromCenter - borderR;
  const outerLift =
    outerDist > 0
      ? Math.min(32, outerDist ** 1.34 * 0.24 + Math.sin(x * 0.04) * Math.cos(z * 0.04) * 4.5)
      : 0;

  return (
    wave1 +
    wave2 +
    northRidge +
    southHill +
    centerPit +
    crossTrench +
    eastBerm +
    westBerm +
    flankCarve +
    outerLift
  );
}

/**
 * Creates a displaced high-detail rectangular mesh (used for expansive outer desert terrain).
 */
export function buildDisplacedTerrainMesh(
  size: number,
  segments: number,
  material: THREE.Material,
  tintStrength = 0.25
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(size, size, segments, segments);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cLow = new THREE.Color(0x8a7d6c);
  const cMid = new THREE.Color(0xffffff);
  const cHigh = new THREE.Color(0xcab69b);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = terrainHeightAt(x, z);
    pos.setY(i, y);

    const hNorm = THREE.MathUtils.clamp((y + 2.0) / 8.0, 0, 1);
    if (hNorm < 0.5) {
      tmp.lerpColors(cLow, cMid, hNorm * 2);
    } else {
      tmp.lerpColors(cMid, cHigh, (hNorm - 0.5) * 2);
    }
    colors[i * 3] = THREE.MathUtils.lerp(1, tmp.r, tintStrength);
    colors[i * 3 + 1] = THREE.MathUtils.lerp(1, tmp.g, tintStrength);
    colors[i * 3 + 2] = THREE.MathUtils.lerp(1, tmp.b, tintStrength);
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Creates a smooth organic non-square displaced basin ground mesh matching arenaRadiusAt(angle).
 */
export function buildOrganicArenaGround(
  rings: number,
  radialSegments: number,
  material: THREE.Material,
  tintStrength = 0.36
): THREE.Mesh {
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const cLow = new THREE.Color(0x847664);
  const cMid = new THREE.Color(0xffffff);
  const cHigh = new THREE.Color(0xc7b194);
  const tmp = new THREE.Color();

  for (let r = 0; r <= rings; r++) {
    const t = r / rings;
    for (let s = 0; s <= radialSegments; s++) {
      const angle = (s / radialSegments) * Math.PI * 2;
      const maxR = arenaRadiusAt(angle) + 8;
      const rad = t * maxR;
      const x = Math.cos(angle) * rad;
      const z = Math.sin(angle) * rad;
      const y = terrainHeightAt(x, z);

      positions.push(x, y, z);
      uvs.push(x / 6.5, z / 6.5);

      const hNorm = THREE.MathUtils.clamp((y + 2.0) / 8.0, 0, 1);
      if (hNorm < 0.5) {
        tmp.lerpColors(cLow, cMid, hNorm * 2);
      } else {
        tmp.lerpColors(cMid, cHigh, (hNorm - 0.5) * 2);
      }
      colors.push(
        THREE.MathUtils.lerp(1, tmp.r, tintStrength),
        THREE.MathUtils.lerp(1, tmp.g, tintStrength),
        THREE.MathUtils.lerp(1, tmp.b, tintStrength)
      );
    }
  }

  const rowLen = radialSegments + 1;
  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < radialSegments; s++) {
      const a = r * rowLen + s;
      const b = a + rowLen;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, d, b);
      indices.push(d, c, b);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  return mesh;
}
