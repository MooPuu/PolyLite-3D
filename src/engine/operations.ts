import * as THREE from 'three';
import {
  Axis,
  EditableMesh,
  SceneObject,
  SculptSettings,
  SubObjectMode,
  TexturePaintSettings,
  Vec3,
} from '../types';
import {
  cloneMesh,
  computeFaceCenter,
  computeFaceNormal,
  computeVertexNormals,
  edgeKey,
  getEdges,
} from './mesh';

export interface MeshOpResult {
  mesh: EditableMesh;
  selectedVertices?: number[];
  selectedEdges?: number[];
  selectedFaces?: number[];
}

/**
 * Remove vertices not referenced by any face and remap face indices.
 */
export function compactMesh(mesh: EditableMesh): EditableMesh {
  const used = new Set<number>();
  for (const f of mesh.faces) {
    for (const v of f) used.add(v);
  }
  const remap = new Map<number, number>();
  const vertices: Vec3[] = [];
  for (let i = 0; i < mesh.vertices.length; i++) {
    if (used.has(i)) {
      remap.set(i, vertices.length);
      vertices.push([...mesh.vertices[i]] as Vec3);
    }
  }
  const faces = mesh.faces
    .map((f) => f.map((v) => remap.get(v)!))
    .filter((f) => f.length >= 3);
  return { vertices, faces };
}

/* ==================== SELECTION HELPERS ==================== */

export function invertSubSelection(
  mesh: EditableMesh,
  subMode: SubObjectMode,
  selected: number[]
): number[] {
  const set = new Set(selected);
  const total =
    subMode === 'vertex'
      ? mesh.vertices.length
      : subMode === 'edge'
      ? getEdges(mesh).length
      : mesh.faces.length;
  const out: number[] = [];
  for (let i = 0; i < total; i++) {
    if (!set.has(i)) out.push(i);
  }
  return out;
}

/**
 * Grow Selection (Blender Ctrl + Numpad +)
 */
export function growSubSelection(
  mesh: EditableMesh,
  subMode: SubObjectMode,
  selected: number[]
): number[] {
  if (selected.length === 0) return [];
  const set = new Set(selected);

  if (subMode === 'vertex') {
    const next = new Set(set);
    for (const face of mesh.faces) {
      for (let i = 0; i < face.length; i++) {
        const a = face[i];
        const b = face[(i + 1) % face.length];
        if (set.has(a)) next.add(b);
        if (set.has(b)) next.add(a);
      }
    }
    return Array.from(next);
  }

  if (subMode === 'edge') {
    const edges = getEdges(mesh);
    const activeVerts = new Set<number>();
    for (const ei of set) {
      const e = edges[ei];
      if (e) {
        activeVerts.add(e[0]);
        activeVerts.add(e[1]);
      }
    }
    const next = new Set(set);
    edges.forEach(([a, b], idx) => {
      if (activeVerts.has(a) || activeVerts.has(b)) next.add(idx);
    });
    return Array.from(next);
  }

  // face mode: any face sharing a vertex with a selected face
  const activeVerts = new Set<number>();
  for (const fi of set) {
    const f = mesh.faces[fi];
    if (f) f.forEach((v) => activeVerts.add(v));
  }
  const next = new Set(set);
  mesh.faces.forEach((f, idx) => {
    if (f.some((v) => activeVerts.has(v))) next.add(idx);
  });
  return Array.from(next);
}

/**
 * Shrink Selection (Blender Ctrl + Numpad -)
 */
export function shrinkSubSelection(
  mesh: EditableMesh,
  subMode: SubObjectMode,
  selected: number[]
): number[] {
  if (selected.length === 0) return [];
  const set = new Set(selected);

  if (subMode === 'vertex') {
    const neighbors = new Map<number, Set<number>>();
    for (const face of mesh.faces) {
      for (let i = 0; i < face.length; i++) {
        const a = face[i];
        const b = face[(i + 1) % face.length];
        if (!neighbors.has(a)) neighbors.set(a, new Set());
        if (!neighbors.has(b)) neighbors.set(b, new Set());
        neighbors.get(a)!.add(b);
        neighbors.get(b)!.add(a);
      }
    }
    return selected.filter((vi) => {
      const nbrs = neighbors.get(vi);
      if (!nbrs) return false;
      for (const n of nbrs) {
        if (!set.has(n)) return false;
      }
      return true;
    });
  }

  if (subMode === 'edge') {
    const edges = getEdges(mesh);
    const vertEdgeCount = new Map<number, number>();
    const vertSelEdgeCount = new Map<number, number>();
    edges.forEach(([a, b], idx) => {
      vertEdgeCount.set(a, (vertEdgeCount.get(a) ?? 0) + 1);
      vertEdgeCount.set(b, (vertEdgeCount.get(b) ?? 0) + 1);
      if (set.has(idx)) {
        vertSelEdgeCount.set(a, (vertSelEdgeCount.get(a) ?? 0) + 1);
        vertSelEdgeCount.set(b, (vertSelEdgeCount.get(b) ?? 0) + 1);
      }
    });
    return selected.filter((ei) => {
      const e = edges[ei];
      if (!e) return false;
      return (
        vertSelEdgeCount.get(e[0]) === vertEdgeCount.get(e[0]) &&
        vertSelEdgeCount.get(e[1]) === vertEdgeCount.get(e[1])
      );
    });
  }

  // face mode: keep faces whose adjacent faces are all selected
  const edgeToFaces = new Map<string, number[]>();
  mesh.faces.forEach((face, fi) => {
    for (let i = 0; i < face.length; i++) {
      const k = edgeKey(face[i], face[(i + 1) % face.length]);
      if (!edgeToFaces.has(k)) edgeToFaces.set(k, []);
      edgeToFaces.get(k)!.push(fi);
    }
  });
  return selected.filter((fi) => {
    const face = mesh.faces[fi];
    if (!face) return false;
    for (let i = 0; i < face.length; i++) {
      const adj = edgeToFaces.get(edgeKey(face[i], face[(i + 1) % face.length])) ?? [];
      if (adj.some((af) => !set.has(af))) return false;
    }
    return true;
  });
}

/**
 * Select Linked Island (Blender L)
 */
export function selectLinked(
  mesh: EditableMesh,
  subMode: SubObjectMode,
  selected: number[]
): number[] {
  if (selected.length === 0) return [];
  // Build vertex adjacency
  const adj = new Map<number, Set<number>>();
  for (const face of mesh.faces) {
    for (let i = 0; i < face.length; i++) {
      const a = face[i];
      const b = face[(i + 1) % face.length];
      if (!adj.has(a)) adj.set(a, new Set());
      if (!adj.has(b)) adj.set(b, new Set());
      adj.get(a)!.add(b);
      adj.get(b)!.add(a);
    }
  }

  const seedVerts = new Set<number>();
  if (subMode === 'vertex') {
    selected.forEach((v) => seedVerts.add(v));
  } else if (subMode === 'edge') {
    const edges = getEdges(mesh);
    selected.forEach((ei) => {
      const e = edges[ei];
      if (e) {
        seedVerts.add(e[0]);
        seedVerts.add(e[1]);
      }
    });
  } else {
    selected.forEach((fi) => {
      const f = mesh.faces[fi];
      if (f) f.forEach((v) => seedVerts.add(v));
    });
  }

  const visited = new Set<number>(seedVerts);
  const queue = Array.from(seedVerts);
  while (queue.length > 0) {
    const curr = queue.pop()!;
    const nbrs = adj.get(curr);
    if (!nbrs) continue;
    for (const n of nbrs) {
      if (!visited.has(n)) {
        visited.add(n);
        queue.push(n);
      }
    }
  }

  if (subMode === 'vertex') return Array.from(visited);
  if (subMode === 'edge') {
    const edges = getEdges(mesh);
    const out: number[] = [];
    edges.forEach(([a, b], idx) => {
      if (visited.has(a) && visited.has(b)) out.push(idx);
    });
    return out;
  }
  const out: number[] = [];
  mesh.faces.forEach((f, idx) => {
    if (f.every((v) => visited.has(v))) out.push(idx);
  });
  return out;
}

/* ==================== EDIT MODE MODELING OPS ==================== */

/**
 * Extrude selected faces as a connected region (Blender E).
 */
