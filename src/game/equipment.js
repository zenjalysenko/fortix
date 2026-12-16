import * as THREE from 'three';
import { mesh, bevelBox, beam } from '../models/geometry.js';

export function buildWeaponMesh(group, kind) {
  if (kind === 'pickaxe') {
    mesh(group, 'handle', new THREE.CylinderGeometry(.045, .045, .9, 7), 'wood', '#c9ac7e');
    const head = mesh(group, 'pick-head', new THREE.ConeGeometry(.12, .8, 5), 'stone', '#c2c8c4', [0, .32, 0]);
    head.rotation.z = Math.PI / 2;
  } else if (kind === 'axe' || kind === 'crystalAxe') {
    mesh(group, 'handle', new THREE.CylinderGeometry(.042, .048, .92, 7), 'wood', kind === 'crystalAxe' ? '#584434' : '#c9ac7e');
    const bladeColor = kind === 'crystalAxe' ? '#5ef2de' : '#c2c8c4';
    const extra = kind === 'crystalAxe' ? { emissive: '#18b8a4', emissiveIntensity: .6, metalness: .7, roughness: .25 } : { metalness: .5, roughness: .4 };
    mesh(group, 'blade', bevelBox(.28, .22, .06, .015), kind === 'crystalAxe' ? 'crystal' : 'stone', bladeColor, [.12, .32, 0], extra);
  } else if (kind === 'spear') {
    mesh(group, 'shaft', new THREE.CylinderGeometry(.035, .045, 2.2, 7), 'wood', '#c9ac7e');
    mesh(group, 'point', new THREE.ConeGeometry(.13, .42, 5), 'stone', '#bbc4bd', [0, 1.25, 0]);
  } else if (kind === 'bow') {
    const curve = new THREE.EllipseCurve(0, 0, .35, .7, -Math.PI / 2, Math.PI / 2);
    const points = curve.getPoints(16).map(p => new THREE.Vector3(p.x, p.y, 0));
    mesh(group, 'bow-frame', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 16, .035, 5, false), 'wood', '#bb9265');
    beam(group, 'bow-string', [0, -.7, 0], [0, .7, 0], .012, 'cloth', '#eee7cc');
  } else if (kind === 'pistol') {
    mesh(group, 'pistol-grip', bevelBox(.07, .24, .1, .02), 'wood', '#3a2a1d', [0, -.06, -.04]);
    mesh(group, 'pistol-barrel', bevelBox(.07, .09, .38, .015), 'stone', '#232629', [0, .08, .1], { metalness: .85, roughness: .25 });
    mesh(group, 'pistol-chamber', bevelBox(.08, .11, .14, .015), 'stone', '#181a1c', [0, .08, -.06], { metalness: .9, roughness: .2 });
  } else if (kind === 'shotgun') {
    mesh(group, 'shotgun-stock', bevelBox(.08, .15, .36, .02), 'wood', '#5a3b22', [0, -.02, -.16]);
    mesh(group, 'shotgun-body', bevelBox(.09, .12, .34, .015), 'stone', '#2c3136', [0, .05, .08], { metalness: .8, roughness: .3 });
    mesh(group, 'shotgun-barrel', new THREE.CylinderGeometry(.032, .034, .65, 8), 'stone', '#1d2024', [0, .08, .42], { metalness: .9, roughness: .25 }).rotation.x = Math.PI / 2;
    mesh(group, 'shotgun-pump', bevelBox(.08, .08, .24, .015), 'wood', '#4a2e18', [0, .01, .35]);
  } else if (kind === 'rifle') {
    mesh(group, 'rifle-stock', bevelBox(.075, .14, .32, .02), 'stone', '#222629', [0, -.01, -.18], { metalness: .6 });
    mesh(group, 'rifle-body', bevelBox(.085, .13, .42, .015), 'stone', '#1a1d20', [0, .05, .08], { metalness: .85, roughness: .25 });
    mesh(group, 'rifle-mag', bevelBox(.055, .22, .09, .01), 'stone', '#2d3238', [0, -.12, .12], { metalness: .8 });
    mesh(group, 'rifle-barrel', new THREE.CylinderGeometry(.022, .026, .58, 8), 'stone', '#141618', [0, .06, .46], { metalness: .9, roughness: .2 }).rotation.x = Math.PI / 2;
  }
}

