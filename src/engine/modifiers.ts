import { Axis, EditableMesh, Modifier, ModifierType, Vec3 } from '../types';
import {
  cloneMesh,
  computeFaceCenter,
  computeVertexNormals,
  edgeKey,
  getEdges,
} from './mesh';
import { bevelMesh } from './operations';

export function createDefaultModifier(type: ModifierType): Modifier {
  const id = `mod_${Math.random().toString(36).slice(2, 9)}`;
  switch (type) {
    case 'subdiv':
      return { id, type: 'subdiv', enabled: true, levels: 1 };
    case 'mirror':
      return { id, type: 'mirror', enabled: true, axis: 'x', offset: 0 };
    case 'bevel':
      return { id, type: 'bevel', enabled: true, amount: 0.14 };
    case 'solidify':
      return { id, type: 'solidify', enabled: true, thickness: 0.18 };
    case 'array':
      return { id, type: 'array', enabled: true, count: 3, offset: [2.2, 0, 0] };
    case 'twist':
      return { id, type: 'twist', enabled: true, axis: 'y', angle: 90 };
    case 'bend':
      return { id, type: 'bend', enabled: true, axis: 'y', angle: 45 };
    case 'taper':
      return { id, type: 'taper', enabled: true, axis: 'y', amount: 0.55 };
    case 'wave':
      return { id, type: 'wave', enabled: true, axis: 'y', amplitude: 0.25, frequency: 3.0 };
    case 'spherize':
      return { id, type: 'spherize', enabled: true, factor: 0.6 };
    case 'displace':
      return { id, type: 'displace', enabled: true, strength: 0.2, scale: 2.5 };
    case 'wireframe':
      return { id, type: 'wireframe', enabled: true, thickness: 0.06 };
  }
}

export function getModifierLabel(type: ModifierType): string {
  switch (type) {
    case 'subdiv':
      return 'Subdivision Surface';
    case 'mirror':
      return 'Mirror / Symmetry';
    case 'bevel':
      return 'Bevel / Chamfer';
    case 'solidify':
      return 'Solidify / Shell';
    case 'array':
      return 'Array / Cloner';
    case 'twist':
      return 'Twist Deformer';
    case 'bend':
      return 'Bend Deformer';
    case 'taper':
      return 'Taper Deformer';
    case 'wave':
      return 'Wave / Ripple';
    case 'spherize':
      return 'Cast / Spherize';
    case 'displace':
      return 'Displace (Noise)';
    case 'wireframe':
      return 'Wireframe Cage';
  }
}

/**
 * Single iteration of Catmull-Clark Subdivision Surface.
 */
