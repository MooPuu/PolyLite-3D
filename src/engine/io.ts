import * as THREE from 'three';
import { OBJExporter } from 'three/examples/jsm/exporters/OBJExporter.js';
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { USDZExporter } from 'three/examples/jsm/exporters/USDZExporter.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { EditableMesh, LightingPreset, ProjectData, SceneObject } from '../types';
import { buildBufferGeometry, fromThreeGeometry } from './mesh';
import { evaluateModifierStack } from './modifiers';
import { getMaterialTextures } from './textures';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function buildExportScene(objects: SceneObject[]): THREE.Group {
  const group = new THREE.Group();
  for (const obj of objects) {
    if (!obj.visible) continue;
    const evaluated = evaluateModifierStack(obj.mesh, obj.modifiers);
    const built = buildBufferGeometry(evaluated, obj.material.flatShading);
    const texSet = getMaterialTextures(obj.material);
    const useTex = Boolean(texSet.map);
    const material = new THREE.MeshStandardMaterial({
      color: new THREE.Color(useTex || built.hasVertexColors ? '#ffffff' : obj.material.color),
      map: texSet.map,
      bumpMap: texSet.bumpMap,
      bumpScale: useTex ? (obj.material.bumpScale ?? 0.04) : 0,
      vertexColors: built.hasVertexColors,
      metalness: obj.material.metalness,
      roughness: obj.material.roughness,
      transparent: obj.material.opacity < 1,
      opacity: obj.material.opacity,
      emissive: new THREE.Color(obj.material.emissive),
      emissiveIntensity: obj.material.emissiveIntensity,
    });
    const mesh = new THREE.Mesh(built.geometry, material);
    mesh.name = obj.name;
    mesh.position.set(...obj.position);
    mesh.rotation.set(...obj.rotation);
    mesh.scale.set(...obj.scale);
    group.add(mesh);
  }
  return group;
}

export function exportOBJ(objects: SceneObject[], filename = 'polylite-scene.obj') {
  const exporter = new OBJExporter();
  const group = buildExportScene(objects);
  const result = exporter.parse(group);
  triggerDownload(new Blob([result], { type: 'text/plain' }), filename);
}

export function exportSTL(objects: SceneObject[], filename = 'polylite-scene.stl') {
  const exporter = new STLExporter();
  const group = buildExportScene(objects);
  const result = exporter.parse(group, { binary: true });
  triggerDownload(
    new Blob([result], { type: 'application/octet-stream' }),
    filename
  );
}

export function exportGLB(
  objects: SceneObject[],
  filename = 'polylite-scene.glb'
): Promise<void> {
  return new Promise((resolve, reject) => {
    const exporter = new GLTFExporter();
    const group = buildExportScene(objects);
    exporter.parse(
      group,
      (result) => {
        if (result instanceof ArrayBuffer) {
          triggerDownload(
            new Blob([result], { type: 'model/gltf-binary' }),
            filename
          );
        } else {
          const json = JSON.stringify(result, null, 2);
          triggerDownload(new Blob([json], { type: 'application/json' }), filename.replace(/\.glb$/, '.gltf'));
        }
        resolve();
      },
      (err) => reject(err),
      { binary: true }
    );
  });
}

export async function exportUSDZ(
  objects: SceneObject[],
  filename = 'polylite-scene.usdz'
): Promise<void> {
  const exporter = new USDZExporter();
  const group = buildExportScene(objects);
  const arraybuffer = await exporter.parseAsync(group);
  triggerDownload(
    new Blob([arraybuffer], { type: 'model/vnd.usdz+zip' }),
    filename
  );
}

export function saveProjectJSON(
  objects: SceneObject[],
  lighting: LightingPreset,
  filename = 'polylite-project.json'
) {
  const data: ProjectData = {
    version: 1,
    name: 'PolyLite 3D Project',
    objects,
    lighting,
  };
  triggerDownload(
    new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
    filename
  );
}

export async function importMeshFile(
  file: File
): Promise<{ name: string; mesh: EditableMesh }[]> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const baseName = file.name.replace(/\.[^.]+$/, '');

  if (ext === 'obj') {
    const text = await file.text();
    const loader = new OBJLoader();
    const group = loader.parse(text);
    const meshes: { name: string; mesh: EditableMesh }[] = [];
    group.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const m = child as THREE.Mesh;
        meshes.push({
          name: m.name || baseName,
          mesh: fromThreeGeometry(m.geometry),
        });
      }
    });
    return meshes;
  }

  if (ext === 'stl') {
    const buffer = await file.arrayBuffer();
    const loader = new STLLoader();
    const geom = loader.parse(buffer);
    return [{ name: baseName, mesh: fromThreeGeometry(geom) }];
  }

  if (ext === 'glb' || ext === 'gltf') {
    const buffer = await file.arrayBuffer();
    const loader = new GLTFLoader();
    return new Promise((resolve, reject) => {
      loader.parse(
        buffer,
        '',
        (gltf) => {
          const meshes: { name: string; mesh: EditableMesh }[] = [];
          gltf.scene.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              const m = child as THREE.Mesh;
              meshes.push({
                name: m.name || baseName,
                mesh: fromThreeGeometry(m.geometry),
              });
            }
          });
          resolve(meshes);
        },
        (err) => reject(err)
      );
    });
  }

  throw new Error(`Unsupported file format: .${ext}`);
}
