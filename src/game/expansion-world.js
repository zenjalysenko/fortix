import * as THREE from 'three';
import { createIsland, terrain, createCharacter } from '../models/index.js';
import { islands } from './expansion.js';
import { createBuilding } from './buildings.js';

const material = color => new THREE.MeshStandardMaterial({ color, roughness: .85 });
function part(parent, geometry, color, x, y, z, name = '') {
  const mesh = new THREE.Mesh(geometry, material(color)); mesh.position.set(x, y, z); mesh.name = name; mesh.castShadow = true; parent.add(mesh); return mesh;
}
export function createWildlife(type) {
  const g = new THREE.Group(); g.userData.animal = type;
  if (type === 'bird') {
    part(g, new THREE.SphereGeometry(.4, 8, 6), '#a0afbb', 0, .8, 0).scale.set(.65, .8, 1.3);
    part(g, new THREE.ConeGeometry(.12, .4, 5), '#e8be67', 0, .85, .55).rotation.x = Math.PI / 2;
    for (const x of [-.5, .5]) part(g, new THREE.BoxGeometry(.8, .07, .45), '#728698', x, .85, 0, x < 0 ? 'wing-left' : 'wing-right');
  } else {
    const color = type === 'deer' ? '#a77b50' : type === 'boar' ? '#674b39' : '#838d92';
    part(g, new THREE.BoxGeometry(.85, .9, 1.7), color, 0, 1.1, 0);
    part(g, new THREE.BoxGeometry(.65, .7, .75), color, 0, 1.5, .95);
    for (const x of [-.3, .3]) for (const z of [-.6, .6]) part(g, new THREE.BoxGeometry(.18, .8, .22), color, x, .4, z, `leg-${x}-${z}`);
    if (type === 'deer') for (const x of [-.25, .25]) part(g, new THREE.CylinderGeometry(.05, .08, .9, 5), '#d5c6a0', x, 2.1, 1).rotation.z = x;
    else for (const x of [-.2, .2]) part(g, new THREE.ConeGeometry(.14, .4, 4), color, x, 1.98, .9);
  }
  return g;
}
function createBoat() {
  const g = new THREE.Group();
  part(g, new THREE.BoxGeometry(2.3, .25, 4.6), '#986d44', 0, .35, 0);
  for (const x of [-1.05, 1.05]) part(g, new THREE.BoxGeometry(.18, .65, 4.6), '#b18a5b', x, .65, 0);
  for (const z of [-1, .9]) part(g, new THREE.BoxGeometry(2, .15, .4), '#ba9668', 0, .75, z);
  part(g, new THREE.BoxGeometry(.13, .12, 5.7), '#dbc49a', 0, 1, 0).rotation.y = .6;
  return g;
}
export function createExpansionWorld(scene, npcs) {
  const boats = [], nodes = [];
  const dockBoat = createBoat(); dockBoat.position.set(-288, .15, -65); scene.add(dockBoat); boats.push(dockBoat);
  for (const i of islands) {
    scene.add(createIsland(i));
    const boat = createBoat(); boat.position.set(i.x - 68, .15, i.z); scene.add(boat); boats.push(boat);
    const node = new THREE.Group();
    for (let n = 0; n < 5; n++) part(node, i.id === 'swamp' ? new THREE.ConeGeometry(.6, 1.6, 5) : new THREE.OctahedronGeometry(1.2), i.id === 'snow' ? '#9beafa' : i.id === 'volcano' ? '#e9c353' : '#83b76a', Math.sin(n * 3) * 2, 1, Math.cos(n * 3) * 2);
    node.position.set(i.x + 12, terrain(i.x + 12, i.z), i.z); scene.add(node); nodes.push({ id: i.id, object: node });
    const fire = createBuilding('campfire'); fire.position.set(i.x - 53, terrain(i.x - 53, i.z + 8), i.z + 8); scene.add(fire);
    if (i.id === 'swamp') for (let n = 0; n < 20; n++) {
      const x = i.x + Math.sin(n * 7) * 37, z = i.z + Math.cos(n * 3) * 37;
      part(scene, new THREE.CylinderGeometry(.3, .55, 5, 5), '#4c4936', x, terrain(x, z) + 2, z);
      part(scene, new THREE.SphereGeometry(2.3, 6, 4), '#425b32', x, terrain(x, z) + 4.5, z);
    }
    if (i.id === 'volcano') part(scene, new THREE.CylinderGeometry(6, 6, .3, 20), '#f27129', i.x, terrain(i.x, i.z) + .2, i.z);
  }
  const npcModels = npcs.map(n => {
    const g = createCharacter(); g.position.set(n.x, terrain(n.x, n.z), n.z); scene.add(g); return g;
  });
  const event = new THREE.Group(); scene.add(event);
  const crate = createBuilding('chest'); event.add(crate);
  const beacon = part(event, new THREE.CylinderGeometry(.15, .15, 10, 6), '#efc86d', 0, 5, 0);
  const tracks = new THREE.InstancedMesh(new THREE.CircleGeometry(.13, 6), material('#46382b'), 80); tracks.count = 0; scene.add(tracks);
  tracks.frustumCulled = false;
  const trackRecords = [], dummy = new THREE.Object3D(); let trackTimer = 0;
  function update(state, player, enemies, dt, time) {
    for (const b of boats) b.visible = !!state.boat;
    for (const node of nodes) node.object.scale.setScalar(state.islandHarvest[node.id] > 0 ? .35 : 1);
    for (let n = 0; n < npcModels.length; n++) npcModels[n].rotation.y = Math.atan2(player.x - npcs[n].x, player.z - npcs[n].z);
    event.visible = !!state.event;
    if (state.event) {
      event.position.set(state.event.x, terrain(state.event.x, state.event.z), state.event.z);
      beacon.material.color.set(state.event.type === 'distress' ? '#ef7c67' : state.event.type === 'trader' ? '#9bd9c0' : '#efc86d');
    }
    trackTimer -= dt;
    for (const t of trackRecords) t.life -= dt;
    while (trackRecords[0]?.life <= 0) trackRecords.shift();
    if (trackTimer <= 0) {
      trackTimer = 3;
      for (const e of enemies) if (e.isAnimal && e.alive && e.type !== 'bird' && Math.hypot(e.x - player.x, e.z - player.z) < 65) {
        if (trackRecords.length >= 80) trackRecords.shift();
        trackRecords.push({ x: e.x, z: e.z, yaw: e.group.rotation.y, life: 60 });
      }
      tracks.count = trackRecords.length;
      trackRecords.forEach((t, i) => { dummy.position.set(t.x, terrain(t.x, t.z) + .04, t.z); dummy.rotation.set(-Math.PI / 2, 0, t.yaw); dummy.scale.set(.7, 1.7, 1); dummy.updateMatrix(); tracks.setMatrixAt(i, dummy.matrix); });
      tracks.instanceMatrix.needsUpdate = true;
    }
  }
  return { update };
}
