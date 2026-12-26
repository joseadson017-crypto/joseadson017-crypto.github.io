import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createMascotRig, animateMascotRig } from './mascots.js';

const FLOOR_H = 3.35;
const BLDG_W = 13.6;
const BLDG_D = 7.4;

const DESK_SLOTS = [
  new THREE.Vector3(-5.15, 0, -1.6),
  new THREE.Vector3(-2.35, 0, -1.6),
  new THREE.Vector3(-5.15, 0, 1.35),
  new THREE.Vector3(-2.35, 0, 1.35),
];

const LOUNGE_SLOTS = [
  new THREE.Vector3(0.45, 0, 1.2),
  new THREE.Vector3(1.9, 0, 1.55),
  new THREE.Vector3(2.35, 0, -0.05),
  new THREE.Vector3(0.65, 0, -0.35),
];

const DONE_SLOTS = [
  new THREE.Vector3(4.65, 0, -1.2),
  new THREE.Vector3(5.35, 0, 0.35),
  new THREE.Vector3(4.55, 0, 1.75),
  new THREE.Vector3(5.65, 0, -0.8),
];

const CAMERA_PRESETS = {
  all: { pos: new THREE.Vector3(16.5, 14.8, 25.5), target: new THREE.Vector3(-0.2, 7.2, 0) },
  4: { pos: new THREE.Vector3(4.2, 13.6, 15.2), target: new THREE.Vector3(0.0, 11.4, 0) },
  3: { pos: new THREE.Vector3(4.2, 10.3, 15.2), target: new THREE.Vector3(0.0, 8.1, 0) },
  2: { pos: new THREE.Vector3(4.2, 6.9, 15.2), target: new THREE.Vector3(0.0, 4.7, 0) },
  1: { pos: new THREE.Vector3(4.2, 3.6, 15.2), target: new THREE.Vector3(0.0, 1.35, 0) },
};

const appState = {
  floors: [],
  mascots: [],
  states: {},
  events: [],
  models: [],
  avatars: [],
  inventory: null,
  videoAvailable: false,
  selectedMascotId: null,
  selectedFloor: 'all',
  invTab: 'all',
};

const mascotActors = new Map();
const monitorScreens = new Map(); // mascotId -> MeshStandardMaterial
const floatingLabelEls = new Map();
const floorBadgeEls = new Map();
let elevatorCar = null;
let rooftopStar = null;

// Three.js scene setup
const canvas = document.getElementById('scene-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b1222);
scene.fog = new THREE.FogExp2(0x0b1222, 0.015);

const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.5, 120);
camera.position.copy(CAMERA_PRESETS.all.pos);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 6;
controls.maxDistance = 38;
controls.maxPolarAngle = Math.PI * 0.485;
controls.target.copy(CAMERA_PRESETS.all.target);

let camGoalPos = null;
let camGoalTarget = null;
controls.addEventListener('start', () => {
  camGoalPos = null;
  camGoalTarget = null;
});

// Lighting
const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 1.05);
scene.add(hemi);

const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.65);
keyLight.position.set(16, 26, 18);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(512, 512);
keyLight.shadow.camera.near = 4;
keyLight.shadow.camera.far = 65;
keyLight.shadow.camera.left = -16;
keyLight.shadow.camera.right = 16;
keyLight.shadow.camera.top = 20;
keyLight.shadow.camera.bottom = -6;
keyLight.shadow.bias = -0.0005;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.65);
rimLight.position.set(-14, 14, -12);
scene.add(rimLight);

function floorBaseY(floorNum) {
  return (floorNum - 1) * FLOOR_H + 0.35;
}

function makeMat(color, rough = 0.6, metal = 0.08, emissive = 0x000000, ei = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, emissive, emissiveIntensity: ei });
}

function box(parent, w, h, d, mat, x, y, z, shadow = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = shadow;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function createSignTexture(text, bg = '#0f172a', fg = '#67e8f9', border = '#22d3ee') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = border;
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, c.width - 12, c.height - 12);
  ctx.fillStyle = fg;
  let fontSize = 52;
  ctx.font = `800 ${fontSize}px "Segoe UI", system-ui, sans-serif`;
  const maxTextW = c.width - 44;
  while (ctx.measureText(text).width > maxTextW && fontSize > 20) {
    fontSize -= 2;
    ctx.font = `800 ${fontSize}px "Segoe UI", system-ui, sans-serif`;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, c.width / 2, c.height / 2 + 2, maxTextW);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildUrbanBase() {
  // Ground plaza
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(30, 64),
    makeMat(0x0f172a, 0.9, 0.05)
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  ground.receiveShadow = true;
  scene.add(ground);

  // Subtle architectural grid
  const grid = new THREE.GridHelper(44, 44, 0x1e293b, 0x131d33);
  grid.position.y = 0.0;
  scene.add(grid);

  // Elevated building plinth
  box(scene, BLDG_W + 2.6, 0.35, BLDG_D + 2.4, makeMat(0x1e293b, 0.72, 0.2), -0.35, 0.175, 0);
  // Sidewalk LED strip
  box(scene, BLDG_W + 2.65, 0.06, 0.08, makeMat(0x22d3ee, 0.2, 0.3, 0x06b6d4, 0.9), -0.35, 0.33, (BLDG_D + 2.4) / 2, false);

  // Stylized planter trees on plaza corners
  const potMat = makeMat(0x334155, 0.7);
  const leafMat = makeMat(0x10b981, 0.62);
  [[-7.6, 4.1], [7.2, 4.1], [-7.6, -4.1]].forEach(([x, z]) => {
    box(scene, 0.9, 0.5, 0.9, potMat, x, 0.25, z);
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 0), leafMat);
    crown.position.set(x, 1.05, z);
    crown.castShadow = true;
    scene.add(crown);
  });
}

