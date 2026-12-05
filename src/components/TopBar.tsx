import React, { useRef, useState } from 'react';
import {
  CubeIcon as Box,
  SphereIcon as Circle,
  CylinderIcon as Cylinder,
  ConeIcon as Cone,
  TorusIcon as Donut,
  PlaneIcon as Square,
  PyramidIcon as Triangle,
  IcosphereIcon as Hexagon,
  GridMeshIcon as Grid,
  CapsuleIcon as Pill,
  TubeIcon as CircleDot,
  GearIcon as Cog,
  MoveIcon as Move,
  RotateIcon as RotateCw,
  ScaleIcon as Maximize2,
  SnapIcon as Magnet,
  UndoIcon as Undo2,
  RedoIcon as Redo2,
  ExportIcon as Download,
  ImportIcon as Upload,
  SaveIcon as Save,
  FolderOpenIcon as FolderOpen,
  FileNewIcon as FilePlus2,
  HelpIcon as HelpCircle,
  WorldIcon as Globe,
  OriginIcon as Crosshair,
  ChevronDownIcon as ChevronDown,
  SunIcon as Sun,
  MoonIcon as Moon,
} from './Icons';
import {
  EditorMode,
  LightingPreset,
  PrimitiveType,
  ShadingMode,
  ThemeMode,
  TransformSpace,
  TransformTool,
} from '../types';

interface TopBarProps {
  editorMode: EditorMode;
  canUndo: boolean;
  canRedo: boolean;
  transformTool: TransformTool;
  transformSpace: TransformSpace;
  snapEnabled: boolean;
  shadingMode: ShadingMode;
  lightingPreset: LightingPreset;
  themeMode: ThemeMode;
  onNewScene: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onAddPrimitive: (type: PrimitiveType) => void;
  onTransformTool: (tool: TransformTool) => void;
  onToggleSpace: () => void;
  onToggleSnap: () => void;
  onShadingMode: (mode: ShadingMode) => void;
  onLightingPreset: (preset: LightingPreset) => void;
  onToggleTheme: () => void;
  onExportOBJ: () => void;
  onExportGLB: () => void;
  onExportSTL: () => void;
  onExportUSDZ: () => void;
  onSaveProject: () => void;
  onLoadProject: (file: File) => void;
  onImportMesh: (file: File) => void;
  onOpenShortcuts: () => void;
}

const PRIMITIVES: { type: PrimitiveType; label: string; icon: React.ReactNode }[] = [
  { type: 'cube', label: 'Cube', icon: <Box size={14} /> },
  { type: 'sphere', label: 'UV Sphere', icon: <Circle size={14} /> },
  { type: 'icosphere', label: 'Icosphere', icon: <Hexagon size={14} /> },
  { type: 'cylinder', label: 'Cylinder', icon: <Cylinder size={14} /> },
  { type: 'capsule', label: 'Capsule', icon: <Pill size={14} /> },
  { type: 'cone', label: 'Cone', icon: <Cone size={14} /> },
  { type: 'torus', label: 'Torus', icon: <Donut size={14} /> },
  { type: 'tube', label: 'Hollow Tube', icon: <CircleDot size={14} /> },
  { type: 'gear', label: 'Mechanical Gear', icon: <Cog size={14} /> },
  { type: 'pyramid', label: 'Pyramid', icon: <Triangle size={14} /> },
  { type: 'plane', label: 'Plane', icon: <Square size={14} /> },
  { type: 'grid', label: 'Sculpt Grid (10x10)', icon: <Grid size={14} /> },
];

