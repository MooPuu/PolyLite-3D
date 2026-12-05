import React, { useState } from 'react';
import {
  CubeIcon as Box,
  EditModeIcon as Layers,
  VertexIcon as CircleDot,
  EdgeIcon as Slash,
  FaceIcon as Square,
  ExtrudeIcon as ArrowUpFromLine,
  ExtrudeTaperIcon,
  IntrudeIcon,
  InsetIcon as Minimize2,
  SubdivideIcon as Grid,
  SmoothSubdivIcon,
  LoopCutIcon as Scissors,
  RipIcon,
  SmoothIcon as Sparkles,
  MergeIcon as Merge,
  FlipNormalsIcon as FlipVertical2,
  TrashIcon as Trash2,
  CopyIcon as Copy,
  SelectAllIcon as CheckSquare,
  SelectNoneIcon as XSquare,
  BevelIcon as Spline,
  InvertSelIcon as Shuffle,
  JoinIcon as Combine,
  OriginIcon as Crosshair,
  DropFloorIcon as ArrowDownToLine,
  EyeOffIcon as EyeOff,
  EyeIcon as Eye,
  MaterialIcon as Sun,
  CheckIcon as Check,
  GrowSelIcon as Maximize,
  ShrinkSelIcon as Minimize,
  LinkedIcon as Link2,
  TriangulateIcon as Triangle,
  SeparateIcon as Split,
  PokeIcon as PlusCircle,
  BridgeIcon as GitCommitHorizontal,
  NormalsIcon as Compass,
  OriginIcon as AlignCenter,
  RandomizeIcon as Wand2,
  ExtrudeIcon as Layers2,
  PanelLeftCloseIcon as PanelLeftClose,
  PanelLeftOpenIcon as PanelLeftOpen,
  SculptModeIcon as Paintbrush,
  SphereIcon as Circle,
  CheckerIcon as Grid2x2,
  BoundaryIcon as Scan,
  HumanModeIcon as User,
  MaterialIcon,
  ResetIcon,
  SnapIcon,
  DiceIcon,
} from './Icons';
import {
  Axis,
  BrushFalloff,
  EditorMode,
  MaterialSettings,
  SceneObject,
  SculptBrush,
  SculptSettings,
  SubObjectMode,
  SubObjectSelection,
  TexturePaintSettings,
} from '../types';
import { BooleanOp, QuickCutterShape } from '../engine/boolean';
import {
  CharacterMorphParams,
  CharacterPartOption,
} from '../engine/characterGenerator';
import { CharacterStudioPanel } from './CharacterStudioPanel';
import { TextureStudioPanel } from './TextureStudioPanel';

interface LeftToolbarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  hasSelection: boolean;
  selectedCountObjects: number;
  canJoinAll: boolean;
  hasModifiers: boolean;
  isFlatShading: boolean;
  editorMode: EditorMode;
  subObjectMode: SubObjectMode;
  subSelection: SubObjectSelection;
  sculptSettings: SculptSettings;
  onUpdateSculptSettings: (patch: Partial<SculptSettings>) => void;
  selectedMaterial: MaterialSettings | null;
  hasVertexColors: boolean;
  texturePaint: TexturePaintSettings;
  onUpdateSelectedMaterial: (patch: Partial<MaterialSettings>) => void;
  onUpdateTexturePaint: (patch: Partial<TexturePaintSettings>) => void;
  onFillVertexPaint: (color: string) => void;
  onClearVertexPaint: () => void;
  charParams: CharacterMorphParams;
  charLoading: boolean;
  onUpdateCharParams: (patch: Partial<CharacterMorphParams>) => void;
  onApplyCharPreset: (patch: Partial<CharacterMorphParams>) => void;
  onGenerateCharacter: () => void;
  onRandomizeCharacter: () => void;
  onResetCharParams: () => void;
  onSpawnCharacterPart: (part: CharacterPartOption) => void;
  onQuickExportHuman: (fmt: 'glb' | 'obj' | 'usdz') => void;
  onSetEditorMode: (mode: EditorMode) => void;
  onSetSubObjectMode: (mode: SubObjectMode) => void;

  // Object Mode Blender Actions
  onSelectAllObjects: () => void;
  onInvertObjectSelection: () => void;
  onClearObjectSelection: () => void;
  onDuplicateObject: () => void;
  onDeleteObject: () => void;
  onApplyTransform: (mode: 'scale' | 'rotScale' | 'all') => void;
  onOriginToGeometry: () => void;
  onGeometryToOrigin: () => void;
  onDropToFloor: () => void;
  onSetShadingSmooth: (smooth: boolean) => void;
  onMirrorObject: (axis: Axis) => void;
  onJoinAllVisible: () => void;
  onHideSelected: () => void;
  onUnhideAll: () => void;
  onConvertApplyModifiers: () => void;
  onSnapToGrid: () => void;
  onResetObjectTransform: () => void;
  onSeparateLooseParts: () => void;
  onRadialArray: (count: number, radius: number) => void;
  onScatterClones: (count: number) => void;

  // Edit Mode Selection
  onSelectAllSub: () => void;
  onClearSubSelection: () => void;
  onInvertSubSelection: () => void;
  onGrowSubSelection: () => void;
  onShrinkSubSelection: () => void;
  onSelectLinked: () => void;
  onCheckerDeselect: () => void;
  onSelectBoundary: () => void;
  onSelectRandomSub: () => void;
  onToSphere: () => void;
  onPushPull: (amount: number) => void;
  onShearAxis: (axis: Axis, amount: number) => void;

  // Edit Mode Operations
  onExtrude: (distance: number) => void;
  onIntrude: (depth: number, insetLip: number) => void;
  onExtrudeIndividual: (distance: number) => void;
  onTaperedExtrude: (distance: number, scaleFactor: number) => void;
  onInset: (amount: number) => void;
  onBevel: (amount: number) => void;
  onLoopCut: (axis: Axis, pos: number) => void;
  onSubdivide: () => void;
  onSmoothSubdivide: (levels: number) => void;
  otherObjects: SceneObject[];
  onBooleanObject: (cutterId: string, op: BooleanOp, deleteCutter: boolean) => void;
  onBooleanQuick: (shape: QuickCutterShape, op: BooleanOp, scale: number) => void;
  onSymmetrize: (axis: Axis) => void;
  onBisect: (axis: Axis, pos: number, clearSide: 'pos' | 'neg') => void;
  onRipFaces: () => void;
  onScaleIndividualFaces: (factor: number) => void;
  onTrisToQuads: () => void;
  onPokeFaces: (offset: number) => void;
  onBridgeFaces: () => void;
  onFillFace: () => void;
  onTriangulate: () => void;
  onDuplicateFaces: () => void;
  onSeparateFaces: () => void;
  onShrinkFatten: (amount: number) => void;
  onSmooth: () => void;
  onRandomize: (strength: number) => void;
  onFlattenAxis: (axis: Axis) => void;
  onMergeVerts: () => void;
  onMergeByDistance: (threshold: number) => void;
  onFlipNormals: () => void;
  onRecalcNormals: () => void;
  onDeleteSubSelection: () => void;
}