export function extrudeFaces(
  input: EditableMesh,
  faceIndices: number[],
  distance = 0.5
): MeshOpResult {
  if (faceIndices.length === 0) return { mesh: input, selectedFaces: [] };
  const mesh = cloneMesh(input);
  const selectedSet = new Set(faceIndices.filter((i) => i >= 0 && i < mesh.faces.length));
  if (selectedSet.size === 0) return { mesh, selectedFaces: [] };

  let nx = 0,
    ny = 0,
    nz = 0;
  for (const fi of selectedSet) {
    const fn = computeFaceNormal(mesh, mesh.faces[fi]);
    nx += fn[0];
    ny += fn[1];
    nz += fn[2];
  }
  const nLen = Math.hypot(nx, ny, nz) || 1;
  const dir: Vec3 = [nx / nLen, ny / nLen, nz / nLen];

  const edgeCount = new Map<string, number>();
  const boundaryDirectedEdges: [number, number][] = [];

  for (const fi of selectedSet) {
    const face = mesh.faces[fi];
    for (let i = 0; i < face.length; i++) {
      const a = face[i];
      const b = face[(i + 1) % face.length];
      const key = edgeKey(a, b);
      edgeCount.set(key, (edgeCount.get(key) ?? 0) + 1);
    }
  }

  for (const fi of selectedSet) {
    const face = mesh.faces[fi];
    for (let i = 0; i < face.length; i++) {
      const a = face[i];
      const b = face[(i + 1) % face.length];
      if (edgeCount.get(edgeKey(a, b)) === 1) {
        boundaryDirectedEdges.push([a, b]);
      }
    }
  }

  const oldToNew = new Map<number, number>();
  for (const fi of selectedSet) {
    for (const vi of mesh.faces[fi]) {
      if (!oldToNew.has(vi)) {
        const v = mesh.vertices[vi];
        const newIdx = mesh.vertices.length;
        mesh.vertices.push([
          v[0] + dir[0] * distance,
          v[1] + dir[1] * distance,
          v[2] + dir[2] * distance,
        ]);
        oldToNew.set(vi, newIdx);
      }
    }
  }

  const newSelectedFaces: number[] = [];
  for (const fi of selectedSet) {
    mesh.faces[fi] = mesh.faces[fi].map((vi) => oldToNew.get(vi)!);
    newSelectedFaces.push(fi);
  }

  for (const [a, b] of boundaryDirectedEdges) {
    const na = oldToNew.get(a)!;
    const nb = oldToNew.get(b)!;
    mesh.faces.push([a, b, nb, na]);
  }

  return { mesh, selectedFaces: newSelectedFaces };
}

/**
 * Extrude Individual Faces along each face's own normal (Blender Alt+E -> Individual Faces).
 */
export function extrudeIndividualFaces(
  input: EditableMesh,
  faceIndices: number[],
  distance = 0.45
): MeshOpResult {
  if (faceIndices.length === 0) return { mesh: input, selectedFaces: [] };
  const mesh = cloneMesh(input);
  const newSelectedFaces: number[] = [];

  for (const fi of faceIndices) {
    const face = mesh.faces[fi];
    if (!face || face.length < 3) continue;
    const fn = computeFaceNormal(mesh, face);
    const origFace = [...face];
    const newVerts: number[] = [];

    for (const vi of origFace) {
      const v = mesh.vertices[vi];
      newVerts.push(mesh.vertices.length);
      mesh.vertices.push([
        v[0] + fn[0] * distance,
        v[1] + fn[1] * distance,
        v[2] + fn[2] * distance,
      ]);
    }

    mesh.faces[fi] = newVerts;
    newSelectedFaces.push(fi);

    for (let i = 0; i < origFace.length; i++) {
      const next = (i + 1) % origFace.length;
      mesh.faces.push([origFace[i], origFace[next], newVerts[next], newVerts[i]]);
    }
  }

  return { mesh, selectedFaces: newSelectedFaces };
}

/**
 * Inset selected faces inward (Blender I).
 */
export function insetFaces(
  input: EditableMesh,
  faceIndices: number[],
  amount = 0.25
): MeshOpResult {
  if (faceIndices.length === 0) return { mesh: input, selectedFaces: [] };
  const mesh = cloneMesh(input);
  const clamped = Math.max(0.04, Math.min(0.92, amount));
  const newSelectedFaces: number[] = [];

  for (const fi of faceIndices) {
    const face = mesh.faces[fi];
    if (!face || face.length < 3) continue;
    const center = computeFaceCenter(mesh, face);
    const innerVerts: number[] = [];

    for (const vi of face) {
      const v = mesh.vertices[vi];
      const nv: Vec3 = [
        v[0] + (center[0] - v[0]) * clamped,
        v[1] + (center[1] - v[1]) * clamped,
        v[2] + (center[2] - v[2]) * clamped,
      ];
      innerVerts.push(mesh.vertices.length);
      mesh.vertices.push(nv);
    }

    const origFace = [...face];
    mesh.faces[fi] = innerVerts;
    newSelectedFaces.push(fi);

    const n = origFace.length;
    for (let i = 0; i < n; i++) {
      const next = (i + 1) % n;
      mesh.faces.push([origFace[i], origFace[next], innerVerts[next], innerVerts[i]]);
    }
  }

  return { mesh, selectedFaces: newSelectedFaces };
}

/**
 * Poke Faces (Blender Alt+P): adds a center vertex (optionally offset along normal) and fans triangles.
 */
export function pokeFaces(
  input: EditableMesh,
  faceIndices: number[],
  pokeOffset = 0.25
): MeshOpResult {
  const mesh = cloneMesh(input);
  const targetSet = new Set(
    faceIndices.length > 0 ? faceIndices : mesh.faces.map((_, i) => i)
  );
  const newFaces: number[][] = [];
  const newSelected: number[] = [];

  for (let fi = 0; fi < mesh.faces.length; fi++) {
    const face = mesh.faces[fi];
    if (!targetSet.has(fi) || face.length < 3) {
      newFaces.push(face);
      continue;
    }
    const center = computeFaceCenter(mesh, face);
    const fn = computeFaceNormal(mesh, face);
    const cIdx = mesh.vertices.length;
    mesh.vertices.push([
      center[0] + fn[0] * pokeOffset,
      center[1] + fn[1] * pokeOffset,
      center[2] + fn[2] * pokeOffset,
    ]);
    for (let i = 0; i < face.length; i++) {
      const next = (i + 1) % face.length;
      newSelected.push(newFaces.length);
      newFaces.push([face[i], face[next], cIdx]);
    }
  }

  mesh.faces = newFaces;
  return { mesh, selectedFaces: newSelected };
}

/**
 * Bridge two selected faces with a quad tunnel (Blender Bridge Edge Loops / Faces).
 */
