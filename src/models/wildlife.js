import * as THREE from 'three';
import { sculpt } from './sculpt.js';

export function createWildlife(type) {
  const root = new THREE.Group();
  root.userData.animal = type;
  const body = sculpt();
  if (type === 'bird') {
    body.oval('#e1dcc7', [0, .65, 0], [.164, .142, .36], undefined, 1);
    body.oval('#eee6cf', [0, .745, .28], [.119, .13, .157]);
    body.rod('#df8b38', [0, .736, .39], [0, .71, .57], .059, 0);
    body.oval('#4e5a64', [0, .663, -.335], [.184, .031, .21]);
    for (const side of [-1, 1]) {
      body.oval('#26242b', [side * .094, .774, .324], [.018, .02, .019]);
      const wing = sculpt();
      wing.oval('#c5c5b8', [side * .287, .078, .005], [.44, .07, .235], [0, 0, side * .25]);
      wing.oval('#3b4653', [side * .754, .07, -.085], [.403, .055, .146], [0, side * .42, -side * .224]);
      wing.finish(root, 'wing-' + side).position.set(side * .08, .684, 0);
    }
  } else {
    const deer = type === 'deer', boar = type === 'boar';
    const coat = deer ? '#bb7042' : boar ? '#604032' : '#68747d';
    const dark = deer ? '#723e2c' : boar ? '#3e2823' : '#34414b';
    const white = '#f0d6aa';
    const hip = deer ? 1 : boar ? .51 : .727;
    const y = hip + .242, h = y + (deer ? .85 : boar ? .02 : .42);
    body.oval(coat, [0, y, 0], [boar ? .537 : .405, boar ? .536 : .415, .962], undefined, 1);
    body.oval(boar ? dark : coat, [0, y + .059, .436], [.417, .502, .536], undefined, 1);
    body.rod(coat, [0, y, .603], [0, h, .912], .336, deer ? .188 : .28, 8);
    body.oval(coat, [0, h, .986], [.274, boar ? .342 : .288, .359], undefined, 1);
    body.oval(boar ? dark : white, [0, h - .126, 1.224], [.192, .165, .289], [.264, 0, 0]);
    body.oval(boar ? '#b7735e' : '#272028', [0, h - .168, 1.429], [boar ? .168 : .106, .092, .071]);
    body.oval(deer ? white : dark, [0, y + (deer ? .047 : -.192), -1], [.145, .143, deer ? .218 : .48], [-.715, 0, 0]);
    for (const side of [-1, 1]) {
      body.oval('#201f22', [side * .213, h + .041, 1.137], [.035, .044, .035]);
      body.oval(dark, [side * .17, h + .257, .921], [.105, .204, .097], [-.23, 0, side * (deer ? -.82 : -.28)]);
      if (boar) body.rod(white, [side * .168, h - .16, 1.287], [side * .254, h + .032, 1.388], .055, 0);
      if (deer) {
        body.rod('#cfad7e', [side * .119, h + .168, .954], [side * .425, h + .853, .77], .062, .009);
        body.rod('#cfad7e', [side * .24, h + .44, .88], [side * .443, h + .69, 1.041], .042, .005);
        body.rod('#cfad7e', [side * .31, h + .59, .84], [side * .22, h + .812, .93], .035, .004);
        for (let j = 0; j < 6; j++) body.oval(white, [side * .37, y + .1 * (j % 2), -.36 + j * .105], [.033, .029, .049]);
      }
      for (const front of [-1, 1]) {
        const leg = sculpt();
        const knee = [0, -hip * .52, front * .084];
        leg.rod(coat, [0, .226, 0], knee, .187, .09);
        leg.rod(dark, knee, [0, -.92 * hip, 0], .084, .052);
        leg.oval('#29252a', [0, -hip + .06, .035], [.093, .084, .134]);
        leg.finish(root, 'leg-' + side + '-' + front).position.set(side * .209, hip, front * .543);
      }
    }
  }
  body.finish(root, type);
  return root;
}
