import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

// ETERNAL BLOOM — cinematic sunflower garden by JHONN.DEV
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const mount = $('#scene');
const loading = $('#loadingScreen');
const paletteButtons = $$('.swatch');
const bloomButton = $('#bloomButton');
const rotateButton = $('#rotateButton');
const welcomeScreen = $('#welcomeScreen');
const enterGardenButton = $('#enterGarden');
const recipientInput = $('#recipientInput');
const messageModal = $('#messageModal');
const modalMessage = $('#modalMessage');

let isRotating = true;
let currentPalette = 'gold';
let targetTiltX = 0;
let targetTiltZ = 0;
let bloomStartedAt = performance.now();

const palettes = {
  gold:   { outer: '#d27a08', inner: '#fff0a0', center: '#4b291a', glow: '#ffca55' },
  rose:   { outer: '#b8437d', inner: '#ffd0e5', center: '#43221f', glow: '#f2a8d0' },
  violet: { outer: '#7044b5', inner: '#e6c9ff', center: '#382438', glow: '#b59aff' },
  ice:    { outer: '#4385ba', inner: '#d7f4ff', center: '#3e2b27', glow: '#9cdfff' }
};

// Scene, camera and cinematic light.
const scene = new THREE.Scene();
scene.background = null;
scene.fog = new THREE.FogExp2(0x100d20, 0.018);

const camera = new THREE.PerspectiveCamera(33, 1, 0.1, 100);
camera.position.set(3.8, 8.8, 9.2);
camera.lookAt(0, 0.05, 0);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance'
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.domElement.setAttribute('aria-label', 'Girasol tridimensional en un jardín mágico interactivo');
mount.appendChild(renderer.domElement);

// Soft post-processing glow for petals, pollen and fireflies.
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.68, 0.72, 0.77);
bloomPass.strength = 0.62;
bloomPass.radius = 0.78;
bloomPass.threshold = 0.72;
composer.addPass(bloomPass);

scene.add(new THREE.HemisphereLight(0xe6e4ff, 0x28331f, 2.0));
const keyLight = new THREE.DirectionalLight(0xffedc9, 3.6);
keyLight.position.set(-4.5, 8, 5.5);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.near = 1;
keyLight.shadow.camera.far = 18;
keyLight.shadow.bias = -0.00025;
scene.add(keyLight);

const rimLight = new THREE.PointLight(0xffb83d, 34, 13);
rimLight.position.set(-3.2, 2.2, -2.8);
scene.add(rimLight);
const fillLight = new THREE.PointLight(0xffd78c, 19, 12);
fillLight.position.set(3.5, 2, 4.2);
scene.add(fillLight);
const violetLight = new THREE.PointLight(0x8d7cff, 18, 15);
violetLight.position.set(0, 2.5, -5);
scene.add(violetLight);

// Main sunflower: a generous seed disk, three rings of curved individual petals,
// a curved stem and sculpted leaves with visible veins.
const flower = new THREE.Group();
scene.add(flower);

const flowerHead = new THREE.Group();
flowerHead.position.y = 1.34;
flower.add(flowerHead);

const petalGroups = [];
const petalMaterials = [];
const petalGeometries = [];
const leafPivots = [];
const butterflies = [];
const activeBursts = [];

function makePetalGeometry(length, width, curve) {
  const positions = [];
  const colors = [];
  const indices = [];
  const rows = 32;
  const columns = 18;
  const baseColor = new THREE.Color(palettes[currentPalette].outer);
  const tipColor = new THREE.Color(palettes[currentPalette].inner);
  const veinColor = new THREE.Color('#fff6cb');

  for (let row = 0; row <= rows; row++) {
    const v = row / rows;
    const profile = Math.pow(Math.sin(Math.PI * Math.pow(v, 0.84)), 0.48) * (0.84 + 0.16 * v);
    for (let col = 0; col <= columns; col++) {
      const u = (col / columns) * 2 - 1;
      const ripple = 1 + 0.025 * Math.sin(v * Math.PI * 10 + u * 3.5) * Math.sin(Math.PI * v);
      const x = u * width * profile * ripple;
      const y = curve * Math.sin(Math.PI * v) * (1 - 0.45 * Math.abs(u))
        + 0.055 * (1 - u * u) * Math.sin(Math.PI * v)
        + 0.17 * v * v;
      const z = v * length;
      positions.push(x, y, z);

      const color = baseColor.clone().lerp(tipColor, Math.pow(v, 0.82) * 0.94);
      color.lerp(veinColor, (1 - Math.abs(u)) * Math.sin(Math.PI * v) * 0.10);
      colors.push(color.r, color.g, color.b);
    }
  }

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const a = row * (columns + 1) + col;
      const b = a + columns + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function clearPetals() {
  for (const group of petalGroups) flowerHead.remove(group);
  petalGroups.length = 0;
  petalGeometries.forEach(geometry => geometry.dispose());
  petalMaterials.forEach(material => material.dispose());
  petalGeometries.length = 0;
  petalMaterials.length = 0;
}

function createPetalLayer(count, length, width, radialOffset, rotationOffset, delayOffset = 0, curve = 0.18) {
  const material = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.39,
    metalness: 0.015,
    clearcoat: 0.28,
    clearcoatRoughness: 0.3,
    emissive: new THREE.Color(palettes[currentPalette].outer),
    emissiveIntensity: currentPalette === 'gold' ? 0.055 : 0.035
  });
  petalMaterials.push(material);

  for (let i = 0; i < count; i++) {
    const angle = i / count * Math.PI * 2 + rotationOffset;
    const petal = new THREE.Group();
    // Each petal begins at the edge of the seed disk, not at the flower's center.
    petal.position.set(Math.sin(angle) * radialOffset, 0.18, Math.cos(angle) * radialOffset);
    petal.rotation.y = angle;
    petal.rotation.x = -0.075 - (i % 4) * 0.012;
    petal.rotation.z = Math.sin(angle * 2) * 0.012;

    const geometry = makePetalGeometry(length, width, curve);
    petalGeometries.push(geometry);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    petal.add(mesh);

    petal.scale.setScalar(0.001);
    petal.userData.delay = (i % count) * 24 + delayOffset;
    petal.userData.phase = angle;
    petal.userData.baseRotationX = petal.rotation.x;
    flowerHead.add(petal);
    petalGroups.push(petal);
  }
}