export const TopBar: React.FC<TopBarProps> = ({
  editorMode,
  canUndo,
  canRedo,
  transformTool,
  transformSpace,
  snapEnabled,
  shadingMode,
  lightingPreset,
  themeMode,
  onNewScene,
  onUndo,
  onRedo,
  onAddPrimitive,
  onTransformTool,
  onToggleSpace,
  onToggleSnap,
  onShadingMode,
  onLightingPreset,
  onToggleTheme,
  onExportOBJ,
  onExportGLB,
  onExportSTL,
  onExportUSDZ,
  onSaveProject,
  onLoadProject,
  onImportMesh,
  onOpenShortcuts,
}) => {
  const [openMenu, setOpenMenu] = useState<'file' | 'add' | 'export' | null>(null);
  const projectInputRef = useRef<HTMLInputElement>(null);
  const meshInputRef = useRef<HTMLInputElement>(null);

  const closeMenu = () => setOpenMenu(null);

  return (
    <header className="topbar" onMouseLeave={closeMenu}>
      {/* Brand */}
      <div className="topbar-brand">
        <div className="brand-mark">
          <Box size={16} />
        </div>
        <span className="brand-title">PolyLite</span>
        <span className="brand-tag">3D</span>
      </div>

      <div className="topbar-divider" />

      {/* File Menu */}
      <div className="menu-anchor">
        <button
          className={`topbar-btn ${openMenu === 'file' ? 'active' : ''}`}
          onClick={() => setOpenMenu(openMenu === 'file' ? null : 'file')}
        >
          File <ChevronDown size={12} />
        </button>
        {openMenu === 'file' && (
          <div className="dropdown-menu">
            <button onClick={() => { onNewScene(); closeMenu(); }}>
              <FilePlus2 size={14} /> New Scene
            </button>
            <div className="dropdown-sep" />
            <button onClick={() => { onSaveProject(); closeMenu(); }}>
              <Save size={14} /> Save Project (.json)
            </button>
            <button onClick={() => { projectInputRef.current?.click(); closeMenu(); }}>
              <FolderOpen size={14} /> Open Project (.json)
            </button>
            <div className="dropdown-sep" />
            <button onClick={() => { meshInputRef.current?.click(); closeMenu(); }}>
              <Upload size={14} /> Import Mesh (.obj / .stl / .glb)
            </button>
          </div>
        )}
      </div>

      {/* Add Primitive Menu (Hidden in focused Human Generator mode) */}
      {editorMode !== 'character' && (
        <div className="menu-anchor">
          <button
            className={`topbar-btn accent-soft ${openMenu === 'add' ? 'active' : ''}`}
            onClick={() => setOpenMenu(openMenu === 'add' ? null : 'add')}
          >
            + Add Mesh <ChevronDown size={12} />
          </button>
          {openMenu === 'add' && (
            <div className="dropdown-menu">
              {PRIMITIVES.map((p) => (
                <button
                  key={p.type}
                  onClick={() => {
                    onAddPrimitive(p.type);
                    closeMenu();
                  }}
                >
                  {p.icon} {p.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Export Menu */}
      <div className="menu-anchor">
        <button
          className={`topbar-btn ${openMenu === 'export' ? 'active' : ''}`}
          onClick={() => setOpenMenu(openMenu === 'export' ? null : 'export')}
        >
          <Download size={13} /> Export <ChevronDown size={12} />
        </button>
        {openMenu === 'export' && (
          <div className="dropdown-menu">
            <button onClick={() => { onExportGLB(); closeMenu(); }}>
              Export GLB / glTF (Web / Engines)
            </button>
            <button onClick={() => { onExportOBJ(); closeMenu(); }}>
              Export OBJ (Blender / Maya / Max)
            </button>
            <button onClick={() => { onExportSTL(); closeMenu(); }}>
              Export STL (3D Printing)
            </button>
            <button onClick={() => { onExportUSDZ(); closeMenu(); }}>
              Export USDZ (Apple AR / iOS / USD)
            </button>
          </div>
        )}
      </div>

      <div className="topbar-divider" />

      {/* Undo / Redo */}
      <div className="btn-group">
        <button
          className="icon-btn"
          disabled={!canUndo}
          onClick={onUndo}
          title="Undo (Ctrl+Z)"
        >
          <Undo2 size={15} />
        </button>
        <button
          className="icon-btn"
          disabled={!canRedo}
          onClick={onRedo}
          title="Redo (Ctrl+Y)"
        >
          <Redo2 size={15} />
        </button>
      </div>

      {/* Transform Tools (Hidden in focused Human Generator mode) */}
      {editorMode !== 'character' && (
        <>
          <div className="topbar-divider" />

          <div className="btn-group">
            <button
              className={`topbar-btn ${transformTool === 'translate' ? 'active' : ''}`}
              onClick={() => onTransformTool('translate')}
              title="Move (G / W)"
            >
              <Move size={14} /> Move
            </button>
            <button
              className={`topbar-btn ${transformTool === 'rotate' ? 'active' : ''}`}
              onClick={() => onTransformTool('rotate')}
              title="Rotate (R)"
            >
              <RotateCw size={14} /> Rotate
            </button>
            <button
              className={`topbar-btn ${transformTool === 'scale' ? 'active' : ''}`}
              onClick={() => onTransformTool('scale')}
              title="Scale (S)"
            >
              <Maximize2 size={14} /> Scale
            </button>
          </div>

          <div className="btn-group">
            <button
              className="topbar-btn"
              onClick={onToggleSpace}
              title="Toggle World / Local Transform Space"
            >
              {transformSpace === 'world' ? <Globe size={13} /> : <Crosshair size={13} />}
              {transformSpace === 'world' ? 'World' : 'Local'}
            </button>
            <button
              className={`topbar-btn ${snapEnabled ? 'active' : ''}`}
              onClick={onToggleSnap}
              title="Toggle Grid & Angle Snapping"
            >
              <Magnet size={13} /> Snap
            </button>
          </div>
        </>
      )}

      <div className="topbar-spacer" />

      {/* Viewport Shading */}
      <div className="topbar-control-inline">
        <label>Shading</label>
        <select
          value={shadingMode}
          onChange={(e) => onShadingMode(e.target.value as ShadingMode)}
        >
          <option value="solid">Solid</option>
          <option value="solid-wire">Solid + Wire</option>
          <option value="wireframe">Wireframe</option>
          <option value="clay">Clay / Sculpt</option>
          <option value="xray">X-Ray</option>
        </select>
      </div>

      {/* Lighting Preset */}
      <div className="topbar-control-inline">
        <label>Light</label>
        <select
          value={lightingPreset}
          onChange={(e) => onLightingPreset(e.target.value as LightingPreset)}
        >
          <option value="studio">Studio 3-Pt</option>
          <option value="daylight">Daylight</option>
          <option value="dramatic">Dramatic</option>
        </select>
      </div>

      <button
        className="icon-btn"
        onClick={onToggleTheme}
        title={
          themeMode === 'light'
            ? 'Switch to Dark Liquid Glass'
            : 'Switch to Light Liquid Glass'
        }
      >
        {themeMode === 'light' ? <Moon size={15} /> : <Sun size={15} />}
      </button>

      <button
        className="icon-btn"
        onClick={onOpenShortcuts}
        title="Keyboard Shortcuts (?)"
      >
        <HelpCircle size={15} />
      </button>

      {/* Hidden File Inputs */}
      <input
        ref={projectInputRef}
        type="file"
        accept=".json"
        style={{ display: 'none' }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onLoadProject(f);
          e.target.value = '';
        }}
      />
      <input
        ref={meshInputRef}
        type="file"
        accept=".obj,.stl,.glb,.gltf"
        style={{ display: 'none' }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onImportMesh(f);
          e.target.value = '';
        }}
      />
    </header>
  );
};
