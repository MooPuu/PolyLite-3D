import React from 'react';

export interface IconProps {
  size?: number;
  className?: string;
  style?: React.CSSProperties;
}

const Svg: React.FC<
  IconProps & { children: React.ReactNode }
> = ({ size = 15, className, style, children }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.75}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    style={{ flexShrink: 0, ...style }}
  >
    {children}
  </svg>
);

const DUO = { fill: 'currentColor', fillOpacity: 0.16 };

/* ==================== 3D PRIMITIVES ==================== */

export const CubeIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M12 3L4 7.5v9L12 21l8-4.5v-9L12 3z" {...DUO} />
    <path d="M12 12l8-4.5M12 12v9M12 12L4 7.5" />
  </Svg>
);

export const SphereIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" {...DUO} />
    <ellipse cx="12" cy="12" rx="4.2" ry="9" />
    <path d="M3.5 12h17" />
  </Svg>
);

export const IcosphereIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <polygon points="12 2.5 20.5 7.5 20.5 16.5 12 21.5 3.5 16.5 3.5 7.5" {...DUO} />
    <path d="M12 2.5l4.5 7.5-9 0L12 2.5zM7.5 10L3.5 16.5M16.5 10l4 6.5M7.5 10l4.5 11.5L16.5 10" />
  </Svg>
);

export const CylinderIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <ellipse cx="12" cy="6" rx="7" ry="3" {...DUO} />
    <path d="M5 6v12c0 1.66 3.13 3 7 3s7-1.34 7-3V6" />
  </Svg>
);

export const CapsuleIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <rect x="7" y="3" width="10" height="18" rx="5" {...DUO} />
    <path d="M7 9h10M7 15h10" />
  </Svg>
);

export const ConeIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M12 3L4.5 18c0 1.66 3.36 3 7.5 3s7.5-1.34 7.5-3L12 3z" {...DUO} />
    <ellipse cx="12" cy="18" rx="7.5" ry="2.6" />
  </Svg>
);

export const TorusIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <ellipse cx="12" cy="12" rx="9" ry="5.5" {...DUO} />
    <ellipse cx="12" cy="12" rx="3.8" ry="2" fill="none" />
  </Svg>
);

export const TubeIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <ellipse cx="12" cy="6.5" rx="7.5" ry="3" {...DUO} />
    <ellipse cx="12" cy="6.5" rx="3.5" ry="1.3" fill="none" />
    <path d="M4.5 6.5v11c0 1.66 3.36 3 7.5 3s7.5-1.34 7.5-3v-11" />
  </Svg>
);

export const GearIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="3.2" />
    <path
      d="M12 2.8l1.3 2.1a7 7 0 012.3.9l2.3-.6 1.2 2.1-1.6 1.8a7 7 0 010 2.8l1.6 1.8-1.2 2.1-2.3-.6a7 7 0 01-2.3.9L12 21.2l-1.3-2.1a7 7 0 01-2.3-.9l-2.3.6-1.2-2.1 1.6-1.8a7 7 0 010-2.8L4.9 7.3l1.2-2.1 2.3.6a7 7 0 012.3-.9L12 2.8z"
      {...DUO}
    />
  </Svg>
);

export const PyramidIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M12 3L3.5 17.5 12 21l8.5-3.5L12 3z" {...DUO} />
    <path d="M12 3v18" />
  </Svg>
);

export const PlaneIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <polygon points="3 15 12 10 21 15 12 20" {...DUO} />
  </Svg>
);

export const GridMeshIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <rect x="3.5" y="3.5" width="17" height="17" rx="2" {...DUO} />
    <path d="M9.2 3.5v17M14.8 3.5v17M3.5 9.2h17M3.5 14.8h17" />
  </Svg>
);

/* ==================== MODES & SUB-OBJECT ==================== */

export const EditModeIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <rect x="4.5" y="4.5" width="15" height="15" rx="1.5" {...DUO} />
    <circle cx="4.5" cy="4.5" r="1.8" fill="currentColor" />
    <circle cx="19.5" cy="4.5" r="1.8" fill="currentColor" />
    <circle cx="4.5" cy="19.5" r="1.8" fill="currentColor" />
    <circle cx="19.5" cy="19.5" r="1.8" fill="currentColor" />
  </Svg>
);