export function bridgeTwoFaces(
  input: EditableMesh,
  faceIndices: number[]
): MeshOpResult {
  if (faceIndices.length !== 2) return { mesh: input, selectedFaces: faceIndices };
  const mesh = cloneMesh(input);
  const [f1Idx, f2Idx] = faceIndices;
  const f1 = mesh.faces[f1Idx];
  const f2 = mesh.faces[f2Idx];
  if (!f1 || !f2 || f1.length !== f2.length || f1.length < 3) {
    return { mesh, selectedFaces: faceIndices };
  }

  const n = f1.length;
  // Find best reversed alignment minimizing squared distance between paired vertices
  const f2Rev = [...f2].reverse();
  let bestShift = 0;
  let bestCost = Infinity;
  for (let shift = 0; shift < n; shift++) {
    let cost = 0;
    for (let i = 0; i < n; i++) {
      const a = mesh.vertices[f1[i]];
      const b = mesh.vertices[f2Rev[(i + shift) % n]];
      cost += (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
    }
    if (cost < bestCost) {
      bestCost = cost;
      bestShift = shift;
    }
  }

  // Remove the two interior cap faces and stitch bridge quads
  const delSet = new Set([f1Idx, f2Idx]);
  mesh.faces = mesh.faces.filter((_, i) => !delSet.has(i));
  const newSelected: number[] = [];
  for (let i = 0; i < n; i++) {
    const a1 = f1[i];
    const b1 = f1[(i + 1) % n];
    const a2 = f2Rev[(i + bestShift) % n];
    const b2 = f2Rev[(i + 1 + bestShift) % n];
    newSelected.push(mesh.faces.length);
    mesh.faces.push([a1, b1, b2, a2]);
  }

  return { mesh, selectedFaces: newSelected };
}

/**
 * Make / Fill Face from selected vertices or edges (Blender F).
 */
export function fillFaceFromSelection(
  input: EditableMesh,
  subMode: SubObjectMode,
  selectedIndices: number[]
): MeshOpResult {
  const mesh = cloneMesh(input);
  const vertSet = new Set<number>();

  if (subMode === 'vertex') {
    selectedIndices.forEach((v) => vertSet.add(v));
  } else if (subMode === 'edge') {
    const edges = getEdges(mesh);
    selectedIndices.forEach((ei) => {
      const e = edges[ei];
      if (e) {
        vertSet.add(e[0]);
        vertSet.add(e[1]);
      }
    });
  } else {
    return { mesh, selectedFaces: selectedIndices };
  }

  const verts = Array.from(vertSet).filter(
    (v) => v >= 0 && v < mesh.vertices.length
  );
  if (verts.length < 3) return { mesh };

  // Sort vertices cyclically around their centroid in the best-fit plane
  const center = computeFaceCenter(mesh, verts);
  const v0 = mesh.vertices[verts[0]];
  const v1 = mesh.vertices[verts[1]];
  const v2 = mesh.vertices[verts[2]];
  const ax = v1[0] - v0[0], ay = v1[1] - v0[1], az = v1[2] - v0[2];
  const bx = v2[0] - v0[0], by = v2[1] - v0[1], bz = v2[2] - v0[2];
  let nx = ay * bz - az * by;
  let ny = az * bx - ax * bz;
  let nz = ax * by - ay * bx;
  const nLen = Math.hypot(nx, ny, nz) || 1;
  nx /= nLen; ny /= nLen; nz /= nLen;

  const ref: Vec3 = Math.abs(ny) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  let ux = ref[1] * nz - ref[2] * ny;
  let uy = ref[2] * nx - ref[0] * nz;
  let uz = ref[0] * ny - ref[1] * nx;
  const uLen = Math.hypot(ux, uy, uz) || 1;
  ux /= uLen; uy /= uLen; uz /= uLen;
  const vx = ny * uz - nz * uy;
  const vy = nz * ux - nx * uz;
  const vz = nx * uy - ny * ux;

  verts.sort((ia, ib) => {
    const pa = mesh.vertices[ia];
    const pb = mesh.vertices[ib];
    const da = [pa[0] - center[0], pa[1] - center[1], pa[2] - center[2]];
    const db = [pb[0] - center[0], pb[1] - center[1], pb[2] - center[2]];
    const angA = Math.atan2(da[0] * vx + da[1] * vy + da[2] * vz, da[0] * ux + da[1] * uy + da[2] * uz);
    const angB = Math.atan2(db[0] * vx + db[1] * vy + db[2] * vz, db[0] * ux + db[1] * uy + db[2] * uz);
    return angA - angB;
  });

  const newFaceIdx = mesh.faces.length;
  mesh.faces.push(verts);
  return { mesh, selectedFaces: [newFaceIdx] };
}

/**
 * Triangulate selected faces (or all faces if none selected) — Blender Ctrl+T.
 */
export function triangulateFaces(
  input: EditableMesh,
  faceIndices: number[]
): MeshOpResult {
  const mesh = cloneMesh(input);
  const targetSet = new Set(
    faceIndices.length > 0 ? faceIndices : mesh.faces.map((_, i) => i)
  );
  const newFaces: number[][] = [];
  const newSelected: number[] = [];

  for (let fi = 0; fi < mesh.faces.length; fi++) {
    const face = mesh.faces[fi];
    if (!targetSet.has(fi) || face.length <= 3) {
      newFaces.push(face);
      continue;
    }
    for (let i = 1; i < face.length - 1; i++) {
      newSelected.push(newFaces.length);
      newFaces.push([face[0], face[i], face[i + 1]]);
    }
  }
  mesh.faces = newFaces;
  return { mesh, selectedFaces: newSelected };
}

/**
 * Duplicate selected faces inside Edit Mode (Blender Shift+D in Edit Mode).
 */
export function duplicateFaces(
  input: EditableMesh,
  faceIndices: number[],
  offset: Vec3 = [0.4, 0.2, 0]
): MeshOpResult {
  if (faceIndices.length === 0) return { mesh: input, selectedFaces: [] };
  const mesh = cloneMesh(input);
  const oldToNew = new Map<number, number>();
  const newSelected: number[] = [];

  for (const fi of faceIndices) {
    const face = mesh.faces[fi];
    if (!face) continue;
    const mapped = face.map((vi) => {
      let nvi = oldToNew.get(vi);
      if (nvi === undefined) {
        const v = mesh.vertices[vi];
        nvi = mesh.vertices.length;
        mesh.vertices.push([
          v[0] + offset[0],
          v[1] + offset[1],
          v[2] + offset[2],
        ]);
        oldToNew.set(vi, nvi);
      }
      return nvi;
    });
    newSelected.push(mesh.faces.length);
    mesh.faces.push(mapped);
  }
  return { mesh, selectedFaces: newSelected };
}

/**
 * Separate selected faces into a new mesh (Blender P -> Separate Selection).
 */
export function separateFaces(
  input: EditableMesh,
  faceIndices: number[]
): { remaining: EditableMesh; separated: EditableMesh | null } {
  if (faceIndices.length === 0 || faceIndices.length >= input.faces.length) {
    return { remaining: input, separated: null };
  }
  const sepSet = new Set(faceIndices);
  const remFaces = input.faces.filter((_, i) => !sepSet.has(i));
  const sepFaces = input.faces.filter((_, i) => sepSet.has(i));
  return {
    remaining: compactMesh({
      vertices: input.vertices.map((v) => [...v] as Vec3),
      faces: remFaces.map((f) => [...f]),
    }),
    separated: compactMesh({
      vertices: input.vertices.map((v) => [...v] as Vec3),
      faces: sepFaces.map((f) => [...f]),
    }),
  };
}

/**
 * Shrink / Fatten along vertex normals (Blender Alt+S).
 */
export function shrinkFattenVertices(
  input: EditableMesh,
  vertexIndices: number[],
  amount = 0.15
): EditableMesh {
  const mesh = cloneMesh(input);
  const normals = computeVertexNormals(mesh);
  const targets =
    vertexIndices.length > 0
      ? vertexIndices
      : mesh.vertices.map((_, i) => i);
  for (const vi of targets) {
    const v = mesh.vertices[vi];
    const n = normals[vi];
    if (!v || !n) continue;
    mesh.vertices[vi] = [
      v[0] + n[0] * amount,
      v[1] + n[1] * amount,
      v[2] + n[2] * amount,
    ];
  }
  return mesh;
}

/**
 * Randomize / Displace Vertices (Blender Mesh -> Transform -> Randomize).
 */
export function randomizeVertices(
  input: EditableMesh,
  vertexIndices: number[],
  strength = 0.15
): EditableMesh {
  const mesh = cloneMesh(input);
  const targets =
    vertexIndices.length > 0
      ? vertexIndices
      : mesh.vertices.map((_, i) => i);
  for (const vi of targets) {
    const v = mesh.vertices[vi];
    if (!v) continue;
    mesh.vertices[vi] = [
      v[0] + (Math.random() - 0.5) * 2 * strength,
      v[1] + (Math.random() - 0.5) * 2 * strength,
      v[2] + (Math.random() - 0.5) * 2 * strength,
    ];
  }
  return mesh;
}

/**
 * Flatten selected vertices along an axis (Blender S -> X/Y/Z -> 0).
 */
export function flattenVertices(
  input: EditableMesh,
  vertexIndices: number[],
  axis: Axis
): EditableMesh {
  if (vertexIndices.length < 2) return input;
  const mesh = cloneMesh(input);
  const axisIdx = axis === 'x' ? 0 : axis === 'y' ? 1 : 2;
  let sum = 0;
  let count = 0;
  for (const vi of vertexIndices) {
    const v = mesh.vertices[vi];
    if (!v) continue;
    sum += v[axisIdx];
    count++;
  }
  if (count === 0) return mesh;
  const avg = sum / count;
  for (const vi of vertexIndices) {
    if (mesh.vertices[vi]) {
      mesh.vertices[vi][axisIdx] = avg;
    }
  }
  return mesh;
}

/**
 * Merge by Distance / Remove Doubles (Blender M -> By Distance).
 */
export function mergeByDistance(
  input: EditableMesh,
  threshold = 0.05
): { mesh: EditableMesh; removedCount: number } {
  const mesh = cloneMesh(input);
  const eps = Math.max(1e-5, threshold);
  const remap = new Map<number, number>();
  const kept: Vec3[] = [];
  let removedCount = 0;

  for (let i = 0; i < mesh.vertices.length; i++) {
    const v = mesh.vertices[i];
    let found = -1;
    for (let j = 0; j < kept.length; j++) {
      const kv = kept[j];
      if (Math.hypot(v[0] - kv[0], v[1] - kv[1], v[2] - kv[2]) <= eps) {
        found = j;
        break;
      }
    }
    if (found >= 0) {
      remap.set(i, found);
      removedCount++;
    } else {
      remap.set(i, kept.length);
      kept.push(v);
    }
  }

  const newFaces: number[][] = [];
  for (const face of mesh.faces) {
    const mapped = face.map((vi) => remap.get(vi)!);
    const cleaned: number[] = [];
    for (let i = 0; i < mapped.length; i++) {
      if (mapped[i] !== mapped[(i + 1) % mapped.length]) {
        cleaned.push(mapped[i]);
      }
    }
    if (cleaned.length >= 3 && new Set(cleaned).size >= 3) {
      newFaces.push(cleaned);
    }
  }

  return { mesh: { vertices: kept, faces: newFaces }, removedCount };
}

/**
 * Recalculate Normals Outside (Blender Shift+N).
 */
export function recalculateNormalsOutside(input: EditableMesh): EditableMesh {
  const mesh = cloneMesh(input);
  if (mesh.vertices.length === 0) return mesh;
  let cx = 0, cy = 0, cz = 0;
  for (const v of mesh.vertices) {
    cx += v[0]; cy += v[1]; cz += v[2];
  }
  cx /= mesh.vertices.length;
  cy /= mesh.vertices.length;
  cz /= mesh.vertices.length;

  for (let fi = 0; fi < mesh.faces.length; fi++) {
    const face = mesh.faces[fi];
    const fc = computeFaceCenter(mesh, face);
    const fn = computeFaceNormal(mesh, face);
    const dot = (fc[0] - cx) * fn[0] + (fc[1] - cy) * fn[1] + (fc[2] - cz) * fn[2];
    if (dot < 0) {
      mesh.faces[fi] = [...face].reverse();
    }
  }
  return mesh;
}

/**
 * Subdivide selected faces (or all faces if none selected) into quads using midpoint + center.
 */
export function subdivideFaces(
  input: EditableMesh,
  faceIndices: number[]
): MeshOpResult {
  const mesh = cloneMesh(input);
  const targetSet = new Set(
    faceIndices.length > 0
      ? faceIndices.filter((i) => i >= 0 && i < mesh.faces.length)
      : mesh.faces.map((_, i) => i)
  );
  if (targetSet.size === 0) return { mesh, selectedFaces: [] };

  const edgeMidpoint = new Map<string, number>();

  const getMidpoint = (a: number, b: number): number => {
    const key = edgeKey(a, b);
    const existing = edgeMidpoint.get(key);
    if (existing !== undefined) return existing;
    const va = mesh.vertices[a];
    const vb = mesh.vertices[b];
    const idx = mesh.vertices.length;
    mesh.vertices.push([
      (va[0] + vb[0]) * 0.5,
      (va[1] + vb[1]) * 0.5,
      (va[2] + vb[2]) * 0.5,
    ]);
    edgeMidpoint.set(key, idx);
    return idx;
  };

  const newFaces: number[][] = [];
  const newSelectedFaces: number[] = [];

  for (let fi = 0; fi < mesh.faces.length; fi++) {
    const face = mesh.faces[fi];
    if (!targetSet.has(fi) || face.length < 3) {
      newFaces.push(face);
      continue;
    }

    const center = computeFaceCenter(mesh, face);
    const centerIdx = mesh.vertices.length;
    mesh.vertices.push(center);

    const n = face.length;
    const mids: number[] = [];
    for (let i = 0; i < n; i++) {
      mids.push(getMidpoint(face[i], face[(i + 1) % n]));
    }

    for (let i = 0; i < n; i++) {
      const prevMid = mids[(i - 1 + n) % n];
      const currVert = face[i];
      const nextMid = mids[i];
      newSelectedFaces.push(newFaces.length);
      newFaces.push([prevMid, currVert, nextMid, centerIdx]);
    }
  }

  for (let fi = 0; fi < newFaces.length; fi++) {
    const face = newFaces[fi];
    const updated: number[] = [];
    for (let i = 0; i < face.length; i++) {
      const a = face[i];
      const b = face[(i + 1) % face.length];
      updated.push(a);
      const mid = edgeMidpoint.get(edgeKey(a, b));
      if (mid !== undefined && !face.includes(mid)) {
        updated.push(mid);
      }
    }
    newFaces[fi] = updated;
  }

  mesh.faces = newFaces;
  return { mesh, selectedFaces: newSelectedFaces };
}

/**
 * Bevel / Chamfer mesh edges (Blender Ctrl+B / 3ds Max Chamfer).
 */
export function bevelMesh(input: EditableMesh, amount = 0.14): EditableMesh {
  const t = Math.max(0.02, Math.min(0.45, amount));
  const vertices: Vec3[] = [];
  const faces: number[][] = [];

  const faceCorners: number[][] = [];
  const faceVertToCorner = new Map<string, number>();

  for (let fi = 0; fi < input.faces.length; fi++) {
    const face = input.faces[fi];
    const n = face.length;
    const corners: number[] = [];
    for (let i = 0; i < n; i++) {
      const prev = input.vertices[face[(i - 1 + n) % n]];
      const curr = input.vertices[face[i]];
      const next = input.vertices[face[(i + 1) % n]];
      const nv: Vec3 = [
        curr[0] + (prev[0] - curr[0]) * t + (next[0] - curr[0]) * t,
        curr[1] + (prev[1] - curr[1]) * t + (next[1] - curr[1]) * t,
        curr[2] + (prev[2] - curr[2]) * t + (next[2] - curr[2]) * t,
      ];
      const idx = vertices.length;
      vertices.push(nv);
      corners.push(idx);
      faceVertToCorner.set(`${fi}_${face[i]}`, idx);
    }
    faceCorners.push(corners);
    faces.push(corners);
  }

  const edgeFaces = new Map<string, { fi: number; a: number; b: number }[]>();
  for (let fi = 0; fi < input.faces.length; fi++) {
    const face = input.faces[fi];
    const n = face.length;
    for (let i = 0; i < n; i++) {
      const a = face[i];
      const b = face[(i + 1) % n];
      const key = edgeKey(a, b);
      let list = edgeFaces.get(key);
      if (!list) {
        list = [];
        edgeFaces.set(key, list);
      }
      list.push({ fi, a, b });
    }
  }

  for (const list of edgeFaces.values()) {
    if (list.length === 2) {
      const [e1, e2] = list;
      const c1a = faceVertToCorner.get(`${e1.fi}_${e1.a}`);
      const c1b = faceVertToCorner.get(`${e1.fi}_${e1.b}`);
      const c2b = faceVertToCorner.get(`${e2.fi}_${e1.b}`);
      const c2a = faceVertToCorner.get(`${e2.fi}_${e1.a}`);
      if (
        c1a !== undefined &&
        c1b !== undefined &&
        c2b !== undefined &&
        c2a !== undefined
      ) {
        faces.push([c1b, c1a, c2a, c2b]);
      }
    }
  }

  const vertToFaces = new Map<number, number[]>();
  for (let fi = 0; fi < input.faces.length; fi++) {
    for (const vi of input.faces[fi]) {
      let arr = vertToFaces.get(vi);
      if (!arr) {
        arr = [];
        vertToFaces.set(vi, arr);
      }
      arr.push(fi);
    }
  }

  for (const [vi, adjFaces] of vertToFaces.entries()) {
    if (adjFaces.length < 3) continue;
    const origin = input.vertices[vi];
    let nx = 0,
      ny = 0,
      nz = 0;
    for (const fi of adjFaces) {
      const fn = computeFaceNormal(input, input.faces[fi]);
      nx += fn[0];
      ny += fn[1];
      nz += fn[2];
    }
    const nLen = Math.hypot(nx, ny, nz) || 1;
    const normal: Vec3 = [nx / nLen, ny / nLen, nz / nLen];

    const ref: Vec3 = Math.abs(normal[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const ux = ref[1] * normal[2] - ref[2] * normal[1];
    const uy = ref[2] * normal[0] - ref[0] * normal[2];
    const uz = ref[0] * normal[1] - ref[1] * normal[0];
    const uLen = Math.hypot(ux, uy, uz) || 1;
    const u: Vec3 = [ux / uLen, uy / uLen, uz / uLen];
    const v: Vec3 = [
      normal[1] * u[2] - normal[2] * u[1],
      normal[2] * u[0] - normal[0] * u[2],
      normal[0] * u[1] - normal[1] * u[0],
    ];

    const cornerIndices = adjFaces
      .map((fi) => faceVertToCorner.get(`${fi}_${vi}`)!)
      .filter((c) => c !== undefined);

    cornerIndices.sort((ia, ib) => {
      const pa = vertices[ia];
      const pb = vertices[ib];
      const da: Vec3 = [pa[0] - origin[0], pa[1] - origin[1], pa[2] - origin[2]];
      const db: Vec3 = [pb[0] - origin[0], pb[1] - origin[1], pb[2] - origin[2]];
      const angA = Math.atan2(
        da[0] * v[0] + da[1] * v[1] + da[2] * v[2],
        da[0] * u[0] + da[1] * u[1] + da[2] * u[2]
      );
      const angB = Math.atan2(
        db[0] * v[0] + db[1] * v[1] + db[2] * v[2],
        db[0] * u[0] + db[1] * u[1] + db[2] * u[2]
      );
      return angA - angB;
    });

    if (cornerIndices.length >= 3) {
      faces.push(cornerIndices);
    }
  }

  return { vertices, faces };
}

/**
 * Loop Cut / Plane Slice (Blender Ctrl+R / Maya Multi-Cut / Max Slice Plane).
 */
export function loopCutMesh(
  input: EditableMesh,
  axis: Axis = 'y',
  cutPos = 0
): EditableMesh {
  const mesh = cloneMesh(input);
  const axisIdx = axis === 'x' ? 0 : axis === 'y' ? 1 : 2;
  const eps = 1e-5;

  const edgeCutVert = new Map<string, number>();

  const getCutVert = (a: number, b: number): number => {
    const key = edgeKey(a, b);
    const existing = edgeCutVert.get(key);
    if (existing !== undefined) return existing;
    const va = mesh.vertices[a];
    const vb = mesh.vertices[b];
    const da = va[axisIdx] - cutPos;
    const db = vb[axisIdx] - cutPos;
    const t = Math.abs(da - db) < eps ? 0.5 : da / (da - db);
    const idx = mesh.vertices.length;
    mesh.vertices.push([
      va[0] + (vb[0] - va[0]) * t,
      va[1] + (vb[1] - va[1]) * t,
      va[2] + (vb[2] - va[2]) * t,
    ]);
    edgeCutVert.set(key, idx);
    return idx;
  };

  const newFaces: number[][] = [];

  for (const face of mesh.faces) {
    const posSide: number[] = [];
    const negSide: number[] = [];
    let hasPos = false;
    let hasNeg = false;

    for (const vi of face) {
      const d = mesh.vertices[vi][axisIdx] - cutPos;
      if (d > eps) hasPos = true;
      if (d < -eps) hasNeg = true;
    }

    if (!hasPos || !hasNeg) {
      newFaces.push(face);
      continue;
    }

    const n = face.length;
    for (let i = 0; i < n; i++) {
      const a = face[i];
      const b = face[(i + 1) % n];
      const da = mesh.vertices[a][axisIdx] - cutPos;
      const db = mesh.vertices[b][axisIdx] - cutPos;

      if (da >= -eps) posSide.push(a);
      if (da <= eps) negSide.push(a);

      if ((da > eps && db < -eps) || (da < -eps && db > eps)) {
        const cutV = getCutVert(a, b);
        posSide.push(cutV);
        negSide.push(cutV);
      }
    }

    const dedup = (arr: number[]) =>
      arr.filter((v, i) => v !== arr[(i + 1) % arr.length]);
    const pClean = dedup(posSide);
    const nClean = dedup(negSide);
    if (pClean.length >= 3) newFaces.push(pClean);
    if (nClean.length >= 3) newFaces.push(nClean);
  }

  mesh.faces = newFaces;
  return mesh;
}

/**
 * Merge / Weld selected vertices to their centroid (Blender M -> At Center).
 */
export function mergeVertices(
  input: EditableMesh,
  vertexIndices: number[]
): MeshOpResult {
  if (vertexIndices.length < 2) {
    return { mesh: input, selectedVertices: vertexIndices };
  }
  const mesh = cloneMesh(input);
  const valid = [...new Set(vertexIndices)].filter(
    (i) => i >= 0 && i < mesh.vertices.length
  );
  if (valid.length < 2) return { mesh, selectedVertices: valid };

  let cx = 0,
    cy = 0,
    cz = 0;
  for (const vi of valid) {
    cx += mesh.vertices[vi][0];
    cy += mesh.vertices[vi][1];
    cz += mesh.vertices[vi][2];
  }
  const targetIdx = valid[0];
  mesh.vertices[targetIdx] = [cx / valid.length, cy / valid.length, cz / valid.length];

  const mergedSet = new Set(valid);
  const newFaces: number[][] = [];
  for (const face of mesh.faces) {
    const mapped = face.map((vi) => (mergedSet.has(vi) ? targetIdx : vi));
    const cleaned: number[] = [];
    for (let i = 0; i < mapped.length; i++) {
      const curr = mapped[i];
      const next = mapped[(i + 1) % mapped.length];
      if (curr !== next) cleaned.push(curr);
    }
    if (cleaned.length >= 3 && new Set(cleaned).size >= 3) {
      newFaces.push(cleaned);
    }
  }
  mesh.faces = newFaces;
  return { mesh: compactMesh(mesh), selectedVertices: [] };
}

/**
 * Laplacian Smooth on selected vertices (or all vertices if none selected).
 */
export function smoothVertices(
  input: EditableMesh,
  vertexIndices: number[],
  factor = 0.4
): EditableMesh {
  const mesh = cloneMesh(input);
  const targetSet = new Set(
    vertexIndices.length > 0
      ? vertexIndices
      : mesh.vertices.map((_, i) => i)
  );

  const neighbors = new Map<number, Set<number>>();
  for (const face of mesh.faces) {
    const n = face.length;
    for (let i = 0; i < n; i++) {
      const a = face[i];
      const b = face[(i + 1) % n];
      if (!neighbors.has(a)) neighbors.set(a, new Set());
      if (!neighbors.has(b)) neighbors.set(b, new Set());
      neighbors.get(a)!.add(b);
      neighbors.get(b)!.add(a);
    }
  }

  const nextVerts = mesh.vertices.map((v) => [...v] as Vec3);
  for (const vi of targetSet) {
    const nbrs = neighbors.get(vi);
    if (!nbrs || nbrs.size === 0) continue;
    let ax = 0,
      ay = 0,
      az = 0;
    for (const ni of nbrs) {
      ax += mesh.vertices[ni][0];
      ay += mesh.vertices[ni][1];
      az += mesh.vertices[ni][2];
    }
    ax /= nbrs.size;
    ay /= nbrs.size;
    az /= nbrs.size;
    const v = mesh.vertices[vi];
    nextVerts[vi] = [
      v[0] + (ax - v[0]) * factor,
      v[1] + (ay - v[1]) * factor,
      v[2] + (az - v[2]) * factor,
    ];
  }
  mesh.vertices = nextVerts;
  return mesh;
}

/**
 * Flip face normals.
 */
export function flipNormals(
  input: EditableMesh,
  faceIndices: number[]
): EditableMesh {
  const mesh = cloneMesh(input);
  const targets =
    faceIndices.length > 0 ? faceIndices : mesh.faces.map((_, i) => i);
  for (const fi of targets) {
    if (mesh.faces[fi]) {
      mesh.faces[fi] = [...mesh.faces[fi]].reverse();
    }
  }
  return mesh;
}

/**
 * Delete selected vertices, edges, or faces.
 */
export function deleteSubObjectSelection(
  input: EditableMesh,
  subMode: SubObjectMode,
  selectedIndices: number[]
): EditableMesh {
  if (selectedIndices.length === 0) return input;
  const mesh = cloneMesh(input);

  if (subMode === 'face') {
    const delSet = new Set(selectedIndices);
    mesh.faces = mesh.faces.filter((_, i) => !delSet.has(i));
    return compactMesh(mesh);
  }

  if (subMode === 'vertex') {
    const delSet = new Set(selectedIndices);
    mesh.faces = mesh.faces.filter((face) => !face.some((v) => delSet.has(v)));
    return compactMesh(mesh);
  }

  if (subMode === 'edge') {
    const allEdges = getEdges(mesh);
    const delEdgeKeys = new Set<string>();
    for (const ei of selectedIndices) {
      const e = allEdges[ei];
      if (e) delEdgeKeys.add(edgeKey(e[0], e[1]));
    }
    mesh.faces = mesh.faces.filter((face) => {
      for (let i = 0; i < face.length; i++) {
        if (delEdgeKeys.has(edgeKey(face[i], face[(i + 1) % face.length]))) {
          return false;
        }
      }
      return true;
    });
    return compactMesh(mesh);
  }

  return mesh;
}

/* ==================== OBJECT MODE BLENDER OPS ==================== */

/**
 * Apply Object Transforms (Blender Ctrl+A: Scale / Rotation+Scale / All).
 */
export function applyObjectTransform(
  obj: SceneObject,
  mode: 'scale' | 'rotScale' | 'all'
): SceneObject {
  const mat = new THREE.Matrix4();
  const pos = mode === 'all' ? new THREE.Vector3(...obj.position) : new THREE.Vector3(0, 0, 0);
  const rot =
    mode === 'scale'
      ? new THREE.Quaternion()
      : new THREE.Quaternion().setFromEuler(new THREE.Euler(...obj.rotation));
  const scl = new THREE.Vector3(...obj.scale);
  mat.compose(pos, rot, scl);

  const det = mat.determinant();
  const nextMesh = cloneMesh(obj.mesh);
  const tmp = new THREE.Vector3();
  for (let i = 0; i < nextMesh.vertices.length; i++) {
    const v = nextMesh.vertices[i];
    tmp.set(v[0], v[1], v[2]).applyMatrix4(mat);
    nextMesh.vertices[i] = [tmp.x, tmp.y, tmp.z];
  }
  if (det < 0) {
    nextMesh.faces = nextMesh.faces.map((f) => [...f].reverse());
  }

  return {
    ...obj,
    position: mode === 'all' ? [0, 0, 0] : [...obj.position],
    rotation: mode === 'scale' ? [...obj.rotation] : [0, 0, 0],
    scale: [1, 1, 1],
    mesh: nextMesh,
  };
}

/**
 * Set Origin to Geometry Center (Blender Object -> Set Origin -> Origin to Geometry).
 */
export function setOriginToGeometry(obj: SceneObject): SceneObject {
  if (obj.mesh.vertices.length === 0) return obj;
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (const [x, y, z] of obj.mesh.vertices) {
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
    if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
  }
  const cx = (minX + maxX) * 0.5;
  const cy = (minY + maxY) * 0.5;
  const cz = (minZ + maxZ) * 0.5;

  const nextMesh = cloneMesh(obj.mesh);
  for (const v of nextMesh.vertices) {
    v[0] -= cx;
    v[1] -= cy;
    v[2] -= cz;
  }

  // Offset world position by rotated/scaled local center so mesh stays visually in place
  const delta = new THREE.Vector3(cx * obj.scale[0], cy * obj.scale[1], cz * obj.scale[2]);
  delta.applyEuler(new THREE.Euler(...obj.rotation));

  return {
    ...obj,
    position: [
      obj.position[0] + delta.x,
      obj.position[1] + delta.y,
      obj.position[2] + delta.z,
    ],
    mesh: nextMesh,
  };
}

/**
 * Snap object's lowest world-space point flush onto the floor grid (Y = 0).
 */
export function dropObjectToFloor(obj: SceneObject): SceneObject {
  if (obj.mesh.vertices.length === 0) return obj;
  const mat = new THREE.Matrix4().compose(
    new THREE.Vector3(...obj.position),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...obj.rotation)),
    new THREE.Vector3(...obj.scale)
  );
  const tmp = new THREE.Vector3();
  let minY = Infinity;
  for (const [x, y, z] of obj.mesh.vertices) {
    tmp.set(x, y, z).applyMatrix4(mat);
    if (tmp.y < minY) minY = tmp.y;
  }
  if (!isFinite(minY)) return obj;
  return {
    ...obj,
    position: [obj.position[0], obj.position[1] - minY, obj.position[2]],
  };
}

/**
 * Mirror Object across local X / Y / Z axis (Blender Ctrl+M).
 */
export function mirrorObjectAxis(obj: SceneObject, axis: Axis): SceneObject {
  const axisIdx = axis === 'x' ? 0 : axis === 'y' ? 1 : 2;
  const nextMesh = cloneMesh(obj.mesh);
  for (const v of nextMesh.vertices) {
    v[axisIdx] = -v[axisIdx];
  }
  nextMesh.faces = nextMesh.faces.map((f) => [...f].reverse());
  return { ...obj, mesh: nextMesh };
}

/**
 * Join multiple objects into the active object's local space (Blender Ctrl+J).
 */
export function joinObjects(
  active: SceneObject,
  others: SceneObject[]
): SceneObject {
  if (others.length === 0) return active;
  const activeMat = new THREE.Matrix4().compose(
    new THREE.Vector3(...active.position),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...active.rotation)),
    new THREE.Vector3(...active.scale)
  );
  const activeInv = activeMat.clone().invert();
  const nextMesh = cloneMesh(active.mesh);
  const tmp = new THREE.Vector3();

  for (const o of others) {
    const oMat = new THREE.Matrix4().compose(
      new THREE.Vector3(...o.position),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...o.rotation)),
      new THREE.Vector3(...o.scale)
    );
    const relMat = activeInv.clone().multiply(oMat);
    const vOffset = nextMesh.vertices.length;
    const flip = relMat.determinant() < 0;

    for (const [x, y, z] of o.mesh.vertices) {
      tmp.set(x, y, z).applyMatrix4(relMat);
      nextMesh.vertices.push([tmp.x, tmp.y, tmp.z]);
    }
    for (const f of o.mesh.faces) {
      const mapped = f.map((vi) => vi + vOffset);
      nextMesh.faces.push(flip ? mapped.reverse() : mapped);
    }
  }

  return { ...active, mesh: nextMesh };
}

