import * as THREE from 'three';
import { EditableMesh, PrimitiveType, Vec3 } from '../types';

export function cloneMesh(mesh: EditableMesh): EditableMesh {
  return {
    vertices: mesh.vertices.map((v) => [v[0], v[1], v[2]] as Vec3),
    faces: mesh.faces.map((f) => [...f]),
    vertexColors: mesh.vertexColors
      ? mesh.vertexColors.map((c) => [c[0], c[1], c[2]] as Vec3)
      : undefined,
  };
}

export function edgeKey(a: number, b: number): string {
  return a < b ? `${a}_${b}` : `${b}_${a}`;
}

export function getEdges(mesh: EditableMesh): [number, number][] {
  const seen = new Set<string>();
  const edges: [number, number][] = [];
  for (const face of mesh.faces) {
    const n = face.length;
    for (let i = 0; i < n; i++) {
      const a = face[i];
      const b = face[(i + 1) % n];
      const key = edgeKey(a, b);
      if (!seen.has(key)) {
        seen.add(key);
        edges.push(a < b ? [a, b] : [b, a]);
      }
    }
  }
  return edges;
}

export function computeFaceCenter(mesh: EditableMesh, face: number[]): Vec3 {
  let x = 0,
    y = 0,
    z = 0;
  for (const vi of face) {
    const v = mesh.vertices[vi];
    if (!v) continue;
    x += v[0];
    y += v[1];
    z += v[2];
  }
  const n = face.length || 1;
  return [x / n, y / n, z / n];
}

export function computeFaceNormal(mesh: EditableMesh, face: number[]): Vec3 {
  if (face.length < 3) return [0, 1, 0];
  // Newell's method for robust polygon normal
  let nx = 0,
    ny = 0,
    nz = 0;
  const n = face.length;
  for (let i = 0; i < n; i++) {
    const curr = mesh.vertices[face[i]];
    const next = mesh.vertices[face[(i + 1) % n]];
    if (!curr || !next) continue;
    nx += (curr[1] - next[1]) * (curr[2] + next[2]);
    ny += (curr[2] - next[2]) * (curr[0] + next[0]);
    nz += (curr[0] - next[0]) * (curr[1] + next[1]);
  }
  const len = Math.hypot(nx, ny, nz);
  if (len < 1e-8) return [0, 1, 0];
  return [nx / len, ny / len, nz / len];
}

export function computeVertexNormals(mesh: EditableMesh): Vec3[] {
  const normals: Vec3[] = mesh.vertices.map(() => [0, 0, 0]);
  for (const face of mesh.faces) {
    const fn = computeFaceNormal(mesh, face);
    for (const vi of face) {
      if (normals[vi]) {
        normals[vi][0] += fn[0];
        normals[vi][1] += fn[1];
        normals[vi][2] += fn[2];
      }
    }
  }
  for (let i = 0; i < normals.length; i++) {
    const len = Math.hypot(normals[i][0], normals[i][1], normals[i][2]);
    if (len > 1e-8) {
      normals[i][0] /= len;
      normals[i][1] /= len;
      normals[i][2] /= len;
    } else {
      normals[i] = [0, 1, 0];
    }
  }
  return normals;
}

export interface BuiltGeometry {
  geometry: THREE.BufferGeometry;
  triToFace: number[];
  triangleCount: number;
  hasVertexColors: boolean;
}

