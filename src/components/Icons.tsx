import React from 'react';
import {
  Cube,
  GlobeSimple,
  Polygon,
  Cylinder,
  Pill,
  Triangle,
  Lifebuoy,
  CircleDashed,
  GearSix,
  TriangleDashed,
  Parallelogram,
  GridFour,
  BoundingBox,
  PaintBrushBroad,
  PersonArmsSpread,
  DotsNine,
  LineSegment,
  Square,
  ArrowSquareUp,
  ArrowSquareDown,
  ArrowFatLinesUp,
  CornersIn,
  CornersOut,
  GridNine,
  CirclesFour,
  Scissors,
  FlipHorizontal,
  Asterisk,
  GitBranch,
  SubtractSquare,
  UniteSquare,
  GitMerge,
  WaveSine,
  Shuffle,
  ArrowUp,
  ArrowDown,
  ArrowsDownUp,
  CrosshairSimple,
  ArrowLineDown,
  ArrowsOutCardinal,
  ArrowsClockwise,
  ArrowsOutSimple,
  GlobeHemisphereWest,
  Magnet,
  ArrowCounterClockwise,
  ArrowClockwise,
  FilePlus,
  FloppyDisk,
  FolderOpen,
  UploadSimple,
  DownloadSimple,
  Eye,
  EyeSlash,
  Trash,
  Copy,
  Check,
  Plus,
  CaretDown,
  Sun,
  Moon,
  Question,
  Keyboard,
  X,
  SidebarSimple,
  SlidersHorizontal,
  Stack,
  Palette,
  SelectionAll,
  SelectionSlash,
  SelectionInverse,
  SelectionPlus,
  SelectionBackground,
  LinkSimple,
  Checkerboard,
  FrameCorners,
  DiceFive,
  Sparkle,
  Smiley,
  TShirt,
  HandPalm,
  Footprints,
  SpinnerGap,
} from '@phosphor-icons/react';

export interface IconProps {
  size?: number;
  className?: string;
  style?: React.CSSProperties;
}

function wrap(
  Comp: React.ComponentType<{
    size?: number;
    weight?: 'duotone';
    className?: string;
    style?: React.CSSProperties;
  }>,
  extraStyle?: React.CSSProperties
): React.FC<IconProps> {
  return ({ size = 15, className, style }) => (
    <Comp
      size={size}
      weight="duotone"
      className={className}
      style={{ flexShrink: 0, ...extraStyle, ...style }}
    />
  );
}

/* ==================== 3D PRIMITIVES ==================== */
export const CubeIcon = wrap(Cube);
export const SphereIcon = wrap(GlobeSimple);
export const IcosphereIcon = wrap(Polygon);
export const CylinderIcon = wrap(Cylinder);
export const CapsuleIcon = wrap(Pill);
export const ConeIcon = wrap(TriangleDashed);
export const TorusIcon = wrap(Lifebuoy);
export const TubeIcon = wrap(CircleDashed);
export const GearIcon = wrap(GearSix);
export const PyramidIcon = wrap(Triangle);
export const PlaneIcon = wrap(Parallelogram);
export const GridMeshIcon = wrap(GridFour);

/* ==================== MODES & SUB-OBJECT ==================== */
export const EditModeIcon = wrap(BoundingBox);
export const SculptModeIcon = wrap(PaintBrushBroad);
export const HumanModeIcon = wrap(PersonArmsSpread);
export const VertexIcon = wrap(DotsNine);
export const EdgeIcon = wrap(LineSegment);
export const FaceIcon = wrap(Square);

