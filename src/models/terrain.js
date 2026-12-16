import { islandAt } from '../game/expansion.js';
import * as THREE from 'three';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function terrain(x, z) {
  const region = islandAt(x, z);
  if (region) {
    const r = Math.hypot(x - region.x, z - region.z) / region.radius;
    return .5 + (1 - r) * (region.id === 'snow' ? 35 : region.id === 'volcano' ? 22 : 6) + Math.sin(x * .13) * Math.cos(z * .1) * (1 - r) * 2;
  }
  if ((x > -88 && x < -64 && Math.abs(z + 24) < 6) || (x > -86 && x < -68 && z > -45 && z < -26)) return 8;
  const d = Math.hypot(x, z), edge = clamp(1 - d / 290, 0, 1);
  const hills = Math.sin(x * .026 + 1.2) * Math.cos(z * .023) * 7.5
    + Math.sin(z * .058 + x * .034) * 3.2
    + Math.cos(x * .014 - z * .017) * 4.0;
  return d < 290 ? Math.max(.35, edge * edge * (hills + 24) + 1.8) : -.8;
}

// Barycentric height on the exact grid triangle below an actor or prop.
export function ground(x, z, region = islandAt(x, z)) {
  const size = region ? region.radius * 2 : 620, steps = region ? 48 : 155;
  const step = size / steps;
  const local = (v, center) => (v - center + size * .5) / step;
  const u = local(x, region?.x || 0), v = local(z, region?.z || 0);
  let a = u - Math.floor(u), b = v - Math.floor(v), dx = step;
  if (a + b > 1) { a = 1 - a; b = 1 - b; dx *= -1; }
  const X = x - a * dx, Z = z - b * dx;
  return terrain(X, Z) * (1 - a - b) + terrain(X + dx, Z) * a + terrain(X, Z + dx) * b;
}

export function createIsland(region = null) {
  const n = region ? 48 : 155, span = region ? region.radius * 2 : 620, vertices = [], colors = [], uv = [], indices = [];
  const palette = ['#91ae61', '#ebc587', '#838889', '#d6e7eb'].map(color => new THREE.Color(color));
  for (let iz = 0; iz <= n; iz++) for (let ix = 0; ix <= n; ix++) {
    const x = (ix / n - .5) * span + (region?.x || 0), z = (iz / n - .5) * span + (region?.z || 0), y = terrain(x, z);
    vertices.push(x, y, z); uv.push(x / 8, z / 8);
    const slope = Math.hypot(terrain(x + 1, z) - y, terrain(x, z + 1) - y);
    const color = region ? new THREE.Color(y < 1.5 ? '#a18e69' : region.color) : palette[y < 2.6 ? 1 : slope > 1.4 ? 2 : 0].clone();
    if (!region && y >= 2.6 && slope <= 1.4) {
      const patch = Math.sin(x * .117 + z * .151) + Math.cos(z * .23 - x * .044);
      color.lerp(new THREE.Color('#428063'), .35 + patch * .154);
      const trail = Math.abs(x + 2 * Math.sin(z * .15));
      color.lerp(palette[1], clamp(1 - trail / 5, 0, 1) * clamp(1 - Math.abs(z) / 65, 0, 1));
    }
    color.multiplyScalar(.96 + Math.sin(ix * 17 + iz * 31) * .12); colors.push(color.r, color.g, color.b);
    if (ix < n && iz < n) { const a = iz * (n + 1) + ix, b = a + 1, c = a + n + 1, d = c + 1; indices.push(a, c, b, b, c, d); }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices); geometry.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .93 }); material.userData.surface = region?.id === 'snow' ? 'snow' : region?.id === 'volcano' ? 'stone' : 'ground';
  const island = new THREE.Mesh(geometry, material); island.name = 'island'; island.receiveShadow = true;
  return island;
}

export function createOcean() {
  const material = new THREE.MeshPhysicalMaterial({ color: '#6fc3d0', roughness: .22, metalness: .12, transparent: true, opacity: .88, clearcoat: .5 }); material.userData.surface = 'water';
  const waveTime = { value: 0 };
  material.userData.waveTime = waveTime;
  material.onBeforeCompile = shader => {
    shader.uniforms.waveTime = waveTime;
    shader.vertexShader = 'uniform float waveTime;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      transformed.z += sin(position.x * 0.028 + waveTime * 0.7) * 0.16 + cos(position.y * 0.035 + waveTime * 0.55) * 0.13;`);
    // Analytic derivatives replace the per-frame CPU normal and geometry uploads.
    shader.vertexShader = shader.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      objectNormal = normalize(vec3(-0.00448 * cos(position.x * 0.028 + waveTime * 0.7), 0.00455 * sin(position.y * 0.035 + waveTime * 0.55), 1.0));`);
  };
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400, 150, 150), material);
  ocean.name = 'ocean'; ocean.rotation.x = -Math.PI / 2; ocean.position.y = .05;
  return ocean;
}
