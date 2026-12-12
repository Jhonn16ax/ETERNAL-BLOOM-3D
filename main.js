import * as THREE from 'three';

const mount = document.querySelector('#scene');
const loading = document.querySelector('#loadingScreen');
const bloomButton = document.querySelector('#bloomButton');
const rotateButton = document.querySelector('#rotateButton');
const swatches = [...document.querySelectorAll('.swatch')];

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
camera.position.set(4.1, 3.8, 7.4);
camera.lookAt(0, 0.75, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
mount.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xcbdcff, 0x26152f, 2.0));
const keyLight = new THREE.DirectionalLight(0xffd6e8, 3.2);
keyLight.position.set(3, 6, 5); scene.add(keyLight);
const rimLight = new THREE.PointLight(0x9d8cff, 32, 12);
rimLight.position.set(-3, 2, -3); scene.add(rimLight);
const fillLight = new THREE.PointLight(0xff8dbd, 18, 10);
fillLight.position.set(1, 1, 4); scene.add(fillLight);

const flower = new THREE.Group();
flower.position.y = 1.55;
scene.add(flower);
const petalGroups = [];
let isRotating = true;
let currentPalette = 'rose';
let targetX = 0;
let targetY = 0;
let bloomStart = performance.now();
let bloomDuration = 1900;

const palettes = {
  rose: { outer: new THREE.Color('#dc5b9a'), inner: new THREE.Color('#ffd0e4'), center: '#f5b64c' },
  violet: { outer: new THREE.Color('#8056c9'), inner: new THREE.Color('#e6c9ff'), center: '#f4c36b' },
  gold: { outer: new THREE.Color('#c77b26'), inner: new THREE.Color('#ffe7a0'), center: '#fff0b0' },
  ice: { outer: new THREE.Color('#5596c9'), inner: new THREE.Color('#d7f4ff'), center: '#f4d77a' }
};

function makePetalGeometry(length, width, curve) {
  const positions = [], colors = [], indices = [];
  const rows = 22, columns = 12;
  const palette = palettes[currentPalette];
  for (let row = 0; row <= rows; row++) {
    const v = row / rows;
    for (let col = 0; col <= columns; col++) {
      const u = (col / columns) * 2 - 1;
      const spread = Math.sin(Math.PI * v) ** 0.72;
      const x = u * width * spread;
      const y = curve * Math.sin(Math.PI * v) + 0.08 * (1 - u * u) * Math.sin(Math.PI * v);
      const z = v * length;
      positions.push(x, y, z);
      const blend = Math.min(1, v * 0.78 + (1 - Math.abs(u)) * 0.12);
      const color = palette.outer.clone().lerp(palette.inner, blend);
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

function clearFlowerHead() {
  while (flower.children.length) {
    const child = flower.children.pop();
    child.traverse?.(node => {
      node.geometry?.dispose?.();
      if (Array.isArray(node.material)) node.material.forEach(m => m.dispose());
      else node.material?.dispose?.();
    });
  }
  petalGroups.length = 0;
}

function createPetalLayer(count, length, width, yOffset, rotationOffset, scale = 1) {
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true, side: THREE.DoubleSide, roughness: 0.34, metalness: 0.02,
    emissive: new THREE.Color(palettes[currentPalette].outer), emissiveIntensity: 0.035
  });
  for (let i = 0; i < count; i++) {
    const petal = new THREE.Group();
    petal.position.y = yOffset;
    petal.rotation.y = (i / count) * Math.PI * 2 + rotationOffset;
    petal.rotation.x = -0.12 - (i % 3) * 0.035;
    petal.rotation.z = (i % 2 ? 1 : -1) * 0.035;
    const mesh = new THREE.Mesh(makePetalGeometry(length, width, 0.18), material);
    mesh.scale.set(scale, 1, 1);
    mesh.castShadow = true;
    petal.add(mesh);
    petal.scale.setScalar(0.001);
    petal.userData.delay = i * 55 + (length < 0.9 ? 330 : 0);
    flower.add(petal);
    petalGroups.push(petal);
  }
}

function createStemAndLeaves() {
  const stemMaterial = new THREE.MeshStandardMaterial({ color: '#397e62', roughness: .7 });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(.045, .065, 3.25, 12), stemMaterial);
  stem.position.set(0, -1.62, 0);
  flower.add(stem);
  const leafMaterial = new THREE.MeshStandardMaterial({ color: '#4b9a70', roughness: .48, side: THREE.DoubleSide });
  [-1, 1].forEach((side, index) => {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), leafMaterial);
    leaf.scale.set(.13, .47, .29);
    leaf.position.set(side * .27, -1.0 - index * .7, 0);
    leaf.rotation.z = side * -.72;
    leaf.rotation.x = side * .2;
    flower.add(leaf);
    const vein = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .62, 6), new THREE.MeshStandardMaterial({ color: '#a5c78a' }));
    vein.position.copy(leaf.position);
    vein.rotation.z = side * -.72;
    vein.scale.y = .7;
    flower.add(vein);
  });
}

