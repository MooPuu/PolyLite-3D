import React, { useRef } from 'react';
import {
  MaterialIcon,
  SculptModeIcon,
  ImportIcon,
  TrashIcon,
  SubdivideIcon,
  PresetStarIcon,
} from './Icons';
import {
  MaterialSettings,
  ProceduralTextureType,
  TexturePaintSettings,
} from '../types';

interface TextureStudioPanelProps {
  material: MaterialSettings | null;
  hasVertexColors: boolean;
  texturePaint: TexturePaintSettings;
  onUpdateMaterial: (patch: Partial<MaterialSettings>) => void;
  onUpdateTexturePaint: (patch: Partial<TexturePaintSettings>) => void;
  onFillVertexPaint: (color: string) => void;
  onClearVertexPaint: () => void;
  onSubdivideForPaint: () => void;
}

const PROCEDURAL_PATTERNS: [ProceduralTextureType, string][] = [
  ['none', 'Solid Color'],
  ['checker', 'Checker'],
  ['brick', 'Brick Wall'],
  ['wood', 'Wood Grain'],
  ['marble', 'Marble'],
  ['metal', 'Brushed Metal'],
  ['carbon', 'Carbon Fiber'],
  ['hex', 'Hex Grid'],
  ['noise', 'Concrete'],
  ['fabric', 'Fabric Weave'],
];

const PBR_PRESETS: { name: string; color: string; patch: Partial<MaterialSettings> }[] = [
  {
    name: 'Oak Wood',
    color: '#9c6644',
    patch: {
      textureType: 'wood',
      color: '#b07d56',
      textureSecondaryColor: '#5c3a21',
      textureRepeat: 3,
      bumpScale: 0.05,
      roughness: 0.68,
      metalness: 0.02,
      customTextureUrl: undefined,
    },
  },
  {
    name: 'Red Brick',
    color: '#a84432',
    patch: {
      textureType: 'brick',
      color: '#b04836',
      textureSecondaryColor: '#c7c2b8',
      textureRepeat: 3,
      bumpScale: 0.08,
      roughness: 0.85,
      metalness: 0.0,
      customTextureUrl: undefined,
    },
  },
  {
    name: 'Carbon Fiber',
    color: '#22262e',
    patch: {
      textureType: 'carbon',
      color: '#2d333f',
      textureSecondaryColor: '#111318',
      textureRepeat: 6,
      bumpScale: 0.04,
      roughness: 0.28,
      metalness: 0.55,
      customTextureUrl: undefined,
    },
  },
  {
    name: 'White Marble',
    color: '#e5e7eb',
    patch: {
      textureType: 'marble',
      color: '#f1f5f9',
      textureSecondaryColor: '#64748b',
      textureRepeat: 2,
      bumpScale: 0.02,
      roughness: 0.16,
      metalness: 0.08,
      customTextureUrl: undefined,
    },
  },
  {
    name: 'Brushed Steel',
    color: '#cbd5e1',
    patch: {
      textureType: 'metal',
      color: '#dbe2eb',
      textureSecondaryColor: '#7b8798',
      textureRepeat: 4,
      bumpScale: 0.03,
      roughness: 0.26,
      metalness: 0.9,
      customTextureUrl: undefined,
    },
  },
  {
    name: 'Gold Plate',
    color: '#f5b942',
    patch: {
      textureType: 'metal',
      color: '#facc15',
      textureSecondaryColor: '#b45309',
      textureRepeat: 3,
      bumpScale: 0.02,
      roughness: 0.22,
      metalness: 0.94,
      customTextureUrl: undefined,
    },
  },
  {
    name: 'Sci-Fi Hex',
    color: '#0ea5e9',
    patch: {
      textureType: 'hex',
      color: '#1e293b',
      textureSecondaryColor: '#0ea5e9',
      textureRepeat: 4,
      bumpScale: 0.06,
      roughness: 0.32,
      metalness: 0.65,
      customTextureUrl: undefined,
    },
  },
  {
    name: 'Denim Fabric',
    color: '#3b5998',
    patch: {
      textureType: 'fabric',
      color: '#3b5998',
      textureSecondaryColor: '#1e2e52',
      textureRepeat: 8,
      bumpScale: 0.04,
      roughness: 0.9,
      metalness: 0.0,
      customTextureUrl: undefined,
    },
  },
];