export const SculptModeIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M18.5 4.5a2.1 2.1 0 013 3L11 18l-4.5 1.5L8 15 18.5 4.5z" {...DUO} />
    <path d="M4 20.5c2 0 3.5-.8 4.5-1.8" />
  </Svg>
);

export const HumanModeIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="6" r="3" {...DUO} />
    <path d="M6.5 11.5l5.5-1 5.5 1M12 10.5v5.5M12 16l-3 5M12 16l3 5" />
  </Svg>
);

export const VertexIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M5 17V7l7-3 7 3v10" opacity="0.45" />
    <circle cx="12" cy="4" r="2.6" fill="currentColor" />
    <circle cx="5" cy="17" r="2" fill="currentColor" />
    <circle cx="19" cy="17" r="2" fill="currentColor" />
  </Svg>
);

export const EdgeIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M5 18L19 6" strokeWidth={2.5} />
    <circle cx="5" cy="18" r="2" {...DUO} />
    <circle cx="19" cy="6" r="2" {...DUO} />
  </Svg>
);

export const FaceIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <polygon points="5 7 19 7 19 19 5 19" fill="currentColor" fillOpacity="0.32" />
    <path d="M5 7l3-3h11l-3 3" opacity="0.5" />
  </Svg>
);

/* ==================== 3D MODELING OPERATIONS ==================== */

export const ExtrudeIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <polygon points="4 16 12 20 20 16 12 12" opacity="0.45" />
    <polygon points="4 10 12 14 20 10 12 6" {...DUO} />
    <path d="M4 10v6M20 10v6M12 14v6M12 6V2.5M9.5 4.5L12 2l2.5 2.5" />
  </Svg>
);

export const IntrudeIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <rect x="3.5" y="4.5" width="17" height="15" rx="1.5" opacity="0.45" />
    <rect x="7" y="10" width="10" height="7" rx="1" {...DUO} />
    <path d="M12 3v6M9.5 6.8L12 9.3l2.5-2.5" />
  </Svg>
);

export const ExtrudeTaperIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M4 19l3-11h10l3 11H4z" {...DUO} />
    <path d="M12 8V3M9.5 5L12 2.5 14.5 5" />
  </Svg>
);

export const InsetIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <rect x="3.5" y="3.5" width="17" height="17" rx="2" />
    <rect x="8" y="8" width="8" height="8" rx="1" {...DUO} />
    <path d="M3.5 3.5L8 8M20.5 3.5L16 8M3.5 20.5L8 16M20.5 20.5L16 16" opacity="0.55" />
  </Svg>
);

export const BevelIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M4 20V9l5-5h11" />
    <path d="M9 4l4 4-5 5-4-4" {...DUO} />
    <path d="M13 8h7M8 13v7" opacity="0.55" />
  </Svg>
);

export const SubdivideIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <rect x="3.5" y="3.5" width="17" height="17" rx="2" {...DUO} />
    <path d="M12 3.5v17M3.5 12h17" />
  </Svg>
);

export const SmoothSubdivIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <rect x="3.5" y="3.5" width="17" height="17" rx="7" {...DUO} />
    <path d="M12 3.5v17M3.5 12h17" />
  </Svg>
);

export const LoopCutIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <rect x="4" y="4" width="16" height="16" rx="2" {...DUO} />
    <path d="M12 2v20" strokeDasharray="3 2.5" />
  </Svg>
);

export const SymmetrizeIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M12 3v18" strokeDasharray="2.5 2.5" />
    <path d="M9 6L4 12l5 6V6z" {...DUO} />
    <path d="M15 6l5 6-5 6V6z" />
  </Svg>
);

export const PokeIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <rect x="4" y="4" width="16" height="16" rx="1.5" {...DUO} />
    <path d="M4 4l16 16M20 4L4 20" />
    <circle cx="12" cy="12" r="2" fill="currentColor" />
  </Svg>
);

export const BridgeIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <rect x="3" y="6" width="5" height="12" rx="1" {...DUO} />
    <rect x="16" y="6" width="5" height="12" rx="1" {...DUO} />
    <path d="M8 9h8M8 15h8" />
  </Svg>
);

export const TriangulateIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <polygon points="12 4 20 19 4 19" {...DUO} />
    <path d="M12 4v15" />
  </Svg>
);

