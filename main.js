import * as THREE from 'three';

// ETERNAL BLOOM — interactive garden experience by JHONN.DEV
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
const finalOverlay = $('#finalOverlay');
const soundButton = $('#soundButton');

let recipientName = '';
let isRotating = true;
let currentPalette = 'rose';
let targetX = 0;
let targetZ = 0;
let bloomStartedAt = performance.now();
let soundEngine = null;
let soundOn = false;

const palettes = {
  rose:   { outer: '#d95a9c', inner: '#ffd0e5', center: '#f4ba55', glow: '#f2a8d0' },
  violet: { outer: '#8056c9', inner: '#e6c9ff', center: '#f4c36b', glow: '#b59aff' },
  gold:   { outer: '#c77b26', inner: '#ffe7a0', center: '#fff0b0', glow: '#f5d18b' },
  ice:    { outer: '#5596c9', inner: '#d7f4ff', center: '#f4d77a', glow: '#9cdfff' }
};

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x100d20, 0.038);
const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
camera.position.set(4.5, 3.45, 7.4);
camera.lookAt(0, 0.05, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.28;
renderer.domElement.setAttribute('aria-label', 'Modelo tridimensional de una flor en un jardín mágico');
mount.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xd8dcff, 0x241426, 2.15));
const keyLight = new THREE.DirectionalLight(0xffd9ec, 3.1);
keyLight.position.set(3.5, 7, 5);
scene.add(keyLight);
const rimLight = new THREE.PointLight(0x9d8cff, 30, 14);
rimLight.position.set(-3.5, 2.4, -3);
scene.add(rimLight);
const fillLight = new THREE.PointLight(0xff8dbd, 17, 11);
fillLight.position.set(2, 1.5, 4);
scene.add(fillLight);
const gardenLight = new THREE.PointLight(0x7c79ff, 12, 12);
gardenLight.position.set(0, -0.4, -3.5);
scene.add(gardenLight);

const flower = new THREE.Group();
scene.add(flower);
const flowerHead = new THREE.Group();
flowerHead.position.y = 1.38;
flower.add(flowerHead);
const petalGroups = [];
const petalMaterials = [];
const petalGeometries = [];

function makePetalGeometry(length, width, curve) {
  const positions = [];
  const colors = [];
  const indices = [];
  const rows = 24;
  const columns = 14;
  const outer = new THREE.Color(palettes[currentPalette].outer);
  const inner = new THREE.Color(palettes[currentPalette].inner);
  for (let row = 0; row <= rows; row++) {
    const v = row / rows;
    for (let col = 0; col <= columns; col++) {
      const u = (col / columns) * 2 - 1;
      const spread = Math.pow(Math.sin(Math.PI * v), 0.72);
      const x = u * width * spread;
      const y = curve * Math.sin(Math.PI * v) + .075 * (1 - u * u) * Math.sin(Math.PI * v);
      const z = v * length;
      positions.push(x, y, z);
      const blend = Math.min(1, v * .8 + (1 - Math.abs(u)) * .14);
      const color = outer.clone().lerp(inner, blend);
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

function createPetalLayer(count, length, width, rotationOffset, scale = 1, delayOffset = 0) {
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: .36,
    metalness: .025,
    emissive: new THREE.Color(palettes[currentPalette].outer),
    emissiveIntensity: .045
  });
  petalMaterials.push(material);
  for (let i = 0; i < count; i++) {
    const petal = new THREE.Group();
    petal.rotation.y = i / count * Math.PI * 2 + rotationOffset;
    petal.rotation.x = -.16 - (i % 3) * .045;
    petal.rotation.z = (i % 2 ? 1 : -1) * .025;
    const geometry = makePetalGeometry(length, width, .18);
    petalGeometries.push(geometry);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.scale.set(scale, 1, 1);
    mesh.castShadow = true;
    petal.add(mesh);
    petal.scale.setScalar(.001);
    petal.userData.delay = i * 45 + delayOffset;
    flowerHead.add(petal);
    petalGroups.push(petal);
  }
}

const centerMaterial = new THREE.MeshStandardMaterial({
  color: palettes[currentPalette].center,
  roughness: .44,
  metalness: .13,
  emissive: '#7d4b25',
  emissiveIntensity: .12
});
const center = new THREE.Mesh(new THREE.SphereGeometry(.235, 32, 24), centerMaterial);
center.scale.set(1, .55, 1);
flowerHead.add(center);
const seedMaterial = new THREE.MeshStandardMaterial({ color: '#fff0c5', roughness: .5 });
for (let i = 0; i < 85; i++) {
  const radius = .07 + Math.random() * .15;
  const angle = Math.random() * Math.PI * 2;
  const seed = new THREE.Mesh(
    new THREE.SphereGeometry(.009 + Math.random() * .009, 6, 5),
    seedMaterial
  );
  seed.position.set(Math.cos(angle) * radius, .13 + (Math.random() - .5) * .07, Math.sin(angle) * radius);
  flowerHead.add(seed);
}

const stemMaterial = new THREE.MeshStandardMaterial({ color: '#397e62', roughness: .72 });
const stem = new THREE.Mesh(new THREE.CylinderGeometry(.045, .07, 2.95, 12), stemMaterial);
stem.position.set(0, -.08, 0);
stem.castShadow = true;
flower.add(stem);

const leafMaterial = new THREE.MeshStandardMaterial({ color: '#4d9a70', roughness: .5, side: THREE.DoubleSide });
const veinMaterial = new THREE.MeshStandardMaterial({ color: '#b3d39a', roughness: .7 });
[-1, 1].forEach((side, index) => {
  const leafPivot = new THREE.Group();
  leafPivot.position.set(side * .09, -.64 - index * .42, 0);
  leafPivot.rotation.z = side * -.52;
  const leaf = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), leafMaterial);
  leaf.scale.set(.15, .47, .3);
  leaf.rotation.z = side * -.55;
  leafPivot.add(leaf);
  const vein = new THREE.Mesh(new THREE.CylinderGeometry(.006, .009, .58, 6), veinMaterial);
  vein.position.set(0, .01, .08);
  vein.rotation.z = side * -.55;
  leafPivot.add(vein);
  flower.add(leafPivot);
});