// Dark, broad sunflower disk, with a small golden rim.
const diskMaterial = new THREE.MeshPhysicalMaterial({
  color: palettes[currentPalette].center,
  roughness: 0.58,
  metalness: 0.04,
  clearcoat: 0.12
});
const disk = new THREE.Mesh(new THREE.SphereGeometry(0.56, 64, 48), diskMaterial);
disk.position.y = 0.12;
disk.scale.set(1, 0.34, 1);
disk.castShadow = true;
disk.receiveShadow = true;
flowerHead.add(disk);

const diskRim = new THREE.Mesh(
  new THREE.TorusGeometry(0.545, 0.022, 10, 96),
  new THREE.MeshStandardMaterial({ color: '#a96a27', metalness: 0.22, roughness: 0.48 })
);
diskRim.rotation.x = Math.PI / 2;
diskRim.position.y = 0.13;
flowerHead.add(diskRim);

// Hundreds of tiny seeds follow a Fibonacci spiral over the domed disk.
const seedGeometryA = new THREE.SphereGeometry(0.014, 8, 7);
const seedGeometryB = new THREE.SphereGeometry(0.012, 8, 7);
const seedMaterialA = new THREE.MeshStandardMaterial({ color: '#2c1a13', roughness: 0.88 });
const seedMaterialB = new THREE.MeshStandardMaterial({ color: '#86512a', roughness: 0.82 });
const seedCount = 520;
const seedMeshA = new THREE.InstancedMesh(seedGeometryA, seedMaterialA, seedCount / 2);
const seedMeshB = new THREE.InstancedMesh(seedGeometryB, seedMaterialB, seedCount / 2);
const seedDummy = new THREE.Object3D();
const goldenAngle = Math.PI * (3 - Math.sqrt(5));

for (let i = 0; i < seedCount; i++) {
  const radius = 0.515 * Math.sqrt((i + 0.5) / seedCount);
  const angle = i * goldenAngle;
  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius;
  const y = 0.12 + 0.56 * 0.34 * Math.sqrt(Math.max(0.02, 1 - (radius / 0.56) ** 2)) + 0.012;
  seedDummy.position.set(x, y, z);
  seedDummy.rotation.set((Math.random() - 0.5) * 0.18, angle, (Math.random() - 0.5) * 0.18);
  const scale = 0.72 + Math.random() * 0.54;
  seedDummy.scale.set(scale, 1.12 * scale, scale);
  seedDummy.updateMatrix();
  if (i % 2 === 0) seedMeshA.setMatrixAt(i / 2, seedDummy.matrix);
  else seedMeshB.setMatrixAt((i - 1) / 2, seedDummy.matrix);
}
seedMeshA.instanceMatrix.needsUpdate = true;
seedMeshB.instanceMatrix.needsUpdate = true;
flowerHead.add(seedMeshA, seedMeshB);

function buildFlower() {
  clearPetals();
  // Outer rays, second staggered ring and a shorter inner ring make a full crown.
  createPetalLayer(34, 1.38, 0.205, 0.445, 0, 0, 0.20);
  createPetalLayer(30, 1.20, 0.185, 0.455, Math.PI / 34, 95, 0.17);
  createPetalLayer(26, 0.98, 0.165, 0.465, Math.PI / 26, 190, 0.14);
  bloomStartedAt = performance.now();
}
buildFlower();

// A gently curved stem rather than a rigid cylinder.
const stemMaterial = new THREE.MeshStandardMaterial({ color: '#36764e', roughness: 0.82 });
const stemCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, -1.55, 0),
  new THREE.Vector3(-0.045, -0.72, 0.025),
  new THREE.Vector3(0.055, 0.12, -0.035),
  new THREE.Vector3(0, 1.33, 0)
]);
const stem = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 48, 0.055, 12, false), stemMaterial);
stem.castShadow = true;
stem.receiveShadow = true;
flower.add(stem);

