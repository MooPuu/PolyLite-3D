import * as THREE from 'three';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { EditableMesh, Vec3 } from '../types';
import {
  cloneMesh,
  createCone,
  createCube,
  createCylinder,
  createPlane,
  createSphere,
  createTorus,
  fromThreeGeometry,
} from './mesh';

export type CharacterArchetypeId =
  | 'Base_Male_A'
  | 'Base_Female_A'
  | 'Anime_Male_A'
  | 'Anime_Female_A'
  | 'Superhero_Male_A'
  | 'Superhero_Female_A'
  | 'Nendoroid_A'
  | 'Nendoroid_B';

export type HairStyleId =
  | 'none'
  | 'short'
  | 'sidepart'
  | 'spiky'
  | 'bob'
  | 'long'
  | 'ponytail'
  | 'twintails'
  | 'bun'
  | 'mohawk'
  | 'curly'
  | 'afro';

export type FacialHairId = 'none' | 'mustache' | 'goatee' | 'beard';

export type OutfitId =
  | 'none'
  | 'tshirt'
  | 'jacket'
  | 'pants'
  | 'skirt'
  | 'cape'
  | 'pauldrons'
  | 'visor'
  | 'belt'
  | 'scarf'
  | 'backpack'
  | 'crown'
  | 'wings';

export type PosePresetId =
  | 'a-pose'
  | 't-pose'
  | 'relaxed'
  | 'heroic'
  | 'victory'
  | 'action'
  | 'combat'
  | 'walk';

export type ExpressionId =
  | 'neutral'
  | 'smile'
  | 'stern'
  | 'surprised'
  | 'angry'
  | 'sad';

export interface CharacterPartOption {
  id: string;
  label: string;
  file: string;
}

export interface CharacterArchetype {
  id: CharacterArchetypeId;
  label: string;
  category: 'Realistic' | 'Anime' | 'Superhero' | 'Chibi';
  bodyFile: string;
  hands: CharacterPartOption[];
  feet: CharacterPartOption[];
  extras: CharacterPartOption[];
}

