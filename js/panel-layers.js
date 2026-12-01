import * as THREE from 'three';
import { OrbitControls } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js';
import { LAYER_DEFS, createPanelGroup } from './panel-model.js';

const canvas = document.getElementById('layers-canvas');
const wrap = canvas.parentElement;

// ---- Scene setup ----
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x140d08);

const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
const DEFAULT_CAM_POS = new THREE.Vector3(6.2, 5.2, 7.5);
camera.position.copy(DEFAULT_CAM_POS);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 4;
controls.maxDistance = 18;
controls.target.set(0, 0, 0);
controls.autoRotateSpeed = 2.2;
controls.autoRotate = true;

scene.add(new THREE.AmbientLight(0xffffff, 0.55));
const sun = new THREE.DirectionalLight(0xfff2d6, 1.1);
sun.position.set(6, 10, 4);
scene.add(sun);
const fill = new THREE.DirectionalLight(0x88aaff, 0.4);
fill.position.set(-6, 4, -4);
scene.add(fill);

const { group, meshesById, applyExplode } = createPanelGroup();
scene.add(group);

let explodeT = 0;
let targetYaw = 0;
applyExplode(explodeT);

function highlightLayer(id) {
  Object.values(meshesById).forEach((m) => {
    if (m.material && m.material.emissive) m.material.emissive.setHex(0x000000);
  });
  const mesh = meshesById[id];
  if (mesh && mesh.material && mesh.material.emissive) {
    mesh.material.emissive.setHex(0x3a6fd9);
    mesh.material.emissiveIntensity = 0.35;
  }
}

// ---- Scrollytelling: scrolling through the narrative steps drives the
// explode amount, the active highlight and a subtle camera yaw. ----
const stepEls = Array.from(document.querySelectorAll('.scroll-step'));
const STEP_IDS = stepEls.map((el) => el.dataset.id);

const BASE_FOV = 42;

function setActiveStep(id) {
  const idx = STEP_IDS.indexOf(id);
  if (idx === -1) return;
  const t = STEP_IDS.length > 1 ? idx / (STEP_IDS.length - 1) : 0;
  explodeT = t;
  applyExplode(explodeT);
  highlightLayer(id);
  targetYaw = -0.3 + idx * 0.09;
  stepEls.forEach((el) => el.classList.toggle('active', el.dataset.id === id));

  // Widen the field of view as the stack spreads out — otherwise the
  // outermost layers (frame, vidro) drift past the frustum edge at the
  // later scroll steps and visually "disappear" above/below the canvas.
  camera.fov = BASE_FOV + explodeT * 16;
  camera.updateProjectionMatrix();
}

if (stepEls.length) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) setActiveStep(entry.target.dataset.id);
    });
  }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });
  stepEls.forEach((el) => observer.observe(el));

  // Click a step to jump straight to it too.
  stepEls.forEach((el) => el.addEventListener('click', () => setActiveStep(el.dataset.id)));

  setActiveStep(STEP_IDS[0]);
}

// ---- Raycasting for click-to-select on the 3D model itself ----
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

canvas.addEventListener('pointerdown', (ev) => {
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(group.children, false);
  if (hits.length) {
    const id = hits[0].object.userData.layerId;
    if (id) setActiveStep(id);
  }
});

// ---- Auto-rotate toggle (on by default — the model should always be
// turning unless the visitor explicitly turns it off) ----
const autoRotateBtn = document.getElementById('btn-auto-rotate');
if (autoRotateBtn) {
  autoRotateBtn.classList.add('btn-primary');
  autoRotateBtn.classList.remove('btn-ghost');
}
autoRotateBtn?.addEventListener('click', () => {
  controls.autoRotate = !controls.autoRotate;
  autoRotateBtn.classList.toggle('btn-primary', controls.autoRotate);
  autoRotateBtn.classList.toggle('btn-ghost', !controls.autoRotate);
});

// ---- Resize handling ----
function resize() {
  const w = wrap.clientWidth, h = wrap.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(wrap);
resize();

// ---- Render loop ----
// Gated by visibility: this was rendering (and auto-rotating) forever,
// even scrolled far off-screen, competing with the scroll-scrubbed hero
// canvases for main-thread/GPU time on every frame of the whole session.
let isVisible = false;
let rafId = null;
function animate() {
  rafId = requestAnimationFrame(animate);
  controls.update();
  group.rotation.y += (targetYaw - group.rotation.y) * 0.05;
  renderer.render(scene, camera);
}
new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting && !isVisible) {
      isVisible = true;
      animate();
    } else if (!entry.isIntersecting && isVisible) {
      isVisible = false;
      cancelAnimationFrame(rafId);
    }
  });
}, { rootMargin: '150px' }).observe(wrap);
