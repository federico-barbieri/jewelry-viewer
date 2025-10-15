import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import QRCode from 'qrcode';

// Generate QR code for mobile access
window.addEventListener('load', () => {
  const currentUrl = window.location.href;
  const qrContainer = document.getElementById('qr-code');
  
  if (qrContainer && window.innerWidth > 768) {
    QRCode.toCanvas(currentUrl, { width: 150 }, (error, canvas) => {
      if (!error) {
        qrContainer.appendChild(canvas);
      }
    });
  }
});



// ============================================
// SCENE SETUP
// ============================================

const container = document.getElementById('viewer-container');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1a1a2e);

// Camera
const camera = new THREE.PerspectiveCamera(
  45,
  container.clientWidth / container.clientHeight,
  0.1,
  1000
);
camera.position.set(0, 3, 8);

// Renderer
const renderer = new THREE.WebGLRenderer({ 
    antialias: true,
    alpha: true 
  });
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace; 
  container.appendChild(renderer.domElement);

// Controls
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.minDistance = 3;
controls.maxDistance = 15;

// ============================================
// LIGHTING (This is KEY for jewelry)
// ============================================

const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
scene.add(ambientLight);

const mainLight = new THREE.DirectionalLight(0xffffff, 1.5);
mainLight.position.set(5, 5, 5);
scene.add(mainLight);

const fillLight = new THREE.DirectionalLight(0xffffff, 0.5);
fillLight.position.set(-5, 0, -5);
scene.add(fillLight);

const topLight = new THREE.PointLight(0xffffff, 0.8);
topLight.position.set(0, 10, 0);
scene.add(topLight);

// ============================================
// ENVIRONMENT MAP
// ============================================

const hdrLoader = new HDRLoader();
hdrLoader.load(
  'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/aerodynamics_workshop_1k.hdr',
  (texture) => {
    texture.mapping = THREE.EquirectangularReflectionMapping;
    scene.environment = texture;
    // scene.background = texture;
    scene.background = new THREE.Color(0xffffff);
  },
  undefined,
  (error) => {
    console.error('Error loading environment map:', error);
  }
);

// ============================================
// PARAMETRIC RING GENERATOR
// ============================================

function createRing(options = {}) {
  const {
    innerRadius = 1.2,
    bandThickness = 0.18,
    gemSize = 0.35,
    metalColor = 0xFFD700,
    gemColor = 0x4169e1
  } = options;

  const group = new THREE.Group();

  // Ring Band
  const bandGeometry = new THREE.TorusGeometry(
    innerRadius,
    bandThickness,
    32,
    100
  );

  const metalMaterial = new THREE.MeshStandardMaterial({
    color: metalColor,
    metalness: 1.0,
    roughness: 0.1,
    envMapIntensity: 2.0 
  });

  const band = new THREE.Mesh(bandGeometry, metalMaterial);
  band.rotation.x = Math.PI / 2;
  group.add(band);

  // Gem (Diamond-ish)
  const gemGeometry = new THREE.OctahedronGeometry(gemSize, 0);
  
  const gemMaterial = new THREE.MeshPhysicalMaterial({
    color: gemColor,
    metalness: 0,
    roughness: 0,
    transmission: 0.95,
    thickness: 0.5,
    envMapIntensity: 3.0,
    clearcoat: 1,
    clearcoatRoughness: 0,
    ior: 2.4  // Index of refraction for diamond
  });

  const gem = new THREE.Mesh(gemGeometry, gemMaterial);
  gem.position.y = bandThickness + gemSize * 0.7;
  gem.rotation.y = Math.PI / 4;
  group.add(gem);

  // Prongs (simple cylinders)
  const prongGeometry = new THREE.CylinderGeometry(0.04, 0.04, gemSize * 1.2, 8);
  const prongPositions = [
    [gemSize * 0.7, 0, 0],
    [-gemSize * 0.7, 0, 0],
    [0, 0, gemSize * 0.7],
    [0, 0, -gemSize * 0.7]
  ];

  prongPositions.forEach(([x, y, z]) => {
    const prong = new THREE.Mesh(prongGeometry, metalMaterial);
    prong.position.set(x, bandThickness + gemSize * 0.5, z);
    group.add(prong);
  });

  // Store materials for later updates
  group.userData.metalMaterial = metalMaterial;
  group.userData.gemMaterial = gemMaterial;

  return group;
}

