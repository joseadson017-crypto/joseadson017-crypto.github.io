import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const loader = new GLTFLoader();

function std(color, roughness = 0.42, metalness = 0.08, emissive = 0x000000, emissiveIntensity = 0) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive,
    emissiveIntensity,
  });
}

function addMesh(parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function addCuteEyes(parent, y, z, spread = 0.14, size = 0.068, pupilMat = null) {
  const whiteMat = std(0xf8fafc, 0.25, 0.05);
  const darkMat = pupilMat || std(0x0b1220, 0.12, 0.2);
  const glintMat = std(0xffffff, 0.1, 0, 0xffffff, 0.6);

  [-1, 1].forEach((side) => {
    addMesh(parent, new THREE.SphereGeometry(size, 14, 12), whiteMat, side * spread, y, z);
    addMesh(parent, new THREE.SphereGeometry(size * 0.56, 12, 10), darkMat, side * spread, y, z + size * 0.62);
    addMesh(parent, new THREE.SphereGeometry(size * 0.2, 8, 8), glintMat, side * spread + size * 0.18, y + size * 0.18, z + size * 0.96);
  });
}

function addGlasses(parent, y, z, spread = 0.15, color = 0xf5b942, radius = 0.095) {
  const rim = std(color, 0.25, 0.72, color, 0.18);
  [-1, 1].forEach((side) => {
    addMesh(parent, new THREE.TorusGeometry(radius, 0.016, 10, 20), rim, side * spread, y, z);
  });
  addMesh(parent, new THREE.BoxGeometry(spread * 0.75, 0.018, 0.018), rim, 0, y + 0.01, z);
}

function buildOwl(bodyRoot, parts) {
  const brown = std(0x8d5f38, 0.55);
  const belly = std(0xe7d2b5, 0.65);
  const beakMat = std(0xf59e0b, 0.35, 0.1);
  const wingMat = std(0x6b4426, 0.58);
  const tieMat = std(0xdc2626, 0.45);

  addMesh(bodyRoot, new THREE.SphereGeometry(0.4, 18, 16), brown, 0, 0.48, 0, 0, 0, 0, 0.95, 1.12, 0.88);
  addMesh(bodyRoot, new THREE.SphereGeometry(0.28, 16, 14), belly, 0, 0.4, 0.19, 0, 0, 0, 0.95, 1.05, 0.55);
  // Head tufts
  addMesh(bodyRoot, new THREE.ConeGeometry(0.09, 0.22, 8), brown, -0.22, 0.94, 0.02, 0, 0, 0.32);
  addMesh(bodyRoot, new THREE.ConeGeometry(0.09, 0.22, 8), brown, 0.22, 0.94, 0.02, 0, 0, -0.32);
  // Eyes & round gold Director glasses
  addCuteEyes(bodyRoot, 0.66, 0.29, 0.14, 0.082);
  addGlasses(bodyRoot, 0.66, 0.36, 0.14, 0xf5b942, 0.11);
  addMesh(bodyRoot, new THREE.ConeGeometry(0.06, 0.15, 8), beakMat, 0, 0.56, 0.39, Math.PI / 2);
  // Executive tie
  addMesh(bodyRoot, new THREE.BoxGeometry(0.08, 0.22, 0.04), tieMat, 0, 0.38, 0.34);
  // Wings
  parts.leftWing = addMesh(bodyRoot, new THREE.SphereGeometry(0.18, 12, 10), wingMat, -0.39, 0.48, 0, 0, 0, 0.25, 0.55, 1.45, 1.1);
  parts.rightWing = addMesh(bodyRoot, new THREE.SphereGeometry(0.18, 12, 10), wingMat, 0.39, 0.48, 0, 0, 0, -0.25, 0.55, 1.45, 1.1);
  // Feet
  addMesh(bodyRoot, new THREE.BoxGeometry(0.14, 0.07, 0.2), beakMat, -0.14, 0.04, 0.06);
  addMesh(bodyRoot, new THREE.BoxGeometry(0.14, 0.07, 0.2), beakMat, 0.14, 0.04, 0.06);
}

function buildFox(bodyRoot, parts) {
  const orange = std(0xe66c2c, 0.48);
  const cream = std(0xfef3e2, 0.6);
  const dark = std(0x1f2937, 0.45);

  addMesh(bodyRoot, new THREE.CapsuleGeometry(0.24, 0.28, 10, 16), orange, 0, 0.34, 0);
  addMesh(bodyRoot, new THREE.SphereGeometry(0.18, 14, 12), cream, 0, 0.32, 0.15, 0, 0, 0, 0.85, 0.9, 0.55);
  // Head & pointed snout
  const head = new THREE.Group();
  head.position.set(0, 0.72, 0.04);
  bodyRoot.add(head);
  parts.head = head;
  addMesh(head, new THREE.SphereGeometry(0.27, 16, 14), orange, 0, 0, 0, 0, 0, 0, 1.05, 0.92, 0.98);
  addMesh(head, new THREE.ConeGeometry(0.11, 0.22, 12), cream, 0, -0.04, 0.26, Math.PI / 2);
  addMesh(head, new THREE.SphereGeometry(0.042, 10, 8), dark, 0, -0.02, 0.36);
  addCuteEyes(head, 0.05, 0.21, 0.12, 0.058);
  // Ears
  addMesh(head, new THREE.ConeGeometry(0.095, 0.25, 8), orange, -0.17, 0.24, 0, 0, 0, 0.25);
  addMesh(head, new THREE.ConeGeometry(0.055, 0.14, 8), dark, -0.17, 0.22, 0.04, 0, 0, 0.25);
  addMesh(head, new THREE.ConeGeometry(0.095, 0.25, 8), orange, 0.17, 0.24, 0, 0, 0, -0.25);
  addMesh(head, new THREE.ConeGeometry(0.055, 0.14, 8), dark, 0.17, 0.22, 0.04, 0, 0, -0.25);
  // Fluffy tail
  const tail = new THREE.Group();
  tail.position.set(0, 0.24, -0.22);
  bodyRoot.add(tail);
  parts.tail = tail;
  addMesh(tail, new THREE.CapsuleGeometry(0.11, 0.28, 8, 12), orange, 0, 0.08, -0.2, 1.05, 0, 0);
  addMesh(tail, new THREE.SphereGeometry(0.115, 12, 10), cream, 0, 0.17, -0.37);
  // Legs
  addMesh(bodyRoot, new THREE.CylinderGeometry(0.055, 0.05, 0.2, 10), dark, -0.12, 0.1, 0.08);
  addMesh(bodyRoot, new THREE.CylinderGeometry(0.055, 0.05, 0.2, 10), dark, 0.12, 0.1, 0.08);
  addMesh(bodyRoot, new THREE.CylinderGeometry(0.055, 0.05, 0.2, 10), dark, -0.12, 0.1, -0.1);
  addMesh(bodyRoot, new THREE.CylinderGeometry(0.055, 0.05, 0.2, 10), dark, 0.12, 0.1, -0.1);
}

function buildEagle(bodyRoot, parts) {
  const body = std(0x523c2a, 0.5);
  const headMat = std(0xf8fafc, 0.48);
  const gold = std(0xf5b942, 0.32, 0.2);

  addMesh(bodyRoot, new THREE.CapsuleGeometry(0.26, 0.34, 10, 16), body, 0, 0.42, 0);
  addMesh(bodyRoot, new THREE.SphereGeometry(0.25, 16, 14), headMat, 0, 0.78, 0.04);
  addCuteEyes(bodyRoot, 0.8, 0.22, 0.12, 0.058);
  addMesh(bodyRoot, new THREE.ConeGeometry(0.075, 0.22, 8), gold, 0, 0.73, 0.31, Math.PI / 2 + 0.2);
  parts.leftWing = addMesh(bodyRoot, new THREE.BoxGeometry(0.42, 0.12, 0.26), body, -0.36, 0.54, -0.04, 0, 0, 0.35);
  parts.rightWing = addMesh(bodyRoot, new THREE.BoxGeometry(0.42, 0.12, 0.26), body, 0.36, 0.54, -0.04, 0, 0, -0.35);
  addMesh(bodyRoot, new THREE.BoxGeometry(0.14, 0.07, 0.22), gold, -0.12, 0.04, 0.05);
  addMesh(bodyRoot, new THREE.BoxGeometry(0.14, 0.07, 0.22), gold, 0.12, 0.04, 0.05);
}

function buildCat(bodyRoot, parts) {
  const fur = std(0x64748b, 0.5);
  const light = std(0xe2e8f0, 0.55);
  const nose = std(0xf472b6, 0.4);
  const collar = std(0xfbbf24, 0.35, 0.3);

  addMesh(bodyRoot, new THREE.CapsuleGeometry(0.24, 0.28, 10, 16), fur, 0, 0.34, 0);
  addMesh(bodyRoot, new THREE.SphereGeometry(0.16, 14, 12), light, 0, 0.32, 0.16, 0, 0, 0, 0.9, 0.9, 0.5);
  addMesh(bodyRoot, new THREE.TorusGeometry(0.19, 0.032, 10, 20), collar, 0, 0.52, 0.02, Math.PI / 2);
  const head = new THREE.Group();
  head.position.set(0, 0.72, 0.04);
  bodyRoot.add(head);
  parts.head = head;
  addMesh(head, new THREE.SphereGeometry(0.26, 16, 14), fur, 0, 0, 0);
  addMesh(head, new THREE.ConeGeometry(0.085, 0.2, 6), fur, -0.16, 0.22, 0, 0, 0, 0.22);
  addMesh(head, new THREE.ConeGeometry(0.085, 0.2, 6), fur, 0.16, 0.22, 0, 0, 0, -0.22);
  addCuteEyes(head, 0.03, 0.2, 0.11, 0.062);
  addMesh(head, new THREE.SphereGeometry(0.038, 10, 8), nose, 0, -0.05, 0.25);
  const tail = new THREE.Group();
  tail.position.set(0, 0.22, -0.22);
  bodyRoot.add(tail);
  parts.tail = tail;
  addMesh(tail, new THREE.CapsuleGeometry(0.05, 0.38, 8, 12), fur, 0, 0.22, -0.14, 0.45, 0, 0);
  addMesh(bodyRoot, new THREE.CylinderGeometry(0.06, 0.055, 0.2, 10), light, -0.11, 0.1, 0.08);
  addMesh(bodyRoot, new THREE.CylinderGeometry(0.06, 0.055, 0.2, 10), light, 0.11, 0.1, 0.08);
}

function buildChameleon(bodyRoot, parts) {
  const skin = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    roughness: 0.32,
    metalness: 0.12,
    emissive: 0x059669,
    emissiveIntensity: 0.15,
  });
  parts.colorShiftMat = skin;
  const ridge = std(0x34d399, 0.35);
  const gold = std(0xfacc15, 0.28, 0.35);

  // Curved plump body
  addMesh(bodyRoot, new THREE.SphereGeometry(0.32, 18, 16), skin, 0, 0.36, -0.02, 0, 0, 0, 0.85, 0.9, 1.32);
  // Dorsal crest spikes
  for (let i = 0; i < 5; i++) {
    addMesh(bodyRoot, new THREE.ConeGeometry(0.05, 0.13, 6), ridge, 0, 0.62 - i * 0.04, 0.16 - i * 0.12, -0.25);
  }
  // Head casque
  const head = new THREE.Group();
  head.position.set(0, 0.56, 0.34);
  bodyRoot.add(head);
  parts.head = head;
  addMesh(head, new THREE.SphereGeometry(0.24, 16, 14), skin, 0, 0, 0, 0, 0, 0, 0.95, 0.95, 1.15);
  addMesh(head, new THREE.ConeGeometry(0.14, 0.28, 8), ridge, 0, 0.2, -0.08, -0.55);
  // Iconic turret eyes
  [-1, 1].forEach((side) => {
    const turret = new THREE.Group();
    turret.position.set(side * 0.19, 0.06, 0.1);
    head.add(turret);
    addMesh(turret, new THREE.SphereGeometry(0.095, 14, 12), skin);
    addMesh(turret, new THREE.SphereGeometry(0.062, 12, 10), gold, side * 0.05, 0, 0.055);
    addMesh(turret, new THREE.SphereGeometry(0.032, 10, 8), std(0x090d16), side * 0.075, 0, 0.085);
  });
  addGlasses(head, 0.06, 0.21, 0.18, 0xf59e0b, 0.11);
  // Coiled spiral tail
  const tail = new THREE.Group();
  tail.position.set(0, 0.32, -0.4);
  bodyRoot.add(tail);
  parts.tail = tail;
  addMesh(tail, new THREE.TorusGeometry(0.18, 0.062, 12, 22, Math.PI * 1.65), skin, 0, 0.05, -0.1, 0, Math.PI / 2, -0.3);
  addMesh(tail, new THREE.SphereGeometry(0.055, 10, 8), ridge, 0, 0.06, -0.1);
  // Cute tiny paintbrush held on right side
  addMesh(bodyRoot, new THREE.CylinderGeometry(0.018, 0.022, 0.42, 8), std(0x78350f), 0.34, 0.38, 0.26, 0.5, 0, -0.35);
  addMesh(bodyRoot, new THREE.ConeGeometry(0.052, 0.12, 8), std(0xec4899, 0.3, 0, 0xec4899, 0.4), 0.41, 0.56, 0.37, 0.5, 0, -0.35);
  // Feet
  [-0.18, 0.18].forEach((x) => {
    addMesh(bodyRoot, new THREE.CylinderGeometry(0.06, 0.055, 0.22, 8), skin, x, 0.11, 0.14);
    addMesh(bodyRoot, new THREE.CylinderGeometry(0.06, 0.055, 0.22, 8), skin, x, 0.11, -0.18);
  });
}