export const RipIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M4 6l6 2-2 4 2 4-6 2V6z" {...DUO} />
    <path d="M20 6l-6 2 2 4-2 4 6 2V6z" {...DUO} />
  </Svg>
);

export const SeparateIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <rect x="3.5" y="3.5" width="9" height="9" rx="1.5" {...DUO} />
    <rect x="11.5" y="11.5" width="9" height="9" rx="1.5" {...DUO} />
    <path d="M16 4h4v4M15 9l5-5" />
  </Svg>
);

export const JoinIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <rect x="3.5" y="3.5" width="10" height="10" rx="2" {...DUO} />
    <rect x="10.5" y="10.5" width="10" height="10" rx="2" {...DUO} />
  </Svg>
);

export const MergeIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M4 5l6 7-6 7M20 5l-6 7 6 7" />
    <circle cx="12" cy="12" r="2.5" fill="currentColor" />
  </Svg>
);

export const SmoothIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M3.5 16c2.5-7 5.5-9 8.5-9s6 2 8.5 9" {...DUO} />
    <circle cx="12" cy="7" r="2" fill="currentColor" />
  </Svg>
);

export const RandomizeIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M3 16l4-8 4 6 4-9 6 11" />
    <circle cx="7" cy="8" r="1.3" fill="currentColor" />
    <circle cx="15" cy="5" r="1.3" fill="currentColor" />
  </Svg>
);

export const NormalsIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M4 18l8-4 8 4" {...DUO} />
    <path d="M12 14V4M9 7l3-3 3 3" />
  </Svg>
);

export const FlipNormalsIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M4 12h16" strokeDasharray="2.5 2.5" />
    <path d="M12 4v6M9.5 6.5L12 4l2.5 2.5M12 20v-6M9.5 17.5L12 20l2.5-2.5" />
  </Svg>
);

export const OriginIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="7" {...DUO} />
    <circle cx="12" cy="12" r="2" fill="currentColor" />
    <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
  </Svg>
);

export const DropFloorIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M4 20h16" />
    <rect x="7" y="4" width="10" height="9" rx="1.5" {...DUO} />
    <path d="M12 13v4M9.5 15L12 17.5 14.5 15" />
  </Svg>
);

/* ==================== TRANSFORMS & VIEWPORT ==================== */

export const MoveIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M12 3v18M3 12h18M9.5 5.5L12 3l2.5 2.5M9.5 18.5L12 21l2.5-2.5M5.5 9.5L3 12l2.5 2.5M18.5 9.5L21 12l-2.5 2.5" />
  </Svg>
);

export const RotateIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M20 12a8 8 0 11-2.3-5.6" />
    <path d="M20 4v5h-5" />
  </Svg>
);

export const ScaleIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <rect x="4" y="10" width="10" height="10" rx="1.5" {...DUO} />
    <path d="M14 10l6-6M15 4h5v5" />
  </Svg>
);

export const WorldIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="8.5" {...DUO} />
    <ellipse cx="12" cy="12" rx="3.8" ry="8.5" />
    <path d="M3.8 12h16.4" />
  </Svg>
);

export const SnapIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M6 4v7a6 6 0 0012 0V4" />
    <path d="M6 7h3.5M14.5 7H18" />
    <rect x="5" y="3" width="4" height="4" rx="1" {...DUO} />
    <rect x="15" y="3" width="4" height="4" rx="1" {...DUO} />
  </Svg>
);

/* ==================== GENERAL STUDIO UI ==================== */

export const UndoIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M9 7L4 12l5 5" />
    <path d="M4 12h11a5 5 0 010 10h-2" />
  </Svg>
);

export const RedoIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M15 7l5 5-5 5" />
    <path d="M20 12H9a5 5 0 000 10h2" />
  </Svg>
);

export const FileNewIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M6 3h8l5 5v13H6V3z" {...DUO} />
    <path d="M14 3v5h5M12 11v6M9 14h6" />
  </Svg>
);

export const SaveIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M5 3h11l3 3v15H5V3z" {...DUO} />
    <rect x="8" y="3" width="7" height="5" />
    <rect x="8" y="13" width="8" height="8" />
  </Svg>
);

export const FolderOpenIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" {...DUO} />
  </Svg>
);

