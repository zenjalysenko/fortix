import * as THREE from 'three';
import { createOcean } from './models/terrain.js';
import { createWildlife } from './models/wildlife.js';
import { addSky } from './models/atmosphere.js';
import { mountainRange } from './models/landscape.js';
import { animateCharacter } from './animations/characters.js';
import { createEmbers } from './animations/particles.js';
import { seededRandom } from './game/rules.js';
import { createCamp } from './site/camp.js';
import { islandModel } from './site/landmarks.js';

const weather = {
  home:    { fog: '#ffb38a', sun: '#ffc07a', sky: '#acceff', angle: .123, day: 1, haze: 0 },
  snow:    { fog: '#a7cce1', sun: '#d4f3ff', sky: '#c1e9ff', angle: .65, day: 1, haze: .12 },
  swamp:   { fog: '#80ada1', sun: '#d9ff96', sky: '#81dccd', angle: .24, day: .73, haze: .6 },
  volcano: { fog: '#9c5156', sun: '#ff6444', sky: '#9292d7', angle: .064, day: .47, haze: .22 },
};

function release(root) {
  const geometries = new Set(), materials = new Set();
  root.traverse(node => {
    if (node.geometry) geometries.add(node.geometry);
    if (node.isInstancedMesh) node.dispose();
    // Most named surfaces share a cached material with the live game.
    const surface = node.material?.userData.surface;
    if (node.material && (!surface || surface === 'hero-trousers' || surface === 'water')) materials.add(node.material);
  });
  for (const item of [...geometries, ...materials]) item.dispose();
  root.removeFromParent();
  root.clear();
}

