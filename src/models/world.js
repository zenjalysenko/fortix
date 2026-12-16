import { sculpt } from './sculpt.js';
import * as THREE from 'three';
import { mesh, bevelBox, beam, mergeParts, batchByMaterial, crag, material } from './geometry.js';

export function createPineGeometries() {
  const trunk = sculpt(), crown = sculpt();
  trunk.rod('#664336', [0, -2.09, 0], [0, 4.1, 0], .34, .085, 8);
  for (let i = 0; i < 6; i++) {
    const x = Math.sin(i * 2.4), z = Math.cos(i * 2.4);
    trunk.rod('#51362d', [0, -.74, 0], [x * .64, -1.92, z * .64], .205, .095, 5);
    trunk.rod('#6d4835', [0, .15 + i * .27, 0], [x * .99, .63 + i * .27, z * .99], .098, .02, 5);
  }
  // Each whorl has alternating tips and deep cuts, with darker undersides.
  const palette = ['#17413d', '#185049', '#206057', '#296c58', '#367b5c', '#45865b', '#60965a'];
  for (let tier = 0; tier < palette.length; tier++) {
    const r = 2.1 - tier * .249;
    const cone = new THREE.ConeGeometry(r, 2.45 - tier * .162, 18, 2);
    const p = cone.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const x = p.getX(j), z = p.getZ(j), u = Math.hypot(x, z) / r;
      const a = Math.atan2(x, z) + tier * 1.82;
      const tip = Math.cos(a * 9) * .5 + .5;
      const f = (.67 + tip * .38 + .093 * Math.sin(a * 5)) * (u < .8 ? 1.21 : 1);
      p.setXYZ(j, x * f, p.getY(j) + u * (.23 - .48 * tip + .13 * Math.sin(3 * a)), z * f);
    }
    crown.add(cone, palette[tier], [0, -1.36 + tier * .617, 0], [1, 1, 1], [.059 * Math.sin(tier), tier * 2.4, .05]);
  }
  return { trunk: trunk.geometry(), crown: crown.geometry() };
}

export function forestMaterial() {
  const material = new THREE.MeshStandardMaterial({ roughness: .96, vertexColors: true });
  material.userData.painted = true;
  return material;
}

export function createPine() {
  const group = new THREE.Group(); group.name = 'pine';
  for (const [name, geometry] of Object.entries(createPineGeometries())) {
    const tree = new THREE.Mesh(geometry, forestMaterial());
    tree.name = name;
    tree.position.y = name === 'trunk' ? 1.7 : 5;
    tree.castShadow = tree.receiveShadow = true;
    group.add(tree);
  }
  return group;
}

export function createRockGeometry() {
  const stones = sculpt();
  stones.add(crag(1, 1, 2), '#73767b', [0, -.125, 0], [1.13, 1.083, .968], [.04, -.29, .16]);
  stones.add(crag(.63, 0, 6), '#555d63', [.58, -.296, .423], [1, 1, 1], [.16, .46, -.22]);
  stones.add(crag(.52, 0, 4), '#51585e', [-.563, -.284, -.43]);
  for (let i = 0; i < 5; i++) {
    const x = Math.sin(i * 2.4), z = Math.cos(i * 2.4);
    stones.oval(i % 2 ? '#bc9f72' : '#d4c09c', [x * .662, .602, z * .569], [.157, .203, .104], [.17, i * 2.4, .39]);
  }
  return stones.geometry();
}

export function createRock() {
  const group = new THREE.Group(); group.name = 'rock';
  const stone = new THREE.Mesh(createRockGeometry(), forestMaterial());
  stone.name = 'boulder';
  stone.position.y = .4;
  stone.castShadow = stone.receiveShadow = true;
  group.add(stone);
  return group;
}