export const LeftToolbar: React.FC<LeftToolbarProps> = ({
  collapsed,
  onToggleCollapse,
  hasSelection,
  selectedCountObjects,
  canJoinAll,
  hasModifiers,
  isFlatShading,
  editorMode,
  subObjectMode,
  subSelection,
  sculptSettings,
  onUpdateSculptSettings,
  selectedMaterial,
  hasVertexColors,
  texturePaint,
  onUpdateSelectedMaterial,
  onUpdateTexturePaint,
  onFillVertexPaint,
  onClearVertexPaint,
  charParams,
  charLoading,
  onUpdateCharParams,
  onApplyCharPreset,
  onGenerateCharacter,
  onRandomizeCharacter,
  onResetCharParams,
  onSpawnCharacterPart,
  onQuickExportHuman,
  onSetEditorMode,
  onSetSubObjectMode,
  onSelectAllObjects,
  onInvertObjectSelection,
  onClearObjectSelection,
  onDuplicateObject,
  onDeleteObject,
  onApplyTransform,
  onOriginToGeometry,
  onGeometryToOrigin,
  onDropToFloor,
  onSetShadingSmooth,
  onMirrorObject,
  onJoinAllVisible,
  onHideSelected,
  onUnhideAll,
  onConvertApplyModifiers,
  onSnapToGrid,
  onResetObjectTransform,
  onSeparateLooseParts,
  onRadialArray,
  onScatterClones,
  onSelectAllSub,
  onClearSubSelection,
  onInvertSubSelection,
  onGrowSubSelection,
  onShrinkSubSelection,
  onSelectLinked,
  onCheckerDeselect,
  onSelectBoundary,
  onSelectRandomSub,
  onToSphere,
  onPushPull,
  onShearAxis,
  onExtrude,
  onIntrude,
  onExtrudeIndividual,
  onTaperedExtrude,
  onInset,
  onBevel,
  onLoopCut,
  onSubdivide,
  onSmoothSubdivide,
  otherObjects,
  onBooleanObject,
  onBooleanQuick,
  onSymmetrize,
  onBisect,
  onRipFaces,
  onScaleIndividualFaces,
  onTrisToQuads,
  onPokeFaces,
  onBridgeFaces,
  onFillFace,
  onTriangulate,
  onDuplicateFaces,
  onSeparateFaces,
  onShrinkFatten,
  onSmooth,
  onRandomize,
  onFlattenAxis,
  onMergeVerts,
  onMergeByDistance,
  onFlipNormals,
  onRecalcNormals,
  onDeleteSubSelection,
}) => {
  const [extrudeDist, setExtrudeDist] = useState(0.5);
  const [intrudeDepth, setIntrudeDepth] = useState(0.35);
  const [intrudeLip, setIntrudeLip] = useState(0.14);
  const [taperScale, setTaperScale] = useState(0.65);
  const [insetAmount, setInsetAmount] = useState(0.25);
  const [bevelAmount, setBevelAmount] = useState(0.14);
  const [subdivLevels, setSubdivLevels] = useState(1);
  const [boolTargetId, setBoolTargetId] = useState<string>('');
  const [boolQuickShape, setBoolQuickShape] = useState<QuickCutterShape>('sphere');
  const [boolQuickScale, setBoolQuickScale] = useState(0.65);
  const [deleteCutter, setDeleteCutter] = useState(false);
  const [cutAxis, setCutAxis] = useState<Axis>('y');
  const [cutPos, setCutPos] = useState(0);
  const [pokeOffset, setPokeOffset] = useState(0.25);
  const [fattenAmt, setFattenAmt] = useState(0.15);
  const [randStrength, setRandStrength] = useState(0.15);
  const [mergeDist, setMergeDist] = useState(0.05);
  const [faceScaleAmt, setFaceScaleAmt] = useState(0.8);
  const [radialCount, setRadialCount] = useState(6);
  const [radialRadius, setRadialRadius] = useState(2.8);
  const [pushPullAmt, setPushPullAmt] = useState(0.2);
  const [shearAmt, setShearAmt] = useState(0.35);

  const selectedCount =
    subObjectMode === 'vertex'
      ? subSelection.vertices.length
      : subObjectMode === 'edge'
      ? subSelection.edges.length
      : subSelection.faces.length;

  if (collapsed) {
    return (
      <button
        className="panel-reopen-btn left"
        onClick={onToggleCollapse}
        title="Expand Tools Panel (T)"
      >
        <PanelLeftOpen size={16} />
        <span>Tools</span>
      </button>
    );
  }

  return (
    <aside className="left-toolbar">
      {/* Mode Switcher */}
      <div className="panel-section">
        <div className="section-label-row">
          <span className="section-label" style={{ marginBottom: 0 }}>Mode (Tab)</span>
          <button
            className="tiny-icon-btn"
            onClick={onToggleCollapse}
            title="Collapse Tools Panel (T)"
          >
            <PanelLeftClose size={14} />
          </button>
        </div>
        <div className="segmented-control five">
          <button
            className={editorMode === 'object' ? 'active' : ''}
            onClick={() => onSetEditorMode('object')}
            title="Object Mode"
          >
            <Box size={11} /> Obj
          </button>
          <button
            className={editorMode === 'edit' ? 'active' : ''}
            disabled={!hasSelection}
            onClick={() => onSetEditorMode('edit')}
            title="Edit Mode (Tab)"
          >
            <Layers size={11} /> Edit
          </button>
          <button
            className={editorMode === 'sculpt' ? 'active' : ''}
            disabled={!hasSelection}
            onClick={() => onSetEditorMode('sculpt')}
            title="Sculpt Mode"
          >
            <Paintbrush size={11} /> Sclpt
          </button>
          <button
            className={editorMode === 'texture' ? 'active' : ''}
            disabled={!hasSelection}
            onClick={() => onSetEditorMode('texture')}
            title="Texture & 3D Paint Mode"
          >
            <MaterialIcon size={11} /> Tex
          </button>
          <button
            className={editorMode === 'character' ? 'active' : ''}
            onClick={() => onSetEditorMode('character')}
            title="Character Generator Mode"
          >
            <User size={11} /> Human
          </button>
        </div>
      </div>

      {editorMode === 'texture' ? (
        <TextureStudioPanel
          material={selectedMaterial}
          hasVertexColors={hasVertexColors}
          texturePaint={texturePaint}
          onUpdateMaterial={onUpdateSelectedMaterial}
          onUpdateTexturePaint={onUpdateTexturePaint}
          onFillVertexPaint={onFillVertexPaint}
          onClearVertexPaint={onClearVertexPaint}
          onSubdivideForPaint={onSubdivide}
        />
      ) : editorMode === 'character' ? (
        <CharacterStudioPanel
          charParams={charParams}
          charLoading={charLoading}
          onUpdateCharParams={onUpdateCharParams}
          onApplyPreset={onApplyCharPreset}
          onGenerateCharacter={onGenerateCharacter}
          onRandomizeCharacter={onRandomizeCharacter}
          onResetCharParams={onResetCharParams}
          onSpawnCharacterPart={onSpawnCharacterPart}
          onQuickExport={onQuickExportHuman}
        />
      ) : editorMode === 'sculpt' ? (
        <div className="panel-section scrollable-tools">
          <div className="section-label">Sculpt Brushes (10)</div>
          <div className="pill-grid-2">
            {(
              [
                ['draw', 'Draw'],
                ['clay', 'Clay Strips'],
                ['inflate', 'Inflate'],
                ['blob', 'Blob Dome'],
                ['crease', 'Crease'],
                ['smooth', 'Smooth'],
                ['grab', 'Grab'],
                ['pinch', 'Pinch'],
                ['flatten', 'Flatten'],
                ['twist', 'Twist Swirl'],
              ] as [SculptBrush, string][]
            ).map(([b, label]) => (
              <button
                key={b}
                className={`tool-btn ${sculptSettings.brush === b ? 'primary' : ''}`}
                style={{ justifyContent: 'center', padding: '0 6px', height: 27, fontSize: 10.5 }}
                onClick={() => onUpdateSculptSettings({ brush: b })}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="section-label" style={{ marginTop: 8 }}>
            Brush &amp; Falloff
          </div>
          <div className="tool-card" style={{ padding: '10px 11px', gap: 9 }}>
            <label className="slider-row">
              <span>Radius ({sculptSettings.radius.toFixed(2)})</span>
              <input
                type="range"
                min={0.12}
                max={2.2}
                step={0.04}
                value={sculptSettings.radius}
                onChange={(e) =>
                  onUpdateSculptSettings({ radius: parseFloat(e.target.value) })
                }
              />
            </label>
            <label className="slider-row">
              <span>Strength ({sculptSettings.strength.toFixed(2)})</span>
              <input
                type="range"
                min={0.05}
                max={1.0}
                step={0.05}
                value={sculptSettings.strength}
                onChange={(e) =>
                  onUpdateSculptSettings({ strength: parseFloat(e.target.value) })
                }
              />
            </label>

            <div className="axis-row">
              <span>Falloff</span>
              <div className="axis-pills">
                {(['smooth', 'sharp', 'constant'] as BrushFalloff[]).map((f) => (
                  <button
                    key={f}
                    style={{ width: 'auto', padding: '0 7px', fontSize: 10 }}
                    className={sculptSettings.falloff === f ? 'active' : ''}
                    onClick={() => onUpdateSculptSettings({ falloff: f })}
                  >
                    {f[0].toUpperCase() + f.slice(1, 3)}
                  </button>
                ))}
              </div>
            </div>

            <div className="toggle-row" style={{ padding: '2px 0' }}>
              <span>Invert / Carve (Alt)</span>
              <button
                type="button"
                role="switch"
                aria-checked={sculptSettings.invert}
                className={`lg-switch ${sculptSettings.invert ? 'on' : ''}`}
                onClick={() =>
                  onUpdateSculptSettings({ invert: !sculptSettings.invert })
                }
              >
                <span className="lg-switch-knob" />
              </button>
            </div>
          </div>

          <div className="section-label" style={{ marginTop: 6 }}>
            Mirror &amp; Radial Symmetry
          </div>
          <div className="tool-card" style={{ padding: '8px 10px', gap: 7 }}>
            <div className="pill-grid-3">
              <button
                className={`mini-btn ${sculptSettings.symmetryX ? 'active-pill' : ''}`}
                onClick={() =>
                  onUpdateSculptSettings({ symmetryX: !sculptSettings.symmetryX })
                }
              >
                Sym X
              </button>
              <button
                className={`mini-btn ${sculptSettings.symmetryY ? 'active-pill' : ''}`}
                onClick={() =>
                  onUpdateSculptSettings({ symmetryY: !sculptSettings.symmetryY })
                }
              >
                Sym Y
              </button>
              <button
                className={`mini-btn ${sculptSettings.symmetryZ ? 'active-pill' : ''}`}
                onClick={() =>
                  onUpdateSculptSettings({ symmetryZ: !sculptSettings.symmetryZ })
                }
              >
                Sym Z
              </button>
            </div>
            <div className="axis-row">
              <span>Radial Y</span>
              <div className="axis-pills">
                {[1, 4, 6, 8].map((n) => (
                  <button
                    key={n}
                    className={sculptSettings.radialSymmetry === n ? 'active' : ''}
                    onClick={() => onUpdateSculptSettings({ radialSymmetry: n })}
                  >
                    {n}×
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="section-label" style={{ marginTop: 6 }}>
            Mesh Resolution &amp; Polish
          </div>
          <div className="tool-list">
            <button className="tool-btn" onClick={onSubdivide}>
              <Grid size={13} /> Simple Subdivide (+Res)
            </button>
            <button className="tool-btn primary" onClick={() => onSmoothSubdivide(1)}>
              <SmoothSubdivIcon size={13} /> Smooth Subdiv (CC)
            </button>
            <button className="tool-btn" onClick={onSmooth}>
              <Sparkles size={13} /> Smooth Entire Mesh
            </button>
            <button className="tool-btn" onClick={() => onShrinkFatten(0.08)}>
              <Maximize size={13} /> Inflate Entire Mesh
            </button>
          </div>
        </div>
      ) : editorMode === 'object' ? (
        <div className="panel-section scrollable-tools">
          {/* Object Selection & Multi-Select */}
          <div className="section-label">
            Selection ({selectedCountObjects} sel)
          </div>
          <div className="pill-grid-3" style={{ marginBottom: 4 }}>
            <button
              className="mini-btn"
              onClick={onSelectAllObjects}
              title="Select All Objects (A)"
            >
              <CheckSquare size={11} /> All
            </button>
            <button
              className="mini-btn"
              onClick={onInvertObjectSelection}
              title="Invert Selection (Ctrl+I)"
            >
              <Shuffle size={11} /> Inv
            </button>
            <button
              className="mini-btn"
              disabled={!hasSelection}
              onClick={onClearObjectSelection}
              title="Deselect All (Esc)"
            >
              <XSquare size={11} /> None
            </button>
          </div>

          {/* Quick Actions */}
          <div className="section-label">Object Actions</div>
          <div className="tool-list">
            <button
              className="tool-btn"
              disabled={!hasSelection}
              onClick={onDuplicateObject}
              title="Duplicate Selected (Shift+D)"
            >
              <Copy size={13} /> Duplicate
              {selectedCountObjects > 1 ? ` (${selectedCountObjects})` : ''}
              <span className="kbd">Shift+D</span>
            </button>
            <button
              className="tool-btn"
              disabled={!canJoinAll}
              onClick={onJoinAllVisible}
              title="Join Selected (or All Visible) Meshes (Ctrl+J)"
            >
              <Combine size={13} />{' '}
              {selectedCountObjects > 1
                ? `Join Selected (${selectedCountObjects})`
                : 'Join All Visible'}
              <span className="kbd">Ctrl+J</span>
            </button>
            {hasModifiers && (
              <button
                className="tool-btn primary"
                disabled={!hasSelection}
                onClick={onConvertApplyModifiers}
                title="Apply Modifier Stack to Mesh"
              >
                <Check size={13} /> Bake Modifiers
              </button>
            )}
          </div>

          {/* Shade Smooth / Flat */}
          <div className="section-label" style={{ marginTop: 8 }}>
            Shading
          </div>
          <div className="segmented-control">
            <button
              className={!isFlatShading && hasSelection ? 'active' : ''}
              disabled={!hasSelection}
              onClick={() => onSetShadingSmooth(true)}
            >
              <Sun size={12} /> Smooth
            </button>
            <button
              className={isFlatShading && hasSelection ? 'active' : ''}
              disabled={!hasSelection}
              onClick={() => onSetShadingSmooth(false)}
            >
              <Box size={12} /> Flat
            </button>
          </div>

          {/* Apply Transforms (Ctrl+A) */}
          <div className="section-label" style={{ marginTop: 8 }}>
            Apply Transforms (Ctrl+A)
          </div>
          <div className="pill-grid-3">
            <button
              className="mini-btn"
              disabled={!hasSelection}
              onClick={() => onApplyTransform('scale')}
            >
              Scale
            </button>
            <button
              className="mini-btn"
              disabled={!hasSelection}
              onClick={() => onApplyTransform('rotScale')}
            >
              Rot+Scl
            </button>
            <button
              className="mini-btn"
              disabled={!hasSelection}
              onClick={() => onApplyTransform('all')}
            >
              All
            </button>
          </div>

          {/* Set Origin & Snap */}
          <div className="section-label" style={{ marginTop: 8 }}>
            Origin & Placement
          </div>
          <div className="tool-list">
            <button
              className="tool-btn"
              disabled={!hasSelection}
              onClick={onOriginToGeometry}
            >
              <Crosshair size={13} /> Origin to Geometry
            </button>
            <button
              className="tool-btn"
              disabled={!hasSelection}
              onClick={onGeometryToOrigin}
            >
              <AlignCenter size={13} /> Move to World Origin
            </button>
            <button
              className="tool-btn"
              disabled={!hasSelection}
              onClick={onDropToFloor}
            >
              <ArrowDownToLine size={13} /> Drop to Floor (Y=0)
            </button>
            <button
              className="tool-btn"
              disabled={!hasSelection}
              onClick={onSnapToGrid}
            >
              <SnapIcon size={13} /> Snap to Grid (0.5)
            </button>
            <button
              className="tool-btn"
              disabled={!hasSelection}
              onClick={onResetObjectTransform}
            >
              <ResetIcon size={13} /> Reset Transform
            </button>
            <button
              className="tool-btn"
              disabled={!hasSelection}
              onClick={onSeparateLooseParts}
              title="Split Disconnected Mesh Islands into Separate Objects"
            >
              <Split size={13} /> Separate Loose Parts
            </button>
          </div>

          {/* Radial Array & Scatter */}
          <div className="section-label" style={{ marginTop: 8 }}>
            Instancing &amp; Arrays
          </div>
          <div className="tool-card">
            <button
              className="tool-btn"
              disabled={!hasSelection}
              onClick={() => onRadialArray(radialCount, radialRadius)}
            >
              <Circle size={13} /> Radial Ring Clone
            </button>
            <div className="param-row">
              <span>Cnt</span>
              <input
                type="number"
                min={3}
                max={24}
                value={radialCount}
                onChange={(e) => setRadialCount(parseInt(e.target.value, 10) || 6)}
              />
              <span>Rad</span>
              <input
                type="number"
                step={0.2}
                min={0.5}
                value={radialRadius}
                onChange={(e) => setRadialRadius(parseFloat(e.target.value) || 2.5)}
              />
            </div>
            <button
              className="tool-btn"
              disabled={!hasSelection}
              onClick={() => onScatterClones(5)}
            >
              <DiceIcon size={13} /> Scatter 5 Clones
            </button>
          </div>

          {/* Mirror Object */}
          <div className="section-label" style={{ marginTop: 8 }}>
            Mirror Object
          </div>
          <div className="pill-grid-3">
            {(['x', 'y', 'z'] as Axis[]).map((ax) => (
              <button
                key={ax}
                className="mini-btn"
                disabled={!hasSelection}
                onClick={() => onMirrorObject(ax)}
              >
                Flip {ax.toUpperCase()}
              </button>
            ))}
          </div>

          {/* Visibility & Delete */}
          <div className="section-label" style={{ marginTop: 8 }}>
            Visibility & Cleanup
          </div>
          <div className="pill-grid-2">
            <button
              className="mini-btn"
              disabled={!hasSelection}
              onClick={onHideSelected}
              title="Hide Selected (H)"
            >
              <EyeOff size={12} /> Hide (H)
            </button>
            <button
              className="mini-btn"
              onClick={onUnhideAll}
              title="Unhide All (Alt+H)"
            >
              <Eye size={12} /> Unhide All
            </button>
          </div>

          <button
            className="tool-btn danger"
            style={{ marginTop: 4 }}
            disabled={!hasSelection}
            onClick={onDeleteObject}
            title="Delete Selected (Del)"
          >
            <Trash2 size={13} /> Delete{' '}
            {selectedCountObjects > 1 ? `(${selectedCountObjects})` : 'Object'}
            <span className="kbd">Del</span>
          </button>
        </div>
      ) : (
        <>
          {/* Sub-Object Mode & Selection Tools */}
          <div className="panel-section">
            <div className="section-label">Sub-Object (1 / 2 / 3)</div>
            <div className="segmented-control three">
              <button
                className={subObjectMode === 'vertex' ? 'active' : ''}
                onClick={() => onSetSubObjectMode('vertex')}
                title="Vertex Mode (1)"
              >
                <CircleDot size={12} /> Vert
              </button>
              <button
                className={subObjectMode === 'edge' ? 'active' : ''}
                onClick={() => onSetSubObjectMode('edge')}
                title="Edge Mode (2)"
              >
                <Slash size={12} /> Edge
              </button>
              <button
                className={subObjectMode === 'face' ? 'active' : ''}
                onClick={() => onSetSubObjectMode('face')}
                title="Face Mode (3)"
              >
                <Square size={12} /> Face
              </button>
            </div>

            <div className="sub-sel-row">
              <button className="mini-btn" onClick={onSelectAllSub} title="Select All (A)">
                <CheckSquare size={11} /> All
              </button>
              <button className="mini-btn" onClick={onClearSubSelection} title="Deselect (Esc)">
                <XSquare size={11} /> None
              </button>
              <span className="sel-pill">{selectedCount} sel</span>
            </div>

            <div className="pill-grid-4" style={{ marginTop: 6 }}>
              <button className="mini-btn" onClick={onInvertSubSelection} title="Invert Selection (Ctrl+I)">
                <Shuffle size={11} /> Inv
              </button>
              <button className="mini-btn" disabled={selectedCount === 0} onClick={onGrowSubSelection} title="Grow Selection (Ctrl++)">
                <Maximize size={11} /> +
              </button>
              <button className="mini-btn" disabled={selectedCount === 0} onClick={onShrinkSubSelection} title="Shrink Selection (Ctrl+-)">
                <Minimize size={11} /> -
              </button>
              <button className="mini-btn" disabled={selectedCount === 0} onClick={onSelectLinked} title="Select Linked Island (L)">
                <Link2 size={11} /> Link
              </button>
            </div>
            <div className="pill-grid-3" style={{ marginTop: 5 }}>
              <button className="mini-btn" disabled={selectedCount < 2} onClick={onCheckerDeselect} title="Checker Deselect (Every 2nd)">
                <Grid2x2 size={11} /> Chk
              </button>
              <button className="mini-btn" onClick={onSelectBoundary} title="Select Open Boundary Loop">
                <Scan size={11} /> Bnd
              </button>
              <button className="mini-btn" onClick={onSelectRandomSub} title="Select Random 50%">
                <DiceIcon size={11} /> Rnd
              </button>
            </div>
          </div>

          {/* Scrollable Edit Tools */}
          <div className="panel-section scrollable-tools">
            <div className="section-label">Extrude & Intrude</div>

            {/* Extrude & Tapered Extrude */}
            <div className="tool-card">
              <button
                className="tool-btn primary"
                disabled={subObjectMode !== 'face' || subSelection.faces.length === 0}
                onClick={() => onExtrude(extrudeDist)}
                title="Extrude Outward (E)"
              >
                <ArrowUpFromLine size={13} /> Extrude Out
                <span className="kbd">E</span>
              </button>
              <button
                className="tool-btn"
                disabled={subObjectMode !== 'face' || subSelection.faces.length === 0}
                onClick={() => onExtrudeIndividual(extrudeDist)}
                title="Extrude Individual Faces (Alt+E)"
              >
                <Layers2 size={13} /> Extrude Individual
              </button>
              <button
                className="tool-btn"
                disabled={subObjectMode !== 'face' || subSelection.faces.length === 0}
                onClick={() => onTaperedExtrude(extrudeDist, taperScale)}
                title="Extrude & Taper/Scale Cap"
              >
                <ExtrudeTaperIcon size={13} /> Extrude &amp; Taper
              </button>
              <div className="param-row">
                <span>Dist</span>
                <input
                  type="number"
                  step={0.1}
                  value={extrudeDist}
                  onChange={(e) => setExtrudeDist(parseFloat(e.target.value) || 0)}
                />
                <span>Scl</span>
                <input
                  type="number"
                  step={0.05}
                  min={0.1}
                  max={2}
                  value={taperScale}
                  onChange={(e) => setTaperScale(parseFloat(e.target.value) || 0.65)}
                />
              </div>
            </div>

            {/* Intrude (Carve Inward) */}
            <div className="tool-card">
              <button
                className="tool-btn primary"
                disabled={subObjectMode !== 'face' || subSelection.faces.length === 0}
                onClick={() => onIntrude(intrudeDepth, intrudeLip)}
                title="Intrude / Carve Selected Faces Inward"
              >
                <IntrudeIcon size={13} /> Intrude Inward
              </button>
              <div className="param-row">
                <span>Depth</span>
                <input
                  type="number"
                  step={0.05}
                  min={0.05}
                  value={intrudeDepth}
                  onChange={(e) => setIntrudeDepth(parseFloat(e.target.value) || 0.35)}
                />
                <span>Lip</span>
                <input
                  type="number"
                  step={0.02}
                  min={0}
                  max={0.6}
                  value={intrudeLip}
                  onChange={(e) => setIntrudeLip(parseFloat(e.target.value) || 0)}
                />
              </div>
            </div>

            {/* Subdivision (Simple + Smooth Catmull-Clark) */}
            <div className="section-label" style={{ marginTop: 4 }}>
              Subdivision
            </div>
            <div className="tool-card">
              <button className="tool-btn" onClick={onSubdivide}>
                <Grid size={13} /> Simple Subdivide
              </button>
              <button
                className="tool-btn primary"
                onClick={() => onSmoothSubdivide(subdivLevels)}
                title="Smooth Catmull-Clark Subdivision (Rust Accelerated)"
              >
                <SmoothSubdivIcon size={13} /> Smooth Subdiv (CC)
              </button>
              <div className="param-row">
                <span>Levels</span>
                <select
                  value={subdivLevels}
                  onChange={(e) => setSubdivLevels(parseInt(e.target.value, 10))}
                >
                  <option value={1}>Level 1 (4x)</option>
                  <option value={2}>Level 2 (16x)</option>
                </select>
              </div>
            </div>

            {/* Boolean Operations (CSG) */}
            <div className="section-label" style={{ marginTop: 4 }}>
              Boolean (CSG)
            </div>
            <div className="tool-card">
              <div className="param-row">
                <span>Quick</span>
                <select
                  value={boolQuickShape}
                  onChange={(e) => setBoolQuickShape(e.target.value as QuickCutterShape)}
                >
                  <option value="sphere">Sphere Cutter</option>
                  <option value="cube">Cube Cutter</option>
                  <option value="cylinder">Cylinder Cutter</option>
                </select>
                <input
                  type="number"
                  step={0.1}
                  min={0.2}
                  max={2.0}
                  value={boolQuickScale}
                  onChange={(e) => setBoolQuickScale(parseFloat(e.target.value) || 0.65)}
                  style={{ maxWidth: 48 }}
                  title="Cutter Size"
                />
              </div>
              <div className="pill-grid-3">
                <button
                  className="mini-btn"
                  onClick={() => onBooleanQuick(boolQuickShape, 'difference', boolQuickScale)}
                  title="Boolean Subtract (Carve Hole)"
                >
                  Diff
                </button>
                <button
                  className="mini-btn"
                  onClick={() => onBooleanQuick(boolQuickShape, 'union', boolQuickScale)}
                  title="Boolean Union (Fuse)"
                >
                  Union
                </button>
                <button
                  className="mini-btn"
                  onClick={() => onBooleanQuick(boolQuickShape, 'intersect', boolQuickScale)}
                  title="Boolean Intersect"
                >
                  Inter
                </button>
              </div>

              {otherObjects.length > 0 && (
                <>
                  <div className="param-row" style={{ marginTop: 3 }}>
                    <span>Obj</span>
                    <select
                      value={boolTargetId || otherObjects[0]?.id || ''}
                      onChange={(e) => setBoolTargetId(e.target.value)}
                    >
                      {otherObjects.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="pill-grid-3">
                    <button
                      className="mini-btn"
                      onClick={() =>
                        onBooleanObject(
                          boolTargetId || otherObjects[0].id,
                          'difference',
                          deleteCutter
                        )
                      }
                    >
                      Diff Obj
                    </button>
                    <button
                      className="mini-btn"
                      onClick={() =>
                        onBooleanObject(
                          boolTargetId || otherObjects[0].id,
                          'union',
                          deleteCutter
                        )
                      }
                    >
                      Union
                    </button>
                    <button
                      className="mini-btn"
                      onClick={() =>
                        onBooleanObject(
                          boolTargetId || otherObjects[0].id,
                          'intersect',
                          deleteCutter
                        )
                      }
                    >
                      Inter
                    </button>
                  </div>
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: 10.5,
                      color: 'var(--lg-text-2)',
                      padding: '0 2px',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={deleteCutter}
                      onChange={(e) => setDeleteCutter(e.target.checked)}
                    />
                    Remove cutter object after boolean
                  </label>
                </>
              )}
            </div>

            <div className="section-label" style={{ marginTop: 4 }}>
              Inset, Bevel &amp; Slice
            </div>

            {/* Inset */}
            <div className="tool-card">
              <button
                className="tool-btn"
                disabled={subObjectMode !== 'face' || subSelection.faces.length === 0}
                onClick={() => onInset(insetAmount)}
                title="Inset Faces (I)"
              >
                <Minimize2 size={13} /> Inset Faces
                <span className="kbd">I</span>
              </button>
              <div className="param-row">
                <span>Amt</span>
                <input
                  type="number"
                  step={0.05}
                  min={0.05}
                  max={0.9}
                  value={insetAmount}
                  onChange={(e) => setInsetAmount(parseFloat(e.target.value) || 0.2)}
                />
              </div>
            </div>

            {/* Bevel */}
            <div className="tool-card">
              <button
                className="tool-btn"
                onClick={() => onBevel(bevelAmount)}
                title="Bevel / Chamfer (B)"
              >
                <Spline size={13} /> Bevel / Chamfer
                <span className="kbd">B</span>
              </button>
              <div className="param-row">
                <span>Width</span>
                <input
                  type="number"
                  step={0.02}
                  min={0.02}
                  max={0.45}
                  value={bevelAmount}
                  onChange={(e) => setBevelAmount(parseFloat(e.target.value) || 0.14)}
                />
              </div>
            </div>

            {/* Loop Cut / Bisect */}
            <div className="tool-card">
              <button
                className="tool-btn"
                onClick={() => onLoopCut(cutAxis, cutPos)}
              >
                <Scissors size={13} /> Loop Cut / Slice
              </button>
              <div className="pill-grid-2">
                <button
                  className="mini-btn"
                  onClick={() => onBisect(cutAxis, cutPos, 'neg')}
                  title="Bisect & Clear Negative Side"
                >
                  Bisect -
                </button>
                <button
                  className="mini-btn"
                  onClick={() => onBisect(cutAxis, cutPos, 'pos')}
                  title="Bisect & Clear Positive Side"
                >
                  Bisect +
                </button>
              </div>
              <div className="param-row">
                <select
                  value={cutAxis}
                  onChange={(e) => setCutAxis(e.target.value as Axis)}
                >
                  <option value="x">X</option>
                  <option value="y">Y</option>
                  <option value="z">Z</option>
                </select>
                <input
                  type="number"
                  step={0.1}
                  value={cutPos}
                  onChange={(e) => setCutPos(parseFloat(e.target.value) || 0)}
                />
              </div>
            </div>

            {/* Symmetrize */}
            <div className="section-label" style={{ marginTop: 4 }}>
              Symmetrize Mesh
            </div>
            <div className="pill-grid-3">
              {(['x', 'y', 'z'] as Axis[]).map((ax) => (
                <button
                  key={ax}
                  className="mini-btn"
                  onClick={() => onSymmetrize(ax)}
                  title={`Mirror +${ax.toUpperCase()} half to -${ax.toUpperCase()}`}
                >
                  Sym {ax.toUpperCase()}
                </button>
              ))}
            </div>

            <div className="section-label" style={{ marginTop: 6 }}>
              Topology & Faces
            </div>

            {/* Poke Faces */}
            <div className="tool-card">
              <button
                className="tool-btn"
                onClick={() => onPokeFaces(pokeOffset)}
                title="Poke Faces (Alt+P)"
              >
                <PlusCircle size={13} /> Poke Faces
              </button>
              <div className="param-row">
                <span>Spike</span>
                <input
                  type="number"
                  step={0.05}
                  value={pokeOffset}
                  onChange={(e) => setPokeOffset(parseFloat(e.target.value) || 0)}
                />
              </div>
            </div>

            <div className="tool-list">
              <button className="tool-btn" onClick={onSubdivide}>
                <Grid size={13} /> Subdivide
              </button>
              <button
                className="tool-btn"
                disabled={subObjectMode !== 'face' || subSelection.faces.length !== 2}
                onClick={onBridgeFaces}
                title="Bridge 2 Selected Faces"
              >
                <GitCommitHorizontal size={13} /> Bridge 2 Faces
              </button>
              <button
                className="tool-btn"
                disabled={
                  (subObjectMode === 'vertex' && subSelection.vertices.length < 3) ||
                  (subObjectMode === 'edge' && subSelection.edges.length < 2) ||
                  subObjectMode === 'face'
                }
                onClick={onFillFace}
                title="Make / Fill Face from Verts/Edges (F)"
              >
                <Square size={13} /> Fill Face
                <span className="kbd">Shift+F</span>
              </button>
              <button
                className="tool-btn"
                onClick={onTriangulate}
                title="Triangulate Faces (Ctrl+T)"
              >
                <Triangle size={13} /> Triangulate
                <span className="kbd">Ctrl+T</span>
              </button>
              <button
                className="tool-btn"
                onClick={onTrisToQuads}
                title="Merge Coplanar Triangles to Quads (Alt+J)"
              >
                <Grid size={13} /> Tris to Quads
              </button>
              <button
                className="tool-btn"
                disabled={subObjectMode !== 'face' || subSelection.faces.length === 0}
                onClick={onRipFaces}
                title="Rip / Detach Selected Faces from Neighbors"
              >
                <RipIcon size={13} /> Rip / Split Faces
              </button>
              <div className="tool-card">
                <button
                  className="tool-btn"
                  disabled={subObjectMode !== 'face' || subSelection.faces.length === 0}
                  onClick={() => onScaleIndividualFaces(faceScaleAmt)}
                >
                  <Minimize2 size={13} /> Scale Each Face
                </button>
                <div className="param-row">
                  <span>Factor</span>
                  <input
                    type="number"
                    step={0.05}
                    min={0.1}
                    max={2}
                    value={faceScaleAmt}
                    onChange={(e) => setFaceScaleAmt(parseFloat(e.target.value) || 0.8)}
                  />
                </div>
              </div>
              <button
                className="tool-btn"
                disabled={subObjectMode !== 'face' || subSelection.faces.length === 0}
                onClick={onDuplicateFaces}
                title="Duplicate Selected Faces (Shift+D)"
              >
                <Copy size={13} /> Duplicate Faces
              </button>
              <button
                className="tool-btn"
                disabled={subObjectMode !== 'face' || subSelection.faces.length === 0}
                onClick={onSeparateFaces}
                title="Separate Selection to New Object (P)"
              >
                <Split size={13} /> Separate (P)
              </button>
            </div>

            <div className="section-label" style={{ marginTop: 6 }}>
              Deform & Flatten
            </div>

            {/* Shrink / Fatten */}
            <div className="tool-card">
              <button
                className="tool-btn"
                onClick={() => onShrinkFatten(fattenAmt)}
                title="Shrink / Fatten along Normals (Alt+S)"
              >
                <Maximize size={13} /> Shrink / Fatten
              </button>
              <div className="param-row">
                <span>Amt</span>
                <input
                  type="number"
                  step={0.05}
                  value={fattenAmt}
                  onChange={(e) => setFattenAmt(parseFloat(e.target.value) || 0)}
                />
              </div>
            </div>

            {/* Randomize */}
            <div className="tool-card">
              <button
                className="tool-btn"
                onClick={() => onRandomize(randStrength)}
              >
                <Wand2 size={13} /> Randomize Verts
              </button>
              <div className="param-row">
                <span>Str</span>
                <input
                  type="number"
                  step={0.05}
                  min={0.01}
                  value={randStrength}
                  onChange={(e) => setRandStrength(parseFloat(e.target.value) || 0.1)}
                />
              </div>
            </div>

            <div className="tool-list">
              <button className="tool-btn" onClick={onSmooth}>
                <Sparkles size={13} /> Smooth Verts
              </button>
              <button className="tool-btn" onClick={onToSphere}>
                <Circle size={13} /> To Sphere
              </button>
            </div>

            {/* Push / Pull & Shear */}
            <div className="tool-card">
              <button
                className="tool-btn"
                onClick={() => onPushPull(pushPullAmt)}
              >
                <Maximize size={13} /> Push / Pull Radial
              </button>
              <div className="param-row">
                <span>Amt</span>
                <input
                  type="number"
                  step={0.05}
                  value={pushPullAmt}
                  onChange={(e) => setPushPullAmt(parseFloat(e.target.value) || 0)}
                />
              </div>
              <div className="pill-grid-3">
                {(['x', 'y', 'z'] as Axis[]).map((ax) => (
                  <button
                    key={ax}
                    className="mini-btn"
                    onClick={() => onShearAxis(ax, shearAmt)}
                  >
                    Shear {ax.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="section-label" style={{ marginTop: 4 }}>
              Flatten Selected
            </div>
            <div className="pill-grid-3">
              {(['x', 'y', 'z'] as Axis[]).map((ax) => (
                <button
                  key={ax}
                  className="mini-btn"
                  disabled={selectedCount === 0}
                  onClick={() => onFlattenAxis(ax)}
                >
                  Flat {ax.toUpperCase()}
                </button>
              ))}
            </div>

            <div className="section-label" style={{ marginTop: 6 }}>
              Weld, Normals & Delete
            </div>

            <div className="tool-card">
              <button
                className="tool-btn"
                onClick={() => onMergeByDistance(mergeDist)}
                title="Merge Vertices by Distance (Remove Doubles)"
              >
                <Merge size={13} /> Merge by Distance
              </button>
              <div className="param-row">
                <span>Dist</span>
                <input
                  type="number"
                  step={0.01}
                  min={0.001}
                  value={mergeDist}
                  onChange={(e) => setMergeDist(parseFloat(e.target.value) || 0.05)}
                />
              </div>
            </div>

            <div className="tool-list">
              <button
                className="tool-btn"
                disabled={
                  subObjectMode !== 'vertex' || subSelection.vertices.length < 2
                }
                onClick={onMergeVerts}
              >
                <Merge size={13} /> Merge at Center
              </button>
              <button
                className="tool-btn"
                onClick={onRecalcNormals}
                title="Recalculate Normals Outside (Shift+N)"
              >
                <Compass size={13} /> Recalc Normals
                <span className="kbd">Shift+N</span>
              </button>
              <button className="tool-btn" onClick={onFlipNormals}>
                <FlipVertical2 size={13} /> Flip Normals
              </button>
              <button
                className="tool-btn danger"
                disabled={selectedCount === 0}
                onClick={onDeleteSubSelection}
              >
                <Trash2 size={13} /> Delete Selected
                <span className="kbd">Del</span>
              </button>
            </div>
          </div>
        </>
      )}
    </aside>
  );
};
