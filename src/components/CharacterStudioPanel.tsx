import React, { useState } from 'react';
import {
  HumanModeIcon as User,
  DiceIcon as Dices,
  ResetIcon as RotateCcw,
  LoaderIcon as Loader2,
  HandIcon as Hand,
  FootIcon as Footprints,
  PresetStarIcon as Sparkles,
  SmileIcon as Smile,
  OutfitIcon as Shirt,
  PoseIcon as Accessibility,
  SlidersIcon as Sliders,
  ExportIcon as Download,
} from './Icons';
import {
  CHARACTER_ARCHETYPES,
  CHARACTER_PRESETS,
  CharacterArchetypeId,
  CharacterMorphParams,
  CharacterPartOption,
  ExpressionId,
  FacialHairId,
  HAIR_COLORS,
  HairStyleId,
  OutfitId,
  POSE_PRESETS,
  PosePresetId,
  SKIN_TONES,
} from '../engine/characterGenerator';

interface CharacterStudioPanelProps {
  charParams: CharacterMorphParams;
  charLoading: boolean;
  onUpdateCharParams: (patch: Partial<CharacterMorphParams>) => void;
  onApplyPreset: (patch: Partial<CharacterMorphParams>) => void;
  onGenerateCharacter: () => void;
  onRandomizeCharacter: () => void;
  onResetCharParams: () => void;
  onSpawnCharacterPart: (part: CharacterPartOption) => void;
  onQuickExport: (fmt: 'glb' | 'obj' | 'usdz') => void;
}

type StudioTab = 'base' | 'body' | 'face' | 'style' | 'pose';

