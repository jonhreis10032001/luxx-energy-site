// Hero "video": a looping, keyframed 3D + 2D narrative —
//   1) solar panels install onto the plant's roof
//   2) the facility's lights turn on
//   3) a savings card composites in over the scene
// Built with Three.js (hand-authored timeline/easing + real shadows, an
// environment light probe, glass/clearcoat materials and bloom
// post-processing) rather than a pre-rendered video file, so it stays crisp
// and lightweight at any screen size. Real-time WebGL has a realism ceiling
// well below an offline VFX render (Houdini/Arnold/Redshift) — this pushes
// as far toward that look as a browser can render live.
import * as THREE from 'three';
import { RoomEnvironment } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/UnrealBloomPass.js';

const canvas = document.getElementById('hero-canvas');
if (canvas) {
  const wrap = canvas.parentElement;
  const fadeEl = document.getElementById('hero-fade');
  const savingsCard = document.getElementById('savings-card');
  const savingsValueEl = document.getElementById('savings-value');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- Easing helpers ----
  const clamp01 = (x) => Math.min(1, Math.max(0, x));
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const easeOutBack = (t) => {
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  };
  function seg(t, start, duration, ease = easeOutCubic) {
    if (duration <= 0) return t >= start ? 1 : 0;
    return ease(clamp01((t - start) / duration));
  }

  // ---- Procedural textures (canvas-based — no external image requests) ----
  function makeGlowTexture(inner, outer) {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, inner);
    g.addColorStop(0.45, outer);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    return new THREE.CanvasTexture(c);
  }
  function makeShadowTexture() {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(0,0,0,0.42)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    return new THREE.CanvasTexture(c);
  }
  function makeSkyTexture() {
    const w = 8, h = 256;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#120c08');
    g.addColorStop(0.5, '#3a1f0c');
    g.addColorStop(0.82, '#7a3b12');
    g.addColorStop(1, '#d9792c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    return new THREE.CanvasTexture(c);
  }
  function makeStuccoTexture() {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#d7dbe0';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 5000; i++) {
      const x = Math.random() * size, y = Math.random() * size;
      const v = (Math.random() - 0.5) * 16;
      ctx.fillStyle = v < 0 ? `rgba(0,0,0,${-v / 40})` : `rgba(255,255,255,${v / 40})`;
      ctx.fillRect(x, y, 1, 1);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 1.4);
    return tex;
  }
  function makeConcreteTexture() {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#c9c9c3';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 4000; i++) {
      const x = Math.random() * size, y = Math.random() * size;
      const v = (Math.random() - 0.5) * 14;
      ctx.fillStyle = v < 0 ? `rgba(0,0,0,${-v / 45})` : `rgba(255,255,255,${v / 45})`;
      ctx.fillRect(x, y, 1, 1);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 1.4);
    return tex;
  }
  function makeRoofTexture() {
    // A dark single-ply membrane roof (TPO/EPDM), not bright white concrete —
    // from the bird's-eye install shot the roof is most of what's on screen,
    // so it needs real tonal contrast against the yard, plus seams/weathering
    // so it reads as an industrial rooftop instead of a flat pale rectangle.
    const size = 256;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#6a6f74';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 4500; i++) {
      const x = Math.random() * size, y = Math.random() * size;
      const v = (Math.random() - 0.5) * 20;
      ctx.fillStyle = v < 0 ? `rgba(0,0,0,${-v / 38})` : `rgba(255,255,255,${v / 70})`;
      ctx.fillRect(x, y, 1, 1);
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1.5;
    const seams = 5;
    for (let i = 1; i < seams; i++) {
      const y = (i / seams) * size;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(size, y); ctx.stroke();
    }
    for (let i = 0; i < 7; i++) {
      const x = Math.random() * size, y = Math.random() * size;
      const r = 14 + Math.random() * 24;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(0,0,0,0.16)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2.2, 1.6);
    return tex;
  }
  function makeCladdingTexture() {
    const w = 128, h = 256;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#3c4752';
    ctx.fillRect(0, 0, w, h);
    const rows = 16;
    for (let r = 0; r < rows; r++) {
      const y = r * (h / rows);
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(0, y, w, 1.5);
      ctx.fillStyle = 'rgba(255,255,255,0.035)';
      ctx.fillRect(0, y + 1.5, w, h / rows - 1.5);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1.6, 1);
    return tex;
  }
  function makePaverTexture() {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#b9b6ac';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2.5;
    const n = 4;
    for (let i = 0; i <= n; i++) {
      const p = (i / n) * size;
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, size); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(size, p); ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2.5, 1.6);
    return tex;
  }
  function makePanelTexture() {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0c1a30';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(150,190,255,0.45)';
    ctx.lineWidth = 2;
    const cols = 4, rows = 9;
    for (let i = 0; i <= cols; i++) {
      const x = (i / cols) * size;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, size); ctx.stroke();
    }
    for (let j = 0; j <= rows; j++) {
      const y = (j / rows) * size;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(size, y); ctx.stroke();
    }
    return new THREE.CanvasTexture(c);
  }

  // ---- Renderer ----
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;
  // Filmic tone mapping: rolls off highlights instead of clipping them,
  // which is most of what separates a flat render from a "cinema" grade.
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  // ---- Scene / camera ----
  const scene = new THREE.Scene();
  scene.background = makeSkyTexture();
  scene.fog = new THREE.Fog(0x7a3b12, 9, 19);

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);

  // Environment light probe for realistic (but subtle) reflections on
  // glass/clearcoat — wrapped defensively, and dimmed well below its
  // default studio brightness so it doesn't wash out the scene.
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.25;
    pmrem.dispose();
  } catch (e) {
    console.warn('Environment probe unavailable, continuing without it.', e);
  }

  scene.add(new THREE.AmbientLight(0xffffff, 0.45));
  const sun = new THREE.DirectionalLight(0xfff2d6, 0.95);
  sun.position.set(5.5, 8, 4.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 20;
  sun.shadow.camera.left = -8.5;
  sun.shadow.camera.right = 8.5;
  sun.shadow.camera.top = 7.5;
  sun.shadow.camera.bottom = -7.5;
  sun.shadow.bias = -0.0018;
  scene.add(sun);
  const fillLight = new THREE.DirectionalLight(0x9fc4ff, 0.35);
  fillLight.position.set(-6, 3, -4);
  scene.add(fillLight);

  // Sun glow sprite (purely visual flare, not a light source)
  const sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: makeGlowTexture('rgba(255,224,138,0.95)', 'rgba(246,166,35,0.5)'),
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  sunSprite.scale.set(2.6, 2.6, 1);
  sunSprite.position.set(4.6, 4.6, -3.4);
  scene.add(sunSprite);

  // Ground: a concrete/asphalt industrial yard (not grass — this is a plant
  // site, not a residential lawn) + a soft contact-shadow blob for cheap extra AO
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(9.5, 48),
    new THREE.MeshStandardMaterial({ map: makeConcreteTexture(), roughness: 1, color: 0x9a9fa5 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -1.0;
  ground.receiveShadow = true;
  scene.add(ground);

  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 5.6),
    new THREE.MeshBasicMaterial({ map: makeShadowTexture(), transparent: true, depthWrite: false })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(0, -0.98, 0.4);
  scene.add(contactShadow);

  // Concrete apron between the plant and the yard
  const patio = new THREE.Mesh(
    new THREE.BoxGeometry(7.6, 0.04, 3.4),
    new THREE.MeshStandardMaterial({ map: makePaverTexture(), roughness: 0.85, color: 0xb7bac0 })
  );
  patio.position.set(0, -0.98, 2.4);
  patio.receiveShadow = true;
  scene.add(patio);

  // Ground-mounted utility/switchgear cabinet — grounds the "energy
  // infrastructure" story in a physical object instead of a backyard pool.
  const utilityCabinet = new THREE.Mesh(
    new RoundedBoxGeometry(0.8, 0.9, 0.5, 2, 0.02),
    new THREE.MeshStandardMaterial({ color: 0x3a4450, roughness: 0.55, metalness: 0.25 })
  );
  utilityCabinet.position.set(3.4, -0.55, 3.2);
  utilityCabinet.castShadow = true;
  utilityCabinet.receiveShadow = true;
  scene.add(utilityCabinet);
  const utilityVents = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.1, 0.46),
    new THREE.MeshStandardMaterial({ color: 0x20262c, roughness: 0.6 })
  );
  utilityVents.position.set(3.4, -0.14, 3.2);
  scene.add(utilityVents);
  const utilityLed = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 0.02, 8),
    new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0x6fe39a, emissiveIntensity: 0.9 })
  );
  utilityLed.rotation.z = Math.PI / 2;
  utilityLed.position.set(3.4 + 0.41, -0.3, 3.2);
  scene.add(utilityLed);

  // Slim accent trees flanking the composition — a little softening at the
  // lot edge, but a plant's landscaping budget is modest, not a residence's.
  function makeAccentTree(x, z, heightScale = 1) {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.07, 1.1 * heightScale, 6),
      new THREE.MeshStandardMaterial({ color: 0x3b332a, roughness: 0.9 })
    );
    trunk.position.y = 0.55 * heightScale;
    trunk.castShadow = true;
    g.add(trunk);
    const canopy = new THREE.Mesh(
      new THREE.ConeGeometry(0.34, 1.5 * heightScale, 8),
      new THREE.MeshStandardMaterial({ color: 0x2f4a32, roughness: 0.85 })
    );
    canopy.position.y = 1.5 * heightScale;
    canopy.castShadow = true;
    g.add(canopy);
    g.position.set(x, -1.0, z);
    scene.add(g);
    return g;
  }
  makeAccentTree(-5.3, 1.0, 1.25);
  makeAccentTree(5.7, 2.6, 1.05);

  // Chain-link security fence along the back of the yard — reads as an
  // industrial lot boundary instead of manicured hedging.
  const fenceFabric = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 0.95),
    new THREE.MeshStandardMaterial({
      color: 0x91969b, roughness: 0.5, metalness: 0.4, transparent: true, opacity: 0.3, side: THREE.DoubleSide,
    })
  );
  fenceFabric.position.set(0.1, -0.52, 4.4);
  scene.add(fenceFabric);
  const fencePostMat = new THREE.MeshStandardMaterial({ color: 0x55585c, roughness: 0.5, metalness: 0.5 });
  for (let i = 0; i <= 8; i++) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.05, 6), fencePostMat);
    post.position.set(-2.6 + i * 0.7, -0.48, 4.4);
    post.castShadow = true;
    scene.add(post);
  }

  // Path/bollard lights along the patio edge — ramp on with the house lights
  const pathLights = [];
  [-3.0, -1.0, 1.0, 3.0].forEach((x) => {
    const bollard = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 0.32, 8),
      new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.6 })
    );
    bollard.position.set(x, -0.84, 1.3);
    bollard.castShadow = true;
    scene.add(bollard);
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 0.03, 8),
      new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffd9a0, emissiveIntensity: 0 })
    );
    cap.position.set(x, -0.68, 1.3);
    scene.add(cap);
    pathLights.push(cap);
  });

  // ---- Facility: a two-volume industrial composition — a wide corrugated-
  // metal plant hall (where the solar rack mounts) plus a lower precast-
  // concrete office annex, both flat-roofed. ----
  const house = new THREE.Group();
  house.position.y = -1.0;
  scene.add(house);

  const bodyW = 7.0, bodyH = 1.3, bodyD = 3.2;
  const body = new THREE.Mesh(
    new RoundedBoxGeometry(bodyW, bodyH, bodyD, 2, 0.015),
    new THREE.MeshStandardMaterial({ map: makeCladdingTexture(), roughness: 0.55, metalness: 0.15 })
  );
  body.position.set(0, bodyH / 2, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  house.add(body);

  const towerW = 1.6, towerH = 1.9;
  const towerX = -(bodyW / 2) - (towerW / 2);
  const tower = new THREE.Mesh(
    new RoundedBoxGeometry(towerW, towerH, bodyD, 2, 0.015),
    new THREE.MeshStandardMaterial({ map: makeStuccoTexture(), roughness: 0.85 })
  );
  tower.position.set(towerX, towerH / 2, 0);
  tower.castShadow = true;
  tower.receiveShadow = true;
  house.add(tower);

  // Flat roofs: dark membrane roofing (not pale concrete) so the bird's-eye
  // install shot reads as an industrial rooftop, not a blank white slab.
  // The panel rack mounts on the main one.
  const mainRoof = new THREE.Mesh(
    new THREE.BoxGeometry(bodyW + 0.3, 0.08, bodyD + 0.3),
    new THREE.MeshStandardMaterial({ map: makeRoofTexture(), roughness: 0.9 })
  );
  mainRoof.position.set(0, bodyH + 0.04, 0);
  mainRoof.castShadow = true;
  mainRoof.receiveShadow = true;
  house.add(mainRoof);

  const towerRoof = new THREE.Mesh(
    new THREE.BoxGeometry(towerW + 0.25, 0.08, bodyD + 0.25),
    new THREE.MeshStandardMaterial({ map: makeRoofTexture(), roughness: 0.9 })
  );
  towerRoof.position.set(towerX, towerH + 0.04, 0);
  towerRoof.castShadow = true;
  house.add(towerRoof);

  // Dark parapet trim along the main roof edge — gives the roof a defined,
  // built silhouette from directly above instead of fading into the yard.
  const parapetMat = new THREE.MeshStandardMaterial({ color: 0x3f4347, roughness: 0.55, metalness: 0.35 });
  const parapetH = 0.1, parapetT = 0.07;
  const roofTopY = bodyH + 0.08;
  const halfW = bodyW / 2 + 0.15, halfD = bodyD / 2 + 0.15;
  [halfD, -halfD].forEach((zEdge) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.3, parapetH, parapetT), parapetMat);
    bar.position.set(0, roofTopY + parapetH / 2, zEdge - Math.sign(zEdge) * parapetT / 2);
    bar.castShadow = true;
    house.add(bar);
  });
  [halfW, -halfW].forEach((xEdge) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(parapetT, parapetH, bodyD + 0.3), parapetMat);
    bar.position.set(xEdge - Math.sign(xEdge) * parapetT / 2, roofTopY + parapetH / 2, 0);
    bar.castShadow = true;
    house.add(bar);
  });

  // Rooftop HVAC/condenser units — the single most recognizable "industrial
  // roof" signifier, and they break up the roof's flat color field with
  // real shadow and detail when seen from directly above.
  function makeRoofUnit(x, z, w, h, d) {
    const unit = new THREE.Mesh(
      new RoundedBoxGeometry(w, h, d, 2, 0.02),
      new THREE.MeshStandardMaterial({ color: 0xaab0b6, roughness: 0.55, metalness: 0.3 })
    );
    unit.position.set(x, roofTopY + h / 2, z);
    unit.castShadow = true;
    unit.receiveShadow = true;
    house.add(unit);
    const grate = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.8, 0.03, d * 0.8),
      new THREE.MeshStandardMaterial({ color: 0x3c4046, roughness: 0.6, metalness: 0.4 })
    );
    grate.position.set(x, roofTopY + h + 0.016, z);
    house.add(grate);
  }
  makeRoofUnit(2.55, 1.15, 0.55, 0.4, 0.55);
  makeRoofUnit(-2.55, 1.15, 0.48, 0.34, 0.48);
  makeRoofUnit(2.3, -1.3, 0.42, 0.3, 0.42);

  const ventPipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.06, 0.3, 8),
    new THREE.MeshStandardMaterial({ color: 0x4a4e53, roughness: 0.5, metalness: 0.4 })
  );
  ventPipe.position.set(towerX, towerH + 0.08 + 0.15, 0.35);
  ventPipe.castShadow = true;
  house.add(ventPipe);

  // Cantilevered entrance canopy
  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 0.07, 1.0),
    new THREE.MeshStandardMaterial({ map: makeConcreteTexture(), roughness: 0.8 })
  );
  canopy.position.set(towerX + towerW / 2 + 0.65, bodyH * 0.78, bodyD / 2 + 0.42);
  canopy.castShadow = true;
  house.add(canopy);

  // Door, tucked just inside the canopy
  const door = new THREE.Mesh(
    new RoundedBoxGeometry(0.62, 0.95, 0.06, 2, 0.015),
    new THREE.MeshStandardMaterial({ color: 0x2a2320, roughness: 0.55 })
  );
  door.position.set(towerX + towerW / 2 + 0.65, 0.475, bodyD / 2 + 0.02);
  door.castShadow = true;
  house.add(door);

  // Windows — frame + glossy glass + a warm "room light" pane behind it,
  // so the glow genuinely reads as light through glass rather than a flat emissive box.
  function makeWindow(w, h, x, y, z, rotY = 0) {
    const group = new THREE.Group();
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 0.5, metalness: 0.2 })
    );
    group.add(frame);

    const light = new THREE.Mesh(
      new THREE.PlaneGeometry(w - 0.06, h - 0.06),
      new THREE.MeshStandardMaterial({ color: 0x0c1526, emissive: 0xffd9a0, emissiveIntensity: 0 })
    );
    light.position.z = 0.015;
    group.add(light);

    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(w - 0.03, h - 0.03),
      new THREE.MeshPhysicalMaterial({
        color: 0xcfe6ff, transparent: true, opacity: 0.28,
        roughness: 0.25, metalness: 0.05, clearcoat: 0.5, clearcoatRoughness: 0.3,
      })
    );
    glass.position.z = 0.03;
    group.add(glass);

    group.position.set(x, y, z);
    group.rotation.y = rotY;
    group.userData.lightMat = light.material;
    return group;
  }

  const windows = [
    makeWindow(1.1, 0.6, -2.3, 0.5, bodyD / 2 + 0.01),
    makeWindow(1.1, 0.6, -0.75, 0.5, bodyD / 2 + 0.01),
    makeWindow(1.1, 0.6, 0.8, 0.5, bodyD / 2 + 0.01),
    makeWindow(1.1, 0.6, 2.35, 0.5, bodyD / 2 + 0.01),
    makeWindow(0.6, 0.48, towerX, 1.15, bodyD / 2 + 0.01),
  ];
  windows.forEach((w) => house.add(w));

  // Warm under-canopy glow, ramps in with the windows
  const porchGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: makeGlowTexture('rgba(255,217,160,0.9)', 'rgba(255,180,90,0.4)'),
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0,
  }));
  porchGlow.scale.set(2.0, 2.0, 1);
  porchGlow.position.set(towerX + towerW / 2 + 0.65, 0.75, bodyD / 2 + 0.4);
  house.add(porchGlow);

  // ---- Solar panel rack: a tilted, ballasted frame sitting on the flat
  // roof — matches how real flat-roof residential/commercial arrays mount. ----
  const rackPivot = new THREE.Group();
  rackPivot.position.set(0, bodyH + 0.1, -0.2);
  rackPivot.rotation.x = -0.22;
  house.add(rackPivot);

  const rackRail = new THREE.Mesh(
    new THREE.BoxGeometry(3.0, 0.04, 1.5),
    new THREE.MeshStandardMaterial({ color: 0x8a8d91, roughness: 0.5, metalness: 0.4 })
  );
  rackRail.position.y = -0.03;
  rackRail.castShadow = true;
  rackPivot.add(rackRail);

  const PANEL_COUNT = 4;
  const PANEL_SPACING = 0.62;
  const PANEL_LAND_Y = 0.1;
  const panelTexture = makePanelTexture();
  const panels = [];
  const panelGlows = [];
  const panelStartX = -((PANEL_COUNT - 1) / 2) * PANEL_SPACING;

  for (let i = 0; i < PANEL_COUNT; i++) {
    const panel = new THREE.Mesh(
      new RoundedBoxGeometry(0.58, 0.05, 1.2, 2, 0.015),
      new THREE.MeshPhysicalMaterial({
        map: panelTexture, roughness: 0.45, metalness: 0.1, clearcoat: 0.3, clearcoatRoughness: 0.5,
      })
    );
    panel.castShadow = true;
    const x = panelStartX + i * PANEL_SPACING;
    panel.userData.landPos = new THREE.Vector3(x, PANEL_LAND_Y, 0.15);
    panel.userData.startPos = new THREE.Vector3(x + (i - (PANEL_COUNT - 1) / 2) * 0.15, 4.2, 0.15);
    panel.position.copy(panel.userData.startPos);
    panel.rotation.z = 0.5;
    rackPivot.add(panel);
    panels.push(panel);

    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: makeGlowTexture('rgba(160,210,255,0.9)', 'rgba(100,160,255,0.0)'),
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0,
    }));
    glow.scale.set(0.01, 0.01, 1);
    glow.position.copy(panel.userData.landPos);
    rackPivot.add(glow);
    panelGlows.push(glow);
  }

  // ---- Bloom post-processing (wrapped — falls back to direct render if unavailable) ----
  let composer = null;
  let bloomPass = null;
  try {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    bloomPass = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.3, 0.45, 0.88);
    composer.addPass(bloomPass);
  } catch (e) {
    console.warn('Bloom post-processing unavailable, rendering without it.', e);
    composer = null;
  }

  // ---- Timeline (seconds). One full loop = LOOP_TOTAL. ----
  const PANEL_STAGGER = 0.35;
  const PANEL_FLY_DURATION = 1.0;
  const T = {
    installStart: 0.6,
    lightsStart: 3.4,
    lightsStagger: 0.18,
    lightsDuration: 0.6,
    savingsIn: 4.6,
    savingsHold: 9.6,
    fadeStart: 10.3,
    fadeDarkAt: 10.8,
    fadeEnd: 11.5,
  };
  const LOOP_TOTAL = 12.5;

  let lastPhaseKey = '';
  function setSavingsVisible(visible) {
    const key = visible ? 'in' : 'out';
    if (key === lastPhaseKey) return;
    lastPhaseKey = key;
    savingsCard.classList.toggle('visible', visible);
    if (visible) {
      const target = 11000;
      const start = performance.now();
      const duration = 900;
      function tick(now) {
        const p = clamp01((now - start) / duration);
        const value = Math.round((target * easeOutCubic(p)) / 10) * 10;
        savingsValueEl.textContent = 'R$ ' + value.toLocaleString('pt-BR');
        if (p < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    } else {
      savingsValueEl.textContent = 'R$ 0';
    }
  }

  function applyTimeline(t) {
    panels.forEach((panel, i) => {
      const start = T.installStart + i * PANEL_STAGGER;
      const p = seg(t, start, PANEL_FLY_DURATION, easeOutBack);
      panel.position.lerpVectors(panel.userData.startPos, panel.userData.landPos, p);
      panel.rotation.z = 0.5 * (1 - p);
      panel.scale.setScalar(0.7 + 0.3 * p);

      const landT = start + PANEL_FLY_DURATION * 0.85;
      const pulse = seg(t, landT, 0.5, (x) => x);
      const pulseScale = Math.sin(pulse * Math.PI) * 1.8;
      panelGlows[i].scale.set(Math.max(0.01, pulseScale), Math.max(0.01, pulseScale), 1);
      panelGlows[i].material.opacity = Math.sin(pulse * Math.PI) * 0.8;
    });

    windows.forEach((w, i) => {
      const p = seg(t, T.lightsStart + i * T.lightsStagger, T.lightsDuration);
      w.userData.lightMat.emissiveIntensity = 1.4 * p;
    });
    const porchP = seg(t, T.lightsStart, T.lightsDuration * 2);
    porchGlow.material.opacity = 0.85 * porchP;
    pathLights.forEach((cap, i) => {
      const p = seg(t, T.lightsStart + 0.3 + i * 0.12, T.lightsDuration);
      cap.material.emissiveIntensity = 1.6 * p;
    });

    setSavingsVisible(t >= T.savingsIn && t < T.savingsHold);

    let fadeOpacity = 0;
    if (t >= T.fadeStart && t < T.fadeDarkAt) {
      fadeOpacity = seg(t, T.fadeStart, T.fadeDarkAt - T.fadeStart) * 0.94;
    } else if (t >= T.fadeDarkAt && t < T.fadeEnd) {
      fadeOpacity = 0.94 * (1 - seg(t, T.fadeDarkAt, T.fadeEnd - T.fadeDarkAt));
    }
    fadeEl.style.opacity = fadeOpacity.toFixed(2);

    // Camera: a steep bird's-eye shot while the panels are landing (so the
    // install actually reads as "panels dropping onto the roof"), then a
    // smooth move down into the cinematic establishing angle for the
    // lights/savings beats. The move back up to bird's-eye for the next
    // loop happens inside the dark fade window so the cut is invisible.
    function topDownAmount(tt) {
      const toCinema = seg(tt, 2.8, 1.0, easeOutCubic);
      if (tt < 3.8) return 1 - toCinema;
      return seg(tt, T.fadeStart, 1.0, easeOutCubic);
    }
    const td = topDownAmount(t);

    const roofWorldY = -1.0 + bodyH;
    const topX = 0.8, topY = roofWorldY + 6.4, topZ = 2.6;
    const topLookX = 0, topLookY = roofWorldY, topLookZ = -0.2;

    // Cinematic camera rig: a layered, two-frequency drift (reads as organic
    // handheld-on-a-slider motion rather than a single metronomic sway) plus
    // a narrative dolly — pushes in gently for the savings "money beat", then
    // eases back out to a wide establishing shot before the loop resets.
    const swayX = Math.sin(t * 0.35) * 0.22 + Math.sin(t * 0.13 + 1.1) * 0.08;
    const bobY = Math.sin(t * 0.21) * 0.045;
    const dollyIn = seg(t, T.installStart + 1.6, 2.6, easeOutCubic)
      * (1 - seg(t, T.fadeStart - 0.5, 1.0, easeOutCubic));
    const cineX = 8.2 + swayX - dollyIn * 0.6;
    const cineY = 2.05 + bobY;
    const cineZ = 9.6 - swayX - dollyIn * 0.75;

    camera.position.set(
      THREE.MathUtils.lerp(cineX, topX, td),
      THREE.MathUtils.lerp(cineY, topY, td),
      THREE.MathUtils.lerp(cineZ, topZ, td)
    );
    camera.lookAt(
      THREE.MathUtils.lerp(0, topLookX, td),
      THREE.MathUtils.lerp(0.04, topLookY, td),
      THREE.MathUtils.lerp(1.2, topLookZ, td)
    );
    camera.fov = 38 - dollyIn * 1.4 * (1 - td);
    camera.updateProjectionMatrix();
  }

  function resize() {
    const w = wrap.clientWidth, h = wrap.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (composer) composer.setSize(w, h);
  }
  new ResizeObserver(resize).observe(wrap);
  resize();

  function render() {
    if (composer) composer.render();
    else renderer.render(scene, camera);
  }

  if (prefersReducedMotion) {
    applyTimeline(T.savingsIn + 1);
    render();
  } else {
    const startTime = performance.now();
    function animate() {
      requestAnimationFrame(animate);
      const elapsed = (performance.now() - startTime) / 1000;
      const t = elapsed % LOOP_TOTAL;
      applyTimeline(t);
      render();
    }
    animate();
  }
}
