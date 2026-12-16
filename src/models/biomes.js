import * as THREE from 'three';
import { seededRandom } from '../game/rules.js';
import { sculpt } from './sculpt.js';
import { ground } from './terrain.js';
import { createPineGeometries, forestMaterial } from './world.js';
import { crag } from './geometry.js';

export function decorateIsland(scene, region, addSolid, structures) {
  const snow = region.id === 'snow', lava = region.id === 'volcano';
  const random = seededRandom(region.radius + region.x * 3 + region.z * 107);
  const shore = sculpt(), pines = [];
  // A clear crossing connects the landing, the fire and the central deposit.
  for (let i = 0; i < 134; i++) {
    const angle = i * 2.4, radius = 11 + Math.sqrt(random()) * 50;
    const x = region.x + Math.cos(angle) * radius, z = region.z + Math.sin(angle) * radius;
    if (Math.abs(z - region.z) < 6 || Math.hypot(x - region.x + 53, z - region.z - 8) < 6) continue;
    if (structures.some(b => Math.hypot(b.x - x, b.z - z) < 4)) continue;
    const y = ground(x, z, region), s = .63 + random() * .67;
    if (snow && i % 2) {
      pines.push({ x, y, z, s });
      addSolid(x, z, .27 * s, .27 * s, 0, y + s * 6);
    } else if (!snow && !lava && i % 3 === 1) {
      shore.rod('#493c2e', [x, y - .21, z], [x + .31, y + 4.12 * s, z], .393, .147);
      for (let j = -1; j <= 1; j++) {
        shore.oval(j ? '#477947' : '#789f43', [x + .3 + j * 1.4, y + s * (4.74 - Math.abs(j)), z + j * .65], [2.4, 1.51 * s, 1.69], undefined, 1);
        shore.rod('#57412c', [x, y + 1.14, z], [x + j * 1.61, y + 3.45 * s, z + j * .6], .164, .093);
      }
      addSolid(x, z, .37, .37, 0, y + 4.7 * s);
    } else {
      const h = lava && i % 3 === 0 ? 2 + random() * 4 : .28;
      shore.add(crag(1, 0, i), lava ? '#3c3137' : snow ? '#75879c' : '#677043', [x, y - .134, z], [s, s * h, s], [.12, angle, -.21]);
      if (h > 1) addSolid(x, z, .65 * s, .65 * s, 0, y + h * s);
    }
  }
  const outcrops = shore.finish(scene, region.id + '-shore');
  outcrops.geometry.computeBoundingSphere();
  if (snow) {
    const dummy = new THREE.Object3D();
    for (const [name, geometry] of Object.entries(createPineGeometries())) {
      const crown = name === 'crown';
      if (crown) {
        const colors = geometry.attributes.color;
        for (let n = 0; n < colors.count; n++) {
          if (geometry.attributes.normal.getY(n) > .175) colors.setXYZ(n, .7, .86, .99);
        }
      }
      const batch = new THREE.InstancedMesh(geometry, forestMaterial(), pines.length);
      batch.receiveShadow = batch.castShadow = true;
      pines.forEach(({ x,y,z,s }, i) => {
        dummy.position.set(x, y + (crown ? 5 : 1.7) * s, z);
        dummy.rotation.y = i * 2.4;
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        batch.setMatrixAt(i, dummy.matrix);
      });
      scene.add(batch);
    }
  }
}

// Keep details clear of the playable corridor and of the north junction.
export function caveDetails() {
  const group = new THREE.Group(), stone = sculpt(), crystal = sculpt();
  const random = seededRandom(802);
  for (let j = 0; j < 28; j++) for (const side of [-1, 1]) {
    if (side === -1 && j >= 18 && j <= 24) continue;
    const z = side * 5.46;
    for (const y of [-4.55, -2.39, -.24]) {
      const color = ['#45555f','#4a4957','#536874'][Math.floor(random() * 3)];
      stone.add(crag(1, 0, j), color, [-j, y, z], [1.24, 1.54 + random(), .57 + random() * .53], [.12, .17, .02]);
    }
    const x = -j - random() * .4, v = side * (.7 + random() * 3.4);
    stone.rod('#435560', [x,.9,v], [x + .175, -.43 - random() * 1.22, v], .23 + random() * .23, 0);
    stone.oval('#4a5560', [x,-4.955,side * (3.52 + random())], [.38,.198,.497]);
  }
  for (const [x,z] of [[-13,-4.25],[-20,4.32],[-26,.8],[-19,-10]]) {
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4;
      const d = Math.sin(a), v = Math.cos(a);
      crystal.rod(i % 2 ? '#2df5df' : '#34bdef', [x + d * .23,-5,z + v * .244], [x + d * .67,-4 + random() * 1.37,z + v * .79], .23, .012, 5);
    }
  }
  stone.finish(group, 'cavern-walls');
  const minerals = crystal.finish(group, 'luminous-deposits');
  minerals.material = new THREE.MeshBasicMaterial({ vertexColors: true });
  const glow = new THREE.PointLight('#53e3fa', 42, 21);
  glow.position.set(-20, -2.68, .48);
  group.add(glow);
  return group;
}