function addDeskStation(parent, pos, mascotId, accentHex) {
  const deskGroup = new THREE.Group();
  deskGroup.position.copy(pos);
  parent.add(deskGroup);

  const wood = makeMat(0x8b6748, 0.55);
  const metal = makeMat(0x1f2937, 0.4, 0.6);
  const screenMat = makeMat(0x0ea5e9, 0.2, 0.2, new THREE.Color(accentHex), 0.75);
  monitorScreens.set(mascotId, screenMat);

  // Desk top & legs
  box(deskGroup, 1.55, 0.08, 0.72, wood, 0, 0.66, -0.48);
  box(deskGroup, 0.08, 0.64, 0.62, metal, -0.7, 0.32, -0.48);
  box(deskGroup, 0.08, 0.64, 0.62, metal, 0.7, 0.32, -0.48);
  // Dual monitor stand & glowing screens
  box(deskGroup, 0.14, 0.22, 0.12, metal, 0, 0.79, -0.68);
  box(deskGroup, 0.68, 0.4, 0.05, metal, -0.2, 0.98, -0.66);
  box(deskGroup, 0.62, 0.33, 0.02, screenMat, -0.2, 0.98, -0.63, false);
  box(deskGroup, 0.52, 0.32, 0.05, metal, 0.42, 0.94, -0.62);
  box(deskGroup, 0.46, 0.25, 0.02, screenMat, 0.42, 0.94, -0.59, false);
  // Keyboard
  box(deskGroup, 0.5, 0.025, 0.18, makeMat(0x334155, 0.4), 0, 0.71, -0.35, false);
  // Chair behind desk
  box(deskGroup, 0.42, 0.08, 0.42, makeMat(0x1e293b, 0.6), 0, 0.34, 0.06);
  box(deskGroup, 0.42, 0.38, 0.08, makeMat(0x334155, 0.6), 0, 0.54, 0.26);
}

function addLoungeArea(parent, accentHex) {
  const rug = makeMat(0x1e293b, 0.9);
  const sofa = makeMat(0x3b4863, 0.85);
  const cushion = makeMat(accentHex, 0.75);
  const table = makeMat(0x7c5338, 0.52);
  const mug = makeMat(0xf8fafc, 0.28);

  // Cozy carpet
  box(parent, 3.6, 0.03, 3.2, rug, 1.4, 0.02, 0.65, false);
  // L-shaped sofa
  box(parent, 2.2, 0.36, 0.78, sofa, 1.25, 0.2, -0.95);
  box(parent, 2.2, 0.55, 0.22, sofa, 1.25, 0.56, -1.26);
  box(parent, 0.78, 0.36, 1.65, sofa, 2.85, 0.2, 0.55);
  box(parent, 0.22, 0.55, 1.65, sofa, 3.16, 0.56, 0.55);
  // Accent pillows
  box(parent, 0.34, 0.26, 0.14, cushion, 0.55, 0.5, -1.04);
  box(parent, 0.34, 0.26, 0.14, cushion, 1.95, 0.5, -1.04);
  // Coffee table & cups
  box(parent, 1.05, 0.28, 0.72, table, 1.4, 0.16, 0.65);
  const cup1 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.12, 10), mug);
  cup1.position.set(1.22, 0.36, 0.62);
  parent.add(cup1);
  const cup2 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.12, 10), mug);
  cup2.position.set(1.56, 0.36, 0.72);
  parent.add(cup2);

  // Indoor plant
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.38, 12), makeMat(0xc2410c, 0.7));
  pot.position.set(-0.35, 0.2, -2.5);
  parent.add(pot);
  const bush = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), makeMat(0x22c55e, 0.65));
  bush.position.set(-0.35, 0.62, -2.5);
  bush.castShadow = true;
  parent.add(bush);
}

function addDoneTerrace(parent, floorNum) {
  const deck = makeMat(0x6d4c32, 0.65);
  const gold = makeMat(0xf5b942, 0.22, 0.78, 0xd97706, 0.35);
  const rail = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.22, roughness: 0.1 });

  box(parent, 3.0, 0.06, 6.2, deck, 5.1, 0.03, 0.2, false);
  // Subtle glow strip marking Done Zone
  box(parent, 0.08, 0.06, 6.2, makeMat(0x38bdf8, 0.2, 0.2, 0x0ea5e9, 0.8), 3.6, 0.04, 0.2, false);
  // Glass railing on outer right edge
  box(parent, 0.08, 0.75, 6.2, rail, 6.55, 0.42, 0.2, false);
  // Trophy pedestal
  box(parent, 0.45, 0.65, 0.45, makeMat(0x1e293b, 0.4, 0.5), 5.95, 0.35, -2.15);
  const trophy = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), gold);
  trophy.position.set(5.95, 0.98, -2.15);
  parent.add(trophy);

  // Small floor marker light
  const pLight = new THREE.PointLight(floorNum % 2 === 0 ? 0x38bdf8 : 0xf5b942, 1.2, 6);
  pLight.position.set(4.8, 2.3, 0.2);
  parent.add(pLight);
}