export function createShelter() {
  const group = new THREE.Group(); group.name = 'shelter';
  for (const x of [-4, 0, 4]) for (const z of [-3.5, 3.5]) {
    mesh(group, 'footing', new THREE.CylinderGeometry(.232, .278, 2.21, 7), 'wood', '#8a6950', [x, -.92, z]);
  }
  for (const z of [-3.55, 0, 3.55]) mesh(group, 'joist', bevelBox(8.64, .26, .32), 'wood', '#875b40', [0, .034, z]);
  for (let i = 0; i < 14; i++) mesh(group, `deck-${i}`, bevelBox(9, .2, .55), 'wood', i % 3 ? '#c4ad90' : '#b6a18c', [0, .25, (i - 6.5) * .57]);
  for (const x of [-3, 3]) for (const z of [-2, 2]) {
    beam(group, 'post', [x, .35, z], [x, 3.6, z], .25);
    beam(group, 'brace', [x, 2.6, z], [x - Math.sign(x) * .8, 3.4, z], .15);
  }
  for (const z of [-2, 2]) beam(group, 'eave', [-4, 3.55, z], [4, 3.55, z], .2);
  beam(group, 'ridge', [-4.3, 4.55, 0], [4.3, 4.55, 0], .2);
  for (const x of [-3.9, 0, 3.9]) for (const side of [-1, 1]) beam(group, 'rafter', [x, 4.5, 0], [x, 3.45, side * 2.7], .14);
  for (const side of [-1, 1]) {
    const roof = mesh(group, 'canvas-roof', bevelBox(8.7, .08, 2.96), 'cloth', '#c99068', [0, 4, side * 1.36]);
    roof.rotation.x = side * .37;
    for (const x of [-4, 4]) beam(group, 'roof-trim', [x, 4.57, 0], [x, 3.48, side * 2.78], .1);
  }
  for (let i = 0; i < 2; i++) mesh(group, 'step', bevelBox(2.2, .15, .5), 'wood', '#bca185', [0, .08 + i * .12, 4.6 - i * .45]);
  group.userData.colliders = [-3, 3].flatMap(x => [-2, 2].map(z => ({ x, z, halfX: .52, halfZ: .52 })));
  return batchByMaterial(group);
}

export function createCave() {
  const group = new THREE.Group(); group.name = 'cave';
  mesh(group, 'cave-floor', bevelBox(28, .5, 11), 'stone', '#717b73', [-13, -5.25, 0]);
  mesh(group, 'cave-roof', bevelBox(28,.5,11), 'stone', '#555e58', [-13,1,0]);
  mesh(group, 'south-wall', bevelBox(28,6,.5), 'stone', '#555e58', [-13,-2,5.5]);
  mesh(group, 'north-west-wall', bevelBox(3,6,.5), 'stone', '#555e58', [-25.5,-2,-5.5]);
  mesh(group, 'north-east-wall', bevelBox(19,6,.5), 'stone', '#555e58', [-8.5,-2,-5.5]);
  mesh(group, 'west-wall', bevelBox(.5,6,11), 'stone', '#555e58', [-27.5,-2,0]);
  for (let i = 0; i <= 12; i++) {
    const angle = i / 12 * Math.PI;
    const stone = mesh(group, 'arch-stone', crag(1, 1, i), 'stone', i % 2 ? '#879186' : '#a0a59a', [Math.sin(i * 7) * .2, 3 + Math.sin(angle) * 4.3, Math.cos(angle) * 4.3]);
    stone.scale.set(1.05, 1.25, 1.1);
    stone.rotation.x = angle;
  }
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
    const stone = mesh(group, 'portal-foot', crag(1, 1, i + 3), 'stone', '#90988a', [0, .5 + i, side * 4.3]);
    stone.scale.set(1.1, .9, 1.1);
  }
  for (let i = 0; i < 12; i++) {
    const tooth = mesh(group, 'stalactite', new THREE.ConeGeometry(.22 + i % 3 * .08, 1.1 + i % 4 * .2, 6), 'stone', '#747d72', [-5 - i * 1.6, 2.4 + Math.sin(i) * .4, Math.sin(i * 7) * 3]);
    tooth.rotation.z = Math.PI;
  }
  return batchByMaterial(group);
}