function catmullClarkStep(mesh: EditableMesh): EditableMesh {
  const facePoints: Vec3[] = mesh.faces.map((f) => computeFaceCenter(mesh, f));

  // Build edge -> adjacent faces & endpoints
  interface EdgeInfo {
    a: number;
    b: number;
    faces: number[];
    midpoint: Vec3;
    edgePoint: Vec3;
    vertIdx: number;
  }

  const edgeMap = new Map<string, EdgeInfo>();
  const vertFaces: number[][] = mesh.vertices.map(() => []);
  const vertEdges: EdgeInfo[][] = mesh.vertices.map(() => []);

  for (let fi = 0; fi < mesh.faces.length; fi++) {
    const face = mesh.faces[fi];
    const n = face.length;
    for (let i = 0; i < n; i++) {
      const a = face[i];
      const b = face[(i + 1) % n];
      vertFaces[a].push(fi);

      const key = edgeKey(a, b);
      let info = edgeMap.get(key);
      if (!info) {
        const va = mesh.vertices[a];
        const vb = mesh.vertices[b];
        info = {
          a: Math.min(a, b),
          b: Math.max(a, b),
          faces: [],
          midpoint: [
            (va[0] + vb[0]) * 0.5,
            (va[1] + vb[1]) * 0.5,
            (va[2] + vb[2]) * 0.5,
          ],
          edgePoint: [0, 0, 0],
          vertIdx: -1,
        };
        edgeMap.set(key, info);
        vertEdges[info.a].push(info);
        vertEdges[info.b].push(info);
      }
      info.faces.push(fi);
    }
  }

  const newVertices: Vec3[] = [];

  // 1. Add updated original vertices
  for (let vi = 0; vi < mesh.vertices.length; vi++) {
    const P = mesh.vertices[vi];
    const adjFaces = vertFaces[vi];
    const adjEdges = vertEdges[vi];
    const boundaryEdges = adjEdges.filter((e) => e.faces.length === 1);

    if (boundaryEdges.length >= 2) {
      // Boundary vertex crease rule
      let mx = 0,
        my = 0,
        mz = 0;
      for (const e of boundaryEdges) {
        mx += e.midpoint[0];
        my += e.midpoint[1];
        mz += e.midpoint[2];
      }
      const k = boundaryEdges.length;
      newVertices.push([
        (P[0] + mx / k) * 0.5,
        (P[1] + my / k) * 0.5,
        (P[2] + mz / k) * 0.5,
      ]);
    } else if (adjFaces.length > 0 && adjEdges.length >= 3) {
      const n = adjFaces.length;
      let fx = 0,
        fy = 0,
        fz = 0;
      for (const fi of adjFaces) {
        fx += facePoints[fi][0];
        fy += facePoints[fi][1];
        fz += facePoints[fi][2];
      }
      fx /= n;
      fy /= n;
      fz /= n;

      let rx = 0,
        ry = 0,
        rz = 0;
      for (const e of adjEdges) {
        rx += e.midpoint[0];
        ry += e.midpoint[1];
        rz += e.midpoint[2];
      }
      rx /= adjEdges.length;
      ry /= adjEdges.length;
      rz /= adjEdges.length;

      newVertices.push([
        (fx + 2 * rx + (n - 3) * P[0]) / n,
        (fy + 2 * ry + (n - 3) * P[1]) / n,
        (fz + 2 * rz + (n - 3) * P[2]) / n,
      ]);
    } else {
      newVertices.push([...P] as Vec3);
    }
  }

  // 2. Add face points
  const facePointStart = newVertices.length;
  for (const fp of facePoints) {
    newVertices.push(fp);
  }

  // 3. Add edge points
  for (const info of edgeMap.values()) {
    const va = mesh.vertices[info.a];
    const vb = mesh.vertices[info.b];
    if (info.faces.length === 2) {
      const f0 = facePoints[info.faces[0]];
      const f1 = facePoints[info.faces[1]];
      info.edgePoint = [
        (va[0] + vb[0] + f0[0] + f1[0]) * 0.25,
        (va[1] + vb[1] + f0[1] + f1[1]) * 0.25,
        (va[2] + vb[2] + f0[2] + f1[2]) * 0.25,
      ];
    } else {
      info.edgePoint = [...info.midpoint] as Vec3;
    }
    info.vertIdx = newVertices.length;
    newVertices.push(info.edgePoint);
  }

  // 4. Build subdivided quad faces
  const newFaces: number[][] = [];
  for (let fi = 0; fi < mesh.faces.length; fi++) {
    const face = mesh.faces[fi];
    const n = face.length;
    const fpIdx = facePointStart + fi;
    for (let i = 0; i < n; i++) {
      const prev = face[(i - 1 + n) % n];
      const curr = face[i];
      const next = face[(i + 1) % n];
      const ePrev = edgeMap.get(edgeKey(prev, curr))!.vertIdx;
      const eNext = edgeMap.get(edgeKey(curr, next))!.vertIdx;
      newFaces.push([ePrev, curr, eNext, fpIdx]);
    }
  }

  return { vertices: newVertices, faces: newFaces };
}