// Sculpted leaf surface with a central vein and fine side veins.
function makeLeafGeometry(length, width) {
  const positions = [];
  const colors = [];
  const indices = [];
  const rows = 26;
  const columns = 12;
  const dark = new THREE.Color('#286344');
  const light = new THREE.Color('#79ac69');

  for (let row = 0; row <= rows; row++) {
    const v = row / rows;
    const profile = Math.pow(Math.sin(Math.PI * v), 0.72);
    for (let col = 0; col <= columns; col++) {
      const u = col / columns * 2 - 1;
      const x = u * width * 0.5 * profile;
      const y = 0.075 * Math.sin(Math.PI * v) * (1 - u * u) + 0.045 * v;
      const z = v * length;
      positions.push(x, y, z);
      const color = dark.clone().lerp(light, 0.25 + (1 - Math.abs(u)) * 0.48);
      colors.push(color.r, color.g, color.b);
    }
  }
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const a = row * (columns + 1) + col;
      const b = a + columns + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

const leafMaterial = new THREE.MeshStandardMaterial({
  vertexColors: true,
  side: THREE.DoubleSide,
  roughness: 0.58
});
const veinMaterial = new THREE.MeshStandardMaterial({ color: '#bdd18a', roughness: 0.72 });
const leafGeometry = makeLeafGeometry(0.96, 0.42);

function addLeaf(side, y, length, phase) {
  const pivot = new THREE.Group();
  pivot.position.set(side * 0.045, y, 0);
  pivot.rotation.y = side * Math.PI / 2;
  pivot.rotation.x = side * 0.10;
  const leaf = new THREE.Mesh(leafGeometry, leafMaterial);
  leaf.scale.set(1, 1, length / 0.96);
  leaf.castShadow = true;
  leaf.receiveShadow = true;
  pivot.add(leaf);

  const centerLine = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.02, 0.02),
    new THREE.Vector3(0, 0.09, length * 0.3),
    new THREE.Vector3(0, 0.10, length * 0.65),
    new THREE.Vector3(0, 0.045, length)
  ]);
  const centralVein = new THREE.Mesh(new THREE.TubeGeometry(centerLine, 24, 0.009, 6, false), veinMaterial);
  pivot.add(centralVein);

  for (let i = 1; i <= 5; i++) {
    const v = i / 6;
    const z = length * v;
    const halfWidth = 0.18 * Math.sin(Math.PI * v);
    for (const direction of [-1, 1]) {
      const branch = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.075, z),
        new THREE.Vector3(direction * halfWidth * 0.45, 0.09, z + length * 0.055),
        new THREE.Vector3(direction * halfWidth, 0.065, z + length * 0.12)
      ]);
      pivot.add(new THREE.Mesh(new THREE.TubeGeometry(branch, 8, 0.0038, 4, false), veinMaterial));
    }
  }

  pivot.userData.phase = phase;
  pivot.userData.baseRotationX = pivot.rotation.x;
  leafPivots.push(pivot);
  flower.add(pivot);
}
addLeaf(1, -0.48, 0.98, 0.3);
addLeaf(-1, -0.91, 0.82, 2.0);

// A richer enchanted garden floor: sculpted soil, moss, lush grass and a reflective stream.
const groundGeometry = new THREE.CircleGeometry(5.2, 160);
const groundPositions = groundGeometry.attributes.position;
const groundColors = [];
const soilDark = new THREE.Color('#14251d');
const soilGreen = new THREE.Color('#304a2c');
const soilLight = new THREE.Color('#425c35');

for (let i = 0; i < groundPositions.count; i++) {
  const x = groundPositions.getX(i);
  const z = groundPositions.getY(i);
  const radius = Math.sqrt(x * x + z * z);
  const undulation =
    Math.sin(x * 1.45) * Math.cos(z * 1.2) * 0.018 +
    Math.sin(radius * 3.1) * 0.012;
  groundPositions.setZ(i, undulation);

  const variation = 0.5 + 0.25 * Math.sin(x * 1.8 + z * 0.7) +
    0.18 * Math.cos(z * 2.1 - x * 0.6);
  const color = soilDark.clone().lerp(soilGreen, THREE.MathUtils.clamp(variation, 0, 1));
  color.lerp(soilLight, Math.max(0, Math.sin(x * 2.4) * Math.cos(z * 1.9)) * 0.14);
  color.multiplyScalar(1 - THREE.MathUtils.smoothstep(radius, 4.1, 5.2) * 0.24);
  groundColors.push(color.r, color.g, color.b);
}
groundGeometry.setAttribute('color', new THREE.Float32BufferAttribute(groundColors, 3));
groundGeometry.computeVertexNormals();

const ground = new THREE.Mesh(
  groundGeometry,
  new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.94,
    metalness: 0.02,
    side: THREE.DoubleSide
  })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -1.56;
ground.receiveShadow = true;
scene.add(ground);

// Soft moss cushions give the floor a layered, natural surface.
const mossGeometry = new THREE.SphereGeometry(1, 18, 12);
const mossMaterials = [
  new THREE.MeshStandardMaterial({ color: '#284c32', roughness: 1 }),
  new THREE.MeshStandardMaterial({ color: '#365b38', roughness: 1 }),
  new THREE.MeshStandardMaterial({ color: '#49653c', roughness: 1 })
];
for (let i = 0; i < 34; i++) {
  const angle = Math.random() * Math.PI * 2;
  const radius = 2.1 + Math.random() * 2.7;
  const patch = new THREE.Mesh(mossGeometry, mossMaterials[i % mossMaterials.length]);
  patch.position.set(Math.cos(angle) * radius, -1.535, Math.sin(angle) * radius);
  patch.scale.set(0.35 + Math.random() * 0.55, 0.035 + Math.random() * 0.025, 0.24 + Math.random() * 0.42);
  patch.rotation.y = Math.random() * Math.PI;
  patch.receiveShadow = true;
  scene.add(patch);
}

