import * as THREE from 'three';
import { mesh } from './geometry.js';
import { sculpt } from './sculpt.js';
import { createAxe, createBackpack, createTorch } from './props.js';

function quaternionTrack(name, angles, times = [0, .25, .5, .75, 1], axis = 'x') {
  const values = angles.flatMap(angle => {
    const euler = new THREE.Euler(); euler[axis] = angle;
    return new THREE.Quaternion().setFromEuler(euler).toArray();
  });
  return new THREE.QuaternionKeyframeTrack(`${name}.quaternion`, times, values);
}

function characterClips() {
  const stride = (name, duration, amplitude) => {
    const times = [0, duration / 4, duration / 2, duration * .75, duration];
    return new THREE.AnimationClip(name, duration, ['left-arm', 'right-arm', 'left-leg', 'right-leg'].map((part, i) => quaternionTrack(part, [0, amplitude, 0, -amplitude, 0].map(v => v * (i === 1 || i === 2 ? -1 : 1)), times)));
  };
  return [
    new THREE.AnimationClip('idle', 2, [quaternionTrack('head-pivot', [0, .045, 0, -.045, 0], [0, .5, 1, 1.5, 2], 'y')]),
    stride('walk', .8, .55), stride('run', .5, .85),
    new THREE.AnimationClip('attack', .42, [quaternionTrack('right-arm', [0, -.5, -1.9, -.7, 0], [0, .1, .21, .32, .42])]),
    new THREE.AnimationClip('jump', .7, [quaternionTrack('left-leg', [0, -.65, -.65, -.3, 0], [0, .15, .35, .55, .7]), quaternionTrack('right-leg', [0, .4, .4, .2, 0], [0, .15, .35, .55, .7])]),
    new THREE.AnimationClip('hurt', .3, [quaternionTrack('character-rig', [0, .12, -.08, .04, 0], [0, .075, .15, .225, .3], 'z')]),
    new THREE.AnimationClip('death', .8, [quaternionTrack('character-rig', [0, .1, .5, 1.2, Math.PI / 2], [0, .2, .4, .6, .8], 'z')]),
  ];
}

function createHead(pivot, enemy, accent) {
  const head = sculpt();
  if (enemy) {
    head.oval('#1e3043', [0, .005, -.052], [.356, .404, .34], undefined, 1);
    head.oval('#0f1925', [0, -.018, .112], [.305, .31, .227], undefined, 1);
    head.oval('#425262', [0, -.117, .258], [.233, .21, .136]);
    head.rod('#ad8352', [0, -.245, .32], [0, -.02, .376], .016, .042, 5);
    for (const side of [-1, 1]) {
      head.oval(accent, [side * .24, .04, .12], [.108, .342, .178], [0, 0, side * .29]);
      head.rod('#d8aa73', [side * .21, .19, .062], [side * .36, .444, -.055], .085, 0);
      const eye = mesh(pivot, 'glowing-eye', new THREE.OctahedronGeometry(), null, '#ffe599', [side * .117, .03, .32], { emissive: '#ff6715', emissiveIntensity: 2.4 });
      eye.scale.set(.105, .034, .04);
      eye.rotation.z = side * .25;
    }
  } else {
    const hair = '#352127', skin = '#d3885c';
    head.oval(skin, [0, 0, .01], [.257, .306, .265], undefined, 1);
    head.oval('#502d26', [0, -.16, .058], [.236, .175, .24], undefined, 1);
    head.oval('#ab543d', [0, -.138, .281], [.077, .019, .018]);
    head.oval('#ed9965', [0, -.051, .267], [.053, .057, .069]);
    for (const side of [-1, 1]) {
      head.oval(skin, [side * .242, -.032, .008], [.046, .082, .05]);
      head.oval('#251821', [side * .1, .008, .245], [.021, .041, .018]);
      head.oval(hair, [side * .106, .078, .238], [.081, .024, .019], [0, 0, side * .18]);
      head.oval(hair, [side * .23, .071, .038], [.05, .17, .12], [-.2, 0, 0]);
    }
    head.oval(hair, [0, .086, -.083], [.302, .324, .277], undefined, 1);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      head.oval(i % 2 ? '#462930' : '#38232a', [Math.sin(a) * .174, .235 + Math.sin(a) * .04, Math.cos(a) * .154],
        [.132, .16, .158], [-.45, a, -.48]);
    }
    head.oval('#482b2d', [.028, .283, .156], [.236, .134, .137], [.1, 0, .36]);
  }
  head.finish(pivot, enemy ? 'enemy-head' : 'hero-head');
}

