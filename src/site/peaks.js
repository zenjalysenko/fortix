import * as THREE from 'three';
import { sculpt } from '../models/sculpt.js';

// Triangulate irregular contour lines. Lava follows the same vertices as the
// underlying rock, so the seams stay on the surface from every viewing angle.
function massif(parent, random, ice, center, scale) {
  const bands = ice
    ? [[13, 0], [9.1, 3.4], [6.3, 7.9], [4.2, 10.7], [2.2, 13.1], [0, 18]]
    : [[13.5, 0], [11.4, 2], [8.6, 5.1], [6, 8.7], [4, 12.8], [3.32, 14], [2.61,12]];
  const palette = ice
    ? ['#435269', '#53677f', '#687d9a', '#8399b3', '#d1e5f9', '#ffffff']
    : ['#362e38', '#473b43', '#403843', '#392e36', '#312531', '#7a3133'];
  const count = 24, positions = [], colors = [];
  const lava = sculpt();
  function triangle(a,b,c, layer) {
    const tint = new THREE.Color(palette[layer]).multiplyScalar(.65 + random()*.54);
    positions.push(...a,...b,...c);
    for (let i = 0; i < 3; i++) colors.push(tint.r,tint.g,tint.b);
  }
  const angles = Array.from({length: count}, (_,i) => i * 2 * Math.PI / count);
  const profile = angles.map(() => .83 + random() * .34);
  const rings = bands.map(([r,h], j) => angles.map((angle,i) => {
    if (!r) return [.92,h,-.67];
    const a = angle + (random()-.5) * .21;
    const d = r * profile[i] * (.92 + random() * .16);
    const variation = j === 0 ? 0 : ice ? 3.6 : j >= 4 ? 1.53 : 2;
    return [Math.cos(a) * d, h + (random()-.5) * variation, Math.sin(a) * d];
  }));
  for (let j = 1; j < rings.length; j++) {
    for (let i = 0; i < count; i++) {
      const k = (i+1) % count;
      const a = rings[j-1][i], b = rings[j-1][k], c = rings[j][i], d = rings[j][k];
      const snowy = ice && j >= 3 && random() > .5;
      triangle(a,c,b, snowy ? 4 : j-1);
      if (j !== rings.length-1 || !ice) triangle(b,c,d, snowy ? 5 : j-1);
      if (!ice && (j === 6 || i % 4 === 1 || (i % 7 === 0 && j > 2))) {
        const radius = j === 6 ? .32 : .14 + .104 * random();
        lava.rod(j%2 ? '#ff4907' : '#ff8b19',a,c,radius,radius+.04,5);
        lava.oval('#ff6012',c,[radius+.08,radius+.08,radius+.08]);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  const mountain = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  mountain.name = ice ? 'summit' : 'crater';
  mountain.position.set(...center);
  mountain.scale.setScalar(scale);
  parent.add(mountain);
  if (!ice) {
    lava.rod('#ffaf16',[0,11,0],[0,12.75,0],3.12,3.12,18);
    const molten = lava.finish(mountain,'lava');
    molten.material.emissive.set('#ff3200').multiplyScalar(2.2);
    const glow = new THREE.PointLight('#ff4405', 260, 18);
    glow.position.set(0,15,0);
    mountain.add(glow);
  }
}

export function summit(group, random, ice) {
  massif(group, random, ice, [0,0,-1],1);
  if (!ice) return;
  massif(group, random, true, [-6,0,2],.63);
  massif(group, random, true, [6,0,3],.68);
  const crystals = sculpt();
  for (let i=0; i<14; i++) {
    const a = i * 2.4;
    const polar = (d, h) => [d * Math.cos(a), h, d * Math.sin(a)];
    const h = 1.6 + random()*2.1;
    crystals.rod('#55d9fa', polar(12.4,.16), polar(13.4,h), .68, .46);
    crystals.rod('#bfffff', polar(13.4,h), polar(13.8,h+.96), .46, 0);
  }
  crystals.finish(group, 'ice').material.emissive.set('#0b81a1');
}
