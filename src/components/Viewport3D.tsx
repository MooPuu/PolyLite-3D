import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import {
  CameraPreset,
  EditableMesh,
  EditorMode,
  LightingPreset,
  SceneObject,
  SculptSettings,
  ShadingMode,
  SubObjectMode,
  SubObjectSelection,
  TexturePaintSettings,
  ThemeMode,
  TransformSpace,
  TransformTool,
  Vec3,
} from '../types';
import {
  buildBufferGeometry,
  buildEdgeLineGeometry,
  buildSelectedFacesGeometry,
  cloneMesh,
  computeFaceCenter,
  getEdges,
} from '../engine/mesh';
import { evaluateModifierStack } from '../engine/modifiers';
import { applySculptDab, applyVertexPaintDab } from '../engine/operations';
import { getMaterialTextures } from '../engine/textures';

interface Viewport3DProps {
  objects: SceneObject[];
  selectedId: string | null;
  selectedIds: string[];
  editorMode: EditorMode;
  subObjectMode: SubObjectMode;
  subSelection: SubObjectSelection;
  sculptSettings: SculptSettings;
  texturePaint: TexturePaintSettings;
  boxSelectMode: boolean;
  onToggleBoxSelect: () => void;
  transformTool: TransformTool;
  transformSpace: TransformSpace;
  snapEnabled: boolean;
  shadingMode: ShadingMode;
  lightingPreset: LightingPreset;
  themeMode: ThemeMode;
  cameraRequest: { preset: CameraPreset; seq: number } | null;
  onSelectObject: (id: string | null, additive?: boolean) => void;
  onSelectObjects: (ids: string[]) => void;
  onUpdateObjectTransform: (
    id: string,
    position: Vec3,
    rotation: Vec3,
    scale: Vec3
  ) => void;
  onUpdateMultiObjectTransforms: (
    updates: { id: string; position: Vec3; rotation: Vec3; scale: Vec3 }[]
  ) => void;
  onSelectSubObject: (sel: SubObjectSelection) => void;
  onCommitEditMesh: (id: string, mesh: EditableMesh) => void;
  onCameraPreset: (preset: CameraPreset) => void;
}

interface ObjectEntry {
  group: THREE.Group;
  mesh: THREE.Mesh;
  wireOverlay: THREE.LineSegments;
  triToFace: number[];
}

function getSelectedVertexIndices(
  mesh: EditableMesh,
  subMode: SubObjectMode,
  sel: SubObjectSelection
): number[] {
  const set = new Set<number>();
  if (subMode === 'vertex') {
    for (const vi of sel.vertices) {
      if (vi >= 0 && vi < mesh.vertices.length) set.add(vi);
    }
  } else if (subMode === 'edge') {
    const edges = getEdges(mesh);
    for (const ei of sel.edges) {
      const e = edges[ei];
      if (e) {
        set.add(e[0]);
        set.add(e[1]);
      }
    }
  } else if (subMode === 'face') {
    for (const fi of sel.faces) {
      const f = mesh.faces[fi];
      if (f) {
        for (const vi of f) set.add(vi);
      }
    }
  }
  return Array.from(set);
}

