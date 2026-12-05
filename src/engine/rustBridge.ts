import { invoke } from '@tauri-apps/api/core';
import { EditableMesh, SculptSettings, Vec3 } from '../types';
import { CharacterMorphParams } from './characterGenerator';

export interface RustKernelInfo {
  engine: string;
  threads: number;
  version: string;
}

export function isTauriDesktop(): boolean {
  return (
    typeof window !== 'undefined' &&
    ('__TAURI_INTERNALS__' in window || '__TAURI__' in window)
  );
}

export async function getRustKernelInfo(): Promise<RustKernelInfo | null> {
  if (!isTauriDesktop()) return null;
  try {
    return await invoke<RustKernelInfo>('rust_kernel_info');
  } catch {
    return null;
  }
}

export async function rustCatmullClark(
  mesh: EditableMesh,
  levels: number
): Promise<EditableMesh | null> {
  if (!isTauriDesktop()) return null;
  try {
    return await invoke<EditableMesh>('rust_catmull_clark', { mesh, levels });
  } catch {
    return null;
  }
}

export async function rustMorphCharacter(
  mesh: EditableMesh,
  params: CharacterMorphParams
): Promise<EditableMesh | null> {
  if (!isTauriDesktop()) return null;
  try {
    return await invoke<EditableMesh>('rust_morph_character', {
      mesh,
      params: {
        height: params.height,
        build: params.build,
        shoulders: params.shoulders,
        waist: params.waist,
        hips: params.hips,
        headScale: params.headScale,
        legLength: params.legLength,
      },
    });
  } catch {
    return null;
  }
}

export async function rustSmoothVertices(
  mesh: EditableMesh,
  indices: number[],
  factor: number
): Promise<EditableMesh | null> {
  if (!isTauriDesktop()) return null;
  try {
    return await invoke<EditableMesh>('rust_smooth_vertices', {
      mesh,
      indices,
      factor,
    });
  } catch {
    return null;
  }
}

export async function rustMergeByDistance(
  mesh: EditableMesh,
  threshold: number
): Promise<{ mesh: EditableMesh; removedCount: number } | null> {
  if (!isTauriDesktop()) return null;
  try {
    return await invoke<{ mesh: EditableMesh; removedCount: number }>(
      'rust_merge_by_distance',
      { mesh, threshold }
    );
  } catch {
    return null;
  }
}

export async function rustSculptDab(
  mesh: EditableMesh,
  localCenter: Vec3,
  localNormal: Vec3,
  localDragDelta: Vec3,
  settings: SculptSettings,
  invertOverride: boolean
): Promise<EditableMesh | null> {
  if (!isTauriDesktop()) return null;
  try {
    return await invoke<EditableMesh>('rust_sculpt_dab', {
      mesh,
      localCenter,
      localNormal,
      localDragDelta,
      settings,
      invertOverride,
    });
  } catch {
    return null;
  }
}
