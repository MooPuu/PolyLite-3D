import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Axis,
  CameraPreset,
  EditableMesh,
  EditorMode,
  LightingPreset,
  MaterialSettings,
  Modifier,
  ModifierType,
  PrimitiveType,
  ProjectData,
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
} from './types';
import { cloneMesh, computeFaceCenter, createPrimitive, getEdges } from './engine/mesh';
import {
  applyObjectTransform,
  bevelMesh,
  bisectMesh,
  bridgeTwoFaces,
  checkerDeselect,
  clearVertexColors,
  deleteSubObjectSelection,
  dropObjectToFloor,
  duplicateFaces,
  extrudeFaces,
  extrudeIndividualFaces,
  fillFaceFromSelection,
  fillVertexColors,
  flattenVertices,
  flipNormals,
  growSubSelection,
  insetFaces,
  intrudeFaces,
  invertSubSelection,
  joinObjects,
  loopCutMesh,
  mergeByDistance,
  mergeVertices,
  mirrorObjectAxis,
  pokeFaces,
  pushPullVertices,
  randomizeVertices,
  recalculateNormalsOutside,
  ripFaces,
  scaleIndividualFaces,
  selectBoundary,
  selectLinked,
  selectRandomSub,
  separateFaces,
  separateLooseParts,
  setOriginToGeometry,
  shearVertices,
  shrinkFattenVertices,
  shrinkSubSelection,
  smoothVertices,
  subdivideFaces,
  symmetrizeMesh,
  taperedExtrudeFaces,
  toSphereVertices,
  triangulateFaces,
  trisToQuads,
} from './engine/operations';
import {
  BooleanOp,
  booleanWithObject,
  booleanWithQuickShape,
  QuickCutterShape,
} from './engine/boolean';
import {
  createDefaultModifier,
  evaluateModifierStack,
} from './engine/modifiers';
import {
  buildProceduralHairMesh,
  buildProceduralOutfitMesh,
  CHARACTER_ARCHETYPES,
  CharacterMorphParams,
  CharacterPartOption,
  DEFAULT_CHARACTER_PARAMS,
  generateRandomCharacterParams,
  loadCharacterAssetMesh,
  morphCharacterMesh,
} from './engine/characterGenerator';
import {
  exportGLB,
  exportOBJ,
  exportSTL,
  exportUSDZ,
  importMeshFile,
  saveProjectJSON,
} from './engine/io';
import {
  getRustKernelInfo,
  rustCatmullClark,
  RustKernelInfo,
  rustMergeByDistance,
  rustSmoothVertices,
} from './engine/rustBridge';
import { TopBar } from './components/TopBar';
import { LeftToolbar } from './components/LeftToolbar';
import { RightPanel } from './components/RightPanel';
import { Viewport3D } from './components/Viewport3D';
import { ShortcutsModal } from './components/ShortcutsModal';

const DEFAULT_MATERIAL: MaterialSettings = {
  color: '#7c8ba1',
  metalness: 0.15,
  roughness: 0.42,
  opacity: 1,
  emissive: '#000000',
  emissiveIntensity: 0,
  flatShading: true,
};

function makeId(): string {
  return `obj_${Math.random().toString(36).slice(2, 9)}`;
}

