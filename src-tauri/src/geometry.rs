use rayon::prelude::*;
use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};

pub type Vec3 = [f64; 3];

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EditableMesh {
    pub vertices: Vec<Vec3>,
    pub faces: Vec<Vec<usize>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SculptSettings {
    pub brush: String,
    pub radius: f64,
    pub strength: f64,
    pub invert: bool,
    pub symmetry_x: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CharacterMorphParams {
    pub height: f64,
    pub build: f64,
    pub shoulders: f64,
    pub waist: f64,
    pub hips: f64,
    pub head_scale: f64,
    pub leg_length: f64,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MergeResult {
    pub mesh: EditableMesh,
    pub removed_count: usize,
}

#[inline]
fn edge_key(a: usize, b: usize) -> (usize, usize) {
    if a < b {
        (a, b)
    } else {
        (b, a)
    }
}

fn compute_face_center(mesh: &EditableMesh, face: &[usize]) -> Vec3 {
    let mut x = 0.0;
    let mut y = 0.0;
    let mut z = 0.0;
    for &vi in face {
        if let Some(v) = mesh.vertices.get(vi) {
            x += v[0];
            y += v[1];
            z += v[2];
        }
    }
    let n = (face.len().max(1)) as f64;
    [x / n, y / n, z / n]
}

fn compute_face_normal(mesh: &EditableMesh, face: &[usize]) -> Vec3 {
    if face.len() < 3 {
        return [0.0, 1.0, 0.0];
    }
    let mut nx = 0.0;
    let mut ny = 0.0;
    let mut nz = 0.0;
    let n = face.len();
    for i in 0..n {
        let curr = mesh.vertices[face[i]];
        let next = mesh.vertices[face[(i + 1) % n]];
        nx += (curr[1] - next[1]) * (curr[2] + next[2]);
        ny += (curr[2] - next[2]) * (curr[0] + next[0]);
        nz += (curr[0] - next[0]) * (curr[1] + next[1]);
    }
    let len = (nx * nx + ny * ny + nz * nz).sqrt();
    if len < 1e-8 {
        [0.0, 1.0, 0.0]
    } else {
        [nx / len, ny / len, nz / len]
    }
}

fn compute_vertex_normals(mesh: &EditableMesh) -> Vec<Vec3> {
    let mut normals = vec![[0.0, 0.0, 0.0]; mesh.vertices.len()];
    for face in &mesh.faces {
        let fn_ = compute_face_normal(mesh, face);
        for &vi in face {
            if let Some(n) = normals.get_mut(vi) {
                n[0] += fn_[0];
                n[1] += fn_[1];
                n[2] += fn_[2];
            }
        }
    }
    normals.par_iter_mut().for_each(|n| {
        let len = (n[0] * n[0] + n[1] * n[1] + n[2] * n[2]).sqrt();
        if len > 1e-8 {
            n[0] /= len;
            n[1] /= len;
            n[2] /= len;
        } else {
            *n = [0.0, 1.0, 0.0];
        }
    });
    normals
}

/// Native Rust Catmull-Clark Subdivision Surface (levels 1..3)
pub fn catmull_clark_subdivide(mut mesh: EditableMesh, levels: u32) -> EditableMesh {
    let clamped = levels.clamp(1, 3);
    for _ in 0..clamped {
        if mesh.faces.len() > 24000 {
            break;
        }
        mesh = catmull_clark_step(&mesh);
    }
    mesh
}

fn catmull_clark_step(mesh: &EditableMesh) -> EditableMesh {
    let face_points: Vec<Vec3> = mesh
        .faces
        .par_iter()
        .map(|f| compute_face_center(mesh, f))
        .collect();

    struct EdgeInfo {
        a: usize,
        b: usize,
        faces: Vec<usize>,
        midpoint: Vec3,
        vert_idx: usize,
    }

    let mut edge_map: HashMap<(usize, usize), usize> = HashMap::new();
    let mut edges: Vec<EdgeInfo> = Vec::new();
    let mut vert_faces: Vec<Vec<usize>> = vec![Vec::new(); mesh.vertices.len()];
    let mut vert_edges: Vec<Vec<usize>> = vec![Vec::new(); mesh.vertices.len()];

    for (fi, face) in mesh.faces.iter().enumerate() {
        let n = face.len();
        for i in 0..n {
            let a = face[i];
            let b = face[(i + 1) % n];
            vert_faces[a].push(fi);
            let key = edge_key(a, b);
            let e_idx = *edge_map.entry(key).or_insert_with(|| {
                let va = mesh.vertices[key.0];
                let vb = mesh.vertices[key.1];
                let idx = edges.len();
                edges.push(EdgeInfo {
                    a: key.0,
                    b: key.1,
                    faces: Vec::with_capacity(2),
                    midpoint: [
                        (va[0] + vb[0]) * 0.5,
                        (va[1] + vb[1]) * 0.5,
                        (va[2] + vb[2]) * 0.5,
                    ],
                    vert_idx: 0,
                });
                vert_edges[key.0].push(idx);
                vert_edges[key.1].push(idx);
                idx
            });
            edges[e_idx].faces.push(fi);
        }
    }

    // 1. Updated original vertices (parallel)
    let mut new_vertices: Vec<Vec3> = (0..mesh.vertices.len())
        .into_par_iter()
        .map(|vi| {
            let p = mesh.vertices[vi];
            let adj_faces = &vert_faces[vi];
            let adj_edges = &vert_edges[vi];
            let boundary: Vec<usize> = adj_edges
                .iter()
                .copied()
                .filter(|&ei| edges[ei].faces.len() == 1)
                .collect();

            if boundary.len() >= 2 {
                let mut mx = 0.0;
                let mut my = 0.0;
                let mut mz = 0.0;
                for ei in &boundary {
                    mx += edges[*ei].midpoint[0];
                    my += edges[*ei].midpoint[1];
                    mz += edges[*ei].midpoint[2];
                }
                let k = boundary.len() as f64;
                [
                    (p[0] + mx / k) * 0.5,
                    (p[1] + my / k) * 0.5,
                    (p[2] + mz / k) * 0.5,
                ]
            } else if !adj_faces.is_empty() && adj_edges.len() >= 3 {
                let n = adj_faces.len() as f64;
                let mut fx = 0.0;
                let mut fy = 0.0;
                let mut fz = 0.0;
                for &fi in adj_faces {
                    fx += face_points[fi][0];
                    fy += face_points[fi][1];
                    fz += face_points[fi][2];
                }
                fx /= n;
                fy /= n;
                fz /= n;

                let mut rx = 0.0;
                let mut ry = 0.0;
                let mut rz = 0.0;
                for &ei in adj_edges {
                    rx += edges[ei].midpoint[0];
                    ry += edges[ei].midpoint[1];
                    rz += edges[ei].midpoint[2];
                }
                let ec = adj_edges.len() as f64;
                rx /= ec;
                ry /= ec;
                rz /= ec;

                [
                    (fx + 2.0 * rx + (n - 3.0) * p[0]) / n,
                    (fy + 2.0 * ry + (n - 3.0) * p[1]) / n,
                    (fz + 2.0 * rz + (n - 3.0) * p[2]) / n,
                ]
            } else {
                p
            }
        })
        .collect();

    // 2. Face points
    let face_point_start = new_vertices.len();
    new_vertices.extend_from_slice(&face_points);

    // 3. Edge points
    for e in &mut edges {
        let ep = if e.faces.len() == 2 {
            let va = mesh.vertices[e.a];
            let vb = mesh.vertices[e.b];
            let f0 = face_points[e.faces[0]];
            let f1 = face_points[e.faces[1]];
            [
                (va[0] + vb[0] + f0[0] + f1[0]) * 0.25,
                (va[1] + vb[1] + f0[1] + f1[1]) * 0.25,
                (va[2] + vb[2] + f0[2] + f1[2]) * 0.25,
            ]
        } else {
            e.midpoint
        };
        e.vert_idx = new_vertices.len();
        new_vertices.push(ep);
    }

    // 4. Build subdivided quad faces
    let mut new_faces = Vec::with_capacity(mesh.faces.len() * 4);
    for (fi, face) in mesh.faces.iter().enumerate() {
        let n = face.len();
        let fp_idx = face_point_start + fi;
        for i in 0..n {
            let prev = face[(i + n - 1) % n];
            let curr = face[i];
            let next = face[(i + 1) % n];
            let e_prev = edges[edge_map[&edge_key(prev, curr)]].vert_idx;
            let e_next = edges[edge_map[&edge_key(curr, next)]].vert_idx;
            new_faces.push(vec![e_prev, curr, e_next, fp_idx]);
        }
    }

    EditableMesh {
        vertices: new_vertices,
        faces: new_faces,
    }
}

/// Multithreaded Rust Sculpt Brush Dab (rayon)
pub fn sculpt_dab(
    mut mesh: EditableMesh,
    local_center: Vec3,
    local_normal: Vec3,
    local_drag_delta: Vec3,
    settings: SculptSettings,
    invert_override: bool,
) -> EditableMesh {
    let r = settings.radius.max(0.05);
    let sign = if settings.invert != invert_override {
        -1.0
    } else {
        1.0
    };
    let mut centers = vec![(local_center, local_normal, local_drag_delta)];
    if settings.symmetry_x {
        centers.push((
            [-local_center[0], local_center[1], local_center[2]],
            [-local_normal[0], local_normal[1], local_normal[2]],
            [-local_drag_delta[0], local_drag_delta[1], local_drag_delta[2]],
        ));
    }

    let vert_normals = if settings.brush == "inflate" {
        Some(compute_vertex_normals(&mesh))
    } else {
        None
    };

    if settings.brush == "smooth" {
        let mut neighbors: Vec<Vec<usize>> = vec![Vec::new(); mesh.vertices.len()];
        for face in &mesh.faces {
            let n = face.len();
            for i in 0..n {
                let a = face[i];
                let b = face[(i + 1) % n];
                if !neighbors[a].contains(&b) {
                    neighbors[a].push(b);
                }
                if !neighbors[b].contains(&a) {
                    neighbors[b].push(a);
                }
            }
        }
        let orig = mesh.vertices.clone();
        mesh.vertices
            .par_iter_mut()
            .enumerate()
            .for_each(|(i, v)| {
                let nbrs = &neighbors[i];
                if nbrs.is_empty() {
                    return;
                }
                for (c, _, _) in &centers {
                    let dx = v[0] - c[0];
                    let dy = v[1] - c[1];
                    let dz = v[2] - c[2];
                    let dist = (dx * dx + dy * dy + dz * dz).sqrt();
                    if dist >= r {
                        continue;
                    }
                    let u = 1.0 - dist / r;
                    let falloff = u * u * (3.0 - 2.0 * u);
                    let step = (falloff * settings.strength * 0.45).min(0.65);
                    let mut ax = 0.0;
                    let mut ay = 0.0;
                    let mut az = 0.0;
                    for &ni in nbrs {
                        ax += orig[ni][0];
                        ay += orig[ni][1];
                        az += orig[ni][2];
                    }
                    let k = nbrs.len() as f64;
                    ax /= k;
                    ay /= k;
                    az /= k;
                    v[0] += (ax - v[0]) * step;
                    v[1] += (ay - v[1]) * step;
                    v[2] += (az - v[2]) * step;
                }
            });
        return mesh;
    }

    mesh.vertices
        .par_iter_mut()
        .enumerate()
        .for_each(|(i, v)| {
            for (c, n, d) in &centers {
                let dx = v[0] - c[0];
                let dy = v[1] - c[1];
                let dz = v[2] - c[2];
                let dist = (dx * dx + dy * dy + dz * dz).sqrt();
                if dist >= r {
                    continue;
                }
                let u = 1.0 - dist / r;
                let falloff = u * u * (3.0 - 2.0 * u);
                let w = falloff * settings.strength;

                match settings.brush.as_str() {
                    "draw" => {
                        let step = w * 0.08 * sign;
                        v[0] += n[0] * step;
                        v[1] += n[1] * step;
                        v[2] += n[2] * step;
                    }
                    "inflate" => {
                        if let Some(ref vn_list) = vert_normals {
                            let vn = vn_list[i];
                            let step = w * 0.08 * sign;
                            v[0] += vn[0] * step;
                            v[1] += vn[1] * step;
                            v[2] += vn[2] * step;
                        }
                    }
                    "grab" => {
                        let step = falloff * (settings.strength * 1.4).min(1.0);
                        v[0] += d[0] * step;
                        v[1] += d[1] * step;
                        v[2] += d[2] * step;
                    }
                    "pinch" => {
                        let step = w * 0.12 * sign;
                        v[0] += (c[0] - v[0]) * step;
                        v[1] += (c[1] - v[1]) * step;
                        v[2] += (c[2] - v[2]) * step;
                    }
                    "flatten" => {
                        let plane_dist = dx * n[0] + dy * n[1] + dz * n[2];
                        let step = w * 0.22;
                        v[0] -= n[0] * plane_dist * step;
                        v[1] -= n[1] * plane_dist * step;
                        v[2] -= n[2] * plane_dist * step;
                    }
                    _ => {}
                }
            }
        });

    mesh
}

#[inline]
fn band(t: f64, center: f64, width: f64) -> f64 {
    let d = (t - center) / width;
    (-d * d).exp()
}

/// Multithreaded Rust Parametric Human Body Morphing (rayon)
pub fn morph_character(mut mesh: EditableMesh, params: CharacterMorphParams) -> EditableMesh {
    if mesh.vertices.is_empty() {
        return mesh;
    }
    let mut min_y = f64::INFINITY;
    let mut max_y = f64::NEG_INFINITY;
    for v in &mesh.vertices {
        if v[1] < min_y {
            min_y = v[1];
        }
        if v[1] > max_y {
            max_y = v[1];
        }
    }
    let h = (max_y - min_y).max(1e-4);
    let head_center_y = min_y + h * 0.91;
    let leg_split = min_y + h * 0.48;

    mesh.vertices.par_iter_mut().for_each(|v| {
        let mut x = v[0];
        let mut y = v[1];
        let mut z = v[2];
        let t = (y - min_y) / h;

        let body_weight_mask = 1.0 - band(t, 0.94, 0.08) * 0.7;
        let build_scale = 1.0 + params.build * 0.55 * body_weight_mask;
        x *= build_scale;
        z *= build_scale;

        let shoulder_w = band(t, 0.78, 0.09);
        x *= 1.0 + params.shoulders * 0.7 * shoulder_w;
        z *= 1.0 + params.shoulders * 0.25 * shoulder_w;

        let waist_w = band(t, 0.61, 0.075);
        let torso_core = (-((x / (h * 0.22)).powi(2))).exp();
        let waist_factor = 1.0 + params.waist * 0.65 * waist_w * torso_core;
        x *= waist_factor;
        z *= waist_factor;

        let hip_w = band(t, 0.50, 0.08);
        x *= 1.0 + params.hips * 0.65 * hip_w * torso_core;
        z *= 1.0 + params.hips * 0.45 * hip_w * torso_core;

        let head_w = ((t - 0.84) / 0.07).clamp(0.0, 1.0);
        if head_w > 0.001 {
            let hs = 1.0 + (params.head_scale - 1.0) * head_w;
            x *= hs;
            z *= hs;
            y = head_center_y + (y - head_center_y) * hs;
        }

        if y < leg_split {
            y = min_y + (y - min_y) * params.leg_length;
        } else {
            y += (leg_split - min_y) * (params.leg_length - 1.0);
        }

        y = min_y + (y - min_y) * params.height;
        *v = [x, y, z];
    });

    mesh
}

/// Fast Native Rust Laplacian Smooth
pub fn smooth_vertices(
    mut mesh: EditableMesh,
    indices: Vec<usize>,
    factor: f64,
) -> EditableMesh {
    let target_set: HashSet<usize> = if indices.is_empty() {
        (0..mesh.vertices.len()).collect()
    } else {
        indices.into_iter().collect()
    };

    let mut neighbors: Vec<Vec<usize>> = vec![Vec::new(); mesh.vertices.len()];
    for face in &mesh.faces {
        let n = face.len();
        for i in 0..n {
            let a = face[i];
            let b = face[(i + 1) % n];
            if !neighbors[a].contains(&b) {
                neighbors[a].push(b);
            }
            if !neighbors[b].contains(&a) {
                neighbors[b].push(a);
            }
        }
    }

    let orig = mesh.vertices.clone();
    mesh.vertices
        .par_iter_mut()
        .enumerate()
        .for_each(|(vi, v)| {
            if !target_set.contains(&vi) {
                return;
            }
            let nbrs = &neighbors[vi];
            if nbrs.is_empty() {
                return;
            }
            let mut ax = 0.0;
            let mut ay = 0.0;
            let mut az = 0.0;
            for &ni in nbrs {
                ax += orig[ni][0];
                ay += orig[ni][1];
                az += orig[ni][2];
            }
            let k = nbrs.len() as f64;
            v[0] += (ax / k - v[0]) * factor;
            v[1] += (ay / k - v[1]) * factor;
            v[2] += (az / k - v[2]) * factor;
        });

    mesh
}

/// Fast Native Rust Spatial-Hash Merge by Distance
pub fn merge_by_distance(mesh: EditableMesh, threshold: f64) -> MergeResult {
    let eps = threshold.max(1e-5);
    let mut cell_map: HashMap<(i64, i64, i64), Vec<usize>> = HashMap::new();
    let mut remap: Vec<usize> = vec![0; mesh.vertices.len()];
    let mut kept: Vec<Vec3> = Vec::with_capacity(mesh.vertices.len());
    let mut removed_count = 0usize;

    for (i, &v) in mesh.vertices.iter().enumerate() {
        let cx = (v[0] / eps).floor() as i64;
        let cy = (v[1] / eps).floor() as i64;
        let cz = (v[2] / eps).floor() as i64;

        let mut found: Option<usize> = None;
        'search: for dx in -1..=1 {
            for dy in -1..=1 {
                for dz in -1..=1 {
                    if let Some(bucket) = cell_map.get(&(cx + dx, cy + dy, cz + dz)) {
                        for &ki in bucket {
                            let kv = kept[ki];
                            let d = ((v[0] - kv[0]).powi(2)
                                + (v[1] - kv[1]).powi(2)
                                + (v[2] - kv[2]).powi(2))
                            .sqrt();
                            if d <= eps {
                                found = Some(ki);
                                break 'search;
                            }
                        }
                    }
                }
            }
        }

        if let Some(ki) = found {
            remap[i] = ki;
            removed_count += 1;
        } else {
            let new_idx = kept.len();
            kept.push(v);
            remap[i] = new_idx;
            cell_map.entry((cx, cy, cz)).or_default().push(new_idx);
        }
    }

    let mut new_faces = Vec::with_capacity(mesh.faces.len());
    for face in &mesh.faces {
        let mapped: Vec<usize> = face.iter().map(|&vi| remap[vi]).collect();
        let mut cleaned = Vec::with_capacity(mapped.len());
        for i in 0..mapped.len() {
            if mapped[i] != mapped[(i + 1) % mapped.len()] {
                cleaned.push(mapped[i]);
            }
        }
        if cleaned.len() >= 3 {
            let uniq: HashSet<usize> = cleaned.iter().copied().collect();
            if uniq.len() >= 3 {
                new_faces.push(cleaned);
            }
        }
    }

    MergeResult {
        mesh: EditableMesh {
            vertices: kept,
            faces: new_faces,
        },
        removed_count,
    }
}
