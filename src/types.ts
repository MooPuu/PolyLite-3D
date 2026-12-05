export type Vec3 = [number, number, number];

export interface EditableMesh {
  vertices: Vec3[];
  faces: number[][]; // polygons: triangles, quads, or n-gons
  vertexColors?: Vec3[]; // optional RGB (0..1) per vertex for 3D Texture Paint
}

export type PrimitiveType =
  | 'cube'
  | 'sphere'
  | 'cylinder'
  | 'cone'
  | 'torus'
  | 'plane'
  | 'grid'
  | 'pyramid'
  | 'icosphere'
  | 'capsule'
  | 'tube'
  | 'gear';

export type EditorMode = 'object' | 'edit' | 'sculpt' | 'texture' | 'character';
export type SculptBrush =
  | 'draw'
  | 'clay'
  | 'inflate'
  | 'blob'
  | 'crease'
  | 'smooth'
  | 'grab'
  | 'pinch'
  | 'flatten'
  | 'twist';
export type BrushFalloff = 'smooth' | 'sharp' | 'constant';

export interface SculptSettings {
  brush: SculptBrush;
  radius: number;
  strength: number;
  invert: boolean;
  symmetryX: boolean;
  symmetryY: boolean;
  symmetryZ: boolean;
  radialSymmetry: number; // 1, 4, 6, 8
  falloff: BrushFalloff;
}

export type ProceduralTextureType =
  | 'none'
  | 'checker'
  | 'brick'
  | 'wood'
  | 'marble'
  | 'metal'
  | 'carbon'
  | 'hex'
  | 'noise'
  | 'fabric';

export interface TexturePaintSettings {
  enabled: boolean;
  color: string;
  radius: number;
  strength: number;
  symmetryX: boolean;
}
export type SubObjectMode = 'vertex' | 'edge' | 'face';
export type TransformTool = 'translate' | 'rotate' | 'scale';
export type TransformSpace = 'world' | 'local';
export type ShadingMode = 'solid' | 'wireframe' | 'solid-wire' | 'clay' | 'xray';
export type LightingPreset = 'studio' | 'daylight' | 'dramatic';
export type ThemeMode = 'light' | 'dark';
export type Axis = 'x' | 'y' | 'z';

export type CameraPreset =
  | 'perspective'
  | 'front'
  | 'back'
  | 'right'
  | 'left'
  | 'top'
  | 'bottom'
  | 'focus';

export interface MaterialSettings {
  color: string;
  metalness: number;
  roughness: number;
  opacity: number;
  emissive: string;
  emissiveIntensity: number;
  flatShading: boolean;
  textureType?: ProceduralTextureType;
  textureSecondaryColor?: string;
  textureRepeat?: number;
  textureRotation?: number; // degrees
  bumpScale?: number;
  customTextureUrl?: string;
}

export interface SubdivModifier {
  id: string;
  type: 'subdiv';
  enabled: boolean;
  levels: number; // 1..3
}

export interface MirrorModifier {
  id: string;
  type: 'mirror';
  enabled: boolean;
  axis: Axis;
  offset: number;
}

export interface BevelModifier {
  id: string;
  type: 'bevel';
  enabled: boolean;
  amount: number; // 0.02..0.45
}

export interface SolidifyModifier {
  id: string;
  type: 'solidify';
  enabled: boolean;
  thickness: number;
}

export interface ArrayModifier {
  id: string;
  type: 'array';
  enabled: boolean;
  count: number;
  offset: Vec3;
}

export interface TwistModifier {
  id: string;
  type: 'twist';
  enabled: boolean;
  axis: Axis;
  angle: number; // degrees
}

export interface BendModifier {
  id: string;
  type: 'bend';
  enabled: boolean;
  axis: Axis;
  angle: number; // degrees
}

export interface TaperModifier {
  id: string;
  type: 'taper';
  enabled: boolean;
  axis: Axis;
  amount: number; // -1..2
}

export interface WaveModifier {
  id: string;
  type: 'wave';
  enabled: boolean;
  axis: Axis;
  amplitude: number;
  frequency: number;
}

export interface SpherizeModifier {
  id: string;
  type: 'spherize';
  enabled: boolean;
  factor: number; // 0..1
}

export interface DisplaceModifier {
  id: string;
  type: 'displace';
  enabled: boolean;
  strength: number;
  scale: number;
}

export interface WireframeModifier {
  id: string;
  type: 'wireframe';
  enabled: boolean;
  thickness: number;
}

export type Modifier =
  | SubdivModifier
  | MirrorModifier
  | BevelModifier
  | SolidifyModifier
  | ArrayModifier
  | TwistModifier
  | BendModifier
  | TaperModifier
  | WaveModifier
  | SpherizeModifier
  | DisplaceModifier
  | WireframeModifier;

export type ModifierType = Modifier['type'];

export interface SceneObject {
  id: string;
  name: string;
  visible: boolean;
  position: Vec3;
  rotation: Vec3; // Euler radians
  scale: Vec3;
  mesh: EditableMesh;
  material: MaterialSettings;
  modifiers: Modifier[];
}

export interface SubObjectSelection {
  vertices: number[];
  edges: number[];
  faces: number[];
}

export interface ProjectData {
  version: number;
  name: string;
  objects: SceneObject[];
  lighting: LightingPreset;
}
