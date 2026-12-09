import * as THREE from 'three';
import { mesh, bevelBox, beam } from '../models/geometry.js';
import { createShelter, createCrystal } from '../models/index.js';

export function createAdventureLandmark(id) {
  if (id === 'abandoned') { const tent = createShelter(); tent.rotation.z = .07; return tent; }
  const group = new THREE.Group(); group.name = id;
  const box = (name, w, h, d, x, y, z, color = '#98714c', surface = 'wood', extra = {}) => mesh(group, name, bevelBox(w, h, d), surface, color, [x, y, z], extra);
  const colliders = [];

  if (id === 'wreck') {
    for (let i = 0; i < 9; i++) box('broken-hull', .35, 1.6, 4, i * .55 - 2.2, .4 - Math.abs(i - 4) * .08, 0);
    for (const z of [-2, 2]) box('hull-side', 5, 1.5, .2, 0, 1, z);
    beam(group, 'broken-mast', [0, 0, 0], [1, 5, 1], .16);
    group.rotation.z = -.18;
  } else if (id === 'radio') {
    box('radio-case', 1.7, .8, .8, 0, .65, 0, '#566c63', 'stone');
    for (const x of [-.55, .55]) mesh(group, 'dial', new THREE.SphereGeometry(.13, 8, 6), 'stone', '#d3dba9', [x, .7, .45]);
    beam(group, 'antenna', [0, 1, 0], [0, 6, 0], .06, 'stone', '#b4c1c6');
    beam(group, 'antenna-cross', [-1, 5, 0], [1, 5, 0], .04, 'stone', '#b4c1c6');
  } else if (id === 'military') {
    // Watchtower + Bunker walls + Radar + Crates
    for (const [x, z] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) {
      beam(group, 'tower-post', [x, 0, z], [x, 6.5, z], .22, 'stone', '#4c544f');
      colliders.push({ x, z, halfX: .5, halfZ: .5 });
    }
    box('tower-deck', 9.2, .35, 9.2, 0, 4.2, 0, '#555d56', 'stone');
    box('tower-roof', 9.6, .3, 9.6, 0, 6.6, 0, '#444c47', 'stone');
    // Outer concrete barricades
    for (const [x, z, w, d] of [[-8, 0, 1.2, 8], [8, 0, 1.2, 8], [0, -8, 10, 1.2]]) {
      box('barricade', w, 1.6, d, x, .8, z, '#737975', 'stone');
      colliders.push({ x, z, halfX: w / 2, halfZ: d / 2 });
    }
    beam(group, 'radar-mast', [0, 6.7, 0], [0, 9.5, 0], .1, 'stone', '#9aa6aa');
    mesh(group, 'radar-dish', new THREE.ConeGeometry(1.4, .6, 10), 'stone', '#adb7ba', [0, 9.5, .4]).rotation.x = .9;
  } else if (id === 'village') {
    // Two weathered wooden cabins + well
    for (const [cx, cz] of [[-6, -4], [6, 3]]) {
      box('cabin-floor', 6, .25, 5, cx, .12, cz, '#8d7355');
      box('cabin-back', 6, 2.8, .3, cx, 1.5, cz - 2.4, '#7d6245');
      box('cabin-left', .3, 2.8, 5, cx - 2.9, 1.5, cz, '#7d6245');
      box('cabin-right', .3, 2.8, 5, cx + 2.9, 1.5, cz, '#7d6245');
      box('cabin-roof', 6.6, .35, 5.6, cx, 3.0, cz, '#5f4b37');
      colliders.push({ x: cx, z: cz - 2.4, halfX: 3, halfZ: .3 }, { x: cx - 2.9, z: cz, halfX: .3, halfZ: 2.5 }, { x: cx + 2.9, z: cz, halfX: .3, halfZ: 2.5 });
    }
    mesh(group, 'well-ring', new THREE.CylinderGeometry(1.2, 1.3, 1, 10, 1, true), 'stone', '#8a8d85', [0, .5, 4]);
    colliders.push({ x: 0, z: 4, halfX: 1.3, halfZ: 1.3 });
  } else if (id === 'bunker') {
    // Armored concrete bunker entrance with glowing beacon
    box('bunker-shell', 8, 2.4, 7, 0, 1.1, 0, '#464d52', 'stone');
    box('bunker-hatch', 2.4, .25, 2.4, 0, 2.35, .5, '#2b3136', 'stone', { metalness: .8, roughness: .3 });
    beam(group, 'bunker-pole', [-3.2, 2.3, -2.5], [-3.2, 5.2, -2.5], .08, 'stone', '#7b858a');
    mesh(group, 'bunker-beacon', new THREE.SphereGeometry(.2, 8, 6), 'crystal', '#ff9933', [-3.2, 5.3, -2.5], { emissive: '#ff6600', emissiveIntensity: 1.5 });
    colliders.push({ x: 0, z: 0, halfX: 4, halfZ: 3.5 });
  } else if (id === 'dock') {
    // Wooden pier extending into the sea
    for (let i = 0; i < 8; i++) {
      box('pier-plank', 1.6, .22, 3.6, -i * 1.8, .35, 0, i % 2 ? '#9a7a56' : '#8a6b48');
    }
    for (const x of [0, -5.4, -10.8, -14.4]) for (const z of [-1.6, 1.6]) {
      beam(group, 'pier-post', [x, -1.5, z], [x, 1.2, z], .14, 'wood', '#684e34');
    }
  } else if (id === 'hunters') {
    const camp = createShelter(); camp.scale.setScalar(.85); group.add(camp);
    beam(group, 'rack-l', [4, 0, -2], [4, 2.4, -2], .1);
    beam(group, 'rack-r', [4, 0, 2], [4, 2.4, 2], .1);
    beam(group, 'rack-top', [4, 2.2, -2], [4, 2.2, 2], .08);
    mesh(group, 'target-disc', new THREE.CylinderGeometry(.75, .75, .15, 12), 'cloth', '#d8c59e', [-5, 1.2, 3]).rotation.z = Math.PI / 2;
    colliders.push({ x: 4, z: -2, halfX: .3, halfZ: .3 }, { x: 4, z: 2, halfX: .3, halfZ: .3 });
  } else if (id === 'crater') {
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5;
      const rx = Math.cos(a) * 6.5, rz = Math.sin(a) * 6.5;
      box('crater-rock', 2.2, 1.8, 2.2, rx, .7, rz, '#575e63', 'stone');
      colliders.push({ x: rx, z: rz, halfX: 1.1, halfZ: 1.1 });
    }
    const core = createCrystal(); core.scale.setScalar(1.6); core.position.set(0, .8, 0); group.add(core);
    const glow = new THREE.PointLight('#3ef0d8', 22, 24); glow.position.set(0, 2.5, 0); group.add(glow);
  }
  group.userData.colliders = colliders;
  return group;
}