function buildOctopus(bodyRoot, parts) {
  const purple = std(0x8b5cf6, 0.35, 0.12, 0x5b21b6, 0.12);
  const coral = std(0xf472b6, 0.4);
  const phoneMat = std(0x0f172a, 0.3, 0.5);
  const cyan = std(0x22d3ee, 0.2, 0.2, 0x22d3ee, 0.5);

  addMesh(bodyRoot, new THREE.SphereGeometry(0.36, 20, 16), purple, 0, 0.62, 0, 0, 0, 0, 0.96, 1.05, 0.96);
  addCuteEyes(bodyRoot, 0.58, 0.3, 0.13, 0.072);
  // Studio headphones
  addMesh(bodyRoot, new THREE.TorusGeometry(0.37, 0.036, 10, 24, Math.PI), phoneMat, 0, 0.66, 0);
  addMesh(bodyRoot, new THREE.CylinderGeometry(0.11, 0.11, 0.08, 16), cyan, -0.36, 0.64, 0, 0, 0, Math.PI / 2);
  addMesh(bodyRoot, new THREE.CylinderGeometry(0.11, 0.11, 0.08, 16), cyan, 0.36, 0.64, 0, 0, 0, Math.PI / 2);
  // 8 animated tentacles
  parts.tentacles = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const pivot = new THREE.Group();
    pivot.position.set(Math.cos(a) * 0.18, 0.34, Math.sin(a) * 0.18);
    pivot.rotation.y = -a;
    bodyRoot.add(pivot);
    addMesh(pivot, new THREE.CapsuleGeometry(0.068, 0.26, 8, 10), i % 2 === 0 ? purple : coral, 0.16, -0.16, 0, 0, 0, 0.55);
    addMesh(pivot, new THREE.SphereGeometry(0.055, 8, 8), coral, 0.28, -0.28, 0);
    parts.tentacles.push(pivot);
  }
}