function applyMirror(mesh: EditableMesh, axis: Axis, offset: number): EditableMesh {
  const result = cloneMesh(mesh);
  const axisIdx = axis === 'x' ? 0 : axis === 'y' ? 1 : 2;
  const vOffset = result.vertices.length;

  for (const v of mesh.vertices) {
    const mv: Vec3 = [v[0], v[1], v[2]];
    mv[axisIdx] = 2 * offset - mv[axisIdx];
    result.vertices.push(mv);
  }
  for (const face of mesh.faces) {
    // Reverse winding so mirrored normals point outward
    result.faces.push([...face].reverse().map((vi) => vi + vOffset));
  }
  return result;
}

function applySolidify(mesh: EditableMesh, thickness: number): EditableMesh {
  const result = cloneMesh(mesh);
  const normals = computeVertexNormals(mesh);
  const vOffset = mesh.vertices.length;

  // Inner shell vertices
  for (let i = 0; i < mesh.vertices.length; i++) {
    const v = mesh.vertices[i];
    const n = normals[i];
    result.vertices.push([
      v[0] - n[0] * thickness,
      v[1] - n[1] * thickness,
      v[2] - n[2] * thickness,
    ]);
  }

  // Inner shell faces (reversed winding)
  for (const face of mesh.faces) {
    result.faces.push([...face].reverse().map((vi) => vi + vOffset));
  }

  // Boundary rim quads for open edges
  const edgeCounts = new Map<string, number>();
  for (const face of mesh.faces) {
    for (let i = 0; i < face.length; i++) {
      const key = edgeKey(face[i], face[(i + 1) % face.length]);
      edgeCounts.set(key, (edgeCounts.get(key) ?? 0) + 1);
    }
  }
  for (const face of mesh.faces) {
    for (let i = 0; i < face.length; i++) {
      const a = face[i];
      const b = face[(i + 1) % face.length];
      if (edgeCounts.get(edgeKey(a, b)) === 1) {
        result.faces.push([a, a + vOffset, b + vOffset, b]);
      }
    }
  }

  return result;
}

function applyArray(mesh: EditableMesh, count: number, offset: Vec3): EditableMesh {
  const clamped = Math.max(1, Math.min(20, Math.round(count)));
  if (clamped <= 1) return mesh;
  const vertices: Vec3[] = [];
  const faces: number[][] = [];

  for (let k = 0; k < clamped; k++) {
    const base = vertices.length;
    for (const v of mesh.vertices) {
      vertices.push([
        v[0] + offset[0] * k,
        v[1] + offset[1] * k,
        v[2] + offset[2] * k,
      ]);
    }
    for (const f of mesh.faces) {
      faces.push(f.map((vi) => vi + base));
    }
  }
  return { vertices, faces };
}

function applyTwist(mesh: EditableMesh, axis: Axis, angleDeg: number): EditableMesh {
  if (Math.abs(angleDeg) < 0.01) return mesh;
  const result = cloneMesh(mesh);
  const axisIdx = axis === 'x' ? 0 : axis === 'y' ? 1 : 2;
  const a1 = (axisIdx + 1) % 3;
  const a2 = (axisIdx + 2) % 3;

  let minV = Infinity,
    maxV = -Infinity;
  for (const v of result.vertices) {
    if (v[axisIdx] < minV) minV = v[axisIdx];
    if (v[axisIdx] > maxV) maxV = v[axisIdx];
  }
  const span = Math.max(1e-4, maxV - minV);
  const totalRad = (angleDeg * Math.PI) / 180;

  for (const v of result.vertices) {
    const t = (v[axisIdx] - minV) / span - 0.5;
    const rad = t * totalRad;
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    const u = v[a1];
    const w = v[a2];
    v[a1] = u * c - w * s;
    v[a2] = u * s + w * c;
  }
  return result;
}

