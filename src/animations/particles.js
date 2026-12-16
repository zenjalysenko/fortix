import * as THREE from 'three';
import { seededRandom } from '../game/rules.js';

function particles(parent, name, count, color) {
  const batch = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1),
    new THREE.MeshBasicMaterial({ color, toneMapped: false }), count);
  batch.name = name;
  batch.frustumCulled = false;
  parent.add(batch);
  return batch;
}

export function createEmbers(fire, count = 24) {
  const batch = particles(fire, 'embers', count, '#ffb332');
  const dummy = new THREE.Object3D();
  return time => {
    for (let i = 0; i < count; i++) {
      const age = (time * (.44 + .095 * Math.sin(i)) + i / count) % 1;
      const size = .017 * (1 - age * age);
      dummy.position.set(Math.sin(i * 7 + age * 3) * .32 - age * age * .7, .37 + age * (2.4 + Math.sin(i)), Math.cos(i * 5 + age * 2) * .33);
      dummy.scale.set(size, size * 1.91, size);
      dummy.rotation.z = age * .61;
      dummy.updateMatrix();
      batch.setMatrixAt(i, dummy.matrix);
    }
    batch.instanceMatrix.needsUpdate = true;
  };
}

export function createWeather(scene) {
  const fireflies = particles(scene, 'fireflies', 115, '#fff09f');
  const rain = particles(scene, 'rain', 490, '#bbcfe2');
  const dummy = new THREE.Object3D(), random = seededRandom(4528);
  const offsets = Array.from({ length: rain.count }, () => [random(), random(), random()]);
  rain.material.transparent = true;
  rain.material.opacity = .48;
  rain.material.depthWrite = false;
  const wrap = (v, d) => v - d * Math.floor(v / d) - d / 2;
  return (player, weather, cave, night, time) => {
    rain.visible = !cave && weather !== 'clear';
    fireflies.visible = !cave && night && !rain.visible;
    if (!rain.visible && !fireflies.visible) return;
    const batch = rain.visible ? rain : fireflies;
    const fall = weather === 'storm' ? 29 : 18;
    for (let i = 0; i < batch.count; i++) {
      const [x, y, z] = offsets[i];
      if (rain.visible) {
        dummy.position.set(wrap(x * 34 + time * 3 - player.x, 34), wrap(y * 18 - time * fall - player.y, 18) + 5, wrap(z * 34 - player.z, 34));
        dummy.scale.set(.013, fall * .009, .013);
        dummy.rotation.z = .158;
      } else {
        dummy.position.set(wrap(x * 54 - player.x + Math.sin(time + i), 54), wrap(y * 12 - player.y + Math.cos(time + i), 12) + 2, wrap(z * 54 - player.z, 54));
        dummy.scale.setScalar(.017 + Math.sin(time * 2 + i) * .015);
      }
      dummy.updateMatrix();
      batch.setMatrixAt(i, dummy.matrix);
    }
    batch.position.set(player.x, player.y, player.z);
    batch.instanceMatrix.needsUpdate = true;
  };
}