export function equipModels(avatar) {
  const hand = avatar.getObjectByName('right-arm-joint'), models = {};
  for (const kind of ['pickaxe', 'spear', 'bow', 'pistol', 'shotgun', 'rifle', 'crystalAxe']) {
    const group = new THREE.Group();
    group.name = `equipped-${kind}`;
    group.position.set(.061, -.346, .086);
    group.visible = false;
    buildWeaponMesh(group, kind);
    hand.add(group);
    models[kind] = group;
  }
  const torso = avatar.getObjectByName('torso');
  const plate = mesh(torso, 'armor-plate', bevelBox(.72, .75, .14), 'stone', '#a2afb0', [0, 1.35, .32], { metalness: .65, roughness: .45 });
  const heavyPlate = mesh(torso, 'heavy-armor-plate', bevelBox(.78, .82, .22), 'stone', '#363d42', [0, 1.35, .32], { metalness: .85, roughness: .25 });
  const exoPlate = mesh(torso, 'exo-armor-plate', bevelBox(.84, .88, .26), 'crystal', '#2e4a58', [0, 1.35, .32], { emissive: '#22c4d4', emissiveIntensity: .45, metalness: .9, roughness: .2 });
  return {
    update(state) {
      for (const [kind, model] of Object.entries(models)) model.visible = state.equipped === kind;
      plate.visible = !!state.armor && !state.heavyArmor && !state.exoArmor;
      heavyPlate.visible = !!state.heavyArmor && !state.exoArmor;
      exoPlate.visible = !!state.exoArmor;
    },
  };
}

export function createFirstPersonWeapon(camera) {
  const root = new THREE.Group();
  root.name = 'fp-weapon-rig';
  root.visible = false;
  camera.add(root);

  const models = {};
  for (const kind of ['axe', 'pickaxe', 'spear', 'bow', 'pistol', 'shotgun', 'rifle', 'crystalAxe']) {
    const g = new THREE.Group();
    g.visible = false;
    if (kind === 'pistol' || kind === 'shotgun' || kind === 'rifle') {
      // Orient barrel pointing away from camera (-Z), rotated 180 deg around Y
      g.rotation.y = Math.PI;
      buildWeaponMesh(g, kind);
      // Glowing tritium iron sight dots
      const sightZ = kind === 'pistol' ? .26 : kind === 'shotgun' ? .68 : .68;
      const sightY = kind === 'pistol' ? .14 : kind === 'shotgun' ? .13 : .13;
      mesh(g, 'sight-front', new THREE.BoxGeometry(.012, .02, .012), 'crystal', '#88ff99', [0, sightY, sightZ], { emissive: '#44ff66', emissiveIntensity: 1.6 });
      if (kind === 'rifle') {
        mesh(g, 'sight-ring', new THREE.TorusGeometry(.032, .005, 6, 14), 'stone', '#181a1c', [0, .14, .06], { metalness: .9 });
        mesh(g, 'sight-dot', new THREE.SphereGeometry(.005, 6, 6), 'crystal', '#ff4444', [0, .14, .06], { emissive: '#ff2222', emissiveIntensity: 2.0 });
      }
    } else if (kind === 'bow') {
      g.rotation.set(0, Math.PI / 2, -.2);
      buildWeaponMesh(g, kind);
    } else {
      g.rotation.set(-.6, 0, -.25);
      buildWeaponMesh(g, kind);
    }
    root.add(g);
    models[kind] = g;
  }

  let kick = 0, swayT = 0;
  return {
    recoil(amount = 1) { kick = Math.min(1.5, kick + amount); },
    update(dt, state, aimBlend, moving) {
      const equipped = state.equipped;
      const hasModel = !!models[equipped];
      root.visible = aimBlend > 0.55 && hasModel && state.hp > 0;
      if (!root.visible) return;
      for (const [k, m] of Object.entries(models)) m.visible = k === equipped;
      kick = Math.max(0, kick - dt * 7.5);
      swayT += dt * (moving ? 9 : 2.2);
      const swayX = Math.cos(swayT * 0.5) * (moving ? 0.008 : 0.002);
      const swayY = Math.sin(swayT) * (moving ? 0.006 : 0.002);
      const isGun = ['pistol', 'shotgun', 'rifle'].includes(equipped);
      const isBow = equipped === 'bow';
      // Align sights near center-eye when ADS!
      const baseX = isGun ? 0.06 : isBow ? 0.14 : 0.24;
      const baseY = isGun ? -0.15 : isBow ? -0.05 : -0.22;
      const baseZ = isGun ? -0.44 : isBow ? -0.52 : -0.55;
      root.position.set(baseX + swayX, baseY + swayY + kick * 0.025, baseZ + kick * 0.11);
      root.rotation.set(kick * 0.18, 0, 0);
    },
  };
}