function createPendant(options = {}) {
  const {
    chainLength = 3,
    gemSize = 0.5,
    metalColor = 0xFFD700,
    gemColor = 0xff1493  // Pink diamond
  } = options;

  const group = new THREE.Group();

  // Chain (simplified - just a curve)
  const chainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-chainLength/2, 2, 0),
    new THREE.Vector3(-chainLength/4, 1.8, 0.2),
    new THREE.Vector3(0, 1.5, 0),
    new THREE.Vector3(chainLength/4, 1.8, -0.2),
    new THREE.Vector3(chainLength/2, 2, 0)
  ]);

  const chainGeometry = new THREE.TubeGeometry(chainCurve, 64, 0.02, 8, false);
  const metalMaterial = new THREE.MeshStandardMaterial({
    color: metalColor,
    metalness: 1.0,
    roughness: 0.1,
    envMapIntensity: 2.0
  });

  const chain = new THREE.Mesh(chainGeometry, metalMaterial);
  group.add(chain);

  // Pendant setting (teardrop shape)
  const settingGeometry = new THREE.SphereGeometry(gemSize * 0.8, 32, 32);
  settingGeometry.scale(1, 1.3, 0.5);
  const setting = new THREE.Mesh(settingGeometry, metalMaterial);
  setting.position.y = 0.5;
  group.add(setting);

  // Main gem (heart-shaped approximation)
  const gemGeometry = new THREE.SphereGeometry(gemSize, 32, 32);
  gemGeometry.scale(1, 1.2, 0.8);
  
  const gemMaterial = new THREE.MeshPhysicalMaterial({
    color: gemColor,
    metalness: 0,
    roughness: 0,
    transmission: 0.95,
    thickness: 0.5,
    envMapIntensity: 3.0,
    clearcoat: 1,
    clearcoatRoughness: 0,
    ior: 2.4  // Index of refraction for diamond
  });

  const gem = new THREE.Mesh(gemGeometry, gemMaterial);
  gem.position.y = 0.5;
  group.add(gem);

  // Small accent gems
  for (let i = 0; i < 3; i++) {
    const accentGeo = new THREE.SphereGeometry(0.08, 16, 16);
    const accent = new THREE.Mesh(accentGeo, gemMaterial);
    accent.position.set(
      (i - 1) * 0.25,
      0.5 + gemSize * 0.8 + (i === 1 ? 0.1 : 0),
      0.3
    );
    group.add(accent);
  }

  group.userData.metalMaterial = metalMaterial;
  group.userData.gemMaterial = gemMaterial;

  return group;
}

function createEarrings(options = {}) {
  const {
    metalColor = 0xFFD700,
    gemColor = 0x00ff00  // Emerald
  } = options;

  const group = new THREE.Group();

  // Create two earrings
  for (let side = -1; side <= 1; side += 2) {
    const earring = new THREE.Group();

    // Hook
    const hookCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, 0.5, 0),
      new THREE.Vector3(0.2 * side, 0.7, 0),
      new THREE.Vector3(0.3 * side, 0.5, 0)
    );

    const hookGeometry = new THREE.TubeGeometry(hookCurve, 20, 0.03, 8, false);
    const metalMaterial = new THREE.MeshStandardMaterial({
        color: metalColor,
        metalness: 1.0,
        roughness: 0.1,
        envMapIntensity: 2.0
      });

    const hook = new THREE.Mesh(hookGeometry, metalMaterial);
    earring.add(hook);

    // Drop/dangle part
    const dropGeometry = new THREE.CylinderGeometry(0.05, 0.08, 0.8, 16);
    const drop = new THREE.Mesh(dropGeometry, metalMaterial);
    drop.position.y = -0.2;
    earring.add(drop);

    // Gem at bottom
    const gemGeometry = new THREE.OctahedronGeometry(0.25, 0);
    const gemMaterial = new THREE.MeshPhysicalMaterial({
        color: gemColor,
        metalness: 0,
        roughness: 0,
        transmission: 0.95,
        thickness: 0.5,
        envMapIntensity: 3.0,
        clearcoat: 1,
        clearcoatRoughness: 0,
        ior: 2.4  // Index of refraction for diamond
      });

    const gem = new THREE.Mesh(gemGeometry, gemMaterial);
    gem.position.y = -0.7;
    gem.rotation.y = Math.PI / 4;
    earring.add(gem);

    earring.position.x = side * 1.5;
    group.add(earring);

    // Store materials
    if (side === -1) {
      group.userData.metalMaterial = metalMaterial;
      group.userData.gemMaterial = gemMaterial;
    }
  }

  return group;
}