// Delicate golden garden rings remain visible through the grass.
const gardenHalo = new THREE.Mesh(
  new THREE.TorusGeometry(3.95, 0.012, 8, 160),
  new THREE.MeshBasicMaterial({ color: '#c58c47', transparent: true, opacity: 0.25 })
);
gardenHalo.rotation.x = Math.PI / 2;
gardenHalo.position.y = -1.525;
scene.add(gardenHalo);
const gardenHaloInner = new THREE.Mesh(
  new THREE.TorusGeometry(2.45, 0.008, 8, 140),
  new THREE.MeshBasicMaterial({ color: '#e3b86e', transparent: true, opacity: 0.13 })
);
gardenHaloInner.rotation.x = Math.PI / 2;
gardenHaloInner.position.y = -1.523;
scene.add(gardenHaloInner);

// Dense, varied grass catches the warm light around the flower.
const grassGeometry = new THREE.ConeGeometry(0.020, 0.29, 5, 1);
const grassMaterial = new THREE.MeshStandardMaterial({ color: '#4c8150', roughness: 0.9, side: THREE.DoubleSide });
const grass = new THREE.InstancedMesh(grassGeometry, grassMaterial, 1320);
const grassDummy = new THREE.Object3D();
for (let i = 0; i < 1320; i++) {
  const angle = Math.random() * Math.PI * 2;
  const radius = 0.85 + Math.sqrt(Math.random()) * 4.2;
  const height = 0.45 + Math.random() * 1.55;
  grassDummy.position.set(Math.cos(angle) * radius, -1.56 + 0.145 * height, Math.sin(angle) * radius);
  grassDummy.rotation.set((Math.random() - 0.5) * 0.24, Math.random() * Math.PI, (Math.random() - 0.5) * 0.24);
  grassDummy.scale.set(0.72 + Math.random() * 0.78, height, 0.72 + Math.random() * 0.78);
  grassDummy.updateMatrix();
  grass.setMatrixAt(i, grassDummy.matrix);
  const tint = new THREE.Color().setHSL(0.27 + Math.random() * 0.08, 0.35 + Math.random() * 0.2, 0.22 + Math.random() * 0.2);
  grass.setColorAt(i, tint);
}
grass.instanceMatrix.needsUpdate = true;
if (grass.instanceColor) grass.instanceColor.needsUpdate = true;
grass.receiveShadow = true;
scene.add(grass);

// A narrow winding stream adds a reflective foreground layer.
const streamCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-2.85, -1.515, 4.02),
  new THREE.Vector3(-2.1, -1.508, 3.72),
  new THREE.Vector3(-1.05, -1.505, 3.88),
  new THREE.Vector3(0.05, -1.505, 3.72),
  new THREE.Vector3(1.15, -1.508, 3.91),
  new THREE.Vector3(2.12, -1.512, 3.72),
  new THREE.Vector3(2.9, -1.515, 4.02)
]);
const streamPositions = [];
const streamIndices = [];
const streamEdgeA = [];
const streamEdgeB = [];
const streamSegments = 100;

for (let i = 0; i <= streamSegments; i++) {
  const t = i / streamSegments;
  const point = streamCurve.getPoint(t);
  const tangent = streamCurve.getTangent(t).normalize();
  const side = new THREE.Vector3(-tangent.z, 0, tangent.x);
  const halfWidth = 0.22 + 0.045 * Math.sin(t * Math.PI * 4);
  const ripple = Math.sin(t * Math.PI * 13) * 0.006;
  const left = point.clone().addScaledVector(side, halfWidth);
  const right = point.clone().addScaledVector(side, -halfWidth);
  left.y += 0.022 + ripple;
  right.y += 0.022 + ripple;
  streamPositions.push(left.x, left.y, left.z, right.x, right.y, right.z);
  streamEdgeA.push(left.clone());
  streamEdgeB.push(right.clone());

  if (i < streamSegments) {
    const a = i * 2;
    streamIndices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
}
const streamGeometry = new THREE.BufferGeometry();
streamGeometry.setAttribute('position', new THREE.Float32BufferAttribute(streamPositions, 3));
streamGeometry.setIndex(streamIndices);
streamGeometry.computeVertexNormals();
const stream = new THREE.Mesh(
  streamGeometry,
  new THREE.MeshPhysicalMaterial({
    color: '#315b68',
    metalness: 0.34,
    roughness: 0.19,
    clearcoat: 0.95,
    clearcoatRoughness: 0.12,
    transparent: true,
    opacity: 0.91,
    side: THREE.DoubleSide,
    depthWrite: false
  })
);
stream.receiveShadow = true;
scene.add(stream);

const streamEdgeMaterial = new THREE.MeshBasicMaterial({
  color: '#a5e3d5',
  transparent: true,
  opacity: 0.48
});
scene.add(new THREE.Mesh(
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(streamEdgeA), 96, 0.009, 5, false),
  streamEdgeMaterial
));
scene.add(new THREE.Mesh(
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(streamEdgeB), 96, 0.009, 5, false),
  streamEdgeMaterial
));

// Small water glints are subtle, so the stream does not compete with the sunflower.
const waterGlintMaterial = new THREE.MeshBasicMaterial({
  color: '#d5fff0',
  transparent: true,
  opacity: 0.44
});
for (let i = 0; i < 7; i++) {
  const t = 0.12 + i * 0.125;
  const point = streamCurve.getPoint(t);
  const glint = new THREE.Mesh(
    new THREE.TorusGeometry(0.075 + (i % 2) * 0.025, 0.005, 5, 24),
    waterGlintMaterial
  );
  glint.position.set(point.x, -1.478, point.z);
  glint.rotation.x = Math.PI / 2;
  glint.rotation.z = 0.22 * Math.sin(i);
  scene.add(glint);
}