/* ==================== EXTRA EDIT TOOLS ==================== */

/**
 * Checker Deselect (Blender Select -> Checker Deselect): keeps every 2nd selected index.
 */
export function checkerDeselect(selected: number[]): number[] {
  return selected.filter((_, idx) => idx % 2 === 0);
}

/**
 * Select Boundary Edges/Vertices (open border of a mesh).
 */
export function selectBoundary(
  mesh: EditableMesh,
  subMode: SubObjectMode
): number[] {
  const edgeCounts = new Map<string, number>();
  for (const face of mesh.faces) {
    for (let i = 0; i < face.length; i++) {
      const k = edgeKey(face[i], face[(i + 1) % face.length]);
      edgeCounts.set(k, (edgeCounts.get(k) ?? 0) + 1);
    }
  }
  const edges = getEdges(mesh);
  const boundaryEdgeIndices: number[] = [];
  const boundaryVerts = new Set<number>();
  edges.forEach(([a, b], idx) => {
    if (edgeCounts.get(edgeKey(a, b)) === 1) {
      boundaryEdgeIndices.push(idx);
      boundaryVerts.add(a);
      boundaryVerts.add(b);
    }
  });
  if (subMode === 'edge') return boundaryEdgeIndices;
  if (subMode === 'vertex') return Array.from(boundaryVerts);
  const outFaces: number[] = [];
  mesh.faces.forEach((f, fi) => {
    for (let i = 0; i < f.length; i++) {
      if (edgeCounts.get(edgeKey(f[i], f[(i + 1) % f.length])) === 1) {
        outFaces.push(fi);
        break;
      }
    }
  });
  return outFaces;
}