function buildHummingbird(bodyRoot, parts) {
  const teal = std(0x06b6d4, 0.22, 0.45, 0x0891b2, 0.18);
  const gold = std(0xfacc15, 0.25, 0.3);
  const wingMat = std(0x67e8f9, 0.25, 0.15);
  wingMat.transparent = true;
  wingMat.opacity = 0.85;

  const hover = new THREE.Group();
  hover.position.y = 0.3;
  bodyRoot.add(hover);
  parts.hoverGroup = hover;

  addMesh(hover, new THREE.SphereGeometry(0.24, 16, 14), teal, 0, 0.42, 0, 0.35, 0, 0, 0.85, 1.0, 1.35);
  addMesh(hover, new THREE.SphereGeometry(0.18, 16, 14), teal, 0, 0.68, 0.14);
  addMesh(hover, new THREE.ConeGeometry(0.025, 0.34, 8), gold, 0, 0.66, 0.42, Math.PI / 2);
  addCuteEyes(hover, 0.72, 0.26, 0.09, 0.048);
  parts.leftWing = addMesh(hover, new THREE.BoxGeometry(0.5, 0.04, 0.18), wingMat, -0.32, 0.54, -0.04, 0, 0, 0.3);
  parts.rightWing = addMesh(hover, new THREE.BoxGeometry(0.5, 0.04, 0.18), wingMat, 0.32, 0.54, -0.04, 0, 0, -0.3);
  addMesh(hover, new THREE.ConeGeometry(0.08, 0.3, 8), std(0x2563eb, 0.35), 0, 0.28, -0.34, -0.95);
}