export const ImportIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M12 15V4M8.5 7.5L12 4l3.5 3.5" />
    <path d="M4 15v4a2 2 0 002 2h12a2 2 0 002-2v-4" />
  </Svg>
);

export const ExportIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M12 4v11M8.5 11.5L12 15l3.5-3.5" />
    <path d="M4 15v4a2 2 0 002 2h12a2 2 0 002-2v-4" />
  </Svg>
);

export const EyeIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12z" {...DUO} />
    <circle cx="12" cy="12" r="2.8" />
  </Svg>
);

export const EyeOffIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M3 3l18 18M10.6 10.6A2.8 2.8 0 0013.4 13.4" />
    <path d="M6.5 6.7C4 8.4 2.5 12 2.5 12s3.5 6.5 9.5 6.5c1.8 0 3.4-.5 4.8-1.3M14.5 5.9A9.5 9.5 0 0121.5 12s-1.1 2-3 3.7" />
  </Svg>
);

export const TrashIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M4 7h16M9.5 4h5M6.5 7l1 13h9l1-13" {...DUO} />
    <path d="M10 11v6M14 11v6" />
  </Svg>
);

export const CopyIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <rect x="8.5" y="8.5" width="11" height="11" rx="2" {...DUO} />
    <path d="M15.5 8.5V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7.5a2 2 0 002 2h2.5" />
  </Svg>
);

export const CheckIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M4.5 12.5l5 5 10-11" />
  </Svg>
);

export const PlusIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M12 5v14M5 12h14" />
  </Svg>
);

export const ChevronDownIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M6 9l6 6 6-6" />
  </Svg>
);

export const ArrowUpIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M12 19V5M6.5 10.5L12 5l5.5 5.5" />
  </Svg>
);

export const ArrowDownIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M12 5v14M6.5 13.5L12 19l5.5-5.5" />
  </Svg>
);

export const ResetIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M4 12a8 8 0 102.3-5.6L4 8.5" />
    <path d="M4 4v4.5h4.5" />
  </Svg>
);

export const SunIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="4.2" {...DUO} />
    <path d="M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </Svg>
);

export const MoonIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M20 14.5A8 8 0 019.5 4a8.2 8.2 0 1010.5 10.5z" {...DUO} />
  </Svg>
);

export const HelpIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" {...DUO} />
    <path d="M9.5 9.2a2.6 2.6 0 015 .8c0 1.8-2.5 2.2-2.5 3.8" />
    <circle cx="12" cy="17.2" r="0.8" fill="currentColor" />
  </Svg>
);

export const KeyboardIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <rect x="2.5" y="5.5" width="19" height="13" rx="2.5" {...DUO} />
    <path d="M6.5 10h1M10 10h1M13.5 10h1M17 10h1M7 14.5h10" />
  </Svg>
);

export const CloseIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Svg>
);

export const PanelLeftCloseIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <rect x="3" y="4" width="18" height="16" rx="2.5" {...DUO} />
    <path d="M9.5 4v16M15.5 9.5L13 12l2.5 2.5" />
  </Svg>
);

export const PanelLeftOpenIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <rect x="3" y="4" width="18" height="16" rx="2.5" {...DUO} />
    <path d="M9.5 4v16M13 9.5l2.5 2.5-2.5 2.5" />
  </Svg>
);

export const PanelRightCloseIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <rect x="3" y="4" width="18" height="16" rx="2.5" {...DUO} />
    <path d="M14.5 4v16M8.5 9.5L11 12l-2.5 2.5" />
  </Svg>
);

export const PanelRightOpenIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <rect x="3" y="4" width="18" height="16" rx="2.5" {...DUO} />
    <path d="M14.5 4v16M11 9.5L8.5 12l2.5 2.5" />
  </Svg>
);

export const SlidersIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M4 7h16M4 17h16" />
    <circle cx="9" cy="7" r="2.3" {...DUO} />
    <circle cx="15" cy="17" r="2.3" {...DUO} />
  </Svg>
);

export const ModifiersIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <polygon points="12 3 21 8 12 13 3 8" {...DUO} />
    <path d="M3 13l9 5 9-5M3 17.5l9 4.5 9-4.5" />
  </Svg>
);

export const MaterialIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="8.5" {...DUO} />
    <path d="M12 3.5a8.5 8.5 0 010 17V3.5z" fill="currentColor" fillOpacity="0.35" />
  </Svg>
);