const PAINT_SWATCHES = [
  '#ef4444',
  '#f97316',
  '#eab308',
  '#22c55e',
  '#0a84ff',
  '#8b5cf6',
  '#f8fafc',
  '#1e293b',
];

export const TextureStudioPanel: React.FC<TextureStudioPanelProps> = ({
  material,
  hasVertexColors,
  texturePaint,
  onUpdateMaterial,
  onUpdateTexturePaint,
  onFillVertexPaint,
  onClearVertexPaint,
  onSubdivideForPaint,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!material) {
    return (
      <div className="panel-section">
        <div className="empty-state">Select an object to texture or paint it.</div>
      </div>
    );
  }

  const activeType = material.textureType ?? 'none';

  return (
    <div className="panel-section scrollable-tools" style={{ gap: 8 }}>
      {/* 3D Surface Paint Brush */}
      <div className="section-label" style={{ marginBottom: 2 }}>
        <SculptModeIcon size={12} style={{ verticalAlign: -2, marginRight: 4 }} />
        3D Vertex Paint Brush
      </div>
      <div className="tool-card" style={{ padding: '9px 10px', gap: 8 }}>
        <div className="toggle-row" style={{ padding: 0 }}>
          <span style={{ fontWeight: 600 }}>Enable 3D Paint</span>
          <button
            type="button"
            role="switch"
            aria-checked={texturePaint.enabled}
            className={`lg-switch ${texturePaint.enabled ? 'on' : ''}`}
            onClick={() =>
              onUpdateTexturePaint({ enabled: !texturePaint.enabled })
            }
          >
            <span className="lg-switch-knob" />
          </button>
        </div>

        <div className="color-row">
          <span>Brush Color</span>
          <div className="color-picker-wrap">
            <input
              type="color"
              value={texturePaint.color}
              onChange={(e) => onUpdateTexturePaint({ color: e.target.value })}
            />
            <code>{texturePaint.color}</code>
          </div>
        </div>

        <div className="pill-grid-4">
          {PAINT_SWATCHES.map((hex) => (
            <button
              key={hex}
              className="mini-btn"
              onClick={() =>
                onUpdateTexturePaint({ color: hex, enabled: true })
              }
            >
              <span className="swatch-dot" style={{ background: hex }} />
            </button>
          ))}
        </div>

        <label className="slider-row">
          <span>Radius ({texturePaint.radius.toFixed(2)})</span>
          <input
            type="range"
            min={0.1}
            max={2.0}
            step={0.05}
            value={texturePaint.radius}
            onChange={(e) =>
              onUpdateTexturePaint({ radius: parseFloat(e.target.value) })
            }
          />
        </label>

        <label className="slider-row">
          <span>Opacity ({Math.round(texturePaint.strength * 100)}%)</span>
          <input
            type="range"
            min={0.05}
            max={1}
            step={0.05}
            value={texturePaint.strength}
            onChange={(e) =>
              onUpdateTexturePaint({ strength: parseFloat(e.target.value) })
            }
          />
        </label>

        <div className="toggle-row" style={{ padding: 0 }}>
          <span>X-Axis Symmetry</span>
          <button
            type="button"
            role="switch"
            aria-checked={texturePaint.symmetryX}
            className={`lg-switch ${texturePaint.symmetryX ? 'on' : ''}`}
            onClick={() =>
              onUpdateTexturePaint({ symmetryX: !texturePaint.symmetryX })
            }
          >
            <span className="lg-switch-knob" />
          </button>
        </div>

        <div className="pill-grid-2">
          <button
            className="mini-btn"
            onClick={() => onFillVertexPaint(texturePaint.color)}
          >
            Fill Color
          </button>
          <button
            className="mini-btn"
            disabled={!hasVertexColors}
            onClick={onClearVertexPaint}
          >
            <TrashIcon size={11} /> Clear Paint
          </button>
        </div>
        <button className="tool-btn" onClick={onSubdivideForPaint}>
          <SubdivideIcon size={13} /> Subdivide (+Paint Res)
        </button>
      </div>

      {/* Procedural PBR Texture Generator */}
      <div className="section-label" style={{ marginTop: 4, marginBottom: 2 }}>
        <MaterialIcon size={12} style={{ verticalAlign: -2, marginRight: 4 }} />
        Procedural PBR Textures
      </div>
      <div className="pill-grid-2">
        {PROCEDURAL_PATTERNS.map(([id, label]) => (
          <button
            key={id}
            className={`tool-btn ${
              !material.customTextureUrl && activeType === id ? 'primary' : ''
            }`}
            style={{ justifyContent: 'center', height: 26, padding: '0 6px', fontSize: 10.5 }}
            onClick={() =>
              onUpdateMaterial({ textureType: id, customTextureUrl: undefined })
            }
          >
            {label}
          </button>
        ))}
      </div>

      {/* Texture Parameters */}
      <div className="tool-card" style={{ padding: '9px 10px', gap: 8 }}>
        <div className="color-row">
          <span>Primary</span>
          <div className="color-picker-wrap">
            <input
              type="color"
              value={material.color}
              onChange={(e) => onUpdateMaterial({ color: e.target.value })}
            />
            <code>{material.color}</code>
          </div>
        </div>
        <div className="color-row">
          <span>Secondary</span>
          <div className="color-picker-wrap">
            <input
              type="color"
              value={material.textureSecondaryColor ?? '#263042'}
              onChange={(e) =>
                onUpdateMaterial({ textureSecondaryColor: e.target.value })
              }
            />
            <code>{material.textureSecondaryColor ?? '#263042'}</code>
          </div>
        </div>
        <label className="slider-row">
          <span>UV Tiling ({(material.textureRepeat ?? 3).toFixed(1)}×)</span>
          <input
            type="range"
            min={1}
            max={12}
            step={0.5}
            value={material.textureRepeat ?? 3}
            onChange={(e) =>
              onUpdateMaterial({ textureRepeat: parseFloat(e.target.value) })
            }
          />
        </label>
        <label className="slider-row">
          <span>UV Rotation ({material.textureRotation ?? 0}°)</span>
          <input
            type="range"
            min={0}
            max={360}
            step={15}
            value={material.textureRotation ?? 0}
            onChange={(e) =>
              onUpdateMaterial({ textureRotation: parseFloat(e.target.value) })
            }
          />
        </label>
        <label className="slider-row">
          <span>Bump Relief ({(material.bumpScale ?? 0.04).toFixed(2)})</span>
          <input
            type="range"
            min={0}
            max={0.2}
            step={0.01}
            value={material.bumpScale ?? 0.04}
            onChange={(e) =>
              onUpdateMaterial({ bumpScale: parseFloat(e.target.value) })
            }
          />
        </label>
        <label className="slider-row">
          <span>Roughness ({material.roughness.toFixed(2)})</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={material.roughness}
            onChange={(e) =>
              onUpdateMaterial({ roughness: parseFloat(e.target.value) })
            }
          />
        </label>
        <label className="slider-row">
          <span>Metalness ({material.metalness.toFixed(2)})</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={material.metalness}
            onChange={(e) =>
              onUpdateMaterial({ metalness: parseFloat(e.target.value) })
            }
          />
        </label>
      </div>

      {/* Custom Image Texture Upload */}
      <div className="section-label" style={{ marginTop: 4, marginBottom: 2 }}>
        Custom Image Map
      </div>
      <div className="pill-grid-2">
        <button
          className="mini-btn"
          onClick={() => fileInputRef.current?.click()}
        >
          <ImportIcon size={12} /> Load Image
        </button>
        <button
          className="mini-btn"
          disabled={!material.customTextureUrl}
          onClick={() => onUpdateMaterial({ customTextureUrl: undefined })}
        >
          <TrashIcon size={12} /> Clear Map
        </button>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        style={{ display: 'none' }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === 'string') {
              onUpdateMaterial({ customTextureUrl: reader.result });
            }
          };
          reader.readAsDataURL(f);
          e.target.value = '';
        }}
      />

      {/* Quick PBR Presets */}
      <div className="section-label" style={{ marginTop: 4, marginBottom: 2 }}>
        <PresetStarIcon size={12} style={{ verticalAlign: -2, marginRight: 4 }} />
        PBR Texture Presets
      </div>
      <div className="swatch-grid">
        {PBR_PRESETS.map((p) => (
          <button
            key={p.name}
            className="swatch-btn"
            onClick={() => onUpdateMaterial(p.patch)}
          >
            <span className="swatch-dot" style={{ background: p.color }} />
            {p.name}
          </button>
        ))}
      </div>
    </div>
  );
};
