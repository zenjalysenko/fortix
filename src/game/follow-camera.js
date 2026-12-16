import * as THREE from 'three';
import { caveWalkable } from './adventure.js';
import { buildingBoxes } from './buildings.js';
import { insideBox } from './rules.js';
import { ground } from '../models/terrain.js';

// Work in world space. Moving closer is immediate, easing back avoids a snap
// when a wall, tree or hill stops blocking the line of sight.
export function createFollowCamera(camera, { nearby, solidBoxes, caveY }) {
  const look = new THREE.Vector3(), anchor = new THREE.Vector3(), offset = new THREE.Vector3();
  const eye = new THREE.Vector3(), probe = new THREE.Vector3();
  let followDistance = Infinity;
  return function updateCamera(player, state, aimBlend, recoilPitch, dt = 1) {
    const pitch = THREE.MathUtils.clamp(player.pitch + recoilPitch, -.7, .9);
    const sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
    look.set(-sin * Math.cos(pitch), -Math.sin(pitch), -cos * Math.cos(pitch));
    eye.set(player.x, player.y + 2.02, player.z);
    // Keep the crosshair clear of the head and retract the camera before obstacles.
    anchor.copy(eye);
    anchor.y += .18;
    offset.set(cos, 0, -sin).multiplyScalar(Math.min(1.04, player.dist * .182));
    offset.addScaledVector(look, -player.dist);
    const boxes = [];
    for (const b of state.structures) {
      if (Math.abs(player.x - b.x) > player.dist + 4 || Math.abs(player.z - b.z) > player.dist + 4) continue;
      if (b.type === 'roof') boxes.push({ ...b, y: b.y + 2.94, height: .47, halfX: 2.1, halfZ: 2.1 });
      else boxes.push(...buildingBoxes(b));
    }
    const obstacles = solidBoxes.filter(b => Math.abs(b.x - player.x) < b.halfX + player.dist + 2 && Math.abs(b.z - player.z) < b.halfZ + player.dist + 2);
    const { trees, rocks } = nearby(player.x, player.z);
    const n = Math.ceil(player.dist * 5);
    let limit = player.dist;
    for (let i = 1; i <= n; i++) {
      const { x, y, z } = probe.copy(anchor).addScaledVector(offset, i / n);
      const blocked = state.cave ? (!caveWalkable(x,z) || y > caveY - .45 || y < caveY - 4.65)
        : y < ground(x,z) + .33
          || trees.some(t => t.alive && y < t.y + 6 && Math.hypot(t.x - x, t.z - z) < t.radius + .27)
          || rocks.some(r => y < r.topY + .25 && Math.hypot(r.x - x, r.z - z) < r.radius + .15)
          || boxes.some(b => y > b.y - .2 && y < b.y + b.height + .2 && insideBox(x, z, b, .22))
          || obstacles.some(b => y < b.topY && insideBox(x, z, b, .22));
      if (blocked) { limit = player.dist * (i - 1) / n; break; }
    }
    if (followDistance > limit) followDistance = limit;
    else followDistance = THREE.MathUtils.damp(followDistance, limit, 9, dt);
    camera.position.copy(anchor).addScaledVector(offset, followDistance / player.dist);
    camera.position.lerp(eye.addScaledVector(look, .28), aimBlend);
    camera.lookAt(probe.copy(camera.position).add(look));
    camera.updateMatrixWorld();
    const fov = 58 - 13 * aimBlend;
    if (Math.abs(camera.fov - fov) > .05) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    return aimBlend < .61 && state.hp > 0 && followDistance > .9;
  };
}