function buildFloor(floorMeta) {
  const y = floorBaseY(floorMeta.floor);
  const group = new THREE.Group();
  group.position.y = y;
  group.userData = { floor: floorMeta.floor };
  scene.add(group);

  const slabMat = makeMat(floorMeta.floorColor, 0.68, 0.12);
  const wallMat = makeMat(floorMeta.wallColor, 0.74, 0.1);
  const ledMat = makeMat(floorMeta.accent, 0.25, 0.2, new THREE.Color(floorMeta.accent), 0.9);
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.16, roughness: 0.08, metalness: 0.1 });

  // Main slab
  box(group, BLDG_W, 0.22, BLDG_D, slabMat, 0, -0.11, 0);
  // Colored floor LED trim along front slab edge
  box(group, BLDG_W, 0.08, 0.1, ledMat, 0, -0.08, BLDG_D / 2 + 0.02, false);
  // Back wall
  box(group, BLDG_W, FLOOR_H - 0.22, 0.22, wallMat, 0, (FLOOR_H - 0.22) / 2, -BLDG_D / 2 + 0.11);
  // Panoramic back window panel (left side, behind desks)
  box(group, 5.4, 1.45, 0.08, makeMat(0x162447, 0.2, 0.4, 0x38bdf8, 0.18), -3.2, 1.85, -BLDG_D / 2 + 0.24, false);
  // Left wall
  box(group, 0.22, FLOOR_H - 0.22, BLDG_D, wallMat, -BLDG_W / 2 + 0.11, (FLOOR_H - 0.22) / 2, 0);
  // Architectural support pillar on outer left corner only (keeps cutaway sofa unobstructed)
  box(group, 0.28, FLOOR_H - 0.22, 0.28, makeMat(0x334155, 0.4, 0.45), -BLDG_W / 2 + 0.14, (FLOOR_H - 0.22) / 2, BLDG_D / 2 - 0.14);
  // Cutaway front glass railing
  box(group, BLDG_W - 0.5, 0.52, 0.06, glassMat, 0, 0.26, BLDG_D / 2 - 0.08, false);
  // Ceiling edge beam
  box(group, BLDG_W, 0.12, 0.18, makeMat(0x1e293b, 0.5, 0.3), 0, FLOOR_H - 0.26, BLDG_D / 2 - 0.09, false);

  // Clear floor sign on right back wall (no overlap with window or pillars)
  const signTex = createSignTexture(`${floorMeta.floor}º • ${floorMeta.name.toUpperCase()}`, '#0d1526', '#f8fafc', floorMeta.accent);
  const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 0.8), new THREE.MeshBasicMaterial({ map: signTex }));
  signMesh.position.set(2.9, 2.35, -BLDG_D / 2 + 0.27);
  group.add(signMesh);

  // Soft interior warm light
  const interiorLight = new THREE.PointLight(0xfff1d6, 2.1, 13, 1.5);
  interiorLight.position.set(-1.5, 2.6, 0.6);
  group.add(interiorLight);

  // Zone 1: Work Desks for mascots on this floor
  const floorMascots = appState.mascots.filter((m) => m.floor === floorMeta.floor);
  floorMascots.forEach((m) => {
    const slot = DESK_SLOTS[m.deskIndex % DESK_SLOTS.length];
    addDeskStation(group, slot, m.id, floorMeta.accent);
  });

  // Zone 2: Lounge sofa / coffee area
  addLoungeArea(group, floorMeta.accent);

  // Zone 3: Completed / Balcony terrace
  addDoneTerrace(group, floorMeta.floor);

  // Floating floor badge element
  const badge = document.createElement('div');
  badge.className = 'f-label';
  badge.style.color = floorMeta.accent;
  badge.style.borderColor = floorMeta.accent;
  badge.textContent = `${floorMeta.floor}º ${floorMeta.name}`;
  document.getElementById('labels-layer').appendChild(badge);
  floorBadgeEls.set(floorMeta.floor, { el: badge, worldPos: new THREE.Vector3(-BLDG_W / 2 - 0.35, y + 1.4, BLDG_D / 2) });
}