export const CHARACTER_ARCHETYPES: CharacterArchetype[] = [
  {
    id: 'Base_Male_A',
    label: 'Realistic Male',
    category: 'Realistic',
    bodyFile: 'Base_Male_A/OBJ/Base_Male_A.obj',
    hands: [
      { id: 'Hand01', label: 'Hand 01 (Detailed)', file: 'Base_Male_A/OBJ/Base_Male_A_Hand01.obj' },
      { id: 'Hand02', label: 'Hand 02 (Stylized)', file: 'Base_Male_A/OBJ/Base_Male_A_Hand02.obj' },
      { id: 'Fist01', label: 'Fist 01 (Detailed)', file: 'Base_Male_A/OBJ/Base_Male_A_Fist01.obj' },
      { id: 'Fist02', label: 'Fist 02 (Stylized)', file: 'Base_Male_A/OBJ/Base_Male_A_Fist02.obj' },
    ],
    feet: [
      { id: 'Foot01', label: 'Foot 01 (Barefoot)', file: 'Base_Male_A/OBJ/Base_Male_A_Foot01.obj' },
      { id: 'Foot02', label: 'Foot 02 (Sock)', file: 'Base_Male_A/OBJ/Base_Male_A_Foot02.obj' },
      { id: 'Foot03', label: 'Foot 03 (Boot)', file: 'Base_Male_A/OBJ/Base_Male_A_Foot03.obj' },
    ],
    extras: [],
  },
  {
    id: 'Base_Female_A',
    label: 'Realistic Female',
    category: 'Realistic',
    bodyFile: 'Base_Female_A/OBJ/Base_Female_A.obj',
    hands: [
      { id: 'Hand01', label: 'Hand 01 (Detailed)', file: 'Base_Female_A/OBJ/Base_Female_A_Hand01.obj' },
      { id: 'Hand02', label: 'Hand 02 (Stylized)', file: 'Base_Female_A/OBJ/Base_Female_A_Hand02.obj' },
      { id: 'Fist01', label: 'Fist 01 (Detailed)', file: 'Base_Female_A/OBJ/Base_Female_A_Fist01.obj' },
      { id: 'Fist02', label: 'Fist 02 (Stylized)', file: 'Base_Female_A/OBJ/Base_Female_A_Fist02.obj' },
    ],
    feet: [
      { id: 'Foot01', label: 'Foot 01 (Barefoot)', file: 'Base_Female_A/OBJ/Base_Female_A_Foot01.obj' },
      { id: 'Foot02', label: 'Foot 02 (Sock)', file: 'Base_Female_A/OBJ/Base_Female_A_Foot02.obj' },
      { id: 'Foot03', label: 'Foot 03 (Boot)', file: 'Base_Female_A/OBJ/Base_Female_A_Foot03.obj' },
    ],
    extras: [],
  },
  {
    id: 'Anime_Male_A',
    label: 'Anime Male',
    category: 'Anime',
    bodyFile: 'Anime_Male_A/OBJ/Anime_Male_A.obj',
    hands: [
      { id: 'Hand01', label: 'Hand 01', file: 'Anime_Male_A/OBJ/Anime_Male_A_Hand01.obj' },
      { id: 'Hand02', label: 'Hand 02', file: 'Anime_Male_A/OBJ/Anime_Male_A_Hand02.obj' },
      { id: 'Fist01', label: 'Fist 01', file: 'Anime_Male_A/OBJ/Anime_Male_A_Fist01.obj' },
      { id: 'Fist02', label: 'Fist 02', file: 'Anime_Male_A/OBJ/Anime_Male_A_Fist02.obj' },
    ],
    feet: [
      { id: 'Foot01', label: 'Foot 01', file: 'Anime_Male_A/OBJ/Anime_Male_A_Foot01.obj' },
      { id: 'Foot02', label: 'Foot 02', file: 'Anime_Male_A/OBJ/Anime_Male_A_Foot02.obj' },
      { id: 'Foot03', label: 'Foot 03', file: 'Anime_Male_A/OBJ/Anime_Male_A_Foot03.obj' },
    ],
    extras: [],
  },
  {
    id: 'Anime_Female_A',
    label: 'Anime Female',
    category: 'Anime',
    bodyFile: 'Anime_Female_A/OBJ/Anime_Female_A.obj',
    hands: [
      { id: 'Hand01', label: 'Hand 01', file: 'Anime_Female_A/OBJ/Anime_Female_A_Hand01.obj' },
      { id: 'Hand02', label: 'Hand 02', file: 'Anime_Female_A/OBJ/Anime_Female_A_Hand02.obj' },
      { id: 'Fist01', label: 'Fist 01', file: 'Anime_Female_A/OBJ/Anime_Female_A_Fist01.obj' },
      { id: 'Fist02', label: 'Fist 02', file: 'Anime_Female_A/OBJ/Anime_Female_A_Fist02.obj' },
    ],
    feet: [
      { id: 'Foot01', label: 'Foot 01', file: 'Anime_Female_A/OBJ/Anime_Female_A_Foot01.obj' },
      { id: 'Foot02', label: 'Foot 02', file: 'Anime_Female_A/OBJ/Anime_Female_A_Foot02.obj' },
      { id: 'Foot03', label: 'Foot 03', file: 'Anime_Female_A/OBJ/Anime_Female_A_Foot03.obj' },
    ],
    extras: [],
  },
  {
    id: 'Superhero_Male_A',
    label: 'Superhero Male',
    category: 'Superhero',
    bodyFile: 'Superhero_Male_A/OBJ/Superhero_Male_A.obj',
    hands: [
      { id: 'Hand01', label: 'Hand 01', file: 'Superhero_Male_A/OBJ/Superhero_Male_A_Hand01.obj' },
      { id: 'Hand02', label: 'Hand 02', file: 'Superhero_Male_A/OBJ/Superhero_Male_A_Hand02.obj' },
      { id: 'Fist01', label: 'Fist 01', file: 'Superhero_Male_A/OBJ/Superhero_Male_A_Fist01.obj' },
      { id: 'Fist02', label: 'Fist 02', file: 'Superhero_Male_A/OBJ/Superhero_Male_A_Fist02.obj' },
    ],
    feet: [
      { id: 'Foot01', label: 'Foot 01', file: 'Superhero_Male_A/OBJ/Superhero_Male_Foot01.obj' },
      { id: 'Foot02', label: 'Foot 02', file: 'Superhero_Male_A/OBJ/Superhero_Male_Foot02.obj' },
      { id: 'Foot03', label: 'Foot 03', file: 'Superhero_Male_A/OBJ/Superhero_Male_Foot03.obj' },
    ],
    extras: [],
  },
  {
    id: 'Superhero_Female_A',
    label: 'Superhero Female',
    category: 'Superhero',
    bodyFile: 'Superhero_Female_A/OBJ/Superhero_Female_A.obj',
    hands: [
      { id: 'Hand01', label: 'Hand 01', file: 'Superhero_Female_A/OBJ/Superhero_Female_A_Hand01.obj' },
      { id: 'Hand02', label: 'Hand 02', file: 'Superhero_Female_A/OBJ/Superhero_Female_A_Hand02.obj' },
      { id: 'Fist01', label: 'Fist 01', file: 'Superhero_Female_A/OBJ/Superhero_Female_A_Fist01.obj' },
      { id: 'Fist02', label: 'Fist 02', file: 'Superhero_Female_A/OBJ/Superhero_Female_A_Fist02.obj' },
    ],
    feet: [
      { id: 'Foot01', label: 'Foot 01', file: 'Superhero_Female_A/OBJ/Superhero_Female_A_Foot01.obj' },
      { id: 'Foot02', label: 'Foot 02', file: 'Superhero_Female_A/OBJ/Superhero_Female_A_Foot02.obj' },
      { id: 'Foot03', label: 'Foot 03', file: 'Superhero_Female_A/OBJ/Superhero_Female_A_Foot03.obj' },
    ],
    extras: [],
  },
  {
    id: 'Nendoroid_A',
    label: 'Chibi / Nendoroid A',
    category: 'Chibi',
    bodyFile: 'Nendoroid_A/OBJ/Nendoroid_A.obj',
    hands: [
      { id: 'Hand01', label: 'Hand 01', file: 'Nendoroid_A/OBJ/Nendoroid_A_Hand01.obj' },
      { id: 'Hand02', label: 'Hand 02', file: 'Nendoroid_A/OBJ/Nendoroid_A_Hand02.obj' },
      { id: 'Hand03', label: 'Hand 03', file: 'Nendoroid_A/OBJ/Nendoroid_A_Hand03.obj' },
    ],
    feet: [
      { id: 'Foot01', label: 'Foot 01', file: 'Nendoroid_A/OBJ/Nendoroid_A_Foot01.obj' },
      { id: 'Foot02', label: 'Foot 02', file: 'Nendoroid_A/OBJ/Nendoroid_A_Foot02.obj' },
      { id: 'Foot03', label: 'Foot 03', file: 'Nendoroid_A/OBJ/Nendoroid_A_Foot03.obj' },
      { id: 'Foot04', label: 'Foot 04', file: 'Nendoroid_A/OBJ/Nendoroid_A_Foot04.obj' },
    ],
    extras: [
      { id: 'Head01', label: 'Alt Head 01', file: 'Nendoroid_A/OBJ/Nendoroid_A_Head01.obj' },
    ],
  },
  {
    id: 'Nendoroid_B',
    label: 'Chibi / Nendoroid B',
    category: 'Chibi',
    bodyFile: 'Nendoroid_B/OBJ/Nendoroid_B.obj',
    hands: [
      { id: 'Hand01', label: 'Hand 01', file: 'Nendoroid_B/OBJ/Nendoroid_B_Hand01.obj' },
      { id: 'Hand02', label: 'Hand 02', file: 'Nendoroid_B/OBJ/Nendoroid_B_Hand02.obj' },
      { id: 'Hand03', label: 'Hand 03', file: 'Nendoroid_B/OBJ/Nendoroid_B_Hand03.obj' },
    ],
    feet: [
      { id: 'Foot01', label: 'Foot 01', file: 'Nendoroid_B/OBJ/Nendoroid_B_Foot01.obj' },
      { id: 'Foot02', label: 'Foot 02', file: 'Nendoroid_B/OBJ/Nendoroid_B_Foot02.obj' },
      { id: 'Foot03', label: 'Foot 03', file: 'Nendoroid_B/OBJ/Nendoroid_B_Foot03.obj' },
      { id: 'Foot04', label: 'Foot 04', file: 'Nendoroid_B/OBJ/Nendoroid_B_Foot04.obj' },
    ],
    extras: [
      { id: 'Head01', label: 'Alt Head 01', file: 'Nendoroid_B/OBJ/Nendoroid_B_Head01.obj' },
    ],
  },
];

export interface CharacterMorphParams {
  // Base
  archetype: CharacterArchetypeId;
  age: number;         // -1 (Youth) .. 0 (Adult) .. +1 (Elder)
  genderBlend: number; // -1 (Feminine) .. 0 (Neutral) .. +1 (Masculine)

  // Body
  height: number;      // 0.75..1.30
  build: number;       // -0.30..0.45
  muscle: number;      // 0.0..0.60
  belly: number;       // -0.15..0.45
  shoulders: number;   // -0.25..0.35
  chestDepth: number;  // -0.20..0.35
  waist: number;       // -0.25..0.30
  hips: number;        // -0.20..0.35
  headScale: number;   // 0.75..1.35
  neckLength: number;  // -0.25..0.30
  armThickness: number;// -0.25..0.35
  legLength: number;   // 0.80..1.25
  legThickness: number;// -0.25..0.35
  postureArch: number; // -0.25..0.25

  // Face
  faceWidth: number;   // -0.25..0.30
  jawWidth: number;    // -0.30..0.35
  chinLength: number;  // -0.25..0.30
  cheekbones: number;  // -0.25..0.35
  noseBridge: number;  // -0.25..0.35
  browRidge: number;   // -0.20..0.35
  foreheadHeight: number; // -0.20..0.30
  earSize: number;     // -0.25..0.40
  expression: ExpressionId;

  // Style
  skinColor: string;
  skinRoughness: number;
  hairStyle: HairStyleId;
  facialHair: FacialHairId;
  hairColor: string;
  outfit: OutfitId;
  outfitColor: string;

  // Pose
  posePreset: PosePresetId;
  armRaise: number;    // -45..85 deg
  headYaw: number;     // -45..45 deg
  headPitch: number;   // -25..25 deg
  torsoTwist: number;  // -35..35 deg
  stanceWidth: number; // -0.15..0.30
  legStride: number;   // -0.35..0.35
}

