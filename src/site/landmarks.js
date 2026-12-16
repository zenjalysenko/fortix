import { summit } from './peaks.js';
import * as THREE from 'three';
import { sculpt } from '../models/sculpt.js';
import { crag } from '../models/geometry.js';
import { seededRandom } from '../game/rules.js';

// One evergreen mesh per forest. Alternating branch lengths break the silhouette.
export function grove(group, trees, snow = false) {
  const tree = sculpt();
  tree.rod('#543931', [0, 0, 0], [0, 6.4, 0], .195, .043);
  const colors = ['#133936','#15493f','#185346','#205e4b','#2d6952','#426f52','#568059'];
  for (let i = 0; i < 7; i++) {
    const y = 1.3 + i * .748, width = 1.6 - i * .177;
    const tint = colors[i];
    tree.rod(tint, [0, y, 0], [0, y + 1.76, 0], width * .73, .015, 8);
    for (let j = 0; j < 8; j++) {
      const a = .42 * i + j * Math.PI / 4;
      const r = width * (.88 + .12 * Math.sin(j * 7 + i * 5));
      const dy = Math.cos(j * 3 + i) * .24;
      tree.rod(tint, [0, y + .86, 0], [Math.cos(a)*r,y - .27 + dy,Math.sin(a)*r], width*.39, .006, 4);
    }
    if (snow) tree.rod('#ecffff', [0, y + .32, 0], [0, y + 1.87, 0], width*.797, 0, 8);
  }
  const forest = new THREE.InstancedMesh(tree.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true }), trees.length);
  const node = new THREE.Object3D();
  trees.forEach(([x,y,z,size], i) => {
    node.position.set(x,y,z);
    node.rotation.y = i * 2.4;
    node.scale.setScalar(size);
    node.updateMatrix();
    forest.setMatrixAt(i, node.matrix);
    forest.setColorAt(i, new THREE.Color().setScalar(.8 + Math.sin(i*6.23) * .28));
  });
  forest.castShadow = forest.receiveShadow = true;
  group.add(forest);
}

function lighthouse(scene, x, y, z) {
  const tower = sculpt();
  for (let i = 0; i < 5; i++) {
    tower.rod(i % 2 ? '#d02c1e' : '#fff2ce', [0, 2 * i, 0], [0, 2 * i + 2, 0], 1.75 - .16 * i, 1.59 - .16 * i, 12);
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
  tower.rod('#415061', [0, -.15, 0], [0, .46, 0], 1.98, 1.91, 12);
  tower.rod('#333d47', [0, 9.6, 0], [0, 10, 0], 1, 1.44, 12);
  tower.box('#3b2623', [0, 1.19, 1.65], [.8, 1.91, .24]);
  tower.rod('#232f35', [0, 11.86, 0], [0, 12, 0], 1.25, 1.25, 12);
  const model = tower.finish(scene, 'lighthouse');
  model.position.set(x, y, z);
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(.84, .84, 1.52, 12), new THREE.MeshBasicMaterial({ color: '#fff5b0', toneMapped: false }));
  beacon.position.set(0, 11.19, 0);
  model.add(beacon);
}


function cottage(group, x, y, z) {
  const house = sculpt();
  house.box('#e5ab67', [0, .86, 0], [3.76, 1.8, 2.6]);
  for (const s of [-1,1]) {
    house.box('#a02c22', [0, 2.21, s*.806], [4.24, .205, 2.1], [s*.596,0,0]);
    house.box('#342c29', [s*1.2,.95,1.31], [.66,.76,.12]);
    house.box('#ffc85c', [s*1.2,.95,1.4], [.52,.62,.1]);
    house.box('#412821', [s*1.2,.95,1.47], [.078,.62,.1]);
    house.box('#eedcb2', [s*1.86,1.69,0], [.24,1.6,1.6], [Math.PI/4,0,0]);
  }
  house.box('#482624',[0,.74,1.38],[.74,1.48,.23]);
  house.box('#563b33',[-1,2.79,.42],[.42,1.69,.39]);
  const hut = house.finish(group, 'keeper-house');
  hut.position.set(x,y,z);
  hut.rotation.y = -.37;
}

