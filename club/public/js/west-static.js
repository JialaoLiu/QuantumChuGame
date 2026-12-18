import * as THREE from '../vendor/three.module.min.js';

// Bake opaque room props sharing the same surface into one vertex-colored mesh.
export function batchRoom(scene) {
  const bins = new Map();
  for (const mesh of scene.children) {
    const m = mesh.material;
    if (!mesh.isMesh || mesh.isInstancedMesh || mesh.children.length || !mesh.visible ||
        !(m.isMeshStandardMaterial || m.isMeshLambertMaterial) || m.transparent ||
        m.map || m.vertexColors || !mesh.geometry.attributes.normal) continue;
    mesh.updateMatrix();
    mesh.matrixAutoUpdate = false;
    const key = [m.type,m.roughness,m.metalness,m.side,m.emissive.getHex(),m.emissiveIntensity,
      m.flatShading,mesh.castShadow,mesh.receiveShadow].join('/');
    if (!bins.has(key)) bins.set(key, []);
    bins.get(key).push(mesh);
  }
  for (const group of bins.values()) {
    if (group.length < 3) continue;
    const first = group[0], vertices = [], normals = [], colors = [], indices = [];
    const v = new THREE.Vector3(), normal = new THREE.Matrix3();
    for (const mesh of group) {
      const geo = mesh.geometry, {position,normal: n} = geo.attributes;
      const base = vertices.length / 3, c = mesh.material.color;
      normal.getNormalMatrix(mesh.matrix);
      for (let i=0;i<position.count;i++) {
        v.fromBufferAttribute(position,i).applyMatrix4(mesh.matrix);
        vertices.push(v.x,v.y,v.z);
        v.fromBufferAttribute(n,i).applyNormalMatrix(normal);
        normals.push(v.x,v.y,v.z);
        colors.push(c.r,c.g,c.b);
      }
      if (geo.index) for (const i of geo.index.array) indices.push(base+i);
      else for (let i=0;i<position.count;i++) indices.push(base+i);
      scene.remove(mesh);
    }
    const geo = new THREE.BufferGeometry();
    for (const [name,data] of Object.entries({position:vertices,normal:normals,color:colors}))
      geo.setAttribute(name,new THREE.Float32BufferAttribute(data,3));
    geo.setIndex(indices);
    const mat = first.material.clone();
    mat.color.set(0xffffff);
    mat.vertexColors = true;
    const merged = new THREE.Mesh(geo,mat);
    merged.castShadow = first.castShadow;
    merged.receiveShadow = first.receiveShadow;
    merged.matrixAutoUpdate = false;
    scene.add(merged);
  }
}