export const DEFAULT_CHARACTER_PARAMS: CharacterMorphParams = {
  archetype: 'Base_Male_A',
  age: 0,
  genderBlend: 0,
  height: 1.0,
  build: 0.0,
  muscle: 0.0,
  belly: 0.0,
  shoulders: 0.0,
  chestDepth: 0.0,
  waist: 0.0,
  hips: 0.0,
  headScale: 1.0,
  neckLength: 0.0,
  armThickness: 0.0,
  legLength: 1.0,
  legThickness: 0.0,
  postureArch: 0.0,
  faceWidth: 0.0,
  jawWidth: 0.0,
  chinLength: 0.0,
  cheekbones: 0.0,
  noseBridge: 0.0,
  browRidge: 0.0,
  foreheadHeight: 0.0,
  earSize: 0.0,
  expression: 'neutral',
  skinColor: '#d9b59c',
  skinRoughness: 0.56,
  hairStyle: 'short',
  facialHair: 'none',
  hairColor: '#2c221e',
  outfit: 'none',
  outfitColor: '#2563eb',
  posePreset: 'a-pose',
  armRaise: 0,
  headYaw: 0,
  headPitch: 0,
  torsoTwist: 0,
  stanceWidth: 0,
  legStride: 0,
};

export interface CharacterStudioPreset {
  name: string;
  patch: Partial<CharacterMorphParams>;
}

export const CHARACTER_PRESETS: CharacterStudioPreset[] = [
  {
    name: 'Athletic Hero',
    patch: {
      archetype: 'Superhero_Male_A',
      height: 1.08,
      muscle: 0.42,
      shoulders: 0.2,
      waist: -0.14,
      chestDepth: 0.18,
      jawWidth: 0.18,
      hairStyle: 'spiky',
      outfit: 'cape',
      outfitColor: '#dc2626',
      posePreset: 'heroic',
      armRaise: -12,
      stanceWidth: 0.12,
      skinColor: '#d9b59c',
    },
  },
  {
    name: 'Slender Fashion',
    patch: {
      archetype: 'Base_Female_A',
      height: 1.05,
      build: -0.16,
      waist: -0.18,
      hips: 0.12,
      legLength: 1.08,
      cheekbones: 0.2,
      hairStyle: 'long',
      hairColor: '#6b3e26',
      outfit: 'skirt',
      outfitColor: '#7c3aed',
      posePreset: 'relaxed',
      headYaw: 10,
      skinColor: '#e5be9e',
    },
  },
  {
    name: 'Heavy Tank',
    patch: {
      archetype: 'Base_Male_A',
      height: 1.12,
      build: 0.34,
      muscle: 0.35,
      shoulders: 0.26,
      chestDepth: 0.26,
      armThickness: 0.26,
      legThickness: 0.22,
      jawWidth: 0.25,
      hairStyle: 'mohawk',
      facialHair: 'beard',
      outfit: 'pauldrons',
      outfitColor: '#334155',
      posePreset: 'combat',
      stanceWidth: 0.18,
      torsoTwist: 16,
    },
  },
  {
    name: 'Anime Protagonist',
    patch: {
      archetype: 'Anime_Male_A',
      height: 0.98,
      age: -0.45,
      build: -0.08,
      headScale: 1.05,
      hairStyle: 'spiky',
      hairColor: '#2563eb',
      outfit: 'scarf',
      outfitColor: '#ef4444',
      posePreset: 'action',
      torsoTwist: 14,
      headYaw: -12,
      skinColor: '#f3d7c3',
    },
  },
  {
    name: 'Sci-Fi Runner',
    patch: {
      archetype: 'Superhero_Female_A',
      height: 1.03,
      muscle: 0.22,
      hairStyle: 'ponytail',
      hairColor: '#cbd5e1',
      outfit: 'visor',
      outfitColor: '#06b6d4',
      posePreset: 'walk',
      legStride: 0.22,
      armRaise: -18,
      skinColor: '#c49673',
    },
  },
  {
    name: 'Wise Elder',
    patch: {
      archetype: 'Base_Male_A',
      age: 0.85,
      height: 0.94,
      build: 0.08,
      belly: 0.14,
      shoulders: -0.1,
      hairStyle: 'short',
      facialHair: 'beard',
      hairColor: '#cbd5e1',
      headPitch: 8,
      posePreset: 'relaxed',
      skinColor: '#e5be9e',
    },
  },
  {
    name: 'Fantasy Monarch',
    patch: {
      archetype: 'Base_Female_A',
      height: 1.04,
      hairStyle: 'bun',
      hairColor: '#d4a857',
      outfit: 'crown',
      outfitColor: '#eab308',
      posePreset: 'heroic',
      skinColor: '#f3d7c3',
    },
  },
  {
    name: 'Chibi Mascot',
    patch: {
      archetype: 'Nendoroid_A',
      height: 0.98,
      headScale: 1.06,
      hairStyle: 'twintails',
      hairColor: '#ec4899',
      outfit: 'wings',
      outfitColor: '#f8fafc',
      posePreset: 'victory',
      armRaise: 52,
      skinColor: '#f3d7c3',
    },
  },
];

export const POSE_PRESETS: Record<
  PosePresetId,
  {
    label: string;
    armRaise: number;
    headYaw: number;
    headPitch: number;
    torsoTwist: number;
    stanceWidth: number;
    legStride: number;
  }
> = {
  'a-pose': { label: 'A-Pose', armRaise: 0, headYaw: 0, headPitch: 0, torsoTwist: 0, stanceWidth: 0, legStride: 0 },
  't-pose': { label: 'T-Pose (Rig)', armRaise: 36, headYaw: 0, headPitch: 0, torsoTwist: 0, stanceWidth: 0, legStride: 0 },
  relaxed: { label: 'Relaxed Idle', armRaise: -22, headYaw: 8, headPitch: 3, torsoTwist: 6, stanceWidth: 0.04, legStride: 0.04 },
  heroic: { label: 'Heroic Stance', armRaise: -12, headYaw: -6, headPitch: -5, torsoTwist: 10, stanceWidth: 0.14, legStride: 0.06 },
  victory: { label: 'Victory Raise', armRaise: 62, headYaw: 0, headPitch: -10, torsoTwist: 0, stanceWidth: 0.1, legStride: 0 },
  action: { label: 'Action Twist', armRaise: 18, headYaw: -18, headPitch: 6, torsoTwist: 24, stanceWidth: 0.2, legStride: 0.18 },
  combat: { label: 'Combat Ready', armRaise: 26, headYaw: -14, headPitch: 8, torsoTwist: 20, stanceWidth: 0.22, legStride: 0.24 },
  walk: { label: 'Mid-Stride', armRaise: -18, headYaw: 4, headPitch: 2, torsoTwist: -10, stanceWidth: 0.04, legStride: 0.28 },
};

export const SKIN_TONES = [
  { name: 'Porcelain', color: '#f3d7c3' },
  { name: 'Warm Ivory', color: '#e5be9e' },
  { name: 'Sand', color: '#d9b59c' },
  { name: 'Olive', color: '#c49673' },
  { name: 'Caramel', color: '#a5724e' },
  { name: 'Espresso', color: '#6b442b' },
  { name: 'Sculpt Clay', color: '#c4a992' },
  { name: 'Studio Gray', color: '#94a3b8' },
];