// Low-poly stones soften the edge of the garden and frame the stream.
const stoneGeometry = new THREE.IcosahedronGeometry(1, 0);
const stoneMaterials = [
  new THREE.MeshStandardMaterial({ color: '#354044', roughness: 0.88 }),
  new THREE.MeshStandardMaterial({ color: '#4b4b49', roughness: 0.9 }),
  new THREE.MeshStandardMaterial({ color: '#5b594d', roughness: 0.92 })
];
for (let i = 0; i < 22; i++) {
  const angle = Math.random() * Math.PI * 2;
  const radius = 3.75 + Math.random() * 1.05;
  const size = 0.12 + Math.random() * 0.22;
  const stone = new THREE.Mesh(stoneGeometry, stoneMaterials[i % stoneMaterials.length]);
  stone.position.set(Math.cos(angle) * radius, -1.56 + size * 0.22, Math.sin(angle) * radius);
  stone.scale.set(size * 1.25, size * 0.62, size * (0.82 + Math.random() * 0.35));
  stone.rotation.set(Math.random() * 0.3, Math.random() * Math.PI, Math.random() * 0.22);
  stone.castShadow = true;
  stone.receiveShadow = true;
  scene.add(stone);
}

// Tiny violet and ivory flowers add color between the grass blades.
function addGroundFlower(x, z, size, petalColor) {
  const group = new THREE.Group();
  group.position.set(x, -1.545, z);
  group.scale.setScalar(size);

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.012, 0.18, 6),
    new THREE.MeshStandardMaterial({ color: '#47734a', roughness: 0.9 })
  );
  stem.position.y = 0.085;
  group.add(stem);

  const petalsMaterial = new THREE.MeshStandardMaterial({
    color: petalColor,
    emissive: petalColor,
    emissiveIntensity: 0.09,
    roughness: 0.58,
    side: THREE.DoubleSide
  });
  const flowerHeadSmall = new THREE.Group();
  flowerHeadSmall.position.y = 0.18;
  for (let i = 0; i < 5; i++) {
    const angle = i / 5 * Math.PI * 2;
    const petal = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), petalsMaterial);
    petal.scale.set(0.76, 0.32, 1.35);
    petal.position.set(Math.sin(angle) * 0.075, 0, Math.cos(angle) * 0.075);
    petal.rotation.y = angle;
    flowerHeadSmall.add(petal);
  }
  const center = new THREE.Mesh(
    new THREE.SphereGeometry(0.043, 10, 8),
    new THREE.MeshStandardMaterial({ color: '#e5bd60', roughness: 0.7 })
  );
  center.position.y = 0.012;
  flowerHeadSmall.add(center);
  group.add(flowerHeadSmall);
  scene.add(group);
}

const flowerAccentColors = ['#a78ad8', '#d5a7e8', '#e9c9ed', '#f1c2cc'];
for (let i = 0; i < 32; i++) {
  const angle = Math.random() * Math.PI * 2;
  const radius = 3.35 + Math.random() * 1.35;
  addGroundFlower(
    Math.cos(angle) * radius,
    Math.sin(angle) * radius,
    0.42 + Math.random() * 0.48,
    flowerAccentColors[i % flowerAccentColors.length]
  );
}

// A few softly glowing mushrooms create small points of warmth near the stones.
function addGlowMushroom(x, z, size, color) {
  const mushroom = new THREE.Group();
  mushroom.position.set(x, -1.555, z);
  mushroom.scale.setScalar(size);

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.05, 0.17, 9),
    new THREE.MeshStandardMaterial({ color: '#e4d8ae', roughness: 0.72 })
  );
  stem.position.y = 0.085;
  mushroom.add(stem);

  const capMaterial = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.5,
    roughness: 0.38
  });
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), capMaterial);
  cap.scale.set(0.16, 0.095, 0.16);
  cap.position.y = 0.18;
  mushroom.add(cap);
  scene.add(mushroom);
}
addGlowMushroom(-3.9, 1.65, 0.82, '#e2a65e');
addGlowMushroom(3.85, 1.72, 0.74, '#d99d55');
addGlowMushroom(-2.35, 3.45, 0.62, '#d8a1e8');
addGlowMushroom(2.55, 3.42, 0.68, '#e5bd72');

// A few larger mossy stones near the front bank make the new floor feel grounded.
for (const [x, z, scale] of [[-2.65, 3.95, 0.38], [-1.95, 4.25, 0.26], [2.05, 4.2, 0.32], [2.75, 3.95, 0.4]]) {
  const stone = new THREE.Mesh(stoneGeometry, stoneMaterials[0]);
  stone.position.set(x, -1.49, z);
  stone.scale.set(scale, scale * 0.55, scale * 0.82);
  stone.rotation.y = x * 0.4;
  stone.castShadow = true;
  scene.add(stone);
}