/**
 * To Sphere (Blender Shift+Alt+S): morphs selected vertices toward a sphere around their centroid.
 */
export function toSphereVertices(
  input: EditableMesh,
  vertexIndices: number[],
  factor = 0.7
): EditableMesh {
  const mesh = cloneMesh(input);
  const targets =
    vertexIndices.length > 0
      ? vertexIndices
      : mesh.vertices.map((_, i) => i);
  if (targets.length < 3) return mesh;

  let cx = 0, cy = 0, cz = 0;
  for (const vi of targets) {
    cx += mesh.vertices[vi][0];
    cy += mesh.vertices[vi][1];
    cz += mesh.vertices[vi][2];
  }
  cx /= targets.length;
  cy /= targets.length;
  cz /= targets.length;

  let avgR = 0;
  for (const vi of targets) {
    const v = mesh.vertices[vi];
    avgR += Math.hypot(v[0] - cx, v[1] - cy, v[2] - cz);
  }
  avgR /= targets.length;

  for (const vi of targets) {
    const v = mesh.vertices[vi];
    const dx = v[0] - cx, dy = v[1] - cy, dz = v[2] - cz;
    const len = Math.hypot(dx, dy, dz) || 1;
    const sx = cx + (dx / len) * avgR;
    const sy = cy + (dy / len) * avgR;
    const sz = cz + (dz / len) * avgR;
    v[0] = v[0] + (sx - v[0]) * factor;
    v[1] = v[1] + (sy - v[1]) * factor;
    v[2] = v[2] + (sz - v[2]) * factor;
  }
  return mesh;
}