export function buildBufferGeometry(
  mesh: EditableMesh,
  flatShading: boolean
): BuiltGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const triToFace: number[] = [];
  const hasVColors = Boolean(
    mesh.vertexColors && mesh.vertexColors.length === mesh.vertices.length
  );

  const vertNormals = flatShading ? null : computeVertexNormals(mesh);

  for (let fi = 0; fi < mesh.faces.length; fi++) {
    const face = mesh.faces[fi];
    if (face.length < 3) continue;
    const fn = computeFaceNormal(mesh, face);

    // Triplanar-style UV projection based on dominant face normal axis
    const ax = Math.abs(fn[0]), ay = Math.abs(fn[1]), az = Math.abs(fn[2]);
    const projUV = (v: Vec3): [number, number] => {
      if (ay >= ax && ay >= az) return [v[0] * 0.5 + 0.5, v[2] * 0.5 + 0.5];
      if (ax >= ay && ax >= az) return [v[2] * 0.5 + 0.5, v[1] * 0.5 + 0.5];
      return [v[0] * 0.5 + 0.5, v[1] * 0.5 + 0.5];
    };

    const i0 = face[0];
    const v0 = mesh.vertices[i0];
    if (!v0) continue;

    for (let i = 1; i < face.length - 1; i++) {
      const i1 = face[i];
      const i2 = face[i + 1];
      const v1 = mesh.vertices[i1];
      const v2 = mesh.vertices[i2];
      if (!v1 || !v2) continue;

      positions.push(
        v0[0], v0[1], v0[2],
        v1[0], v1[1], v1[2],
        v2[0], v2[1], v2[2]
      );

      if (flatShading || !vertNormals) {
        normals.push(
          fn[0], fn[1], fn[2],
          fn[0], fn[1], fn[2],
          fn[0], fn[1], fn[2]
        );
      } else {
        const n0 = vertNormals[i0] ?? fn;
        const n1 = vertNormals[i1] ?? fn;
        const n2 = vertNormals[i2] ?? fn;
        normals.push(
          n0[0], n0[1], n0[2],
          n1[0], n1[1], n1[2],
          n2[0], n2[1], n2[2]
        );
      }

      const [u0, w0] = projUV(v0);
      const [u1, w1] = projUV(v1);
      const [u2, w2] = projUV(v2);
      uvs.push(u0, w0, u1, w1, u2, w2);

      if (hasVColors && mesh.vertexColors) {
        const c0 = mesh.vertexColors[i0] ?? [1, 1, 1];
        const c1 = mesh.vertexColors[i1] ?? [1, 1, 1];
        const c2 = mesh.vertexColors[i2] ?? [1, 1, 1];
        colors.push(
          c0[0], c0[1], c0[2],
          c1[0], c1[1], c1[2],
          c2[0], c2[1], c2[2]
        );
      }

      triToFace.push(fi);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  if (hasVColors) {
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  }
  geometry.computeBoundingSphere();
  geometry.computeBoundingBox();

  return {
    geometry,
    triToFace,
    triangleCount: triToFace.length,
    hasVertexColors: hasVColors,
  };
}

export function buildEdgeLineGeometry(mesh: EditableMesh): THREE.BufferGeometry {
  const edges = getEdges(mesh);
  const positions: number[] = [];
  for (const [a, b] of edges) {
    const va = mesh.vertices[a];
    const vb = mesh.vertices[b];
    if (!va || !vb) continue;
    positions.push(va[0], va[1], va[2], vb[0], vb[1], vb[2]);
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return geom;
}

export function buildSelectedFacesGeometry(
  mesh: EditableMesh,
  selectedFaces: number[]
): THREE.BufferGeometry {
  const positions: number[] = [];
  for (const fi of selectedFaces) {
    const face = mesh.faces[fi];
    if (!face || face.length < 3) continue;
    const fn = computeFaceNormal(mesh, face);
    const eps = 0.0025;
    const v0 = mesh.vertices[face[0]];
    if (!v0) continue;
    for (let i = 1; i < face.length - 1; i++) {
      const v1 = mesh.vertices[face[i]];
      const v2 = mesh.vertices[face[i + 1]];
      if (!v1 || !v2) continue;
      positions.push(
        v0[0] + fn[0] * eps, v0[1] + fn[1] * eps, v0[2] + fn[2] * eps,
        v1[0] + fn[0] * eps, v1[1] + fn[1] * eps, v1[2] + fn[2] * eps,
        v2[0] + fn[0] * eps, v2[1] + fn[1] * eps, v2[2] + fn[2] * eps
      );
    }
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return geom;
}

export function fromThreeGeometry(
  geometry: THREE.BufferGeometry,
  weldEpsilon = 1e-4
): EditableMesh {
  const posAttr = geometry.getAttribute('position');
  if (!posAttr) return createCube();

  const vertices: Vec3[] = [];
  const map = new Map<string, number>();

  const getOrAdd = (x: number, y: number, z: number): number => {
    const kx = Math.round(x / weldEpsilon);
    const ky = Math.round(y / weldEpsilon);
    const kz = Math.round(z / weldEpsilon);
    const key = `${kx}_${ky}_${kz}`;
    const existing = map.get(key);
    if (existing !== undefined) return existing;
    const idx = vertices.length;
    vertices.push([x, y, z]);
    map.set(key, idx);
    return idx;
  };

  const faces: number[][] = [];
  const index = geometry.getIndex();

  if (index) {
    for (let i = 0; i < index.count; i += 3) {
      const a = index.getX(i);
      const b = index.getX(i + 1);
      const c = index.getX(i + 2);
      const ia = getOrAdd(posAttr.getX(a), posAttr.getY(a), posAttr.getZ(a));
      const ib = getOrAdd(posAttr.getX(b), posAttr.getY(b), posAttr.getZ(b));
      const ic = getOrAdd(posAttr.getX(c), posAttr.getY(c), posAttr.getZ(c));
      if (ia !== ib && ib !== ic && ic !== ia) {
        faces.push([ia, ib, ic]);
      }
    }
  } else {
    for (let i = 0; i < posAttr.count; i += 3) {
      const ia = getOrAdd(posAttr.getX(i), posAttr.getY(i), posAttr.getZ(i));
      const ib = getOrAdd(posAttr.getX(i + 1), posAttr.getY(i + 1), posAttr.getZ(i + 1));
      const ic = getOrAdd(posAttr.getX(i + 2), posAttr.getY(i + 2), posAttr.getZ(i + 2));
      if (ia !== ib && ib !== ic && ic !== ia) {
        faces.push([ia, ib, ic]);
      }
    }
  }

  return { vertices, faces };
}

/* ==================== PRIMITIVES (CLEAN QUAD TOPOLOGY) ==================== */

export function createCube(size = 1.6): EditableMesh {
  const h = size / 2;
  const vertices: Vec3[] = [
    [-h, -h, h],  // 0
    [h, -h, h],   // 1
    [h, h, h],    // 2
    [-h, h, h],   // 3
    [-h, -h, -h], // 4
    [h, -h, -h],  // 5
    [h, h, -h],   // 6
    [-h, h, -h],  // 7
  ];
  const faces: number[][] = [
    [0, 1, 2, 3], // front (+Z)
    [5, 4, 7, 6], // back (-Z)
    [4, 0, 3, 7], // left (-X)
    [1, 5, 6, 2], // right (+X)
    [3, 2, 6, 7], // top (+Y)
    [4, 5, 1, 0], // bottom (-Y)
  ];
  return { vertices, faces };
}

export function createPlane(size = 2.4, segments = 2): EditableMesh {
  const vertices: Vec3[] = [];
  const faces: number[][] = [];
  const half = size / 2;
  for (let z = 0; z <= segments; z++) {
    for (let x = 0; x <= segments; x++) {
      const px = -half + (x / segments) * size;
      const pz = -half + (z / segments) * size;
      vertices.push([px, 0, pz]);
    }
  }
  const stride = segments + 1;
  for (let z = 0; z < segments; z++) {
    for (let x = 0; x < segments; x++) {
      const a = z * stride + x;
      const b = a + 1;
      const c = a + stride + 1;
      const d = a + stride;
      faces.push([a, d, c, b]); // +Y normal
    }
  }
  return { vertices, faces };
}

export function createSphere(radius = 0.95, widthSegs = 16, heightSegs = 12): EditableMesh {
  const vertices: Vec3[] = [];
  const faces: number[][] = [];

  // Top pole
  vertices.push([0, radius, 0]);
  // Intermediate rings
  for (let y = 1; y < heightSegs; y++) {
    const phi = (y / heightSegs) * Math.PI;
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);
    for (let x = 0; x < widthSegs; x++) {
      const theta = (x / widthSegs) * Math.PI * 2;
      vertices.push([
        radius * sinPhi * Math.cos(theta),
        radius * cosPhi,
        radius * sinPhi * Math.sin(theta),
      ]);
    }
  }
  // Bottom pole
  const bottomIdx = vertices.length;
  vertices.push([0, -radius, 0]);

  // Top cap triangles
  for (let x = 0; x < widthSegs; x++) {
    const next = (x + 1) % widthSegs;
    faces.push([0, 1 + next, 1 + x]);
  }
  // Middle quads
  for (let y = 0; y < heightSegs - 2; y++) {
    const rowA = 1 + y * widthSegs;
    const rowB = 1 + (y + 1) * widthSegs;
    for (let x = 0; x < widthSegs; x++) {
      const next = (x + 1) % widthSegs;
      faces.push([rowA + x, rowA + next, rowB + next, rowB + x]);
    }
  }
  // Bottom cap triangles
  const lastRow = 1 + (heightSegs - 2) * widthSegs;
  for (let x = 0; x < widthSegs; x++) {
    const next = (x + 1) % widthSegs;
    faces.push([lastRow + x, lastRow + next, bottomIdx]);
  }

  return { vertices, faces };
}

export function createCylinder(radius = 0.8, height = 1.8, segs = 16): EditableMesh {
  const vertices: Vec3[] = [];
  const faces: number[][] = [];
  const h = height / 2;

  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    vertices.push([Math.cos(a) * radius, h, Math.sin(a) * radius]);
  }
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    vertices.push([Math.cos(a) * radius, -h, Math.sin(a) * radius]);
  }

  // Side quads
  for (let i = 0; i < segs; i++) {
    const next = (i + 1) % segs;
    faces.push([i, next, segs + next, segs + i]);
  }
  // Top n-gon cap (+Y)
  const topCap: number[] = [];
  for (let i = segs - 1; i >= 0; i--) topCap.push(i);
  faces.push(topCap);
  // Bottom n-gon cap (-Y)
  const botCap: number[] = [];
  for (let i = 0; i < segs; i++) botCap.push(segs + i);
  faces.push(botCap);

  return { vertices, faces };
}

