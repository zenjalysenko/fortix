import * as THREE from 'three';
import { createCharacter, createPineGeometries, createCampfire, createOcean } from './models/index.js';
import { createWildlife } from './models/wildlife.js';
import { forestMaterial } from './models/world.js';
import { addSky } from './models/atmosphere.js';
import { fieldBatch, meadowGeometry, mountainRange } from './models/landscape.js';
import { sculpt } from './models/sculpt.js';
import { crag } from './models/geometry.js';
import { animateCharacter } from './animations/characters.js';
import { createEmbers } from './animations/particles.js';
import { seededRandom } from './game/rules.js';

function lighthouse(scene, x, y, z) {
  const tower = sculpt();
  for (let i = 0; i < 5; i++) {
    tower.rod(i % 2 ? '#b42f1c' : '#fff2ce', [0, 2 * i, 0], [0, 2 * i + 2, 0], 1.75 - .16 * i, 1.59 - .16 * i, 12);
    tower.box('#213440', [0, 2 * i + 1, 1.65 - .16 * i], [.32, .65, .18]);
  }
  tower.rod('#273848', [0, 10, 0], [0, 10.48, 0], 1.49, 1.49, 12);
  tower.rod('#4f2828', [0, 11.91, 0], [0, 12.87, 0], 1.36, .09, 12);
  tower.rod('#24252c', [0, 12.87, 0], [0, 13.56, 0], .08, .04);
  for (let i = 0; i < 8; i++) {
    const a = Math.PI * i / 4;
    const u = .93 * Math.sin(a), v = .93 * Math.cos(a);
    tower.rod('#2c2d34', [u, 10.4, v], [u, 12, v], .079);
    tower.rod('#242127', [u * 1.48, 10.44, v * 1.48], [u * 1.48, 11.16, v * 1.48], .048);
  }
  tower.add(new THREE.TorusGeometry(1.377, .055, 4, 12), '#26222a', [0, 11.15, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  const model = tower.finish(scene, 'lighthouse');
  model.position.set(x, y, z);
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(.84, .84, 1.52, 12), new THREE.MeshBasicMaterial({ color: '#fff5b0', toneMapped: false }));
  beacon.position.set(0, 11.19, 0);
  model.add(beacon);
}

// This scene has its own clock. No physics, save timers or world random numbers
// advance while the player is in the title screen or its submenus.
export function createTitleScene(applyTextures) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#ffb28c', .0098);
  const camera = new THREE.PerspectiveCamera(45, 1, .08, 850);
  const random = seededRandom(242);
  const ocean = createOcean();
  ocean.position.y = -5.2;
  scene.add(ocean);
  const sky = addSky(scene, ocean);
  const sun = new THREE.DirectionalLight('#ffbb66', 4.1);
  sun.position.set(-12, 9, -21);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 50 });
  sun.shadow.normalBias = .013;
  sun.shadow.bias = -.0004;
  const rim = new THREE.DirectionalLight('#ffe5b4', 1.15);
  rim.position.set(9, 5, 2);
  scene.add(sun, rim, new THREE.HemisphereLight('#b2cffb', '#c18474', 1.45));
  const far = mountainRange(139, 32, '#675176', 192, true);
  const near = mountainRange(86, 14, '#303550', 8);
  far.position.y = near.position.y = -5.8;
  scene.add(far, near);

  const pines = [], rocks = sculpt();
  const rockTints = ['#475057', '#323943', '#524c4b', '#433940', '#776053'];
  function boulder(x, y, z, sx, sy, sz, color) {
    rocks.add(crag(1, 0, x * 17), color || rockTints[Math.floor(random() * rockTints.length)],
      [x, y, z], [sx, sy, sz], [random() * .29, random() * 6, random() * .26]);
  }
  // Flanking headlands and a smaller lighthouse island in the bay.
  for (const [x, z, radius, height] of [[-33,-38,24,11], [37,-51,24,10], [-4.6,-52,8,4.4], [8,-28,3.25,1.52], [19,-23,5,2]]) {
    for (let i = 0; i < 75; i++) {
      const a = i * 2.4, r = Math.sqrt(random());
      const u = x + Math.cos(a) * r * radius, v = z + Math.sin(a) * r * radius * .5;
      const h = (1.1 - r * .73) * height * (.73 + .6 * random());
      boulder(u, -5.8, v, radius * .262, h, radius * .201);
      if (radius > 10) pines.push([u, h * .77 - 6.9, v, .36 + random() * .85]);
    }
  }
  lighthouse(scene, -4.6, -2.59, -52);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 38; i++) {
      const x = ((side > 0 ? 8 : 7.3) + random() * 10) * side, z = -3.5 - random() * 14;
      const y = -2.2 + .27 * (Math.abs(x) - 7);
      boulder(x, y - 2, z, 2.45, 2.2, 2.75);
      pines.push([x, y - .91, z, .6 + random() * .83]);
    }
  }
  pines.push([-4.36, -.36, .36, 1.61], [-4.22, -.4, -2.8, 1.17], [5.11, -.45, -.93, 1.63], [6.22, -.75, -5.84, 1.03], [5.54, -.67, -3.83, .69], [-3.82, -.81, -4.9, .674]);
  for (const [name, geometry] of Object.entries(createPineGeometries())) {
    const batch = new THREE.InstancedMesh(geometry, forestMaterial(), pines.length);
    batch.castShadow = batch.receiveShadow = true;
    const dummy = new THREE.Object3D();
    pines.forEach(([x, y, z, s], i) => {
      dummy.position.set(x, y + (name === 'trunk' ? 1.7 : 5) * s, z);
      dummy.scale.set(s * .79, s, s * .79);
      dummy.rotation.y = i * 2.4;
      dummy.updateMatrix();
      batch.setMatrixAt(i, dummy.matrix);
      batch.setColorAt(i, new THREE.Color().setScalar(.335 + .35 * Math.sin(i * 4.5) ** 2));
    });
    scene.add(batch);
  }
  const ground = sculpt();
  ground.rod('#765239', [0, -6, 2.6], [0, -.036, 2.6], 8, 5.37, 22);
  ground.finish(scene, 'outcrop');
  const breeze = { value: 0 }, grass = fieldBatch(meadowGeometry(208), 730, breeze);
  const dummy = new THREE.Object3D();
  const flowers = sculpt();
  let count = 0;
  for (let i = 0; i < 730; i++) {
    const x = random() * 10 - 5, z = random() * 6 - 2.56;
    if (Math.hypot(x, z - 2.6) > 5.29) continue;
    const dist = Math.hypot(x - 2.47, (z - .32) * 1.2);
    if (dist < 1.72 + random() * .36) {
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
  scene.add(grass);
  flowers.finish(scene, 'wildflowers');
  for (let i = 0; i < 34; i++) {
    const a = i * Math.PI / 17;
    boulder(Math.cos(a) * 5.47, -.97, 2.6 + Math.sin(a) * 5.47, 1.65, .97 + random() * .61, 1.24);
  }
  for (const [x, z, r] of [[-1.45,.64,.82],[.34,2.36,.51],[3.97,1.29,.63],[4.6,.12,.94],[3.65,-1.1,.62]]) boulder(x, -.14, z, r, r * .79, r * .96);
  rocks.finish(scene, 'coastal-rocks');

  const hero = createCharacter();
  applyTextures?.(hero);
  hero.rotation.y = -2.69;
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
  scene.add(hero, fire);
  const gulls = Array.from({ length: 7 }, (_, i) => {
    const bird = createWildlife('bird');
    bird.scale.setScalar(.29 + random() * .28);
    bird.rotation.y = -1.25;
    bird.position.set(i * 1.22, 4.37 + random() * 2.46, -17 - random() * 6);
    scene.add(bird);
    return { bird, anim: animateCharacter(bird) };
  });
  const direction = new THREE.Vector3(.056, .111, -1);
  let time = 0;
  function render(renderer, dt, aspect) {
    time += dt;
    if (camera.aspect !== aspect) {
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
    }
    const portrait = aspect <= 1;
    fire.position.x = portrait ? 3.21 : Math.min(3.21, 1.58 + aspect * 1.01);
    camera.position.set(portrait ? 1.48 : 1.62 - 1.06 * aspect, portrait ? 2.78 : 2.15, portrait ? 7.8 : 6.38);
    camera.rotation.x = portrait ? -.03 : -.105;
    sky(direction, 1, 0, time);
    breeze.value = time;
    idle.update(dt);
    embers(time);
    flames.forEach((f, i) => {
      f.scale.y = .96 + .316 * Math.sin(time * 9 + i * 2);
      f.rotation.z = .25 + .155 * Math.cos(time * 6 + i);
    });
    light.intensity = 7.1 + Math.sin(time * 13) + .52 * Math.cos(time * 19);
    gulls.forEach(({ bird, anim }, i) => {
      anim.update(dt, { speed: 1 });
      bird.position.x = ((i * 1.85 + 8.3 - time * .67) % 31 + 31) % 31 - 7;
      bird.rotation.z = Math.sin(time + i) * .19;
    });
    renderer.render(scene, camera);
  }
  function dispose() {
    const geometries = new Set(), materials = new Set();
    scene.traverse(node => {
      if (node.geometry) geometries.add(node.geometry);
      // Named surfaces are cached and shared with the live island.
      if (node.material && (!Object.hasOwn(node.material.userData, 'surface') || node.material.userData.surface === 'hero-trousers')) materials.add(node.material);
      if (node.isInstancedMesh) node.dispose();
    });
    for (const item of [...geometries, ...materials]) item.dispose();
    sun.shadow.dispose();
    scene.clear();
  }
  return { render, dispose };
}