function buildElevatorAndRoof() {
  const shaftX = -BLDG_W / 2 - 1.05;
  const totalH = FLOOR_H * 4;
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.16, roughness: 0.08 });
  const frame = makeMat(0x1e293b, 0.4, 0.6);

  // Glass shaft
  box(scene, 1.55, totalH + 0.3, 1.65, glass, shaftX, totalH / 2 + 0.35, -0.4, false);
  [-0.75, 0.75].forEach((ox) => {
    [-0.8, 0.8].forEach((oz) => {
      box(scene, 0.1, totalH + 0.4, 0.1, frame, shaftX + ox, totalH / 2 + 0.35, -0.4 + oz, false);
    });
  });

  // Animated elevator car
  elevatorCar = new THREE.Group();
  elevatorCar.position.set(shaftX, floorBaseY(1) + 1.1, -0.4);
  box(elevatorCar, 1.25, 1.75, 1.35, makeMat(0x0ea5e9, 0.25, 0.3, 0x22d3ee, 0.65), 0, 0, 0, false);
  box(elevatorCar, 1.3, 0.15, 1.4, makeMat(0xf8fafc, 0.2, 0.2, 0xffffff, 0.8), 0, 0.88, 0, false);
  scene.add(elevatorCar);

  // Roof deck
  const roofY = floorBaseY(4) + FLOOR_H - 0.2;
  box(scene, BLDG_W + 0.4, 0.32, BLDG_D + 0.35, makeMat(0x111827, 0.6, 0.25), 0, roofY + 0.16, 0);
  box(scene, BLDG_W + 0.45, 0.09, 0.1, makeMat(0x22d3ee, 0.2, 0.3, 0x06b6d4, 1.1), 0, roofY + 0.32, BLDG_D / 2 + 0.18, false);

  // Rooftop giant brand sign: J.BRITO HQ
  const logoTex = createSignTexture('J.BRITO HQ', '#070c17', '#67e8f9', '#a855f7');
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 1.35, 0.26),
    [
      makeMat(0x1e293b), makeMat(0x1e293b), makeMat(0x1e293b), makeMat(0x1e293b),
      new THREE.MeshBasicMaterial({ map: logoTex }),
      makeMat(0x1e293b),
    ]
  );
  signBoard.position.set(-1.4, roofY + 1.35, BLDG_D / 2 - 0.8);
  scene.add(signBoard);
  box(scene, 0.16, 0.65, 0.16, frame, -3.5, roofY + 0.55, BLDG_D / 2 - 0.8);
  box(scene, 0.16, 0.65, 0.16, frame, 0.7, roofY + 0.55, BLDG_D / 2 - 0.8);

  // Solar panels
  const solarMat = makeMat(0x1d4ed8, 0.25, 0.75, 0x1e3a8a, 0.25);
  [2.5, 4.3].forEach((px) => {
    const p = box(scene, 1.5, 0.08, 2.2, solarMat, px, roofY + 0.62, -1.3);
    p.rotation.x = 0.28;
  });

  // Glowing star/antenna on roof
  box(scene, 0.1, 2.2, 0.1, frame, 5.2, roofY + 1.3, 1.4);
  rooftopStar = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.28, 0),
    makeMat(0x22d3ee, 0.15, 0.4, 0x22d3ee, 1.4)
  );
  rooftopStar.position.set(5.2, roofY + 2.55, 1.4);
  scene.add(rooftopStar);
}

function targetPositionFor(mascot, status, wanderPhase = 0) {
  const y = floorBaseY(mascot.floor);
  if (status === 'working') {
    const d = DESK_SLOTS[mascot.deskIndex % DESK_SLOTS.length];
    return { pos: new THREE.Vector3(d.x, y, d.z + 0.08), faceZ: -1, faceX: d.x };
  }
  if (status === 'waiting') {
    const l = LOUNGE_SLOTS[mascot.loungeIndex % LOUNGE_SLOTS.length];
    return { pos: new THREE.Vector3(l.x, y, l.z), faceZ: 0.65, faceX: 1.4 };
  }
  const dn = DONE_SLOTS[mascot.doneIndex % DONE_SLOTS.length];
  const wx = dn.x + Math.sin(wanderPhase) * 0.48;
  const wz = dn.z + Math.cos(wanderPhase * 0.8) * 0.52;
  return { pos: new THREE.Vector3(wx, y, wz), faceZ: 2.5, faceX: wx };
}

function spawnMascots() {
  const labelsLayer = document.getElementById('labels-layer');
  const modelSet = new Set(appState.models.map((f) => f.toLowerCase().replace(/\.glb$/i, '')));

  appState.mascots.forEach((m, idx) => {
    const rig = createMascotRig(m, modelSet.has(m.id.toLowerCase()));
    const st = appState.states[m.id] || { status: 'waiting', task: 'Aguardando' };
    const tgt = targetPositionFor(m, st.status);
    rig.root.position.copy(tgt.pos);
    scene.add(rig.root);

    mascotActors.set(m.id, {
      meta: m,
      rig,
      seed: idx,
      wanderPhase: idx * 1.3,
      currentPos: tgt.pos.clone(),
      isMoving: false,
    });

    const lbl = document.createElement('div');
    lbl.className = 'm-label';
    const dot = document.createElement('span');
    dot.className = `st-dot ${st.status}`;
    const txt = document.createElement('span');
    txt.textContent = m.animal;
    lbl.appendChild(dot);
    lbl.appendChild(txt);
    labelsLayer.appendChild(lbl);
    floatingLabelEls.set(m.id, { el: lbl, dot, txt });
  });
}

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.add('hidden'), 2800);
}