export function createCone(radius = 0.9, height = 1.8, segs = 16): EditableMesh {
  const vertices: Vec3[] = [];
  const faces: number[][] = [];
  const h = height / 2;

  vertices.push([0, h, 0]); // apex = 0
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    vertices.push([Math.cos(a) * radius, -h, Math.sin(a) * radius]);
  }

  for (let i = 0; i < segs; i++) {
    const next = (i + 1) % segs;
    faces.push([0, 1 + next, 1 + i]);
  }
  const base: number[] = [];
  for (let i = 0; i < segs; i++) base.push(1 + i);
  faces.push(base);

  return { vertices, faces };
}

export function createTorus(
  majorRadius = 0.85,
  minorRadius = 0.3,
  majorSegs = 20,
  minorSegs = 12
): EditableMesh {
  const vertices: Vec3[] = [];
  const faces: number[][] = [];

  for (let i = 0; i < majorSegs; i++) {
    const u = (i / majorSegs) * Math.PI * 2;
    const cu = Math.cos(u);
    const su = Math.sin(u);
    for (let j = 0; j < minorSegs; j++) {
      const v = (j / minorSegs) * Math.PI * 2;
      const cv = Math.cos(v);
      const sv = Math.sin(v);
      const r = majorRadius + minorRadius * cv;
      vertices.push([r * cu, minorRadius * sv, r * su]);
    }
  }

  for (let i = 0; i < majorSegs; i++) {
    const nextI = (i + 1) % majorSegs;
    for (let j = 0; j < minorSegs; j++) {
      const nextJ = (j + 1) % minorSegs;
      const a = i * minorSegs + j;
      const b = nextI * minorSegs + j;
      const c = nextI * minorSegs + nextJ;
      const d = i * minorSegs + nextJ;
      faces.push([a, d, c, b]);
    }
  }

  return { vertices, faces };
}

