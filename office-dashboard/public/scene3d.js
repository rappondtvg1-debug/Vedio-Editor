/* Ackermann GARAGE — Photorealistic 3D PBR Motorsport Tuning Studio (Three.js)
 * 100% local ES modules via importmap (zero remote CDNs).
 * Loads real .glb cars from /api/models/ into an architectural dark carbon & LED garage
 * with 4 interactive studio agent telemetry pods.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const STATE_COLOR = {
  working:   0x10b981, // Emerald
  rendering: 0x10b981, // Emerald
  review:    0xf59e0b, // Amber
  waiting:   0x38bdf8, // Sky
  idle:      0x64748b, // Slate
  killed:    0x475569,
};

const POD_POS = {
  acker:      { x: -0.85, z:  3.05 },
  editor:     { x:  4.2,  z:  1.4 },
  strategist: { x:  4.0,  z: -2.4 },
  monitor:    { x:  0.4,  z: -3.6 },
};

const DEFAULT_CAM = new THREE.Vector3(4.9, 3.5, 7.8);
const DEFAULT_TGT = new THREE.Vector3(0.0, 0.55, -0.35);

class GarageScene3D {
  constructor() {
    this.canvas = null;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.controls = null;
    this.pods = new Map();
    this.hitMeshes = [];
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.clock = new THREE.Clock();
    this.agentsById = {};
    this.focusedId = null;
    this.userInteracting = false;
    this.lastInteract = -10;
    this.camLerp = null;
    this.onClickAgent = null;
    this.onProject = null;
    this.onReady = null;
    this.loadedCount = 0;
    this.totalModels = 2;
    this.active = true;
  }

  init(canvas, { onClickAgent, onProject, onReady } = {}) {
    this.canvas = canvas;
    this.onClickAgent = onClickAgent;
    this.onProject = onProject;
    this.onReady = onReady;

    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight - 56;

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x06080d);
    this.scene.fog = new THREE.FogExp2(0x06080d, 0.032);

    // Studio PMREM reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTex;
    this.scene.environmentIntensity = 0.85;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 80);
    this.camera.position.copy(DEFAULT_CAM);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.target.copy(DEFAULT_TGT);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.minDistance = 4.6;
    this.controls.maxDistance = 15.5;
    this.controls.minPolarAngle = 0.25;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.05;
    this.controls.addEventListener('start', () => {
      this.userInteracting = true;
      this.camLerp = null;
    });
    this.controls.addEventListener('end', () => {
      this.userInteracting = false;
      this.lastInteract = this.clock.getElapsedTime();
    });

    this._buildArchitecture();
    this._buildLights();
    this._buildPods();
    this._loadCars();
    this._bindEvents();
    this._animate();
  }

  _buildArchitecture() {
    // Glossy dark epoxy floor
    const floorGeo = new THREE.PlaneGeometry(46, 46);
    const floorMat = new THREE.MeshPhysicalMaterial({
      color: 0x0a0d14,
      roughness: 0.18,
      metalness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.09,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Subtle recessed pit-bay grid
    const grid = new THREE.GridHelper(28, 28, 0x1e293b, 0x111827);
    grid.position.y = 0.004;
    grid.material.opacity = 0.35;
    grid.material.transparent = true;
    this.scene.add(grid);

    // Center Hero Pit Pad (for F1 RB22)
    this._buildPitPad(0.55, 0.35, 6.2, 3.0, -0.34, 0x38bdf8);

    // Adjacent Hydraulic Tuning Bay Pad (for GT3)
    this._buildPitPad(-3.45, -2.35, 5.2, 2.7, 0.42, 0xf59e0b);

    // Architectural rear feature wall
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x0d111a, roughness: 0.72, metalness: 0.25 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(22, 6.2, 0.35), wallMat);
    backWall.position.set(0, 3.1, -6.2);
    backWall.receiveShadow = true;
    this.scene.add(backWall);

    // Brushed aluminum architectural columns
    const colMat = new THREE.MeshStandardMaterial({ color: 0x1e2432, roughness: 0.35, metalness: 0.8 });
    for (const cx of [-8.5, -4.5, 4.5, 8.5]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.28, 6.2, 0.48), colMat);
      col.position.set(cx, 3.1, -6.0);
      this.scene.add(col);
    }

    // Subtle crimson/amber vertical accent strips on outer columns
    const accentLeft = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 4.6, 0.05),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e })
    );
    accentLeft.position.set(-4.35, 2.8, -5.75);
    this.scene.add(accentLeft);

    const accentRight = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 4.6, 0.05),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    accentRight.position.set(4.35, 2.8, -5.75);
    this.scene.add(accentRight);

    // Overhead architectural linear LED ceiling strips
    const ledMat = new THREE.MeshBasicMaterial({ color: 0xe2f2ff });
    for (const [lx, lz, len, rot] of [
      [0.5, 0.3, 6.4, -0.34],
      [-3.4, -2.3, 5.0, 0.42],
      [0, -4.8, 8.2, 0],
    ]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(len, 0.06, 0.16), ledMat);
      bar.position.set(lx, 5.2, lz);
      bar.rotation.y = rot;
      this.scene.add(bar);
    }

    // Glowing Ackermann GARAGE Wall Sign (real watermark PNG)
    const signBack = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 1.55, 0.08),
      new THREE.MeshPhysicalMaterial({ color: 0x070a11, roughness: 0.2, metalness: 0.5, clearcoat: 1 })
    );
    signBack.position.set(0.0, 3.45, -5.96);
    this.scene.add(signBack);

    const loader = new THREE.TextureLoader();
    loader.load('img/watermark-white.png', (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      const aspect = tex.image ? tex.image.width / tex.image.height : 3.2;
      const h = 1.05;
      const w = h * aspect;
      const logo = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.94 })
      );
      logo.position.set(0.0, 3.45, -5.90);
      this.scene.add(logo);
    });
  }

  _buildPitPad(x, z, w, d, rotY, rimColor) {
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    grp.rotation.y = rotY;

    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.08, d),
      new THREE.MeshPhysicalMaterial({
        color: 0x11151f,
        roughness: 0.28,
        metalness: 0.35,
        clearcoat: 0.85,
        clearcoatRoughness: 0.14,
      })
    );
    pad.position.y = 0.04;
    pad.receiveShadow = true;
    grp.add(pad);

    // Sleek glowing perimeter LED hairline
    const rimMat = new THREE.MeshBasicMaterial({ color: rimColor });
    const fBar = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.025, 0.03), rimMat);
    fBar.position.set(0, 0.02, d / 2 + 0.015);
    const bBar = fBar.clone();
    bBar.position.z = -d / 2 - 0.015;
    const lBar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.025, d + 0.04), rimMat);
    lBar.position.set(-w / 2 - 0.015, 0.02, 0);
    const rBar = lBar.clone();
    rBar.position.x = w / 2 + 0.015;
    grp.add(fBar, bBar, lBar, rBar);

    this.scene.add(grp);
  }

  _buildLights() {
    this.scene.add(new THREE.AmbientLight(0xdbeafe, 0.35));

    // Main overhead architectural key light
    const key = new THREE.DirectionalLight(0xf8fafc, 2.5);
    key.position.set(5, 11, 6);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 28;
    const s = 9;
    key.shadow.camera.left = -s;
    key.shadow.camera.right = s;
    key.shadow.camera.top = s;
    key.shadow.camera.bottom = -s;
    key.shadow.bias = -0.0005;
    this.scene.add(key);

    // Cool cyan studio rim light
    const rim = new THREE.DirectionalLight(0x38bdf8, 1.15);
    rim.position.set(-7, 5, -6);
    this.scene.add(rim);

    // Subtle warm crimson/amber studio fill
    const warm = new THREE.PointLight(0xf59e0b, 14, 16, 1.8);
    warm.position.set(-4.5, 3.2, -1.8);
    this.scene.add(warm);

    const crimson = new THREE.PointLight(0xf43f5e, 10, 14, 1.8);
    crimson.position.set(5.2, 2.8, 2.2);
    this.scene.add(crimson);
  }

  _buildPods() {
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x161b26, roughness: 0.3, metalness: 0.85 });
    for (const [id, pos] of Object.entries(POD_POS)) {
      const grp = new THREE.Group();
      grp.position.set(pos.x, 0, pos.z);

      // Machined dark metallic pedestal
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.50, 0.08, 32), baseMat);
      base.position.y = 0.04;
      base.receiveShadow = true;
      grp.add(base);

      // Glowing status ring on floor
      const ringMat = new THREE.MeshBasicMaterial({ color: STATE_COLOR.idle, transparent: true, opacity: 0.9 });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.54, 40), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.015;
      grp.add(ring);

      // Subtle outer pulse halo ring
      const haloMat = new THREE.MeshBasicMaterial({ color: STATE_COLOR.idle, transparent: true, opacity: 0.25, side: THREE.DoubleSide });
      const halo = new THREE.Mesh(new THREE.RingGeometry(0.56, 0.72, 40), haloMat);
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = 0.012;
      grp.add(halo);

      // Translucent vertical holographic beacon core
      const beamMat = new THREE.MeshBasicMaterial({ color: STATE_COLOR.idle, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide });
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 1.15, 24, 1, true), beamMat);
      beam.position.y = 0.66;
      grp.add(beam);

      // Floating holographic core crystal
      const coreMat = new THREE.MeshStandardMaterial({
        color: STATE_COLOR.idle,
        emissive: STATE_COLOR.idle,
        emissiveIntensity: 0.7,
        roughness: 0.2,
        metalness: 0.6,
      });
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), coreMat);
      core.position.y = 0.92;
      grp.add(core);

      // Invisible raycast hit cylinder
      const hit = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.55, 1.5, 16),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.position.y = 0.75;
      hit.userData.agentId = id;
      grp.add(hit);
      this.hitMeshes.push(hit);

      this.scene.add(grp);
      this.pods.set(id, { grp, ringMat, haloMat, halo, beamMat, core, coreMat, color: new THREE.Color(STATE_COLOR.idle) });
    }
  }

  _loadCars() {
    const loader = new GLTFLoader();
    const specs = [
      { file: '2026_redbull_rb22.glb', x: 0.55, z: 0.35, targetLen: 5.2, rotY: -0.34, padY: 0.082 },
      { file: 'audi_r8_lms_gt3_2016.glb', x: -3.45, z: -2.35, targetLen: 4.35, rotY: 0.42, padY: 0.082 },
    ];

    for (const sp of specs) {
      loader.load(
        `/api/models/${encodeURIComponent(sp.file)}`,
        (gltf) => {
          const root = gltf.scene;
          root.traverse((obj) => {
            if (obj.isMesh) {
              obj.castShadow = true;
              obj.receiveShadow = true;
              if (obj.material && obj.material.isMeshStandardMaterial) {
                obj.material.envMapIntensity = 1.15;
              }
            }
          });

          // Normalize scale & align longest axis along X
          const box = new THREE.Box3().setFromObject(root);
          const size = new THREE.Vector3();
          box.getSize(size);
          const maxHoriz = Math.max(size.x, size.z, 0.001);
          const scale = sp.targetLen / maxHoriz;
          root.scale.setScalar(scale);

          if (size.z > size.x) {
            root.rotation.y = Math.PI / 2;
          }

          // Wrap in holder to ground flush on pit pad
          const holder = new THREE.Group();
          holder.add(root);
          holder.updateMatrixWorld(true);
          const box2 = new THREE.Box3().setFromObject(holder);
          const center = new THREE.Vector3();
          box2.getCenter(center);
          root.position.x -= center.x;
          root.position.z -= center.z;
          root.position.y -= box2.min.y;

          holder.position.set(sp.x, sp.padY, sp.z);
          holder.rotation.y = sp.rotY;
          this.scene.add(holder);

          this._markLoaded();
        },
        undefined,
        (err) => {
          console.warn('[scene3d] failed to load', sp.file, err);
          this._markLoaded();
        }
      );
    }
  }

  _markLoaded() {
    this.loadedCount++;
    if (this.loadedCount >= this.totalModels && this.onReady) {
      this.onReady();
    }
  }

  _bindEvents() {
    const onResize = () => this.resize();
    window.addEventListener('resize', onResize);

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
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      downPos = null;
      if (dist > 6) return; // was an orbit drag
      const hit = pick(e);
      if (hit && this.onClickAgent) this.onClickAgent(hit);
    });
    this.canvas.addEventListener('pointermove', (e) => {
      this.canvas.style.cursor = pick(e) ? 'pointer' : 'grab';
    });
  }

  resize() {
    if (!this.renderer || !this.canvas) return;
    const parent = this.canvas.parentElement;
    const w = Math.max(1, parent ? parent.clientWidth : window.innerWidth);
    const h = Math.max(1, parent ? parent.clientHeight : window.innerHeight - 56);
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
    for (const [id, pod] of this.pods.entries()) {
      const a = this.agentsById[id];
      const hex = STATE_COLOR[a?.state] ?? STATE_COLOR.idle;
      pod.color.setHex(hex);
      pod.ringMat.color.copy(pod.color);
      pod.haloMat.color.copy(pod.color);
      pod.beamMat.color.copy(pod.color);
      pod.coreMat.color.copy(pod.color);
      pod.coreMat.emissive.copy(pod.color);
    }
  }

  focus(id) {
    this.focusedId = id;
    const pos = POD_POS[id];
    if (!pos) return;
    const target = new THREE.Vector3(pos.x, 0.75, pos.z);
    const dir = new THREE.Vector3(pos.x >= 0 ? 3.2 : -3.2, 2.5, 4.2);
    const camPos = target.clone().add(dir);
    this.camLerp = { camPos, target, t: 0 };
  }

  resetView() {
    this.focusedId = null;
    this.camLerp = { camPos: DEFAULT_CAM.clone(), target: DEFAULT_TGT.clone(), t: 0 };
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    if (!this.active) return;

    const dt = Math.min(0.05, this.clock.getDelta());
    const t = this.clock.getElapsedTime();

    // Smooth focus/reset camera transition
    if (this.camLerp) {
      const k = 1 - Math.exp(-5.5 * dt);
      this.camera.position.lerp(this.camLerp.camPos, k);
      this.controls.target.lerp(this.camLerp.target, k);
      if (this.camera.position.distanceTo(this.camLerp.camPos) < 0.04) {
        this.camLerp = null;
        this.lastInteract = t;
      }
    } else if (!this.userInteracting && t - this.lastInteract > 6) {
      // Gentle cinematic idle drift around the cars
      const angle = Math.sin(t * 0.14) * 0.18;
      const desiredX = DEFAULT_CAM.x * Math.cos(angle) - DEFAULT_CAM.z * Math.sin(angle);
      const desiredZ = DEFAULT_CAM.x * Math.sin(angle) + DEFAULT_CAM.z * Math.cos(angle);
      this.camera.position.x += (desiredX - this.camera.position.x) * dt * 0.6;
      this.camera.position.z += (desiredZ - this.camera.position.z) * dt * 0.6;
    }

    // Animate pods
    let idx = 0;
    for (const [id, pod] of this.pods.entries()) {
      const a = this.agentsById[id];
      const hot = a && (a.state === 'working' || a.state === 'rendering' || a.state === 'review');
      const pulse = 0.5 + 0.5 * Math.sin(t * (hot ? 3.8 : 1.5) + idx * 1.4);
      pod.core.rotation.y = t * (hot ? 1.6 : 0.6) + idx;
      pod.core.position.y = 0.92 + Math.sin(t * 2.2 + idx) * 0.06;
      const focusBoost = this.focusedId === id ? 0.35 : 0;
      pod.haloMat.opacity = (hot ? 0.18 + pulse * 0.28 : 0.1 + pulse * 0.08) + focusBoost;
      const sc = hot ? 0.96 + pulse * 0.18 : 1.0;
      pod.halo.scale.set(sc, sc, 1);
      pod.beamMat.opacity = (hot ? 0.14 + pulse * 0.1 : 0.08) + focusBoost * 0.3;
      idx++;
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);

    // Project 3D pod anchors to 2D screen coordinates for crisp floating pills
    if (this.onProject) {
      const w = this.canvas.clientWidth;
      const h = this.canvas.clientHeight;
      const out = [];
      for (const [id, pos] of Object.entries(POD_POS)) {
        const v = new THREE.Vector3(pos.x, 1.48, pos.z).project(this.camera);
        if (v.z > 1) continue;
        out.push({
          id,
          x: (v.x * 0.5 + 0.5) * w,
          y: (-v.y * 0.5 + 0.5) * h,
        });
      }
      this.onProject(out);
    }
  }
}

export const garageScene3D = new GarageScene3D();
window.GarageScene3D = garageScene3D;
