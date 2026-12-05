mod geometry;

use geometry::{
    catmull_clark_subdivide, merge_by_distance, morph_character, sculpt_dab, smooth_vertices,
    CharacterMorphParams, EditableMesh, MergeResult, SculptSettings, Vec3,
};
use serde::Serialize;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct KernelInfo {
    engine: String,
    threads: usize,
    version: String,
}

#[tauri::command]
fn rust_kernel_info() -> KernelInfo {
    KernelInfo {
        engine: "Rust Native (Rayon)".to_string(),
        threads: rayon::current_num_threads(),
        version: env!("CARGO_PKG_VERSION").to_string(),
    }
}

#[tauri::command]
fn rust_catmull_clark(mesh: EditableMesh, levels: u32) -> EditableMesh {
    catmull_clark_subdivide(mesh, levels)
}

#[tauri::command]
fn rust_sculpt_dab(
    mesh: EditableMesh,
    local_center: Vec3,
    local_normal: Vec3,
    local_drag_delta: Vec3,
    settings: SculptSettings,
    invert_override: bool,
) -> EditableMesh {
    sculpt_dab(
        mesh,
        local_center,
        local_normal,
        local_drag_delta,
        settings,
        invert_override,
    )
}

#[tauri::command]
fn rust_morph_character(mesh: EditableMesh, params: CharacterMorphParams) -> EditableMesh {
    morph_character(mesh, params)
}

#[tauri::command]
fn rust_smooth_vertices(mesh: EditableMesh, indices: Vec<usize>, factor: f64) -> EditableMesh {
    smooth_vertices(mesh, indices, factor)
}

#[tauri::command]
fn rust_merge_by_distance(mesh: EditableMesh, threshold: f64) -> MergeResult {
    merge_by_distance(mesh, threshold)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            rust_kernel_info,
            rust_catmull_clark,
            rust_sculpt_dab,
            rust_morph_character,
            rust_smooth_vertices,
            rust_merge_by_distance
        ])
        .run(tauri::generate_context!())
        .expect("error while running PolyLite 3D");
}
