import * as THREE from 'three';
import { mesh, bevelBox, beam } from '../models/geometry.js';
import { createShelter, createCrystal } from '../models/index.js';

export function createAdventureLandmark(id) {
  if (id === 'abandoned') { const tent = createShelter(); tent.rotation.z = .07; return tent; }
  const group = new THREE.Group(); group.name = id;
  const box = (name, w, h, d, x, y, z, color = '#98714c') => mesh(group, name, bevelBox(w,h,d), 'wood', color, [x,y,z]);
  if (id === 'wreck') {
    for (let i=0;i<9;i++) box('broken-hull', .35, 1.6, 4, i*.55-2.2, .4-Math.abs(i-4)*.08, 0);
    for (const z of [-2,2]) box('hull-side',5,1.5,.2,0,1,z);
    beam(group,'broken-mast',[0,0,0],[1,5,1],.16);
    group.rotation.z = -.18;
  }
  if (id === 'radio') {
    box('radio-case',1.7,.8,.8,0,.65,0,'#566c63');
    for (const x of [-.55,.55]) mesh(group,'dial',new THREE.SphereGeometry(.13,8,6),'stone','#d3dba9',[x,.7,.45]);
    beam(group,'antenna',[0,1,0],[0,6,0],.06,'stone','#b4c1c6');
    beam(group,'antenna-cross',[-1,5,0],[1,5,0],.04,'stone','#b4c1c6');
  }
  return group;
}

export function createCavePassages() {
  const group = new THREE.Group(); group.name='cave-passages';
  const box=(name,w,h,d,x,y,z)=>mesh(group,name,bevelBox(w,h,d),'stone','#59665e',[x,y,z]);
  // Coordinates are relative to the original cave entrance. Open junctions connect both passages.
  box('north-floor',6,.5,18,-21,-5.25,-9);
  box('north-roof',6,.5,14,-21,.5,-11);
  box('west-wall',.5,5.5,14,-24,-2.25,-11);
  box('east-wall',.5,5.5,8,-18,-2.25,-8);
  box('end-wall',17,.5,6,-18.5,-5.25,-15);
  box('east-roof',11,.5,6,-15.5,.5,-15);
  box('north-wall',17,5.5,.5,-18.5,-2.25,-18);
  box('south-wall',8,5.5,.5,-14,-2.25,-12);
  box('end-wall',.5,5.5,6,-10,-2.25,-15);
  const artifact=createCrystal(); artifact.name='story-artifact'; artifact.position.set(-12,-4,-15);group.add(artifact);
  const light=new THREE.PointLight('#64dfe0',20,20);light.position.copy(artifact.position);group.add(light);
  return group;
}