// The website owns a separate camera and clock. No survival systems advance here.
export function createTitleScene(applyTextures) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#ffb38a', .0079);
  const camera = new THREE.PerspectiveCamera(41, 1, .08, 850);
  const random = seededRandom(242);
  const seaLevel = -3.4;
  const ocean = createOcean();
  ocean.position.y = seaLevel;
  const shoreline = new THREE.Vector3();
  const sky = addSky(scene, ocean, shoreline);
  const sun = new THREE.DirectionalLight('#ffc07a', 3.45);
  const sunDirection = new THREE.Vector3(-13, 11, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 50 });
  sun.shadow.normalBias = .012;
  sun.shadow.bias = -.0004;
  const rim = new THREE.DirectionalLight('#ffb457', 3.1);
  rim.position.set(-1, 6, -13);
  const ambient = new THREE.HemisphereLight('#acceff', '#be9688', 1.51);
  const far = mountainRange(156, 33, '#61517b', 192, true);
  const near = mountainRange(100, 15, '#253954', 8);
  far.position.y = near.position.y = seaLevel - .8;
  const camp = createCamp(applyTextures);
  scene.add(far, near, ocean, sun, sun.target, rim, ambient, camp.group);

  const gulls = Array.from({ length: 7 }, (_, i) => {
    const bird = createWildlife('bird');
    bird.scale.setScalar(.22 + random() * .21);
    bird.rotation.y = -1.25;
    bird.position.set(i * 1.22, 4.86 + random() * 2.46, -17 - random() * 6);
    scene.add(bird);
    return { bird, anim: animateCharacter(bird) };
  });

  const direction = new THREE.Vector3();
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let page, id, island, animal, motion, sparks;
  let time = 0, target = 0, rotation = 0, x = 0, y = 0, panX = 0, panY = 0;
  let theme = weather.home;
  function setView(nextPage, nextId) {
    if (nextPage === page && id === nextId) return;
    page = nextPage;
    id = nextId;
    const bestiary = page === 'bestiary';
    const location = bestiary ? 'home' : id;
    theme = weather[location];
    ambient.color.set(theme.sky);
    sun.color.set(theme.sun);
    scene.fog.color.set(theme.fog);
    scene.fog.density = location === 'swamp' ? .012 : .0079;
    target = 0;
    rotation = reduced ? 0 : -.19;
    if (animal) release(animal);
    animal = null;
    if (bestiary) {
      animal = createWildlife(id);
      motion = animateCharacter(animal);
      scene.add(animal);
    }
    if (island?.name !== location) {
      if (island) release(island);
      island = islandModel(location);
      island.name = location;
      scene.add(island);
      sparks = null;
      if (location === 'volcano') {
        const plume = new THREE.Group();
        plume.position.set(0,14,0);
        plume.scale.setScalar(4);
        island.add(plume);
        sparks = createEmbers(plume, 125);
      }
    }
    // Spend the single shadow map on the current subject.
    const viewing = page === 'world';
    const span = viewing ? 24 : 9;
    Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, far: viewing ? 90 : 50 });
    sun.shadow.camera.updateProjectionMatrix();
    island.visible = !bestiary;
    camp.group.visible = page !== 'world';
  }
  setView('home', 'home');

  function render(renderer, dt, aspect) {
    const step = reduced ? 0 : dt;
    time += step;
    if (camera.aspect !== aspect) {
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
    }
    const portrait = aspect <= 1 || (globalThis.innerWidth <= 640 && globalThis.innerHeight >= 500);
    const world = page === 'world';
    x = THREE.MathUtils.damp(x, panX, 4, step);
    y = THREE.MathUtils.damp(y, panY, 4, step);
    rotation = reduced ? target : THREE.MathUtils.damp(rotation, target, 8, dt);
    const focus = portrait ? animal ? 0 : -.163 : animal ? .225 : .112;
    const width = aspect * 5.88;
    const subjectX = focus * width;
    const offset = Math.sin(rotation) * (world || animal ? 0 : portrait ? .21 : .72);
    camera.position.set(x*.38 + offset, (portrait ? 1.57 : world ? 8.4 : 2.81) + y*.21, 7.88);
    camera.rotation.set(portrait ? -.169 : world ? -.046 : -.082, -x*.023 - offset*.081, 0);

    // Frame the landmark independently of viewport width. Keep sea level fixed.
    const distance = world ? 53 : 62;
    const scale = portrait ? Math.min(.78, aspect * (world ? .81 : .94)) : world ? Math.min(1.1, aspect*.567) : Math.min(1, aspect*.72);
    island.scale.setScalar(scale);
    island.position.set(distance * .748 * aspect * (portrait ? world ? 0 : .218 : world ? .221 : .269), seaLevel, 7.88-distance);
    island.rotation.y = rotation + .09 * Math.sin(time*.2);
    shoreline.set(island.position.x, island.position.z, island.visible ? scale : 0);
    if (world) {
      sun.target.position.copy(island.position).y += 5;
      sun.position.copy(sun.target.position).addScaledVector(sunDirection,3);
    } else {
      sun.target.position.set(0,0,0);
      sun.position.copy(sunDirection);
    }
    direction.set((portrait ? -.031 : .038) * aspect, theme.angle, -1);
    sky(direction, theme.day, theme.haze, time);
    sparks?.(time);
    if (!world) camp.update(time, step, aspect, animal ? subjectX - .26 : subjectX, !!animal, portrait);
    if (animal) {
      const bird = id === 'bird';
      const size = { deer: 1, boar: 1.39, wolf: 1.32, bird: 1.76 }[id] * (portrait ? Math.min(.79,aspect*1.32) : 1);
      motion.update(step, { speed: bird ? .8 : 0 });
      animal.rotation.y = -.88 + rotation + Math.sin(time*.5) * .07;
      animal.scale.set(size, size*(1+.005*Math.sin(time*2)), size);
      animal.position.set(portrait ? 0 : subjectX, bird ? .48 + .08*Math.sin(time*2) : 0, 0);
    }
    gulls.forEach(({ bird, anim }, i) => {
      anim.update(step, { speed: 1 });
      bird.position.x = ((i * 1.63 + 8.3 - time * .67) % 31 + 31) % 31 - 7;
      bird.rotation.z = Math.sin(time + i) * .19;
    });
    renderer.render(scene, camera);
  }
  return {
    setView, render,
    rotate(delta) { target += delta * 6.28; },
    pan(u, v) { panX = u; panY = v; },
    dispose() { release(scene); sun.shadow.dispose(); },
  };
}