function applyBend(mesh: EditableMesh, axis: Axis, angleDeg: number): EditableMesh {
  if (Math.abs(angleDeg) < 0.1) return mesh;
  const result = cloneMesh(mesh);
  const axisIdx = axis === 'x' ? 0 : axis === 'y' ? 1 : 2;
  const bendDirIdx = (axisIdx + 1) % 3;

  let minV = Infinity,
    maxV = -Infinity;
  for (const v of result.vertices) {
    if (v[axisIdx] < minV) minV = v[axisIdx];
    if (v[axisIdx] > maxV) maxV = v[axisIdx];
  }
  const span = Math.max(1e-4, maxV - minV);
  const mid = (minV + maxV) * 0.5;
  const totalRad = (angleDeg * Math.PI) / 180;
  const radius = span / totalRad;

  for (const v of result.vertices) {
    const along = v[axisIdx] - mid;
    const theta = along / radius;
    const r = radius - v[bendDirIdx];
    v[axisIdx] = mid + Math.sin(theta) * r;
    v[bendDirIdx] = radius - Math.cos(theta) * r;
  }
  return result;
}

function applyTaper(mesh: EditableMesh, axis: Axis, amount: number): EditableMesh {
  const result = cloneMesh(mesh);
  const axisIdx = axis === 'x' ? 0 : axis === 'y' ? 1 : 2;
  const a1 = (axisIdx + 1) % 3;
  const a2 = (axisIdx + 2) % 3;
  let minV = Infinity, maxV = -Infinity;
  for (const v of result.vertices) {
    if (v[axisIdx] < minV) minV = v[axisIdx];
    if (v[axisIdx] > maxV) maxV = v[axisIdx];
  }
  const span = Math.max(1e-4, maxV - minV);
  for (const v of result.vertices) {
    const t = (v[axisIdx] - minV) / span; // 0..1
    const factor = Math.max(0.02, 1 - t * amount);
    v[a1] *= factor;
    v[a2] *= factor;
  }
  return result;
}

function applyWave(
  mesh: EditableMesh,
  axis: Axis,
  amplitude: number,
  frequency: number
): EditableMesh {
  const result = cloneMesh(mesh);
  const axisIdx = axis === 'x' ? 0 : axis === 'y' ? 1 : 2;
  const a1 = (axisIdx + 1) % 3;
  const a2 = (axisIdx + 2) % 3;
  for (const v of result.vertices) {
    const r = Math.hypot(v[a1], v[a2]);
    v[axisIdx] += Math.sin(r * frequency) * amplitude;
  }
  return result;
}

function applySpherize(mesh: EditableMesh, factor: number): EditableMesh {
  const result = cloneMesh(mesh);
  if (result.vertices.length === 0) return result;
  let cx = 0, cy = 0, cz = 0;
  for (const v of result.vertices) {
    cx += v[0]; cy += v[1]; cz += v[2];
  }
  cx /= result.vertices.length;
  cy /= result.vertices.length;
  cz /= result.vertices.length;

  let avgR = 0;
  for (const v of result.vertices) {
    avgR += Math.hypot(v[0] - cx, v[1] - cy, v[2] - cz);
  }
  avgR /= result.vertices.length;

  const t = Math.max(0, Math.min(1, factor));
  for (const v of result.vertices) {
    const dx = v[0] - cx, dy = v[1] - cy, dz = v[2] - cz;
    const len = Math.hypot(dx, dy, dz) || 1;
    const sx = cx + (dx / len) * avgR;
    const sy = cy + (dy / len) * avgR;
    const sz = cz + (dz / len) * avgR;
    v[0] = v[0] + (sx - v[0]) * t;
    v[1] = v[1] + (sy - v[1]) * t;
    v[2] = v[2] + (sz - v[2]) * t;
  }
  return result;
}

function applyDisplace(
  mesh: EditableMesh,
  strength: number,
  scale: number
): EditableMesh {
  const result = cloneMesh(mesh);
  const normals = computeVertexNormals(result);
  for (let i = 0; i < result.vertices.length; i++) {
    const v = result.vertices[i];
    const n = normals[i];
    // Deterministic smooth 3D trigonometric procedural noise
    const noise =
      Math.sin(v[0] * scale) * Math.cos(v[1] * scale) +
      Math.sin(v[1] * scale * 1.7 + v[2] * scale) * 0.5 +
      Math.cos(v[2] * scale * 2.3 - v[0] * scale) * 0.25;
    const d = noise * strength * 0.5;
    v[0] += n[0] * d;
    v[1] += n[1] * d;
    v[2] += n[2] * d;
  }
  return result;
}

