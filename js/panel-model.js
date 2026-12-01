// Shared 3D geometry/materials for a solar panel's layers.
// Used by both js/hero-scene.js (ambient/decorative) and
// js/panel-layers.js (full interactive explode view).
import * as THREE from 'three';

export const W = 4.4; // panel width (visual units)
export const D = 3.0; // panel depth (visual units)

export const LAYER_DEFS = [
  {
    id: 'frame',
    name: 'Moldura de alumínio',
    explodeIndex: 5,
    desc: 'Estrutura externa que envolve o painel, dando rigidez mecânica e permitindo a fixação nos trilhos/suporte do telhado. Costuma ser de alumínio anodizado, leve e resistente à corrosão.',
    color: '#c7cbd1',
  },
  {
    id: 'vidro',
    name: 'Vidro temperado',
    explodeIndex: 4,
    desc: 'Camada superior, de alta transparência (baixo teor de ferro) e resistência a impactos, granizo e variações climáticas. Protege as células sem bloquear a luz solar.',
    color: '#bfe6f5',
  },
  {
    id: 'evaSup',
    name: 'Encapsulante EVA (superior)',
    explodeIndex: 3,
    desc: 'Filme polimérico (Etil Vinil Acetato) que sela e protege as células contra umidade, mantendo a adesão entre o vidro e as células fotovoltaicas.',
    color: '#f7e8a4',
  },
  {
    id: 'celulas',
    name: 'Células fotovoltaicas de silício',
    explodeIndex: 2,
    desc: 'Convertem a luz solar em energia elétrica pelo efeito fotovoltaico. São conectadas entre si por finas tiras metálicas (ribbons) formando as fileiras do painel.',
    color: '#10182a',
  },
  {
    id: 'evaInf',
    name: 'Encapsulante EVA (inferior)',
    explodeIndex: 1,
    desc: 'Segunda camada de EVA, que protege a parte de baixo das células e as une ao backsheet, garantindo isolamento e aderência.',
    color: '#f7e8a4',
  },
  {
    id: 'backsheet',
    name: 'Backsheet (filme traseiro)',
    explodeIndex: 0,
    desc: 'Camada isolante e impermeável na parte de baixo do painel. Protege contra umidade e isola eletricamente o conjunto.',
    color: '#1d1d1f',
  },
  {
    id: 'juncao',
    name: 'Caixa de junção',
    explodeIndex: -1,
    desc: 'Abriga os diodos de desvio (bypass) e os cabos/conectores (ex: MC4) que levam a energia gerada do painel para o restante do sistema.',
    color: '#2b2b2b',
  },
];

const stackOrder = ['backsheet', 'evaInf', 'celulas', 'evaSup', 'vidro'];
const thicknessOf = { backsheet: 0.12, evaInf: 0.08, celulas: 0.18, evaSup: 0.08, vidro: 0.08 };
const JUNCTION_X = -W / 2 * 0.55;
const JUNCTION_Z = D / 2 * 0.6;

function buildPlate(color, thickness, extra = {}) {
  const geo = new THREE.BoxGeometry(W, thickness, D);
  const mat = new THREE.MeshStandardMaterial({ color, ...extra });
  return new THREE.Mesh(geo, mat);
}

function createCellTexture() {
  const size = 256;
  const canvasEl = document.createElement('canvas');
  canvasEl.width = canvasEl.height = size;
  const ctx = canvasEl.getContext('2d');
  ctx.fillStyle = '#10182a';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(140,180,255,0.4)';
  ctx.lineWidth = 2;
  const cols = 6, rows = 4;
  for (let i = 0; i <= cols; i++) {
    const x = (i / cols) * size;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, size); ctx.stroke();
  }
  for (let j = 0; j <= rows; j++) {
    const y = (j / rows) * size;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(size, y); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(200,220,255,0.18)';
  ctx.lineWidth = 1;
  for (let i = 0; i < cols; i++) {
    const x = ((i + 0.5) / cols) * size;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, size); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvasEl);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function buildCells() {
  const texture = createCellTexture();
  const geo = new THREE.BoxGeometry(W, 0.18, D);
  const mat = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.5, metalness: 0.25 });
  return new THREE.Mesh(geo, mat);
}