function buildParrot(bodyRoot, parts) {
  const red = std(0xef4444, 0.45);
  const blue = std(0x3b82f6, 0.45);
  const yellow = std(0xfacc15, 0.4);
  const beak = std(0x1f2937, 0.35);

  addMesh(bodyRoot, new THREE.CapsuleGeometry(0.24, 0.3, 10, 16), red, 0, 0.44, 0);
  addMesh(bodyRoot, new THREE.SphereGeometry(0.19, 14, 12), yellow, 0, 0.44, 0.15, 0, 0, 0, 0.85, 0.9, 0.5);
  addMesh(bodyRoot, new THREE.SphereGeometry(0.22, 16, 14), red, 0, 0.76, 0.04);
  addMesh(bodyRoot, new THREE.ConeGeometry(0.055, 0.2, 8), yellow, 0, 0.98, 0.0, -0.3);
  addCuteEyes(bodyRoot, 0.78, 0.2, 0.11, 0.055);
  addMesh(bodyRoot, new THREE.ConeGeometry(0.085, 0.2, 8), beak, 0, 0.72, 0.28, Math.PI / 2 + 0.35);
  parts.leftWing = addMesh(bodyRoot, new THREE.SphereGeometry(0.14, 12, 10), blue, -0.26, 0.48, -0.02, 0, 0, 0.2, 0.55, 1.6, 1.05);
  parts.rightWing = addMesh(bodyRoot, new THREE.SphereGeometry(0.14, 12, 10), blue, 0.26, 0.48, -0.02, 0, 0, -0.2, 0.55, 1.6, 1.05);
  addMesh(bodyRoot, new THREE.BoxGeometry(0.12, 0.07, 0.18), yellow, -0.1, 0.04, 0.06);
  addMesh(bodyRoot, new THREE.BoxGeometry(0.12, 0.07, 0.18), yellow, 0.1, 0.04, 0.06);
}