function landing(group, height) {
  const pier = sculpt();
  // A staircase follows the southern cliff to the floating landing.
  function step(z) { return height + .21 - Math.max(0,Math.min(4.96,(z-7)*.555)); }
  const timber = '#583b2d';
  for (let i = 0; i < 37; i++) {
    const z = 4.4 + i * .423;
    const y = step(z);
    pier.box(['#9b6846','#83553c','#b47951'][i % 3], [0,y,z], [2.1,.24,.413]);
    if (i % 4 !== 0) continue;
    for (const side of [-1,1]) {
      const x = side * .98;
      pier.rod(timber, [x, -.33, z], [x,y+.86,z], .107,.083);
      pier.rod('#d9bb7e', [x,y+.58,z],[x,y+.75,z], .124);
      if (i < 28) pier.rod(timber, [x,y+.74,z],[x,step(z+1.692)+.74,z+1.692],.052);
    }
  }
  for (const side of [-1,1]) {
    for (let i=0; i<5; i++) {
      const x = side * (i*1.09 + 1.09), z = 5.5 - i*i*.107;
      pier.rod(timber, [x,height-.16,z],[x,height+.82,z], .071);
      if (i < 4) for (const dy of [.27,.67]) {
        pier.rod('#b17447', [x,height+dy,z],[x+side*1.09,height+dy,z-(2*i+1)*.107], .058);
      }
    }
  }
  pier.finish(group, 'landing');
}

function wetland(group, random) {
  const trees = sculpt();
  for (let i = 0; i < 8; i++) {
    const x = Math.sin(i * 2.4) * 10, z = Math.cos(i * 2.4) * 6;
    const y = 7 + random() * 6;
    trees.rod('#3b3631', [x, .4, z], [x+1,y,z+.34], .87, .43);
    for (let j = 0; j < 6; j++) {
      const a = j * 1.047, u = x + 3 * Math.sin(a), v = z + 3 * Math.cos(a);
      const h = y - random() * 3;
      trees.rod('#413536', [x+.56, y*.61,z], [u,h,v], .33, .11);
      trees.rod('#332e33',[x, 3,z],[u,.16,v],.33,.11);
      trees.oval(j % 2 ? '#617f44' : '#306449',[u,h,v],[3,1.96,2.86],undefined,1);
      for (let k = 0; k < 6; k++) {
        const p = u+2.25*Math.sin(k), q = v+2.25*Math.cos(k);
        trees.rod('#416245',[p,h,q],[p-.38,h-2-random()*4,q],.39,.039,4);
      }
    }
  }
  trees.finish(group, 'willows');
}

// Local sea level is zero. Orbiting the entire group keeps landing, rocks
// and vegetation together while the distant coastline stays fixed.
export function islandModel(id) {
  const island = new THREE.Group(), random = seededRandom(119);
  const snow = id === 'snow', coast = id === 'home', swamp = id === 'swamp';
  const rocks = sculpt(), pines = [];
  const stone = snow ? ['#68778d','#74869d'] : ['#494750','#655655','#433f49','#333641'];
  const turf = snow ? '#dcebf0' : swamp ? '#4a693d' : coast ? '#54743b' : '#463742';
  const h = coast ? 5.62 : 1.6;
  rocks.rod('#47454b',[0,-2,0],[0,h-.12,0],13.8,7.3,13);
  rocks.rod(turf,[0,h-.3,0],[0,h,0],7.9,7.3,13);
  for (let i = 0; i < 109; i++) {
    const a = i*2.4, radius = 7.7 + random()*7.8;
    const x = radius * Math.sin(a), z = radius * Math.cos(a);
    const path = coast && Math.abs(x) < 2.8 && z > 0;
    const y = (.57 + Math.max(0, 14-radius) * h / 6.5) * (path ? .68 : .71 + random()*.56);
    const w = 1.23 + random()*1.86;
    rocks.add(crag(1,0,i), stone[i%stone.length],[x,-.14,z],[w,y,w*.97],[.1, i, .02]);
    if (y > (snow ? .94 : 1.87)) {
      rocks.oval(turf,[x,y*.78,z],[w*.97,y*.26,w*.87],[.06,i,.01]);
      if ((coast || snow) && (z < 1.8 || Math.abs(x)>6) && i%2) pines.push([x,y*.67,z, .21 + random()*.763]);
    }
  }
  rocks.finish(island, 'headland');
  if (coast) {
    lighthouse(island,.8,h,-1.5);
    landing(island,h);
    cottage(island,-3.2,h,2.15);
    for (let i=0;i<13;i++) pines.push([random()*10-5,h-.22,-3.2-random()*2,.43+random()*.71]);
  } else if (swamp) wetland(island,random);
  else summit(island,random,snow);
  if (pines.length) grove(island,pines,snow);
  return island;
}
