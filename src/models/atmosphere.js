import * as THREE from 'three';

const noise = `
  float hash21(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * .1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float noise21(vec2 p) {
    vec2 a = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(mix(hash21(a), hash21(a + vec2(1, 0)), f.x),
               mix(hash21(a + vec2(0, 1)), hash21(a + 1.), f.x), f.y);
  }
`;

const skyFragment = noise + `
  uniform float daylight, haze, seconds;
  uniform vec3 sunDir;
  varying vec3 viewRay;
  void main() {
    vec3 d = normalize(viewRay);
    float y = max(.0, d.y);
    float distanceToSun = length(d - sunDir);
    float sunset = 1. - smoothstep(.045, .52, sunDir.y);
    vec3 horizon = mix(vec3(.87,.92,.84), vec3(1.,.391,.126), sunset);
    vec3 zenith = mix(vec3(.048,.353,.68), vec3(.043,.192,.357), sunset);
    vec3 sky = mix(horizon, zenith, smoothstep(.0, .394, pow(y, .806)));
    sky += vec3(.91,.269,.066) * exp(-distanceToSun * 4.1);
    sky = mix(vec3(.008,.014,.046) + .069 * exp(-y * 6.), sky, daylight);
    // Perspective projection onto a drifting layer high above the sea.
    vec2 uv = d.xz / (y + .09) * vec2(1.3, 2.1) + vec2(seconds * .012, 12.);
    float cloud = noise21(uv) * .54 + noise21(uv * 2.27) * .266
                + noise21(uv * 4.75) * .13 + noise21(uv * 10.6) * .064;
    vec3 cloudColor = mix(vec3(.64,.718,.782), vec3(1.,.442,.19), sunset)
                    + vec3(.32,.213,.157) * (1. - smoothstep(.48,.68,cloud));
    sky = mix(sky, cloudColor * (.08 + .96 * daylight), smoothstep(.48,.603,cloud + haze * .2) * smoothstep(.025,.185,y));
    float moon = 1. - smoothstep(.026,.028,length(d + sunDir));
    sky += (vec3(.67,.81,.97) * moon + vec3(.087,.142,.24) * exp(-length(d+sunDir)*11.)) * (1. - daylight);
    float disk = 1. - smoothstep(.038,.04,distanceToSun);
    sky += (vec3(.61,.27,.056) * exp(-distanceToSun * 8.)
          + vec3(.748,.427,.093) * exp(-distanceToSun * 20.)) * daylight;
    sky = mix(sky, vec3(1., .991, .737), disk * daylight);
    vec2 stars = vec2(atan(d.x,d.z),d.y) * 305.;
    float star = step(.996,hash21(floor(stars))) * (1. - smoothstep(.04,.28,length(fract(stars)-.5)));
    sky += star * (1. - daylight) * smoothstep(.06,.28,y);
    sky = mix(sky, vec3(.206,.265,.303) * (.1 + .9 * daylight), haze * .82);
    gl_FragColor = vec4(sky, 1.);
    #include <colorspace_fragment>
  }
`;