function buildSpider(bodyRoot, parts) {
  const dark = std(0x1e293b, 0.28, 0.45);
  const shell = std(0x0f172a, 0.22, 0.55);
  const cyan = std(0x22d3ee, 0.2, 0.2, 0x22d3ee, 0.85);

  // Abdomen + glowing dev pattern
  addMesh(bodyRoot, new THREE.SphereGeometry(0.28, 18, 16), shell, 0, 0.44, -0.24, 0, 0, 0, 1.05, 0.92, 1.15);
  addMesh(bodyRoot, new THREE.OctahedronGeometry(0.1, 0), cyan, 0, 0.65, -0.26);
  // Cephalothorax / Head
  addMesh(bodyRoot, new THREE.SphereGeometry(0.26, 18, 16), dark, 0, 0.46, 0.14);
  addCuteEyes(bodyRoot, 0.5, 0.34, 0.1, 0.06);
  addGlasses(bodyRoot, 0.5, 0.41, 0.1, 0x22d3ee, 0.09);
  // 8 articulated legs (4 each side)
  parts.spiderLegs = [];
  for (let i = 0; i < 4; i++) {
    [-1, 1].forEach((side) => {
      const zOff = 0.22 - i * 0.17;
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.22, 0.4, zOff);
      pivot.rotation.y = side * (0.45 - i * 0.28);
      bodyRoot.add(pivot);
      addMesh(pivot, new THREE.CylinderGeometry(0.032, 0.028, 0.36, 8), dark, side * 0.16, 0.08, 0, 0, 0, -side * 1.1);
      addMesh(pivot, new THREE.CylinderGeometry(0.028, 0.018, 0.42, 8), dark, side * 0.36, -0.14, 0, 0, 0, side * 0.32);
      addMesh(pivot, new THREE.SphereGeometry(0.036, 8, 8), cyan, side * 0.3, 0.14, 0);
      parts.spiderLegs.push({ pivot, phase: i * 1.1 + (side > 0 ? Math.PI : 0) });
    });
  }
}

