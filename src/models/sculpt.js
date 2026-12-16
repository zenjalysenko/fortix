import * as THREE from 'three';

// Bake a collection of colored solids into one mesh per moving part.
// Vertices carry linear colors, so every facet survives GLB export.
export function sculpt() {
  const positions = [], colors = [], uv = [];
  const vertex = new THREE.Vector3(), tint = new THREE.Color(), matrix = new THREE.Matrix4();
  function add(shape, color, at, size = [1, 1, 1], angles = [0, 0, 0]) {
    tint.set(color);
    const q = angles.isQuaternion ? angles : new THREE.Quaternion().setFromEuler(new THREE.Euler(...angles));
    matrix.compose(new THREE.Vector3(...at), q, new THREE.Vector3(...size));
    const { position, uv: coords } = shape.attributes;
    const count = shape.index?.count ?? position.count;
    for (let i = 0; i < count; i++) {
      const j = shape.index ? shape.index.getX(i) : i;
      vertex.fromBufferAttribute(position, j).applyMatrix4(matrix);
      positions.push(vertex.x, vertex.y, vertex.z);
      uv.push(coords.getX(j), coords.getY(j));
      colors.push(tint.r, tint.g, tint.b);
    }
    shape.dispose();
  }
  function rod(color, from, to, bottom, top = bottom, sides = 7) {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
    const dir = b.clone().sub(a);
    const shape = new THREE.CylinderGeometry(top, bottom, dir.length(), sides);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    add(shape, color, a.lerp(b, .5).toArray(), undefined, q);
  }
  function geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  }
  function finish(parent, name) {
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .93 });
    material.userData.painted = true;
    const object = new THREE.Mesh(geometry(), material);
    object.name = name;
    object.castShadow = object.receiveShadow = true;
    parent.add(object);
    return object;
  }
  return {
    add, rod, geometry, finish,
    oval: (color, at, radii, angles, detail = 0) => add(new THREE.IcosahedronGeometry(1, detail), color, at, radii, angles),
    box: (color, at, size, angles) => add(new THREE.BoxGeometry(), color, at, size, angles),
  };
}
