import * as THREE from 'three';

const WIDTH = 1440;
const HEIGHT = 1152;
const PX = 0.01; // 100 CSS px = 1 world unit

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smoothstep = (a, b, t) => {
  const x = clamp01((t - a) / Math.max(1e-6, b - a));
  return x * x * (3 - 2 * x);
};
const smootherstep = (a, b, t) => {
  const x = clamp01((t - a) / Math.max(1e-6, b - a));
  return x * x * x * (x * (x * 6 - 15) + 10);
};
const easeOutCubic = (x) => 1 - Math.pow(1 - clamp01(x), 3);
const easeInOutCubic = (x) => {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const lerp = (a, b, t) => a + (b - a) * t;

function createRoundedSlabGeo(w, h, r, depth) {
  const hw = w / 2;
  const hh = h / 2;
  const rr = Math.min(r, hw, hh);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + rr, -hh);
  shape.lineTo(hw - rr, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + rr);
  shape.lineTo(hw, hh - rr);
  shape.quadraticCurveTo(hw, hh, hw - rr, hh);
  shape.lineTo(-hw + rr, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - rr);
  shape.lineTo(-hw, -hh + rr);
  shape.quadraticCurveTo(-hw, -hh, -hw + rr, -hh);

  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 16 });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, depth, 0);
  return geo;
}

function makeSoftShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 20, 128, 128, 126);
  g.addColorStop(0.0, 'rgba(10, 12, 18, 0.36)');
  g.addColorStop(0.45, 'rgba(10, 12, 18, 0.16)');
  g.addColorStop(0.8, 'rgba(10, 12, 18, 0.04)');
  g.addColorStop(1.0, 'rgba(10, 12, 18, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const canvas = document.getElementById('gl-canvas');
const gl = canvas.getContext('webgl2', {
  antialias: true,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
});
const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(WIDTH, HEIGHT, false);
renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const maxAniso = Math.min(16, renderer.capabilities.getMaxAnisotropy());
const texLoader = new THREE.TextureLoader();
const loadTex = (url) =>
  new Promise((resolve, reject) => {
    texLoader.load(
      url,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = maxAniso;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.generateMipmaps = true;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        resolve(tex);
      },
      undefined,
      reject
    );
  });

const scene = new THREE.Scene();
scene.background = new THREE.Color('#F5F6F8');
scene.fog = new THREE.Fog('#F5F6F8', 42, 135);

const camera = new THREE.PerspectiveCamera(38, WIDTH / HEIGHT, 0.1, 600);

const hemiLight = new THREE.HemisphereLight('#FFFFFF', '#E5E7EC', 1.35);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight('#FFFDF9', 1.15);
dirLight.position.set(12, 26, -8);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(2048, 2048);
dirLight.shadow.camera.near = 1;
dirLight.shadow.camera.far = 120;
dirLight.shadow.camera.left = -16;
dirLight.shadow.camera.right = 16;
dirLight.shadow.camera.top = 20;
dirLight.shadow.camera.bottom = -20;
dirLight.shadow.bias = -0.0004;
dirLight.shadow.radius = 4;
scene.add(dirLight);
scene.add(dirLight.target);