// Smaller sunflowers across the garden replace the previous daisy-like props.
function addMiniSunflower(x, z, size, height) {
  const group = new THREE.Group();
  group.position.set(x, -1.54, z);
  group.scale.setScalar(size);

  const miniStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.03, height, 8),
    new THREE.MeshStandardMaterial({ color: '#39794d', roughness: 0.86 })
  );
  miniStem.position.y = height / 2;
  miniStem.castShadow = true;
  group.add(miniStem);

  for (const side of [-1, 1]) {
    const leaf = new THREE.Mesh(
      new THREE.SphereGeometry(1, 14, 10),
      new THREE.MeshStandardMaterial({ color: '#518d57', roughness: 0.75 })
    );
    leaf.scale.set(0.12, 0.055, 0.25);
    leaf.position.set(side * 0.10, height * 0.37, side * 0.045);
    leaf.rotation.y = side * 0.8;
    group.add(leaf);
  }

  const head = new THREE.Group();
  head.position.y = height + 0.015;
  const miniCenter = new THREE.Mesh(
    new THREE.SphereGeometry(0.115, 18, 14),
    new THREE.MeshStandardMaterial({ color: '#52301b', roughness: 0.8 })
  );
  miniCenter.scale.y = 0.48;
  head.add(miniCenter);

  const miniPetalMaterial = new THREE.MeshStandardMaterial({
    color: '#f4b52e',
    roughness: 0.48,
    emissive: '#a95e0a',
    emissiveIntensity: 0.08,
    side: THREE.DoubleSide
  });
  for (let i = 0; i < 12; i++) {
    const angle = i / 12 * Math.PI * 2;
    const petal = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 9), miniPetalMaterial);
    petal.scale.set(0.68, 0.22, 1.55);
    petal.position.set(Math.sin(angle) * 0.105, 0.008, Math.cos(angle) * 0.105);
    petal.rotation.y = angle;
    head.add(petal);
  }
  group.add(head);
  group.userData.head = head;
  scene.add(group);
  return group;
}

const miniFlowers = [];
for (let i = 0; i < 10; i++) {
  const angle = i / 10 * Math.PI * 2 + 0.18;
  const radius = 2.55 + (i % 3) * 0.52;
  const size = 0.48 + (i % 4) * 0.09;
  const height = 0.38 + (i % 3) * 0.12;
  miniFlowers.push(addMiniSunflower(Math.sin(angle) * radius, Math.cos(angle) * radius, size, height));
}

// A tiny cinematic sky full of warm pollen and distant stars.
const particleCount = 390;
const particlePositions = new Float32Array(particleCount * 3);
const particleSpeeds = [];
for (let i = 0; i < particleCount; i++) {
  const radius = 1.65 + Math.random() * 3.6;
  const angle = Math.random() * Math.PI * 2;
  particlePositions[i * 3] = Math.cos(angle) * radius;
  particlePositions[i * 3 + 1] = -0.8 + Math.random() * 4.2;
  particlePositions[i * 3 + 2] = Math.sin(angle) * radius;
  particleSpeeds.push(0.12 + Math.random() * 0.38);
}
const particleGeometry = new THREE.BufferGeometry();
particleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
const particleMaterial = new THREE.PointsMaterial({
  color: '#ffd98e',
  size: 0.034,
  transparent: true,
  opacity: 0.88,
  sizeAttenuation: true,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  toneMapped: false
});
const particles = new THREE.Points(particleGeometry, particleMaterial);
scene.add(particles);

const starCount = 155;
const starPositions = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  starPositions[i * 3] = (Math.random() - 0.5) * 17;
  starPositions[i * 3 + 1] = Math.random() * 7 - 0.2;
  starPositions[i * 3 + 2] = -2.2 - Math.random() * 10;
}
const starGeometry = new THREE.BufferGeometry();
starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
const starMaterial = new THREE.PointsMaterial({
  color: '#f5e6ff',
  size: 0.018,
  transparent: true,
  opacity: 0.68,
  depthWrite: false
});
scene.add(new THREE.Points(starGeometry, starMaterial));

// Real 3D butterflies: translucent sculpted wings that flap and orbit the bloom.
function createButterfly(color, phase, radius, height, speed, scale = 1) {
  const butterfly = new THREE.Group();
  butterfly.scale.setScalar(scale);

  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.bezierCurveTo(0.08, 0.15, 0.18, 0.56, 0.5, 0.58);
  wingShape.bezierCurveTo(0.78, 0.60, 0.72, 0.22, 0.30, 0.035);
  wingShape.bezierCurveTo(0.16, -0.01, 0.07, -0.03, 0, 0);
  const wingGeometry = new THREE.ShapeGeometry(wingShape, 18);
  const wingMaterial = new THREE.MeshPhysicalMaterial({
    color,
    transparent: true,
    opacity: 0.86,
    side: THREE.DoubleSide,
    roughness: 0.32,
    clearcoat: 0.8,
    emissive: color,
    emissiveIntensity: 0.16,
    depthWrite: false
  });

  const rightPivot = new THREE.Group();
  rightPivot.position.x = 0.015;
  const rightWing = new THREE.Mesh(wingGeometry, wingMaterial);
  rightWing.position.z = 0.015;
  rightPivot.add(rightWing);
  butterfly.add(rightPivot);

  const leftPivot = new THREE.Group();
  leftPivot.position.x = -0.015;
  const leftWing = new THREE.Mesh(wingGeometry, wingMaterial);
  leftWing.scale.x = -1;
  leftWing.position.z = 0.012;
  leftPivot.add(leftWing);
  butterfly.add(leftPivot);

  const bodyMaterial = new THREE.MeshStandardMaterial({ color: '#30202b', roughness: 0.5, metalness: 0.1 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.36, 9), bodyMaterial);
  body.position.y = 0.08;
  butterfly.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), bodyMaterial);
  head.position.y = 0.28;
  butterfly.add(head);

  const antennaMaterial = new THREE.MeshStandardMaterial({ color: '#dfc5df', roughness: 0.55 });
  for (const side of [-1, 1]) {
    const antennaCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.018, 0.30, 0),
      new THREE.Vector3(side * 0.09, 0.42, 0),
      new THREE.Vector3(side * 0.13, 0.48, 0.015)
    ]);
    butterfly.add(new THREE.Mesh(new THREE.TubeGeometry(antennaCurve, 8, 0.006, 4, false), antennaMaterial));
  }

  butterfly.userData = {
    phase, radius, height, speed, rightPivot, leftPivot
  };
  scene.add(butterfly);
  butterflies.push(butterfly);
  return butterfly;
}
createButterfly('#f6a2d1', 0.3, 2.3, 2.05, 0.42, 0.72);
createButterfly('#ffd16e', 2.7, 2.75, 2.55, 0.34, 0.62);
createButterfly('#a9a0ff', 4.8, 3.15, 1.85, 0.29, 0.58);

