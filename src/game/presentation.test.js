import { createSite, islands as locations, animals } from '../site/catalog.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { createFollowCamera } from './follow-camera.js';
import { createState, loadSave } from './rules.js';
import { createIsland, ground } from '../models/terrain.js';
import { islands } from './expansion.js';
import { createWeather, createEmbers } from '../animations/particles.js';
import { createTitleScene } from '../title-scene.js';
import { caveWalkable } from './adventure.js';

test('actors use triangle heights on the main island and every neighbor', () => {
  const ray = new THREE.Raycaster();
  for (const region of [null, ...islands]) {
    const island = createIsland(region);
    for (const [dx,dz] of [[0,0], [-4.57,8.25], [8.91,-7.62], [-30,5.73], [7.5,9.2]]) {
      const x = (region?.x || 0) + dx, z = (region?.z || 0) + dz;
      ray.set(new THREE.Vector3(x,100,z), new THREE.Vector3(0,-1,0));
      const hits = ray.intersectObject(island);
      assert.ok(hits.length);
      assert.ok(Math.abs(hits[0].point.y - ground(x,z)) < .0001);
    }
  }
});

test('follow camera respects cover, recovers smoothly and switches to eye level', () => {
  const camera = new THREE.PerspectiveCamera();
  const trees = [], rocks = [], state = createState();
  const update = createFollowCamera(camera, { nearby: () => ({trees,rocks}), solidBoxes: [], caveY: 17 });
  const player = { x:0, y:ground(0,0), z:0, pitch:0, yaw:0, dist:8 };
  assert.ok(update(player,state,0,0));
  assert.equal(camera.position.z, 8);
  assert.ok(camera.position.x > .7);
  state.structures.push({type:'wall',x:0,y:player.y,z:3,yaw:0});
  update(player,state,0,0);
  assert.ok(camera.position.z > 1 && camera.position.z < 3);
  state.structures.length = 0;
  update(player,state,0,0,1/60);
  assert.ok(camera.position.z > 3 && camera.position.z < 8);
  trees.push({x:.34,y:player.y,z:2,radius:.37,alive:true});
  update(player,state,0,0);
  assert.ok(camera.position.z < 2);
  trees[0].alive = false;
  update(player,state,0,0);
  assert.ok(camera.position.z > 7);
  assert.equal(update(player,state,1,0), false);
  assert.ok(Math.abs(camera.position.y - player.y - 2.02) < .0001);
  assert.equal(camera.fov,45);
  state.cave = true;
  Object.assign(player,{x:-76,y:12,z:-24,pitch:.75});
  update(player,state,0,0);
  assert.ok(caveWalkable(camera.position.x,camera.position.z));
  assert.ok(camera.position.y < 17);
});

test('old saves preserve the clearing and new islands retain the starter grove', () => {
  const state = createState();
  state.harvested.push('rock-7');
  const reload = () => loadSave(JSON.stringify({state,player:{x:1,z:3}})).state;
  assert.equal(reload().grove,true);
  delete state.grove;
  assert.equal(reload().grove,false);
  assert.deepEqual(reload().harvested,['rock-7']);
});

test('rain, fireflies and embers use animated mesh instances and stop in caves', () => {
  const scene = new THREE.Scene(), update = createWeather(scene), embers = createEmbers(scene);
  const player = { x:450,y:15,z:3 };
  update(player,'storm',false,true,5);
  embers(1);
  const rain = scene.getObjectByName('rain'), lights = scene.getObjectByName('fireflies');
  for (const mesh of scene.children) {
    assert.ok(mesh.isInstancedMesh);
    assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
  }
  const prev = rain.instanceMatrix.array.slice();
  update(player,'rain',false,true,6);
  assert.notDeepEqual(rain.instanceMatrix.array,prev);
  assert.deepEqual(rain.position.toArray(), [450,15,3]);
  assert.ok(rain.visible && !lights.visible);
  update(player,'clear',false,true,7);
  assert.ok(!rain.visible && lights.visible);
  update(player,'storm',true,true,8);
  assert.ok(!rain.visible && !lights.visible);
});

test('menu renders animated geometry at both aspect ratios and releases it', () => {
  const title = createTitleScene();
  let world;
  const renderer = { render(scene, camera) {
    world = scene;
    assert.ok(camera.projectionMatrix.elements.every(Number.isFinite));
    assert.ok(scene.getObjectByName('hero') && scene.getObjectByName('lighthouse'));
    scene.traverse(o => assert.ok(!o.isSprite && !o.isPoints));
  } };
  for (const aspect of [.52,1,1.78]) title.render(renderer, .016, aspect);
  title.dispose();
  assert.equal(world.children.length, 0);
});

test('the website cycles both collections independently and links to the live archipelago', () => {
  const site = createSite();
  assert.deepEqual(locations.map(l => l.id).sort(), ['home', ...islands.map(i => i.id)].sort());
  site.step(-1);
  assert.equal(site.entry.id, 'volcano');
  site.visit('bestiary');
  assert.equal(site.entry.id, 'deer');
  site.step(1);
  site.visit('world');
  assert.equal(site.entry.id, 'volcano');
  site.step(1);
  assert.equal(site.entry.id, 'home');
  site.visit('bestiary');
  assert.equal(site.entry.id, 'wolf');
  site.visit('invalid');
  assert.equal(site.page, 'home');
});

test('website orbits all islands and animals without visible overlap or retained old models', () => {
  const viewer = createTitleScene();
  let scene;
  const renderer = { render(root, camera) {
    scene = root;
    root.updateMatrixWorld(true);
    assert.ok(camera.projectionMatrix.elements.every(Number.isFinite));
    root.traverseVisible(node => assert.ok(node.matrixWorld.elements.every(Number.isFinite)));
  } };
  let previous;
  for (const page of ['world', 'bestiary']) {
    for (const {id} of page === 'world' ? locations : animals) {
      viewer.setView(page,id);
      viewer.pan(-.2,.2);
      viewer.rotate(.32);
      for (const ratio of [.45, 1.33, 1.77]) viewer.render(renderer, .016, ratio);
      const current = scene.getObjectByName(id);
      assert.ok(current);
      if (previous) assert.equal(scene.getObjectByName(previous), undefined);
      const names = new Set();
      scene.traverseVisible(node => names.add(node.name));
      assert.ok(!names.has('hero') && names.has(id));
      if (page === 'bestiary') assert.ok(!names.has('lighthouse'));
      previous = id;
    }
  }
  viewer.setView('home','home');
  viewer.render(renderer, .016, 1.78);
  assert.ok(scene.getObjectByName('hero').visible);
  viewer.dispose();
  assert.equal(scene.children.length, 0);
});