export function createPyramid(size = 1.6, height = 1.6): EditableMesh {
  const h = size / 2;
  const hy = height / 2;
  const vertices: Vec3[] = [
    [0, hy, 0],     // 0 apex
    [-h, -hy, h],   // 1
    [h, -hy, h],    // 2
    [h, -hy, -h],   // 3
    [-h, -hy, -h],  // 4
  ];
  const faces: number[][] = [
    [0, 1, 2],
    [0, 2, 3],
    [0, 3, 4],
    [0, 4, 1],
    [4, 3, 2, 1],
  ];
  return { vertices, faces };
}

export function createIcosphere(radius = 0.95): EditableMesh {
  const t = (1 + Math.sqrt(5)) / 2;
  const raw: Vec3[] = [
    [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0],
    [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t],
    [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1],
  ];
  const vertices: Vec3[] = raw.map(([x, y, z]) => {
    const len = Math.hypot(x, y, z);
    return [(x / len) * radius, (y / len) * radius, (z / len) * radius];
  });
  const faces: number[][] = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ];
  return { vertices, faces };
}

export function createCapsule(
  radius = 0.55,
  cylinderHeight = 1.0,
  segs = 16,
  capRings = 5
): EditableMesh {
  const vertices: Vec3[] = [];
  const faces: number[][] = [];
  const halfH = cylinderHeight / 2;

  // Top pole
  vertices.push([0, halfH + radius, 0]);
  // Top hemisphere rings
  for (let r = 1; r <= capRings; r++) {
    const phi = (r / capRings) * (Math.PI / 2);
    const y = halfH + Math.cos(phi) * radius;
    const rad = Math.sin(phi) * radius;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      vertices.push([Math.cos(a) * rad, y, Math.sin(a) * rad]);
    }
  }
  // Bottom hemisphere rings
  for (let r = 0; r < capRings; r++) {
    const phi = (r / capRings) * (Math.PI / 2);
    const y = -halfH - Math.sin(phi) * radius;
    const rad = Math.cos(phi) * radius;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      vertices.push([Math.cos(a) * rad, y, Math.sin(a) * rad]);
    }
  }
  // Bottom pole
  const bottomIdx = vertices.length;
  vertices.push([0, -halfH - radius, 0]);

  // Top cap
  for (let i = 0; i < segs; i++) {
    const next = (i + 1) % segs;
    faces.push([0, 1 + next, 1 + i]);
  }
  const totalRings = capRings * 2;
  for (let r = 0; r < totalRings - 1; r++) {
    const rowA = 1 + r * segs;
    const rowB = 1 + (r + 1) * segs;
    for (let i = 0; i < segs; i++) {
      const next = (i + 1) % segs;
      faces.push([rowA + i, rowA + next, rowB + next, rowB + i]);
    }
  }
  const lastRow = 1 + (totalRings - 1) * segs;
  for (let i = 0; i < segs; i++) {
    const next = (i + 1) % segs;
    faces.push([lastRow + i, lastRow + next, bottomIdx]);
  }
  return { vertices, faces };
}

