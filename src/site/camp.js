import * as THREE from 'three';
import { createCharacter, createCampfire } from '../models/index.js';
import { fieldBatch, meadowGeometry } from '../models/landscape.js';
import { sculpt } from '../models/sculpt.js';
import { crag } from '../models/geometry.js';
import { animateCharacter } from '../animations/characters.js';
import { createEmbers } from '../animations/particles.js';
import { seededRandom } from '../game/rules.js';
import { grove } from './landmarks.js';

export function createCamp(applyTextures) {
  const group = new THREE.Group();
  const random = seededRandom(242);
  const rocks = sculpt();
  const rockTints = ['#475057', '#323943', '#524c4b', '#433940', '#776053'];
  function boulder(x, y, z, sx, sy, sz, color) {
    rocks.add(crag(1, 0, x * 17), color || rockTints[Math.floor(random() * rockTints.length)],
      [x, y, z], [sx, sy, sz], [random() * .29, random() * 6, random() * .26]);
  }

  const ground = sculpt();
  ground.rod('#765239', [0, -6, 2.6], [0, -.036, 2.6], 8, 5.37, 22);
  ground.finish(group, 'outcrop');
  const breeze = { value: 0 }, grass = fieldBatch(meadowGeometry(208), 730, breeze);
  const dummy = new THREE.Object3D();
  const flowers = sculpt();
  let count = 0;
  for (let i = 0; i < 730; i++) {
    const x = random() * 10 - 5, z = random() * 6 - 2.56;
    if (Math.hypot(x, z - 2.6) > 5.29) continue;
    const dist = Math.hypot(x - 1.99, (z - .32) * 1.2);
    if (dist < 1.5 + random() * .31) {
      if (i % 3 === 0) boulder(x, -.044, z, .041 + random() * .092, .024 + random() * .05, .09);
      continue;
    }
    const scale = .38 + random() * .89;
    dummy.position.set(x, -.048, z);
    dummy.rotation.y = i * 2.4;
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    grass.setMatrixAt(count, dummy.matrix);
    grass.setColorAt(count++, new THREE.Color(i % 3 ? '#b2a746' : '#718d36'));
    if (i % 7 === 0) {
      const h = scale * .46;
      flowers.rod('#6f8d3b', [x, -.05, z], [x + .064, h, z], .015, .007);
      flowers.oval(i % 2 ? '#ffe5a4' : '#ff971f', [x + .064, h, z], [.053, .04, .062]);
    }
    if (i % 16 === 0) boulder(x, -.106, z, .348, .185, .224);
  }
  grass.count = count;
  group.add(grass);
  flowers.finish(group, 'wildflowers');
  for (let i = 0; i < 34; i++) {
    const a = i * Math.PI / 17;
    boulder(Math.cos(a) * 5.47, -.97, 2.6 + Math.sin(a) * 5.47, 1.65, .97 + random() * .61, 1.24);
  }
  for (const [x, z, r] of [[-1.45,.64,.82],[.12,2.36,.43],[3.97,1.29,.63],[4.6,.12,.94],[4.25,-1.35,.59]]) boulder(x, -.14, z, r, r * .79, r * .96);
  rocks.finish(group, 'coastal-rocks');

  const hero = createCharacter();
  applyTextures?.(hero);
  hero.rotation.y = 2.76;
  hero.position.set(1.62, -.02, 0);
  hero.getObjectByName('left-leg').rotation.z = -.091;
  hero.getObjectByName('right-leg').rotation.z = .116;
  const idle = animateCharacter(hero);
  const fire = createCampfire();
  fire.position.set(3.21, -.029, .559);
  const flames = fire.getObjectByName('campfire-flames').children;
  const light = new THREE.PointLight('#ff7825', 7, 4.8);
  light.position.y = .89;
  fire.add(light);
  const embers = createEmbers(fire, 38);
  group.add(hero, fire);

  const forest = new THREE.Group();
  const trees = [];
  for (let i = 0; i < 28; i++) {
    const x = -3 - random()*9, z = -2.14-random()*11;
    trees.push([x,-3,z, .71 + random()*.84]);
  }
  trees.push([-3.6, -.41, -.6, 1.36],[-2.35, -.5,-3.02,1.17]);
  grove(forest, trees);
  group.add(forest);
  const right = new THREE.Group();
  grove(right,[[0,-1.32,-1.56,1.31],[.46,-1.48,-2.91,.85]]);
  group.add(right);

  function update(time, dt, aspect, x, animal, portrait) {
    group.position.x = x - 1.62;
    if (!animal) idle.update(dt);
    hero.visible = !animal;
    fire.visible = !animal && !portrait;
    fire.position.x = Math.min(3.68, 1.62 + 1.15 * aspect);
    right.visible = !portrait;
    right.position.x = 1.62 + 3.39 * aspect;
    forest.visible = !portrait;
    forest.position.x = 1.58 - aspect * 1.36;
    breeze.value = time;
    if (!fire.visible) return;
    embers(time);
    flames.forEach((f, i) => {
      f.scale.y = .96 + .316 * Math.sin(time * 9 + i * 2);
      f.rotation.z = .25 + .155 * Math.cos(time * 6 + i);
    });
    light.intensity = 7.1 + Math.sin(time * 13) + .52 * Math.cos(time * 19);
  }
  return { group, update };
}