export const CharacterStudioPanel: React.FC<CharacterStudioPanelProps> = ({
  charParams,
  charLoading,
  onUpdateCharParams,
  onApplyPreset,
  onGenerateCharacter,
  onRandomizeCharacter,
  onResetCharParams,
  onSpawnCharacterPart,
  onQuickExport,
}) => {
  const [tab, setTab] = useState<StudioTab>('base');

  const activeArch =
    CHARACTER_ARCHETYPES.find((a) => a.id === charParams.archetype) ??
    CHARACTER_ARCHETYPES[0];

  const pct = (v: number) => `${v >= 0 ? '+' : ''}${Math.round(v * 100)}%`;

  return (
    <div className="panel-section scrollable-tools" style={{ gap: 8 }}>
      {/* Top Action Bar */}
      <div className="tool-card" style={{ padding: 7, gap: 6 }}>
        <button
          className="tool-btn primary"
          disabled={charLoading}
          onClick={onGenerateCharacter}
        >
          {charLoading ? <Loader2 size={13} /> : <User size={13} />}
          {charLoading ? 'Loading Mesh...' : 'Spawn New Human'}
        </button>
        <div className="pill-grid-2">
          <button
            className="mini-btn"
            disabled={charLoading}
            onClick={onRandomizeCharacter}
          >
            <Dices size={12} /> Randomize
          </button>
          <button className="mini-btn" onClick={onResetCharParams}>
            <RotateCcw size={12} /> Reset
          </button>
        </div>
      </div>

      {/* 5-Tab Human Studio Switcher */}
      <div className="segmented-control five">
        {(
          [
            ['base', 'Base'],
            ['body', 'Body'],
            ['face', 'Face'],
            ['style', 'Style'],
            ['pose', 'Pose'],
          ] as [StudioTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            className={tab === id ? 'active' : ''}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ==================== BASE TAB ==================== */}
      {tab === 'base' && (
        <>
          <div className="section-label" style={{ marginBottom: 2 }}>
            Archetype (Starter Kit)
          </div>
          <select
            value={charParams.archetype}
            onChange={(e) =>
              onUpdateCharParams({
                archetype: e.target.value as CharacterArchetypeId,
              })
            }
            className="lg-select-pill"
          >
            {CHARACTER_ARCHETYPES.map((a) => (
              <option key={a.id} value={a.id}>
                {a.category} · {a.label}
              </option>
            ))}
          </select>

          <div className="section-label" style={{ marginTop: 4, marginBottom: 2 }}>
            Age & Gender Blend
          </div>
          <div className="tool-card" style={{ padding: '9px 10px', gap: 9 }}>
            <label className="slider-row">
              <span>
                Age (
                {charParams.age < -0.2
                  ? 'Youth'
                  : charParams.age > 0.3
                  ? 'Elder'
                  : 'Adult'}
                )
              </span>
              <input
                type="range"
                min={-1}
                max={1}
                step={0.05}
                value={charParams.age}
                onChange={(e) =>
                  onUpdateCharParams({ age: parseFloat(e.target.value) })
                }
              />
            </label>
            <label className="slider-row">
              <span>Feminine ↔ Masculine ({pct(charParams.genderBlend)})</span>
              <input
                type="range"
                min={-1}
                max={1}
                step={0.05}
                value={charParams.genderBlend}
                onChange={(e) =>
                  onUpdateCharParams({ genderBlend: parseFloat(e.target.value) })
                }
              />
            </label>
          </div>

          <div className="section-label" style={{ marginTop: 4, marginBottom: 2 }}>
            <Sparkles size={11} style={{ verticalAlign: -1, marginRight: 4 }} />
            Character Presets (8)
          </div>
          <div className="pill-grid-2">
            {CHARACTER_PRESETS.map((p) => (
              <button
                key={p.name}
                className="mini-btn"
                disabled={charLoading}
                onClick={() => onApplyPreset(p.patch)}
              >
                {p.name}
              </button>
            ))}
          </div>

          <div className="section-label" style={{ marginTop: 6, marginBottom: 2 }}>
            <Download size={11} style={{ verticalAlign: -1, marginRight: 4 }} />
            Quick Export Human
          </div>
          <div className="pill-grid-3">
            <button className="mini-btn" onClick={() => onQuickExport('glb')}>
              .GLB
            </button>
            <button className="mini-btn" onClick={() => onQuickExport('obj')}>
              .OBJ
            </button>
            <button className="mini-btn" onClick={() => onQuickExport('usdz')}>
              .USDZ
            </button>
          </div>
        </>
      )}

      {/* ==================== BODY TAB ==================== */}
      {tab === 'body' && (
        <>
          <div className="section-label" style={{ marginBottom: 2 }}>
            <Sliders size={11} style={{ verticalAlign: -1, marginRight: 4 }} />
            Body Proportions (14 Sliders)
          </div>
          <div className="tool-card" style={{ padding: '9px 10px', gap: 8 }}>
            <label className="slider-row">
              <span>Height ({Math.round(charParams.height * 100)}%)</span>
              <input
                type="range"
                min={0.75}
                max={1.3}
                step={0.02}
                value={charParams.height}
                onChange={(e) =>
                  onUpdateCharParams({ height: parseFloat(e.target.value) })
                }
              />
            </label>
            <label className="slider-row">
              <span>Weight / Body Fat ({pct(charParams.build)})</span>
              <input
                type="range"
                min={-0.3}
                max={0.45}
                step={0.02}
                value={charParams.build}
                onChange={(e) =>
                  onUpdateCharParams({ build: parseFloat(e.target.value) })
                }
              />
            </label>
            <label className="slider-row">
              <span>Muscle / Athletic ({Math.round(charParams.muscle * 100)}%)</span>
              <input
                type="range"
                min={0}
                max={0.6}
                step={0.02}
                value={charParams.muscle}
                onChange={(e) =>
                  onUpdateCharParams({ muscle: parseFloat(e.target.value) })
                }
              />
            </label>
            <label className="slider-row">
              <span>Belly / Torso ({pct(charParams.belly)})</span>
              <input
                type="range"
                min={-0.15}
                max={0.45}
                step={0.02}
                value={charParams.belly}
                onChange={(e) =>
                  onUpdateCharParams({ belly: parseFloat(e.target.value) })
                }
              />
            </label>
            <label className="slider-row">
              <span>Shoulders ({pct(charParams.shoulders)})</span>
              <input
                type="range"
                min={-0.25}
                max={0.35}
                step={0.02}
                value={charParams.shoulders}
                onChange={(e) =>
                  onUpdateCharParams({ shoulders: parseFloat(e.target.value) })
                }
              />
            </label>
            <label className="slider-row">
              <span>Chest Depth ({pct(charParams.chestDepth)})</span>
              <input
                type="range"
                min={-0.2}
                max={0.35}
                step={0.02}
                value={charParams.chestDepth}
                onChange={(e) =>
                  onUpdateCharParams({ chestDepth: parseFloat(e.target.value) })
                }
              />
            </label>
            <label className="slider-row">
              <span>Waist ({pct(charParams.waist)})</span>
              <input
                type="range"
                min={-0.25}
                max={0.3}
                step={0.02}
                value={charParams.waist}
                onChange={(e) =>
                  onUpdateCharParams({ waist: parseFloat(e.target.value) })
                }
              />
            </label>
            <label className="slider-row">
              <span>Hips ({pct(charParams.hips)})</span>
              <input
                type="range"
                min={-0.2}
                max={0.35}
                step={0.02}
                value={charParams.hips}
                onChange={(e) =>
                  onUpdateCharParams({ hips: parseFloat(e.target.value) })
                }
              />
            </label>
            <label className="slider-row">
              <span>Head Scale ({Math.round(charParams.headScale * 100)}%)</span>
              <input
                type="range"
                min={0.75}
                max={1.35}
                step={0.02}
                value={charParams.headScale}
                onChange={(e) =>
                  onUpdateCharParams({ headScale: parseFloat(e.target.value) })
                }
              />
            </label>
            <label className="slider-row">
              <span>Neck Length ({pct(charParams.neckLength)})</span>
              <input
                type="range"
                min={-0.25}
                max={0.3}
                step={0.02}
                value={charParams.neckLength}
                onChange={(e) =>
                  onUpdateCharParams({ neckLength: parseFloat(e.target.value) })
                }
              />
            </label>
            <label className="slider-row">
              <span>Arm Thickness ({pct(charParams.armThickness)})</span>
              <input
                type="range"
                min={-0.25}
                max={0.35}
                step={0.02}
                value={charParams.armThickness}
                onChange={(e) =>
                  onUpdateCharParams({ armThickness: parseFloat(e.target.value) })
                }
              />
            </label>
            <label className="slider-row">
              <span>Leg Length ({Math.round(charParams.legLength * 100)}%)</span>
              <input
                type="range"
                min={0.8}
                max={1.25}
                step={0.02}
                value={charParams.legLength}
                onChange={(e) =>
                  onUpdateCharParams({ legLength: parseFloat(e.target.value) })
                }
              />
            </label>
            <label className="slider-row">
              <span>Leg Thickness ({pct(charParams.legThickness)})</span>
              <input
                type="range"
                min={-0.25}
                max={0.35}
                step={0.02}
                value={charParams.legThickness}
                onChange={(e) =>
                  onUpdateCharParams({ legThickness: parseFloat(e.target.value) })
                }
              />
            </label>
            <label className="slider-row">
              <span>Posture Arch ({pct(charParams.postureArch)})</span>
              <input
                type="range"
                min={-0.25}
                max={0.25}
                step={0.02}
                value={charParams.postureArch}
                onChange={(e) =>
                  onUpdateCharParams({ postureArch: parseFloat(e.target.value) })
                }
              />
            </label>
          </div>
        </>
      )}

      {/* ==================== FACE TAB ==================== */}
      {tab === 'face' && (
        <>
          <div className="section-label" style={{ marginBottom: 2 }}>
            <Smile size={11} style={{ verticalAlign: -1, marginRight: 4 }} />
            Facial Expressions (6)
          </div>
          <div className="pill-grid-3">
            {(
              [
                ['neutral', 'Neutral'],
                ['smile', 'Smile'],
                ['stern', 'Stern'],
                ['angry', 'Angry'],
                ['sad', 'Sad'],
                ['surprised', 'Surprised'],
              ] as [ExpressionId, string][]
            ).map(([ex, label]) => (
              <button
                key={ex}
                className={`tool-btn ${charParams.expression === ex ? 'primary' : ''}`}
                style={{ justifyContent: 'center', height: 27, padding: '0 4px', fontSize: 10.5 }}
                onClick={() => onUpdateCharParams({ expression: ex })}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="section-label" style={{ marginTop: 4, marginBottom: 2 }}>
            Facial Sculpting (8 Sliders)
          </div>
          <div className="tool-card" style={{ padding: '9px 10px', gap: 9 }}>
            <label className="slider-row">
              <span>Face Width ({pct(charParams.faceWidth)})</span>
              <input
                type="range"
                min={-0.25}
                max={0.3}
                step={0.02}
                value={charParams.faceWidth}
                onChange={(e) =>
                  onUpdateCharParams({ faceWidth: parseFloat(e.target.value) })
                }
              />
            </label>
            <label className="slider-row">
              <span>Jaw Width ({pct(charParams.jawWidth)})</span>
              <input
                type="range"
                min={-0.3}
                max={0.35}
                step={0.02}
                value={charParams.jawWidth}
                onChange={(e) =>
                  onUpdateCharParams({ jawWidth: parseFloat(e.target.value) })
                }
              />
            </label>
            <label className="slider-row">
              <span>Chin Length ({pct(charParams.chinLength)})</span>
              <input
                type="range"
                min={-0.25}
                max={0.3}
                step={0.02}
                value={charParams.chinLength}
                onChange={(e) =>
                  onUpdateCharParams({ chinLength: parseFloat(e.target.value) })
                }
              />
            </label>
            <label className="slider-row">
              <span>Cheekbones ({pct(charParams.cheekbones)})</span>
              <input
                type="range"
                min={-0.25}
                max={0.35}
                step={0.02}
                value={charParams.cheekbones}
                onChange={(e) =>
                  onUpdateCharParams({ cheekbones: parseFloat(e.target.value) })
                }
              />
            </label>
            <label className="slider-row">
              <span>Nose Bridge ({pct(charParams.noseBridge)})</span>
              <input
                type="range"
                min={-0.25}
                max={0.35}
                step={0.02}
                value={charParams.noseBridge}
                onChange={(e) =>
                  onUpdateCharParams({ noseBridge: parseFloat(e.target.value) })
                }
              />
            </label>
            <label className="slider-row">
              <span>Brow Ridge ({pct(charParams.browRidge)})</span>
              <input
                type="range"
                min={-0.2}
                max={0.35}
                step={0.02}
                value={charParams.browRidge}
                onChange={(e) =>
                  onUpdateCharParams({ browRidge: parseFloat(e.target.value) })
                }
              />
            </label>
            <label className="slider-row">
              <span>Forehead Height ({pct(charParams.foreheadHeight)})</span>
              <input
                type="range"
                min={-0.2}
                max={0.3}
                step={0.02}
                value={charParams.foreheadHeight}
                onChange={(e) =>
                  onUpdateCharParams({ foreheadHeight: parseFloat(e.target.value) })
                }
              />
            </label>
            <label className="slider-row">
              <span>Ear Size ({pct(charParams.earSize)})</span>
              <input
                type="range"
                min={-0.25}
                max={0.4}
                step={0.02}
                value={charParams.earSize}
                onChange={(e) =>
                  onUpdateCharParams({ earSize: parseFloat(e.target.value) })
                }
              />
            </label>
          </div>
        </>
      )}

      {/* ==================== STYLE TAB ==================== */}
      {tab === 'style' && (
        <>
          <div className="section-label" style={{ marginBottom: 2 }}>
            Skin Tone & Sheen
          </div>
          <div className="swatch-grid">
            {SKIN_TONES.map((tone) => (
              <button
                key={tone.name}
                className="swatch-btn"
                onClick={() => onUpdateCharParams({ skinColor: tone.color })}
              >
                <span className="swatch-dot" style={{ background: tone.color }} />
                {tone.name}
              </button>
            ))}
          </div>
          <div className="tool-card" style={{ padding: '8px 10px' }}>
            <label className="slider-row">
              <span>Skin Roughness ({charParams.skinRoughness.toFixed(2)})</span>
              <input
                type="range"
                min={0.25}
                max={0.9}
                step={0.03}
                value={charParams.skinRoughness}
                onChange={(e) =>
                  onUpdateCharParams({ skinRoughness: parseFloat(e.target.value) })
                }
              />
            </label>
          </div>

          <div className="section-label" style={{ marginTop: 4, marginBottom: 2 }}>
            3D Hairstyles (12)
          </div>
          <div className="pill-grid-2">
            {(
              [
                ['none', 'Bald'],
                ['short', 'Short Crop'],
                ['sidepart', 'Side Part'],
                ['spiky', 'Spiky Anime'],
                ['bob', 'Bob Cut'],
                ['long', 'Long Flow'],
                ['ponytail', 'Ponytail'],
                ['twintails', 'Twin Tails'],
                ['bun', 'Top Bun'],
                ['mohawk', 'Mohawk'],
                ['curly', 'Curly'],
                ['afro', 'Afro'],
              ] as [HairStyleId, string][]
            ).map(([h, label]) => (
              <button
                key={h}
                className={`tool-btn ${charParams.hairStyle === h ? 'primary' : ''}`}
                style={{ justifyContent: 'center', height: 26, padding: '0 6px', fontSize: 10.5 }}
                onClick={() => onUpdateCharParams({ hairStyle: h })}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="section-label" style={{ marginTop: 4, marginBottom: 2 }}>
            Facial Hair
          </div>
          <div className="pill-grid-4">
            {(
              [
                ['none', 'None'],
                ['mustache', 'Stache'],
                ['goatee', 'Goatee'],
                ['beard', 'Beard'],
              ] as [FacialHairId, string][]
            ).map(([fh, label]) => (
              <button
                key={fh}
                className={`mini-btn ${charParams.facialHair === fh ? 'active-pill' : ''}`}
                onClick={() => onUpdateCharParams({ facialHair: fh })}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="pill-grid-4">
            {HAIR_COLORS.map((hc) => (
              <button
                key={hc.name}
                className="mini-btn"
                title={hc.name}
                onClick={() => onUpdateCharParams({ hairColor: hc.color })}
              >
                <span className="swatch-dot" style={{ background: hc.color }} />
              </button>
            ))}
          </div>

          <div className="section-label" style={{ marginTop: 4, marginBottom: 2 }}>
            <Shirt size={11} style={{ verticalAlign: -1, marginRight: 4 }} />
            Clothing & Gear (13)
          </div>
          <div className="pill-grid-2">
            {(
              [
                ['none', 'Base Mesh'],
                ['tshirt', 'T-Shirt'],
                ['jacket', 'Jacket'],
                ['pants', 'Pants'],
                ['skirt', 'Skirt'],
                ['cape', 'Hero Cape'],
                ['pauldrons', 'Armor Pads'],
                ['visor', 'Sci-Fi Visor'],
                ['belt', 'Utility Belt'],
                ['scarf', 'Scarf'],
                ['backpack', 'Backpack'],
                ['crown', 'Crown'],
                ['wings', 'Wings'],
              ] as [OutfitId, string][]
            ).map(([o, label]) => (
              <button
                key={o}
                className={`tool-btn ${charParams.outfit === o ? 'primary' : ''}`}
                style={{ justifyContent: 'center', height: 26, padding: '0 6px', fontSize: 10.5 }}
                onClick={() => onUpdateCharParams({ outfit: o })}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="color-row" style={{ padding: '2px 4px' }}>
            <span>Outfit Color</span>
            <div className="color-picker-wrap">
              <input
                type="color"
                value={charParams.outfitColor}
                onChange={(e) =>
                  onUpdateCharParams({ outfitColor: e.target.value })
                }
              />
              <code>{charParams.outfitColor}</code>
            </div>
          </div>

          <div className="section-label" style={{ marginTop: 4, marginBottom: 2 }}>
            Starter Kit Parts ({activeArch.id})
          </div>
          <div className="pill-grid-2">
            {activeArch.hands.map((part) => (
              <button
                key={part.id}
                className="mini-btn"
                disabled={charLoading}
                onClick={() => onSpawnCharacterPart(part)}
              >
                <Hand size={11} /> {part.id}
              </button>
            ))}
            {activeArch.feet.map((part) => (
              <button
                key={part.id}
                className="mini-btn"
                disabled={charLoading}
                onClick={() => onSpawnCharacterPart(part)}
              >
                <Footprints size={11} /> {part.id}
              </button>
            ))}
          </div>
        </>
      )}

      {/* ==================== POSE TAB ==================== */}
      {tab === 'pose' && (
        <>
          <div className="section-label" style={{ marginBottom: 2 }}>
            <Accessibility size={11} style={{ verticalAlign: -1, marginRight: 4 }} />
            Pose Presets (8)
          </div>
          <div className="pill-grid-2">
            {(Object.keys(POSE_PRESETS) as PosePresetId[]).map((pid) => {
              const p = POSE_PRESETS[pid];
              return (
                <button
                  key={pid}
                  className={`tool-btn ${charParams.posePreset === pid ? 'primary' : ''}`}
                  style={{ justifyContent: 'center', height: 27, padding: '0 6px', fontSize: 10.5 }}
                  onClick={() =>
                    onUpdateCharParams({
                      posePreset: pid,
                      armRaise: p.armRaise,
                      headYaw: p.headYaw,
                      headPitch: p.headPitch,
                      torsoTwist: p.torsoTwist,
                      stanceWidth: p.stanceWidth,
                      legStride: p.legStride,
                    })
                  }
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          <div className="section-label" style={{ marginTop: 4, marginBottom: 2 }}>
            Manual Pose Controls
          </div>
          <div className="tool-card" style={{ padding: '9px 10px', gap: 9 }}>
            <label className="slider-row">
              <span>Arm Raise ({charParams.armRaise}°)</span>
              <input
                type="range"
                min={-45}
                max={80}
                step={2}
                value={charParams.armRaise}
                onChange={(e) =>
                  onUpdateCharParams({ armRaise: parseFloat(e.target.value) })
                }
              />
            </label>
            <label className="slider-row">
              <span>Head Turn / Yaw ({charParams.headYaw}°)</span>
              <input
                type="range"
                min={-45}
                max={45}
                step={2}
                value={charParams.headYaw}
                onChange={(e) =>
                  onUpdateCharParams({ headYaw: parseFloat(e.target.value) })
                }
              />
            </label>
            <label className="slider-row">
              <span>Head Tilt / Pitch ({charParams.headPitch}°)</span>
              <input
                type="range"
                min={-25}
                max={25}
                step={1}
                value={charParams.headPitch}
                onChange={(e) =>
                  onUpdateCharParams({ headPitch: parseFloat(e.target.value) })
                }
              />
            </label>
            <label className="slider-row">
              <span>Torso Twist ({charParams.torsoTwist}°)</span>
              <input
                type="range"
                min={-35}
                max={35}
                step={2}
                value={charParams.torsoTwist}
                onChange={(e) =>
                  onUpdateCharParams({ torsoTwist: parseFloat(e.target.value) })
                }
              />
            </label>
            <label className="slider-row">
              <span>Stance Width ({pct(charParams.stanceWidth)})</span>
              <input
                type="range"
                min={-0.15}
                max={0.3}
                step={0.02}
                value={charParams.stanceWidth}
                onChange={(e) =>
                  onUpdateCharParams({ stanceWidth: parseFloat(e.target.value) })
                }
              />
            </label>
            <label className="slider-row">
              <span>Leg Stride / Walk ({pct(charParams.legStride)})</span>
              <input
                type="range"
                min={-0.35}
                max={0.35}
                step={0.02}
                value={charParams.legStride}
                onChange={(e) =>
                  onUpdateCharParams({ legStride: parseFloat(e.target.value) })
                }
              />
            </label>
          </div>
        </>
      )}
    </div>
  );
};