// ============================================
// JEWELRY MANAGEMENT
// ============================================

let autoRotate = true;

const metalColors = {
  'gold': 0xFFD700,
  'silver': 0xC0C0C0,
  'rose-gold': 0xB76E79
};

const jewelryTypes = {
  'ring': createRing,
  'pendant': createPendant,
  'earrings': createEarrings
};

let currentJewelry = createRing();
scene.add(currentJewelry);

// Jewelry type switcher
const jewelryButtons = document.querySelectorAll('.jewelry-btn');
const metalButtons = document.querySelectorAll('.metal-btn');

jewelryButtons.forEach(btn => {
  btn.addEventListener('click', async () => {  // ADD async here!
    jewelryButtons.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    // Remove old jewelry
    scene.remove(currentJewelry);

    // Create new jewelry
    const type = btn.dataset.jewelry;
    const createFunc = jewelryTypes[type];
    
    // Get current metal color from active button
    const activeMetal = document.querySelector('.metal-btn.active');
    const metalColor = metalColors[activeMetal.dataset.metal];
    
    currentJewelry = createFunc({ metalColor });
    scene.add(currentJewelry);
    
    autoRotate = true;
    
    // UPDATE AR MODEL - ADD THIS!
    await updateARModel();
  });
});

// Metal color switcher
metalButtons.forEach(btn => {
    btn.addEventListener('click', async () => {  // ADD async here!
      metalButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
  
      const metalType = btn.dataset.metal;
      const newColor = metalColors[metalType];
      
      if (currentJewelry.userData.metalMaterial) {
        currentJewelry.userData.metalMaterial.color.setHex(newColor);
      }
      
      autoRotate = false;
      
      // UPDATE AR MODEL - ADD THIS!
      await updateARModel();
    });
  });

// ============================================
// ANIMATION LOOP
// ============================================

function animate() {
  requestAnimationFrame(animate);

  // Subtle auto-rotation
  if (autoRotate) {
    currentJewelry.rotation.y += 0.005;  // Changed from currentRing to currentJewelry
  }

  controls.update();
  renderer.render(scene, camera);
}

animate();

// ============================================
// RESPONSIVE
// ============================================

window.addEventListener('resize', () => {
  camera.aspect = container.clientWidth / container.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(container.clientWidth, container.clientHeight);
});

// Stop auto-rotate when user interacts with controls
controls.addEventListener('start', () => {
  autoRotate = false;
});


// ============================================
// PRODUCT FORM SYSTEM
// ============================================

const productForm = document.getElementById('product-form');
const productsGrid = document.getElementById('products-grid');
const productCount = document.getElementById('product-count');
const sizeScale = document.getElementById('size-scale');
const sizeValue = document.getElementById('size-value');

// Store generated products
let products = [];

// Gem color mapping
const gemColors = {
  'diamond': 0x4169e1,
  'ruby': 0xff0000,
  'emerald': 0x00ff00,
  'sapphire': 0x0f52ba,
  'pink-diamond': 0xff1493
};

// Update size slider display
sizeScale.addEventListener('input', (e) => {
  sizeValue.textContent = `${e.target.value}x`;
});

// Handle form submission
productForm.addEventListener('submit', (e) => {
  e.preventDefault();
  
  // Get form values
  const productData = {
    id: Date.now(), // Simple ID generation
    name: document.getElementById('product-name').value,
    jewelryType: document.getElementById('jewelry-type').value,
    metalType: document.getElementById('metal-type').value,
    gemType: document.getElementById('gem-type').value,
    scale: parseFloat(document.getElementById('size-scale').value),
    price: document.getElementById('product-price').value || 'N/A'
  };

  // Add to products array
  products.push(productData);
  
  // Generate and display the 3D model
  generateProductModel(productData);
  
  // Add to product grid
  addProductCard(productData);
  
  // Update count
  productCount.textContent = products.length;
  
  // Reset form
  productForm.reset();
  sizeValue.textContent = '1.0x';
  
  // Show success feedback
  showSuccessMessage(productData.name);
});