function addLimb(rig, arm, side, enemy, accent) {
  const name = (side === 1 ? 'right-' : 'left-') + (arm ? 'arm' : 'leg');
  const pivot = new THREE.Group(), joint = new THREE.Group();
  pivot.name = name;
  pivot.position.set(side * (arm ? .395 : .169), arm ? 1.656 : .937, 0);
  joint.name = name + '-joint';
  joint.position.y = arm ? -.371 : -.431;
  pivot.add(joint);
  rig.add(pivot);
  const upper = sculpt(), lower = sculpt();
  const boot = '#482e29', trim = '#826047';
  if (arm) {
    upper.oval(accent, [side * .035, -.152, 0], [.159, .276, .172], [0, 0, side * .15], 1);
    upper.rod(enemy ? '#8e755e' : '#ffb335', [side * .058, -.282, 0], [side * .05, -.211, 0], .148, .155, 9);
    upper.oval(enemy ? '#394556' : '#9d411c', [side * .055, -.329, 0], [.142, .123, .145]);
    lower.rod(accent, [side * .061, -.252, .012], [side * .05, .018, 0], .111, .137, 9);
    lower.rod(trim, [side * .059, -.301, .013], [side * .06, -.194, .01], .114, .125, 9);
    lower.oval(boot, [side * .06, -.358, .028], [.108, .15, .123], undefined, 1);
    lower.oval(trim, [-side * .019, -.344, .09], [.057, .087, .065]);
  } else {
    upper.rod(enemy ? '#273441' : '#c9d3eb', [0, -.433, 0], [0, .036, 0], .121, .174, 9);
    upper.box('#364550', [side * .12, -.173, -.01], [.074, .207, .208]);
    upper.box('#1f2b32', [side * .123, -.11, -.01], [.093, .076, .22]);
    upper.oval('#273441', [0, -.41, .02], [.142, .14, .155], undefined, 1);
    lower.rod('#263342', [0, -.27, -.03], [0, .01, 0], .109, .13, 9);
    lower.rod(boot, [0, -.4, -.014], [0, -.16, -.028], .123, .144, 9);
    lower.rod(trim, [0, -.237, -.023], [0, -.17, -.028], .143, .153, 9);
    lower.oval(boot, [0, -.386, .052], [.144, .116, .232], undefined, 1);
    lower.box('#231f24', [0, -.466, .061], [.253, .077, .356]);
  }
  const sleeve = upper.finish(pivot, name + '-upper');
  if (!arm && !enemy) sleeve.material.userData = { surface: 'hero-trousers' };
  lower.finish(joint, name + '-lower');
}

export function createCharacter({ enemy = false, accent = enemy ? '#476072' : '#ed6b1e' } = {}) {
  const root = new THREE.Group(); root.name = enemy ? 'wanderer' : 'hero';
  const rig = new THREE.Group(); rig.name = 'character-rig'; root.add(rig);
  for (const arm of [true, false]) for (const side of [-1, 1]) addLimb(rig, arm, side, enemy, accent);
  const torso = new THREE.Group(); torso.name = 'torso'; rig.add(torso);
  const jacket = new THREE.LatheGeometry([[.342, .9], [.346, 1.014], [.304, 1.117], [.377, 1.504], [.374, 1.684], [.19, 1.79]].map(p => new THREE.Vector2(...p)), 12);
  jacket.normalizeNormals();
  const body = mesh(torso, enemy ? 'enemy-body' : 'hero-jacket', jacket, enemy ? 'enemy-robes' : 'hero-jacket', '#ffffff');
  body.scale.z = .722;
  const gear = sculpt();
  gear.add(new THREE.CylinderGeometry(.33, .351, .128, 12), '#512e24', [0, 1.051, 0], [1, 1, .81]);
  gear.box('#e2b071', [0, 1.045, .28], [.137, .106, .052]);
  gear.rod('#7e402b', [0, 1.106, .214], [0, 1.71, .27], .017);
  gear.rod('#c1764c', [0, 1.69, 0], [0, 2, 0], .14);
  const headPivot = new THREE.Group(); headPivot.name = 'head-pivot'; headPivot.position.y = 2.139; torso.add(headPivot);
  createHead(headPivot, enemy, accent);
  if (enemy) {
    gear.add(new THREE.CylinderGeometry(.326, .504, .6, 10), accent, [0, .725, 0], [1, 1, .78]);
    gear.oval('#293746', [0, 1.762, 0], [.525, .203, .375], undefined, 1);
    for (const side of [-1, 1]) gear.oval(accent, [side * .415, 1.711, -.03], [.25, .177, .304]);
    gear.oval('#f3ad59', [0, 1.659, .315], [.066, .116, .056]);
  } else {
    for (const side of [-1, 1]) {
      gear.rod('#51302a', [side * .22, 1.065, .182], [side * .252, 1.74, .17], .046);
      gear.box('#efad5d', [side * .246, 1.495, .223], [.088, .064, .031]);
    }
    gear.oval('#a83918', [0, 1.76, -.109], [.417, .201, .34], undefined, 1);
    gear.oval('#ff8626', [0, 1.837, -.126], [.408, .152, .316], [.35, 0, 0], 1);
    gear.oval('#c9421a', [0, 1.809, .096], [.305, .136, .26], [0, 0, -.18], 1);
    const pack = createBackpack(); pack.position.set(0, 1.349, -.393); torso.add(pack);
  }
  gear.finish(torso, 'outerwear');
  const axe = createAxe(); axe.visible = false; axe.position.set(.064, -.347, .087); axe.rotation.x = Math.PI / 2; rig.getObjectByName('right-arm-joint').add(axe);
  const torch = createTorch(); torch.name = 'equipped-torch'; torch.visible = false; torch.position.set(-.48, 1.2, -.15); torso.add(torch);
  root.animations = characterClips();
  return root;
}

export function characterParts(root) {
  const rig = root.getObjectByName('character-rig');
  return {
    rig, torso: rig.getObjectByName('torso'), head: rig.getObjectByName('head-pivot'),
    limbs: ['left-arm', 'right-arm', 'left-leg', 'right-leg'].map(name => rig.getObjectByName(name)),
    axe: rig.getObjectByName('axe'), torch: rig.getObjectByName('equipped-torch'),
  };
}