// Bloom animation and palette controls.
function bloomAgain() {
  bloomStartedAt = performance.now();
  petalGroups.forEach((petal, index) => {
    petal.scale.setScalar(0.001);
    petal.userData.delay = (index % 34) * 20;
  });
}

function setPalette(name) {
  if (!palettes[name]) return;
  currentPalette = name;
  keyLight.color.set(name === 'ice' ? '#d4efff' : name === 'gold' ? '#fff0c6' : '#ffd6e8');
  fillLight.color.set(palettes[name].glow);
  particleMaterial.color.set(name === 'gold' ? '#ffdc8b' : palettes[name].inner);
  diskMaterial.color.set(palettes[name].center);
  petalMaterials.forEach(material => {
    material.emissive.set(palettes[name].outer);
    material.emissiveIntensity = name === 'gold' ? 0.055 : 0.035;
  });
  // Rebuild vertex-coloured petals with the selected palette.
  const oldName = currentPalette;
  clearPetals();
  createPetalLayer(34, 1.38, 0.205, 0.445, 0, 0, 0.20);
  createPetalLayer(30, 1.20, 0.185, 0.455, Math.PI / 34, 95, 0.17);
  createPetalLayer(26, 0.98, 0.165, 0.465, Math.PI / 26, 190, 0.14);
  bloomStartedAt = performance.now();
  paletteButtons.forEach(button => button.classList.toggle('active', button.dataset.color === name));
}
paletteButtons.forEach(button => button.addEventListener('click', () => setPalette(button.dataset.color)));

function createPollenBurst() {
  const count = 90;
  const positions = new Float32Array(count * 3);
  const velocities = [];
  const origin = flowerHead.getWorldPosition(new THREE.Vector3());
  for (let i = 0; i < count; i++) {
    const radius = 0.16 + Math.random() * 0.45;
    const angle = Math.random() * Math.PI * 2;
    positions[i * 3] = origin.x + Math.cos(angle) * radius;
    positions[i * 3 + 1] = origin.y + 0.1 + (Math.random() - 0.5) * 0.28;
    positions[i * 3 + 2] = origin.z + Math.sin(angle) * radius;
    velocities.push(new THREE.Vector3(
      (Math.random() - 0.5) * 1.45,
      0.45 + Math.random() * 1.6,
      (Math.random() - 0.5) * 1.45
    ));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: '#ffdf91',
    size: 0.052,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false
  });
  const burst = new THREE.Points(geometry, material);
  burst.userData = { velocities, born: performance.now() };
  scene.add(burst);
  activeBursts.push(burst);
}

bloomButton?.addEventListener('click', () => {
  bloomAgain();
  createPollenBurst();
});

rotateButton?.addEventListener('click', () => {
  isRotating = !isRotating;
  rotateButton.textContent = isRotating ? 'Ⅱ' : '▶';
  rotateButton.setAttribute('aria-label', isRotating ? 'Pausar rotación' : 'Reanudar rotación');
  rotateButton.title = isRotating ? 'Pausar rotación' : 'Reanudar rotación';
});

// Pointer movement gently tilts the sunflower. Clicking the model blooms it
// and releases a ring of glowing pollen; clicking a butterfly reveals a message.
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
renderer.domElement.addEventListener('pointermove', event => {
  const rect = renderer.domElement.getBoundingClientRect();
  targetTiltZ = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
  targetTiltX = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
});
renderer.domElement.addEventListener('pointerleave', () => {
  targetTiltX = 0;
  targetTiltZ = 0;
});
renderer.domElement.addEventListener('click', event => {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const butterflyHits = raycaster.intersectObjects(butterflies, true);
  if (butterflyHits.length) {
    const messages = [
      'Que nunca te falten alas para perseguir tus sueños. 🦋',
      'Siempre hay algo hermoso esperando a que lo descubras. ✨',
      'Que tu vida esté llena de momentos que te hagan florecer. 🌻'
    ];
    showMessage(messages[Math.floor(Math.random() * messages.length)]);
    return;
  }
  const flowerHits = raycaster.intersectObject(flowerHead, true);
  if (flowerHits.length) {
    bloomAgain();
    createPollenBurst();
  }
});