// Shared sun, cloud cover and time for sky and specular highlights on the sea.
export function addSky(scene, ocean, shoreline = null) {
  const uniforms = {
    sunDir: { value: new THREE.Vector3() }, seconds: { value: 0 },
    daylight: { value: 1 }, haze: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms, toneMapped: false,
    vertexShader: `
      varying vec3 viewRay;
      void main() {
        viewRay = position;
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
        gl_Position.z = gl_Position.w;
      }`,
    fragmentShader: skyFragment,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), material);
  dome.frustumCulled = false;
  dome.renderOrder = 100;
  scene.add(dome);

  const sea = ocean.material;
  sea.transparent = false;
  sea.opacity = 1;
  const displace = sea.onBeforeCompile;
  sea.onBeforeCompile = shader => {
    displace(shader);
    Object.assign(shader.uniforms, uniforms);
    if (shoreline) shader.uniforms.shoreline = { value: shoreline };
    shader.vertexShader = 'varying vec3 seaPoint;\n' + shader.vertexShader.replace('#include <project_vertex>', `
      seaPoint = (modelMatrix * vec4(transformed, 1.)).xyz;
      #include <project_vertex>
    `);
    shader.fragmentShader = noise + `
      varying vec3 seaPoint;
      ${shoreline ? 'uniform vec3 shoreline;' : ''}
      uniform vec3 sunDir;
      uniform float seconds, daylight, haze;
    ` + shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 eye = normalize(seaPoint - cameraPosition);
      vec2 ripple = seaPoint.xz * vec2(.54, 2.2);
      float foam = noise21(ripple + vec2(seconds * .47,seconds))
                 * .66 + noise21(ripple * 2.891 - seconds * .9) * .34;
      float glitter = smoothstep(.46,.72,foam);
      float light = max(0., dot(normalize(sunDir.xz),normalize(eye.xz)));
      float ray = pow(light, 492.) * exp(-abs(eye.y + sunDir.y) * 3.5);
      vec3 color = mix(vec3(.013,.169,.22),vec3(.068,.236,.349), exp(-abs(eye.y)*3.6));
      color *= .56 + foam * .8;
      color += vec3(.057,.126,.154) * glitter * glitter;
      color = mix(color, vec3(.912,.421,.154), ray * .89);
      color += vec3(2.5,1.52,.539) * ray * glitter;
      ${shoreline ? `
      if (shoreline.z > 0.) {
        vec2 shore = (seaPoint.xz - shoreline.xy) / shoreline.z;
        float beach = length(shore) + (noise21(shore*.47) - .5)*2.1;
        float shallows = 1. - smoothstep(14., 23., beach);
        color *= 1. - .68 * (1. - smoothstep(12.,19.,beach));
        color += vec3(.012,.112,.077) * shallows;
        float surf = smoothstep(.48,.88,sin(beach * 3.1 + seconds + foam*2.));
        color += vec3(.54,.79,.77) * surf * shallows * glitter;
      }` : ''}
      outgoingLight = color * (.116 + daylight * .74) * (1. - .58 * haze);
      #include <opaque_fragment>
    `);
  };
  sea.customProgramCacheKey = () => shoreline ? 'fortinex-bay' : 'fortinex-sea';
  return (direction, day, haze, seconds, cave = false) => {
    dome.visible = !cave;
    uniforms.sunDir.value.copy(direction).normalize();
    uniforms.daylight.value = day;
    uniforms.haze.value = haze;
    uniforms.seconds.value = seconds;
    sea.userData.waveTime.value = seconds;
  };
}

export function createDayCycle(scene, ocean, sun, ambient) {
  const sky = addSky(scene, ocean);
  const direction = new THREE.Vector3();
  const warm = new THREE.Color('#ffad66'), clear = new THREE.Color('#fff1cf');
  const dusk = new THREE.Color('#f5a176'), dayFog = new THREE.Color('#bedee2');
  const nightFog = new THREE.Color('#172339'), storm = new THREE.Color('#7d949d');
  scene.add(sun.target);
  sun.shadow.normalBias = .035;
  sun.shadow.bias = -.00025;
  Object.assign(sun.shadow.camera, { left: -39, right: 39, top: 39, bottom: -39, near: 1, far: 250 });
  sun.shadow.camera.updateProjectionMatrix();
  return (player, state, weather, time) => {
    const angle = (state.time - 6) * Math.PI / 12;
    const h = Math.sin(angle), cloud = weather === 'clear' ? 0 : weather === 'rain' ? .56 : 1;
    const day = THREE.MathUtils.smoothstep(h, -.28, .16);
    const noon = THREE.MathUtils.smoothstep(h, .03, .63);
    direction.set(Math.cos(angle), h, -.76).normalize();
    sky(direction, day, cloud, time, state.cave);
    sun.target.position.set(Math.round(player.x), Math.round(player.y), Math.round(player.z));
    sun.position.copy(sun.target.position).addScaledVector(direction, 118);
    sun.intensity = state.cave ? 0 : (1.35 + noon * 1.55) * (1 - .74 * cloud) * THREE.MathUtils.smoothstep(h, -.02, .2);
    sun.color.copy(warm).lerp(clear, noon);
    if (!state.cave && h < 0) {
      sun.position.copy(sun.target.position).addScaledVector(direction, -118);
      sun.color.set('#b3cdff');
      sun.intensity = .87 * (1 - day) * (1 - cloud * .48);
    }
    ambient.intensity = state.cave ? .77 : .73 + 1.13 * day * (1 - cloud * .42);
    scene.fog.color.copy(dusk).lerp(dayFog, noon).lerp(storm, cloud).lerp(nightFog, 1 - day);
    if (state.cave) scene.fog.color.set('#151e21');
    scene.background.copy(scene.fog.color);
    scene.fog.density = state.cave ? .032 : .0052 + .0068 * cloud + (1 - day) * .003;
  };
}