function distToSegment2D(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

export const Viewport3D: React.FC<Viewport3DProps> = ({
  objects,
  selectedId,
  selectedIds,
  editorMode,
  subObjectMode,
  subSelection,
  sculptSettings,
  texturePaint,
  boxSelectMode,
  onToggleBoxSelect,
  transformTool,
  transformSpace,
  snapEnabled,
  shadingMode,
  lightingPreset,
  themeMode,
  cameraRequest,
  onSelectObject,
  onSelectObjects,
  onUpdateObjectTransform,
  onUpdateMultiObjectTransforms,
  onSelectSubObject,
  onCommitEditMesh,
  onCameraPreset,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [marquee, setMarquee] = React.useState<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  } | null>(null);

  // Latest props ref for event listeners
  const propsRef = useRef({
    objects,
    selectedId,
    selectedIds,
    editorMode,
    subObjectMode,
    subSelection,
    sculptSettings,
    texturePaint,
    boxSelectMode,
    transformTool,
    transformSpace,
    snapEnabled,
    shadingMode,
    onSelectObject,
    onSelectObjects,
    onUpdateObjectTransform,
    onUpdateMultiObjectTransforms,
    onSelectSubObject,
    onCommitEditMesh,
  });
  propsRef.current = {
    objects,
    selectedId,
    selectedIds,
    editorMode,
    subObjectMode,
    subSelection,
    sculptSettings,
    texturePaint,
    boxSelectMode,
    transformTool,
    transformSpace,
    snapEnabled,
    shadingMode,
    onSelectObject,
    onSelectObjects,
    onUpdateObjectTransform,
    onUpdateMultiObjectTransforms,
    onSelectSubObject,
    onCommitEditMesh,
  };

  // Three.js persistent handles
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const orbitRef = useRef<OrbitControls | null>(null);
  const transformRef = useRef<TransformControls | null>(null);
  const lightsGroupRef = useRef<THREE.Group | null>(null);
  const gridRef = useRef<THREE.GridHelper | null>(null);
  const objectsGroupRef = useRef<THREE.Group | null>(null);
  const editOverlayGroupRef = useRef<THREE.Group | null>(null);
  const subPivotRef = useRef<THREE.Object3D | null>(null);
  const brushRingRef = useRef<THREE.Mesh | null>(null);
  const entriesRef = useRef<Map<string, ObjectEntry>>(new Map());

  // Sculpt stroke live state
  const sculptRef = useRef<{
    active: boolean;
    objectId: string;
    workingMesh: EditableMesh | null;
    lastLocalHit: THREE.Vector3 | null;
    modified: boolean;
  }>({
    active: false,
    objectId: '',
    workingMesh: null,
    lastLocalHit: null,
    modified: false,
  });

  // Multi-object live drag state
  const multiObjDragRef = useRef<{
    active: boolean;
    startPivotPos: THREE.Vector3;
    startPivotQuat: THREE.Quaternion;
    startPivotScale: THREE.Vector3;
    items: {
      id: string;
      startPos: THREE.Vector3;
      startQuat: THREE.Quaternion;
      startScale: THREE.Vector3;
    }[];
  }>({
    active: false,
    startPivotPos: new THREE.Vector3(),
    startPivotQuat: new THREE.Quaternion(),
    startPivotScale: new THREE.Vector3(1, 1, 1),
    items: [],
  });

  // Marquee box-select drag state
  const marqueeRef = useRef<{
    active: boolean;
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    additive: boolean;
  }>({
    active: false,
    x1: 0,
    y1: 0,
    x2: 0,
    y2: 0,
    additive: false,
  });

  // Sub-object live drag state
  const subDragRef = useRef<{
    active: boolean;
    objectId: string;
    baseMesh: EditableMesh;
    affectedVerts: number[];
    startPivotPos: THREE.Vector3;
    startPivotQuat: THREE.Quaternion;
    startPivotScale: THREE.Vector3;
    objWorldMatrix: THREE.Matrix4;
    objWorldInv: THREE.Matrix4;
    workingMesh: EditableMesh | null;
  }>({
    active: false,
    objectId: '',
    baseMesh: { vertices: [], faces: [] },
    affectedVerts: [],
    startPivotPos: new THREE.Vector3(),
    startPivotQuat: new THREE.Quaternion(),
    startPivotScale: new THREE.Vector3(1, 1, 1),
    objWorldMatrix: new THREE.Matrix4(),
    objWorldInv: new THREE.Matrix4(),
    workingMesh: null,
  });

  // Helper to rebuild edit-mode overlays for a given mesh & object group
  const rebuildEditOverlay = (
    obj: SceneObject,
    meshData: EditableMesh,
    subMode: SubObjectMode,
    sel: SubObjectSelection
  ) => {
    const overlayGroup = editOverlayGroupRef.current;
    if (!overlayGroup) return;

    while (overlayGroup.children.length > 0) {
      const child = overlayGroup.children[0];
      overlayGroup.remove(child);
      if ((child as THREE.Mesh).geometry) (child as THREE.Mesh).geometry.dispose();
      const mat = (child as THREE.Mesh).material;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else if (mat) mat.dispose();
    }

    overlayGroup.position.set(...obj.position);
    overlayGroup.rotation.set(...obj.rotation);
    overlayGroup.scale.set(...obj.scale);

    // 1. All edges wireframe
    const allEdgesGeom = buildEdgeLineGeometry(meshData);
    const allEdgesMat = new THREE.LineBasicMaterial({
      color: 0x3b82f6,
      transparent: true,
      opacity: 0.72,
      depthTest: true,
    });
    const allEdgesLine = new THREE.LineSegments(allEdgesGeom, allEdgesMat);
    allEdgesLine.renderOrder = 5;
    overlayGroup.add(allEdgesLine);

    // 2. Selected edges highlight
    if (subMode === 'edge' && sel.edges.length > 0) {
      const edges = getEdges(meshData);
      const pos: number[] = [];
      for (const ei of sel.edges) {
        const e = edges[ei];
        if (!e) continue;
        const a = meshData.vertices[e[0]];
        const b = meshData.vertices[e[1]];
        if (!a || !b) continue;
        pos.push(a[0], a[1], a[2], b[0], b[1], b[2]);
      }
      const selEdgeGeom = new THREE.BufferGeometry();
      selEdgeGeom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      const selEdgeMat = new THREE.LineBasicMaterial({
        color: 0xf97316,
        depthTest: false,
      });
      const selEdgeLine = new THREE.LineSegments(selEdgeGeom, selEdgeMat);
      selEdgeLine.renderOrder = 12;
      overlayGroup.add(selEdgeLine);
    }

    // 3. Selected faces translucent orange overlay
    if (subMode === 'face' && sel.faces.length > 0) {
      const faceGeom = buildSelectedFacesGeometry(meshData, sel.faces);
      const faceMat = new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const faceMesh = new THREE.Mesh(faceGeom, faceMat);
      faceMesh.renderOrder = 8;
      overlayGroup.add(faceMesh);
    }

    // 4. Vertices points (shown prominently in vertex mode, subtle in edge/face)
    if (subMode === 'vertex') {
      const selectedSet = new Set(sel.vertices);
      const unselPos: number[] = [];
      const selPos: number[] = [];
      for (let i = 0; i < meshData.vertices.length; i++) {
        const v = meshData.vertices[i];
        if (selectedSet.has(i)) selPos.push(v[0], v[1], v[2]);
        else unselPos.push(v[0], v[1], v[2]);
      }

      if (unselPos.length > 0) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(unselPos, 3));
        const m = new THREE.PointsMaterial({
          color: 0x93c5fd,
          size: 7,
          sizeAttenuation: false,
          depthTest: false,
        });
        const pts = new THREE.Points(g, m);
        pts.renderOrder = 10;
        overlayGroup.add(pts);
      }
      if (selPos.length > 0) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(selPos, 3));
        const m = new THREE.PointsMaterial({
          color: 0xf97316,
          size: 11,
          sizeAttenuation: false,
          depthTest: false,
        });
        const pts = new THREE.Points(g, m);
        pts.renderOrder = 15;
        overlayGroup.add(pts);
      }
    }
  };

  // Initialize Three.js scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xeef2f7);
    sceneRef.current = scene;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 600;
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.05, 500);
    camera.position.set(5.5, 4.2, 6.2);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Grid & Axes
    const grid = new THREE.GridHelper(32, 32, 0x94a3b8, 0xcbd5e1);
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.72;
    scene.add(grid);
    gridRef.current = grid;

    const axes = new THREE.AxesHelper(2.5);
    axes.position.y = 0.002;
    scene.add(axes);

    const lightsGroup = new THREE.Group();
    scene.add(lightsGroup);
    lightsGroupRef.current = lightsGroup;

    const objectsGroup = new THREE.Group();
    scene.add(objectsGroup);
    objectsGroupRef.current = objectsGroup;

    const editOverlayGroup = new THREE.Group();
    scene.add(editOverlayGroup);
    editOverlayGroupRef.current = editOverlayGroup;

    const subPivot = new THREE.Object3D();
    scene.add(subPivot);
    subPivotRef.current = subPivot;

    // 3D Sculpt Brush Ring Cursor
    const ringGeom = new THREE.RingGeometry(0.92, 1.0, 48);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x0a84ff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      depthTest: false,
    });
    const brushRing = new THREE.Mesh(ringGeom, ringMat);
    brushRing.visible = false;
    brushRing.renderOrder = 25;
    scene.add(brushRing);
    brushRingRef.current = brushRing;

    // OrbitControls
    const orbit = new OrbitControls(camera, renderer.domElement);
    orbit.enableDamping = true;
    orbit.dampingFactor = 0.08;
    orbit.minDistance = 0.4;
    orbit.maxDistance = 120;
    orbit.target.set(0, 0.5, 0);
    orbitRef.current = orbit;

    // TransformControls
    const transform = new TransformControls(camera, renderer.domElement);
    transform.setSize(0.85);
    const helper =
      typeof (transform as unknown as { getHelper?: () => THREE.Object3D }).getHelper === 'function'
        ? (transform as unknown as { getHelper: () => THREE.Object3D }).getHelper()
        : (transform as unknown as THREE.Object3D);
    scene.add(helper);
    transformRef.current = transform;

    // Handle gizmo dragging
    const onDraggingChanged = (event: { value: unknown }) => {
      const dragging = Boolean(event.value);
      orbit.enabled = !dragging;
      const p = propsRef.current;

      if (p.editorMode === 'object' && p.selectedIds.length > 1) {
        if (dragging) {
          const items: typeof multiObjDragRef.current.items = [];
          for (const id of p.selectedIds) {
            const entry = entriesRef.current.get(id);
            if (!entry) continue;
            items.push({
              id,
              startPos: entry.group.position.clone(),
              startQuat: entry.group.quaternion.clone(),
              startScale: entry.group.scale.clone(),
            });
          }
          multiObjDragRef.current = {
            active: true,
            startPivotPos: subPivot.position.clone(),
            startPivotQuat: subPivot.quaternion.clone(),
            startPivotScale: subPivot.scale.clone(),
            items,
          };
        } else if (multiObjDragRef.current.active) {
          const updates: { id: string; position: Vec3; rotation: Vec3; scale: Vec3 }[] = [];
          for (const item of multiObjDragRef.current.items) {
            const entry = entriesRef.current.get(item.id);
            if (!entry) continue;
            const g = entry.group;
            updates.push({
              id: item.id,
              position: [
                Number(g.position.x.toFixed(4)),
                Number(g.position.y.toFixed(4)),
                Number(g.position.z.toFixed(4)),
              ],
              rotation: [
                Number(g.rotation.x.toFixed(4)),
                Number(g.rotation.y.toFixed(4)),
                Number(g.rotation.z.toFixed(4)),
              ],
              scale: [
                Number(g.scale.x.toFixed(4)),
                Number(g.scale.y.toFixed(4)),
                Number(g.scale.z.toFixed(4)),
              ],
            });
          }
          multiObjDragRef.current.active = false;
          if (updates.length > 0) p.onUpdateMultiObjectTransforms(updates);
        }
      } else if (p.editorMode === 'object' && p.selectedId) {
        if (!dragging) {
          const entry = entriesRef.current.get(p.selectedId);
          if (entry) {
            const g = entry.group;
            p.onUpdateObjectTransform(
              p.selectedId,
              [
                Number(g.position.x.toFixed(4)),
                Number(g.position.y.toFixed(4)),
                Number(g.position.z.toFixed(4)),
              ],
              [
                Number(g.rotation.x.toFixed(4)),
                Number(g.rotation.y.toFixed(4)),
                Number(g.rotation.z.toFixed(4)),
              ],
              [
                Number(g.scale.x.toFixed(4)),
                Number(g.scale.y.toFixed(4)),
                Number(g.scale.z.toFixed(4)),
              ]
            );
          }
        }
      } else if (p.editorMode === 'edit' && p.selectedId) {
        const obj = p.objects.find((o) => o.id === p.selectedId);
        const entry = entriesRef.current.get(p.selectedId);
        if (dragging && obj && entry) {
          const affected = getSelectedVertexIndices(
            obj.mesh,
            p.subObjectMode,
            p.subSelection
          );
          if (affected.length > 0) {
            entry.group.updateMatrixWorld(true);
            subDragRef.current = {
              active: true,
              objectId: obj.id,
              baseMesh: cloneMesh(obj.mesh),
              affectedVerts: affected,
              startPivotPos: subPivot.position.clone(),
              startPivotQuat: subPivot.quaternion.clone(),
              startPivotScale: subPivot.scale.clone(),
              objWorldMatrix: entry.group.matrixWorld.clone(),
              objWorldInv: entry.group.matrixWorld.clone().invert(),
              workingMesh: cloneMesh(obj.mesh),
            };
          }
        } else if (!dragging && subDragRef.current.active) {
          const finalMesh = subDragRef.current.workingMesh;
          const objId = subDragRef.current.objectId;
          subDragRef.current.active = false;
          if (finalMesh) {
            p.onCommitEditMesh(objId, finalMesh);
          }
        }
      }
    };

    const onObjectChange = () => {
      const p = propsRef.current;

      // Multi-object live transform around shared pivot
      if (p.editorMode === 'object' && multiObjDragRef.current.active) {
        const md = multiObjDragRef.current;
        const deltaPos = subPivot.position.clone().sub(md.startPivotPos);
        const deltaQuat = subPivot.quaternion
          .clone()
          .multiply(md.startPivotQuat.clone().invert());
        const deltaScale = new THREE.Vector3(
          subPivot.scale.x / (md.startPivotScale.x || 1),
          subPivot.scale.y / (md.startPivotScale.y || 1),
          subPivot.scale.z / (md.startPivotScale.z || 1)
        );
        for (const item of md.items) {
          const entry = entriesRef.current.get(item.id);
          if (!entry) continue;
          const rel = item.startPos.clone().sub(md.startPivotPos);
          rel.multiply(deltaScale).applyQuaternion(deltaQuat);
          entry.group.position.copy(md.startPivotPos).add(rel).add(deltaPos);
          entry.group.quaternion.copy(deltaQuat).multiply(item.startQuat);
          entry.group.scale.copy(item.startScale).multiply(deltaScale);
        }
        return;
      }

      const drag = subDragRef.current;
      if (p.editorMode === 'edit' && drag.active) {
        const obj = p.objects.find((o) => o.id === drag.objectId);
        const entry = entriesRef.current.get(drag.objectId);
        if (!obj || !entry) return;

        // Compute delta transform in world space around startPivotPos
        const deltaPos = subPivot.position.clone().sub(drag.startPivotPos);
        const deltaQuat = subPivot.quaternion
          .clone()
          .multiply(drag.startPivotQuat.clone().invert());
        const deltaScale = new THREE.Vector3(
          subPivot.scale.x / (drag.startPivotScale.x || 1),
          subPivot.scale.y / (drag.startPivotScale.y || 1),
          subPivot.scale.z / (drag.startPivotScale.z || 1)
        );

        const nextMesh = cloneMesh(drag.baseMesh);
        const tmp = new THREE.Vector3();

        for (const vi of drag.affectedVerts) {
          const v = drag.baseMesh.vertices[vi];
          tmp.set(v[0], v[1], v[2]).applyMatrix4(drag.objWorldMatrix);
          tmp.sub(drag.startPivotPos);
          tmp.multiply(deltaScale);
          tmp.applyQuaternion(deltaQuat);
          tmp.add(drag.startPivotPos).add(deltaPos);
          tmp.applyMatrix4(drag.objWorldInv);
          nextMesh.vertices[vi] = [tmp.x, tmp.y, tmp.z];
        }

        drag.workingMesh = nextMesh;

        // Live preview update of mesh geometry & edit overlay
        const built = buildBufferGeometry(nextMesh, obj.material.flatShading);
        entry.mesh.geometry.dispose();
        entry.mesh.geometry = built.geometry;
        entry.triToFace = built.triToFace;
        rebuildEditOverlay(obj, nextMesh, p.subObjectMode, p.subSelection);
      }
    };

    transform.addEventListener('dragging-changed', onDraggingChanged);
    transform.addEventListener('objectChange', onObjectChange);

    // Pointer click picking & Sculpt Mode live brushing
    let pointerDownPos = { x: 0, y: 0 };
    const raycaster = new THREE.Raycaster();

    const getPointerNDC = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      return {
        rect,
        px,
        py,
        ndc: new THREE.Vector2(
          (px / rect.width) * 2 - 1,
          -(py / rect.height) * 2 + 1
        ),
      };
    };

    const isBrushMode = (p: typeof propsRef.current) =>
      p.editorMode === 'sculpt' ||
      (p.editorMode === 'texture' && p.texturePaint.enabled);

    const hitSelectedForBrush = (e: PointerEvent) => {
      const p = propsRef.current;
      if (!isBrushMode(p) || !p.selectedId) return null;
      const obj = p.objects.find((o) => o.id === p.selectedId);
      const entry = entriesRef.current.get(p.selectedId);
      if (!obj || !entry) return null;
      const { ndc } = getPointerNDC(e);
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObject(entry.mesh, false);
      if (hits.length === 0) return null;
      entry.group.updateMatrixWorld(true);
      const invMat = entry.group.matrixWorld.clone().invert();
      const localPt = hits[0].point.clone().applyMatrix4(invMat);
      const localNorm = hits[0].face
        ? hits[0].face.normal.clone().normalize()
        : new THREE.Vector3(0, 1, 0);
      const worldNorm = localNorm
        .clone()
        .transformDirection(entry.group.matrixWorld)
        .normalize();
      return { obj, entry, hit: hits[0], localPt, localNorm, worldNorm };
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      pointerDownPos = { x: e.clientX, y: e.clientY };

      const p = propsRef.current;
      // Start Marquee Box Select if Box Select mode is active (in Object or Edit mode)
      if (
        p.boxSelectMode &&
        (p.editorMode === 'object' || p.editorMode === 'edit') &&
        !transform.dragging
      ) {
        const { px, py } = getPointerNDC(e);
        orbit.enabled = false;
        marqueeRef.current = {
          active: true,
          x1: px,
          y1: py,
          x2: px,
          y2: py,
          additive: e.shiftKey || e.ctrlKey || e.metaKey,
        };
        setMarquee({ x1: px, y1: py, x2: px, y2: py });
        return;
      }

      if (isBrushMode(p) && p.selectedId) {
        const res = hitSelectedForBrush(e);
        if (res) {
          orbit.enabled = false;
          const working = cloneMesh(res.obj.mesh);
          const didMod =
            p.editorMode === 'sculpt'
              ? applySculptDab(
                  working,
                  [res.localPt.x, res.localPt.y, res.localPt.z],
                  [res.localNorm.x, res.localNorm.y, res.localNorm.z],
                  [0, 0, 0],
                  p.sculptSettings,
                  e.altKey
                )
              : applyVertexPaintDab(
                  working,
                  [res.localPt.x, res.localPt.y, res.localPt.z],
                  p.texturePaint,
                  res.obj.material.color
                );
          sculptRef.current = {
            active: true,
            objectId: res.obj.id,
            workingMesh: working,
            lastLocalHit: res.localPt.clone(),
            modified: didMod,
          };
          if (didMod) {
            const built = buildBufferGeometry(
              working,
              p.editorMode === 'sculpt' ? false : res.obj.material.flatShading
            );
            res.entry.mesh.geometry.dispose();
            res.entry.mesh.geometry = built.geometry;
            res.entry.triToFace = built.triToFace;
            if (built.hasVertexColors) {
              const mat = res.entry.mesh.material as THREE.MeshStandardMaterial;
              mat.vertexColors = true;
              mat.color.set('#ffffff');
              mat.needsUpdate = true;
            }
          }
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const p = propsRef.current;
      if (marqueeRef.current.active) {
        const { px, py } = getPointerNDC(e);
        marqueeRef.current.x2 = px;
        marqueeRef.current.y2 = py;
        setMarquee({
          x1: marqueeRef.current.x1,
          y1: marqueeRef.current.y1,
          x2: px,
          y2: py,
        });
        return;
      }

      const ring = brushRingRef.current;
      if (!isBrushMode(p) || !p.selectedId) {
        if (ring) ring.visible = false;
        return;
      }

      const res = hitSelectedForBrush(e);
      if (ring) {
        if (res) {
          ring.visible = true;
          ring.position
            .copy(res.hit.point)
            .addScaledVector(res.worldNorm, 0.01);
          ring.quaternion.setFromUnitVectors(
            new THREE.Vector3(0, 0, 1),
            res.worldNorm
          );
          const avgScale =
            (Math.abs(res.obj.scale[0]) +
              Math.abs(res.obj.scale[1]) +
              Math.abs(res.obj.scale[2])) /
            3;
          const activeRadius =
            p.editorMode === 'sculpt'
              ? p.sculptSettings.radius
              : p.texturePaint.radius;
          const s = activeRadius * avgScale;
          ring.scale.set(s, s, s);
          (ring.material as THREE.MeshBasicMaterial).color.set(
            p.editorMode === 'texture'
              ? p.texturePaint.color
              : p.sculptSettings.invert !== e.altKey
              ? 0xff3b30
              : 0x0a84ff
          );
        } else {
          ring.visible = false;
        }
      }

      if (sculptRef.current.active && sculptRef.current.workingMesh && res) {
        const delta = sculptRef.current.lastLocalHit
          ? res.localPt.clone().sub(sculptRef.current.lastLocalHit)
          : new THREE.Vector3();
        sculptRef.current.lastLocalHit = res.localPt.clone();

        const didMod =
          p.editorMode === 'sculpt'
            ? applySculptDab(
                sculptRef.current.workingMesh,
                [res.localPt.x, res.localPt.y, res.localPt.z],
                [res.localNorm.x, res.localNorm.y, res.localNorm.z],
                [delta.x, delta.y, delta.z],
                p.sculptSettings,
                e.altKey
              )
            : applyVertexPaintDab(
                sculptRef.current.workingMesh,
                [res.localPt.x, res.localPt.y, res.localPt.z],
                p.texturePaint,
                res.obj.material.color
              );
        if (didMod) {
          sculptRef.current.modified = true;
          const built = buildBufferGeometry(
            sculptRef.current.workingMesh,
            p.editorMode === 'sculpt' ? false : res.obj.material.flatShading
          );
          res.entry.mesh.geometry.dispose();
          res.entry.mesh.geometry = built.geometry;
          res.entry.triToFace = built.triToFace;
          if (built.hasVertexColors) {
            const mat = res.entry.mesh.material as THREE.MeshStandardMaterial;
            mat.vertexColors = true;
            mat.color.set('#ffffff');
            mat.needsUpdate = true;
          }
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.button !== 0) return;

      // Finish Marquee Box Select
      if (marqueeRef.current.active) {
        orbit.enabled = true;
        const m = marqueeRef.current;
        marqueeRef.current.active = false;
        setMarquee(null);

        const minX = Math.min(m.x1, m.x2);
        const maxX = Math.max(m.x1, m.x2);
        const minY = Math.min(m.y1, m.y2);
        const maxY = Math.max(m.y1, m.y2);

        if (maxX - minX > 4 || maxY - minY > 4) {
          const { rect } = getPointerNDC(e);
          const p = propsRef.current;
          const inside = (pt: THREE.Vector3) => {
            const proj = pt.clone().project(camera);
            if (proj.z < -1 || proj.z > 1) return false;
            const sx = ((proj.x + 1) * 0.5) * rect.width;
            const sy = ((-proj.y + 1) * 0.5) * rect.height;
            return sx >= minX && sx <= maxX && sy >= minY && sy <= maxY;
          };

          if (p.editorMode === 'object') {
            const hitIds: string[] = [];
            for (const obj of p.objects) {
              if (!obj.visible) continue;
              const entry = entriesRef.current.get(obj.id);
              if (!entry) continue;
              const box = new THREE.Box3().setFromObject(entry.group);
              const center = new THREE.Vector3();
              box.getCenter(center);
              if (inside(center)) hitIds.push(obj.id);
            }
            const finalIds = m.additive
              ? Array.from(new Set([...p.selectedIds, ...hitIds]))
              : hitIds;
            p.onSelectObjects(finalIds);
          } else if (p.editorMode === 'edit' && p.selectedId) {
            const obj = p.objects.find((o) => o.id === p.selectedId);
            const entry = entriesRef.current.get(p.selectedId);
            if (obj && entry) {
              entry.group.updateMatrixWorld(true);
              const wm = entry.group.matrixWorld;
              if (p.subObjectMode === 'vertex') {
                const hits: number[] = [];
                obj.mesh.vertices.forEach((v, i) => {
                  if (inside(new THREE.Vector3(v[0], v[1], v[2]).applyMatrix4(wm))) {
                    hits.push(i);
                  }
                });
                const next = m.additive
                  ? Array.from(new Set([...p.subSelection.vertices, ...hits]))
                  : hits;
                p.onSelectSubObject({ ...p.subSelection, vertices: next });
              } else if (p.subObjectMode === 'edge') {
                const edges = getEdges(obj.mesh);
                const hits: number[] = [];
                edges.forEach(([a, b], i) => {
                  const va = obj.mesh.vertices[a];
                  const vb = obj.mesh.vertices[b];
                  const mid = new THREE.Vector3(
                    (va[0] + vb[0]) * 0.5,
                    (va[1] + vb[1]) * 0.5,
                    (va[2] + vb[2]) * 0.5
                  ).applyMatrix4(wm);
                  if (inside(mid)) hits.push(i);
                });
                const next = m.additive
                  ? Array.from(new Set([...p.subSelection.edges, ...hits]))
                  : hits;
                p.onSelectSubObject({ ...p.subSelection, edges: next });
              } else {
                const hits: number[] = [];
                obj.mesh.faces.forEach((f, i) => {
                  const c = computeFaceCenter(obj.mesh, f);
                  if (inside(new THREE.Vector3(c[0], c[1], c[2]).applyMatrix4(wm))) {
                    hits.push(i);
                  }
                });
                const next = m.additive
                  ? Array.from(new Set([...p.subSelection.faces, ...hits]))
                  : hits;
                p.onSelectSubObject({ ...p.subSelection, faces: next });
              }
            }
          }
          return;
        }
      }

      if (sculptRef.current.active) {
        orbit.enabled = true;
        const finalMesh = sculptRef.current.workingMesh;
        const objId = sculptRef.current.objectId;
        const wasMod = sculptRef.current.modified;
        sculptRef.current.active = false;
        sculptRef.current.workingMesh = null;
        if (wasMod && finalMesh) {
          propsRef.current.onCommitEditMesh(objId, finalMesh);
        }
        return;
      }

      if (isBrushMode(propsRef.current)) return;
      if (transform.dragging) return;
      const dist = Math.hypot(
        e.clientX - pointerDownPos.x,
        e.clientY - pointerDownPos.y
      );
      if (dist > 5) return; // Was an orbit drag

      const { rect, px, py, ndc } = getPointerNDC(e);
      const p = propsRef.current;

      if (p.editorMode === 'object') {
        raycaster.setFromCamera(ndc, camera);
        const meshes: THREE.Mesh[] = [];
        for (const entry of entriesRef.current.values()) {
          if (entry.group.visible) meshes.push(entry.mesh);
        }
        const hits = raycaster.intersectObjects(meshes, false);
        const additive = e.shiftKey || e.ctrlKey || e.metaKey;
        if (hits.length > 0) {
          const hitId = hits[0].object.userData.objectId as string;
          p.onSelectObject(hitId, additive);
        } else if (!additive) {
          p.onSelectObject(null, false);
        }
        return;
      }

      // EDIT MODE PICKING
      if (!p.selectedId) return;
      const obj = p.objects.find((o) => o.id === p.selectedId);
      const entry = entriesRef.current.get(p.selectedId);
      if (!obj || !entry) return;
      entry.group.updateMatrixWorld(true);
      const worldMat = entry.group.matrixWorld;

      const projectToScreen = (v: Vec3): { x: number; y: number; z: number } => {
        const pt = new THREE.Vector3(v[0], v[1], v[2])
          .applyMatrix4(worldMat)
          .project(camera);
        return {
          x: ((pt.x + 1) * 0.5) * rect.width,
          y: ((-pt.y + 1) * 0.5) * rect.height,
          z: pt.z,
        };
      };

      if (p.subObjectMode === 'vertex') {
        let bestIdx = -1;
        let bestDist = 18;
        let bestDepth = Infinity;
        for (let i = 0; i < obj.mesh.vertices.length; i++) {
          const s = projectToScreen(obj.mesh.vertices[i]);
          if (s.z < -1 || s.z > 1) continue;
          const d = Math.hypot(s.x - px, s.y - py);
          if (d < bestDist || (Math.abs(d - bestDist) < 3 && s.z < bestDepth)) {
            bestDist = d;
            bestDepth = s.z;
            bestIdx = i;
          }
        }
        const prev = p.subSelection.vertices;
        if (bestIdx >= 0) {
          const next = e.shiftKey
            ? prev.includes(bestIdx)
              ? prev.filter((x) => x !== bestIdx)
              : [...prev, bestIdx]
            : [bestIdx];
          p.onSelectSubObject({ ...p.subSelection, vertices: next });
        } else if (!e.shiftKey) {
          p.onSelectSubObject({ ...p.subSelection, vertices: [] });
        }
      } else if (p.subObjectMode === 'edge') {
        const edges = getEdges(obj.mesh);
        let bestIdx = -1;
        let bestDist = 14;
        for (let i = 0; i < edges.length; i++) {
          const [a, b] = edges[i];
          const sa = projectToScreen(obj.mesh.vertices[a]);
          const sb = projectToScreen(obj.mesh.vertices[b]);
          if ((sa.z < -1 || sa.z > 1) && (sb.z < -1 || sb.z > 1)) continue;
          const d = distToSegment2D(px, py, sa.x, sa.y, sb.x, sb.y);
          if (d < bestDist) {
            bestDist = d;
            bestIdx = i;
          }
        }
        const prev = p.subSelection.edges;
        if (bestIdx >= 0) {
          const next = e.shiftKey
            ? prev.includes(bestIdx)
              ? prev.filter((x) => x !== bestIdx)
              : [...prev, bestIdx]
            : [bestIdx];
          p.onSelectSubObject({ ...p.subSelection, edges: next });
        } else if (!e.shiftKey) {
          p.onSelectSubObject({ ...p.subSelection, edges: [] });
        }
      } else if (p.subObjectMode === 'face') {
        raycaster.setFromCamera(ndc, camera);
        const hits = raycaster.intersectObject(entry.mesh, false);
        const prev = p.subSelection.faces;
        if (hits.length > 0 && hits[0].faceIndex != null) {
          const polyIdx = entry.triToFace[hits[0].faceIndex];
          if (polyIdx !== undefined) {
            const next = e.shiftKey
              ? prev.includes(polyIdx)
                ? prev.filter((x) => x !== polyIdx)
                : [...prev, polyIdx]
              : [polyIdx];
            p.onSelectSubObject({ ...p.subSelection, faces: next });
          }
        } else if (!e.shiftKey) {
          p.onSelectSubObject({ ...p.subSelection, faces: [] });
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // ResizeObserver
    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 1;
      const h = container.clientHeight || 1;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    // Animation loop
    let animId = 0;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      orbit.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      transform.removeEventListener('dragging-changed', onDraggingChanged);
      transform.removeEventListener('objectChange', onObjectChange);
      transform.dispose();
      orbit.dispose();
      renderer.dispose();
      entriesRef.current.clear();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Sync Lighting Preset & Theme Backdrop
  useEffect(() => {
    const lightsGroup = lightsGroupRef.current;
    const scene = sceneRef.current;
    if (!lightsGroup || !scene) return;
    while (lightsGroup.children.length > 0) {
      lightsGroup.remove(lightsGroup.children[0]);
    }

    // Rebuild grid to match light / dark studio polarity
    if (gridRef.current) {
      scene.remove(gridRef.current);
      gridRef.current.geometry.dispose();
      const gm = gridRef.current.material;
      if (Array.isArray(gm)) gm.forEach((m) => m.dispose());
      else gm.dispose();
    }
    const isLight = themeMode === 'light';
    const newGrid = new THREE.GridHelper(
      32,
      32,
      isLight ? 0x94a3b8 : 0x3b4252,
      isLight ? 0xd2dae6 : 0x242832
    );
    (newGrid.material as THREE.Material).transparent = true;
    (newGrid.material as THREE.Material).opacity = isLight ? 0.65 : 0.82;
    scene.add(newGrid);
    gridRef.current = newGrid;

    if (lightingPreset === 'studio') {
      scene.background = new THREE.Color(isLight ? 0xeef1f6 : 0x14171f);
      lightsGroup.add(
        new THREE.HemisphereLight(
          isLight ? 0xffffff : 0xdbeafe,
          isLight ? 0xcbd5e1 : 0x1e222b,
          isLight ? 1.05 : 0.75
        )
      );
      const key = new THREE.DirectionalLight(0xffffff, isLight ? 1.35 : 1.45);
      key.position.set(7, 11, 8);
      key.castShadow = true;
      lightsGroup.add(key);
      const fill = new THREE.DirectionalLight(0x93c5fd, 0.6);
      fill.position.set(-8, 4, 4);
      lightsGroup.add(fill);
      const rim = new THREE.DirectionalLight(0xfde68a, 0.45);
      rim.position.set(0, 6, -9);
      lightsGroup.add(rim);
    } else if (lightingPreset === 'daylight') {
      scene.background = new THREE.Color(isLight ? 0xf6efe6 : 0x1c2533);
      lightsGroup.add(
        new THREE.HemisphereLight(0xe0f2fe, isLight ? 0xe2e8f0 : 0x334155, 1.15)
      );
      const sun = new THREE.DirectionalLight(0xfffbeb, 1.85);
      sun.position.set(10, 15, 7);
      sun.castShadow = true;
      lightsGroup.add(sun);
    } else {
      scene.background = new THREE.Color(isLight ? 0xe2e6f0 : 0x0d0f14);
      lightsGroup.add(new THREE.AmbientLight(0x334155, isLight ? 0.65 : 0.45));
      const spot = new THREE.DirectionalLight(0xff6b3d, 1.75);
      spot.position.set(6, 9, 4);
      lightsGroup.add(spot);
      const back = new THREE.DirectionalLight(0x0a84ff, 1.35);
      back.position.set(-7, 5, -7);
      lightsGroup.add(back);
    }
  }, [lightingPreset, themeMode]);

  // Sync Scene Objects, Modifiers, Shading, and Edit Overlays
  useEffect(() => {
    const objectsGroup = objectsGroupRef.current;
    if (!objectsGroup) return;

    const existing = entriesRef.current;
    const currentIds = new Set(objects.map((o) => o.id));

    // Remove deleted objects
    for (const [id, entry] of existing.entries()) {
      if (!currentIds.has(id)) {
        objectsGroup.remove(entry.group);
        entry.mesh.geometry.dispose();
        (entry.mesh.material as THREE.Material).dispose();
        entry.wireOverlay.geometry.dispose();
        (entry.wireOverlay.material as THREE.Material).dispose();
        existing.delete(id);
      }
    }

    // Add or update objects
    for (const obj of objects) {
      const isEditingThis =
        (editorMode === 'edit' || editorMode === 'sculpt' || editorMode === 'texture') &&
        obj.id === selectedId;
      // In Edit/Sculpt Mode, work on base mesh; in Object Mode, evaluate modifier stack
      const displayMesh = isEditingThis
        ? obj.mesh
        : evaluateModifierStack(obj.mesh, obj.modifiers);

      const built = buildBufferGeometry(
        displayMesh,
        shadingMode === 'clay' || editorMode === 'sculpt'
          ? false
          : obj.material.flatShading
      );
      const wireGeom = buildEdgeLineGeometry(displayMesh);

      let entry = existing.get(obj.id);
      if (!entry) {
        const group = new THREE.Group();
        const mat = new THREE.MeshStandardMaterial();
        const mesh = new THREE.Mesh(built.geometry, mat);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.userData.objectId = obj.id;

        const wireMat = new THREE.LineBasicMaterial({
          color: 0x0f172a,
          transparent: true,
          opacity: 0.45,
        });
        const wireOverlay = new THREE.LineSegments(wireGeom, wireMat);
        wireOverlay.renderOrder = 2;

        group.add(mesh);
        group.add(wireOverlay);
        objectsGroup.add(group);
        entry = { group, mesh, wireOverlay, triToFace: built.triToFace };
        existing.set(obj.id, entry);
      } else {
        entry.mesh.geometry.dispose();
        entry.mesh.geometry = built.geometry;
        entry.triToFace = built.triToFace;
        entry.wireOverlay.geometry.dispose();
        entry.wireOverlay.geometry = wireGeom;
      }

      entry.group.visible = obj.visible;
      entry.group.position.set(...obj.position);
      entry.group.rotation.set(...obj.rotation);
      entry.group.scale.set(...obj.scale);

      const mat = entry.mesh.material as THREE.MeshStandardMaterial;
      const isSelected = selectedIds.includes(obj.id);
      const isActiveSelected = obj.id === selectedId;
      const texSet = getMaterialTextures(obj.material);

      if (shadingMode === 'clay') {
        mat.color.set('#c4a992');
        mat.map = null;
        mat.bumpMap = null;
        mat.bumpScale = 0;
        mat.vertexColors = false;
        mat.metalness = 0.05;
        mat.roughness = 0.72;
        mat.opacity = 1;
        mat.transparent = false;
        mat.wireframe = false;
        mat.emissive.set('#000000');
        mat.emissiveIntensity = 0;
      } else if (shadingMode === 'xray') {
        mat.color.set(obj.material.color);
        mat.map = null;
        mat.bumpMap = null;
        mat.bumpScale = 0;
        mat.vertexColors = false;
        mat.metalness = 0.1;
        mat.roughness = 0.5;
        mat.opacity = 0.35;
        mat.transparent = true;
        mat.wireframe = false;
        mat.emissive.set(obj.material.emissive);
        mat.emissiveIntensity = obj.material.emissiveIntensity;
      } else {
        const useTexture = Boolean(texSet.map);
        mat.map = texSet.map;
        mat.bumpMap = texSet.bumpMap;
        mat.bumpScale = useTexture ? (obj.material.bumpScale ?? 0.04) : 0;
        mat.vertexColors = built.hasVertexColors;
        mat.color.set(useTexture || built.hasVertexColors ? '#ffffff' : obj.material.color);
        mat.metalness = obj.material.metalness;
        mat.roughness = obj.material.roughness;
        mat.opacity = obj.material.opacity;
        mat.transparent = obj.material.opacity < 1;
        mat.wireframe = shadingMode === 'wireframe';
        mat.emissive.set(obj.material.emissive);
        mat.emissiveIntensity = obj.material.emissiveIntensity;
      }
      mat.side = THREE.DoubleSide;
      mat.needsUpdate = true;

      // Wireframe overlay visibility
      const wireMat = entry.wireOverlay.material as THREE.LineBasicMaterial;
      if (isEditingThis) {
        entry.wireOverlay.visible = false;
      } else if (shadingMode === 'solid-wire' || shadingMode === 'xray') {
        entry.wireOverlay.visible = true;
        wireMat.color.set(
          isActiveSelected ? 0xf97316 : isSelected ? 0x0a84ff : 0x1e293b
        );
        wireMat.opacity = isSelected ? 0.78 : 0.4;
      } else if (isSelected && shadingMode !== 'wireframe') {
        entry.wireOverlay.visible = true;
        wireMat.color.set(isActiveSelected ? 0xf97316 : 0x0a84ff);
        wireMat.opacity = 0.42;
      } else {
        entry.wireOverlay.visible = false;
      }
    }

    // Update Edit Mode overlay
    const editedObj =
      editorMode === 'edit' && selectedId
        ? objects.find((o) => o.id === selectedId)
        : undefined;
    if (editedObj) {
      rebuildEditOverlay(editedObj, editedObj.mesh, subObjectMode, subSelection);
    } else if (editOverlayGroupRef.current) {
      while (editOverlayGroupRef.current.children.length > 0) {
        editOverlayGroupRef.current.remove(editOverlayGroupRef.current.children[0]);
      }
    }
  }, [objects, selectedId, selectedIds, editorMode, subObjectMode, subSelection, shadingMode]);

  // Sync TransformControls attachment, mode, space, and snap
  useEffect(() => {
    const transform = transformRef.current;
    const subPivot = subPivotRef.current;
    if (!transform || !subPivot) return;

    transform.setMode(transformTool);
    transform.setSpace(transformSpace);
    transform.setTranslationSnap(snapEnabled ? 0.25 : null);
    transform.setRotationSnap(snapEnabled ? THREE.MathUtils.degToRad(15) : null);
    transform.setScaleSnap(snapEnabled ? 0.1 : null);

    if (editorMode === 'object' && selectedIds.length > 1) {
      const centroid = new THREE.Vector3();
      let count = 0;
      for (const id of selectedIds) {
        const e = entriesRef.current.get(id);
        const o = objects.find((x) => x.id === id);
        if (e && o && o.visible) {
          centroid.add(e.group.position);
          count++;
        }
      }
      if (count > 0) {
        centroid.divideScalar(count);
        subPivot.position.copy(centroid);
        subPivot.rotation.set(0, 0, 0);
        subPivot.scale.set(1, 1, 1);
        transform.attach(subPivot);
      } else {
        transform.detach();
      }
      return;
    }

    if (!selectedId) {
      transform.detach();
      return;
    }

    const entry = entriesRef.current.get(selectedId);
    const obj = objects.find((o) => o.id === selectedId);
    if (!entry || !obj || !obj.visible) {
      transform.detach();
      return;
    }

    if (editorMode === 'object') {
      transform.attach(entry.group);
    } else if (
      editorMode === 'sculpt' ||
      editorMode === 'character' ||
      editorMode === 'texture'
    ) {
      transform.detach();
    } else {
      const affected = getSelectedVertexIndices(
        obj.mesh,
        subObjectMode,
        subSelection
      );
      if (affected.length === 0) {
        transform.detach();
      } else {
        entry.group.updateMatrixWorld(true);
        const centroid = new THREE.Vector3();
        const tmp = new THREE.Vector3();
        for (const vi of affected) {
          const v = obj.mesh.vertices[vi];
          tmp.set(v[0], v[1], v[2]).applyMatrix4(entry.group.matrixWorld);
          centroid.add(tmp);
        }
        centroid.divideScalar(affected.length);
        subPivot.position.copy(centroid);
        subPivot.rotation.set(0, 0, 0);
        subPivot.scale.set(1, 1, 1);
        transform.attach(subPivot);
      }
    }
  }, [
    objects,
    selectedId,
    selectedIds,
    editorMode,
    subObjectMode,
    subSelection,
    transformTool,
    transformSpace,
    snapEnabled,
  ]);

  // Handle camera preset requests
  useEffect(() => {
    if (!cameraRequest) return;
    const camera = cameraRef.current;
    const orbit = orbitRef.current;
    if (!camera || !orbit) return;

    const target = new THREE.Vector3(0, 0.5, 0);
    if (selectedId) {
      const entry = entriesRef.current.get(selectedId);
      if (entry) {
        const box = new THREE.Box3().setFromObject(entry.group);
        if (!box.isEmpty()) {
          box.getCenter(target);
        }
      }
    }

    const dist = 7.5;
    switch (cameraRequest.preset) {
      case 'perspective':
        camera.position.set(target.x + 5.5, target.y + 4.0, target.z + 6.2);
        break;
      case 'front':
        camera.position.set(target.x, target.y, target.z + dist);
        break;
      case 'back':
        camera.position.set(target.x, target.y, target.z - dist);
        break;
      case 'right':
        camera.position.set(target.x + dist, target.y, target.z);
        break;
      case 'left':
        camera.position.set(target.x - dist, target.y, target.z);
        break;
      case 'top':
        camera.position.set(target.x, target.y + dist, target.z + 0.001);
        break;
      case 'bottom':
        camera.position.set(target.x, target.y - dist, target.z + 0.001);
        break;
      case 'focus': {
        const dir = camera.position.clone().sub(orbit.target).normalize();
        if (dir.lengthSq() < 0.001) dir.set(1, 0.7, 1).normalize();
        camera.position.copy(target).addScaledVector(dir, 4.8);
        break;
      }
    }
    orbit.target.copy(target);
    orbit.update();
  }, [cameraRequest, selectedId]);

  return (
    <div className="viewport-wrap">
      <div ref={containerRef} className="viewport-canvas" />

      {/* Liquid Glass Marquee Box Select Rectangle */}
      {marquee && (
        <div
          className="marquee-box"
          style={{
            left: Math.min(marquee.x1, marquee.x2),
            top: Math.min(marquee.y1, marquee.y2),
            width: Math.abs(marquee.x2 - marquee.x1),
            height: Math.abs(marquee.y2 - marquee.y1),
          }}
        />
      )}

      {/* Top-Left Mode & Camera HUD */}
      <div className="viewport-hud-left">
        <span className={`mode-badge ${editorMode}`}>
          {editorMode === 'object'
            ? selectedIds.length > 1
              ? `OBJECT MODE · ${selectedIds.length} SELECTED`
              : 'OBJECT MODE'
            : editorMode === 'sculpt'
            ? `SCULPT · ${sculptSettings.brush.toUpperCase()}`
            : editorMode === 'texture'
            ? texturePaint.enabled
              ? 'TEXTURE · 3D PAINT'
              : 'TEXTURE MODE'
            : editorMode === 'character'
            ? 'CHARACTER GENERATOR'
            : `EDIT MODE · ${subObjectMode.toUpperCase()}`}
        </span>
        {(editorMode === 'object' || editorMode === 'edit') && (
          <button
            className={`hud-pill-toggle ${boxSelectMode ? 'active' : ''}`}
            onClick={onToggleBoxSelect}
            title="Toggle Marquee Box Select (Drag to multi-select objects or geometry)"
          >
            {boxSelectMode ? 'Box Select: ON' : 'Box Select'}
          </button>
        )}
        {snapEnabled && <span className="snap-badge">SNAP ON</span>}
      </div>

      {/* Top-Right Quick Camera Views */}
      <div className="viewport-hud-right">
        {(
          [
            ['perspective', 'Persp'],
            ['front', 'Front'],
            ['right', 'Right'],
            ['top', 'Top'],
            ['focus', 'Focus (F)'],
          ] as [CameraPreset, string][]
        ).map(([preset, label]) => (
          <button
            key={preset}
            className="hud-btn"
            onClick={() => onCameraPreset(preset)}
            title={`Camera: ${label}`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Bottom-Left Controls Hint */}
      <div className="viewport-hud-bottom">
        <span>Shift/Ctrl+Click: Multi-Select</span>
        <span>Box Select: Drag Marquee</span>
        <span>RMB: Orbit</span>
        <span>Scroll: Zoom</span>
        <span>Tab: Edit</span>
      </div>
    </div>
  );
};