function buildBeaver(bodyRoot, parts) {
  const fur = std(0x7c5338, 0.58);
  const dark = std(0x452b1a, 0.65);
  const helmet = std(0xf59e0b, 0.3, 0.2);
  const teeth = std(0xffffff, 0.25);

  addMesh(bodyRoot, new THREE.SphereGeometry(0.32, 18, 16), fur, 0, 0.38, 0, 0, 0, 0, 1.0, 1.08, 0.95);
  addMesh(bodyRoot, new THREE.SphereGeometry(0.24, 16, 14), fur, 0, 0.72, 0.06);
  addCuteEyes(bodyRoot, 0.75, 0.25, 0.1, 0.052);
  addMesh(bodyRoot, new THREE.BoxGeometry(0.075, 0.075, 0.04), teeth, -0.042, 0.63, 0.28);
  addMesh(bodyRoot, new THREE.BoxGeometry(0.075, 0.075, 0.04), teeth, 0.042, 0.63, 0.28);
  // Architect hard hat
  addMesh(bodyRoot, new THREE.SphereGeometry(0.25, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), helmet, 0, 0.82, 0.06);
  addMesh(bodyRoot, new THREE.CylinderGeometry(0.29, 0.29, 0.035, 18), helmet, 0, 0.82, 0.06);
  // Flat paddle tail
  parts.tail = addMesh(bodyRoot, new THREE.BoxGeometry(0.28, 0.065, 0.44), dark, 0, 0.12, -0.36, -0.15);
  addMesh(bodyRoot, new THREE.CylinderGeometry(0.07, 0.07, 0.16, 10), dark, -0.13, 0.08, 0.08);
  addMesh(bodyRoot, new THREE.CylinderGeometry(0.07, 0.07, 0.16, 10), dark, 0.13, 0.08, 0.08);
}

function buildDog(bodyRoot, parts) {
  const coat = std(0x475569, 0.5);
  const chest = std(0x94a3b8, 0.55);
  const shield = std(0x38bdf8, 0.28, 0.35, 0x0284c7, 0.3);

  addMesh(bodyRoot, new THREE.CapsuleGeometry(0.25, 0.32, 10, 16), coat, 0, 0.38, 0);
  addMesh(bodyRoot, new THREE.SphereGeometry(0.18, 14, 12), chest, 0, 0.38, 0.14, 0, 0, 0, 0.9, 0.9, 0.6);
  // Security badge on chest
  addMesh(bodyRoot, new THREE.OctahedronGeometry(0.085, 0), shield, 0, 0.42, 0.27);
  const head = new THREE.Group();
  head.position.set(0, 0.74, 0.05);
  bodyRoot.add(head);
  parts.head = head;
  addMesh(head, new THREE.SphereGeometry(0.25, 16, 14), coat, 0, 0, 0);
  addMesh(head, new THREE.BoxGeometry(0.18, 0.14, 0.2), chest, 0, -0.06, 0.2);
  addMesh(head, new THREE.SphereGeometry(0.048, 10, 8), std(0x0f172a), 0, -0.01, 0.31);
  addMesh(head, new THREE.ConeGeometry(0.08, 0.22, 6), coat, -0.15, 0.25, 0, 0, 0, 0.18);
  addMesh(head, new THREE.ConeGeometry(0.08, 0.22, 6), coat, 0.15, 0.25, 0, 0, 0, -0.18);
  addCuteEyes(head, 0.06, 0.2, 0.11, 0.055);
  parts.tail = addMesh(bodyRoot, new THREE.CapsuleGeometry(0.048, 0.26, 8, 10), coat, 0, 0.34, -0.27, 0.7);
  addMesh(bodyRoot, new THREE.CylinderGeometry(0.065, 0.06, 0.2, 10), coat, -0.12, 0.1, 0.08);
  addMesh(bodyRoot, new THREE.CylinderGeometry(0.065, 0.06, 0.2, 10), coat, 0.12, 0.1, 0.08);
}

