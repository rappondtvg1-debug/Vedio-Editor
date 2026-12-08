/* Ackermann GARAGE — Lightweight 60 FPS Realistic 3D Working Studio Office (Three.js)
 * Zero heavy .glb files, zero PMREM, zero clearcoat, <12k triangles → locked 60 FPS.
 * Features warm-modern dark carbon & walnut studio office + 4 articulated 3D human
 * team members (คุณ Acker, คุณ Apex, คุณ Nitro, คุณ Radar) who sit/type when working
 * and walk around to the coffee bar, lounge sofa, whiteboard, or sync when idle/waiting.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const DEFAULT_CAM = new THREE.Vector3(6.4, 5.8, 8.2);
const DEFAULT_TGT = new THREE.Vector3(0.1, 0.75, -0.35);

// ───────── Procedural lightweight canvas textures (instant, crisp, 0 network) ─────────
function makeWoodTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#241c17'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    g.fillStyle = (y / 32) % 2 ? '#29201a' : '#211914';
    g.fillRect(0, y, 256, 31);
    g.fillStyle = '#17110d'; g.fillRect(0, y + 31, 256, 1);
    for (let i = 0; i < 6; i++) {
      g.fillStyle = 'rgba(255,215,180,0.03)';
      g.fillRect(0, y + 4 + i * 4, 256, 1);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 4);
  return tex;
}

function makeSlateTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#151922'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#0d1017'; g.lineWidth = 2;
  for (let i = 0; i <= 256; i += 64) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke();
    g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

function makeNightWindowTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#070c1c');
  grad.addColorStop(0.55, '#111833');
  grad.addColorStop(1, '#1e1630');
  g.fillStyle = grad; g.fillRect(0, 0, 512, 256);
  // Subtle stars
  g.fillStyle = 'rgba(220,235,255,0.65)';
  for (let i = 0; i < 42; i++) {
    const sx = (i * 97) % 508, sy = (i * 53) % 105;
    g.fillRect(sx, sy, 2, 2);
  }
  // City skyline silhouette
  let x = 0;
  for (let i = 0; i < 24; i++) {
    const w = 16 + ((i * 19) % 24);
    const h = 55 + ((i * 47) % 120);
    g.fillStyle = i % 2 ? '#080c16' : '#0c1222';
    g.fillRect(x, 256 - h, w, h);
    // Warm & cyan lit office windows
    for (let wy = 256 - h + 8; wy < 244; wy += 9) {
      for (let wx = x + 3; wx < x + w - 4; wx += 6) {
        if (((wx * 7 + wy * 13) % 11) > 6) {
          g.fillStyle = ((wx + wy) % 3 === 0) ? '#38bdf8' : '#fcd34d';
          g.fillRect(wx, wy, 3, 4);
        }
      }
    }
    x += w + 2;
  }
  // Subtle motorsport neon glow bar near bottom
  const glow = g.createLinearGradient(0, 224, 0, 256);
  glow.addColorStop(0, 'rgba(244,63,94,0)');
  glow.addColorStop(1, 'rgba(244,63,94,0.28)');
  g.fillStyle = glow; g.fillRect(0, 224, 512, 32);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeScreenCanvas(w, h, drawFn) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  drawFn(g, w, h);
  tex.needsUpdate = true;
  return { canvas: c, ctx: g, tex, redraw: (arg) => { drawFn(g, w, h, arg); tex.needsUpdate = true; } };
}

// ───────── Articulated 3D Human Character Builder ─────────
const CHAR_SPECS = {
  acker:      { name: 'คุณ Acker', skin: 0xe8bc98, hair: 0x1a1412, top: 0x1e293b, accent: 0xfbbf24, pants: 0x111827, shoes: 0x090b10, style: 'blazer' },
  strategist: { name: 'คุณ Apex',  skin: 0xdfa982, hair: 0x2c1d14, top: 0x0f766e, accent: 0x2dd4bf, pants: 0x1f2937, shoes: 0xe2e8f0, style: 'hoodie' },
  editor:     { name: 'คุณ Nitro', skin: 0xd99f77, hair: 0x111318, top: 0xbe123c, accent: 0xf8fafc, pants: 0x141720, shoes: 0xf1f5f9, style: 'racing' },
  monitor:    { name: 'คุณ Radar', skin: 0xe4b592, hair: 0x1e2430, top: 0x1d4ed8, accent: 0x38bdf8, pants: 0x181e29, shoes: 0x0f172a, style: 'vest' },
};

function buildHumanCharacter(id) {
  const sp = CHAR_SPECS[id];
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const mat = (color, rough = 0.72) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.05 });
  const skinMat = mat(sp.skin, 0.65);
  const topMat = mat(sp.top, 0.75);
  const accMat = mat(sp.accent, 0.45);
  const pantMat = mat(sp.pants, 0.8);
  const shoeMat = mat(sp.shoes, 0.5);
  const hairMat = mat(sp.hair, 0.8);

  // Legs (pivoted at hip y = 0.74)
  const makeLeg = (sx) => {
    const hip = new THREE.Group();
    hip.position.set(sx, 0.74, 0);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 0.15), pantMat);
    upper.position.y = -0.18; upper.castShadow = true;
    hip.add(upper);
    const knee = new THREE.Group();
    knee.position.set(0, -0.36, 0);
    const lower = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.32, 0.14), pantMat);
    lower.position.y = -0.16; lower.castShadow = true;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.22), shoeMat);
    shoe.position.set(0, -0.34, 0.04); shoe.castShadow = true;
    knee.add(lower, shoe);
    hip.add(knee);
    return { hip, knee };
  };
  const legL = makeLeg(-0.10);
  const legR = makeLeg(0.10);
  body.add(legL.hip, legR.hip);

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.50, 0.22), topMat);
  torso.position.y = 0.99; torso.castShadow = true;
  body.add(torso);

  // Outfit details
  if (sp.style === 'blazer') {
    const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.36, 0.03), mat(0xf8fafc, 0.6));
    shirt.position.set(0, 1.04, 0.105);
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.28, 0.04), accMat);
    tie.position.set(0, 1.02, 0.115);
    body.add(shirt, tie);
  } else if (sp.style === 'racing') {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.48, 0.23), accMat);
    stripe.position.set(-0.08, 0.99, 0);
    body.add(stripe);
  } else if (sp.style === 'hoodie') {
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.24), accMat);
    collar.position.set(0, 1.24, -0.02);
    body.add(collar);
  } else if (sp.style === 'vest') {
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.02), accMat);
    badge.position.set(0.10, 1.12, 0.115);
    body.add(badge);
  }

  // Arms (pivoted at shoulder y = 1.18)
  const makeArm = (sx) => {
    const sh = new THREE.Group();
    sh.position.set(sx, 1.18, 0);
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.12), topMat);
    sleeve.position.y = -0.17; sleeve.castShadow = true;
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.12, 0.10), skinMat);
    hand.position.y = -0.39;
    sh.add(sleeve, hand);
    return sh;
  };
  const armL = makeArm(-0.26);
  const armR = makeArm(0.26);
  body.add(armL, armR);

  // Tiny coffee mug in right hand (shown only during coffee break)
  const mug = new THREE.Group();
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.09, 10), mat(0xf8fafc, 0.3));
  const coffee = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.01, 10), mat(0x3b1f14, 0.4));
  coffee.position.y = 0.043;
  mug.add(cup, coffee);
  mug.position.set(0, -0.42, 0.07);
  mug.visible = false;
  armR.add(mug);

  // Head pivot
  const headGrp = new THREE.Group();
  headGrp.position.y = 1.28;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.25), skinMat);
  head.position.y = 0.13; head.castShadow = true;
  const hair = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.11, 0.27), hairMat);
  hair.position.set(0, 0.24, -0.01);
  const eyeMat = mat(0x0f172a, 0.3);
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 0.02), eyeMat);
  eyeL.position.set(-0.06, 0.14, 0.125);
  const eyeR = eyeL.clone(); eyeR.position.x = 0.06;
  headGrp.add(head, hair, eyeL, eyeR);

  // Head accessories
  if (id === 'acker') {
    const mic = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, 0.10), mat(0x111827, 0.4));
    mic.position.set(0.14, 0.11, 0.05);
    headGrp.add(mic);
  } else if (id === 'strategist') {
    const frameMat = mat(0x0f172a, 0.3);
    const glL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.02), frameMat);
    glL.position.set(-0.06, 0.14, 0.132);
    const glR = glL.clone(); glR.position.x = 0.06;
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.015, 0.02), frameMat);
    br.position.set(0, 0.145, 0.132);
    headGrp.add(glL, glR, br);
  } else if (id === 'editor') {
    const hpMat = mat(0x111318, 0.4);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.04, 0.06), hpMat);
    band.position.set(0, 0.29, 0);
    const cupL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.10, 0.09), hpMat);
    cupL.position.set(-0.15, 0.14, 0);
    const cupR = cupL.clone(); cupR.position.x = 0.15;
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.05, 0.05), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
    led.position.set(-0.175, 0.14, 0);
    headGrp.add(band, cupL, cupR, led);
  } else if (id === 'monitor') {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.32), mat(0x1e3a8a, 0.7));
    cap.position.set(0, 0.26, 0.04);
    headGrp.add(cap);
  }
  body.add(headGrp);

  // Subtle floor status ring under character
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.45 });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.30, 0.36, 24), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.012;
  root.add(ring);

  // Invisible raycast hit cylinder
  const hit = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.38, 1.75, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.y = 0.88;
  hit.userData.agentId = id;
  root.add(hit);

  return { root, body, headGrp, armL, armR, legL, legR, mug, ringMat, hit };
}

// ───────── Station & Roaming Waypoints ─────────
const DESKS = {
  acker:      { x: -2.2, z: -1.25, faceY: Math.PI,     pose: 'desk' },
  strategist: { x:  1.4, z: -2.35, faceY: Math.PI,     pose: 'desk' },
  editor:     { x:  3.3, z:  1.0,  faceY: Math.PI / 2, pose: 'desk' },
  monitor:    { x:  4.0, z: -2.3,  faceY: Math.PI / 2, pose: 'desk' },
};

const ROAM_SPOTS = {
  coffee:     { x: -4.1, z:  1.75, faceY: -Math.PI / 2, pose: 'coffee', activity: 'พักจิบเอสเปรสโซ · รอคิว' },
  sofaA:      { x: -1.8, z:  2.75, faceY:  Math.PI,     pose: 'sofa',   activity: 'พักที่โซฟา · คิดไอเดียคลิป' },
  sofaB:      { x: -0.9, z:  2.75, faceY:  Math.PI,     pose: 'sofa',   activity: 'พักสายตาที่โซฟา' },
  board:      { x:  1.4, z: -3.75, faceY:  Math.PI,     pose: 'stand',  activity: 'เช็กปฏิทิน 31 วันบนบอร์ด' },
  ackerChat:  { x: -1.3, z: -0.9,  faceY: -Math.PI / 2, pose: 'stand',  activity: 'แวะคุยคิวกับคุณ Acker' },
  meeting:    { x:  0.4, z:  1.5,  faceY:  Math.PI,     pose: 'stand',  activity: 'ดูแผนคลิปที่โต๊ะประชุม' },
};

const IDLE_ITINERARY = {
  acker:      ['coffee', 'sofaA', 'board', 'meeting'],
  strategist: ['sofaA', 'board', 'coffee', 'ackerChat'],
  editor:     ['coffee', 'sofaB', 'meeting', 'ackerChat'],
  monitor:    ['board', 'coffee', 'meeting', 'sofaB'],
};

const STATE_HEX = {
  working:   0x10b981,
  rendering: 0x10b981,
  review:    0xf59e0b,
  waiting:   0x38bdf8,
  idle:      0x64748b,
};

// ───────── Main 3D Studio Office Class ─────────
class GarageScene3D {
  constructor() {
    this.canvas = null;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.controls = null;
    this.chars = new Map();
    this.hitMeshes = [];
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.agentsById = {};
    this.focusedId = null;
    this.userInteracting = false;
    this.lastInteract = -10;
    this.camLerp = null;
    this.onClickAgent = null;
    this.onProject = null;
    this.onReady = null;
    this.active = true;
    this.startMs = performance.now();
    this.lastMs = this.startMs;

    // Live-updated screen references
    this.whiteboard = null;
    this.editTimeline = null;
    this.radarClock = null;
    this.pcLedMat = null;
    this.deskScreens = {};
  }

  init(canvas, { onClickAgent, onProject, onReady } = {}) {
    this.canvas = canvas;
    this.onClickAgent = onClickAgent;
    this.onProject = onProject;
    this.onReady = onReady;

    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight - 56;

    // Lightweight renderer config for locked 60 FPS
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(w, h, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b0e16);
    this.scene.fog = new THREE.Fog(0x0b0e16, 16, 30);

    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 60);
    this.camera.position.copy(DEFAULT_CAM);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.target.copy(DEFAULT_TGT);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.enablePan = false;
    this.controls.minDistance = 4.2;
    this.controls.maxDistance = 16;
    this.controls.minPolarAngle = 0.28;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.08;
    this.controls.addEventListener('start', () => { this.userInteracting = true; this.camLerp = null; });
    this.controls.addEventListener('end', () => { this.userInteracting = false; this.lastInteract = this._elapsed(); });

    this._buildLights();
    this._buildOfficeRoom();
    this._buildWorkstations();
    this._buildSharedAreas();
    this._buildCharacters();
    this._bindEvents();

    if (this.onReady) this.onReady();
    this._animate();
  }

  _elapsed() { return (performance.now() - this.startMs) / 1000; }

  _buildLights() {
    this.scene.add(new THREE.HemisphereLight(0xdbeafe, 0x261d18, 0.95));

    // Single lightweight 1024x1024 directional shadow light
    const key = new THREE.DirectionalLight(0xfff4e6, 1.55);
    key.position.set(6, 10, 7);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 26;
    const s = 8.5;
    key.shadow.camera.left = -s; key.shadow.camera.right = s;
    key.shadow.camera.top = s; key.shadow.camera.bottom = -s;
    key.shadow.bias = -0.0008;
    this.scene.add(key);

    // Subtle cool studio fill from night window
    const fill = new THREE.DirectionalLight(0x60a5fa, 0.45);
    fill.position.set(-8, 4, 2);
    this.scene.add(fill);

    // Warm desk/coffee accent point light (no shadow cost)
    const warm = new THREE.PointLight(0xfbbf24, 3.2, 10, 1.8);
    warm.position.set(-3.4, 2.3, 1.2);
    this.scene.add(warm);
  }

  _buildOfficeRoom() {
    const woodTex = makeWoodTexture();
    const slateTex = makeSlateTexture();

    // Main wood-plank office floor (left + center)
    const woodFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(8.6, 9.6),
      new THREE.MeshLambertMaterial({ map: woodTex })
    );
    woodFloor.rotation.x = -Math.PI / 2;
    woodFloor.position.set(-1.9, 0, 0);
    woodFloor.receiveShadow = true;
    this.scene.add(woodFloor);

    // Dark slate tiled floor (right Edit & Ops bay)
    const slateFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 9.6),
      new THREE.MeshLambertMaterial({ map: slateTex })
    );
    slateFloor.rotation.x = -Math.PI / 2;
    slateFloor.position.set(4.5, 0.002, 0);
    slateFloor.receiveShadow = true;
    this.scene.add(slateFloor);

    // Subtle floor transition trim strip
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.01, 9.6),
      new THREE.MeshBasicMaterial({ color: 0x334155 })
    );
    trim.position.set(2.4, 0.005, 0);
    this.scene.add(trim);

    // Back wall (warm charcoal)
    const wallMat = new THREE.MeshLambertMaterial({ color: 0x161a24 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(13.0, 4.2, 0.22), wallMat);
    backWall.position.set(0.2, 2.1, -4.8);
    backWall.receiveShadow = true;
    this.scene.add(backWall);

    // Warm walnut acoustic slat panel behind Ackermann sign
    const slatMat = new THREE.MeshLambertMaterial({ color: 0x3d2b1f });
    for (let i = 0; i < 18; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.6, 0.06), slatMat);
      slat.position.set(-5.6 + i * 0.24, 2.0, -4.67);
      this.scene.add(slat);
    }

    // Backlit Ackermann GARAGE Wall Sign
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 1.15, 0.06),
      new THREE.MeshLambertMaterial({ color: 0x0b0e15 })
    );
    signBoard.position.set(-3.4, 2.85, -4.62);
    this.scene.add(signBoard);
    // Subtle warm backlit halo strip
    const signGlow = new THREE.Mesh(
      new THREE.BoxGeometry(4.28, 0.03, 0.03),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
    );
    signGlow.position.set(-3.4, 2.26, -4.61);
    this.scene.add(signGlow);

    new THREE.TextureLoader().load('img/watermark-white.png', (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      const asp = tex.image ? tex.image.width / tex.image.height : 3.2;
      const h = 0.78;
      const logo = new THREE.Mesh(
        new THREE.PlaneGeometry(h * asp, h),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.96 })
      );
      logo.position.set(-3.4, 2.85, -4.58);
      this.scene.add(logo);
    });

    // Left wall + large panoramic Night City Skyline Window
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.2, 9.6), wallMat);
    leftWall.position.set(-6.2, 2.1, 0);
    leftWall.receiveShadow = true;
    this.scene.add(leftWall);

    const winTex = makeNightWindowTexture();
    const winMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 2.45),
      new THREE.MeshBasicMaterial({ map: winTex })
    );
    winMesh.rotation.y = Math.PI / 2;
    winMesh.position.set(-6.07, 2.25, -0.2);
    this.scene.add(winMesh);

    // Window aluminum mullions
    const mullMat = new THREE.MeshLambertMaterial({ color: 0x262c3b });
    for (const wz of [-3.6, -1.35, 0.95, 3.2]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.55, 0.08), mullMat);
      m.position.set(-6.06, 2.25, wz);
      this.scene.add(m);
    }
    for (const wy of [1.0, 3.5]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 6.9), mullMat);
      m.position.set(-6.06, wy, -0.2);
      this.scene.add(m);
    }

    // Glass partition divider (Edit Bay separator)
    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 2.5, 2.8),
      new THREE.MeshBasicMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.09 })
    );
    glass.position.set(2.4, 1.25, -0.4);
    this.scene.add(glass);
    const frameTop = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 2.84), mullMat);
    frameTop.position.set(2.4, 2.5, -0.4);
    this.scene.add(frameTop);

    // Subtle architectural cove LED strip along top of back wall (never crosses wall sign)
    const ledMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
    const cove = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.05, 0.08), ledMat);
    cove.position.set(0.2, 4.12, -4.64);
    this.scene.add(cove);
  }

  _buildDeskBase(x, z, w, d, rotY = 0) {
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    grp.rotation.y = rotY;
    const top = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.06, d),
      new THREE.MeshLambertMaterial({ color: 0x3b2c22 })
    );
    top.position.y = 0.74; top.castShadow = true; top.receiveShadow = true;
    const legMat = new THREE.MeshLambertMaterial({ color: 0x161a22 });
    const l1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, d - 0.1), legMat);
    l1.position.set(-w / 2 + 0.08, 0.36, 0);
    const l2 = l1.clone(); l2.position.x = w / 2 - 0.08;
    grp.add(top, l1, l2);
    this.scene.add(grp);
    return grp;
  }

  _buildChair(x, z, rotY = 0, accent = 0x1e293b) {
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    grp.rotation.y = rotY;
    const dark = new THREE.MeshLambertMaterial({ color: 0x141821 });
    const pad = new THREE.MeshLambertMaterial({ color: accent });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.05, 10), dark);
    base.position.y = 0.03;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.38, 8), dark);
    stem.position.y = 0.24;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.07, 0.44), pad);
    seat.position.y = 0.45; seat.castShadow = true;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.56, 0.07), pad);
    back.position.set(0, 0.76, -0.20); back.castShadow = true;
    grp.add(base, stem, seat, back);
    this.scene.add(grp);
  }

  _buildMonitor(parent, x, y, z, w, h, rotY, tex) {
    const bezel = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.04, h + 0.04, 0.035),
      new THREE.MeshLambertMaterial({ color: 0x11151d })
    );
    bezel.position.set(x, y, z);
    bezel.rotation.y = rotY;
    const screenMat = new THREE.MeshBasicMaterial({ map: tex });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(w, h), screenMat);
    screen.position.set(0, 0, 0.02);
    bezel.add(screen);
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.04), new THREE.MeshLambertMaterial({ color: 0x1f2533 }));
    stand.position.set(0, -h / 2 - 0.08, -0.01);
    bezel.add(stand);
    parent.add(bezel);
    return screenMat;
  }

  _buildWorkstations() {
    // 1. คุณ Acker — Secretary & Producer Executive L-Desk
    const dAck = this._buildDeskBase(-2.2, -2.05, 2.1, 0.88, 0);
    // L-wing
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.06, 1.0), new THREE.MeshLambertMaterial({ color: 0x3b2c22 }));
    wing.position.set(-1.1, 0.74, 0.65); wing.castShadow = true;
    dAck.add(wing);
    const ackScr1 = makeScreenCanvas(128, 80, (g, w, h) => {
      g.fillStyle = '#0c1322'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#fbbf24'; g.fillRect(8, 10, 48, 8);
      g.fillStyle = '#10b981'; g.fillRect(8, 26, 90, 10);
      g.fillStyle = '#38bdf8'; g.fillRect(8, 42, 72, 10);
      g.fillStyle = '#f59e0b'; g.fillRect(8, 58, 105, 10);
    });
    const ackScr2 = makeScreenCanvas(128, 80, (g, w, h) => {
      g.fillStyle = '#0c1322'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#ef4444'; g.fillRect(10, 12, 46, 26);
      g.fillStyle = '#ffffff'; g.fillRect(28, 20, 10, 10);
      g.fillStyle = '#22d3ee'; g.fillRect(66, 12, 46, 26);
      g.fillStyle = '#10b981'; g.fillRect(10, 50, 102, 14);
    });
    this.deskScreens.acker = [
      this._buildMonitor(dAck, -0.38, 1.02, -0.18, 0.62, 0.36, 0.14, ackScr1.tex),
      this._buildMonitor(dAck, 0.34, 1.02, -0.18, 0.62, 0.36, -0.14, ackScr2.tex),
    ];
    // Warm brass lamp + mini gold trophy
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.24, 10), new THREE.MeshLambertMaterial({ color: 0xd97706 }));
    lamp.position.set(0.84, 0.89, -0.2);
    const trophy = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.04, 0.18, 10), new THREE.MeshLambertMaterial({ color: 0xfbbf24 }));
    trophy.position.set(-0.84, 0.86, -0.18);
    dAck.add(lamp, trophy);
    this._buildChair(-2.2, -1.25, Math.PI, 0x1e293b);

    // 2. คุณ Apex — Content & Script Desk + 31-Day Calendar Whiteboard
    const dApex = this._buildDeskBase(1.4, -3.1, 1.75, 0.82, 0);
    const apScr = makeScreenCanvas(128, 80, (g, w, h) => {
      g.fillStyle = '#0e1726'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#14b8a6'; g.fillRect(10, 10, 60, 7);
      for (let i = 0; i < 6; i++) { g.fillStyle = '#64748b'; g.fillRect(10, 24 + i * 8, 60 + (i % 3) * 18, 4); }
    });
    this.deskScreens.strategist = [
      this._buildMonitor(dApex, 0, 1.0, -0.16, 0.66, 0.38, 0, apScr.tex),
    ];
    this._buildChair(1.4, -2.35, Math.PI, 0x134e4a);

    // 31-Day Calendar Whiteboard on back wall behind คุณ Apex
    this.whiteboard = makeScreenCanvas(256, 144, (g, w, h, items = []) => {
      g.fillStyle = '#f1f5f9'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#0f172a'; g.font = 'bold 14px sans-serif'; g.fillText('DEC 31-DAY CONTENT CALENDAR', 14, 22);
      const col = { published: '#f59e0b', ready_for_review: '#0ea5e9', producing: '#ef4444', scripted: '#8b5cf6', approved: '#10b981' };
      for (let i = 0; i < 31; i++) {
        const cx = 14 + (i % 8) * 29, cy = 34 + Math.floor(i / 8) * 26;
        const st = items[i]?.status;
        g.fillStyle = col[st] || '#cbd5e1';
        g.fillRect(cx, cy, 24, 20);
        g.fillStyle = st ? '#ffffff' : '#475569';
        g.font = 'bold 10px sans-serif';
        g.fillText(String(i + 1), cx + 6, cy + 14);
      }
    });
    const wbFrame = new THREE.Mesh(new THREE.BoxGeometry(2.75, 1.55, 0.06), new THREE.MeshLambertMaterial({ color: 0x334155 }));
    wbFrame.position.set(1.4, 2.25, -4.64);
    const wbPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.62, 1.44), new THREE.MeshBasicMaterial({ map: this.whiteboard.tex }));
    wbPlane.position.z = 0.035;
    wbFrame.add(wbPlane);
    this.scene.add(wbFrame);

    // 3. คุณ Nitro — RTX 3070 Ti Triple-Monitor Edit Bay
    const dEdit = this._buildDeskBase(4.15, 1.0, 2.35, 0.92, -Math.PI / 2);
    this.editTimeline = makeScreenCanvas(192, 96, (g, w, h, t = 0) => {
      g.fillStyle = '#090d16'; g.fillRect(0, 0, w, h);
      // Preview frame top
      g.fillStyle = '#1e1b4b'; g.fillRect(8, 8, 176, 42);
      g.fillStyle = '#f43f5e'; g.fillRect(20 + ((t * 24) % 130), 24, 28, 12);
      // 3 timeline tracks
      const colors = ['#f43f5e', '#38bdf8', '#fbbf24'];
      for (let r = 0; r < 3; r++) {
        for (let k = 0; k < 5; k++) {
          g.fillStyle = colors[r];
          g.fillRect(10 + k * 35, 58 + r * 11, 28, 7);
        }
      }
      // Playhead
      const px = 10 + ((t * 32) % 172);
      g.fillStyle = '#ffffff'; g.fillRect(px, 54, 2, 36);
    });
    const sideEdit = makeScreenCanvas(128, 80, (g, w, h) => {
      g.fillStyle = '#090d16'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 16; i++) {
        const bh = 14 + ((i * 23) % 44);
        g.fillStyle = i % 2 ? '#10b981' : '#38bdf8';
        g.fillRect(8 + i * 7, 72 - bh, 5, bh);
      }
    });
    this.deskScreens.editor = [
      this._buildMonitor(dEdit, 0, 1.04, -0.18, 0.84, 0.44, 0, this.editTimeline.tex),
      this._buildMonitor(dEdit, -0.78, 1.02, -0.06, 0.56, 0.36, 0.32, sideEdit.tex),
      this._buildMonitor(dEdit, 0.78, 1.02, -0.06, 0.56, 0.36, -0.32, sideEdit.tex),
    ];
    // RTX 3070 Ti PC Tower with pulsing LED strip
    const pc = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.58, 0.50), new THREE.MeshLambertMaterial({ color: 0x0f1219 }));
    pc.position.set(1.02, 1.06, -0.10); pc.castShadow = true;
    this.pcLedMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });
    const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.48, 0.03), this.pcLedMat);
    ledStrip.position.set(-0.145, 0, 0.22);
    pc.add(ledStrip);
    dEdit.add(pc);
    this._buildChair(3.3, 1.0, Math.PI / 2, 0x881337);

    // 4. คุณ Radar — Ops & Automation Console + Live Wall Clock
    const dRad = this._buildDeskBase(4.85, -2.3, 1.7, 0.82, -Math.PI / 2);
    const radScr = makeScreenCanvas(128, 80, (g, w, h) => {
      g.fillStyle = '#07131a'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#38bdf8'; g.lineWidth = 2;
      g.beginPath(); g.arc(64, 40, 26, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(64, 40, 14, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#10b981'; g.fillRect(10, 66, 108, 6);
    });
    this.deskScreens.monitor = [
      this._buildMonitor(dRad, -0.32, 1.0, -0.14, 0.58, 0.34, 0.1, radScr.tex),
      this._buildMonitor(dRad, 0.32, 1.0, -0.14, 0.58, 0.34, -0.1, radScr.tex),
    ];
    this._buildChair(4.0, -2.3, Math.PI / 2, 0x1e3a8a);

    // Wall Clock Screen (On-Demand Studio / Prime 18:30)
    this.radarClock = makeScreenCanvas(192, 96, (g, w, h, info = {}) => {
      g.fillStyle = '#070b14'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#94a3b8'; g.font = 'bold 12px monospace'; g.fillText('STUDIO MODE', 12, 24);
      g.fillStyle = '#38bdf8'; g.font = 'bold 18px monospace'; g.fillText('ON-DEMAND', 12, 46);
      g.fillStyle = '#94a3b8'; g.font = 'bold 12px monospace'; g.fillText('PRIME 18:30', 12, 68);
      g.fillStyle = '#10b981'; g.font = 'bold 20px monospace'; g.fillText(info.pub || '--:--:--', 12, 88);
    });
    const clkMesh = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.88, 0.06), new THREE.MeshLambertMaterial({ color: 0x1e2432 }));
    clkMesh.position.set(4.5, 2.35, -4.64);
    const clkFace = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.78), new THREE.MeshBasicMaterial({ map: this.radarClock.tex }));
    clkFace.position.z = 0.035;
    clkMesh.add(clkFace);
    this.scene.add(clkMesh);
  }

  _buildSharedAreas() {
    // Coffee Bar & Espresso Counter (left-front)
    const counter = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.92, 2.1), new THREE.MeshLambertMaterial({ color: 0x1e222e }));
    counter.position.set(-5.05, 0.46, 1.8); counter.castShadow = true; counter.receiveShadow = true;
    const cTop = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.06, 2.16), new THREE.MeshLambertMaterial({ color: 0x473427 }));
    cTop.position.set(-5.05, 0.95, 1.8);
    const esp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.52), new THREE.MeshLambertMaterial({ color: 0x94a3b8 }));
    esp.position.set(-5.05, 1.19, 1.65); esp.castShadow = true;
    const espLed = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.08), new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
    espLed.position.set(-4.83, 1.28, 1.65);
    this.scene.add(counter, cTop, esp, espLed);

    // Cozy Lounge Area Rug + Leather Sofa + Coffee Table
    const rug = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.015, 2.3), new THREE.MeshLambertMaterial({ color: 0x1e1820 }));
    rug.position.set(-1.35, 0.008, 2.4); rug.receiveShadow = true;
    this.scene.add(rug);

    const sofaMat = new THREE.MeshLambertMaterial({ color: 0x3b2322 });
    const sofaSeat = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.36, 0.84), sofaMat);
    sofaSeat.position.set(-1.35, 0.24, 3.0); sofaSeat.castShadow = true;
    const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.56, 0.20), sofaMat);
    sofaBack.position.set(-1.35, 0.62, 3.34); sofaBack.castShadow = true;
    const arm1 = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.52, 0.84), sofaMat);
    arm1.position.set(-2.45, 0.36, 3.0);
    const arm2 = arm1.clone(); arm2.position.x = -0.25;
    this.scene.add(sofaSeat, sofaBack, arm1, arm2);

    const cTable = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.06, 0.65), new THREE.MeshLambertMaterial({ color: 0x473427 }));
    cTable.position.set(-1.35, 0.38, 1.95); cTable.castShadow = true;
    const ctBase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.34, 0.45), new THREE.MeshLambertMaterial({ color: 0x141720 }));
    ctBase.position.set(-1.35, 0.18, 1.95);
    this.scene.add(cTable, ctBase);

    // Center Studio Meeting Table
    const mTop = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.06, 1.1), new THREE.MeshLambertMaterial({ color: 0x262d3d }));
    mTop.position.set(0.4, 0.74, 0.35); mTop.castShadow = true; mTop.receiveShadow = true;
    const mLeg = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.70, 0.45), new THREE.MeshLambertMaterial({ color: 0x141821 }));
    mLeg.position.set(0.4, 0.36, 0.35);
    // Mini decorative red F1 desk sculpture on meeting table
    const miniF1 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 0.18), new THREE.MeshLambertMaterial({ color: 0xe11d48 }));
    miniF1.position.set(0.4, 0.82, 0.35);
    this.scene.add(mTop, mLeg, miniF1);

    // Potted Office Plants
    const potMat = new THREE.MeshLambertMaterial({ color: 0x5c3d2e });
    const leafMat = new THREE.MeshLambertMaterial({ color: 0x15803d });
    for (const [px, pz] of [[-5.4, -3.9], [5.4, 3.6], [-3.1, 3.3]]) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.38, 10), potMat);
      pot.position.set(px, 0.19, pz); pot.castShadow = true;
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), leafMat);
      bush.position.set(px, 0.64, pz); bush.castShadow = true;
      this.scene.add(pot, bush);
    }
  }

  _buildCharacters() {
    let idx = 0;
    for (const id of Object.keys(CHAR_SPECS)) {
      const rig = buildHumanCharacter(id);
      const home = DESKS[id];
      rig.root.position.set(home.x, 0, home.z);
      rig.root.rotation.y = home.faceY;
      this.scene.add(rig.root);
      this.hitMeshes.push(rig.hit);
      this.chars.set(id, {
        id,
        rig,
        x: home.x,
        z: home.z,
        rotY: home.faceY,
        pose: 'desk',
        target: home,
        path: [],
        roamIdx: idx % 2,
        nextSwitchAt: 1.2 + idx * 1.4,
        activity: '',
      });
      idx++;
    }
  }

  _bindEvents() {
    window.addEventListener('resize', () => this.resize());
    const pick = (e) => {
      const r = this.canvas.getBoundingClientRect();
      this.pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      this.pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(this.hitMeshes, false);
      return hits.length ? hits[0].object.userData.agentId : null;
    };
    let downPos = null;
    this.canvas.addEventListener('pointerdown', (e) => { downPos = { x: e.clientX, y: e.clientY }; });
    this.canvas.addEventListener('pointerup', (e) => {
      if (!downPos) return;
      const d = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      downPos = null;
      if (d > 6) return;
      const hit = pick(e);
      if (hit && this.onClickAgent) this.onClickAgent(hit);
    });
    this.canvas.addEventListener('pointermove', (e) => {
      this.canvas.style.cursor = pick(e) ? 'pointer' : 'grab';
    });
  }

  resize() {
    if (!this.renderer || !this.canvas) return;
    const p = this.canvas.parentElement;
    const w = Math.max(1, p ? p.clientWidth : window.innerWidth);
    const h = Math.max(1, p ? p.clientHeight : window.innerHeight - 56);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  setActive(isActive) {
    this.active = isActive;
    if (isActive) this.resize();
  }

  update(state) {
    this.agentsById = Object.fromEntries((state.agents || []).map((a) => [a.id, a]));
    if (this.whiteboard && state.calendar?.items) {
      this.whiteboard.redraw(state.calendar.items);
    }
    if (this.radarClock) {
      this.radarClock.redraw({
        edit: state.countdownToEdit1930?.label,
        pub: state.countdownToPublish1830?.label,
      });
    }
    for (const [id, ch] of this.chars.entries()) {
      const a = this.agentsById[id];
      const hex = STATE_HEX[a?.state] ?? STATE_HEX.idle;
      ch.rig.ringMat.color.setHex(hex);
    }
  }

  focus(id) {
    this.focusedId = id;
    const ch = this.chars.get(id);
    if (!ch) return;
    const tgt = new THREE.Vector3(ch.x, 1.0, ch.z);
    const camPos = tgt.clone().add(new THREE.Vector3(2.8, 2.6, 3.6));
    this.camLerp = { camPos, target: tgt };
  }

  resetView() {
    this.focusedId = null;
    this.camLerp = { camPos: DEFAULT_CAM.clone(), target: DEFAULT_TGT.clone() };
  }

  _buildWalkPath(fromX, fromZ, to) {
    // Obstacle-free corridor routing via center-left/right aisles
    const pts = [];
    const aisleZ = 1.65;
    if (Math.hypot(to.x - fromX, to.z - fromZ) > 2.2) {
      pts.push({ x: fromX, z: aisleZ });
      pts.push({ x: to.x, z: aisleZ });
    }
    pts.push({ x: to.x, z: to.z });
    return pts;
  }

  _stepCharacters(dt, t) {
    const SPEED = 1.65;
    for (const [id, ch] of this.chars.entries()) {
      const a = this.agentsById[id];
      const busy = a && (a.state === 'working' || a.state === 'rendering' || a.state === 'review');

      if (busy) {
        const home = DESKS[id];
        if (ch.target !== home) {
          ch.target = home;
          ch.path = this._buildWalkPath(ch.x, ch.z, home);
          ch.activity = '';
        }
      } else {
        // Waiting / Idle: walk around shared office areas on a calm schedule
        if (t >= ch.nextSwitchAt && ch.path.length === 0) {
          const list = IDLE_ITINERARY[id];
          const key = list[ch.roamIdx % list.length];
          ch.roamIdx++;
          const spot = ROAM_SPOTS[key];
          ch.target = spot;
          ch.path = this._buildWalkPath(ch.x, ch.z, spot);
          ch.activity = spot.activity;
          ch.nextSwitchAt = t + 9 + (ch.roamIdx % 3) * 3;
        }
      }

      const { rig } = ch;
      let walking = false;

      if (ch.path.length > 0) {
        walking = true;
        const wp = ch.path[0];
        const dx = wp.x - ch.x, dz = wp.z - ch.z;
        const dist = Math.hypot(dx, dz);
        const step = SPEED * dt;
        if (dist <= step) {
          ch.x = wp.x; ch.z = wp.z; ch.path.shift();
        } else {
          ch.x += (dx / dist) * step;
          ch.z += (dz / dist) * step;
        }
        const desiredRot = Math.atan2(dx, dz);
        let diff = desiredRot - ch.rotY;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        ch.rotY += diff * Math.min(1, dt * 10);
      } else {
        // Settle facing angle
        const desiredRot = ch.target.faceY;
        let diff = desiredRot - ch.rotY;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        ch.rotY += diff * Math.min(1, dt * 8);
      }

      rig.root.position.set(ch.x, 0, ch.z);
      rig.root.rotation.y = ch.rotY;

      // Pose & limb animation
      if (walking) {
        const sw = Math.sin(t * 9.5) * 0.62;
        rig.body.position.y = Math.abs(Math.sin(t * 9.5)) * 0.04;
        rig.legL.hip.rotation.x = sw; rig.legR.hip.rotation.x = -sw;
        rig.legL.knee.rotation.x = Math.max(0, -sw * 0.6);
        rig.legR.knee.rotation.x = Math.max(0, sw * 0.6);
        rig.armL.rotation.x = -sw * 0.7; rig.armR.rotation.x = sw * 0.7;
        rig.headGrp.rotation.y = 0;
        rig.mug.visible = false;
      } else if (ch.target.pose === 'desk') {
        // Seated typing at workstation
        rig.body.position.y = -0.26;
        rig.legL.hip.rotation.x = -1.45; rig.legR.hip.rotation.x = -1.45;
        rig.legL.knee.rotation.x = 1.45; rig.legR.knee.rotation.x = 1.45;
        const speed = a?.state === 'rendering' ? 14 : 9;
        rig.armL.rotation.x = -1.05 + Math.sin(t * speed) * 0.14;
        rig.armR.rotation.x = -1.05 + Math.cos(t * speed + 0.8) * 0.14;
        rig.headGrp.rotation.y = Math.sin(t * 1.4 + ch.x) * 0.24;
        rig.mug.visible = false;
      } else if (ch.target.pose === 'sofa') {
        // Seated relaxed on lounge sofa
        rig.body.position.y = -0.32;
        rig.legL.hip.rotation.x = -1.35; rig.legR.hip.rotation.x = -1.35;
        rig.legL.knee.rotation.x = 1.25; rig.legR.knee.rotation.x = 1.25;
        rig.armL.rotation.x = -0.35; rig.armR.rotation.x = -0.35;
        rig.headGrp.rotation.y = Math.sin(t * 0.9 + ch.x) * 0.2;
        rig.mug.visible = false;
      } else if (ch.target.pose === 'coffee') {
        // Standing at espresso bar holding coffee cup
        rig.body.position.y = 0;
        rig.legL.hip.rotation.x = 0; rig.legR.hip.rotation.x = 0;
        rig.legL.knee.rotation.x = 0; rig.legR.knee.rotation.x = 0;
        rig.armL.rotation.x = 0;
        rig.armR.rotation.x = -0.85 + Math.sin(t * 1.8) * 0.12;
        rig.headGrp.rotation.y = Math.sin(t * 0.8) * 0.18;
        rig.mug.visible = true;
      } else {
        // Standing (whiteboard / chatting / meeting table)
        rig.body.position.y = 0;
        rig.legL.hip.rotation.x = 0; rig.legR.hip.rotation.x = 0;
        rig.legL.knee.rotation.x = 0; rig.legR.knee.rotation.x = 0;
        rig.armL.rotation.x = -0.15 + Math.sin(t * 2.2) * 0.08;
        rig.armR.rotation.x = -0.25 + Math.cos(t * 2.0) * 0.12;
        rig.headGrp.rotation.y = Math.sin(t * 1.1) * 0.25;
        rig.mug.visible = false;
      }
    }
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    if (!this.active) return;

    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastMs) / 1000);
    this.lastMs = now;
    const t = (now - this.startMs) / 1000;

    // Smooth focus/reset camera transition
    if (this.camLerp) {
      const k = 1 - Math.exp(-5.5 * dt);
      this.camera.position.lerp(this.camLerp.camPos, k);
      this.controls.target.lerp(this.camLerp.target, k);
      if (this.camera.position.distanceTo(this.camLerp.camPos) < 0.04) {
        this.camLerp = null;
        this.lastInteract = t;
      }
    }

    // Update characters
    this._stepCharacters(dt, t);

    // Subtle animated RTX PC tower LED + Edit Bay timeline (throttled ~10 Hz for 0 CPU overhead)
    const edState = this.agentsById.editor?.state;
    const edHot = edState === 'working' || edState === 'rendering';
    if (this.pcLedMat) {
      this.pcLedMat.color.setHex(edHot ? (Math.sin(t * 6) > 0 ? 0x10b981 : 0xf43f5e) : 0x334155);
    }
    if (this.editTimeline && Math.floor(t * 10) !== Math.floor((t - dt) * 10)) {
      this.editTimeline.redraw(edHot ? t : 0);
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);

    // Project character head anchors to 2D floating labels
    if (this.onProject) {
      const w = this.canvas.clientWidth;
      const h = this.canvas.clientHeight;
      const out = [];
      for (const [id, ch] of this.chars.entries()) {
        const headY = ch.path.length === 0 && (ch.target.pose === 'desk' || ch.target.pose === 'sofa') ? 1.52 : 1.78;
        const v = new THREE.Vector3(ch.x, headY, ch.z).project(this.camera);
        if (v.z > 1) continue;
        out.push({
          id,
          x: (v.x * 0.5 + 0.5) * w,
          y: (-v.y * 0.5 + 0.5) * h,
          activity: ch.activity,
        });
      }
      this.onProject(out);
    }
  }
}

export const garageScene3D = new GarageScene3D();
window.GarageScene3D = garageScene3D;