function applyWireframe(mesh: EditableMesh, thickness: number): EditableMesh {
  const edges = getEdges(mesh);
  // Guard performance on very dense meshes
  const maxEdges = Math.min(edges.length, 600);
  const r = Math.max(0.01, Math.min(0.25, thickness));
  const vertices: Vec3[] = [];
  const faces: number[][] = [];

  for (let ei = 0; ei < maxEdges; ei++) {
    const [aIdx, bIdx] = edges[ei];
    const a = mesh.vertices[aIdx];
    const b = mesh.vertices[bIdx];
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-5) continue;
    const dir: Vec3 = [dx / len, dy / len, dz / len];
    const ref: Vec3 = Math.abs(dir[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    let ux = ref[1] * dir[2] - ref[2] * dir[1];
    let uy = ref[2] * dir[0] - ref[0] * dir[2];
    let uz = ref[0] * dir[1] - ref[1] * dir[0];
    const uLen = Math.hypot(ux, uy, uz) || 1;
    ux /= uLen; uy /= uLen; uz /= uLen;
    const vx = dir[1] * uz - dir[2] * uy;
    const vy = dir[2] * ux - dir[0] * uz;
    const vz = dir[0] * uy - dir[1] * ux;

    const base = vertices.length;
    const dirs: [number, number][] = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    for (const [cu, cv] of dirs) {
      vertices.push([
        a[0] + (ux * cu + vx * cv) * r,
        a[1] + (uy * cu + vy * cv) * r,
        a[2] + (uz * cu + vz * cv) * r,
      ]);
    }
    for (const [cu, cv] of dirs) {
      vertices.push([
        b[0] + (ux * cu + vx * cv) * r,
        b[1] + (uy * cu + vy * cv) * r,
        b[2] + (uz * cu + vz * cv) * r,
      ]);
    }
    for (let k = 0; k < 4; k++) {
      const next = (k + 1) % 4;
      faces.push([base + k, base + next, base + 4 + next, base + 4 + k]);
    }
    faces.push([base + 3, base + 2, base + 1, base]);
    faces.push([base + 4, base + 5, base + 6, base + 7]);
  }

  return { vertices, faces };
}

/**
 * Evaluate a non-destructive modifier stack in order.
 */
export function evaluateModifierStack(
  baseMesh: EditableMesh,
  modifiers: Modifier[]
): EditableMesh {
  let current = baseMesh;
  for (const mod of modifiers) {
    if (!mod.enabled) continue;
    switch (mod.type) {
      case 'subdiv': {
        const levels = Math.max(1, Math.min(3, Math.round(mod.levels)));
        for (let i = 0; i < levels; i++) {
          if (current.faces.length > 12000) break;
          current = catmullClarkStep(current);
        }
        break;
      }
      case 'mirror':
        current = applyMirror(current, mod.axis, mod.offset);
        break;
      case 'bevel':
        if (current.faces.length <= 4000) {
          current = bevelMesh(current, mod.amount);
        }
        break;
      case 'solidify':
        current = applySolidify(current, mod.thickness);
        break;
      case 'array':
        current = applyArray(current, mod.count, mod.offset);
        break;
      case 'twist':
        current = applyTwist(current, mod.axis, mod.angle);
        break;
      case 'bend':
        current = applyBend(current, mod.axis, mod.angle);
        break;
      case 'taper':
        current = applyTaper(current, mod.axis, mod.amount);
        break;
      case 'wave':
        current = applyWave(current, mod.axis, mod.amplitude, mod.frequency);
        break;
      case 'spherize':
        current = applySpherize(current, mod.factor);
        break;
      case 'displace':
        current = applyDisplace(current, mod.strength, mod.scale);
        break;
      case 'wireframe':
        current = applyWireframe(current, mod.thickness);
        break;
    }
  }
  return current;
}