function buildFish(bodyRoot, parts) {
  const fishMat = std(0x0ea5e9, 0.25, 0.2, 0x0284c7, 0.2);
  const belly = std(0xfef08a, 0.4);
  const bubbleMat = new THREE.MeshPhysicalMaterial({
    color: 0x67e8f9,
    transparent: true,
    opacity: 0.22,
    roughness: 0.08,
    metalness: 0.1,
    transmission: 0.4,
  });

  const hover = new THREE.Group();
  hover.position.y = 0.56;
  bodyRoot.add(hover);
  parts.hoverGroup = hover;

  addMesh(hover, new THREE.SphereGeometry(0.28, 18, 16), fishMat, 0, 0, 0, 0, 0, 0, 0.85, 0.96, 1.15);
  addMesh(hover, new THREE.SphereGeometry(0.2, 14, 12), belly, 0, -0.09, 0.03, 0, 0, 0, 0.82, 0.65, 1.02);
  parts.tail = addMesh(hover, new THREE.ConeGeometry(0.18, 0.28, 6), belly, 0, 0, -0.34, -Math.PI / 2, 0, 0, 0.35, 1, 1);
  addCuteEyes(hover, 0.06, 0.25, 0.12, 0.064);
  // Holographic MiroFish ring & bubble
  const bubble = new THREE.Mesh(new THREE.SphereGeometry(0.47, 22, 18), bubbleMat);
  hover.add(bubble);
  parts.orbitRing = addMesh(hover, new THREE.TorusGeometry(0.5, 0.018, 10, 32), std(0x67e8f9, 0.2, 0.3, 0x22d3ee, 0.65), 0, 0, 0, Math.PI / 2.2);
}

function buildShark(bodyRoot, parts) {
  const steel = std(0x334155, 0.32, 0.28);
  const belly = std(0xe2e8f0, 0.45);
  const tie = std(0x10b981, 0.35, 0.2, 0x059669, 0.25);

  addMesh(bodyRoot, new THREE.CapsuleGeometry(0.28, 0.38, 12, 16), steel, 0, 0.48, 0);
  addMesh(bodyRoot, new THREE.SphereGeometry(0.22, 14, 12), belly, 0, 0.42, 0.17, 0, 0, 0, 0.9, 1.05, 0.55);
  // Dorsal fin!
  addMesh(bodyRoot, new THREE.ConeGeometry(0.12, 0.34, 6), steel, 0, 0.88, -0.08, -0.35, 0, 0, 0.4, 1, 1.2);
  addMesh(bodyRoot, new THREE.ConeGeometry(0.22, 0.3, 8), steel, 0, 0.68, 0.24, Math.PI / 2 - 0.15, 0, 0, 0.95, 1, 0.72);
  addCuteEyes(bodyRoot, 0.72, 0.22, 0.14, 0.056);
  // Commercial emerald tie
  addMesh(bodyRoot, new THREE.BoxGeometry(0.08, 0.26, 0.045), tie, 0, 0.45, 0.3);
  parts.leftWing = addMesh(bodyRoot, new THREE.BoxGeometry(0.32, 0.08, 0.18), steel, -0.32, 0.44, 0, 0, 0, 0.55);
  parts.rightWing = addMesh(bodyRoot, new THREE.BoxGeometry(0.32, 0.08, 0.18), steel, 0.32, 0.44, 0, 0, 0, -0.55);
  addMesh(bodyRoot, new THREE.BoxGeometry(0.12, 0.08, 0.2), steel, -0.12, 0.05, 0.04);
  addMesh(bodyRoot, new THREE.BoxGeometry(0.12, 0.08, 0.2), steel, 0.12, 0.05, 0.04);
}

const BUILDERS = {
  coruja: buildOwl,
  raposa: buildFox,
  aguia: buildEagle,
  gato: buildCat,
  camaleao: buildChameleon,
  polvo: buildOctopus,
  beijaflor: buildHummingbird,
  papagaio: buildParrot,
  aranha: buildSpider,
  castor: buildBeaver,
  cao: buildDog,
  peixe: buildFish,
  tubarao: buildShark,
};