const floorGeo = new THREE.PlaneGeometry(700, 700);
floorGeo.rotateX(-Math.PI / 2);
const floorMat = new THREE.ShaderMaterial({
  uniforms: {
    uCenterColor: { value: new THREE.Color('#F9FBFB') },
    uCornerColor: { value: new THREE.Color('#F2F3F6') },
    uCamXZ: { value: new THREE.Vector2(0, 0) },
    uRadius: { value: 28.0 },
  },
  vertexShader: `
    varying vec3 vWorldPos;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: `
    uniform vec3 uCenterColor;
    uniform vec3 uCornerColor;
    uniform vec2 uCamXZ;
    uniform float uRadius;
    varying vec3 vWorldPos;
    void main() {
      float d = length(vWorldPos.xz - uCamXZ) / uRadius;
      float t = smoothstep(0.15, 1.15, d);
      gl_FragColor = vec4(mix(uCenterColor, uCornerColor, t), 1.0);
    }
  `,
  depthWrite: true,
});
const studioFloor = new THREE.Mesh(floorGeo, floorMat);
studioFloor.position.y = -0.05;
studioFloor.receiveShadow = true;
scene.add(studioFloor);

const rt = new THREE.WebGLRenderTarget(WIDTH, HEIGHT, {
  minFilter: THREE.LinearFilter,
  magFilter: THREE.LinearFilter,
  format: THREE.RGBAFormat,
  type: THREE.HalfFloatType,
  samples: 4,
});
rt.depthTexture = new THREE.DepthTexture(WIDTH, HEIGHT);
rt.depthTexture.type = THREE.UnsignedIntType;

const dofScene = new THREE.Scene();
const dofCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const dofMat = new THREE.ShaderMaterial({
  uniforms: {
    tDiffuse: { value: rt.texture },
    tDepth: { value: rt.depthTexture },
    uResolution: { value: new THREE.Vector2(WIDTH, HEIGHT) },
    uNear: { value: camera.near },
    uFar: { value: camera.far },
    uFocusDist: { value: 6.0 },
    uFocusRange: { value: 3.0 },
    uMaxBlur: { value: 6.5 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform sampler2D tDepth;
    uniform vec2 uResolution;
    uniform float uNear;
    uniform float uFar;
    uniform float uFocusDist;
    uniform float uFocusRange;
    uniform float uMaxBlur;
    varying vec2 vUv;

    float linearizeDepth(float d) {
      float z = d * 2.0 - 1.0;
      return (2.0 * uNear * uFar) / (uFar + uNear - z * (uFar - uNear));
    }

    void main() {
      float rawD = texture2D(tDepth, vUv).r;
      float viewDist = linearizeDepth(rawD);
      float coc = clamp(abs(viewDist - uFocusDist) / max(0.25, uFocusRange), 0.0, 1.0);
      coc = smoothstep(0.08, 1.0, coc);
      if (coc < 0.01 || uMaxBlur < 0.1) {
        gl_FragColor = texture2D(tDiffuse, vUv);
        return;
      }
      vec2 texel = 1.0 / uResolution;
      float radius = coc * uMaxBlur;
      vec3 acc = vec3(0.0);
      const float GOLDEN_ANGLE = 2.39996323;
      for (int i = 0; i < 16; i++) {
        float fi = float(i);
        float r = sqrt((fi + 0.5) / 16.0);
        float theta = fi * GOLDEN_ANGLE;
        vec2 offset = vec2(cos(theta), sin(theta)) * r * radius * texel;
        acc += texture2D(tDiffuse, clamp(vUv + offset, 0.001, 0.999)).rgb;
      }
      gl_FragColor = vec4(acc / 16.0, 1.0);
    }
  `,
  depthTest: false,
  depthWrite: false,
});
dofScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), dofMat));

const softShadowTex = makeSoftShadowTexture();
const pageGroup = new THREE.Group();
scene.add(pageGroup);

const state = {
  manifest: null,
  config: null,
  duration: 14.5,
  pageH: 100,
  startZ: 4.8,
  endZ: 90,
  overheadY: 180,
  chips: [],
  cards: [],
  heroCardGroup: null,
  pageMeshes: [],
  pageShadow: null,
};

function populateTaglines(cfg) {
  const brand = cfg.brand || 'PORTFOLIO';
  const initials = brand
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 3)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  document.getElementById('brand-mark').textContent = initials || '3D';
  document.getElementById('brand-name').textContent = brand;

  const fillWords = (elId, text) => {
    const el = document.getElementById(elId);
    el.innerHTML = '';
    (text || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .forEach((word) => {
        const span = document.createElement('span');
        span.className = 'statement-word';
        span.textContent = word;
        el.appendChild(span);
      });
  };
  fillWords('line-1', cfg.line1 || 'BUILT IN SILENCE.');
  fillWords('line-2', cfg.line2 || 'DESIGNED TO RESONATE.');
  document.getElementById('italic-line').textContent =
    cfg.italic || 'Engineering intelligence into experiences.';
}