function buildFlower() {
  clearPetals();
  createPetalLayer(15, 1.22, .38, 0, 1, 0);
  createPetalLayer(12, .94, .34, .18, .93, 180);
  createPetalLayer(9, .67, .29, .08, .84, 330);
  bloomStartedAt = performance.now();
}
buildFlower();

// A small ring of luminous flowers makes the central bloom feel like a garden.
function addMiniFlower(x, z, tint, size = 1) {
  const group = new THREE.Group();
  group.position.set(x, -1.48, z);
  group.scale.setScalar(size);
  const miniStem = new THREE.Mesh(
    new THREE.CylinderGeometry(.018, .026, .65, 7),
    new THREE.MeshStandardMaterial({ color: '#397b5e', roughness: .8 })
  );
  miniStem.position.y = .28;
  group.add(miniStem);
  const petalMaterial = new THREE.MeshStandardMaterial({ color: tint, roughness: .4, emissive: tint, emissiveIntensity: .11, side: THREE.DoubleSide });
  for (let i = 0; i < 7; i++) {
    const petal = new THREE.Mesh(new THREE.SphereGeometry(.105, 12, 8), petalMaterial);
    petal.scale.set(.7, .28, 1.45);
    petal.position.y = .66;
    petal.rotation.y = i / 7 * Math.PI * 2;
    petal.rotation.x = -.16;
    group.add(petal);
  }
  const heart = new THREE.Mesh(new THREE.SphereGeometry(.075, 12, 10), new THREE.MeshStandardMaterial({ color: '#f7d58b', emissive: '#b77b2d', emissiveIntensity: .12 }));
  heart.position.y = .68;
  group.add(heart);
  scene.add(group);
  return group;
}
const miniFlowers = [];
const miniColors = ['#d783b5', '#a998ed', '#e9c78d', '#91c6dc', '#d78cc5', '#9c9aeb'];
for (let i = 0; i < 11; i++) {
  const angle = i / 11 * Math.PI * 2 + .2;
  const radius = 2.5 + (i % 3) * .22;
  miniFlowers.push(addMiniFlower(Math.cos(angle) * radius, Math.sin(angle) * radius, miniColors[i % miniColors.length], .66 + (i % 4) * .1));
}