function updateCountsAndFeed(latestEvent = null) {
  let w = 0, wait = 0, d = 0;
  for (const m of appState.mascots) {
    const st = appState.states[m.id]?.status || 'waiting';
    if (st === 'working') w++;
    else if (st === 'waiting') wait++;
    else d++;
    const mon = monitorScreens.get(m.id);
    if (mon) mon.emissiveIntensity = st === 'working' ? 1.15 : 0.14;
    const lbl = floatingLabelEls.get(m.id);
    if (lbl) lbl.dot.className = `st-dot ${st}`;
  }
  document.getElementById('status-counts').textContent = `${w} mesa · ${wait} sofá · ${d} concl.`;

  if (latestEvent) {
    const m = appState.mascots.find((x) => x.id === latestEvent.mascotId);
    const name = m ? m.animal : latestEvent.mascotId;
    document.getElementById('feed-latest').textContent = `[${latestEvent.eventName}] ${name}: ${latestEvent.detail}`;
  } else if (appState.events.length > 0) {
    const ev = appState.events[0];
    const m = appState.mascots.find((x) => x.id === ev.mascotId);
    document.getElementById('feed-latest').textContent = `[${ev.eventName}] ${m ? m.animal : ev.mascotId}: ${ev.detail}`;
  }

  if (appState.selectedMascotId) renderInspector(appState.selectedMascotId);
}

function flyToPreset(key) {
  const preset = CAMERA_PRESETS[key] || CAMERA_PRESETS.all;
  camGoalPos = preset.pos.clone();
  camGoalTarget = preset.target.clone();
  appState.selectedFloor = key;
  document.querySelectorAll('.floor-nav .pill').forEach((btn) => {
    btn.classList.toggle('active', String(btn.dataset.floor) === String(key));
  });
}

function clearEl(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
}

function statusLabel(st) {
  if (st === 'working') return 'Trabalhando na Mesa';
  if (st === 'waiting') return 'Esperando no Sofá';
  return 'Concluído (Varanda)';
}

function renderInspector(mascotId) {
  const m = appState.mascots.find((x) => x.id === mascotId);
  if (!m) return;
  const st = appState.states[mascotId] || { status: 'waiting', task: 'Aguardando tarefa', lastTool: '-' };
  const panel = document.getElementById('inspector');
  const body = document.getElementById('inspector-body');
  panel.classList.remove('hidden');
  clearEl(body);

  const head = document.createElement('div');
  head.className = 'ins-head';

  const hasAvatar = appState.avatars.some((f) => f.toLowerCase().startsWith(`${m.id.toLowerCase()}.`));
  if (hasAvatar) {
    const img = document.createElement('img');
    img.className = 'ins-avatar';
    img.src = `./avatars/${m.id}.jpg`;
    img.alt = m.name;
    head.appendChild(img);
  } else {
    const badge = document.createElement('div');
    badge.className = 'ins-badge';
    badge.style.background = `linear-gradient(135deg, ${m.color}, ${m.accent})`;
    badge.textContent = m.animal.slice(0, 2).toUpperCase();
    head.appendChild(badge);
  }

  const info = document.createElement('div');
  const nm = document.createElement('h3');
  nm.className = 'ins-name';
  nm.textContent = m.name;
  const rl = document.createElement('div');
  rl.className = 'ins-role';
  rl.textContent = `${m.floor}º Andar • ${m.role}`;
  const chip = document.createElement('div');
  chip.className = `ins-chip ${st.status}`;
  chip.textContent = statusLabel(st.status);
  info.appendChild(nm);
  info.appendChild(rl);
  info.appendChild(chip);
  head.appendChild(info);
  body.appendChild(head);

  // Task & Hook live data
  const sTask = document.createElement('div');
  sTask.className = 'ins-section';
  const hTask = document.createElement('h4');
  hTask.textContent = 'Atividade em Tempo Real (Hook / Aux)';
  const pTask = document.createElement('p');
  pTask.className = 'ins-text';
  pTask.textContent = st.task || 'Aguardando tarefa';
  const pTool = document.createElement('p');
  pTool.className = 'ins-role';
  pTool.style.marginTop = '4px';
  pTool.textContent = `Ferramenta: ${st.lastTool || '-'} · Agente base: ${m.agentId}`;
  sTask.appendChild(hTask);
  sTask.appendChild(pTask);
  sTask.appendChild(pTool);
  body.appendChild(sTask);

  // Manual status controls
  const sCtrl = document.createElement('div');
  sCtrl.className = 'ins-section';
  const hCtrl = document.createElement('h4');
  hCtrl.textContent = 'Mover Mascote Agora';
  const btns = document.createElement('div');
  btns.className = 'ins-status-btns';
  [
    ['working', '💻 Mesa'],
    ['waiting', '☕ Sofá'],
    ['done', '✅ Concl.'],
  ].forEach(([val, lbl]) => {
    const b = document.createElement('button');
    b.className = `ins-st-btn ${val} ${st.status === val ? 'active' : ''}`;
    b.textContent = lbl;
    b.addEventListener('click', () => postStatus({ id: m.id, status: val }));
    btns.appendChild(b);
  });
  sCtrl.appendChild(hCtrl);
  sCtrl.appendChild(btns);
  body.appendChild(sCtrl);

  // Bio
  const sBio = document.createElement('div');
  sBio.className = 'ins-section';
  const hBio = document.createElement('h4');
  hBio.textContent = 'Função na Empresa';
  const pBio = document.createElement('p');
  pBio.className = 'ins-text';
  pBio.textContent = m.bio;
  sBio.appendChild(hBio);
  sBio.appendChild(pBio);
  body.appendChild(sBio);

  // Embedded Vox Pro video on 3rd floor
  if (m.floor === 3 && appState.videoAvailable) {
    const sVid = document.createElement('div');
    sVid.className = 'ins-section';
    const hVid = document.createElement('h4');
    hVid.textContent = 'Último Vídeo Renderizado (Remotion Vox)';
    const video = document.createElement('video');
    video.className = 'video-box';
    video.src = 'http://127.0.0.1:8896/media/video_vox_pro_01.mp4';
    video.controls = true;
    video.preload = 'metadata';
    sVid.appendChild(hVid);
    sVid.appendChild(video);
    body.appendChild(sVid);
  }

  // Real agents & skills assigned to this floor
  if (appState.inventory?.byFloor?.[m.floor]) {
    const flInv = appState.inventory.byFloor[m.floor];
    const sInv = document.createElement('div');
    sInv.className = 'ins-section';
    const hInv = document.createElement('h4');
    hInv.textContent = `${m.floor}º Andar — ${flInv.agents.length} Agentes & ${flInv.skills.length} Skills`;
    const cloud = document.createElement('div');
    cloud.className = 'tag-cloud';
    flInv.agents.slice(0, 12).forEach((a) => {
      const t = document.createElement('span');
      t.className = 'mini-tag';
      t.textContent = a.name;
      cloud.appendChild(t);
    });
    flInv.skills.slice(0, 8).forEach((sk) => {
      const t = document.createElement('span');
      t.className = 'mini-tag skill';
      t.textContent = sk.name;
      cloud.appendChild(t);
    });
    sInv.appendChild(hInv);
    sInv.appendChild(cloud);
    body.appendChild(sInv);
  }

  // Recent events for this mascot
  const mEvents = appState.events.filter((e) => e.mascotId === m.id).slice(0, 5);
  if (mEvents.length > 0) {
    const sEv = document.createElement('div');
    sEv.className = 'ins-section';
    const hEv = document.createElement('h4');
    hEv.textContent = 'Histórico Recente de Hooks';
    sEv.appendChild(hEv);
    mEvents.forEach((ev) => {
      const item = document.createElement('div');
      item.className = 'ev-item';
      item.textContent = `${ev.eventName}: ${ev.detail}`;
      sEv.appendChild(item);
    });
    body.appendChild(sEv);
  }
}