/* ==================== SCULPT MODE BRUSH ENGINE ==================== */

/**
 * Apply a single real-time sculpt brush dab in object-local space.
 * Supports 10 brushes (draw, clay, inflate, blob, crease, smooth, grab, pinch, flatten, twist),
 * X/Y/Z mirror symmetry, radial Y-symmetry (1/4/6/8), and Smooth/Sharp/Constant falloff.
 */
export function applySculptDab(
  mesh: EditableMesh,
  localCenter: Vec3,
  localNormal: Vec3,
  localDragDelta: Vec3,
  settings: SculptSettings,
  invertOverride = false
): boolean {
  const {
    brush,
    radius,
    strength,
    invert,
    symmetryX,
    symmetryY,
    symmetryZ,
    radialSymmetry,
    falloff: falloffType,
  } = settings;
  const r = Math.max(0.05, radius);
  const sign = invert !== invertOverride ? -1 : 1;

  // Build mirrored & radial symmetry centers
  const baseCenters: { c: Vec3; n: Vec3; d: Vec3 }[] = [
    { c: localCenter, n: localNormal, d: localDragDelta },
  ];
  const mirrorAlong = (idx: 0 | 1 | 2) => {
    const existing = [...baseCenters];
    for (const item of existing) {
      const nc: Vec3 = [...item.c];
      const nn: Vec3 = [...item.n];
      const nd: Vec3 = [...item.d];
      nc[idx] = -nc[idx];
      nn[idx] = -nn[idx];
      nd[idx] = -nd[idx];
      baseCenters.push({ c: nc, n: nn, d: nd });
    }
  };
  if (symmetryX) mirrorAlong(0);
  if (symmetryY) mirrorAlong(1);
  if (symmetryZ) mirrorAlong(2);

  const centers: { c: Vec3; n: Vec3; d: Vec3 }[] = [];
  const radCount = Math.max(1, radialSymmetry || 1);
  for (let k = 0; k < radCount; k++) {
    const ang = (k / radCount) * Math.PI * 2;
    const cs = Math.cos(ang);
    const sn = Math.sin(ang);
    for (const item of baseCenters) {
      if (k === 0) {
        centers.push(item);
      } else {
        const rot = (v: Vec3): Vec3 => [
          v[0] * cs - v[2] * sn,
          v[1],
          v[0] * sn + v[2] * cs,
        ];
        centers.push({ c: rot(item.c), n: rot(item.n), d: rot(item.d) });
      }
    }
  }

  let vertNormals: Vec3[] | null = null;
  if (brush === 'inflate' || brush === 'blob') {
    vertNormals = computeVertexNormals(mesh);
  }

  let neighbors: Map<number, Set<number>> | null = null;
  if (brush === 'smooth') {
    neighbors = new Map();
    for (const face of mesh.faces) {
      for (let i = 0; i < face.length; i++) {
        const a = face[i];
        const b = face[(i + 1) % face.length];
        if (!neighbors.has(a)) neighbors.set(a, new Set());
        if (!neighbors.has(b)) neighbors.set(b, new Set());
        neighbors.get(a)!.add(b);
        neighbors.get(b)!.add(a);
      }
    }
  }

  let modified = false;
  const origVerts =
    brush === 'smooth' ? mesh.vertices.map((v) => [...v] as Vec3) : null;

  for (const { c, n, d } of centers) {
    for (let i = 0; i < mesh.vertices.length; i++) {
      const v = mesh.vertices[i];
      const dx = v[0] - c[0];
      const dy = v[1] - c[1];
      const dz = v[2] - c[2];
      const dist = Math.hypot(dx, dy, dz);
      if (dist >= r) continue;

      const u = 1 - dist / r;
      const falloff =
        falloffType === 'sharp'
          ? u * u * u
          : falloffType === 'constant'
          ? Math.min(1, u * 3.5)
          : u * u * (3 - 2 * u);
      const w = falloff * strength;
      modified = true;

      if (brush === 'draw') {
        const step = w * 0.08 * sign;
        v[0] += n[0] * step;
        v[1] += n[1] * step;
        v[2] += n[2] * step;
      } else if (brush === 'clay') {
        // Flat-topped clay strip build-up toward elevated brush plane
        const targetOffset = 0.065 * strength * sign;
        const planeDist = dx * n[0] + dy * n[1] + dz * n[2];
        const step = falloff * 0.25;
        const delta = targetOffset - planeDist;
        v[0] += n[0] * delta * step;
        v[1] += n[1] * delta * step;
        v[2] += n[2] * delta * step;
      } else if (brush === 'inflate' && vertNormals) {
        const vn = vertNormals[i];
        const step = w * 0.08 * sign;
        v[0] += vn[0] * step;
        v[1] += vn[1] * step;
        v[2] += vn[2] * step;
      } else if (brush === 'blob' && vertNormals) {
        const vn = vertNormals[i];
        const dome = Math.sqrt(Math.max(0, 1 - (dist / r) ** 2));
        const step = dome * strength * 0.1 * sign;
        v[0] += vn[0] * step;
        v[1] += vn[1] * step;
        v[2] += vn[2] * step;
      } else if (brush === 'crease') {
        // Carve inward along normal + pinch inward toward brush center
        const carve = w * 0.07 * -sign;
        const pinch = w * 0.11;
        v[0] += n[0] * carve + (c[0] - v[0]) * pinch;
        v[1] += n[1] * carve + (c[1] - v[1]) * pinch;
        v[2] += n[2] * carve + (c[2] - v[2]) * pinch;
      } else if (brush === 'grab') {
        const step = falloff * Math.min(1, strength * 1.4);
        v[0] += d[0] * step;
        v[1] += d[1] * step;
        v[2] += d[2] * step;
      } else if (brush === 'pinch') {
        const step = w * 0.12 * sign;
        v[0] += (c[0] - v[0]) * step;
        v[1] += (c[1] - v[1]) * step;
        v[2] += (c[2] - v[2]) * step;
      } else if (brush === 'flatten') {
        const planeDist = dx * n[0] + dy * n[1] + dz * n[2];
        const step = w * 0.22;
        v[0] -= n[0] * planeDist * step;
        v[1] -= n[1] * planeDist * step;
        v[2] -= n[2] * planeDist * step;
      } else if (brush === 'twist') {
        // Rotate vertex around brush normal axis by w * 0.35 rad
        const ang = w * 0.35 * sign;
        const cs = Math.cos(ang);
        const sn = Math.sin(ang);
        // Rodrigues' rotation formula on (dx, dy, dz) around n
        const dot = dx * n[0] + dy * n[1] + dz * n[2];
        const cx = n[1] * dz - n[2] * dy;
        const cy = n[2] * dx - n[0] * dz;
        const cz = n[0] * dy - n[1] * dx;
        v[0] = c[0] + dx * cs + cx * sn + n[0] * dot * (1 - cs);
        v[1] = c[1] + dy * cs + cy * sn + n[1] * dot * (1 - cs);
        v[2] = c[2] + dz * cs + cz * sn + n[2] * dot * (1 - cs);
      } else if (brush === 'smooth' && neighbors && origVerts) {
        const nbrs = neighbors.get(i);
        if (!nbrs || nbrs.size === 0) continue;
        let ax = 0, ay = 0, az = 0;
        for (const ni of nbrs) {
          ax += origVerts[ni][0];
          ay += origVerts[ni][1];
          az += origVerts[ni][2];
        }
        ax /= nbrs.size;
        ay /= nbrs.size;
        az /= nbrs.size;
        const step = Math.min(0.65, w * 0.45);
        v[0] += (ax - v[0]) * step;
        v[1] += (ay - v[1]) * step;
        v[2] += (az - v[2]) * step;
      }
    }
  }

  return modified;
}