// Responsive layout and cinematic postprocessing.
function resize() {
  const width = Math.max(1, mount.clientWidth);
  const height = Math.max(1, mount.clientHeight);
  renderer.setSize(width, height, false);
  composer.setSize(width, height);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// Main animation loop.
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;
  const now = performance.now();

  // Slow camera orbit and floating motion give the scene a cinematic feel.
  const cameraOrbit = elapsed * 0.022;
  camera.position.set(
    3.8 + Math.sin(cameraOrbit) * 0.34,
    8.8 + Math.sin(elapsed * 0.18) * 0.09,
    9.2 + Math.cos(cameraOrbit) * 0.24
  );
  camera.lookAt(0, 0.02, 0);

  if (isRotating) flower.rotation.y += delta * 0.13;
  flower.rotation.x += (targetTiltX * 0.075 - flower.rotation.x) * 0.035;
  flower.rotation.z += (-targetTiltZ * 0.075 - flower.rotation.z) * 0.035;
  flower.position.y = Math.sin(elapsed * 0.75) * 0.025;
  flowerHead.rotation.z = Math.sin(elapsed * 0.8) * 0.012;

  for (let i = 0; i < petalGroups.length; i++) {
    const petal = petalGroups[i];
    const progress = THREE.MathUtils.clamp((now - bloomStartedAt - petal.userData.delay) / 1550, 0, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    petal.scale.setScalar(Math.max(0.001, eased));
    petal.rotation.x = petal.userData.baseRotationX + Math.sin(elapsed * 0.9 + petal.userData.phase) * 0.006;
  }

  for (const leaf of leafPivots) {
    leaf.rotation.x = leaf.userData.baseRotationX + Math.sin(elapsed * 0.75 + leaf.userData.phase) * 0.022;
  }

  const positions = particleGeometry.attributes.position.array;
  for (let i = 0; i < particleCount; i++) {
    positions[i * 3 + 1] += particleSpeeds[i] * delta * 0.20;
    if (positions[i * 3 + 1] > 3.55) positions[i * 3 + 1] = -1.05;
  }
  particleGeometry.attributes.position.needsUpdate = true;
  particles.rotation.y = elapsed * 0.012;

  miniFlowers.forEach((mini, index) => {
    mini.userData.head.rotation.y = Math.sin(elapsed * 0.5 + index) * 0.045;
  });

  butterflies.forEach((butterfly, index) => {
    const data = butterfly.userData;
    const angle = data.phase + elapsed * data.speed;
    butterfly.position.set(
      Math.cos(angle) * data.radius,
      data.height + Math.sin(elapsed * 1.7 + data.phase) * 0.20,
      Math.sin(angle) * data.radius
    );
    butterfly.rotation.y = Math.atan2(camera.position.x - butterfly.position.x, camera.position.z - butterfly.position.z);
    const flap = Math.sin(elapsed * 15 + data.phase) * 0.50;
    data.rightPivot.rotation.z = flap;
    data.leftPivot.rotation.z = -flap;
  });

  for (let i = activeBursts.length - 1; i >= 0; i--) {
    const burst = activeBursts[i];
    const age = (now - burst.userData.born) / 1000;
    const attr = burst.geometry.attributes.position;
    const arr = attr.array;
    const velocity = burst.userData.velocities;
    for (let p = 0; p < velocity.length; p++) {
      arr[p * 3] += velocity[p].x * delta;
      arr[p * 3 + 1] += velocity[p].y * delta;
      arr[p * 3 + 2] += velocity[p].z * delta;
      velocity[p].y -= 1.15 * delta;
    }
    attr.needsUpdate = true;
    burst.material.opacity = Math.max(0, 0.95 * (1 - age / 1.35));
    if (age > 1.4) {
      scene.remove(burst);
      burst.geometry.dispose();
      burst.material.dispose();
      activeBursts.splice(i, 1);
    }
  }

  composer.render();
}
animate();
setTimeout(() => loading?.classList.add('hidden'), 800);

// Message interactions for the floating stars.
function showMessage(message) {
  modalMessage.textContent = message;
  messageModal.hidden = false;
}
$$('[data-message]').forEach(button => {
  button.addEventListener('click', () => showMessage(button.dataset.message || 'Que nunca te falten motivos para florecer. ♡'));
});
$$('[data-close-modal]').forEach(button => button.addEventListener('click', () => {
  messageModal.hidden = true;
}));
messageModal.addEventListener('click', event => {
  if (event.target === messageModal) messageModal.hidden = true;
});

// The opening card can greet the visitor by name.
enterGardenButton.addEventListener('click', () => {
  const recipientName = recipientInput.value.trim().slice(0, 28);
  if (recipientName) {
    const safeName = recipientName.replace(/[&<>"]/g, char => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'
    }[char]));
    $('.hero-title').innerHTML = 'Un jardín<br>para <em>' + safeName + '</em>.';
    $('#introMessage').textContent = recipientName + ', este girasol está aquí para recordarte que siempre hay algo hermoso por descubrir. ♡';
  }
  welcomeScreen.classList.add('is-hidden');
  bloomAgain();
  createPollenBurst();
  setTimeout(() => welcomeScreen.remove(), 950);
});
recipientInput.addEventListener('keydown', event => {
  if (event.key === 'Enter') enterGardenButton.click();
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape') messageModal.hidden = true;
});

window.addEventListener('beforeunload', () => {
  renderer.dispose();
  composer.dispose();
  particleGeometry.dispose();
  particleMaterial.dispose();
  starGeometry.dispose();
  starMaterial.dispose();
  disk.geometry.dispose();
  diskMaterial.dispose();
  diskRim.geometry.dispose();
  stem.geometry.dispose();
  stemMaterial.dispose();
  leafGeometry.dispose();
  leafMaterial.dispose();
  veinMaterial.dispose();
  seedGeometryA.dispose();
  seedGeometryB.dispose();
  seedMaterialA.dispose();
  seedMaterialB.dispose();
  grassGeometry.dispose();
  grassMaterial.dispose();
});
