import React, { useState } from 'react';
import {
  EyeIcon as Eye,
  EyeOffIcon as EyeOff,
  TrashIcon as Trash2,
  CopyIcon as Copy,
  SlidersIcon as Sliders,
  ModifiersIcon as Layers,
  MaterialIcon as Palette,
  ResetIcon as RotateCcw,
  PlusIcon as Plus,
  CheckIcon as Check,
  ArrowUpIcon as ArrowUp,
  ArrowDownIcon as ArrowDown,
  CubeIcon as Box,
  PanelRightCloseIcon as PanelRightClose,
  PanelRightOpenIcon as PanelRightOpen,
} from './Icons';
import {
  Axis,
  MaterialSettings,
  Modifier,
  ModifierType,
  SceneObject,
  Vec3,
} from '../types';
import { getModifierLabel } from '../engine/modifiers';

interface RightPanelProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  objects: SceneObject[];
  selectedId: string | null;
  selectedIds: string[];
  onSelectObject: (id: string, additive?: boolean) => void;
  onRenameObject: (id: string, name: string) => void;
  onToggleVisibility: (id: string) => void;
  onDuplicateObject: (id: string) => void;
  onDeleteObject: (id: string) => void;
  onUpdateTransform: (
    id: string,
    position: Vec3,
    rotation: Vec3,
    scale: Vec3
  ) => void;
  onUpdateMaterial: (id: string, mat: Partial<MaterialSettings>) => void;
  onAddModifier: (id: string, type: ModifierType) => void;
  onUpdateModifier: (id: string, modId: string, patch: Partial<Modifier>) => void;
  onRemoveModifier: (id: string, modId: string) => void;
  onMoveModifier: (id: string, modId: string, dir: -1 | 1) => void;
  onApplyModifiers: (id: string) => void;
}

const RAD_TO_DEG = 180 / Math.PI;
const DEG_TO_RAD = Math.PI / 180;