function createCenter() {
  const center = new THREE.Mesh(
    new THREE.SphereGeometry(.28, 32, 24),
    new THREE.MeshStandardMaterial({ color: palettes[currentPalette].center, roughness: .48, metalness: .12 })
  );
  center.scale.set(1, .48, 1);
  center.position.y = .08;
  flower.add(center);
  const seedMaterial = new THREE.MeshStandardMaterial({ color: '#fff0bd', roughness: .55 });
  for (let i = 0; i < 95; i++) {
    const r = .08 + Math.random() * .18;
    const a = Math.random() * Math.PI * 2;
    const y = .09 + (Math.random() - .5) * .1;
    const seed = new THREE.Mesh(new THREE.SphereGeometry(.012 + Math.random() * .012, 6, 5), seedMaterial);
    seed.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    flower.add(seed);
  }
}

function buildFlower() {
  clearFlowerHead();
  createStemAndLeaves();
  createPetalLayer(13, 1.42, .43, 0, 0, 1.0);
  createPetalLayer(11, 1.08, .37, .025, .22, .92);
  createPetalLayer(8, .75, .29, .05, .08, .82);
  createCenter();
  bloomStart = performance.now();
}

// Floating particles around the flower.
const particleCount = 260;
const particlePositions = new Float32Array(particleCount * 3);
const particleSpeeds = [];
for (let i = 0; i < particleCount; i++) {
  const radius = 1.7 + Math.random() * 2.5;
  const angle = Math.random() * Math.PI * 2;
  particlePositions[i * 3] = Math.cos(angle) * radius;
  particlePositions[i * 3 + 1] = (Math.random() - .5) * 5.2;
  particlePositions[i * 3 + 2] = Math.sin(angle) * radius;
  particleSpeeds.push(.15 + Math.random() * .35);
}
const particleGeometry = new THREE.BufferGeometry();
particleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
const particleMaterial = new THREE.PointsMaterial({ color: '#f7b8d7', size: .025, transparent: true, opacity: .7, sizeAttenuation: true });
const particles = new THREE.Points(particleGeometry, particleMaterial);
scene.add(particles);

const floorGlow = new THREE.Mesh(
  new THREE.CircleGeometry(2.1, 64),
  new THREE.MeshBasicMaterial({ color: '#a94d91', transparent: true, opacity: .075, side: THREE.DoubleSide })
);
floorGlow.rotation.x = -Math.PI / 2;
floorGlow.position.y = -1.72;
scene.add(floorGlow);

function resize() {
  const width = mount.clientWidth || 1;
  const height = mount.clientHeight || 1;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

function setPalette(name) {
  currentPalette = name;
  const color = palettes[name];
  keyLight.color.set(name === 'ice' ? '#d4efff' : name === 'gold' ? '#ffe0a0' : '#ffd6e8');
  fillLight.color.set(color.outer);
  particleMaterial.color.set(color.inner);
  buildFlower();
  swatches.forEach(button => button.classList.toggle('active', button.dataset.color === name));
}

swatches.forEach(button => button.addEventListener('click', () => setPalette(button.dataset.color)));
bloomButton.addEventListener('click', () => {
  bloomStart = performance.now();
  petalGroups.forEach((petal, index) => {
    petal.scale.setScalar(.001);
    petal.userData.delay = (index % 13) * 55;
  });
});
rotateButton.addEventListener('click', () => {
  isRotating = !isRotating;
  rotateButton.textContent = isRotating ? 'Ⅱ' : '▶';
  rotateButton.setAttribute('aria-label', isRotating ? 'Pausar rotación' : 'Reanudar rotación');
});

function onPointerMove(event) {
  const rect = mount.getBoundingClientRect();
  targetX = ((event.clientX - rect.left) / rect.width - .5) * 2;
  targetY = ((event.clientY - rect.top) / rect.height - .5) * 2;
}
mount.addEventListener('pointermove', onPointerMove);
mount.addEventListener('pointerleave', () => { targetX = 0; targetY = 0; });
mount.addEventListener('click', () => {
  bloomStart = performance.now();
  petalGroups.forEach((petal, index) => { petal.scale.setScalar(.001); petal.userData.delay = (index % 13) * 45; });
});

buildFlower();
resize();

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const elapsed = clock.getElapsedTime();
  const now = performance.now();
  flower.rotation.y += ((isRotating ? elapsed * .10 : flower.rotation.y) - flower.rotation.y) * (isRotating ? .018 : .0);
  flower.rotation.x += (targetY * .12 - flower.rotation.x) * .025;
  flower.rotation.z += (targetX * .12 - flower.rotation.z) * .025;
  flower.position.y = 1.55 + Math.sin(elapsed * .8) * .055;
  petalGroups.forEach(petal => {
    const progress = THREE.MathUtils.clamp((now - bloomStart - petal.userData.delay) / bloomDuration, 0, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    petal.scale.setScalar(Math.max(.001, eased));
  });
  const positions = particleGeometry.attributes.position.array;
  for (let i = 0; i < particleCount; i++) {
    positions[i * 3 + 1] += particleSpeeds[i] * .002;
    if (positions[i * 3 + 1] > 2.8) positions[i * 3 + 1] = -2.8;
  }
  particleGeometry.attributes.position.needsUpdate = true;
  particles.rotation.y = elapsed * .025;
  renderer.render(scene, camera);
}
animate();
setTimeout(() => loading.classList.add('hidden'), 650);

window.addEventListener('beforeunload', () => {
  renderer.dispose();
});