/* ==================== 3D TEXTURE / VERTEX PAINT BRUSH ==================== */

function parseHexToFloatRgb(hex: string): Vec3 {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16) || 0;
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

export function applyVertexPaintDab(
  mesh: EditableMesh,
  localCenter: Vec3,
  settings: TexturePaintSettings,
  baseFillHex: string
): boolean {
  const baseRgb = parseHexToFloatRgb(baseFillHex);
  if (!mesh.vertexColors || mesh.vertexColors.length !== mesh.vertices.length) {
    mesh.vertexColors = mesh.vertices.map(() => [...baseRgb] as Vec3);
  }
  const paintRgb = parseHexToFloatRgb(settings.color);
  const r = Math.max(0.05, settings.radius);
  const centers: Vec3[] = [localCenter];
  if (settings.symmetryX) {
    centers.push([-localCenter[0], localCenter[1], localCenter[2]]);
  }

  let modified = false;
  for (const c of centers) {
    for (let i = 0; i < mesh.vertices.length; i++) {
      const v = mesh.vertices[i];
      const dist = Math.hypot(v[0] - c[0], v[1] - c[1], v[2] - c[2]);
      if (dist >= r) continue;
      const u = 1 - dist / r;
      const w = Math.min(1, u * u * (3 - 2 * u) * settings.strength);
      const vc = mesh.vertexColors[i];
      vc[0] += (paintRgb[0] - vc[0]) * w;
      vc[1] += (paintRgb[1] - vc[1]) * w;
      vc[2] += (paintRgb[2] - vc[2]) * w;
      modified = true;
    }
  }
  return modified;
}

export function fillVertexColors(mesh: EditableMesh, hex: string): EditableMesh {
  const next = cloneMesh(mesh);
  const rgb = parseHexToFloatRgb(hex);
  next.vertexColors = next.vertices.map(() => [...rgb] as Vec3);
  return next;
}

export function clearVertexColors(mesh: EditableMesh): EditableMesh {
  const next = cloneMesh(mesh);
  delete next.vertexColors;
  return next;
}

/* ==================== ADVANCED EDIT MODE TOOLS ==================== */

/**
 * Intrude selected faces inward into the mesh (optional inset lip + negative normal carve).
 */
export function intrudeFaces(
  input: EditableMesh,
  faceIndices: number[],
  depth = 0.35,
  insetLip = 0.12
): MeshOpResult {
  if (faceIndices.length === 0) return { mesh: input, selectedFaces: [] };
  let working = input;
  let activeFaces = faceIndices;
  if (insetLip > 0.01) {
    const insetRes = insetFaces(working, activeFaces, insetLip);
    working = insetRes.mesh;
    activeFaces = insetRes.selectedFaces ?? activeFaces;
  }
  return extrudeFaces(working, activeFaces, -Math.abs(depth));
}

/**
 * Extrude & Scale (Tapered Extrude) — extrudes faces along normal then scales the new cap.
 */
export function taperedExtrudeFaces(
  input: EditableMesh,
  faceIndices: number[],
  distance = 0.45,
  scaleFactor = 0.65
): MeshOpResult {
  if (faceIndices.length === 0) return { mesh: input, selectedFaces: [] };
  const res = extrudeFaces(input, faceIndices, distance);
  const mesh = res.mesh;
  const newFaces = res.selectedFaces ?? [];
  const vertSet = new Set<number>();
  for (const fi of newFaces) {
    const f = mesh.faces[fi];
    if (f) f.forEach((v) => vertSet.add(v));
  }
  if (vertSet.size === 0) return res;

  let cx = 0, cy = 0, cz = 0;
  for (const vi of vertSet) {
    cx += mesh.vertices[vi][0];
    cy += mesh.vertices[vi][1];
    cz += mesh.vertices[vi][2];
  }
  cx /= vertSet.size;
  cy /= vertSet.size;
  cz /= vertSet.size;

  for (const vi of vertSet) {
    const v = mesh.vertices[vi];
    mesh.vertices[vi] = [
      cx + (v[0] - cx) * scaleFactor,
      cy + (v[1] - cy) * scaleFactor,
      cz + (v[2] - cz) * scaleFactor,
    ];
  }
  return { mesh, selectedFaces: newFaces };
}

/**
 * Scale each selected face individually around its own face center.
 */