/* ==================== 3D MODELING OPERATIONS ==================== */
export const ExtrudeIcon = wrap(ArrowSquareUp);
export const IntrudeIcon = wrap(ArrowSquareDown);
export const ExtrudeTaperIcon = wrap(ArrowFatLinesUp);
export const InsetIcon = wrap(CornersIn);
export const BevelIcon = wrap(CornersOut);
export const SubdivideIcon = wrap(GridNine);
export const SmoothSubdivIcon = wrap(CirclesFour);
export const LoopCutIcon = wrap(Scissors);
export const SymmetrizeIcon = wrap(FlipHorizontal);
export const PokeIcon = wrap(Asterisk);
export const BridgeIcon = wrap(GitBranch);
export const TriangulateIcon = wrap(Triangle);
export const RipIcon = wrap(SubtractSquare);
export const SeparateIcon = wrap(SelectionBackground);
export const JoinIcon = wrap(UniteSquare);
export const MergeIcon = wrap(GitMerge);
export const SmoothIcon = wrap(WaveSine);
export const RandomizeIcon = wrap(Shuffle);
export const NormalsIcon = wrap(ArrowUp);
export const FlipNormalsIcon = wrap(ArrowsDownUp);
export const OriginIcon = wrap(CrosshairSimple);
export const DropFloorIcon = wrap(ArrowLineDown);

/* ==================== TRANSFORMS & VIEWPORT ==================== */
export const MoveIcon = wrap(ArrowsOutCardinal);
export const RotateIcon = wrap(ArrowsClockwise);
export const ScaleIcon = wrap(ArrowsOutSimple);
export const WorldIcon = wrap(GlobeHemisphereWest);
export const SnapIcon = wrap(Magnet);

/* ==================== GENERAL STUDIO UI ==================== */
export const UndoIcon = wrap(ArrowCounterClockwise);
export const RedoIcon = wrap(ArrowClockwise);
export const FileNewIcon = wrap(FilePlus);
export const SaveIcon = wrap(FloppyDisk);
export const FolderOpenIcon = wrap(FolderOpen);
export const ImportIcon = wrap(UploadSimple);
export const ExportIcon = wrap(DownloadSimple);
export const EyeIcon = wrap(Eye);
export const EyeOffIcon = wrap(EyeSlash);
export const TrashIcon = wrap(Trash);
export const CopyIcon = wrap(Copy);
export const CheckIcon = wrap(Check);
export const PlusIcon = wrap(Plus);
export const ChevronDownIcon = wrap(CaretDown);
export const ArrowUpIcon = wrap(ArrowUp);
export const ArrowDownIcon = wrap(ArrowDown);
export const ResetIcon = wrap(ArrowCounterClockwise);
export const SunIcon = wrap(Sun);
export const MoonIcon = wrap(Moon);
export const HelpIcon = wrap(Question);
export const KeyboardIcon = wrap(Keyboard);
export const CloseIcon = wrap(X);
export const PanelLeftCloseIcon = wrap(SidebarSimple);
export const PanelLeftOpenIcon = wrap(SidebarSimple);
export const PanelRightCloseIcon = wrap(SidebarSimple, { transform: 'scaleX(-1)' });
export const PanelRightOpenIcon = wrap(SidebarSimple, { transform: 'scaleX(-1)' });
export const SlidersIcon = wrap(SlidersHorizontal);
export const ModifiersIcon = wrap(Stack);
export const MaterialIcon = wrap(Palette);
export const SelectAllIcon = wrap(SelectionAll);
export const SelectNoneIcon = wrap(SelectionSlash);
export const InvertSelIcon = wrap(SelectionInverse);
export const GrowSelIcon = wrap(SelectionPlus);
export const ShrinkSelIcon = wrap(CornersIn);
export const LinkedIcon = wrap(LinkSimple);
export const CheckerIcon = wrap(Checkerboard);
export const BoundaryIcon = wrap(FrameCorners);
export const DiceIcon = wrap(DiceFive);
export const PresetStarIcon = wrap(Sparkle);
export const SmileIcon = wrap(Smiley);
export const OutfitIcon = wrap(TShirt);
export const PoseIcon = wrap(PersonArmsSpread);
export const HandIcon = wrap(HandPalm);
export const FootIcon = wrap(Footprints);
export const LoaderIcon = wrap(SpinnerGap);