function renderInventoryDrawer() {
  if (!appState.inventory) return;
  const { counts, claudeAgents, opencodeAgents, skills } = appState.inventory;
  document.getElementById('inv-summary').textContent = `${counts.claudeAgents} Claude · ${counts.opencodeAgents} OpenCode · ${counts.skills} Skills`;
  document.getElementById('btn-inventory').textContent = `Catálogo (${counts.totalAgents} / ${counts.skills})`;

  const q = document.getElementById('inv-search').value.trim().toLowerCase();
  let items = [];
  if (appState.invTab === 'all') items = [...claudeAgents, ...opencodeAgents, ...skills];
  else if (appState.invTab === 'claude') items = claudeAgents;
  else if (appState.invTab === 'opencode') items = opencodeAgents;
  else items = skills;

  if (q) items = items.filter((i) => i.name.toLowerCase().includes(q));

  const list = document.getElementById('inv-list');
  clearEl(list);
  items.slice(0, 200).forEach((item) => {
    const row = document.createElement('div');
    row.className = 'inv-row';
    const nm = document.createElement('span');
    nm.textContent = item.name;
    const meta = document.createElement('span');
    meta.className = 'inv-row-meta';
    meta.textContent = `${item.floor}º · ${item.source}`;
    row.appendChild(nm);
    row.appendChild(meta);
    list.appendChild(row);
  });
}

let localLive = false;
let onlineDemoTimer = null;