export const RightPanel: React.FC<RightPanelProps> = ({
  collapsed,
  onToggleCollapse,
  objects,
  selectedId,
  selectedIds,
  onSelectObject,
  onRenameObject,
  onToggleVisibility,
  onDuplicateObject,
  onDeleteObject,
  onUpdateTransform,
  onUpdateMaterial,
  onAddModifier,
  onUpdateModifier,
  onRemoveModifier,
  onMoveModifier,
  onApplyModifiers,
}) => {
  const [activeTab, setActiveTab] = useState<'properties' | 'modifiers' | 'material'>('properties');
  const [editingNameId, setEditingNameId] = useState<string | null>(null);
  const [tempName, setTempName] = useState('');
  const [newModType, setNewModType] = useState<ModifierType>('subdiv');

  const selected = objects.find((o) => o.id === selectedId) ?? null;

  const updateVec = (
    vec: Vec3,
    idx: 0 | 1 | 2,
    val: number
  ): Vec3 => {
    const next: Vec3 = [...vec];
    next[idx] = val;
    return next;
  };

  if (collapsed) {
    return (
      <button
        className="panel-reopen-btn right"
        onClick={onToggleCollapse}
        title="Expand Inspector Panel (N)"
      >
        <PanelRightOpen size={16} />
        <span>Inspector</span>
      </button>
    );
  }

  return (
    <aside className="right-panel">
      {/* Scene Outliner */}
      <div className="outliner-section">
        <div className="panel-header">
          <span>Scene Outliner</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span className="count-badge">
              {selectedIds.length > 1
                ? `${selectedIds.length}/${objects.length}`
                : objects.length}
            </span>
            <button
              className="tiny-icon-btn"
              onClick={onToggleCollapse}
              title="Collapse Inspector Panel (N)"
            >
              <PanelRightClose size={14} />
            </button>
          </div>
        </div>
        <div className="outliner-list">
          {objects.length === 0 ? (
            <div className="empty-state">Scene is empty. Use + Add Mesh.</div>
          ) : (
            objects.map((obj) => {
              const isSelected = selectedIds.includes(obj.id);
              return (
                <div
                  key={obj.id}
                  className={`outliner-item ${isSelected ? 'selected' : ''}`}
                  onClick={(e) =>
                    onSelectObject(obj.id, e.shiftKey || e.ctrlKey || e.metaKey)
                  }
                  onDoubleClick={() => {
                    setEditingNameId(obj.id);
                    setTempName(obj.name);
                  }}
                >
                  <Box size={13} className="item-icon" />
                  {editingNameId === obj.id ? (
                    <input
                      className="inline-rename"
                      autoFocus
                      value={tempName}
                      onChange={(e) => setTempName(e.target.value)}
                      onBlur={() => {
                        if (tempName.trim()) onRenameObject(obj.id, tempName.trim());
                        setEditingNameId(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          if (tempName.trim()) onRenameObject(obj.id, tempName.trim());
                          setEditingNameId(null);
                        } else if (e.key === 'Escape') {
                          setEditingNameId(null);
                        }
                      }}
                    />
                  ) : (
                    <span className="item-name">
                      {obj.name}
                      {obj.modifiers.length > 0 && (
                        <span className="mod-dot" title={`${obj.modifiers.length} modifier(s)`}>
                          ·{obj.modifiers.length}
                        </span>
                      )}
                    </span>
                  )}

                  <div className="item-actions" onClick={(e) => e.stopPropagation()}>
                    <button
                      className="tiny-icon-btn"
                      onClick={() => onToggleVisibility(obj.id)}
                      title={obj.visible ? 'Hide' : 'Show'}
                    >
                      {obj.visible ? <Eye size={12} /> : <EyeOff size={12} />}
                    </button>
                    <button
                      className="tiny-icon-btn"
                      onClick={() => onDuplicateObject(obj.id)}
                      title="Duplicate"
                    >
                      <Copy size={12} />
                    </button>
                    <button
                      className="tiny-icon-btn danger"
                      onClick={() => onDeleteObject(obj.id)}
                      title="Delete"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Inspector Tabs */}
      <div className="inspector-tabs">
        <button
          className={activeTab === 'properties' ? 'active' : ''}
          onClick={() => setActiveTab('properties')}
        >
          <Sliders size={13} /> Transform
        </button>
        <button
          className={activeTab === 'modifiers' ? 'active' : ''}
          onClick={() => setActiveTab('modifiers')}
        >
          <Layers size={13} /> Modifiers
          {selected && selected.modifiers.length > 0 && (
            <span className="tab-pill">{selected.modifiers.length}</span>
          )}
        </button>
        <button
          className={activeTab === 'material' ? 'active' : ''}
          onClick={() => setActiveTab('material')}
        >
          <Palette size={13} /> Material
        </button>
      </div>

      {/* Inspector Body */}
      <div className="inspector-body">
        {!selected ? (
          <div className="empty-state">Select an object to inspect its properties.</div>
        ) : activeTab === 'properties' ? (
          <div className="prop-stack">
            <div className="prop-group">
              <div className="prop-group-header">
                <span>Position</span>
                <button
                  className="reset-btn"
                  onClick={() =>
                    onUpdateTransform(selected.id, [0, 0, 0], selected.rotation, selected.scale)
                  }
                  title="Reset Position"
                >
                  <RotateCcw size={11} />
                </button>
              </div>
              <div className="vec3-row">
                {(['X', 'Y', 'Z'] as const).map((axis, i) => (
                  <label key={axis} className={`vec-field axis-${axis.toLowerCase()}`}>
                    <span>{axis}</span>
                    <input
                      type="number"
                      step={0.1}
                      value={Number(selected.position[i].toFixed(3))}
                      onChange={(e) =>
                        onUpdateTransform(
                          selected.id,
                          updateVec(selected.position, i as 0 | 1 | 2, parseFloat(e.target.value) || 0),
                          selected.rotation,
                          selected.scale
                        )
                      }
                    />
                  </label>
                ))}
              </div>
            </div>

            <div className="prop-group">
              <div className="prop-group-header">
                <span>Rotation (deg)</span>
                <button
                  className="reset-btn"
                  onClick={() =>
                    onUpdateTransform(selected.id, selected.position, [0, 0, 0], selected.scale)
                  }
                  title="Reset Rotation"
                >
                  <RotateCcw size={11} />
                </button>
              </div>
              <div className="vec3-row">
                {(['X', 'Y', 'Z'] as const).map((axis, i) => (
                  <label key={axis} className={`vec-field axis-${axis.toLowerCase()}`}>
                    <span>{axis}</span>
                    <input
                      type="number"
                      step={5}
                      value={Number((selected.rotation[i] * RAD_TO_DEG).toFixed(1))}
                      onChange={(e) =>
                        onUpdateTransform(
                          selected.id,
                          selected.position,
                          updateVec(
                            selected.rotation,
                            i as 0 | 1 | 2,
                            (parseFloat(e.target.value) || 0) * DEG_TO_RAD
                          ),
                          selected.scale
                        )
                      }
                    />
                  </label>
                ))}
              </div>
            </div>

            <div className="prop-group">
              <div className="prop-group-header">
                <span>Scale</span>
                <button
                  className="reset-btn"
                  onClick={() =>
                    onUpdateTransform(selected.id, selected.position, selected.rotation, [1, 1, 1])
                  }
                  title="Reset Scale"
                >
                  <RotateCcw size={11} />
                </button>
              </div>
              <div className="vec3-row">
                {(['X', 'Y', 'Z'] as const).map((axis, i) => (
                  <label key={axis} className={`vec-field axis-${axis.toLowerCase()}`}>
                    <span>{axis}</span>
                    <input
                      type="number"
                      step={0.1}
                      value={Number(selected.scale[i].toFixed(3))}
                      onChange={(e) =>
                        onUpdateTransform(
                          selected.id,
                          selected.position,
                          selected.rotation,
                          updateVec(selected.scale, i as 0 | 1 | 2, parseFloat(e.target.value) || 1)
                        )
                      }
                    />
                  </label>
                ))}
              </div>
            </div>

            <div className="mesh-info-box">
              <div>
                <span>Base Vertices</span>
                <strong>{selected.mesh.vertices.length}</strong>
              </div>
              <div>
                <span>Base Faces</span>
                <strong>{selected.mesh.faces.length}</strong>
              </div>
              <div>
                <span>Modifiers</span>
                <strong>{selected.modifiers.filter((m) => m.enabled).length} active</strong>
              </div>
            </div>
          </div>
        ) : activeTab === 'modifiers' ? (
          <div className="prop-stack">
            {/* Add Modifier Bar */}
            <div className="add-mod-bar">
              <select
                value={newModType}
                onChange={(e) => setNewModType(e.target.value as ModifierType)}
              >
                <option value="subdiv">Subdivision Surface</option>
                <option value="mirror">Mirror / Symmetry</option>
                <option value="bevel">Bevel / Chamfer</option>
                <option value="solidify">Solidify / Shell</option>
                <option value="array">Array / Cloner</option>
                <option value="twist">Twist Deformer</option>
                <option value="bend">Bend Deformer</option>
                <option value="taper">Taper Deformer</option>
                <option value="wave">Wave / Ripple</option>
                <option value="spherize">Cast / Spherize</option>
                <option value="displace">Displace (Noise)</option>
                <option value="wireframe">Wireframe Cage</option>
              </select>
              <button
                className="add-mod-btn"
                onClick={() => onAddModifier(selected.id, newModType)}
              >
                <Plus size={13} /> Add
              </button>
            </div>

            {selected.modifiers.length === 0 ? (
              <div className="empty-state">
                No modifiers yet. Add a non-destructive modifier like Subdivision
                Surface, Mirror, Bevel, Array, or Twist.
              </div>
            ) : (
              <>
                <div className="mod-list">
                  {selected.modifiers.map((mod, idx) => (
                    <div
                      key={mod.id}
                      className={`mod-card ${mod.enabled ? '' : 'disabled'}`}
                    >
                      <div className="mod-card-header">
                        <span className="mod-title">{getModifierLabel(mod.type)}</span>
                        <div className="mod-actions">
                          <button
                            className="tiny-icon-btn"
                            disabled={idx === 0}
                            onClick={() => onMoveModifier(selected.id, mod.id, -1)}
                            title="Move Up"
                          >
                            <ArrowUp size={11} />
                          </button>
                          <button
                            className="tiny-icon-btn"
                            disabled={idx === selected.modifiers.length - 1}
                            onClick={() => onMoveModifier(selected.id, mod.id, 1)}
                            title="Move Down"
                          >
                            <ArrowDown size={11} />
                          </button>
                          <button
                            className="tiny-icon-btn"
                            onClick={() =>
                              onUpdateModifier(selected.id, mod.id, {
                                enabled: !mod.enabled,
                              })
                            }
                            title={mod.enabled ? 'Disable' : 'Enable'}
                          >
                            {mod.enabled ? <Eye size={12} /> : <EyeOff size={12} />}
                          </button>
                          <button
                            className="tiny-icon-btn danger"
                            onClick={() => onRemoveModifier(selected.id, mod.id)}
                            title="Remove Modifier"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>

                      <div className="mod-card-body">
                        {mod.type === 'subdiv' && (
                          <label className="slider-row">
                            <span>Levels ({mod.levels})</span>
                            <input
                              type="range"
                              min={1}
                              max={3}
                              step={1}
                              value={mod.levels}
                              onChange={(e) =>
                                onUpdateModifier(selected.id, mod.id, {
                                  levels: parseInt(e.target.value, 10),
                                })
                              }
                            />
                          </label>
                        )}

                        {mod.type === 'mirror' && (
                          <>
                            <div className="axis-row">
                              <span>Axis</span>
                              <div className="axis-pills">
                                {(['x', 'y', 'z'] as Axis[]).map((ax) => (
                                  <button
                                    key={ax}
                                    className={mod.axis === ax ? 'active' : ''}
                                    onClick={() =>
                                      onUpdateModifier(selected.id, mod.id, { axis: ax })
                                    }
                                  >
                                    {ax.toUpperCase()}
                                  </button>
                                ))}
                              </div>
                            </div>
                            <label className="slider-row">
                              <span>Plane Offset ({mod.offset.toFixed(2)})</span>
                              <input
                                type="range"
                                min={-3}
                                max={3}
                                step={0.1}
                                value={mod.offset}
                                onChange={(e) =>
                                  onUpdateModifier(selected.id, mod.id, {
                                    offset: parseFloat(e.target.value),
                                  })
                                }
                              />
                            </label>
                          </>
                        )}

                        {mod.type === 'bevel' && (
                          <label className="slider-row">
                            <span>Width ({mod.amount.toFixed(2)})</span>
                            <input
                              type="range"
                              min={0.02}
                              max={0.42}
                              step={0.01}
                              value={mod.amount}
                              onChange={(e) =>
                                onUpdateModifier(selected.id, mod.id, {
                                  amount: parseFloat(e.target.value),
                                })
                              }
                            />
                          </label>
                        )}

                        {mod.type === 'solidify' && (
                          <label className="slider-row">
                            <span>Thickness ({mod.thickness.toFixed(2)})</span>
                            <input
                              type="range"
                              min={-0.6}
                              max={0.6}
                              step={0.02}
                              value={mod.thickness}
                              onChange={(e) =>
                                onUpdateModifier(selected.id, mod.id, {
                                  thickness: parseFloat(e.target.value),
                                })
                              }
                            />
                          </label>
                        )}

                        {mod.type === 'array' && (
                          <>
                            <label className="slider-row">
                              <span>Count ({mod.count})</span>
                              <input
                                type="range"
                                min={1}
                                max={12}
                                step={1}
                                value={mod.count}
                                onChange={(e) =>
                                  onUpdateModifier(selected.id, mod.id, {
                                    count: parseInt(e.target.value, 10),
                                  })
                                }
                              />
                            </label>
                            <div className="vec3-row compact">
                              {(['X', 'Y', 'Z'] as const).map((axis, i) => (
                                <label key={axis} className="vec-field">
                                  <span>{axis}</span>
                                  <input
                                    type="number"
                                    step={0.2}
                                    value={mod.offset[i]}
                                    onChange={(e) =>
                                      onUpdateModifier(selected.id, mod.id, {
                                        offset: updateVec(
                                          mod.offset,
                                          i as 0 | 1 | 2,
                                          parseFloat(e.target.value) || 0
                                        ),
                                      })
                                    }
                                  />
                                </label>
                              ))}
                            </div>
                          </>
                        )}

                        {(mod.type === 'twist' || mod.type === 'bend') && (
                          <>
                            <div className="axis-row">
                              <span>Axis</span>
                              <div className="axis-pills">
                                {(['x', 'y', 'z'] as Axis[]).map((ax) => (
                                  <button
                                    key={ax}
                                    className={mod.axis === ax ? 'active' : ''}
                                    onClick={() =>
                                      onUpdateModifier(selected.id, mod.id, { axis: ax })
                                    }
                                  >
                                    {ax.toUpperCase()}
                                  </button>
                                ))}
                              </div>
                            </div>
                            <label className="slider-row">
                              <span>Angle ({mod.angle}°)</span>
                              <input
                                type="range"
                                min={-360}
                                max={360}
                                step={5}
                                value={mod.angle}
                                onChange={(e) =>
                                  onUpdateModifier(selected.id, mod.id, {
                                    angle: parseFloat(e.target.value),
                                  })
                                }
                              />
                            </label>
                          </>
                        )}

                        {mod.type === 'taper' && (
                          <>
                            <div className="axis-row">
                              <span>Axis</span>
                              <div className="axis-pills">
                                {(['x', 'y', 'z'] as Axis[]).map((ax) => (
                                  <button
                                    key={ax}
                                    className={mod.axis === ax ? 'active' : ''}
                                    onClick={() =>
                                      onUpdateModifier(selected.id, mod.id, { axis: ax })
                                    }
                                  >
                                    {ax.toUpperCase()}
                                  </button>
                                ))}
                              </div>
                            </div>
                            <label className="slider-row">
                              <span>Amount ({mod.amount.toFixed(2)})</span>
                              <input
                                type="range"
                                min={-1}
                                max={0.98}
                                step={0.05}
                                value={mod.amount}
                                onChange={(e) =>
                                  onUpdateModifier(selected.id, mod.id, {
                                    amount: parseFloat(e.target.value),
                                  })
                                }
                              />
                            </label>
                          </>
                        )}

                        {mod.type === 'wave' && (
                          <>
                            <div className="axis-row">
                              <span>Axis</span>
                              <div className="axis-pills">
                                {(['x', 'y', 'z'] as Axis[]).map((ax) => (
                                  <button
                                    key={ax}
                                    className={mod.axis === ax ? 'active' : ''}
                                    onClick={() =>
                                      onUpdateModifier(selected.id, mod.id, { axis: ax })
                                    }
                                  >
                                    {ax.toUpperCase()}
                                  </button>
                                ))}
                              </div>
                            </div>
                            <label className="slider-row">
                              <span>Amplitude ({mod.amplitude.toFixed(2)})</span>
                              <input
                                type="range"
                                min={0}
                                max={1}
                                step={0.02}
                                value={mod.amplitude}
                                onChange={(e) =>
                                  onUpdateModifier(selected.id, mod.id, {
                                    amplitude: parseFloat(e.target.value),
                                  })
                                }
                              />
                            </label>
                            <label className="slider-row">
                              <span>Frequency ({mod.frequency.toFixed(1)})</span>
                              <input
                                type="range"
                                min={0.5}
                                max={10}
                                step={0.2}
                                value={mod.frequency}
                                onChange={(e) =>
                                  onUpdateModifier(selected.id, mod.id, {
                                    frequency: parseFloat(e.target.value),
                                  })
                                }
                              />
                            </label>
                          </>
                        )}

                        {mod.type === 'spherize' && (
                          <label className="slider-row">
                            <span>Factor ({mod.factor.toFixed(2)})</span>
                            <input
                              type="range"
                              min={0}
                              max={1}
                              step={0.05}
                              value={mod.factor}
                              onChange={(e) =>
                                onUpdateModifier(selected.id, mod.id, {
                                  factor: parseFloat(e.target.value),
                                })
                              }
                            />
                          </label>
                        )}

                        {mod.type === 'displace' && (
                          <>
                            <label className="slider-row">
                              <span>Strength ({mod.strength.toFixed(2)})</span>
                              <input
                                type="range"
                                min={-0.8}
                                max={0.8}
                                step={0.02}
                                value={mod.strength}
                                onChange={(e) =>
                                  onUpdateModifier(selected.id, mod.id, {
                                    strength: parseFloat(e.target.value),
                                  })
                                }
                              />
                            </label>
                            <label className="slider-row">
                              <span>Noise Scale ({mod.scale.toFixed(1)})</span>
                              <input
                                type="range"
                                min={0.5}
                                max={8}
                                step={0.2}
                                value={mod.scale}
                                onChange={(e) =>
                                  onUpdateModifier(selected.id, mod.id, {
                                    scale: parseFloat(e.target.value),
                                  })
                                }
                              />
                            </label>
                          </>
                        )}

                        {mod.type === 'wireframe' && (
                          <label className="slider-row">
                            <span>Strut Thickness ({mod.thickness.toFixed(3)})</span>
                            <input
                              type="range"
                              min={0.015}
                              max={0.2}
                              step={0.005}
                              value={mod.thickness}
                              onChange={(e) =>
                                onUpdateModifier(selected.id, mod.id, {
                                  thickness: parseFloat(e.target.value),
                                })
                              }
                            />
                          </label>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  className="apply-mods-btn"
                  onClick={() => onApplyModifiers(selected.id)}
                >
                  <Check size={14} /> Apply All Modifiers to Mesh
                </button>
              </>
            )}
          </div>
        ) : (
          /* Material Tab */
          <div className="prop-stack">
            <div className="color-row">
              <span>Base Color</span>
              <div className="color-picker-wrap">
                <input
                  type="color"
                  value={selected.material.color}
                  onChange={(e) =>
                    onUpdateMaterial(selected.id, { color: e.target.value })
                  }
                />
                <code>{selected.material.color}</code>
              </div>
            </div>

            <label className="slider-row">
              <span>Roughness ({selected.material.roughness.toFixed(2)})</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={selected.material.roughness}
                onChange={(e) =>
                  onUpdateMaterial(selected.id, {
                    roughness: parseFloat(e.target.value),
                  })
                }
              />
            </label>

            <label className="slider-row">
              <span>Metalness ({selected.material.metalness.toFixed(2)})</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={selected.material.metalness}
                onChange={(e) =>
                  onUpdateMaterial(selected.id, {
                    metalness: parseFloat(e.target.value),
                  })
                }
              />
            </label>

            <label className="slider-row">
              <span>Opacity ({selected.material.opacity.toFixed(2)})</span>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={selected.material.opacity}
                onChange={(e) =>
                  onUpdateMaterial(selected.id, {
                    opacity: parseFloat(e.target.value),
                  })
                }
              />
            </label>

            <div className="color-row">
              <span>Emissive Glow</span>
              <div className="color-picker-wrap">
                <input
                  type="color"
                  value={selected.material.emissive}
                  onChange={(e) =>
                    onUpdateMaterial(selected.id, { emissive: e.target.value })
                  }
                />
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={0.05}
                  value={selected.material.emissiveIntensity}
                  onChange={(e) =>
                    onUpdateMaterial(selected.id, {
                      emissiveIntensity: parseFloat(e.target.value),
                    })
                  }
                />
              </div>
            </div>

            <div className="toggle-row">
              <span>Flat Shading (Faceted)</span>
              <button
                type="button"
                role="switch"
                aria-checked={selected.material.flatShading}
                className={`lg-switch ${selected.material.flatShading ? 'on' : ''}`}
                onClick={() =>
                  onUpdateMaterial(selected.id, {
                    flatShading: !selected.material.flatShading,
                  })
                }
              >
                <span className="lg-switch-knob" />
              </button>
            </div>

            {/* Quick Material Swatches */}
            <div className="prop-group">
              <div className="prop-group-header">
                <span>Quick Presets</span>
              </div>
              <div className="swatch-grid">
                {[
                  { name: 'Studio Gray', color: '#7c8ba1', roughness: 0.45, metalness: 0.1 },
                  { name: 'Brushed Steel', color: '#cbd5e1', roughness: 0.25, metalness: 0.88 },
                  { name: 'Copper', color: '#d97757', roughness: 0.28, metalness: 0.85 },
                  { name: 'Matte Clay', color: '#c4a992', roughness: 0.82, metalness: 0.0 },
                  { name: 'Cobalt Gloss', color: '#3b82f6', roughness: 0.18, metalness: 0.25 },
                  { name: 'Emerald', color: '#10b981', roughness: 0.35, metalness: 0.2 },
                ].map((preset) => (
                  <button
                    key={preset.name}
                    className="swatch-btn"
                    onClick={() =>
                      onUpdateMaterial(selected.id, {
                        color: preset.color,
                        roughness: preset.roughness,
                        metalness: preset.metalness,
                      })
                    }
                  >
                    <span
                      className="swatch-dot"
                      style={{ background: preset.color }}
                    />
                    {preset.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