// Ground platform, orbital lines and glowing points.
const ground = new THREE.Mesh(
  new THREE.CircleGeometry(4.15, 96),
  new THREE.MeshBasicMaterial({ color: '#20182d', transparent: true, opacity: .54, side: THREE.DoubleSide })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -1.53;
scene.add(ground);
const gardenRing = new THREE.Mesh(
  new THREE.TorusGeometry(3.5, .008, 6, 120),
  new THREE.MeshBasicMaterial({ color: '#be8bb9', transparent: true, opacity: .33 })
);
gardenRing.rotation.x = Math.PI / 2;
gardenRing.position.y = -1.5;
scene.add(gardenRing);
const innerRing = new THREE.Mesh(
  new THREE.TorusGeometry(2.25, .006, 6, 100),
  new THREE.MeshBasicMaterial({ color: '#9a91d6', transparent: true, opacity: .3 })
);
innerRing.rotation.x = Math.PI / 2;
innerRing.position.y = -1.49;
scene.add(innerRing);

// Fireflies and star dust.
const particleCount = 260;
const particlePositions = new Float32Array(particleCount * 3);
const particleSpeeds = [];
for (let i = 0; i < particleCount; i++) {
  const radius = 1.5 + Math.random() * 3.2;
  const angle = Math.random() * Math.PI * 2;
  particlePositions[i * 3] = Math.cos(angle) * radius;
  particlePositions[i * 3 + 1] = (Math.random() - .5) * 4.5;
  particlePositions[i * 3 + 2] = Math.sin(angle) * radius;
  particleSpeeds.push(.12 + Math.random() * .3);
}
const particleGeometry = new THREE.BufferGeometry();
particleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
const particleMaterial = new THREE.PointsMaterial({ color: '#f5c3df', size: .026, transparent: true, opacity: .82, sizeAttenuation: true });
const particles = new THREE.Points(particleGeometry, particleMaterial);
scene.add(particles);

// A few tiny star points in the distance.
const starCount = 115;
const starPositions = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  starPositions[i * 3] = (Math.random() - .5) * 15;
  starPositions[i * 3 + 1] = Math.random() * 6 - .5;
  starPositions[i * 3 + 2] = -2 - Math.random() * 9;
}
const starGeometry = new THREE.BufferGeometry();
starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
const stars = new THREE.Points(starGeometry, new THREE.PointsMaterial({ color: '#fff0fb', size: .022, transparent: true, opacity: .72 }));
scene.add(stars);

function resize() {
  const width = Math.max(1, mount.clientWidth);
  const height = Math.max(1, mount.clientHeight);
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

function setPalette(name) {
  if (!palettes[name]) return;
  currentPalette = name;
  keyLight.color.set(name === 'ice' ? '#d4efff' : name === 'gold' ? '#ffe0a0' : '#ffd6e8');
  fillLight.color.set(palettes[name].glow);
  particleMaterial.color.set(palettes[name].inner);
  centerMaterial.color.set(palettes[name].center);
  buildFlower();
  paletteButtons.forEach(button => button.classList.toggle('active', button.dataset.color === name));
}
paletteButtons.forEach(button => button.addEventListener('click', () => setPalette(button.dataset.color)));

function bloomAgain() {
  bloomStartedAt = performance.now();
  petalGroups.forEach((petal, index) => {
    petal.scale.setScalar(.001);
    petal.userData.delay = (index % 15) * 42;
  });
}
bloomButton?.addEventListener('click', bloomAgain);
rotateButton?.addEventListener('click', () => {
  isRotating = !isRotating;
  rotateButton.textContent = isRotating ? 'Ⅱ' : '▶';
  rotateButton.setAttribute('aria-label', isRotating ? 'Pausar rotación' : 'Reanudar rotación');
  rotateButton.title = isRotating ? 'Pausar rotación' : 'Reanudar rotación';
});

// Gentle mouse/touch movement gives the bloom a responsive, living feel.
mount.addEventListener('pointermove', event => {
  const rect = mount.getBoundingClientRect();
  targetZ = ((event.clientX - rect.left) / rect.width - .5) * 2;
  targetX = ((event.clientY - rect.top) / rect.height - .5) * 2;
});
mount.addEventListener('pointerleave', () => { targetX = 0; targetZ = 0; });
mount.addEventListener('click', event => {
  if (event.target === renderer.domElement) bloomAgain();
});

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const elapsed = clock.getElapsedTime();
  const now = performance.now();
  if (isRotating) flower.rotation.y += .0032;
  flower.rotation.x += (targetX * .1 - flower.rotation.x) * .025;
  flower.rotation.z += (-targetZ * .1 - flower.rotation.z) * .025;
  flower.position.y = Math.sin(elapsed * .75) * .045;
  for (const petal of petalGroups) {
    const progress = THREE.MathUtils.clamp((now - bloomStartedAt - petal.userData.delay) / 1650, 0, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    petal.scale.setScalar(Math.max(.001, eased));
  }
  const positions = particleGeometry.attributes.position.array;
  for (let i = 0; i < particleCount; i++) {
    positions[i * 3 + 1] += particleSpeeds[i] * .002;
    if (positions[i * 3 + 1] > 2.5) positions[i * 3 + 1] = -2.6;
  }
  particleGeometry.attributes.position.needsUpdate = true;
  particles.rotation.y = elapsed * .018;
  miniFlowers.forEach((mini, index) => {
    mini.rotation.y += .001 + (index % 3) * .00035;
    mini.position.y = -1.48 + Math.sin(elapsed * .8 + index) * .025;
  });
  renderer.render(scene, camera);
}
animate();
setTimeout(() => loading?.classList.add('hidden'), 750);

// Message discovery: stars, cards and butterflies all open the same beautiful modal.
function showMessage(message) {
  modalMessage.textContent = message;
  messageModal.hidden = false;
}
$$('[data-message]').forEach(button => {
  button.addEventListener('click', () => showMessage(button.dataset.message || 'Que nunca te falten motivos para florecer. ♡'));
});
$$('[data-close-modal]').forEach(button => button.addEventListener('click', () => { messageModal.hidden = true; }));
messageModal.addEventListener('click', event => { if (event.target === messageModal) messageModal.hidden = true; });
$$('.butterfly').forEach((butterfly, index) => {
  const open = () => showMessage(index === 0
    ? 'Como una mariposa, nunca dejes de descubrir lo bonito que hay en ti. 🦋'
    : 'Que siempre tengas alas para perseguir tus sueños y un jardín donde descansar. ✨');
  butterfly.addEventListener('click', open);
  butterfly.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(); } });
});