export function scaleIndividualFaces(
  input: EditableMesh,
  faceIndices: number[],
  factor = 0.8
): EditableMesh {
  if (faceIndices.length === 0) return input;
  const mesh = cloneMesh(input);
  for (const fi of faceIndices) {
    const face = mesh.faces[fi];
    if (!face || face.length < 3) continue;
    const c = computeFaceCenter(mesh, face);
    for (const vi of face) {
      const v = mesh.vertices[vi];
      mesh.vertices[vi] = [
        c[0] + (v[0] - c[0]) * factor,
        c[1] + (v[1] - c[1]) * factor,
        c[2] + (v[2] - c[2]) * factor,
      ];
    }
  }
  return mesh;
}

/**
 * Rip / Edge Split selected faces (detaches them from neighboring faces so they can move freely).
 */
export function ripFaces(
  input: EditableMesh,
  faceIndices: number[]
): MeshOpResult {
  if (faceIndices.length === 0) return { mesh: input, selectedFaces: [] };
  const mesh = cloneMesh(input);
  const oldToNew = new Map<number, number>();
  for (const fi of faceIndices) {
    const face = mesh.faces[fi];
    if (!face) continue;
    mesh.faces[fi] = face.map((vi) => {
      let nvi = oldToNew.get(vi);
      if (nvi === undefined) {
        nvi = mesh.vertices.length;
        mesh.vertices.push([...mesh.vertices[vi]] as Vec3);
        oldToNew.set(vi, nvi);
      }
      return nvi;
    });
  }
  return { mesh: compactMesh(mesh), selectedFaces: faceIndices };
}

/**
 * Bisect mesh along a plane and optionally discard one side ('none' | 'pos' | 'neg').
 */
export function bisectMesh(
  input: EditableMesh,
  axis: Axis,
  pos = 0,
  clearSide: 'none' | 'pos' | 'neg' = 'neg'
): EditableMesh {
  const sliced = loopCutMesh(input, axis, pos);
  if (clearSide === 'none') return sliced;
  const axisIdx = axis === 'x' ? 0 : axis === 'y' ? 1 : 2;
  const eps = 1e-4;
  const keptFaces = sliced.faces.filter((face) => {
    const c = computeFaceCenter(sliced, face);
    return clearSide === 'neg' ? c[axisIdx] >= pos - eps : c[axisIdx] <= pos + eps;
  });
  return compactMesh({ vertices: sliced.vertices, faces: keptFaces });
}

/**
 * Symmetrize Mesh (Blender Mesh -> Symmetrize): keeps +half along axis and mirrors it across 0.
 */
export function symmetrizeMesh(input: EditableMesh, axis: Axis = 'x'): EditableMesh {
  const half = bisectMesh(input, axis, 0, 'neg');
  const axisIdx = axis === 'x' ? 0 : axis === 'y' ? 1 : 2;
  const result = cloneMesh(half);
  const vOffset = result.vertices.length;

  for (const v of half.vertices) {
    const mv: Vec3 = [v[0], v[1], v[2]];
    mv[axisIdx] = -mv[axisIdx];
    result.vertices.push(mv);
  }
  for (const face of half.faces) {
    result.faces.push([...face].reverse().map((vi) => vi + vOffset));
  }
  return mergeByDistance(result, 1e-4).mesh;
}

/**
 * Convert coplanar adjacent triangles into Quads (Blender Alt+J: Tris to Quads).
 */
export function trisToQuads(input: EditableMesh): EditableMesh {
  const mesh = cloneMesh(input);
  const edgeToTris = new Map<string, number[]>();
  mesh.faces.forEach((f, fi) => {
    if (f.length !== 3) return;
    for (let i = 0; i < 3; i++) {
      const k = edgeKey(f[i], f[(i + 1) % 3]);
      if (!edgeToTris.has(k)) edgeToTris.set(k, []);
      edgeToTris.get(k)!.push(fi);
    }
  });

  const used = new Set<number>();
  const newFaces: number[][] = [];

  for (const [, tris] of edgeToTris.entries()) {
    if (tris.length !== 2) continue;
    const [t1Idx, t2Idx] = tris;
    if (used.has(t1Idx) || used.has(t2Idx)) continue;
    const f1 = mesh.faces[t1Idx];
    const f2 = mesh.faces[t2Idx];
    const n1 = computeFaceNormal(mesh, f1);
    const n2 = computeFaceNormal(mesh, f2);
    const dot = n1[0] * n2[0] + n1[1] * n2[1] + n1[2] * n2[2];
    if (dot < 0.96) continue; // Only merge nearly coplanar triangles

    // Find shared edge in f1's winding order
    const set2 = new Set(f2);
    let sharedIdx = -1;
    for (let i = 0; i < 3; i++) {
      if (set2.has(f1[i]) && set2.has(f1[(i + 1) % 3])) {
        sharedIdx = i;
        break;
      }
    }
    if (sharedIdx < 0) continue;
    const a = f1[sharedIdx];
    const b = f1[(sharedIdx + 1) % 3];
    const c = f1[(sharedIdx + 2) % 3];
    const d = f2.find((v) => v !== a && v !== b);
    if (d === undefined) continue;

    newFaces.push([a, d, b, c]);
    used.add(t1Idx);
    used.add(t2Idx);
  }

  mesh.faces.forEach((f, fi) => {
    if (!used.has(fi)) newFaces.push(f);
  });

  return { vertices: mesh.vertices, faces: newFaces };
}

/**
 * Select Random 50% of elements (Blender Select -> Select Random).
 */
export function selectRandomSub(
  mesh: EditableMesh,
  subMode: SubObjectMode,
  ratio = 0.5
): number[] {
  const total =
    subMode === 'vertex'
      ? mesh.vertices.length
      : subMode === 'edge'
      ? getEdges(mesh).length
      : mesh.faces.length;
  const out: number[] = [];
  for (let i = 0; i < total; i++) {
    if (Math.random() < ratio) out.push(i);
  }
  return out;
}

/**
 * Push / Pull selected vertices radially from their centroid (Blender Push/Pull).
 */
export function pushPullVertices(
  input: EditableMesh,
  vertexIndices: number[],
  amount = 0.25
): EditableMesh {
  const mesh = cloneMesh(input);
  const targets =
    vertexIndices.length > 0
      ? vertexIndices
      : mesh.vertices.map((_, i) => i);
  if (targets.length === 0) return mesh;
  let cx = 0, cy = 0, cz = 0;
  for (const vi of targets) {
    cx += mesh.vertices[vi][0];
    cy += mesh.vertices[vi][1];
    cz += mesh.vertices[vi][2];
  }
  cx /= targets.length;
  cy /= targets.length;
  cz /= targets.length;
  for (const vi of targets) {
    const v = mesh.vertices[vi];
    const dx = v[0] - cx, dy = v[1] - cy, dz = v[2] - cz;
    const len = Math.hypot(dx, dy, dz) || 1;
    mesh.vertices[vi] = [
      v[0] + (dx / len) * amount,
      v[1] + (dy / len) * amount,
      v[2] + (dz / len) * amount,
    ];
  }
  return mesh;
}

/**
 * Shear selected vertices along an axis (Blender Shift+Ctrl+Alt+S).
 */
export function shearVertices(
  input: EditableMesh,
  vertexIndices: number[],
  axis: Axis,
  amount = 0.35
): EditableMesh {
  const mesh = cloneMesh(input);
  const targets =
    vertexIndices.length > 0
      ? vertexIndices
      : mesh.vertices.map((_, i) => i);
  const targetIdx = axis === 'x' ? 0 : axis === 'y' ? 1 : 2;
  const driverIdx = axis === 'y' ? 0 : 1;
  for (const vi of targets) {
    const v = mesh.vertices[vi];
    v[targetIdx] += v[driverIdx] * amount;
  }
  return mesh;
}

/**
 * Separate disconnected mesh islands into separate EditableMeshes (Blender P -> By Loose Parts).
 */
export function separateLooseParts(input: EditableMesh): EditableMesh[] {
  if (input.faces.length === 0) return [];
  const vertToFaces = new Map<number, number[]>();
  input.faces.forEach((f, fi) => {
    for (const v of f) {
      let arr = vertToFaces.get(v);
      if (!arr) {
        arr = [];
        vertToFaces.set(v, arr);
      }
      arr.push(fi);
    }
  });

  const visited = new Set<number>();
  const islands: EditableMesh[] = [];

  for (let fi = 0; fi < input.faces.length; fi++) {
    if (visited.has(fi)) continue;
    const queue = [fi];
    visited.add(fi);
    const islandFaces: number[][] = [];
    while (queue.length > 0) {
      const curr = queue.pop()!;
      const f = input.faces[curr];
      islandFaces.push([...f]);
      for (const v of f) {
        for (const nf of vertToFaces.get(v) ?? []) {
          if (!visited.has(nf)) {
            visited.add(nf);
            queue.push(nf);
          }
        }
      }
    }
    islands.push(
      compactMesh({
        vertices: input.vertices.map((v) => [...v] as Vec3),
        faces: islandFaces,
      })
    );
  }
  return islands;
}