export const SelectAllIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <rect x="4" y="4" width="16" height="16" rx="2" {...DUO} />
    <path d="M8.5 12.2l2.3 2.3 4.7-5" />
  </Svg>
);

export const SelectNoneIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <rect x="4" y="4" width="16" height="16" rx="2" strokeDasharray="3 2.5" />
    <path d="M9.5 9.5l5 5M14.5 9.5l-5 5" />
  </Svg>
);

export const InvertSelIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <rect x="4" y="4" width="16" height="16" rx="2" />
    <path d="M4 20L20 4v16H4z" fill="currentColor" fillOpacity="0.3" />
  </Svg>
);

export const GrowSelIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <rect x="4" y="4" width="16" height="16" rx="2" {...DUO} />
    <path d="M12 8.5v7M8.5 12h7" />
  </Svg>
);

export const ShrinkSelIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <rect x="4" y="4" width="16" height="16" rx="2" {...DUO} />
    <path d="M8.5 12h7" />
  </Svg>
);

export const LinkedIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M9.5 14.5l5-5M8 11l-2.5 2.5a3.5 3.5 0 005 5L13 16M16 13l2.5-2.5a3.5 3.5 0 00-5-5L11 8" />
  </Svg>
);

export const CheckerIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <rect x="4" y="4" width="16" height="16" rx="2" />
    <rect x="4" y="4" width="8" height="8" fill="currentColor" fillOpacity="0.32" />
    <rect x="12" y="12" width="8" height="8" fill="currentColor" fillOpacity="0.32" />
  </Svg>
);

export const BoundaryIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <rect x="4" y="4" width="16" height="16" rx="2" strokeWidth={2.2} />
    <rect x="9" y="9" width="6" height="6" rx="0.5" strokeDasharray="2 2" opacity="0.55" />
  </Svg>
);

export const DiceIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <rect x="4" y="4" width="16" height="16" rx="3" {...DUO} />
    <circle cx="8.5" cy="8.5" r="1.1" fill="currentColor" />
    <circle cx="15.5" cy="8.5" r="1.1" fill="currentColor" />
    <circle cx="12" cy="12" r="1.1" fill="currentColor" />
    <circle cx="8.5" cy="15.5" r="1.1" fill="currentColor" />
    <circle cx="15.5" cy="15.5" r="1.1" fill="currentColor" />
  </Svg>
);

export const PresetStarIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M12 3l2.4 5.6L20 11l-5.6 2.4L12 19l-2.4-5.6L4 11l5.6-2.4L12 3z" {...DUO} />
  </Svg>
);

export const SmileIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="8.5" {...DUO} />
    <circle cx="9" cy="10" r="1" fill="currentColor" />
    <circle cx="15" cy="10" r="1" fill="currentColor" />
    <path d="M8.5 14.5a4 4 0 007 0" />
  </Svg>
);

export const OutfitIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M8 4l4 2 4-2 4.5 3.5-2.5 3.5-2-1v10H8V10l-2 1-2.5-3.5L8 4z" {...DUO} />
  </Svg>
);

export const PoseIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="5.5" r="2.2" {...DUO} />
    <path d="M5 10l7-1 7 1M12 9v6l-3.5 5.5M12 15l3.5 5.5" />
  </Svg>
);

export const HandIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M8 12V6a1.2 1.2 0 012.4 0v5M10.4 10V4.8a1.2 1.2 0 012.4 0V10M12.8 10V5.5a1.2 1.2 0 012.4 0V11M15.2 11V7.5a1.2 1.2 0 012.4 0V14a6 6 0 01-6 6h-1.2a5.5 5.5 0 01-4.8-2.9L4 14a1.3 1.3 0 012.1-1.5L8 14" {...DUO} />
  </Svg>
);

export const FootIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M7 18c-1.5-2.5-1.5-7 1-10 2-2.5 6-2 7 1 .8 2.5-.5 4.5-.5 6.5 0 1.5 1 2.5 0 3.5-1.5 1.5-6 1.5-7.5-1z" {...DUO} />
  </Svg>
);

export const LoaderIcon: React.FC<IconProps> = (p) => (
  <Svg {...p}>
    <path d="M12 3a9 9 0 109 9" />
  </Svg>
);