export const HAIR_COLORS = [
  { name: 'Obsidian', color: '#1c1917' },
  { name: 'Espresso', color: '#3b2416' },
  { name: 'Chestnut', color: '#6b3e26' },
  { name: 'Blonde', color: '#d4a857' },
  { name: 'Copper', color: '#b84a27' },
  { name: 'Silver', color: '#cbd5e1' },
  { name: 'Cobalt', color: '#2563eb' },
  { name: 'Rose', color: '#ec4899' },
];

const meshCache = new Map<string, EditableMesh>();

function mergeEditableMeshes(meshes: EditableMesh[]): EditableMesh {
  const vertices: Vec3[] = [];
  const faces: number[][] = [];
  for (const m of meshes) {
    const offset = vertices.length;
    for (const v of m.vertices) vertices.push([v[0], v[1], v[2]]);
    for (const f of m.faces) faces.push(f.map((vi) => vi + offset));
  }
  return { vertices, faces };
}

function transformMesh(
  mesh: EditableMesh,
  pos: Vec3,
  scale: Vec3,
  rot: Vec3 = [0, 0, 0]
): EditableMesh {
  const mat = new THREE.Matrix4().compose(
    new THREE.Vector3(...pos),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
    new THREE.Vector3(...scale)
  );
  const tmp = new THREE.Vector3();
  return {
    vertices: mesh.vertices.map(([x, y, z]) => {
      tmp.set(x, y, z).applyMatrix4(mat);
      return [tmp.x, tmp.y, tmp.z] as Vec3;
    }),
    faces: mesh.faces.map((f) => [...f]),
  };
}

function isChibiArchetype(id: CharacterArchetypeId): boolean {
  return id === 'Nendoroid_A' || id === 'Nendoroid_B';
}

function normalizeCharacterMesh(
  mesh: EditableMesh,
  targetHeight: number
): EditableMesh {
  if (mesh.vertices.length === 0) return mesh;
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (const [x, y, z] of mesh.vertices) {
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
    if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
  }
  const h = Math.max(1e-4, maxY - minY);
  const cx = (minX + maxX) * 0.5;
  const cz = (minZ + maxZ) * 0.5;
  const scale = targetHeight / h;

  return {
    vertices: mesh.vertices.map(([x, y, z]) => [
      (x - cx) * scale,
      (y - minY) * scale,
      (z - cz) * scale,
    ]),
    faces: mesh.faces.map((f) => [...f]),
  };
}

export async function loadCharacterAssetMesh(
  relFile: string,
  normalizeHeight?: number
): Promise<EditableMesh> {
  const cacheKey = `${relFile}__${normalizeHeight ?? 'raw'}`;
  const cached = meshCache.get(cacheKey);
  if (cached) return cloneMesh(cached);

  const url = `/character-assets/${relFile.split('/').map(encodeURIComponent).join('/')}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to load ${relFile} (${res.status})`);
  }
  const text = await res.text();
  const loader = new OBJLoader();
  const group = loader.parse(text);

  const parts: EditableMesh[] = [];
  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const m = child as THREE.Mesh;
      parts.push(fromThreeGeometry(m.geometry, 1e-4));
    }
  });

  let merged = mergeEditableMeshes(parts);
  if (normalizeHeight) {
    merged = normalizeCharacterMesh(merged, normalizeHeight);
  }
  meshCache.set(cacheKey, merged);
  return cloneMesh(merged);
}

function band(t: number, center: number, width: number): number {
  const d = (t - center) / width;
  return Math.exp(-d * d);
}

/**
 * Full parametric body, face, expression & pose morpher with clean shoulder/hip isolation
 * and Chibi/Standard proportion awareness.
 */
