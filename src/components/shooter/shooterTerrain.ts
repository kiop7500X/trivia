import * as THREE from 'three';

/**
 * Organic non-square irregular canyon perimeter radius at a given polar angle (radians).
 * Produces a winding desert basin between ~47m and ~71m radius (never a square box).
 */
export function arenaRadiusAt(angle: number): number {
  return (
    58 +
    Math.sin(angle * 3 + 0.3) * 7.5 +
    Math.cos(angle * 2 - 0.7) * 5.8 +
    Math.sin(angle * 5 + 1.1) * 3.2
  );
}

/**
 * Deterministic continuous heightfield for the tactical shooter arena.
 * Creates real slopes, valleys, hills, sniper ridges, and gentle dunes
 * so the map is never flat while keeping every area walkable.
 */
export function terrainHeightAt(x: number, z: number): number {
  const distFromCenter = Math.hypot(x, z);
  const angle = Math.atan2(z, x);
  const borderR = arenaRadiusAt(angle);

  // Smooth rolling compound hills (up to ~+4.2m ridges and -1.8m dips)
  const wave1 = Math.sin(x * 0.055 + 0.4) * Math.cos(z * 0.05 - 0.3) * 2.1;
  const wave2 = Math.sin((x + z) * 0.085) * 0.85;
  const wave3 = Math.cos(x * 0.12 - z * 0.09) * 0.4;

  // Raised northern sniper ridge
  const northRidge = Math.exp(-((z + 34) ** 2) / 180) * Math.exp(-(x ** 2) / 1600) * 3.4;

  // Raised southern vantage plateau
  const southHill = Math.exp(-((z - 34) ** 2) / 210) * Math.exp(-(x ** 2) / 1800) * 2.4;

  // Flank hills & central valley dip
  const eastBump = Math.exp(-((x - 30) ** 2 + (z - 4) ** 2) / 260) * 2.6;
  const westBump = Math.exp(-((x + 30) ** 2 + (z + 4) ** 2) / 260) * 2.5;
  const centerDip = -Math.exp(-(x ** 2 + z ** 2) / 140) * 0.9;

  // Natural rocky canyon bowl rising smoothly beyond the irregular perimeter
  const outerDist = distFromCenter - borderR;
  const outerLift =
    outerDist > 0
      ? Math.min(30, outerDist ** 1.32 * 0.22 + Math.sin(x * 0.04) * Math.cos(z * 0.04) * 4.5)
      : 0;

  return wave1 + wave2 + wave3 + northRidge + southHill + eastBump + westBump + centerDip + outerLift;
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