async function initScene() {
  const [mRes, cRes] = await Promise.all([
    fetch('/work/assets/manifest.json'),
    fetch('/work/config.json'),
  ]);
  const manifest = await mRes.json();
  const config = await cRes.json();
  state.manifest = manifest;
  state.config = config;
  state.duration = Number(config.duration) || 14.5;

  populateTaglines(config);

  const pageW = manifest.pageWidthCss * PX;
  const pageH = manifest.pageHeightCss * PX;
  state.pageH = pageH;
  state.startZ = Math.min(5.0, pageH * 0.25);
  state.endZ = Math.max(state.startZ + 8.0, pageH - 6.0);
  // Compute overhead camera Y so full page fits with clean studio padding
  const fovRad = (38 * Math.PI) / 180;
  state.overheadY = Math.max(36, (pageH * 1.15) / (2 * Math.tan(fovRad / 2)));

  // Physical base slab (24px rounded corners)
  const slabGeo = createRoundedSlabGeo(pageW, pageH, 0.24, 0.06);
  const slabMat = new THREE.MeshStandardMaterial({ color: '#EAE9E4', roughness: 0.7, transparent: true });
  const slabMesh = new THREE.Mesh(slabGeo, slabMat);
  slabMesh.position.set(0, -0.06, pageH / 2);
  slabMesh.castShadow = true;
  slabMesh.receiveShadow = true;
  pageGroup.add(slabMesh);
  state.pageMeshes.push(slabMat);

  const pageShadowMat = new THREE.MeshBasicMaterial({
    map: softShadowTex,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const pageShadow = new THREE.Mesh(new THREE.PlaneGeometry(pageW * 1.14, pageH * 1.03), pageShadowMat);
  pageShadow.rotation.x = -Math.PI / 2;
  pageShadow.position.set(0, -0.048, pageH / 2);
  pageGroup.add(pageShadow);
  state.pageShadow = pageShadowMat;

  for (const st of manifest.strips) {
    const tex = await loadTex(`/work/assets/${st.file}`);
    const h = st.hCss * PX;
    const geo = new THREE.PlaneGeometry(pageW, h);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 1 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, 0.002, st.yCss * PX + h / 2);
    mesh.receiveShadow = true;
    pageGroup.add(mesh);
    state.pageMeshes.push(mat);
  }

  function makeLiftedTile(tex, xCss, yCss, wCss, hCss, thickness = 0.035, shadowOpacity = 0.30) {
    const w = wCss * PX;
    const h = hCss * PX;
    const cx = (xCss + wCss / 2 - manifest.pageWidthCss / 2) * PX;
    const cz = (yCss + hCss / 2) * PX;
    const group = new THREE.Group();
    group.position.set(cx, 0.005, cz);

    const cardGeo = new THREE.BoxGeometry(w, thickness, h);
    const sideMat = new THREE.MeshStandardMaterial({ color: '#18181B', roughness: 0.5, transparent: true });
    const topMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
    const mesh = new THREE.Mesh(cardGeo, [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]);
    mesh.position.y = thickness / 2;
    mesh.castShadow = true;
    group.add(mesh);

    const shMat = new THREE.MeshBasicMaterial({
      map: softShadowTex,
      transparent: true,
      opacity: shadowOpacity,
      depthWrite: false,
    });
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.26, h * 1.26), shMat);
    sh.rotation.x = -Math.PI / 2;
    sh.position.set(cx, 0.003, cz);
    pageGroup.add(sh);
    pageGroup.add(group);
    return { group, topMat, sideMat, sh, shMat, baseZ: cz, h };
  }

  for (let i = 0; i < manifest.chips.length; i++) {
    const ch = manifest.chips[i];
    const tex = await loadTex(`/work/assets/${ch.file}`);
    state.chips.push({ ...makeLiftedTile(tex, ch.x, ch.y, ch.w, ch.h, 0.02, 0.22), idx: i });
  }

  for (const item of manifest.cards) {
    const cTex = await loadTex(`/work/assets/${item.card.file}`);
    const cardObj = makeLiftedTile(cTex, item.card.x, item.card.y, item.card.w, item.card.h, 0.05, 0.32);
    let thumbObj = null;
    if (item.thumb) {
      const tTex = await loadTex(`/work/assets/${item.thumb.file}`);
      thumbObj = makeLiftedTile(tTex, item.thumb.x, item.thumb.y, item.thumb.w, item.thumb.h, 0.035, 0.28);
    }
    state.cards.push({ cardObj, thumbObj, idx: item.index, baseZ: cardObj.baseZ });
  }

  // Dedicated Floating Hero Card for final dive
  const heroCardGroup = new THREE.Group();
  const hcTex = await loadTex('/work/assets/hero_card.png');
  const hcW = pageW;
  const hcH = manifest.heroCardHeightCss * PX;
  const hcGeo = new THREE.PlaneGeometry(hcW, hcH);
  hcGeo.rotateX(-Math.PI / 2);
  const hcMat = new THREE.MeshBasicMaterial({ map: hcTex, transparent: true, opacity: 0 });
  const hcMesh = new THREE.Mesh(hcGeo, hcMat);
  hcMesh.position.y = 0.05;
  heroCardGroup.add(hcMesh);

  const hcSlabGeo = createRoundedSlabGeo(hcW, hcH, 0.38, 0.07);
  const hcSlabMat = new THREE.MeshStandardMaterial({ color: '#F2F1EC', roughness: 0.6, transparent: true, opacity: 0 });
  const hcSlab = new THREE.Mesh(hcSlabGeo, hcSlabMat);
  hcSlab.position.y = -0.025;
  heroCardGroup.add(hcSlab);

  const hcShadowMat = new THREE.MeshBasicMaterial({
    map: softShadowTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const hcShadow = new THREE.Mesh(new THREE.PlaneGeometry(hcW * 1.24, hcH * 1.28), hcShadowMat);
  hcShadow.rotation.x = -Math.PI / 2;
  hcShadow.position.y = -0.45;
  heroCardGroup.add(hcShadow);

  heroCardGroup.position.set(0, 0.55, hcH / 2);
  heroCardGroup.visible = false;
  scene.add(heroCardGroup);
  state.heroCardGroup = { group: heroCardGroup, hcMat, hcSlabMat, hcShadowMat, hcH };
}

function getFlightLookZ(t, tFlightEnd) {
  const u = clamp01(t / tFlightEnd);
  return state.startZ + (state.endZ - state.startZ) * (0.28 * u + 0.72 * Math.pow(u, 2.2));
}

window.seek = function seek(tRaw) {
  if (!state.manifest) return;
  const D = state.duration;
  const s = D / 14.5;
  const t = Math.max(0, Math.min(D, tRaw));

  const tFlightEnd = 7.75 * s;
  const tRiseEnd = 9.25 * s;
  const tHoldEnd = 9.47 * s;
  const tDiveEnd = 9.97 * s;

  let lookZ = state.startZ;
  let camY = 6.8;
  let pitchDeg = 56.0;
  let focusDist = 10.0;
  let focusRange = 3.2;
  let maxBlur = 6.5;

  if (t <= tFlightEnd) {
    lookZ = getFlightLookZ(t, tFlightEnd);
    const u = t / tFlightEnd;
    camY = lerp(6.8, 8.0, easeInOutCubic(u));
    pitchDeg = 56.0;
    const dz = camY * Math.tan((pitchDeg * Math.PI) / 180);
    camera.position.set(0, camY, lookZ + dz);
    camera.lookAt(0, 0, lookZ);
    focusDist = Math.hypot(camY, dz);
    focusRange = lerp(3.2, 4.4, u);
    maxBlur = 6.5;
    scene.fog.near = 42;
    scene.fog.far = 135;
  } else if (t <= tRiseEnd) {
    const u = smootherstep(tFlightEnd, tRiseEnd, t);
    lookZ = lerp(state.endZ, state.pageH / 2, u);
    camY = Math.exp(lerp(Math.log(8.0), Math.log(state.overheadY), u));
    pitchDeg = lerp(56.0, 0.0, u);
    const dz = camY * Math.tan((pitchDeg * Math.PI) / 180);
    camera.position.set(0, camY, lookZ + dz);
    camera.lookAt(0, 0, lookZ);
    focusDist = Math.hypot(camY, dz);
    focusRange = lerp(4.4, state.overheadY * 1.4, u);
    maxBlur = lerp(6.5, 0.0, smoothstep(tFlightEnd, tFlightEnd + 0.85 * s, t));
    scene.fog.near = lerp(42, state.overheadY * 1.6, smoothstep(tFlightEnd, tFlightEnd + 0.75 * s, t));
    scene.fog.far = lerp(135, state.overheadY * 3.0, smoothstep(tFlightEnd, tFlightEnd + 0.75 * s, t));
  } else if (t <= tHoldEnd) {
    lookZ = state.pageH / 2;
    camY = state.overheadY;
    camera.position.set(0, camY, lookZ + 0.001);
    camera.lookAt(0, 0, lookZ);
    focusDist = camY;
    focusRange = camY * 1.5;
    maxBlur = 0.0;
    scene.fog.near = state.overheadY * 1.6;
    scene.fog.far = state.overheadY * 3.0;
  } else if (t <= tDiveEnd) {
    const u = smootherstep(tHoldEnd, tDiveEnd, t);
    const targetLookZ = state.heroCardGroup.hcH / 2 + 4.9;
    lookZ = lerp(state.pageH / 2, targetLookZ, u);
    camY = Math.exp(lerp(Math.log(state.overheadY), Math.log(30.0), u));
    const dz = lerp(0.001, 2.2, u);
    camera.position.set(0, camY, lookZ + dz);
    camera.lookAt(0, 0.55 * u, lookZ);
    focusDist = Math.hypot(camY - 0.55 * u, dz);
    focusRange = lerp(state.overheadY * 1.5, 28.0, u);
    maxBlur = lerp(0.0, 1.4, u);
    scene.fog.near = lerp(state.overheadY * 1.6, 60, u);
    scene.fog.far = lerp(state.overheadY * 3.0, 180, u);
  } else {
    const u = (t - tDiveEnd) / Math.max(0.1, D - tDiveEnd);
    lookZ = state.heroCardGroup.hcH / 2 + 4.9;
    camY = lerp(30.0, 29.4, u);
    const dz = 2.2;
    camera.position.set(0, camY, lookZ + dz);
    camera.lookAt(0, 0.55, lookZ);
    focusDist = Math.hypot(camY - 0.55, dz);
    focusRange = 28.0;
    maxBlur = 1.2;
    scene.fog.near = 60;
    scene.fog.far = 180;
  }

  floorMat.uniforms.uCamXZ.value.set(0, lookZ);
  floorMat.uniforms.uRadius.value = Math.max(24.0, camY * 1.4);
  dirLight.position.set(12, Math.max(26, camY * 0.6), lookZ - 8);
  dirLight.target.position.set(0, 0, lookZ);
  dirLight.target.updateMatrixWorld();

  dofMat.uniforms.uFocusDist.value = focusDist;
  dofMat.uniforms.uFocusRange.value = focusRange;
  dofMat.uniforms.uMaxBlur.value = maxBlur;

  const pageVis = 1.0 - smoothstep(tHoldEnd, tDiveEnd - 0.08 * s, t);
  for (const m of state.pageMeshes) m.opacity = pageVis;
  if (state.pageShadow) state.pageShadow.opacity = 0.42 * pageVis;

  // Hero chips
  for (const ch of state.chips) {
    const delay = ch.idx * 0.08 * s;
    const lift = smoothstep(0.25 * s + delay, 1.2 * s + delay, t) * (1 - smoothstep(2.1 * s, 2.9 * s, t));
    const tiltRad = (24 * Math.PI / 180) * lift;
    ch.group.position.y = 0.006 + 0.25 * lift + (ch.h / 2) * Math.sin(tiltRad);
    ch.group.rotation.x = tiltRad;
    ch.topMat.opacity = pageVis;
    ch.sideMat.opacity = pageVis;
    ch.shMat.opacity = 0.22 * (1 - 0.3 * lift) * pageVis;
  }

  // Auto-detected cards & thumbnails
  for (const item of state.cards) {
    // Find approximate time when camera lookZ passes this card's baseZ
    const normZ = clamp01((item.baseZ - state.startZ) / Math.max(1, state.endZ - state.startZ));
    const peakT = tFlightEnd * Math.pow(normZ, 0.58);
    const act = smoothstep(peakT - 0.9 * s, peakT - 0.1 * s, t) * (1 - smoothstep(peakT + 0.35 * s, peakT + 1.2 * s, t));

    const cardLift = 0.16 * act;
    item.cardObj.group.position.y = 0.005 + cardLift;
    item.cardObj.topMat.opacity = pageVis;
    item.cardObj.sideMat.opacity = pageVis;
    item.cardObj.shMat.opacity = 0.32 * (1 - 0.25 * act) * pageVis;

    if (item.thumbObj) {
      const thumbTilt = (20 * Math.PI / 180) * act;
      const thumbLift = 0.20 * act + (item.thumbObj.h / 2) * Math.sin(thumbTilt);
      item.thumbObj.group.position.y = 0.06 + cardLift + thumbLift;
      item.thumbObj.group.rotation.x = thumbTilt;
      item.thumbObj.topMat.opacity = pageVis;
      item.thumbObj.sideMat.opacity = pageVis;
      item.thumbObj.shMat.opacity = 0.28 * (1 - 0.2 * act) * pageVis;
    }
  }

  // Floating Hero Card
  const hc = state.heroCardGroup;
  if (hc) {
    const hcVis = smoothstep(tHoldEnd + 0.08 * s, tDiveEnd, t);
    hc.group.visible = hcVis > 0.001;
    hc.hcMat.opacity = hcVis;
    hc.hcSlabMat.opacity = hcVis;
    hc.hcShadowMat.opacity = 0.44 * hcVis;
    const creep = t > tDiveEnd ? 1 + 0.02 * ((t - tDiveEnd) / Math.max(0.1, D - tDiveEnd)) : 1.0;
    hc.group.scale.setScalar(creep);
  }

  // Final Title Card Overlay
  const overlay = document.getElementById('title-overlay');
  const pill = document.getElementById('brand-pill');
  const words = [...document.querySelectorAll('.statement-word')];
  const italicLine = document.getElementById('italic-line');

  if (t < tDiveEnd) {
    overlay.style.opacity = '0';
  } else {
    overlay.style.opacity = String(smoothstep(tDiveEnd, tDiveEnd + 0.25 * s, t));
    const pillP = easeOutCubic((t - tDiveEnd) / (0.35 * s));
    pill.style.opacity = String(pillP);
    pill.style.transform = `translateY(${(1 - pillP) * 12}px)`;

    const wordStart = tDiveEnd + 0.18 * s;
    const step = words.length > 0 ? Math.min(0.22 * s, (1.4 * s) / words.length) : 0.2;
    words.forEach((w, idx) => {
      const p = easeOutCubic((t - (wordStart + idx * step)) / (0.34 * s));
      w.style.opacity = String(p);
      w.style.transform = `translateY(${(1 - p) * 18}px)`;
    });

    const itStart = wordStart + words.length * step + 0.15 * s;
    const itP = easeOutCubic((t - itStart) / (0.65 * s));
    italicLine.style.opacity = String(itP);
    italicLine.style.transform = `translateY(${(1 - itP) * 16}px)`;
  }

  renderer.setRenderTarget(rt);
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  renderer.render(dofScene, dofCam);
};

window.readyPromise = initScene().then(() => {
  window.seek(0);
  return true;
});