export function morphCharacterMesh(
  baseMesh: EditableMesh,
  params: CharacterMorphParams
): EditableMesh {
  const mesh = cloneMesh(baseMesh);
  if (mesh.vertices.length === 0) return mesh;

  const chibi = isChibiArchetype(params.archetype);

  let minY = Infinity, maxY = -Infinity;
  for (const v of mesh.vertices) {
    if (v[1] < minY) minY = v[1];
    if (v[1] > maxY) maxY = v[1];
  }
  const h = Math.max(1e-4, maxY - minY);

  // Archetype-accurate anatomical landmarks (normalized 0=feet..1=crown)
  const tHeadStart = chibi ? 0.56 : 0.835;
  const tHeadCenter = chibi ? 0.78 : 0.915;
  const tNeck = chibi ? 0.55 : 0.83;
  const tShoulder = chibi ? 0.49 : 0.785;
  const tLegSplit = chibi ? 0.28 : 0.48;

  const headCenterY = minY + h * tHeadCenter;
  const neckY = minY + h * tNeck;
  const shoulderPivotY = minY + h * tShoulder;
  const shoulderPivotX = h * (chibi ? 0.14 : 0.125);
  const legSplit = minY + h * tLegSplit;

  const effShoulders = params.shoulders + params.genderBlend * 0.14 - Math.max(0, params.age) * 0.08;
  const effHips = params.hips - params.genderBlend * 0.12;
  const effWaist = params.waist + Math.max(0, params.age) * 0.12;
  const effHeadScale = params.headScale + Math.max(0, -params.age) * 0.08;
  const effJaw = params.jawWidth + params.genderBlend * 0.14;
  const elderStoop = Math.max(0, params.age) * 0.055;

  const armRad = (params.armRaise * Math.PI) / 180;
  const headYawRad = (params.headYaw * Math.PI) / 180;
  const headPitchRad = (params.headPitch * Math.PI) / 180;
  const torsoTwistRad = (params.torsoTwist * Math.PI) / 180;

  for (let i = 0; i < mesh.vertices.length; i++) {
    let [x, y, z] = mesh.vertices[i];
    const t = (y - minY) / h;
    const absX = Math.abs(x);

    // Clean diagonal arm boundary that stays well outside hips/ribcage
    const armMinX = chibi
      ? h * (0.14 + Math.max(0, 0.50 - t) * 0.35)
      : h * (0.135 + Math.max(0, 0.78 - t) * 0.52);
    const isArm = !chibi
      ? absX > armMinX && t > 0.43 && t < 0.85
      : absX > armMinX && t > 0.26 && t < 0.54;
    const torsoCoreMask = Math.exp(-((x / (h * 0.17)) ** 2));

    // --- 1. BODY PROPORTIONS ---
    const bodyWeightMask = 1 - Math.max(0, Math.min(1, (t - tHeadStart) / 0.08)) * 0.75;
    const buildScale = 1 + params.build * 0.52 * bodyWeightMask;
    x *= buildScale;
    z *= buildScale;

    // Muscle tone
    if (Math.abs(params.muscle) > 0.001) {
      const upperM = band(t, tShoulder - 0.02, 0.09) + band(t, tLegSplit * 0.72, 0.11) * 0.6;
      const waistTight = band(t, tLegSplit + 0.12, 0.07) * torsoCoreMask;
      const mScale = 1 + params.muscle * 0.36 * upperM - params.muscle * 0.12 * waistTight;
      x *= mScale;
      z *= mScale;
    }

    // Belly roundness (front midsection)
    if (Math.abs(params.belly) > 0.001 && z > 0) {
      const bellyW = band(t, tLegSplit + 0.10, 0.075) * torsoCoreMask;
      z += params.belly * h * 0.085 * bellyW;
      x *= 1 + params.belly * 0.22 * bellyW;
    }

    // Shoulders
    const shoulderW = band(t, tShoulder, 0.085);
    x *= 1 + effShoulders * 0.65 * shoulderW;
    z *= 1 + effShoulders * 0.22 * shoulderW;

    // Chest depth
    const chestW = band(t, tShoulder - 0.06, 0.075) * torsoCoreMask;
    z *= 1 + params.chestDepth * 0.62 * chestW;

    // Waist
    const waistW = band(t, tLegSplit + 0.13, 0.07) * torsoCoreMask;
    x *= 1 + effWaist * 0.62 * waistW;
    z *= 1 + effWaist * 0.62 * waistW;

    // Hips
    const hipW = band(t, tLegSplit + 0.02, 0.075) * torsoCoreMask;
    x *= 1 + effHips * 0.62 * hipW;
    z *= 1 + effHips * 0.42 * hipW;

    // Arm thickness
    if (isArm && Math.abs(params.armThickness) > 0.001) {
      const armW = Math.min(1, (absX - armMinX) / (h * 0.07));
      z *= 1 + params.armThickness * 0.52 * armW;
      y = shoulderPivotY + (y - shoulderPivotY) * (1 + params.armThickness * 0.1 * armW);
    }

    // Leg thickness
    if (t < tLegSplit && Math.abs(params.legThickness) > 0.001) {
      const legW = 1 - Math.max(0, (t - (tLegSplit - 0.1)) / 0.1);
      const legCenter = x >= 0 ? h * 0.055 : -h * 0.055;
      x = legCenter + (x - legCenter) * (1 + params.legThickness * 0.52 * legW);
      z *= 1 + params.legThickness * 0.52 * legW;
    }

    // Neck length
    if (t > tNeck - 0.02 && Math.abs(params.neckLength) > 0.001) {
      const neckW = Math.min(1, (t - (tNeck - 0.02)) / 0.05);
      y += params.neckLength * h * 0.045 * neckW;
    }

    // Posture spine arch (S-curve along torso)
    if (Math.abs(params.postureArch) > 0.001 && t > tLegSplit && t < tHeadStart) {
      const archW = band(t, (tLegSplit + tShoulder) * 0.5, 0.14);
      z += params.postureArch * h * 0.06 * archW;
    }

    // --- 2. FACIAL SCULPTING & EXPRESSIONS ---
    const headMask = Math.max(0, Math.min(1, (t - tHeadStart) / 0.045));
    if (headMask > 0.001) {
      const headRel = (t - tHeadStart) / Math.max(0.05, 1 - tHeadStart); // 0=chin..1=crown

      x *= 1 + params.faceWidth * 0.36 * headMask;

      // Jaw width (lower third of head)
      const jawW = band(headRel, 0.24, 0.16);
      x *= 1 + effJaw * 0.4 * jawW;

      // Forehead / cranium height
      if (headRel > 0.65 && Math.abs(params.foreheadHeight) > 0.001) {
        const fhW = Math.min(1, (headRel - 0.65) / 0.25);
        y += params.foreheadHeight * h * 0.035 * fhW;
      }

      // Ear size (sides of mid-head)
      if (Math.abs(params.earSize) > 0.001) {
        const earW = band(headRel, 0.46, 0.12) * Math.max(0, Math.min(1, (absX - h * 0.055) / (h * 0.025)));
        x *= 1 + params.earSize * 0.35 * earW;
        y += params.earSize * h * 0.008 * earW;
      }

      if (z > 0) {
        const chinW = band(headRel, 0.12, 0.12) * Math.exp(-((x / (h * 0.04)) ** 2));
        y -= params.chinLength * h * 0.025 * chinW;
        z += params.chinLength * h * 0.022 * chinW;

        const cheekW = band(headRel, 0.44, 0.13) * Math.min(1, absX / (h * 0.03));
        x *= 1 + params.cheekbones * 0.26 * cheekW;
        z += params.cheekbones * h * 0.018 * cheekW;

        const noseW = band(headRel, 0.48, 0.11) * Math.exp(-((x / (h * 0.018)) ** 2));
        z += params.noseBridge * h * 0.03 * noseW;

        const browW = band(headRel, 0.62, 0.10) * Math.exp(-((x / (h * 0.05)) ** 2));
        z += params.browRidge * h * 0.024 * browW;

        // 6 Facial Expressions
        if (params.expression === 'smile') {
          const mouthCorner = band(headRel, 0.28, 0.09) * Math.min(1, absX / (h * 0.02));
          y += h * 0.013 * mouthCorner;
          z -= h * 0.006 * mouthCorner;
          x *= 1 + 0.06 * mouthCorner;
        } else if (params.expression === 'stern') {
          const innerBrow = band(headRel, 0.60, 0.09) * Math.exp(-((x / (h * 0.025)) ** 2));
          y -= h * 0.011 * innerBrow;
          z += h * 0.01 * innerBrow;
        } else if (params.expression === 'angry') {
          const innerBrow = band(headRel, 0.60, 0.09) * Math.exp(-((x / (h * 0.028)) ** 2));
          const mouthFrown = band(headRel, 0.27, 0.09) * Math.min(1, absX / (h * 0.02));
          y -= h * 0.016 * innerBrow + h * 0.009 * mouthFrown;
          z += h * 0.014 * innerBrow;
        } else if (params.expression === 'sad') {
          const outerBrow = band(headRel, 0.61, 0.09) * Math.min(1, absX / (h * 0.03));
          const mouthFrown = band(headRel, 0.27, 0.09) * Math.min(1, absX / (h * 0.02));
          y -= h * 0.01 * outerBrow + h * 0.012 * mouthFrown;
        } else if (params.expression === 'surprised') {
          const browUp = band(headRel, 0.64, 0.10) * Math.exp(-((x / (h * 0.05)) ** 2));
          const jawDrop = band(headRel, 0.18, 0.12) * Math.exp(-((x / (h * 0.035)) ** 2));
          y += h * 0.014 * browUp - h * 0.016 * jawDrop;
        }
      }

      const hs = 1 + (effHeadScale - 1) * headMask;
      x *= hs;
      z *= hs;
      y = headCenterY + (y - headCenterY) * hs;
    }

    // --- 3. LEG LENGTH & OVERALL HEIGHT ---
    if (y < legSplit) {
      y = minY + (y - minY) * params.legLength;
    } else {
      y = y + (legSplit - minY) * (params.legLength - 1);
    }
    y = minY + (y - minY) * params.height;

    // --- 4. POSE SKINNING ---
    // Stance width & Walk stride on legs
    if (t < tLegSplit) {
      const s = (tLegSplit - t) / tLegSplit;
      const side = x >= 0 ? 1 : -1;
      if (Math.abs(params.stanceWidth) > 0.001) {
        x += side * params.stanceWidth * h * 0.35 * s;
      }
      if (Math.abs(params.legStride) > 0.001) {
        z += side * params.legStride * h * 0.42 * s;
        y += Math.abs(params.legStride) * h * 0.04 * s;
      }
    }

    // Clean arm raise/lower (strictly inside diagonal arm mask!)
    if (Math.abs(armRad) > 0.002 && isArm) {
      const side = x >= 0 ? 1 : -1;
      const armW = Math.min(1, (absX - armMinX) / (h * 0.065));
      const ang = armRad * armW * side;
      const px = side * shoulderPivotX;
      const py = shoulderPivotY * params.height;
      const rx = x - px;
      const ry = y - py;
      const c = Math.cos(ang);
      const s = Math.sin(ang);
      x = px + rx * c - ry * s;
      y = py + rx * s + ry * c;
    }

    // Torso twist above waist
    if (Math.abs(torsoTwistRad) > 0.002 && t > tLegSplit + 0.04) {
      const tw = Math.min(1, (t - (tLegSplit + 0.04)) / 0.26);
      const ang = torsoTwistRad * tw;
      const c = Math.cos(ang);
      const s = Math.sin(ang);
      const nx = x * c - z * s;
      const nz = x * s + z * c;
      x = nx;
      z = nz;
    }

    // Elder stoop
    if (elderStoop > 0.001 && t > tLegSplit + 0.1) {
      const sw = (t - (tLegSplit + 0.1)) / (1 - (tLegSplit + 0.1));
      z += elderStoop * h * sw * sw;
    }

    // Head yaw & pitch around neck pivot
    if (headMask > 0.001 && (Math.abs(headYawRad) > 0.002 || Math.abs(headPitchRad) > 0.002)) {
      const ny = neckY * params.height;
      let rx = x;
      let ry = y - ny;
      let rz = z;
      if (Math.abs(headPitchRad) > 0.002) {
        const a = headPitchRad * headMask;
        const c = Math.cos(a), s = Math.sin(a);
        const nry = ry * c - rz * s;
        const nrz = ry * s + rz * c;
        ry = nry; rz = nrz;
      }
      if (Math.abs(headYawRad) > 0.002) {
        const a = headYawRad * headMask;
        const c = Math.cos(a), s = Math.sin(a);
        const nrx = rx * c + rz * s;
        const nrz = -rx * s + rz * c;
        rx = nrx; rz = nrz;
      }
      x = rx;
      y = ny + ry;
      z = rz;
    }

    mesh.vertices[i] = [x, y, z];
  }

  return mesh;
}