// The opening letter can greet the recipient by name without requiring a name.
enterGardenButton.addEventListener('click', () => {
  recipientName = recipientInput.value.trim().slice(0, 28);
  if (recipientName) {
    $('.hero-title').innerHTML = 'Un jardín<br>para <em>' + recipientName.replace(/[&<>"]/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[char])) + '</em>.';
    $('#introMessage').textContent = recipientName + ', esta flor es para ti: porque hay personas que iluminan los días más simples y hacen que todo florezca. Nunca olvides lo especial que eres. ♡';
    $('#finalTitle').textContent = 'Para ' + recipientName + ', con cariño.';
  }
  welcomeScreen.classList.add('is-hidden');
  document.body.classList.remove('welcome-open');
  bloomAgain();
  setTimeout(() => welcomeScreen.remove(), 950);
});
recipientInput.addEventListener('keydown', event => {
  if (event.key === 'Enter') enterGardenButton.click();
});

// Upload your own photos into the three memory frames. Images stay in this browser tab.
const photoInputs = [
  ['#photoOne', '#previewOne'],
  ['#photoTwo', '#previewTwo'],
  ['#photoThree', '#previewThree']
];
photoInputs.forEach(([inputSelector, previewSelector]) => {
  const input = $(inputSelector);
  const preview = $(previewSelector);
  input.addEventListener('change', () => {
    const file = input.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showMessage('Elige un archivo de imagen para decorar este recuerdo. ♡');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      showMessage('La fotografía debe pesar menos de 8 MB para que la página siga cargando rápido.');
      input.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      preview.style.backgroundImage = 'url("' + reader.result + '")';
      preview.classList.add('has-image');
      const placeholder = $('.photo-placeholder', preview);
      if (placeholder) placeholder.remove();
    };
    reader.readAsDataURL(file);
  });
});

// A gentle synthesized ambient pad (no external song or copyrighted recording).
function createAmbientSound() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) {
    showMessage('Este navegador no permite reproducir el sonido ambiental. La experiencia 3D sigue funcionando normalmente. ♡');
    return false;
  }
  const context = new AudioContextClass();
  const master = context.createGain();
  master.gain.value = 0.0001;
  master.connect(context.destination);
  const notes = [130.81, 196, 261.63];
  const oscillators = notes.map((frequency, index) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = index === 1 ? 'triangle' : 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.value = index === 0 ? .15 : .075;
    oscillator.connect(gain).connect(master);
    oscillator.start();
    return oscillator;
  });
  context.resume();
  master.gain.setTargetAtTime(.022, context.currentTime, .9);
  soundEngine = { context, master, oscillators };
  return true;
}
soundButton.addEventListener('click', async () => {
  if (!soundEngine) {
    soundOn = createAmbientSound();
  } else {
    soundOn = !soundOn;
    await soundEngine.context.resume();
    soundEngine.master.gain.setTargetAtTime(soundOn ? .022 : .0001, soundEngine.context.currentTime, .7);
  }
  soundButton.querySelector('.sound-label').textContent = soundOn ? 'SONIDO ON' : 'SONIDO OFF';
  soundButton.setAttribute('aria-label', soundOn ? 'Desactivar música ambiental' : 'Activar música ambiental');
  soundButton.classList.toggle('sound-active', soundOn);
});

// Closing and opening the final surprise.
$('#finalSurpriseButton').addEventListener('click', () => { finalOverlay.hidden = false; });
$('#closeFinal').addEventListener('click', () => { finalOverlay.hidden = true; });
finalOverlay.addEventListener('click', event => { if (event.target === finalOverlay) finalOverlay.hidden = true; });
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    messageModal.hidden = true;
    finalOverlay.hidden = true;
  }
});

window.addEventListener('beforeunload', () => {
  renderer.dispose();
  particleGeometry.dispose();
  particleMaterial.dispose();
  starGeometry.dispose();
  center.geometry.dispose();
  centerMaterial.dispose();
  seedMaterial.dispose();
  stem.geometry.dispose();
  stemMaterial.dispose();
});