function createInitialScene(): SceneObject[] {
  return [
    {
      id: 'obj_default_cube',
      name: 'Cube',
      visible: true,
      position: [0, 0.8, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      mesh: createPrimitive('cube'),
      material: { ...DEFAULT_MATERIAL },
      modifiers: [],
    },
  ];
}

function cloneObjects(objs: SceneObject[]): SceneObject[] {
  return objs.map((o) => ({
    ...o,
    position: [...o.position] as Vec3,
    rotation: [...o.rotation] as Vec3,
    scale: [...o.scale] as Vec3,
    mesh: cloneMesh(o.mesh),
    material: { ...o.material },
    modifiers: o.modifiers.map((m) =>
      m.type === 'array' ? { ...m, offset: [...m.offset] as Vec3 } : { ...m }
    ),
  }));
}

const EMPTY_SUB_SEL: SubObjectSelection = { vertices: [], edges: [], faces: [] };

function getSelectedVertsForEdit(
  mesh: EditableMesh,
  subMode: SubObjectMode,
  sel: SubObjectSelection
): number[] {
  const set = new Set<number>();
  if (subMode === 'vertex') {
    sel.vertices.forEach((v) => set.add(v));
  } else if (subMode === 'edge') {
    const edges = getEdges(mesh);
    sel.edges.forEach((ei) => {
      const e = edges[ei];
      if (e) {
        set.add(e[0]);
        set.add(e[1]);
      }
    });
  } else {
    sel.faces.forEach((fi) => {
      const f = mesh.faces[fi];
      if (f) f.forEach((v) => set.add(v));
    });
  }
  return Array.from(set);
}

export default function App() {
  const [objects, setObjects] = useState<SceneObject[]>(createInitialScene);
  const [historyPast, setHistoryPast] = useState<SceneObject[][]>([]);
  const [historyFuture, setHistoryFuture] = useState<SceneObject[][]>([]);

  const [selectedIds, setSelectedIds] = useState<string[]>(['obj_default_cube']);
  const selectedId = selectedIds.length > 0 ? selectedIds[selectedIds.length - 1] : null;
  const setSelectedId = useCallback((id: string | null) => {
    setSelectedIds(id ? [id] : []);
  }, []);
  const handleSelectObject = useCallback((id: string | null, additive = false) => {
    if (!id) {
      setSelectedIds([]);
      setEditorMode('object');
      return;
    }
    if (additive) {
      setSelectedIds((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      );
    } else {
      setSelectedIds([id]);
    }
    setSubSelection(EMPTY_SUB_SEL);
  }, []);
  const [boxSelectMode, setBoxSelectMode] = useState(false);
  const [editorMode, setEditorMode] = useState<EditorMode>('object');
  const [subObjectMode, setSubObjectMode] = useState<SubObjectMode>('face');
  const [subSelection, setSubSelection] = useState<SubObjectSelection>(EMPTY_SUB_SEL);
  const [sculptSettings, setSculptSettings] = useState<SculptSettings>({
    brush: 'draw',
    radius: 0.55,
    strength: 0.45,
    invert: false,
    symmetryX: true,
    symmetryY: false,
    symmetryZ: false,
    radialSymmetry: 1,
    falloff: 'smooth',
  });

  const [texturePaint, setTexturePaint] = useState<TexturePaintSettings>({
    enabled: false,
    color: '#0a84ff',
    radius: 0.45,
    strength: 0.75,
    symmetryX: false,
  });

  // Character Generator state
  const [charParams, setCharParams] = useState<CharacterMorphParams>(
    DEFAULT_CHARACTER_PARAMS
  );
  const [charLoading, setCharLoading] = useState(false);
  // Tracks which scene object is currently linked to the live Character Generator
  const [activeCharObjId, setActiveCharObjId] = useState<string | null>(null);
  const [activeCharBaseMesh, setActiveCharBaseMesh] = useState<EditableMesh | null>(
    null
  );

  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(false);

  const [transformTool, setTransformTool] = useState<TransformTool>('translate');
  const [transformSpace, setTransformSpace] = useState<TransformSpace>('world');
  const [snapEnabled, setSnapEnabled] = useState(false);
  const [shadingMode, setShadingMode] = useState<ShadingMode>('solid-wire');
  const [lightingPreset, setLightingPreset] = useState<LightingPreset>('studio');
  const [themeMode, setThemeMode] = useState<ThemeMode>('light');
  const [cameraRequest, setCameraRequest] = useState<{
    preset: CameraPreset;
    seq: number;
  } | null>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [rustKernel, setRustKernel] = useState<RustKernelInfo | null>(null);

  useEffect(() => {
    void getRustKernelInfo().then((info) => {
      if (info) setRustKernel(info);
    });
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  // Commit state change with Undo history
  const commitObjects = useCallback(
    (updater: (prev: SceneObject[]) => SceneObject[]) => {
      setObjects((prev) => {
        const next = updater(prev);
        setHistoryPast((past) => [...past.slice(-39), cloneObjects(prev)]);
        setHistoryFuture([]);
        return next;
      });
    },
    []
  );

  const handleUndo = useCallback(() => {
    setHistoryPast((past) => {
      if (past.length === 0) return past;
      const previous = past[past.length - 1];
      setObjects((curr) => {
        setHistoryFuture((fut) => [cloneObjects(curr), ...fut.slice(0, 39)]);
        return previous;
      });
      setSubSelection(EMPTY_SUB_SEL);
      showToast('Undo');
      return past.slice(0, -1);
    });
  }, [showToast]);

  const handleRedo = useCallback(() => {
    setHistoryFuture((fut) => {
      if (fut.length === 0) return fut;
      const next = fut[0];
      setObjects((curr) => {
        setHistoryPast((past) => [...past.slice(-39), cloneObjects(curr)]);
        return next;
      });
      setSubSelection(EMPTY_SUB_SEL);
      showToast('Redo');
      return fut.slice(1);
    });
  }, [showToast]);

  const selectedObj = useMemo(
    () => objects.find((o) => o.id === selectedId) ?? null,
    [objects, selectedId]
  );

  /* ==================== OBJECT MODE ACTIONS ==================== */

  const handleAddPrimitive = useCallback(
    (type: PrimitiveType) => {
      const label = type.charAt(0).toUpperCase() + type.slice(1);
      const id = makeId();
      commitObjects((prev) => {
        const count = prev.filter((o) => o.name.startsWith(label)).length;
        const name = count === 0 ? label : `${label}.${String(count).padStart(2, '0')}`;
        const offsetX = (prev.length % 5) * 0.35;
        const newObj: SceneObject = {
          id,
          name,
          visible: true,
          position: [offsetX, type === 'plane' ? 0.02 : 0.85, 0],
          rotation: [0, 0, 0],
          scale: [1, 1, 1],
          mesh: createPrimitive(type),
          material: { ...DEFAULT_MATERIAL },
          modifiers: [],
        };
        return [...prev, newObj];
      });
      setSelectedId(id);
      setEditorMode('object');
      setSubSelection(EMPTY_SUB_SEL);
      showToast(`Added ${label}`);
    },
    [commitObjects, showToast]
  );

  const handleDuplicateObject = useCallback(
    (targetId?: string) => {
      const idsToDup = targetId ? [targetId] : selectedIds;
      if (idsToDup.length === 0) return;
      const newIds: string[] = [];
      commitObjects((prev) => {
        const added: SceneObject[] = [];
        for (const id of idsToDup) {
          const src = prev.find((o) => o.id === id);
          if (!src) continue;
          const nid = makeId();
          newIds.push(nid);
          added.push({
            ...cloneObjects([src])[0],
            id: nid,
            name: `${src.name} Copy`,
            position: [src.position[0] + 0.6, src.position[1], src.position[2] + 0.6],
          });
        }
        return [...prev, ...added];
      });
      if (newIds.length > 0) setSelectedIds(newIds);
      setEditorMode('object');
      showToast(
        newIds.length > 1
          ? `Duplicated ${newIds.length} objects`
          : 'Duplicated object'
      );
    },
    [selectedIds, commitObjects, showToast]
  );

  const handleDeleteObject = useCallback(
    (targetId?: string) => {
      const idsToDel = targetId ? [targetId] : selectedIds;
      if (idsToDel.length === 0) return;
      const delSet = new Set(idsToDel);
      commitObjects((prev) => prev.filter((o) => !delSet.has(o.id)));
      setSelectedIds((prev) => prev.filter((id) => !delSet.has(id)));
      if (idsToDel.includes(selectedId ?? '')) {
        setEditorMode('object');
        setSubSelection(EMPTY_SUB_SEL);
      }
      showToast(
        idsToDel.length > 1
          ? `Deleted ${idsToDel.length} objects`
          : 'Deleted object'
      );
    },
    [selectedIds, selectedId, commitObjects, showToast]
  );

  const handleUpdateTransform = useCallback(
    (id: string, position: Vec3, rotation: Vec3, scale: Vec3) => {
      commitObjects((prev) =>
        prev.map((o) => (o.id === id ? { ...o, position, rotation, scale } : o))
      );
    },
    [commitObjects]
  );

  const handleUpdateMultiTransforms = useCallback(
    (updates: { id: string; position: Vec3; rotation: Vec3; scale: Vec3 }[]) => {
      const map = new Map(updates.map((u) => [u.id, u]));
      commitObjects((prev) =>
        prev.map((o) => {
          const u = map.get(o.id);
          return u ? { ...o, position: u.position, rotation: u.rotation, scale: u.scale } : o;
        })
      );
    },
    [commitObjects]
  );

  const handleUpdateMaterial = useCallback(
    (id: string, patch: Partial<MaterialSettings>) => {
      setObjects((prev) =>
        prev.map((o) =>
          o.id === id ? { ...o, material: { ...o.material, ...patch } } : o
        )
      );
    },
    []
  );

  const handleApplyTransform = useCallback(
    (mode: 'scale' | 'rotScale' | 'all') => {
      if (!selectedId) return;
      commitObjects((prev) =>
        prev.map((o) => (o.id === selectedId ? applyObjectTransform(o, mode) : o))
      );
      showToast(
        mode === 'scale'
          ? 'Applied Scale'
          : mode === 'rotScale'
          ? 'Applied Rotation & Scale'
          : 'Applied All Transforms'
      );
    },
    [selectedId, commitObjects, showToast]
  );

  const handleOriginToGeometry = useCallback(() => {
    if (!selectedId) return;
    commitObjects((prev) =>
      prev.map((o) => (o.id === selectedId ? setOriginToGeometry(o) : o))
    );
    showToast('Set Origin to Geometry');
  }, [selectedId, commitObjects, showToast]);

  const handleGeometryToOrigin = useCallback(() => {
    if (!selectedId) return;
    commitObjects((prev) =>
      prev.map((o) =>
        o.id === selectedId ? { ...o, position: [0, 0, 0] } : o
      )
    );
    showToast('Moved to World Origin');
  }, [selectedId, commitObjects, showToast]);

  const handleDropToFloor = useCallback(() => {
    if (selectedIds.length === 0) return;
    const set = new Set(selectedIds);
    commitObjects((prev) =>
      prev.map((o) => (set.has(o.id) ? dropObjectToFloor(o) : o))
    );
    showToast('Dropped selected to Floor (Y = 0)');
  }, [selectedIds, commitObjects, showToast]);

  const handleMirrorObject = useCallback(
    (axis: Axis) => {
      if (selectedIds.length === 0) return;
      const set = new Set(selectedIds);
      commitObjects((prev) =>
        prev.map((o) => (set.has(o.id) ? mirrorObjectAxis(o, axis) : o))
      );
      showToast(`Mirrored selected on ${axis.toUpperCase()}`);
    },
    [selectedIds, commitObjects, showToast]
  );

  const handleJoinAllVisible = useCallback(() => {
    if (!selectedObj) return;
    const others =
      selectedIds.length > 1
        ? objects.filter(
            (o) => selectedIds.includes(o.id) && o.id !== selectedObj.id
          )
        : objects.filter((o) => o.visible && o.id !== selectedObj.id);
    if (others.length === 0) return;
    const joined = joinObjects(selectedObj, others);
    const otherIds = new Set(others.map((o) => o.id));
    commitObjects((prev) =>
      prev
        .filter((o) => !otherIds.has(o.id))
        .map((o) => (o.id === selectedObj.id ? joined : o))
    );
    setSelectedIds([selectedObj.id]);
    showToast(`Joined ${others.length + 1} objects into ${selectedObj.name}`);
  }, [selectedObj, selectedIds, objects, commitObjects, showToast]);

  const handleHideSelected = useCallback(() => {
    if (selectedIds.length === 0) return;
    const set = new Set(selectedIds);
    setObjects((prev) =>
      prev.map((o) => (set.has(o.id) ? { ...o, visible: false } : o))
    );
    showToast('Hidden selected object(s) (Alt+H to unhide)');
  }, [selectedIds, showToast]);

  const handleUnhideAll = useCallback(() => {
    setObjects((prev) => prev.map((o) => ({ ...o, visible: true })));
    showToast('Unhid all objects');
  }, [showToast]);

  const handleSnapToGrid = useCallback(() => {
    if (!selectedId) return;
    const snap = (v: number) => Math.round(v * 2) / 2;
    commitObjects((prev) =>
      prev.map((o) =>
        o.id === selectedId
          ? {
              ...o,
              position: [snap(o.position[0]), snap(o.position[1]), snap(o.position[2])],
            }
          : o
      )
    );
    showToast('Snapped object to 0.5 grid');
  }, [selectedId, commitObjects, showToast]);

  const handleResetObjectTransform = useCallback(() => {
    if (!selectedId) return;
    commitObjects((prev) =>
      prev.map((o) =>
        o.id === selectedId
          ? { ...o, position: [0, 0.8, 0], rotation: [0, 0, 0], scale: [1, 1, 1] }
          : o
      )
    );
    showToast('Reset object transform');
  }, [selectedId, commitObjects, showToast]);

  const handleSeparateLooseParts = useCallback(() => {
    if (!selectedObj) return;
    const islands = separateLooseParts(selectedObj.mesh);
    if (islands.length <= 1) {
      showToast('Mesh is a single connected part');
      return;
    }
    commitObjects((prev) => {
      const rest = prev.filter((o) => o.id !== selectedObj.id);
      const splitObjs: SceneObject[] = islands.map((island, idx) => ({
        ...cloneObjects([selectedObj])[0],
        id: idx === 0 ? selectedObj.id : makeId(),
        name: `${selectedObj.name}.${idx + 1}`,
        mesh: island,
      }));
      return [...rest, ...splitObjs];
    });
    showToast(`Separated into ${islands.length} loose objects`);
  }, [selectedObj, commitObjects, showToast]);

  const handleRadialArray = useCallback(
    (count: number, radius: number) => {
      if (!selectedObj) return;
      const n = Math.max(3, Math.min(24, Math.round(count)));
      commitObjects((prev) => {
        const added: SceneObject[] = [];
        for (let i = 0; i < n; i++) {
          const ang = (i / n) * Math.PI * 2;
          added.push({
            ...cloneObjects([selectedObj])[0],
            id: makeId(),
            name: `${selectedObj.name}_Ring${i + 1}`,
            position: [
              selectedObj.position[0] + Math.cos(ang) * radius,
              selectedObj.position[1],
              selectedObj.position[2] + Math.sin(ang) * radius,
            ],
            rotation: [selectedObj.rotation[0], -ang, selectedObj.rotation[2]],
          });
        }
        return [...prev, ...added];
      });
      showToast(`Created radial ring of ${n} clones`);
    },
    [selectedObj, commitObjects, showToast]
  );

  const handleScatterClones = useCallback(
    (count: number) => {
      if (!selectedObj) return;
      commitObjects((prev) => {
        const added: SceneObject[] = [];
        for (let i = 0; i < count; i++) {
          const s = 0.65 + Math.random() * 0.7;
          added.push({
            ...cloneObjects([selectedObj])[0],
            id: makeId(),
            name: `${selectedObj.name}_Scat${i + 1}`,
            position: [
              selectedObj.position[0] + (Math.random() - 0.5) * 7,
              selectedObj.position[1],
              selectedObj.position[2] + (Math.random() - 0.5) * 7,
            ],
            rotation: [0, Math.random() * Math.PI * 2, 0],
            scale: [
              selectedObj.scale[0] * s,
              selectedObj.scale[1] * s,
              selectedObj.scale[2] * s,
            ],
          });
        }
        return [...prev, ...added];
      });
      showToast(`Scattered ${count} randomized clones`);
    },
    [selectedObj, commitObjects, showToast]
  );

  /* ==================== CHARACTER GENERATOR ACTIONS ==================== */

  const syncCharAccessories = useCallback(
    (
      list: SceneObject[],
      charId: string,
      morphedBody: EditableMesh,
      params: CharacterMorphParams
    ): SceneObject[] => {
      const charObj = list.find((o) => o.id === charId);
      const pos: Vec3 = charObj ? [...charObj.position] : [0, 0, 0];
      const rot: Vec3 = charObj ? [...charObj.rotation] : [0, 0, 0];
      const scl: Vec3 = charObj ? [...charObj.scale] : [1, 1, 1];
      const hairId = `${charId}_hair`;
      const outfitId = `${charId}_outfit`;

      let next = list.filter((o) => o.id !== hairId && o.id !== outfitId);

      const hairMesh = buildProceduralHairMesh(morphedBody, params);
      if (hairMesh) {
        next = [
          ...next,
          {
            id: hairId,
            name: `Hair (${params.hairStyle})`,
            visible: true,
            position: pos,
            rotation: rot,
            scale: scl,
            mesh: hairMesh,
            material: {
              ...DEFAULT_MATERIAL,
              color: params.hairColor,
              flatShading: false,
              roughness: 0.62,
              metalness: 0.05,
            },
            modifiers: [],
          },
        ];
      }

      const outfitMesh = buildProceduralOutfitMesh(morphedBody, params);
      if (outfitMesh) {
        const isMetallic =
          params.outfit === 'pauldrons' ||
          params.outfit === 'visor' ||
          params.outfit === 'crown';
        next = [
          ...next,
          {
            id: outfitId,
            name: `Outfit (${params.outfit})`,
            visible: true,
            position: pos,
            rotation: rot,
            scale: scl,
            mesh: outfitMesh,
            material: {
              ...DEFAULT_MATERIAL,
              color: params.outfitColor,
              flatShading: false,
              roughness: isMetallic ? 0.25 : 0.72,
              metalness: isMetallic ? 0.78 : 0.04,
            },
            modifiers: [],
          },
        ];
      }
      return next;
    },
    []
  );

  const spawnCharacterWithParams = useCallback(
    async (params: CharacterMorphParams, replaceActive = false) => {
      const arch =
        CHARACTER_ARCHETYPES.find((a) => a.id === params.archetype) ??
        CHARACTER_ARCHETYPES[0];
      const targetHeight = arch.category === 'Chibi' ? 1.7 : 2.5;
      setCharLoading(true);
      try {
        const baseMesh = await loadCharacterAssetMesh(arch.bodyFile, targetHeight);
        const morphed = morphCharacterMesh(baseMesh, params);
        setActiveCharBaseMesh(baseMesh);

        if (replaceActive && activeCharObjId) {
          setObjects((prev) => {
            const updated = prev.map((o) =>
              o.id === activeCharObjId
                ? {
                    ...o,
                    name: arch.label,
                    mesh: morphed,
                    material: {
                      ...o.material,
                      color: params.skinColor,
                      flatShading: false,
                      roughness: params.skinRoughness,
                      metalness: 0.04,
                    },
                  }
                : o
            );
            return syncCharAccessories(updated, activeCharObjId, morphed, params);
          });
          setSelectedId(activeCharObjId);
        } else {
          const fullId = `char_${makeId()}`;
          commitObjects((prev) => {
            const existingChars = prev.filter(
              (o) =>
                o.id.startsWith('char_') &&
                !o.id.endsWith('_hair') &&
                !o.id.endsWith('_outfit')
            ).length;
            const offsetX = existingChars === 0 ? 0 : existingChars * 1.45;
            const newObj: SceneObject = {
              id: fullId,
              name: arch.label,
              visible: true,
              position: [offsetX, 0, 0],
              rotation: [0, 0, 0],
              scale: [1, 1, 1],
              mesh: morphed,
              material: {
                ...DEFAULT_MATERIAL,
                color: params.skinColor,
                flatShading: false,
                roughness: params.skinRoughness,
                metalness: 0.04,
              },
              modifiers: [],
            };
            return syncCharAccessories([...prev, newObj], fullId, morphed, params);
          });
          setActiveCharObjId(fullId);
          setSelectedId(fullId);
          showToast(`Generated ${arch.label}`);
        }
      } catch (err) {
        showToast(`Character load failed: ${(err as Error).message}`);
      } finally {
        setCharLoading(false);
      }
    },
    [activeCharObjId, commitObjects, syncCharAccessories, showToast]
  );

  const handleUpdateCharParams = useCallback(
    (patch: Partial<CharacterMorphParams>) => {
      setCharParams((prev) => {
        const next = { ...prev, ...patch };
        if (patch.archetype && patch.archetype !== prev.archetype) {
          if (activeCharObjId && objects.some((o) => o.id === activeCharObjId)) {
            void spawnCharacterWithParams(next, true);
          }
        } else if (
          activeCharObjId &&
          activeCharBaseMesh &&
          objects.some((o) => o.id === activeCharObjId)
        ) {
          const morphed = morphCharacterMesh(activeCharBaseMesh, next);
          setObjects((curr) => {
            const updated = curr.map((o) =>
              o.id === activeCharObjId
                ? {
                    ...o,
                    mesh: morphed,
                    material: {
                      ...o.material,
                      color: next.skinColor,
                      roughness: next.skinRoughness,
                    },
                  }
                : o
            );
            return syncCharAccessories(updated, activeCharObjId, morphed, next);
          });
        }
        return next;
      });
    },
    [activeCharObjId, activeCharBaseMesh, objects, spawnCharacterWithParams, syncCharAccessories]
  );

  const handleApplyCharPreset = useCallback(
    (patch: Partial<CharacterMorphParams>) => {
      const next: CharacterMorphParams = { ...DEFAULT_CHARACTER_PARAMS, ...patch };
      setCharParams(next);
      const hasActive = Boolean(
        activeCharObjId && objects.some((o) => o.id === activeCharObjId)
      );
      void spawnCharacterWithParams(next, hasActive);
      showToast('Applied Character Preset');
    },
    [activeCharObjId, objects, spawnCharacterWithParams, showToast]
  );

  const handleRandomizeCharacter = useCallback(() => {
    const next = generateRandomCharacterParams();
    setCharParams(next);
    const hasActive = Boolean(
      activeCharObjId && objects.some((o) => o.id === activeCharObjId)
    );
    void spawnCharacterWithParams(next, hasActive);
    showToast('Randomized Human');
  }, [activeCharObjId, objects, spawnCharacterWithParams, showToast]);

  const handleResetCharParams = useCallback(() => {
    const reset: CharacterMorphParams = {
      ...DEFAULT_CHARACTER_PARAMS,
      archetype: charParams.archetype,
    };
    setCharParams(reset);
    if (activeCharObjId && activeCharBaseMesh) {
      const morphed = morphCharacterMesh(activeCharBaseMesh, reset);
      setObjects((curr) => {
        const updated = curr.map((o) =>
          o.id === activeCharObjId
            ? {
                ...o,
                mesh: morphed,
                material: {
                  ...o.material,
                  color: reset.skinColor,
                  roughness: reset.skinRoughness,
                },
              }
            : o
        );
        return syncCharAccessories(updated, activeCharObjId, morphed, reset);
      });
    }
    showToast('Reset character');
  }, [charParams.archetype, activeCharObjId, activeCharBaseMesh, syncCharAccessories, showToast]);

  const handleSpawnCharacterPart = useCallback(
    async (part: CharacterPartOption) => {
      setCharLoading(true);
      try {
        const mesh = await loadCharacterAssetMesh(part.file, 0.7);
        const id = makeId();
        commitObjects((prev) => [
          ...prev,
          {
            id,
            name: `${charParams.archetype}_${part.id}`,
            visible: true,
            position: [1.3, 0.2, 0],
            rotation: [0, 0, 0],
            scale: [1, 1, 1],
            mesh,
            material: {
              ...DEFAULT_MATERIAL,
              color: charParams.skinColor,
              flatShading: false,
              roughness: 0.58,
            },
            modifiers: [],
          },
        ]);
        setSelectedId(id);
        showToast(`Spawned ${part.label}`);
      } catch (err) {
        showToast(`Part load failed: ${(err as Error).message}`);
      } finally {
        setCharLoading(false);
      }
    },
    [charParams.archetype, charParams.skinColor, commitObjects, showToast]
  );

  /* ==================== EDIT MODE ACTIONS ==================== */

  const handleCommitEditMesh = useCallback(
    (id: string, mesh: EditableMesh) => {
      commitObjects((prev) =>
        prev.map((o) => (o.id === id ? { ...o, mesh } : o))
      );
    },
    [commitObjects]
  );

  const getCurrentSubIndices = useCallback((): number[] => {
    if (subObjectMode === 'vertex') return subSelection.vertices;
    if (subObjectMode === 'edge') return subSelection.edges;
    return subSelection.faces;
  }, [subObjectMode, subSelection]);

  const setCurrentSubIndices = useCallback(
    (indices: number[]) => {
      if (subObjectMode === 'vertex') {
        setSubSelection({ vertices: indices, edges: [], faces: [] });
      } else if (subObjectMode === 'edge') {
        setSubSelection({ vertices: [], edges: indices, faces: [] });
      } else {
        setSubSelection({ vertices: [], edges: [], faces: indices });
      }
    },
    [subObjectMode]
  );

  const handleSelectAllSub = useCallback(() => {
    if (!selectedObj) return;
    if (subObjectMode === 'vertex') {
      setCurrentSubIndices(selectedObj.mesh.vertices.map((_, i) => i));
    } else if (subObjectMode === 'edge') {
      setCurrentSubIndices(getEdges(selectedObj.mesh).map((_, i) => i));
    } else {
      setCurrentSubIndices(selectedObj.mesh.faces.map((_, i) => i));
    }
  }, [selectedObj, subObjectMode, setCurrentSubIndices]);

  const handleInvertSubSelection = useCallback(() => {
    if (!selectedObj) return;
    setCurrentSubIndices(
      invertSubSelection(selectedObj.mesh, subObjectMode, getCurrentSubIndices())
    );
  }, [selectedObj, subObjectMode, getCurrentSubIndices, setCurrentSubIndices]);

  const handleGrowSubSelection = useCallback(() => {
    if (!selectedObj) return;
    setCurrentSubIndices(
      growSubSelection(selectedObj.mesh, subObjectMode, getCurrentSubIndices())
    );
  }, [selectedObj, subObjectMode, getCurrentSubIndices, setCurrentSubIndices]);

  const handleShrinkSubSelection = useCallback(() => {
    if (!selectedObj) return;
    setCurrentSubIndices(
      shrinkSubSelection(selectedObj.mesh, subObjectMode, getCurrentSubIndices())
    );
  }, [selectedObj, subObjectMode, getCurrentSubIndices, setCurrentSubIndices]);

  const handleSelectLinked = useCallback(() => {
    if (!selectedObj) return;
    setCurrentSubIndices(
      selectLinked(selectedObj.mesh, subObjectMode, getCurrentSubIndices())
    );
    showToast('Selected linked island');
  }, [selectedObj, subObjectMode, getCurrentSubIndices, setCurrentSubIndices, showToast]);

  const handleCheckerDeselect = useCallback(() => {
    setCurrentSubIndices(checkerDeselect(getCurrentSubIndices()));
    showToast('Checker deselected');
  }, [getCurrentSubIndices, setCurrentSubIndices, showToast]);

  const handleSelectBoundary = useCallback(() => {
    if (!selectedObj) return;
    const indices = selectBoundary(selectedObj.mesh, subObjectMode);
    setCurrentSubIndices(indices);
    showToast(
      indices.length > 0
        ? `Selected ${indices.length} boundary element(s)`
        : 'Mesh is closed (no open boundary)'
    );
  }, [selectedObj, subObjectMode, setCurrentSubIndices, showToast]);

  const handleToSphere = useCallback(() => {
    if (!selectedObj) return;
    const verts = getSelectedVertsForEdit(
      selectedObj.mesh,
      subObjectMode,
      subSelection
    );
    const next = toSphereVertices(selectedObj.mesh, verts, 0.7);
    handleCommitEditMesh(selectedObj.id, next);
    showToast('Morphed selection To Sphere');
  }, [selectedObj, subObjectMode, subSelection, handleCommitEditMesh, showToast]);

  const handleSelectRandomSub = useCallback(() => {
    if (!selectedObj) return;
    const indices = selectRandomSub(selectedObj.mesh, subObjectMode, 0.5);
    setCurrentSubIndices(indices);
    showToast(`Selected ${indices.length} random ${subObjectMode}(s)`);
  }, [selectedObj, subObjectMode, setCurrentSubIndices, showToast]);

  const handlePushPull = useCallback(
    (amount: number) => {
      if (!selectedObj) return;
      const verts = getSelectedVertsForEdit(
        selectedObj.mesh,
        subObjectMode,
        subSelection
      );
      const next = pushPullVertices(selectedObj.mesh, verts, amount);
      handleCommitEditMesh(selectedObj.id, next);
      showToast(`Push/Pull (${amount})`);
    },
    [selectedObj, subObjectMode, subSelection, handleCommitEditMesh, showToast]
  );

  const handleShearAxis = useCallback(
    (axis: Axis, amount: number) => {
      if (!selectedObj) return;
      const verts = getSelectedVertsForEdit(
        selectedObj.mesh,
        subObjectMode,
        subSelection
      );
      const next = shearVertices(selectedObj.mesh, verts, axis, amount);
      handleCommitEditMesh(selectedObj.id, next);
      showToast(`Sheared along ${axis.toUpperCase()}`);
    },
    [selectedObj, subObjectMode, subSelection, handleCommitEditMesh, showToast]
  );

  const handleExtrude = useCallback(
    (distance: number) => {
      if (!selectedObj || subSelection.faces.length === 0) return;
      const res = extrudeFaces(selectedObj.mesh, subSelection.faces, distance);
      handleCommitEditMesh(selectedObj.id, res.mesh);
      setSubSelection({ vertices: [], edges: [], faces: res.selectedFaces ?? [] });
      showToast(`Extruded ${subSelection.faces.length} face(s)`);
    },
    [selectedObj, subSelection.faces, handleCommitEditMesh, showToast]
  );

  const handleIntrude = useCallback(
    (depth: number, insetLip: number) => {
      if (!selectedObj || subSelection.faces.length === 0) return;
      const res = intrudeFaces(selectedObj.mesh, subSelection.faces, depth, insetLip);
      handleCommitEditMesh(selectedObj.id, res.mesh);
      setSubSelection({ vertices: [], edges: [], faces: res.selectedFaces ?? [] });
      showToast(`Intruded ${subSelection.faces.length} face(s) inward`);
    },
    [selectedObj, subSelection.faces, handleCommitEditMesh, showToast]
  );

  const handleTaperedExtrude = useCallback(
    (distance: number, scaleFactor: number) => {
      if (!selectedObj || subSelection.faces.length === 0) return;
      const res = taperedExtrudeFaces(
        selectedObj.mesh,
        subSelection.faces,
        distance,
        scaleFactor
      );
      handleCommitEditMesh(selectedObj.id, res.mesh);
      setSubSelection({ vertices: [], edges: [], faces: res.selectedFaces ?? [] });
      showToast(`Extruded & tapered ${subSelection.faces.length} face(s)`);
    },
    [selectedObj, subSelection.faces, handleCommitEditMesh, showToast]
  );

  const handleSmoothSubdivide = useCallback(
    (levels: number) => {
      if (!selectedObj) return;
      if (rustKernel) {
        void rustCatmullClark(selectedObj.mesh, levels).then((res) => {
          if (res) {
            handleCommitEditMesh(selectedObj.id, res);
            setSubSelection(EMPTY_SUB_SEL);
            showToast(`Catmull-Clark Subdivided L${levels} (Rust Native)`);
          }
        });
        return;
      }
      const next = evaluateModifierStack(selectedObj.mesh, [
        { id: 'tmp', type: 'subdiv', enabled: true, levels },
      ]);
      handleCommitEditMesh(selectedObj.id, next);
      setSubSelection(EMPTY_SUB_SEL);
      showToast(`Catmull-Clark Subdivided (Level ${levels})`);
    },
    [selectedObj, rustKernel, handleCommitEditMesh, showToast]
  );

  const handleBooleanObject = useCallback(
    (cutterId: string, op: BooleanOp, deleteCutter: boolean) => {
      if (!selectedObj) return;
      const cutter = objects.find((o) => o.id === cutterId);
      if (!cutter || cutter.id === selectedObj.id) return;
      try {
        const nextMesh = booleanWithObject(selectedObj, cutter, op);
        commitObjects((prev) => {
          const updated = prev.map((o) =>
            o.id === selectedObj.id ? { ...o, mesh: nextMesh } : o
          );
          return deleteCutter
            ? updated.filter((o) => o.id !== cutterId)
            : updated;
        });
        setSubSelection(EMPTY_SUB_SEL);
        showToast(`Boolean ${op} with ${cutter.name}`);
      } catch (err) {
        showToast(`Boolean failed: ${(err as Error).message}`);
      }
    },
    [selectedObj, objects, commitObjects, showToast]
  );

  const handleBooleanQuick = useCallback(
    (shape: QuickCutterShape, op: BooleanOp, scale: number) => {
      if (!selectedObj) return;
      try {
        // Place cutter at selected face center if a face is selected, else mesh center
        let center: Vec3 = [0, 0, 0];
        if (subObjectMode === 'face' && subSelection.faces.length > 0) {
          const f = selectedObj.mesh.faces[subSelection.faces[0]];
          if (f) center = computeFaceCenter(selectedObj.mesh, f);
        }
        const nextMesh = booleanWithQuickShape(
          selectedObj.mesh,
          shape,
          op,
          scale,
          center
        );
        handleCommitEditMesh(selectedObj.id, nextMesh);
        setSubSelection(EMPTY_SUB_SEL);
        showToast(`Boolean ${op} (${shape} cutter)`);
      } catch (err) {
        showToast(`Boolean failed: ${(err as Error).message}`);
      }
    },
    [selectedObj, subObjectMode, subSelection.faces, handleCommitEditMesh, showToast]
  );

  const handleSymmetrize = useCallback(
    (axis: Axis) => {
      if (!selectedObj) return;
      const next = symmetrizeMesh(selectedObj.mesh, axis);
      handleCommitEditMesh(selectedObj.id, next);
      setSubSelection(EMPTY_SUB_SEL);
      showToast(`Symmetrized mesh along ${axis.toUpperCase()}`);
    },
    [selectedObj, handleCommitEditMesh, showToast]
  );

  const handleBisect = useCallback(
    (axis: Axis, pos: number, clearSide: 'pos' | 'neg') => {
      if (!selectedObj) return;
      const next = bisectMesh(selectedObj.mesh, axis, pos, clearSide);
      handleCommitEditMesh(selectedObj.id, next);
      setSubSelection(EMPTY_SUB_SEL);
      showToast(`Bisected mesh (${axis.toUpperCase()}${clearSide === 'pos' ? '+' : '-'} cleared)`);
    },
    [selectedObj, handleCommitEditMesh, showToast]
  );

  const handleRipFaces = useCallback(() => {
    if (!selectedObj || subSelection.faces.length === 0) return;
    const res = ripFaces(selectedObj.mesh, subSelection.faces);
    handleCommitEditMesh(selectedObj.id, res.mesh);
    setSubSelection({ vertices: [], edges: [], faces: res.selectedFaces ?? [] });
    showToast(`Ripped ${subSelection.faces.length} face(s)`);
  }, [selectedObj, subSelection.faces, handleCommitEditMesh, showToast]);

  const handleScaleIndividualFaces = useCallback(
    (factor: number) => {
      if (!selectedObj || subSelection.faces.length === 0) return;
      const next = scaleIndividualFaces(selectedObj.mesh, subSelection.faces, factor);
      handleCommitEditMesh(selectedObj.id, next);
      showToast(`Scaled ${subSelection.faces.length} face(s) individually`);
    },
    [selectedObj, subSelection.faces, handleCommitEditMesh, showToast]
  );

  const handleTrisToQuads = useCallback(() => {
    if (!selectedObj) return;
    const next = trisToQuads(selectedObj.mesh);
    handleCommitEditMesh(selectedObj.id, next);
    setSubSelection(EMPTY_SUB_SEL);
    showToast('Converted coplanar triangles to quads');
  }, [selectedObj, handleCommitEditMesh, showToast]);

  const handleExtrudeIndividual = useCallback(
    (distance: number) => {
      if (!selectedObj || subSelection.faces.length === 0) return;
      const res = extrudeIndividualFaces(selectedObj.mesh, subSelection.faces, distance);
      handleCommitEditMesh(selectedObj.id, res.mesh);
      setSubSelection({ vertices: [], edges: [], faces: res.selectedFaces ?? [] });
      showToast(`Extruded ${subSelection.faces.length} individual face(s)`);
    },
    [selectedObj, subSelection.faces, handleCommitEditMesh, showToast]
  );

  const handleInset = useCallback(
    (amount: number) => {
      if (!selectedObj || subSelection.faces.length === 0) return;
      const res = insetFaces(selectedObj.mesh, subSelection.faces, amount);
      handleCommitEditMesh(selectedObj.id, res.mesh);
      setSubSelection({ vertices: [], edges: [], faces: res.selectedFaces ?? [] });
      showToast(`Inset ${subSelection.faces.length} face(s)`);
    },
    [selectedObj, subSelection.faces, handleCommitEditMesh, showToast]
  );

  const handleBevel = useCallback(
    (amount: number) => {
      if (!selectedObj) return;
      const next = bevelMesh(selectedObj.mesh, amount);
      handleCommitEditMesh(selectedObj.id, next);
      setSubSelection(EMPTY_SUB_SEL);
      showToast('Beveled mesh edges');
    },
    [selectedObj, handleCommitEditMesh, showToast]
  );

  const handleSubdivide = useCallback(() => {
    if (!selectedObj) return;
    const faces = subObjectMode === 'face' ? subSelection.faces : [];
    const res = subdivideFaces(selectedObj.mesh, faces);
    handleCommitEditMesh(selectedObj.id, res.mesh);
    setSubSelection({
      vertices: [],
      edges: [],
      faces: faces.length > 0 ? res.selectedFaces ?? [] : [],
    });
    showToast('Subdivided geometry');
  }, [selectedObj, subObjectMode, subSelection.faces, handleCommitEditMesh, showToast]);

  const handleLoopCut = useCallback(
    (axis: Axis, pos: number) => {
      if (!selectedObj) return;
      const next = loopCutMesh(selectedObj.mesh, axis, pos);
      handleCommitEditMesh(selectedObj.id, next);
      setSubSelection(EMPTY_SUB_SEL);
      showToast(`Loop cut along ${axis.toUpperCase()} = ${pos}`);
    },
    [selectedObj, handleCommitEditMesh, showToast]
  );

  const handlePokeFaces = useCallback(
    (offset: number) => {
      if (!selectedObj) return;
      const faces = subObjectMode === 'face' ? subSelection.faces : [];
      const res = pokeFaces(selectedObj.mesh, faces, offset);
      handleCommitEditMesh(selectedObj.id, res.mesh);
      setSubSelection({
        vertices: [],
        edges: [],
        faces: faces.length > 0 ? res.selectedFaces ?? [] : [],
      });
      showToast('Poked faces');
    },
    [selectedObj, subObjectMode, subSelection.faces, handleCommitEditMesh, showToast]
  );

  const handleBridgeFaces = useCallback(() => {
    if (!selectedObj || subSelection.faces.length !== 2) return;
    const res = bridgeTwoFaces(selectedObj.mesh, subSelection.faces);
    handleCommitEditMesh(selectedObj.id, res.mesh);
    setSubSelection({ vertices: [], edges: [], faces: res.selectedFaces ?? [] });
    showToast('Bridged 2 faces');
  }, [selectedObj, subSelection.faces, handleCommitEditMesh, showToast]);

  const handleFillFace = useCallback(() => {
    if (!selectedObj) return;
    const res = fillFaceFromSelection(
      selectedObj.mesh,
      subObjectMode,
      getCurrentSubIndices()
    );
    handleCommitEditMesh(selectedObj.id, res.mesh);
    if (res.selectedFaces && res.selectedFaces.length > 0) {
      setSubObjectMode('face');
      setSubSelection({ vertices: [], edges: [], faces: res.selectedFaces });
      showToast('Created face from selection');
    }
  }, [selectedObj, subObjectMode, getCurrentSubIndices, handleCommitEditMesh, showToast]);

  const handleTriangulate = useCallback(() => {
    if (!selectedObj) return;
    const faces = subObjectMode === 'face' ? subSelection.faces : [];
    const res = triangulateFaces(selectedObj.mesh, faces);
    handleCommitEditMesh(selectedObj.id, res.mesh);
    setSubSelection(EMPTY_SUB_SEL);
    showToast('Triangulated faces');
  }, [selectedObj, subObjectMode, subSelection.faces, handleCommitEditMesh, showToast]);

  const handleDuplicateFaces = useCallback(() => {
    if (!selectedObj || subSelection.faces.length === 0) return;
    const res = duplicateFaces(selectedObj.mesh, subSelection.faces);
    handleCommitEditMesh(selectedObj.id, res.mesh);
    setSubSelection({ vertices: [], edges: [], faces: res.selectedFaces ?? [] });
    showToast(`Duplicated ${subSelection.faces.length} face(s)`);
  }, [selectedObj, subSelection.faces, handleCommitEditMesh, showToast]);

  const handleSeparateFaces = useCallback(() => {
    if (!selectedObj || subSelection.faces.length === 0) return;
    const { remaining, separated } = separateFaces(
      selectedObj.mesh,
      subSelection.faces
    );
    if (!separated) {
      showToast('Select a subset of faces to separate');
      return;
    }
    const newId = makeId();
    const newObj: SceneObject = {
      id: newId,
      name: `${selectedObj.name}.Part`,
      visible: true,
      position: [...selectedObj.position] as Vec3,
      rotation: [...selectedObj.rotation] as Vec3,
      scale: [...selectedObj.scale] as Vec3,
      mesh: separated,
      material: { ...selectedObj.material },
      modifiers: [],
    };
    commitObjects((prev) => [
      ...prev.map((o) => (o.id === selectedObj.id ? { ...o, mesh: remaining } : o)),
      newObj,
    ]);
    setSubSelection(EMPTY_SUB_SEL);
    showToast(`Separated selection into ${newObj.name}`);
  }, [selectedObj, subSelection.faces, commitObjects, showToast]);

  const handleShrinkFatten = useCallback(
    (amount: number) => {
      if (!selectedObj) return;
      const verts = getSelectedVertsForEdit(
        selectedObj.mesh,
        subObjectMode,
        subSelection
      );
      const next = shrinkFattenVertices(selectedObj.mesh, verts, amount);
      handleCommitEditMesh(selectedObj.id, next);
      showToast(`Shrink/Fatten (${amount})`);
    },
    [selectedObj, subObjectMode, subSelection, handleCommitEditMesh, showToast]
  );

  const handleSmooth = useCallback(() => {
    if (!selectedObj) return;
    const verts = getSelectedVertsForEdit(
      selectedObj.mesh,
      subObjectMode,
      subSelection
    );
    if (rustKernel) {
      void rustSmoothVertices(selectedObj.mesh, verts, 0.4).then((res) => {
        if (res) {
          handleCommitEditMesh(selectedObj.id, res);
          showToast('Smoothed vertices (Rust Native)');
        }
      });
      return;
    }
    const next = smoothVertices(selectedObj.mesh, verts, 0.4);
    handleCommitEditMesh(selectedObj.id, next);
    showToast('Smoothed vertices');
  }, [selectedObj, subObjectMode, subSelection, rustKernel, handleCommitEditMesh, showToast]);

  const handleRandomize = useCallback(
    (strength: number) => {
      if (!selectedObj) return;
      const verts = getSelectedVertsForEdit(
        selectedObj.mesh,
        subObjectMode,
        subSelection
      );
      const next = randomizeVertices(selectedObj.mesh, verts, strength);
      handleCommitEditMesh(selectedObj.id, next);
      showToast('Randomized vertices');
    },
    [selectedObj, subObjectMode, subSelection, handleCommitEditMesh, showToast]
  );

  const handleFlattenAxis = useCallback(
    (axis: Axis) => {
      if (!selectedObj) return;
      const verts = getSelectedVertsForEdit(
        selectedObj.mesh,
        subObjectMode,
        subSelection
      );
      if (verts.length < 2) return;
      const next = flattenVertices(selectedObj.mesh, verts, axis);
      handleCommitEditMesh(selectedObj.id, next);
      showToast(`Flattened selection on ${axis.toUpperCase()}`);
    },
    [selectedObj, subObjectMode, subSelection, handleCommitEditMesh, showToast]
  );

  const handleMergeVerts = useCallback(() => {
    if (!selectedObj || subSelection.vertices.length < 2) return;
    const res = mergeVertices(selectedObj.mesh, subSelection.vertices);
    handleCommitEditMesh(selectedObj.id, res.mesh);
    setSubSelection(EMPTY_SUB_SEL);
    showToast('Merged selected vertices at center');
  }, [selectedObj, subSelection.vertices, handleCommitEditMesh, showToast]);

  const handleMergeByDistance = useCallback(
    (threshold: number) => {
      if (!selectedObj) return;
      if (rustKernel) {
        void rustMergeByDistance(selectedObj.mesh, threshold).then((res) => {
          if (res) {
            handleCommitEditMesh(selectedObj.id, res.mesh);
            setSubSelection(EMPTY_SUB_SEL);
            showToast(`Merged ${res.removedCount} duplicate(s) (Rust Native)`);
          }
        });
        return;
      }
      const { mesh, removedCount } = mergeByDistance(selectedObj.mesh, threshold);
      handleCommitEditMesh(selectedObj.id, mesh);
      setSubSelection(EMPTY_SUB_SEL);
      showToast(`Merged ${removedCount} duplicate vertex(es)`);
    },
    [selectedObj, rustKernel, handleCommitEditMesh, showToast]
  );

  const handleFlipNormals = useCallback(() => {
    if (!selectedObj) return;
    const faces = subObjectMode === 'face' ? subSelection.faces : [];
    const next = flipNormals(selectedObj.mesh, faces);
    handleCommitEditMesh(selectedObj.id, next);
    showToast('Flipped normals');
  }, [selectedObj, subObjectMode, subSelection.faces, handleCommitEditMesh, showToast]);

  const handleRecalcNormals = useCallback(() => {
    if (!selectedObj) return;
    const next = recalculateNormalsOutside(selectedObj.mesh);
    handleCommitEditMesh(selectedObj.id, next);
    showToast('Recalculated normals outside');
  }, [selectedObj, handleCommitEditMesh, showToast]);

  const handleDeleteSubSelection = useCallback(() => {
    if (!selectedObj) return;
    const indices = getCurrentSubIndices();
    if (indices.length === 0) return;
    const next = deleteSubObjectSelection(selectedObj.mesh, subObjectMode, indices);
    handleCommitEditMesh(selectedObj.id, next);
    setSubSelection(EMPTY_SUB_SEL);
    showToast(`Deleted ${indices.length} ${subObjectMode}(s)`);
  }, [selectedObj, subObjectMode, getCurrentSubIndices, handleCommitEditMesh, showToast]);

  /* ==================== MODIFIERS ==================== */

  const handleAddModifier = useCallback(
    (id: string, type: ModifierType) => {
      const mod = createDefaultModifier(type);
      commitObjects((prev) =>
        prev.map((o) =>
          o.id === id ? { ...o, modifiers: [...o.modifiers, mod] } : o
        )
      );
      showToast(`Added ${type} modifier`);
    },
    [commitObjects, showToast]
  );

  const handleUpdateModifier = useCallback(
    (id: string, modId: string, patch: Partial<Modifier>) => {
      setObjects((prev) =>
        prev.map((o) =>
          o.id === id
            ? {
                ...o,
                modifiers: o.modifiers.map((m) =>
                  m.id === modId ? ({ ...m, ...patch } as Modifier) : m
                ),
              }
            : o
        )
      );
    },
    []
  );

  const handleRemoveModifier = useCallback(
    (id: string, modId: string) => {
      commitObjects((prev) =>
        prev.map((o) =>
          o.id === id
            ? { ...o, modifiers: o.modifiers.filter((m) => m.id !== modId) }
            : o
        )
      );
    },
    [commitObjects]
  );

  const handleMoveModifier = useCallback(
    (id: string, modId: string, dir: -1 | 1) => {
      commitObjects((prev) =>
        prev.map((o) => {
          if (o.id !== id) return o;
          const idx = o.modifiers.findIndex((m) => m.id === modId);
          const target = idx + dir;
          if (idx < 0 || target < 0 || target >= o.modifiers.length) return o;
          const next = [...o.modifiers];
          [next[idx], next[target]] = [next[target], next[idx]];
          return { ...o, modifiers: next };
        })
      );
    },
    [commitObjects]
  );

  const handleApplyModifiers = useCallback(
    (id: string) => {
      commitObjects((prev) =>
        prev.map((o) => {
          if (o.id !== id || o.modifiers.length === 0) return o;
          const baked = evaluateModifierStack(o.mesh, o.modifiers);
          return { ...o, mesh: baked, modifiers: [] };
        })
      );
      setSubSelection(EMPTY_SUB_SEL);
      showToast('Applied modifier stack to mesh');
    },
    [commitObjects, showToast]
  );

  /* ==================== FILE I/O ==================== */

  const handleLoadProject = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const data = JSON.parse(text) as ProjectData;
        if (!Array.isArray(data.objects)) throw new Error('Invalid project file');
        commitObjects(() => data.objects);
        if (data.lighting) setLightingPreset(data.lighting);
        setSelectedId(data.objects[0]?.id ?? null);
        setEditorMode('object');
        setSubSelection(EMPTY_SUB_SEL);
        showToast(`Loaded project: ${file.name}`);
      } catch (err) {
        showToast(`Failed to load project: ${(err as Error).message}`);
      }
    },
    [commitObjects, showToast]
  );

  const handleImportMesh = useCallback(
    async (file: File) => {
      try {
        const imported = await importMeshFile(file);
        if (imported.length === 0) {
          showToast('No meshes found in file');
          return;
        }
        let firstId: string | null = null;
        commitObjects((prev) => {
          const added: SceneObject[] = imported.map((item) => {
            const id = makeId();
            if (!firstId) firstId = id;
            return {
              id,
              name: item.name,
              visible: true,
              position: [0, 0, 0],
              rotation: [0, 0, 0],
              scale: [1, 1, 1],
              mesh: item.mesh,
              material: { ...DEFAULT_MATERIAL },
              modifiers: [],
            };
          });
          return [...prev, ...added];
        });
        if (firstId) setSelectedId(firstId);
        setEditorMode('object');
        showToast(`Imported ${imported.length} mesh(es) from ${file.name}`);
      } catch (err) {
        showToast(`Import error: ${(err as Error).message}`);
      }
    },
    [commitObjects, showToast]
  );

  const requestCamera = useCallback((preset: CameraPreset) => {
    setCameraRequest((prev) => ({ preset, seq: (prev?.seq ?? 0) + 1 }));
  }, []);

  /* ==================== BLENDER KEYBOARD SHORTCUTS ==================== */
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      const key = e.key.toLowerCase();

      if ((e.ctrlKey || e.metaKey) && key === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && key === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }

      // Blender T / N panel collapse shortcuts
      if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
        if (key === 't') {
          setLeftCollapsed((v) => !v);
          return;
        }
        if (key === 'n') {
          setRightCollapsed((v) => !v);
          return;
        }
      }

      if (e.key === 'Tab') {
        e.preventDefault();
        if (editorMode === 'object' && selectedId) {
          setEditorMode('edit');
          setSubSelection(EMPTY_SUB_SEL);
        } else {
          setEditorMode('object');
          setSubSelection(EMPTY_SUB_SEL);
        }
        return;
      }

      if (e.key === '?') {
        setShortcutsOpen((v) => !v);
        return;
      }

      if (e.key === 'Escape') {
        if (shortcutsOpen) setShortcutsOpen(false);
        else if (boxSelectMode) setBoxSelectMode(false);
        else if (editorMode === 'edit') setSubSelection(EMPTY_SUB_SEL);
        else if (editorMode === 'object') setSelectedIds([]);
        return;
      }

      if (key === 'g' || key === 'w') {
        setTransformTool('translate');
        return;
      }
      if (key === 'r') {
        setTransformTool('rotate');
        return;
      }
      if (key === 's' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        setTransformTool('scale');
        return;
      }
      if (key === 'f' && !e.shiftKey) {
        requestCamera('focus');
        return;
      }

      if (e.code === 'Numpad1') { requestCamera('front'); return; }
      if (e.code === 'Numpad3') { requestCamera('right'); return; }
      if (e.code === 'Numpad7') { requestCamera('top'); return; }

      if (editorMode === 'edit') {
        if (key === '1') { setSubObjectMode('vertex'); setSubSelection(EMPTY_SUB_SEL); return; }
        if (key === '2') { setSubObjectMode('edge'); setSubSelection(EMPTY_SUB_SEL); return; }
        if (key === '3') { setSubObjectMode('face'); setSubSelection(EMPTY_SUB_SEL); return; }
        if (key === 'a') { e.preventDefault(); handleSelectAllSub(); return; }
        if ((e.ctrlKey || e.metaKey) && key === 'i') { e.preventDefault(); handleInvertSubSelection(); return; }
        if (key === 'l') { e.preventDefault(); handleSelectLinked(); return; }
        if (key === 'e' && !e.altKey) { e.preventDefault(); handleExtrude(0.5); return; }
        if (key === 'e' && e.altKey) { e.preventDefault(); handleExtrudeIndividual(0.45); return; }
        if (key === 'i') { e.preventDefault(); handleInset(0.25); return; }
        if (key === 'b') { e.preventDefault(); handleBevel(0.14); return; }
        if ((e.ctrlKey || e.metaKey) && key === 't') { e.preventDefault(); handleTriangulate(); return; }
        if (e.shiftKey && key === 'f') { e.preventDefault(); handleFillFace(); return; }
        if (e.shiftKey && key === 'd') { e.preventDefault(); handleDuplicateFaces(); return; }
        if (key === 'p') { e.preventDefault(); handleSeparateFaces(); return; }
        if (e.shiftKey && key === 'n') { e.preventDefault(); handleRecalcNormals(); return; }
        if (e.key === 'Delete' || key === 'x') {
          e.preventDefault();
          handleDeleteSubSelection();
          return;
        }
      } else {
        if (key === 'a' && !e.ctrlKey && !e.metaKey) {
          e.preventDefault();
          setSelectedIds(objects.filter((o) => o.visible).map((o) => o.id));
          showToast('Selected all visible objects');
          return;
        }
        if ((e.ctrlKey || e.metaKey) && key === 'i') {
          e.preventDefault();
          setSelectedIds((prev) =>
            objects.filter((o) => o.visible && !prev.includes(o.id)).map((o) => o.id)
          );
          return;
        }
        if (key === 'b' && !e.ctrlKey && !e.metaKey) {
          setBoxSelectMode((v) => !v);
          return;
        }
        if (e.shiftKey && key === 'd') { e.preventDefault(); handleDuplicateObject(); return; }
        if ((e.ctrlKey || e.metaKey) && key === 'j') { e.preventDefault(); handleJoinAllVisible(); return; }
        if (e.altKey && key === 'h') { e.preventDefault(); handleUnhideAll(); return; }
        if (key === 'h' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); handleHideSelected(); return; }
        if (e.key === 'Delete' || key === 'x') {
          e.preventDefault();
          handleDeleteObject();
          return;
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    editorMode,
    selectedId,
    shortcutsOpen,
    handleUndo,
    handleRedo,
    handleDuplicateObject,
    handleDeleteObject,
    handleJoinAllVisible,
    handleHideSelected,
    handleUnhideAll,
    handleSelectAllSub,
    handleInvertSubSelection,
    handleSelectLinked,
    handleExtrude,
    handleExtrudeIndividual,
    handleInset,
    handleBevel,
    handleTriangulate,
    handleFillFace,
    handleDuplicateFaces,
    handleSeparateFaces,
    handleRecalcNormals,
    handleDeleteSubSelection,
    requestCamera,
  ]);

  const stats = useMemo(() => {
    let verts = 0;
    let faces = 0;
    let tris = 0;
    for (const o of objects) {
      if (!o.visible) continue;
      const evaluated =
        editorMode === 'edit' && o.id === selectedId
          ? o.mesh
          : evaluateModifierStack(o.mesh, o.modifiers);
      verts += evaluated.vertices.length;
      faces += evaluated.faces.length;
      for (const f of evaluated.faces) {
        if (f.length >= 3) tris += f.length - 2;
      }
    }
    return { verts, faces, tris };
  }, [objects, editorMode, selectedId]);

  const visibleCount = objects.filter((o) => o.visible).length;

  return (
    <div
      className={`studio-app theme-${themeMode} ${
        leftCollapsed ? 'left-collapsed' : ''
      } ${rightCollapsed || editorMode === 'character' ? 'right-collapsed' : ''} ${
        editorMode === 'character' ? 'human-mode' : ''
      }`}
    >
      <Viewport3D
        objects={objects}
        selectedId={selectedId}
        selectedIds={selectedIds}
        editorMode={editorMode}
        subObjectMode={subObjectMode}
        subSelection={subSelection}
        sculptSettings={sculptSettings}
        texturePaint={texturePaint}
        boxSelectMode={boxSelectMode}
        onToggleBoxSelect={() => setBoxSelectMode((v) => !v)}
        transformTool={transformTool}
        transformSpace={transformSpace}
        snapEnabled={snapEnabled}
        shadingMode={shadingMode}
        lightingPreset={lightingPreset}
        themeMode={themeMode}
        cameraRequest={cameraRequest}
        onSelectObject={handleSelectObject}
        onSelectObjects={(ids) => {
          setSelectedIds(ids);
          if (ids.length === 0) setEditorMode('object');
        }}
        onUpdateObjectTransform={handleUpdateTransform}
        onUpdateMultiObjectTransforms={handleUpdateMultiTransforms}
        onSelectSubObject={setSubSelection}
        onCommitEditMesh={handleCommitEditMesh}
        onCameraPreset={requestCamera}
      />

      <TopBar
        editorMode={editorMode}
        canUndo={historyPast.length > 0}
        canRedo={historyFuture.length > 0}
        transformTool={transformTool}
        transformSpace={transformSpace}
        snapEnabled={snapEnabled}
        shadingMode={shadingMode}
        lightingPreset={lightingPreset}
        themeMode={themeMode}
        onNewScene={() => {
          commitObjects(() => createInitialScene());
          setSelectedId('obj_default_cube');
          setEditorMode('object');
          setSubSelection(EMPTY_SUB_SEL);
          showToast('Created new scene');
        }}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onAddPrimitive={handleAddPrimitive}
        onTransformTool={setTransformTool}
        onToggleSpace={() =>
          setTransformSpace((s) => (s === 'world' ? 'local' : 'world'))
        }
        onToggleSnap={() => setSnapEnabled((s) => !s)}
        onShadingMode={setShadingMode}
        onLightingPreset={setLightingPreset}
        onToggleTheme={() =>
          setThemeMode((t) => (t === 'light' ? 'dark' : 'light'))
        }
        onExportOBJ={() => {
          exportOBJ(objects);
          showToast('Exported scene as .OBJ');
        }}
        onExportGLB={() => {
          exportGLB(objects).then(() => showToast('Exported scene as .GLB'));
        }}
        onExportSTL={() => {
          exportSTL(objects);
          showToast('Exported scene as .STL');
        }}
        onExportUSDZ={() => {
          void exportUSDZ(objects)
            .then(() => showToast('Exported scene as .USDZ'))
            .catch((err) => showToast(`USDZ export failed: ${(err as Error).message}`));
        }}
        onSaveProject={() => {
          saveProjectJSON(objects, lightingPreset);
          showToast('Saved project .JSON');
        }}
        onLoadProject={handleLoadProject}
        onImportMesh={handleImportMesh}
        onOpenShortcuts={() => setShortcutsOpen(true)}
      />

      <LeftToolbar
        collapsed={leftCollapsed}
        onToggleCollapse={() => setLeftCollapsed((v) => !v)}
        hasSelection={Boolean(selectedObj)}
        selectedCountObjects={selectedIds.length}
        canJoinAll={Boolean(selectedObj) && (selectedIds.length > 1 || visibleCount > 1)}
        hasModifiers={Boolean(selectedObj && selectedObj.modifiers.length > 0)}
        isFlatShading={selectedObj ? selectedObj.material.flatShading : true}
        editorMode={editorMode}
        subObjectMode={subObjectMode}
        subSelection={subSelection}
        sculptSettings={sculptSettings}
        onUpdateSculptSettings={(patch) =>
          setSculptSettings((prev) => ({ ...prev, ...patch }))
        }
        selectedMaterial={selectedObj?.material ?? null}
        hasVertexColors={Boolean(selectedObj?.mesh.vertexColors?.length)}
        texturePaint={texturePaint}
        onUpdateSelectedMaterial={(patch) => {
          if (selectedObj) handleUpdateMaterial(selectedObj.id, patch);
        }}
        onUpdateTexturePaint={(patch) =>
          setTexturePaint((prev) => ({ ...prev, ...patch }))
        }
        onFillVertexPaint={(hex) => {
          if (!selectedObj) return;
          handleCommitEditMesh(selectedObj.id, fillVertexColors(selectedObj.mesh, hex));
          showToast('Filled vertex paint color');
        }}
        onClearVertexPaint={() => {
          if (!selectedObj) return;
          handleCommitEditMesh(selectedObj.id, clearVertexColors(selectedObj.mesh));
          showToast('Cleared vertex paint');
        }}
        charParams={charParams}
        charLoading={charLoading}
        onUpdateCharParams={handleUpdateCharParams}
        onApplyCharPreset={handleApplyCharPreset}
        onGenerateCharacter={() => void spawnCharacterWithParams(charParams, false)}
        onRandomizeCharacter={handleRandomizeCharacter}
        onResetCharParams={handleResetCharParams}
        onSpawnCharacterPart={(part) => void handleSpawnCharacterPart(part)}
        onQuickExportHuman={(fmt) => {
          if (fmt === 'glb') {
            void exportGLB(objects, 'polylite-human.glb').then(() =>
              showToast('Exported Human as .GLB')
            );
          } else if (fmt === 'obj') {
            exportOBJ(objects, 'polylite-human.obj');
            showToast('Exported Human as .OBJ');
          } else {
            void exportUSDZ(objects, 'polylite-human.usdz').then(() =>
              showToast('Exported Human as .USDZ')
            );
          }
        }}
        onSetEditorMode={(m) => {
          if ((m === 'edit' || m === 'sculpt' || m === 'texture') && !selectedObj) return;
          setEditorMode(m);
          setSubSelection(EMPTY_SUB_SEL);
          if (m === 'character') {
            const hasExistingChar = Boolean(
              activeCharObjId && objects.some((o) => o.id === activeCharObjId)
            );
            if (!hasExistingChar) {
              void spawnCharacterWithParams(charParams, false).then(() => {
                requestCamera('focus');
              });
            }
          }
        }}
        onSetSubObjectMode={(sm) => {
          setSubObjectMode(sm);
          setSubSelection(EMPTY_SUB_SEL);
        }}
        onSelectAllObjects={() => {
          setSelectedIds(objects.filter((o) => o.visible).map((o) => o.id));
          showToast('Selected all visible objects');
        }}
        onInvertObjectSelection={() => {
          setSelectedIds((prev) =>
            objects.filter((o) => o.visible && !prev.includes(o.id)).map((o) => o.id)
          );
        }}
        onClearObjectSelection={() => setSelectedIds([])}
        onDuplicateObject={() => handleDuplicateObject()}
        onDeleteObject={() => handleDeleteObject()}
        onApplyTransform={handleApplyTransform}
        onOriginToGeometry={handleOriginToGeometry}
        onGeometryToOrigin={handleGeometryToOrigin}
        onDropToFloor={handleDropToFloor}
        onSetShadingSmooth={(smooth) => {
          if (!selectedObj) return;
          handleUpdateMaterial(selectedObj.id, { flatShading: !smooth });
          showToast(smooth ? 'Shade Smooth' : 'Shade Flat');
        }}
        onMirrorObject={handleMirrorObject}
        onJoinAllVisible={handleJoinAllVisible}
        onHideSelected={handleHideSelected}
        onUnhideAll={handleUnhideAll}
        onConvertApplyModifiers={() => {
          if (selectedObj) handleApplyModifiers(selectedObj.id);
        }}
        onSnapToGrid={handleSnapToGrid}
        onResetObjectTransform={handleResetObjectTransform}
        onSeparateLooseParts={handleSeparateLooseParts}
        onRadialArray={handleRadialArray}
        onScatterClones={handleScatterClones}
        onSelectAllSub={handleSelectAllSub}
        onClearSubSelection={() => setSubSelection(EMPTY_SUB_SEL)}
        onInvertSubSelection={handleInvertSubSelection}
        onGrowSubSelection={handleGrowSubSelection}
        onShrinkSubSelection={handleShrinkSubSelection}
        onSelectLinked={handleSelectLinked}
        onCheckerDeselect={handleCheckerDeselect}
        onSelectBoundary={handleSelectBoundary}
        onSelectRandomSub={handleSelectRandomSub}
        onToSphere={handleToSphere}
        onPushPull={handlePushPull}
        onShearAxis={handleShearAxis}
        onExtrude={handleExtrude}
        onIntrude={handleIntrude}
        onExtrudeIndividual={handleExtrudeIndividual}
        onTaperedExtrude={handleTaperedExtrude}
        onInset={handleInset}
        onBevel={handleBevel}
        onLoopCut={handleLoopCut}
        onSubdivide={handleSubdivide}
        onSmoothSubdivide={handleSmoothSubdivide}
        otherObjects={objects.filter((o) => o.id !== selectedId && o.visible)}
        onBooleanObject={handleBooleanObject}
        onBooleanQuick={handleBooleanQuick}
        onSymmetrize={handleSymmetrize}
        onBisect={handleBisect}
        onRipFaces={handleRipFaces}
        onScaleIndividualFaces={handleScaleIndividualFaces}
        onTrisToQuads={handleTrisToQuads}
        onPokeFaces={handlePokeFaces}
        onBridgeFaces={handleBridgeFaces}
        onFillFace={handleFillFace}
        onTriangulate={handleTriangulate}
        onDuplicateFaces={handleDuplicateFaces}
        onSeparateFaces={handleSeparateFaces}
        onShrinkFatten={handleShrinkFatten}
        onSmooth={handleSmooth}
        onRandomize={handleRandomize}
        onFlattenAxis={handleFlattenAxis}
        onMergeVerts={handleMergeVerts}
        onMergeByDistance={handleMergeByDistance}
        onFlipNormals={handleFlipNormals}
        onRecalcNormals={handleRecalcNormals}
        onDeleteSubSelection={handleDeleteSubSelection}
      />

      {/* Right Inspector Panel hidden in focused Human Generator mode */}
      {editorMode !== 'character' && (
        <RightPanel
          collapsed={rightCollapsed}
          onToggleCollapse={() => setRightCollapsed((v) => !v)}
          objects={objects}
          selectedId={selectedId}
          selectedIds={selectedIds}
          onSelectObject={handleSelectObject}
          onRenameObject={(id, name) =>
            commitObjects((prev) =>
              prev.map((o) => (o.id === id ? { ...o, name } : o))
            )
          }
          onToggleVisibility={(id) =>
            setObjects((prev) =>
              prev.map((o) => (o.id === id ? { ...o, visible: !o.visible } : o))
            )
          }
          onDuplicateObject={(id) => handleDuplicateObject(id)}
          onDeleteObject={(id) => handleDeleteObject(id)}
          onUpdateTransform={handleUpdateTransform}
          onUpdateMaterial={handleUpdateMaterial}
          onAddModifier={handleAddModifier}
          onUpdateModifier={handleUpdateModifier}
          onRemoveModifier={handleRemoveModifier}
          onMoveModifier={handleMoveModifier}
          onApplyModifiers={handleApplyModifiers}
        />
      )}

      <footer className="statusbar">
        <div className="status-left">
          <span className="status-pill">
            {editorMode === 'object'
              ? 'Object Mode'
              : editorMode === 'sculpt'
              ? `Sculpt · ${sculptSettings.brush}`
              : editorMode === 'texture'
              ? texturePaint.enabled
                ? 'Texture · 3D Paint'
                : 'Texture Mode'
              : editorMode === 'character'
              ? 'Character Generator'
              : `Edit · ${subObjectMode}`}
          </span>
          <span>Objects: {objects.length}</span>
          <span>Verts: {stats.verts.toLocaleString()}</span>
          <span>Faces: {stats.faces.toLocaleString()}</span>
          <span>Tris: {stats.tris.toLocaleString()}</span>
          {rustKernel && (
            <span className="status-pill" title="Native Multithreaded Rust Geometry Kernel">
              Rust · {rustKernel.threads}T
            </span>
          )}
        </div>
        <div className="status-right">
          {toast ? (
            <span className="toast-pill">{toast}</span>
          ) : (
            <span className="status-hint">
              T / N: Toggle Panels · Tab: Edit · G/R/S: Transform · ?: Keys
            </span>
          )}
        </div>
      </footer>

      <ShortcutsModal
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
      />
    </div>
  );
}