function applyLocalStatus(payload) {
  if (payload.action === 'demo-cycle') {
    if (onlineDemoTimer) clearInterval(onlineDemoTimer);
    const steps = [
      ['coruja', 'working', 'Aprovando roteiro da novelinha Ep. 1'],
      ['raposa', 'working', 'Pesquisando tendências do TikTok'],
      ['camaleao', 'working', 'Gerando cenas 3D Pixar 9:16'],
      ['polvo', 'working', 'Mixando vozes PT-BR e trilha'],
      ['aranha', 'working', 'Mantendo automações em Python'],
      ['peixe', 'working', 'Simulando retenção com MiroFish'],
      ['raposa', 'waiting', 'No sofá aguardando nova pauta'],
      ['camaleao', 'done', 'Cenas 3D entregues sem texto'],
      ['polvo', 'done', 'Episódio 1 pronto para o TikTok'],
      ['coruja', 'done', 'Ciclo concluído com sucesso'],
    ];
    let i = 0;
    onlineDemoTimer = setInterval(() => {
      if (i >= steps.length) {
        clearInterval(onlineDemoTimer);
        onlineDemoTimer = null;
        return;
      }
      const [id, status, detail] = steps[i++];
      if (appState.states[id]) {
        appState.states[id].status = status;
        appState.states[id].task = detail;
        appState.states[id].lastTool = 'Fluxo Online';
      }
      const evt = { eventName: 'Fluxo', mascotId: id, status, detail };
      appState.events.unshift(evt);
      if (appState.events.length > 40) appState.events.length = 40;
      updateCountsAndFeed(evt);
    }, 1050);
    return;
  }
  if (payload.action === 'all' && payload.status) {
    if (onlineDemoTimer) { clearInterval(onlineDemoTimer); onlineDemoTimer = null; }
    const label = payload.status === 'working' ? 'Trabalhando na estação' : payload.status === 'waiting' ? 'Conversando no sofá / café' : 'Concluído — curtindo a varanda';
    for (const m of appState.mascots) {
      if (appState.states[m.id]) {
        appState.states[m.id].status = payload.status;
        appState.states[m.id].task = label;
      }
    }
    const evt = { eventName: 'Controle', mascotId: 'coruja', status: payload.status, detail: label };
    appState.events.unshift(evt);
    updateCountsAndFeed(evt);
    return;
  }
  if (payload.id && payload.status && appState.states[payload.id]) {
    const label = payload.status === 'working' ? 'Trabalhando na estação' : payload.status === 'waiting' ? 'No sofá aguardando equipe' : 'Entrega concluída';
    appState.states[payload.id].status = payload.status;
    appState.states[payload.id].task = label;
    const evt = { eventName: 'Manual', mascotId: payload.id, status: payload.status, detail: label };
    appState.events.unshift(evt);
    updateCountsAndFeed(evt);
  }
}

async function postStatus(payload) {
  applyLocalStatus(payload);
  if (localLive) {
    try {
      await fetch('http://127.0.0.1:8896/api/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } catch { /* fallback already applied */ }
  }
}

// Raycaster click to inspect mascot
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = { x: 0, y: 0 };

renderer.domElement.addEventListener('pointerdown', (e) => {
  downPos = { x: e.clientX, y: e.clientY };
});

renderer.domElement.addEventListener('pointerup', (e) => {
  if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  const targets = [];
  for (const actor of mascotActors.values()) targets.push(...actor.rig.root.children);
  const hits = raycaster.intersectObjects(targets, true);
  for (const h of hits) {
    let cur = h.object;
    while (cur && !cur.userData?.mascotId) cur = cur.parent;
    if (cur?.userData?.mascotId) {
      const id = cur.userData.mascotId;
      appState.selectedMascotId = id;
      renderInspector(id);
      const actor = mascotActors.get(id);
      if (actor) {
        const p = actor.currentPos;
        camGoalTarget = new THREE.Vector3(p.x, p.y + 0.6, p.z);
        camGoalPos = new THREE.Vector3(p.x + 4.2, p.y + 2.8, p.z + 5.6);
      }
      return;
    }
  }
});

// UI Wiring
document.querySelectorAll('.floor-nav .pill').forEach((btn) => {
  btn.addEventListener('click', () => flyToPreset(btn.dataset.floor));
});
document.getElementById('inspector-close').addEventListener('click', () => {
  appState.selectedMascotId = null;
  document.getElementById('inspector').classList.add('hidden');
});
document.getElementById('btn-inventory').addEventListener('click', () => {
  document.getElementById('inventory-drawer').classList.toggle('hidden');
  renderInventoryDrawer();
});
document.getElementById('inv-close').addEventListener('click', () => {
  document.getElementById('inventory-drawer').classList.add('hidden');
});
document.querySelectorAll('.inv-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    appState.invTab = btn.dataset.tab;
    document.querySelectorAll('.inv-tab').forEach((b) => b.classList.toggle('active', b === btn));
    renderInventoryDrawer();
  });
});
document.getElementById('inv-search').addEventListener('input', renderInventoryDrawer);

document.getElementById('btn-demo').addEventListener('click', () => {
  postStatus({ action: 'demo-cycle' });
  showToast('Simulando fluxo real entre os 4 andares...');
});
document.getElementById('btn-all-work').addEventListener('click', () => postStatus({ action: 'all', status: 'working' }));
document.getElementById('btn-all-wait').addEventListener('click', () => postStatus({ action: 'all', status: 'waiting' }));
document.getElementById('btn-all-done').addEventListener('click', () => postStatus({ action: 'all', status: 'done' }));

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Live SSE connection to Claude Code Hooks ("Aux")
function connectSSE() {
  const dot = document.getElementById('sse-dot');
  const txt = document.getElementById('sse-text');
  dot.classList.remove('offline');
  txt.textContent = 'Modo Online Leve (0 RAM local)';
  // Auto-detect optional local Claude Code Hook bridge without console spam when running offline
  if (location.hostname === '127.0.0.1' || location.hostname === 'localhost') {
    const es = new EventSource('http://127.0.0.1:8896/api/events');
    es.addEventListener('init', (ev) => {
      localLive = true;
      const data = JSON.parse(ev.data);
      appState.states = data.states || appState.states;
      appState.events = data.events || [];
      txt.textContent = 'Hooks ao vivo (SSE local conectado)';
      updateCountsAndFeed();
    });
    es.addEventListener('state', (ev) => {
      const data = JSON.parse(ev.data);
      if (data.states) appState.states = data.states;
      if (data.event) appState.events.unshift(data.event);
      updateCountsAndFeed(data.event || null);
    });
    es.onerror = () => {
      localLive = false;
      es.close();
      txt.textContent = 'Modo Online Leve (0 RAM local)';
    };
  }
}

