import * as THREE from 'three';
import { sculpt } from './sculpt.js';
import { ground, terrain } from './terrain.js';
import { seededRandom } from '../game/rules.js';

// Discrete ridgelines wrap the horizon so the player can look in any direction.
export function mountainRange(radius, height, color, seed, snow = false) {
  const random = seededRandom(seed);
  const base = new THREE.Color(color), ice = new THREE.Color('#e9dcd4');
  const segments = 360, positions = [], colors = [], index = [];
  const phase = random() * 10;
  for (let i = 0; i < segments; i++) {
    const a = i * Math.PI * 2 / segments;
    const h = height * (.57 + Math.sin(a * 9 + phase) * .17 + Math.cos(a * 21) * .084
      + Math.sin(a * 52 + phase) * .05 + (random() - .5) * .139);
    const ridge = .82 + .11 * Math.cos(a * 15 + phase) + random() * .058;
    const line = .444 + random() * .36;
    for (let j = 0; j < 4; j++) {
      const r = radius * (ridge + [0, .067, .153, .194][j]);
      const y = [-height, h * .27, h * line, h][j];
      const b = a + j * .0088;
      positions.push(Math.cos(b) * r, y, Math.sin(b) * r);
      const tint = (snow && j === 3 && h > height * .597 ? ice : base).clone();
      tint.multiplyScalar(.68 + j * .111 + random() * .17);
      colors.push(tint.r, tint.g, tint.b);
      if (j < 3) {
        const m = i * 4 + j, n = ((i + 1) % segments) * 4 + j;
        index.push(m, n, m + 1, n, n + 1, m + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });
  const range = new THREE.Mesh(geometry, material);
  range.name = 'mountain-range';
  return range;
}

export function meadowGeometry(seed = 151) {
  const tuft = sculpt(), random = seededRandom(seed);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, r = random() * .28;
    const start = [Math.sin(a) * r, -.08, Math.cos(a) * r];
    const end = [start[0] * 1.67 + .042, .159 + random() * .351, start[2] * 1.67];
    tuft.rod(['#9cb14a', '#819c44', '#b9c159', '#759746'][i % 4], start, end, .052, 0, 3);
  }
  return tuft.geometry();
}

export function fieldBatch(geometry, count, sway) {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  if (sway) material.onBeforeCompile = shader => {
    shader.uniforms.breeze = sway;
    shader.vertexShader = 'uniform float breeze;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      transformed.x += position.y * .24 * sin(breeze * 1.85 + instanceMatrix[3].x * .52 + instanceMatrix[3].z * .82);
    `);
  };
  const field = new THREE.InstancedMesh(geometry, material, count);
  field.receiveShadow = true;
  return field;
}

export function createMeadow(scene, seed) {
  const breeze = { value: 0 };
  const field = fieldBatch(meadowGeometry(), 3900, breeze);
  scene.add(field);
  const dummy = new THREE.Object3D(), tint = new THREE.Color();
  let last = '';
  return (player, region, cave, quality, seconds) => {
    field.visible = !cave && (!region || region.id === 'swamp');
    if (!field.visible) return;
    breeze.value = seconds;
    const cx = Math.floor(player.x / 10), cz = Math.floor(player.z / 10);
    const key = [cx, cz, quality].join('/');
    if (key === last) return;
    last = key;
    const radius = quality === 'low' ? 1 : quality === 'medium' ? 2 : 3;
    let count = 0;
    for (let i = cx - radius; i <= cx + radius; i++) for (let j = cz - radius; j <= cz + radius; j++) {
      const random = seededRandom(seed ^ (i * 73856093) ^ (j * 19349663));
      for (let k = 0; k < 78; k++) {
        const x = (i + random()) * 10, z = (j + random()) * 10;
        const y = ground(x, z, region);
        if ((Math.abs(x - 18) < 4.6 && Math.abs(z - 5) < 4.1) || y < 2.65 || Math.abs(y - terrain(x, z)) > .4) continue;
        if (Math.abs(z) < 58 && Math.abs(x + 2 * Math.sin(z * .15)) < 1.6 * random()) continue;
        const s = (.43 + random() * .86) * (.86 + .27 * Math.sin(x * .65 + Math.cos(z)));
        dummy.position.set(x, y, z);
        dummy.rotation.y = random() * Math.PI;
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        field.setMatrixAt(count, dummy.matrix);
        field.setColorAt(count++, tint.setHSL(.098 + random() * .092, .41, .64 + random() * .21));
      }
    }
    field.count = count;
    field.instanceMatrix.needsUpdate = true;
    if (field.instanceColor) field.instanceColor.needsUpdate = true;
    field.computeBoundingSphere();
  };
}