export function createMascotRig(mascotMeta, hasGlb = false) {
  const root = new THREE.Group();
  root.userData = { mascotId: mascotMeta.id, type: 'mascot' };

  const bodyRoot = new THREE.Group();
  root.add(bodyRoot);

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x22c55e,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.54, 28), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.025;
  root.add(ring);

  const hitMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.55, 1.35, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.position.y = 0.68;
  hitMesh.userData = { mascotId: mascotMeta.id, type: 'mascot' };
  root.add(hitMesh);

  const parts = {};
  const builder = BUILDERS[mascotMeta.id];
  if (builder) builder(bodyRoot, parts);

  // Plug-and-play GLB loader for user-dropped Tripo 3.1 models in public/models/<id>.glb
  if (hasGlb) {
    loader.load(
      `/models/${encodeURIComponent(mascotMeta.id)}.glb`,
      (gltf) => {
        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        box.getSize(size);
        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        const scale = 1.05 / maxDim;
        model.scale.setScalar(scale);
        box.setFromObject(model);
        model.position.y -= box.min.y;
        model.traverse((obj) => {
          if (obj.isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
          }
        });
        while (bodyRoot.children.length > 0) bodyRoot.remove(bodyRoot.children[0]);
        bodyRoot.add(model);
        Object.keys(parts).forEach((k) => delete parts[k]);
      },
      undefined,
      () => {
        // Keep procedural vinyl-toy mascot if GLB fails to parse
      }
    );
  }

  return { root, bodyRoot, ring, ringMat, parts };
}

export function animateMascotRig(rig, status, isMoving, elapsed, seed) {
  const t = elapsed + seed * 1.7;
  const { bodyRoot, ringMat, parts } = rig;

  if (status === 'working') {
    ringMat.color.setHex(0x22c55e);
    ringMat.opacity = 0.65 + Math.sin(t * 5) * 0.2;
  } else if (status === 'waiting') {
    ringMat.color.setHex(0xf59e0b);
    ringMat.opacity = 0.55 + Math.sin(t * 2.5) * 0.15;
  } else {
    ringMat.color.setHex(0x38bdf8);
    ringMat.opacity = 0.6 + Math.sin(t * 3.2) * 0.22;
  }

  if (isMoving) {
    bodyRoot.position.y = Math.abs(Math.sin(t * 10)) * 0.12;
    bodyRoot.rotation.z = Math.sin(t * 10) * 0.06;
    bodyRoot.rotation.x = 0.08;
  } else if (status === 'working') {
    bodyRoot.position.y = Math.sin(t * 6.5) * 0.03;
    bodyRoot.rotation.z = Math.sin(t * 3.2) * 0.03;
    bodyRoot.rotation.x = 0.06 + Math.sin(t * 11) * 0.03;
  } else if (status === 'waiting') {
    bodyRoot.position.y = Math.sin(t * 2.4) * 0.02;
    bodyRoot.rotation.z = Math.sin(t * 1.8) * 0.035;
    bodyRoot.rotation.x = 0;
  } else {
    bodyRoot.position.y = Math.abs(Math.sin(t * 3.6)) * 0.06;
    bodyRoot.rotation.z = Math.sin(t * 2.2) * 0.04;
    bodyRoot.rotation.x = 0;
  }

  // Species-specific life animations
  if (parts.colorShiftMat) {
    const hue = (0.38 + Math.sin(t * 0.55) * 0.08 + 1) % 1;
    parts.colorShiftMat.color.setHSL(hue, 0.72, 0.44);
    parts.colorShiftMat.emissive.setHSL(hue, 0.8, 0.2);
  }
  if (parts.leftWing && parts.rightWing) {
    const speed = parts.hoverGroup ? 28 : isMoving || status === 'done' ? 8 : 3;
    const amp = parts.hoverGroup ? 0.5 : 0.18;
    parts.leftWing.rotation.z = 0.28 + Math.sin(t * speed) * amp;
    parts.rightWing.rotation.z = -0.28 - Math.sin(t * speed) * amp;
  }
  if (parts.tentacles) {
    parts.tentacles.forEach((p, idx) => {
      p.rotation.z = Math.sin(t * (status === 'working' ? 7 : 3) + idx * 0.9) * 0.22;
    });
  }
  if (parts.spiderLegs) {
    const spd = isMoving ? 14 : status === 'working' ? 9 : 2.5;
    const amp = isMoving ? 0.26 : status === 'working' ? 0.11 : 0.04;
    parts.spiderLegs.forEach((leg) => {
      leg.pivot.rotation.z = Math.sin(t * spd + leg.phase) * amp;
    });
  }
  if (parts.tail) {
    parts.tail.rotation.y = Math.sin(t * (status === 'done' ? 6 : 2.8)) * 0.24;
  }
  if (parts.hoverGroup) {
    parts.hoverGroup.position.y = 0.48 + Math.sin(t * 2.8) * 0.11;
  }
  if (parts.orbitRing) {
    parts.orbitRing.rotation.z = t * 1.1;
  }
}