async function generateProductModel(data) {  // ADD async here!
    // Remove current jewelry
    scene.remove(currentJewelry);
    
    // Get the creation function
    const createFunc = jewelryTypes[data.jewelryType];
    
    // Get colors
    const metalColor = metalColors[data.metalType];
    const gemColor = gemColors[data.gemType];
    
    // Create jewelry with custom parameters
    currentJewelry = createFunc({ 
      metalColor, 
      gemColor 
    });
    
    // Apply scale
    currentJewelry.scale.set(data.scale, data.scale, data.scale);
    
    // Add to scene
    scene.add(currentJewelry);
    
    // Reset auto-rotation
    autoRotate = true;
    
    // Update manual controls to match
    document.querySelectorAll('.jewelry-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.jewelry === data.jewelryType);
    });
    
    document.querySelectorAll('.metal-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.metal === data.metalType);
    });
    
    // UPDATE AR MODEL - ADD THIS!
    await updateARModel();
  }

function addProductCard(data) {
  const card = document.createElement('div');
  card.className = 'product-card active';
  card.dataset.productId = data.id;
  
  card.innerHTML = `
    <h4>${data.name}</h4>
    <p><strong>Type:</strong> ${capitalize(data.jewelryType)}</p>
    <p><strong>Metal:</strong> ${capitalize(data.metalType.replace('-', ' '))}</p>
    <p><strong>Gem:</strong> ${capitalize(data.gemType.replace('-', ' '))}</p>
    <p class="price">$${data.price}</p>
    <span class="product-badge">Just Generated</span>
  `;
  
  // Click to view this product
  card.addEventListener('click', () => {
    // Remove active from all cards
    document.querySelectorAll('.product-card').forEach(c => {
      c.classList.remove('active');
      c.querySelector('.product-badge').textContent = 'View';
    });
    
    // Set this card as active
    card.classList.add('active');
    card.querySelector('.product-badge').textContent = 'Viewing';
    
    // Regenerate this product's 3D model
    generateProductModel(data);
  });
  
  // Add to grid (newest first)
  productsGrid.insertBefore(card, productsGrid.firstChild);
  
  // Remove "Just Generated" badge after 3 seconds
  setTimeout(() => {
    const badge = card.querySelector('.product-badge');
    if (badge) badge.textContent = 'View';
  }, 3000);
}

function showSuccessMessage(productName) {
  // Create temporary success message
  const message = document.createElement('div');
  message.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    padding: 1rem 1.5rem;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.2);
    z-index: 1000;
    animation: slideIn 0.3s ease-out;
  `;
  message.textContent = `✓ "${productName}" generated successfully!`;
  
  document.body.appendChild(message);
  
  // Remove after 3 seconds
  setTimeout(() => {
    message.style.animation = 'slideOut 0.3s ease-out';
    setTimeout(() => message.remove(), 300);
  }, 3000);
}

function capitalize(str) {
  return str.split('-').map(word => 
    word.charAt(0).toUpperCase() + word.slice(1)
  ).join(' ');
}

// Add animations to CSS (add this to your style.css)
const style = document.createElement('style');
style.textContent = `
  @keyframes slideIn {
    from {
      transform: translateX(400px);
      opacity: 0;
    }
    to {
      transform: translateX(0);
      opacity: 1;
    }
  }
  
  @keyframes slideOut {
    from {
      transform: translateX(0);
      opacity: 1;
    }
    to {
      transform: translateX(400px);
      opacity: 0;
    }
  }
`;
document.head.appendChild(style);


// ============================================
// GLB EXPORT FOR AR
// ============================================

import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

let currentGLBUrl = null;

function exportToGLB(jewelry) {
  return new Promise((resolve, reject) => {
    const exporter = new GLTFExporter();
    
    exporter.parse(
      jewelry,
      (gltf) => {
        const blob = new Blob([gltf], { type: 'application/octet-stream' });
        const url = URL.createObjectURL(blob);
        resolve(url);
      },
      (error) => {
        reject(error);
      },
      { binary: true }
    );
  });
}

// Update this function whenever jewelry changes
async function updateARModel() {
  try {
    // Clean up old URL
    if (currentGLBUrl) {
      URL.revokeObjectURL(currentGLBUrl);
    }
    
    // Export current jewelry
    currentGLBUrl = await exportToGLB(currentJewelry);
    
    // Update model-viewer
    const modelViewer = document.querySelector('model-viewer');
    if (modelViewer) {
      modelViewer.src = currentGLBUrl;
    }
    
    console.log('AR model updated! 📱');
  } catch (error) {
    console.error('Failed to export GLB:', error);
  }
}

// Initialize AR model on page load
window.addEventListener('load', async () => {
    await updateARModel();
    console.log('Initial AR model loaded! 🚀');
  });