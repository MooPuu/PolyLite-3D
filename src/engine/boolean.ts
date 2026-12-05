import * as THREE from 'three';
import {
  ADDITION,
  Brush,
  Evaluator,
  INTERSECTION,
  SUBTRACTION,
} from 'three-bvh-csg';
import { EditableMesh, SceneObject, Vec3 } from '../types';
import { buildBufferGeometry, createPrimitive, fromThreeGeometry } from './mesh';
import { evaluateModifierStack } from './modifiers';

export type BooleanOp = 'union' | 'difference' | 'intersect';
export type QuickCutterShape = 'cube' | 'sphere' | 'cylinder';

function ensureCSGAttributes(geom: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = geom.index ? geom.toNonIndexed() : geom.clone();
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  const count = g.getAttribute('position').count;
  if (!g.getAttribute('uv')) {
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(count * 2), 2));
  }
  return g;
}

function toCSGOperation(op: BooleanOp) {
  switch (op) {
    case 'union':
      return ADDITION;
    case 'difference':
      return SUBTRACTION;
    case 'intersect':
      return INTERSECTION;
  }
}

/**
 * Perform exact CSG Boolean (Union / Difference / Intersect) between `target` and `cutter` objects.
 * Returns the resulting EditableMesh in `target`'s local space.
 */
export function booleanWithObject(
  target: SceneObject,
  cutter: SceneObject,
  op: BooleanOp
): EditableMesh {
  const targetBuilt = buildBufferGeometry(target.mesh, true);
  const cutterEval = evaluateModifierStack(cutter.mesh, cutter.modifiers);
  const cutterBuilt = buildBufferGeometry(cutterEval, true);

  const gA = ensureCSGAttributes(targetBuilt.geometry);
  const gB = ensureCSGAttributes(cutterBuilt.geometry);

  const brushA = new Brush(gA);
  brushA.position.set(...target.position);
  brushA.rotation.set(...target.rotation);
  brushA.scale.set(...target.scale);
  brushA.updateMatrixWorld(true);

  const brushB = new Brush(gB);
  brushB.position.set(...cutter.position);
  brushB.rotation.set(...cutter.rotation);
  brushB.scale.set(...cutter.scale);
  brushB.updateMatrixWorld(true);

  const evaluator = new Evaluator();
  evaluator.useGroups = false;
  const result = evaluator.evaluate(brushA, brushB, toCSGOperation(op));

  // Transform resulting world-space geometry back into target's local space
  const invTarget = brushA.matrixWorld.clone().invert();
  result.geometry.applyMatrix4(invTarget);

  const outMesh = fromThreeGeometry(result.geometry, 1e-4);
  gA.dispose();
  gB.dispose();
  targetBuilt.geometry.dispose();
  cutterBuilt.geometry.dispose();
  result.geometry.dispose();
  return outMesh;
}

/**
 * Quick 1-click Edit Mode Boolean using a primitive cutter positioned at `localCenter` (or mesh center).
 */
export function booleanWithQuickShape(
  targetMesh: EditableMesh,
  shape: QuickCutterShape,
  op: BooleanOp,
  cutterScale = 0.65,
  localCenter?: Vec3
): EditableMesh {
  const targetBuilt = buildBufferGeometry(targetMesh, true);
  const cutterRaw = createPrimitive(shape);
  const cutterBuilt = buildBufferGeometry(cutterRaw, true);

  const gA = ensureCSGAttributes(targetBuilt.geometry);
  const gB = ensureCSGAttributes(cutterBuilt.geometry);

  const brushA = new Brush(gA);
  brushA.updateMatrixWorld(true);

  const brushB = new Brush(gB);
  const center: Vec3 = localCenter ?? [0, 0, 0];
  brushB.position.set(center[0], center[1], center[2]);
  brushB.scale.set(cutterScale, cutterScale, cutterScale);
  brushB.updateMatrixWorld(true);

  const evaluator = new Evaluator();
  evaluator.useGroups = false;
  const result = evaluator.evaluate(brushA, brushB, toCSGOperation(op));

  const outMesh = fromThreeGeometry(result.geometry, 1e-4);
  gA.dispose();
  gB.dispose();
  targetBuilt.geometry.dispose();
  cutterBuilt.geometry.dispose();
  result.geometry.dispose();
  return outMesh;
}