/**
 * Archetype-aware character measurements so Hair, Facial Hair & Outfits fit accurately
 * on Realistic, Anime, Superhero, AND Chibi/Nendoroid characters — and follow head/torso poses!
 */
function measureCharacter(mesh: EditableMesh, params: CharacterMorphParams) {
  const chibi = isChibiArchetype(params.archetype);
  let minY = Infinity, maxY = -Infinity;
  for (const [, y] of mesh.vertices) {
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const h = Math.max(0.5, maxY - minY);
  const headCenterY = minY + h * (chibi ? 0.77 : 0.915);
  const neckY = minY + h * (chibi ? 0.55 : 0.83);
  const headR = h * (chibi ? 0.205 : 0.073) * params.headScale;
  const elderZ = Math.max(0, params.age) * 0.055 * h;

  // Apply head yaw/pitch & torso twist to any head-attached accessory
  const applyHeadPose = (m: EditableMesh): EditableMesh => {
    const yaw = ((params.headYaw + params.torsoTwist) * Math.PI) / 180;
    const pitch = (params.headPitch * Math.PI) / 180;
    const out = cloneMesh(m);
    for (let i = 0; i < out.vertices.length; i++) {
      let [x, y, z] = out.vertices[i];
      let ry = y - neckY;
      let rz = z;
      if (Math.abs(pitch) > 0.001) {
        const c = Math.cos(pitch), s = Math.sin(pitch);
        const nry = ry * c - rz * s;
        const nrz = ry * s + rz * c;
        ry = nry; rz = nrz;
      }
      if (Math.abs(yaw) > 0.001) {
        const c = Math.cos(yaw), s = Math.sin(yaw);
        const nx = x * c + rz * s;
        const nrz = -x * s + rz * c;
        x = nx; rz = nrz;
      }
      out.vertices[i] = [x, neckY + ry, rz + elderZ];
    }
    return out;
  };

  const applyTorsoPose = (m: EditableMesh): EditableMesh => {
    const twist = (params.torsoTwist * Math.PI) / 180;
    const out = cloneMesh(m);
    for (let i = 0; i < out.vertices.length; i++) {
      let [x, y, z] = out.vertices[i];
      if (Math.abs(twist) > 0.001) {
        const c = Math.cos(twist), s = Math.sin(twist);
        const nx = x * c - z * s;
        const nz = x * s + z * c;
        x = nx; z = nz;
      }
      out.vertices[i] = [x, y, z + elderZ * 0.55];
    }
    return out;
  };

  return { chibi, minY, maxY, h, headY: headCenterY, neckY, headR, applyHeadPose, applyTorsoPose };
}

/**
 * Build fitted 3D Hairstyle + Facial Hair mesh (12 hairstyles + 3 facial hair styles).
 */
export function buildProceduralHairMesh(
  characterMesh: EditableMesh,
  params: CharacterMorphParams
): EditableMesh | null {
  const { hairStyle, facialHair } = params;
  if (hairStyle === 'none' && facialHair === 'none') return null;
  const { headY, headR, applyHeadPose } = measureCharacter(characterMesh, params);
  const parts: EditableMesh[] = [];

  if (hairStyle === 'short') {
    parts.push(
      transformMesh(createSphere(1, 16, 12), [0, headY + headR * 0.22, -headR * 0.14], [
        headR * 1.12,
        headR * 0.92,
        headR * 1.18,
      ])
    );
  } else if (hairStyle === 'sidepart') {
    parts.push(
      transformMesh(createSphere(1, 16, 12), [0, headY + headR * 0.24, -headR * 0.12], [
        headR * 1.14,
        headR * 0.94,
        headR * 1.18,
      ]),
      transformMesh(createSphere(1, 12, 8), [headR * 0.35, headY + headR * 0.65, headR * 0.55], [
        headR * 0.72,
        headR * 0.34,
        headR * 0.55,
      ], [0.2, 0, -0.3])
    );
  } else if (hairStyle === 'afro') {
    parts.push(
      transformMesh(createSphere(1, 18, 14), [0, headY + headR * 0.35, -headR * 0.12], [
        headR * 1.72,
        headR * 1.62,
        headR * 1.70,
      ])
    );
  } else if (hairStyle === 'curly') {
    const offsets: [Vec3, number][] = [
      [[0, headY + headR * 0.45, -headR * 0.1], 1.15],
      [[-headR * 0.78, headY + headR * 0.35, 0.0], 0.68],
      [[headR * 0.78, headY + headR * 0.35, 0.0], 0.68],
      [[-headR * 0.65, headY - headR * 0.2, -headR * 0.5], 0.62],
      [[headR * 0.65, headY - headR * 0.2, -headR * 0.5], 0.62],
      [[0, headY + headR * 0.15, -headR * 0.85], 0.78],
      [[0, headY + headR * 0.72, headR * 0.35], 0.58],
    ];
    for (const [p, s] of offsets) {
      parts.push(transformMesh(createSphere(1, 12, 9), p, [headR * s, headR * s, headR * s]));
    }
  } else if (hairStyle === 'bob') {
    parts.push(
      transformMesh(createSphere(1, 16, 12), [0, headY + headR * 0.2, -headR * 0.12], [
        headR * 1.24,
        headR * 1.05,
        headR * 1.24,
      ]),
      transformMesh(createCylinder(1, 1.4, 14), [-headR * 0.85, headY - headR * 0.45, -headR * 0.05], [
        headR * 0.44,
        headR * 1.05,
        headR * 0.72,
      ]),
      transformMesh(createCylinder(1, 1.4, 14), [headR * 0.85, headY - headR * 0.45, -headR * 0.05], [
        headR * 0.44,
        headR * 1.05,
        headR * 0.72,
      ]),
      transformMesh(createCylinder(1, 1.5, 14), [0, headY - headR * 0.45, -headR * 0.72], [
        headR * 1.12,
        headR * 1.1,
        headR * 0.55,
      ])
    );
  } else if (hairStyle === 'long') {
    parts.push(
      transformMesh(createSphere(1, 16, 12), [0, headY + headR * 0.22, -headR * 0.14], [
        headR * 1.22,
        headR * 1.02,
        headR * 1.25,
      ]),
      transformMesh(createCylinder(1, 2.5, 14), [0, headY - headR * 1.3, -headR * 0.78], [
        headR * 1.22,
        headR * 1.18,
        headR * 0.5,
      ]),
      transformMesh(createCylinder(1, 1.9, 12), [-headR * 0.88, headY - headR * 0.88, -headR * 0.2], [
        headR * 0.4,
        headR * 1.02,
        headR * 0.6,
      ]),
      transformMesh(createCylinder(1, 1.9, 12), [headR * 0.88, headY - headR * 0.88, -headR * 0.2], [
        headR * 0.4,
        headR * 1.02,
        headR * 0.6,
      ])
    );
  } else if (hairStyle === 'ponytail') {
    parts.push(
      transformMesh(createSphere(1, 16, 12), [0, headY + headR * 0.2, -headR * 0.12], [
        headR * 1.14,
        headR * 0.96,
        headR * 1.18,
      ]),
      transformMesh(createTorus(0.55, 0.18, 12, 8), [0, headY + headR * 0.1, -headR * 1.16], [
        headR * 0.52,
        headR * 0.52,
        headR * 0.52,
      ], [Math.PI / 2, 0, 0]),
      transformMesh(createSphere(1, 12, 10), [0, headY - headR * 0.72, -headR * 1.52], [
        headR * 0.5,
        headR * 1.32,
        headR * 0.52,
      ], [0.24, 0, 0])
    );
  } else if (hairStyle === 'twintails') {
    parts.push(
      transformMesh(createSphere(1, 16, 12), [0, headY + headR * 0.2, -headR * 0.1], [
        headR * 1.18,
        headR * 0.98,
        headR * 1.18,
      ]),
      transformMesh(createSphere(1, 12, 10), [-headR * 1.38, headY - headR * 0.55, -headR * 0.25], [
        headR * 0.46,
        headR * 1.35,
        headR * 0.46,
      ], [0, 0, -0.22]),
      transformMesh(createSphere(1, 12, 10), [headR * 1.38, headY - headR * 0.55, -headR * 0.25], [
        headR * 0.46,
        headR * 1.35,
        headR * 0.46,
      ], [0, 0, 0.22])
    );
  } else if (hairStyle === 'bun') {
    parts.push(
      transformMesh(createSphere(1, 16, 12), [0, headY + headR * 0.2, -headR * 0.12], [
        headR * 1.14,
        headR * 0.94,
        headR * 1.16,
      ]),
      transformMesh(createSphere(1, 14, 10), [0, headY + headR * 1.15, -headR * 0.45], [
        headR * 0.58,
        headR * 0.52,
        headR * 0.58,
      ])
    );
  } else if (hairStyle === 'mohawk') {
    for (let i = 0; i < 6; i++) {
      const a = -0.55 + i * 0.30;
      parts.push(
        transformMesh(
          createCone(0.65, 1.3, 8),
          [0, headY + Math.cos(a) * headR * 1.28, -Math.sin(a) * headR * 1.25 - headR * 0.08],
          [headR * 0.38, headR * 0.95, headR * 0.55],
          [-a, 0, 0]
        )
      );
    }
  } else if (hairStyle === 'spiky') {
    parts.push(
      transformMesh(createSphere(1, 14, 10), [0, headY + headR * 0.2, -headR * 0.1], [
        headR * 1.14,
        headR * 0.92,
        headR * 1.16,
      ])
    );
    const spikes: [Vec3, Vec3][] = [
      [[0, headY + headR * 1.25, headR * 0.3], [0.35, 0, 0]],
      [[-headR * 0.62, headY + headR * 1.05, headR * 0.22], [0.22, 0, 0.55]],
      [[headR * 0.62, headY + headR * 1.05, headR * 0.22], [0.22, 0, -0.55]],
      [[0, headY + headR * 1.28, -headR * 0.28], [-0.3, 0, 0]],
      [[-headR * 0.85, headY + headR * 0.65, -headR * 0.38], [-0.2, 0, 0.85]],
      [[headR * 0.85, headY + headR * 0.65, -headR * 0.38], [-0.2, 0, -0.85]],
      [[0, headY + headR * 0.72, headR * 0.82], [0.95, 0, 0]],
    ];
    for (const [p, r] of spikes) {
      parts.push(
        transformMesh(createCone(0.65, 1.25, 8), p, [headR * 0.42, headR * 0.82, headR * 0.42], r)
      );
    }
  }

  // Facial Hair
  if (facialHair === 'mustache') {
    parts.push(
      transformMesh(createSphere(1, 10, 8), [0, headY - headR * 0.36, headR * 0.96], [
        headR * 0.46,
        headR * 0.14,
        headR * 0.16,
      ])
    );
  } else if (facialHair === 'goatee') {
    parts.push(
      transformMesh(createSphere(1, 10, 8), [0, headY - headR * 0.66, headR * 0.82], [
        headR * 0.36,
        headR * 0.34,
        headR * 0.28,
      ]),
      transformMesh(createSphere(1, 10, 8), [0, headY - headR * 0.36, headR * 0.94], [
        headR * 0.38,
        headR * 0.12,
        headR * 0.15,
      ])
    );
  } else if (facialHair === 'beard') {
    parts.push(
      transformMesh(createSphere(1, 14, 10), [0, headY - headR * 0.62, headR * 0.48], [
        headR * 0.84,
        headR * 0.56,
        headR * 0.74,
      ])
    );
  }

  return applyHeadPose(mergeEditableMeshes(parts));
}

/**
 * Build fitted 3D Outfit / Clothing / Gear mesh (12 options, pose-synced!).
 */
export function buildProceduralOutfitMesh(
  characterMesh: EditableMesh,
  params: CharacterMorphParams
): EditableMesh | null {
  const { outfit } = params;
  if (outfit === 'none') return null;
  const { chibi, minY, h, headY, headR, applyHeadPose, applyTorsoPose } =
    measureCharacter(characterMesh, params);
  const parts: EditableMesh[] = [];

  const tShoulder = chibi ? 0.50 : 0.785;
  const tWaist = chibi ? 0.34 : 0.565;
  const tChest = chibi ? 0.42 : 0.68;

  if (outfit === 'visor') {
    parts.push(
      transformMesh(createCube(1), [0, headY + headR * 0.04, headR * 0.9], [
        headR * 1.75,
        headR * 0.42,
        headR * 0.34,
      ])
    );
    return applyHeadPose(mergeEditableMeshes(parts));
  }

  if (outfit === 'crown') {
    parts.push(
      transformMesh(createTorus(0.95, 0.14, 18, 8), [0, headY + headR * 0.86, 0], [
        headR * 0.95,
        headR * 0.95,
        headR * 0.95,
      ])
    );
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      parts.push(
        transformMesh(
          createCone(0.45, 1.0, 6),
          [Math.cos(a) * headR * 0.88, headY + headR * 1.15, Math.sin(a) * headR * 0.88],
          [headR * 0.28, headR * 0.52, headR * 0.28]
        )
      );
    }
    return applyHeadPose(mergeEditableMeshes(parts));
  }

  if (outfit === 'cape') {
    const cape = createPlane(1, 6);
    for (const v of cape.vertices) {
      const t = v[2] + 0.5;
      const width = h * (0.24 + t * 0.24);
      const y = minY + h * (tShoulder - t * (chibi ? 0.42 : 0.66));
      const z = -h * (0.075 + t * 0.14 + Math.sin(v[0] * Math.PI * 3) * 0.018 * t);
      v[0] = v[0] * width;
      v[1] = y;
      v[2] = z;
    }
    parts.push(cape);
  } else if (outfit === 'pauldrons') {
    parts.push(
      transformMesh(createSphere(1, 12, 8), [-h * 0.145, minY + h * tShoulder, 0], [
        h * 0.085,
        h * 0.068,
        h * 0.082,
      ], [0, 0, 0.25]),
      transformMesh(createSphere(1, 12, 8), [h * 0.145, minY + h * tShoulder, 0], [
        h * 0.085,
        h * 0.068,
        h * 0.082,
      ], [0, 0, -0.25])
    );
  } else if (outfit === 'belt') {
    parts.push(
      transformMesh(createTorus(1, 0.22, 20, 10), [0, minY + h * tWaist, 0], [
        h * 0.098,
        h * 0.09,
        h * 0.074,
      ]),
      transformMesh(createCube(1), [0, minY + h * tWaist, h * 0.09], [
        h * 0.055,
        h * 0.045,
        h * 0.025,
      ])
    );
  } else if (outfit === 'scarf') {
    parts.push(
      transformMesh(createTorus(1, 0.28, 18, 10), [0, minY + h * (tShoulder + 0.03), 0], [
        h * (chibi ? 0.12 : 0.075),
        h * (chibi ? 0.10 : 0.075),
        h * (chibi ? 0.12 : 0.075),
      ]),
      transformMesh(createCube(1), [h * 0.04, minY + h * (tShoulder - 0.08), h * 0.085], [
        h * 0.055,
        h * 0.18,
        h * 0.02,
      ], [0.1, 0, -0.12])
    );
  } else if (outfit === 'backpack') {
    parts.push(
      transformMesh(createCube(1), [0, minY + h * tChest, -h * 0.13], [
        h * 0.18,
        h * 0.22,
        h * 0.11,
      ]),
      transformMesh(createCube(1), [0, minY + h * (tChest - 0.04), -h * 0.195], [
        h * 0.13,
        h * 0.11,
        h * 0.045,
      ])
    );
  } else if (outfit === 'wings') {
    const makeWing = (side: 1 | -1) =>
      transformMesh(
        createPlane(1, 3),
        [side * h * 0.28, minY + h * (tShoulder - 0.04), -h * 0.12],
        [h * 0.44, 1, h * 0.24],
        [Math.PI / 2, side * 0.32, side * -0.25]
      );
    parts.push(makeWing(1), makeWing(-1));
  } else if (outfit === 'tshirt' || outfit === 'jacket') {
    const bulk = outfit === 'jacket' ? 1.12 : 1.0;
    parts.push(
      transformMesh(createCylinder(1, 1.0, 16), [0, minY + h * tChest, 0], [
        h * 0.114 * bulk,
        h * (chibi ? 0.18 : 0.23),
        h * 0.08 * bulk,
      ]),
      transformMesh(createCylinder(1, 1.0, 12), [-h * 0.145, minY + h * (tChest + 0.05), 0], [
        h * 0.045 * bulk,
        h * (outfit === 'jacket' ? 0.20 : 0.12),
        h * 0.045 * bulk,
      ], [0, 0, 0.65]),
      transformMesh(createCylinder(1, 1.0, 12), [h * 0.145, minY + h * (tChest + 0.05), 0], [
        h * 0.045 * bulk,
        h * (outfit === 'jacket' ? 0.20 : 0.12),
        h * 0.045 * bulk,
      ], [0, 0, -0.65])
    );
  } else if (outfit === 'skirt') {
    parts.push(
      transformMesh(createCone(1.0, 1.0, 20), [0, minY + h * (tWaist - 0.11), 0], [
        h * 0.17,
        h * 0.25,
        h * 0.15,
      ])
    );
  } else if (outfit === 'pants') {
    const legH = h * (chibi ? 0.26 : 0.45);
    const legY = minY + legH * 0.54;
    parts.push(
      transformMesh(createCylinder(1, 1.0, 14), [-h * 0.06, legY, 0], [h * 0.058, legH, h * 0.062]),
      transformMesh(createCylinder(1, 1.0, 14), [h * 0.06, legY, 0], [h * 0.058, legH, h * 0.062])
    );
  }

  return applyTorsoPose(mergeEditableMeshes(parts));
}