export function createTube(
  outerR = 0.9,
  innerR = 0.55,
  height = 1.6,
  segs = 20
): EditableMesh {
  const vertices: Vec3[] = [];
  const faces: number[][] = [];
  const h = height / 2;

  // 4 rings: outerTop (0), outerBot (1), innerTop (2), innerBot (3)
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const c = Math.cos(a), s = Math.sin(a);
    vertices.push([c * outerR, h, s * outerR]);
  }
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const c = Math.cos(a), s = Math.sin(a);
    vertices.push([c * outerR, -h, s * outerR]);
  }
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const c = Math.cos(a), s = Math.sin(a);
    vertices.push([c * innerR, h, s * innerR]);
  }
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const c = Math.cos(a), s = Math.sin(a);
    vertices.push([c * innerR, -h, s * innerR]);
  }

  for (let i = 0; i < segs; i++) {
    const next = (i + 1) % segs;
    const ot = i, otN = next;
    const ob = segs + i, obN = segs + next;
    const it = 2 * segs + i, itN = 2 * segs + next;
    const ib = 3 * segs + i, ibN = 3 * segs + next;

    faces.push([ot, otN, obN, ob]); // outer wall
    faces.push([itN, it, ib, ibN]); // inner wall
    faces.push([it, itN, otN, ot]); // top rim
    faces.push([ob, obN, ibN, ib]); // bottom rim
  }
  return { vertices, faces };
}

export function createGear(
  teeth = 12,
  outerR = 1.0,
  rootR = 0.78,
  holeR = 0.34,
  thickness = 0.36
): EditableMesh {
  const vertices: Vec3[] = [];
  const faces: number[][] = [];
  const h = thickness / 2;
  const steps = teeth * 4;

  // Rings: outerTop, outerBot, innerTop, innerBot
  const outerRadii: number[] = [];
  for (let i = 0; i < steps; i++) {
    const mod = i % 4;
    outerRadii.push(mod === 1 || mod === 2 ? outerR : rootR);
  }

  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    vertices.push([Math.cos(a) * outerRadii[i], h, Math.sin(a) * outerRadii[i]]);
  }
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    vertices.push([Math.cos(a) * outerRadii[i], -h, Math.sin(a) * outerRadii[i]]);
  }
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    vertices.push([Math.cos(a) * holeR, h, Math.sin(a) * holeR]);
  }
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    vertices.push([Math.cos(a) * holeR, -h, Math.sin(a) * holeR]);
  }

  for (let i = 0; i < steps; i++) {
    const next = (i + 1) % steps;
    const ot = i, otN = next;
    const ob = steps + i, obN = steps + next;
    const it = 2 * steps + i, itN = 2 * steps + next;
    const ib = 3 * steps + i, ibN = 3 * steps + next;
    faces.push([ot, otN, obN, ob]);
    faces.push([itN, it, ib, ibN]);
    faces.push([it, itN, otN, ot]);
    faces.push([ob, obN, ibN, ib]);
  }
  return { vertices, faces };
}

export function createPrimitive(type: PrimitiveType): EditableMesh {
  switch (type) {
    case 'cube':
      return createCube();
    case 'sphere':
      return createSphere();
    case 'cylinder':
      return createCylinder();
    case 'cone':
      return createCone();
    case 'torus':
      return createTorus();
    case 'plane':
      return createPlane(2.4, 2);
    case 'grid':
      return createPlane(3.6, 10);
    case 'pyramid':
      return createPyramid();
    case 'icosphere':
      return createIcosphere();
    case 'capsule':
      return createCapsule();
    case 'tube':
      return createTube();
    case 'gear':
      return createGear();
  }
}