// Animation loop
const clock = new THREE.Clock();
const tmpProj = new THREE.Vector3();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  if (camGoalPos && camGoalTarget) {
    camera.position.lerp(camGoalPos, 1 - Math.exp(-dt * 4.5));
    controls.target.lerp(camGoalTarget, 1 - Math.exp(-dt * 4.5));
    if (camera.position.distanceTo(camGoalPos) < 0.08 && controls.target.distanceTo(camGoalTarget) < 0.08) {
      camGoalPos = null;
      camGoalTarget = null;
    }
  }
  controls.update();

  // Glass elevator smooth travel
  if (elevatorCar) {
    const travel = (Math.sin(elapsed * 0.42) * 0.5 + 0.5) * (FLOOR_H * 3);
    elevatorCar.position.y = floorBaseY(1) + 1.05 + travel;
  }
  if (rooftopStar) {
    rooftopStar.rotation.y = elapsed * 1.4;
    rooftopStar.rotation.x = Math.sin(elapsed * 1.2) * 0.25;
  }

  // Mascots state-driven movement & floating labels
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  for (const actor of mascotActors.values()) {
    const st = appState.states[actor.meta.id]?.status || 'waiting';
    if (st === 'done') actor.wanderPhase += dt * 0.85;

    const tgt = targetPositionFor(actor.meta, st, actor.wanderPhase);
    const dx = tgt.pos.x - actor.currentPos.x;
    const dz = tgt.pos.z - actor.currentPos.z;
    const dist = Math.hypot(dx, dz);

    if (dist > 0.06) {
      const step = Math.min(dist, dt * 2.55);
      actor.currentPos.x += (dx / dist) * step;
      actor.currentPos.z += (dz / dist) * step;
      actor.currentPos.y = tgt.pos.y;
      actor.rig.root.position.copy(actor.currentPos);
      const targetYaw = Math.atan2(dx, dz);
      actor.rig.root.rotation.y += Math.sin(targetYaw - actor.rig.root.rotation.y) * Math.min(1, dt * 10);
      actor.isMoving = true;
    } else {
      actor.currentPos.copy(tgt.pos);
      actor.rig.root.position.copy(actor.currentPos);
      const lookYaw = st === 'working'
        ? Math.PI
        : st === 'waiting'
          ? Math.atan2(tgt.faceX - actor.currentPos.x, tgt.faceZ - actor.currentPos.z)
          : 0.2;
      actor.rig.root.rotation.y += Math.sin(lookYaw - actor.rig.root.rotation.y) * Math.min(1, dt * 6);
      actor.isMoving = false;
    }

    animateMascotRig(actor.rig, st, actor.isMoving, elapsed, actor.seed);

    const lbl = floatingLabelEls.get(actor.meta.id);
    if (lbl) {
      tmpProj.set(actor.currentPos.x, actor.currentPos.y + 1.38, actor.currentPos.z).project(camera);
      if (tmpProj.z < 1 && tmpProj.x > -1.05 && tmpProj.x < 1.05 && tmpProj.y > -1.05 && tmpProj.y < 1.05) {
        lbl.el.style.display = 'inline-flex';
        lbl.el.style.left = `${(tmpProj.x * 0.5 + 0.5) * vw}px`;
        lbl.el.style.top = `${(-tmpProj.y * 0.5 + 0.5) * vh}px`;
      } else {
        lbl.el.style.display = 'none';
      }
    }
  }

  for (const fb of floorBadgeEls.values()) {
    tmpProj.copy(fb.worldPos).project(camera);
    const px = (tmpProj.x * 0.5 + 0.5) * vw;
    const py = (-tmpProj.y * 0.5 + 0.5) * vh;
    if (tmpProj.z < 1 && px > 110 && py > 80 && py < vh - 76) {
      fb.el.style.display = 'block';
      fb.el.style.left = `${px}px`;
      fb.el.style.top = `${py}px`;
    } else {
      fb.el.style.display = 'none';
    }
  }

  renderer.render(scene, camera);
}

async function bootstrap() {
  const [stRes, invRes] = await Promise.all([fetch('./state.json'), fetch('./inventory.json')]);
  const stData = await stRes.json();
  appState.floors = stData.floors || [];
  appState.mascots = stData.mascots || [];
  appState.states = stData.states || {};
  appState.events = stData.events || [];
  appState.models = stData.models || [];
  appState.avatars = stData.avatars || [];
  appState.videoAvailable = Boolean(stData.videoAvailable);

  appState.inventory = await invRes.json();
  const c = appState.inventory.counts;
  document.getElementById('btn-inventory').textContent = `Catálogo (${c.totalAgents} / ${c.skills})`;

  buildUrbanBase();
  appState.floors.forEach(buildFloor);
  buildElevatorAndRoof();
  spawnMascots();
  updateCountsAndFeed();
  connectSSE();
  animate();
}

bootstrap().catch((err) => {
  console.error(err);
  showToast('Falha ao inicializar cena 3D');
});