export function generateRandomCharacterParams(): CharacterMorphParams {
  const archetypes: CharacterArchetypeId[] = [
    'Base_Male_A',
    'Base_Female_A',
    'Anime_Male_A',
    'Anime_Female_A',
    'Superhero_Male_A',
    'Superhero_Female_A',
    'Nendoroid_A',
    'Nendoroid_B',
  ];
  const hairs: HairStyleId[] = [
    'short', 'sidepart', 'spiky', 'bob', 'long', 'ponytail', 'twintails', 'bun', 'mohawk', 'curly', 'afro',
  ];
  const outfits: OutfitId[] = [
    'none', 'tshirt', 'jacket', 'skirt', 'cape', 'pauldrons', 'visor', 'belt', 'scarf', 'backpack', 'crown', 'wings',
  ];
  const poses: PosePresetId[] = ['a-pose', 'relaxed', 'heroic', 'action', 'combat', 'walk'];
  const exprs: ExpressionId[] = ['neutral', 'smile', 'stern', 'surprised', 'angry', 'sad'];
  const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
  const rand = (min: number, max: number) =>
    Number((min + Math.random() * (max - min)).toFixed(2));

  const poseId = pick(poses);
  const p = POSE_PRESETS[poseId];

  return {
    ...DEFAULT_CHARACTER_PARAMS,
    archetype: pick(archetypes),
    age: rand(-0.4, 0.5),
    genderBlend: rand(-0.3, 0.3),
    height: rand(0.88, 1.15),
    build: rand(-0.18, 0.25),
    muscle: rand(0, 0.35),
    belly: rand(0, 0.15),
    shoulders: rand(-0.14, 0.22),
    chestDepth: rand(-0.1, 0.18),
    waist: rand(-0.15, 0.14),
    hips: rand(-0.12, 0.2),
    headScale: rand(0.92, 1.12),
    legLength: rand(0.92, 1.12),
    faceWidth: rand(-0.14, 0.16),
    jawWidth: rand(-0.15, 0.2),
    cheekbones: rand(-0.1, 0.2),
    noseBridge: rand(-0.12, 0.2),
    expression: pick(exprs),
    skinColor: pick(SKIN_TONES.slice(0, 6)).color,
    hairStyle: pick(hairs),
    facialHair: Math.random() < 0.25 ? pick(['mustache', 'goatee', 'beard'] as FacialHairId[]) : 'none',
    hairColor: pick(HAIR_COLORS).color,
    outfit: pick(outfits),
    outfitColor: pick(['#2563eb', '#dc2626', '#16a34a', '#7c3aed', '#1e293b', '#d97706']),
    posePreset: poseId,
    armRaise: p.armRaise,
    headYaw: p.headYaw,
    headPitch: p.headPitch,
    torsoTwist: p.torsoTwist,
    stanceWidth: p.stanceWidth,
    legStride: p.legStride,
  };
}