function buildFrame() {
  const border = 0.28;
  const shape = new THREE.Shape();
  shape.moveTo(-W / 2, -D / 2);
  shape.lineTo(W / 2, -D / 2);
  shape.lineTo(W / 2, D / 2);
  shape.lineTo(-W / 2, D / 2);
  shape.lineTo(-W / 2, -D / 2);

  const hole = new THREE.Path();
  const iw = W / 2 - border, id = D / 2 - border;
  hole.moveTo(-iw, -id);
  hole.lineTo(iw, -id);
  hole.lineTo(iw, id);
  hole.lineTo(-iw, id);
  hole.lineTo(-iw, -id);
  shape.holes.push(hole);

  // Frame depth should roughly match the rest of the stack's total
  // thickness (0.54) — it was 1.1 before, more than double, which made the
  // frame render as a huge disproportionate gray slab towering over the
  // actual glass/cell/backsheet layers instead of a thin aluminum edge.
  const depth = 0.6;
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -depth / 2, 0);
  // Real panel frames (per reference photo) are dark anodized aluminum,
  // not light silver — a light gray frame was reading as a pale/gray slab
  // on top of the stack.
  const mat = new THREE.MeshStandardMaterial({ color: 0x24262a, metalness: 0.55, roughness: 0.4 });
  return new THREE.Mesh(geo, mat);
}

function buildJunctionBox() {
  const geo = new THREE.BoxGeometry(0.9, 0.3, 0.6);
  const mat = new THREE.MeshStandardMaterial({ color: 0x2b2b2b, roughness: 0.7 });
  return new THREE.Mesh(geo, mat);
}

function buildGlass() {
  // MeshPhysicalMaterial transmission needs a render pass this renderer
  // isn't set up for, so it was rendering as a flat pale block instead of
  // see-through — same bug the real reference photo rules out (glass reads
  // as a glossy reflection on the dark cells, not a visible pale layer).
  // Plain low-opacity alpha blending actually shows the cells through it.
  const geo = new THREE.BoxGeometry(W, thicknessOf.vidro, D);
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xdcebf5, transparent: true, opacity: 0.14,
    roughness: 0.1, metalness: 0, clearcoat: 0.8, clearcoatRoughness: 0.15,
  });
  return new THREE.Mesh(geo, mat);
}

const BUILDERS = {
  frame: buildFrame,
  vidro: buildGlass,
  evaSup: () => buildPlate(0xf7e8a4, 0.08, { transparent: true, opacity: 0.6, roughness: 0.4 }),
  celulas: buildCells,
  evaInf: () => buildPlate(0xf7e8a4, 0.08, { transparent: true, opacity: 0.6, roughness: 0.4 }),
  backsheet: () => buildPlate(0x1d1d1f, 0.12, { roughness: 0.6 }),
  juncao: buildJunctionBox,
};

export const indexAvg = LAYER_DEFS.reduce((s, l) => s + l.explodeIndex, 0) / LAYER_DEFS.length;

/**
 * Builds a complete panel group with all 7 layers at their assembled
 * position. Returns helpers to animate the "explode" effect.
 */
export function createPanelGroup() {
  const group = new THREE.Group();
  const meshesById = {};
  const basePositions = {};

  let cursor = 0;
  const assembledY = {};
  stackOrder.forEach((id) => {
    const t = thicknessOf[id];
    assembledY[id] = cursor + t / 2;
    cursor += t;
  });
  const totalHeight = cursor;
  stackOrder.forEach((id) => { assembledY[id] -= totalHeight / 2; });
  assembledY.frame = 0;
  assembledY.juncao = assembledY.backsheet - thicknessOf.backsheet / 2 - 0.15 - 0.03;

  LAYER_DEFS.forEach((def) => {
    const mesh = BUILDERS[def.id]();
    mesh.position.y = assembledY[def.id];
    if (def.id === 'juncao') {
      mesh.position.x = JUNCTION_X;
      mesh.position.z = JUNCTION_Z;
    }
    mesh.userData.layerId = def.id;
    group.add(mesh);
    meshesById[def.id] = mesh;
    basePositions[def.id] = mesh.position.clone();
  });

  function applyExplode(t, gap = 1.0) {
    LAYER_DEFS.forEach((def) => {
      const mesh = meshesById[def.id];
      const base = basePositions[def.id];
      const offset = (def.explodeIndex - indexAvg) * gap * t;
      mesh.position.set(base.x, base.y + offset, base.z);
    });
  }

  return { group, meshesById, basePositions, applyExplode };
}