export function createRuins() {
  const group = new THREE.Group(); group.name = 'ruins';
  for (let i = 0; i < 4; i++) {
    const x = i % 2 * 5, z = Math.floor(i / 2) * 5, height = [3.2, 3.2, 2.6, 3.7][i];
    mesh(group, 'column-base', bevelBox(1.3, .28, 1.3, .06), 'stone', '#c5baa2', [x, .14, z]);
    for (let j = 0; j < 4; j++) {
      const shaft = mesh(group, 'column-drum', new THREE.CylinderGeometry(.43, .46, (height - .5) / 4 - .025, 9), 'stone', j % 2 ? '#beb7a6' : '#d2c7b0', [x + Math.sin(i + j) * .025, .3 + (j + .5) * (height - .5) / 4, z]);
      shaft.rotation.y = j * .12;
    }
    mesh(group, 'capital', bevelBox(1.12, .22, 1.12), 'stone', '#c9bda5', [x, height - .1, z]);
  }
  for (let i = 0; i < 5; i++) mesh(group, 'lintel-block', bevelBox(1, .4, .85), 'stone', '#c2b59a', [.5 + i, 3.4, 0]);
  group.userData.colliders = Array.from({ length: 4 }, (_, i) => ({ x: i % 2 * 5, z: Math.floor(i / 2) * 5, halfX: .8, halfZ: .8 }));
  return batchByMaterial(group);
}

export function createWall() {
  const group = new THREE.Group(); group.name = 'wall';
  for (let i = 0; i < 8; i++) {
    const height = 2.72 + Math.sin(i * 3.5) * .07;
    mesh(group, 'wall-plank', bevelBox(.47, height, .17), 'wood', i % 2 ? '#d0b293' : '#c5a886', [(i - 3.5) * .5, height / 2, 0]);
  }
  for (const y of [.5, 2.2]) mesh(group, 'crossbar', bevelBox(4, .17, .1), 'wood', '#b6997b', [0, y, -.11]);
  beam(group, 'diagonal-brace', [-1.8, .45, .11], [1.8, 2.25, .11], .07);
  for (const x of [-1.7, 1.7]) for (const y of [.5, 2.2]) mesh(group, 'nail', new THREE.SphereGeometry(.035, 5, 4), 'stone', '#66716e', [x, y, .12], { metalness: .65, roughness: .4 });
  return batchByMaterial(group);
}

export function createCrystal() {
  const group = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const angle = i * 2.4;
    const shard = mesh(group, 'crystal-shard', new THREE.LatheGeometry([new THREE.Vector2(0, -.45), new THREE.Vector2(.2, -.3), new THREE.Vector2(.19, .35), new THREE.Vector2(0, .75)], 6), 'crystal', '#b9ffeb', [i ? Math.cos(angle) * .4 : 0, i ? -.15 : .2, i ? Math.sin(angle) * .4 : 0]);
    shard.scale.setScalar(i ? .6 + i * .045 : 1);
    shard.rotation.set(i ? Math.sin(angle) * .3 : 0, angle, i ? Math.cos(angle) * .3 : 0);
  }
  const object = new THREE.Mesh(mergeParts(group.children), material('crystal', '#bdffed', { emissive: '#23b49b', emissiveIntensity: 1.3, roughness: .28, metalness: .12 }));
  object.name = 'crystal'; object.castShadow = true;
  return object;
}

export function createCampfire() {
  const group = new THREE.Group(); group.name = 'campfire';
  for (let i = 0; i < 10; i++) {
    const angle = i * Math.PI / 5;
    const stone = mesh(group, 'fire-ring', crag(.22, 0, i), 'stone', '#9fa99e', [Math.cos(angle) * .67, .12, Math.sin(angle) * .67]);
    stone.scale.y = .65;
  }
  for (let i = 0; i < 4; i++) {
    const angle = i * Math.PI / 2 + .5;
    beam(group, 'firewood', [Math.cos(angle) * -.47, .15 + i % 2 * .08, Math.sin(angle) * -.47], [Math.cos(angle) * .47, .15 + i % 2 * .08, Math.sin(angle) * .47], .17, 'wood', '#8d6b4e');
  }
  batchByMaterial(group);
  const flames = new THREE.Group(); flames.name = 'campfire-flames';
  for (let i = 0; i < 8; i++) {
    const h = i ? .56 + .15 * Math.sin(i * 5) : .95;
    const fire = new THREE.LatheGeometry([[0, 0], [.14, .025], [.174, h * .32], [.086, h * .62], [0, h]].map(p => new THREE.Vector2(...p)), 6);
    fire.rotateZ(.19 * Math.sin(i * 2.4));
    const color = i % 2 ? '#ff5211' : '#ffb524';
    mesh(flames, 'flame-' + i, fire, 'flame', color, [i ? Math.sin(i * 2.4) * .23 : 0, .2, i ? Math.cos(i * 2.4) * .23 : 0], { emissive: color, emissiveIntensity: 2.5 });
  }
  group.add(flames);
  return group;
}