export function createLootChest(rarity = 'common') {
  const group = new THREE.Group();
  group.name = `world-chest-${rarity}`;
  const trimColors = { common: '#8d9699', rare: '#4aa3ff', epic: '#b75cff', legendary: '#ffbe33' };
  const trim = trimColors[rarity] || trimColors.common;
  mesh(group, 'chest-base', bevelBox(1.5, .75, .9, .04), 'wood', '#5c4128', [0, .38, 0]);
  mesh(group, 'chest-lid', bevelBox(1.56, .24, .96, .04), 'wood', '#704f30', [0, .86, 0]);
  mesh(group, 'chest-band', bevelBox(1.6, .12, .98, .02), 'crystal', trim, [0, .74, 0], { emissive: trim, emissiveIntensity: rarity === 'common' ? .1 : .65, metalness: .7 });
  mesh(group, 'chest-lock', bevelBox(.2, .25, .1, .02), 'crystal', trim, [0, .68, .48], { emissive: trim, emissiveIntensity: .8 });
  return group;
}

export function createCavePassages() {
  const group = new THREE.Group(); group.name = 'cave-passages';
  const box = (name, w, h, d, x, y, z) => mesh(group, name, bevelBox(w, h, d), 'stone', '#59665e', [x, y, z]);
  // Coordinates are relative to the original cave entrance. Open junctions connect both passages.
  box('north-floor', 6, .5, 18, -21, -5.25, -9);
  box('north-roof', 6, .5, 14, -21, .5, -11);
  box('west-wall', .5, 5.5, 14, -24, -2.25, -11);
  box('east-wall', .5, 5.5, 8, -18, -2.25, -8);
  box('end-wall', 17, .5, 6, -18.5, -5.25, -15);
  box('east-roof', 11, .5, 6, -15.5, .5, -15);
  box('north-wall', 17, 5.5, .5, -18.5, -2.25, -18);
  box('south-wall', 8, 5.5, .5, -14, -2.25, -12);
  box('end-wall', .5, 5.5, 6, -10, -2.25, -15);
  const artifact = createCrystal(); artifact.name = 'story-artifact'; artifact.position.set(-12, -4, -15); group.add(artifact);
  const light = new THREE.PointLight('#64dfe0', 20, 20); light.position.copy(artifact.position); group.add(light);
  return group;
}
