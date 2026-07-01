import * as THREE from 'three';

const PLAYER_BASE_SPEED = 4.2; // m/s
const PLAYER_SPRINT_MULTIPLIER = 1.8;
const ENEMY_BASE_SPEED = 2.0; // m/s, scaled by enemyAggression
const CATCH_RADIUS = 1.1;
const ARENA_HALF_SIZE = 17;
const STAMINA_MAX = 100;
const STAMINA_SPRINT_DRAIN_PER_SEC = 18; // multiplied by staminaRate
const STAMINA_REGEN_PER_SEC = 14;
const PLAYER_COLLIDE_RADIUS = 0.36;
const ENEMY_COLLIDE_RADIUS = 0.55;

const PUZZLE_LENGTHS = { simple: 2, standard: 3, advanced: 4 };

const PILLAR_COLORS = [0xef4444, 0x22c55e, 0x3b82f6, 0xf59e0b];
const PILLAR_POSITIONS = [
  new THREE.Vector3(-6, 0, -8),
  new THREE.Vector3(-2, 0, -10),
  new THREE.Vector3(2, 0, -10),
  new THREE.Vector3(6, 0, -8),
];

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

/** Small procedural canvas texture so the ground/walls read as rough stone instead of flat color. */
function makeStoneTexture({ base, speckle, crackAlpha, repeat }) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 1500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const v = Math.random();
    ctx.fillStyle = v > 0.5 ? speckle.light : speckle.dark;
    ctx.globalAlpha = Math.random() * 0.25;
    ctx.fillRect(x, y, 1.6, 1.6);
  }
  ctx.globalAlpha = crackAlpha;
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 1;
  for (let i = 0; i < 14; i++) {
    let x = Math.random() * size;
    let y = Math.random() * size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let j = 0; j < 5; j++) {
      x += (Math.random() - 0.5) * 70;
      y += (Math.random() - 0.5) * 70;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  return tex;
}

/**
 * ShadowKeep's 3D engine — a self-contained Three.js scene with player
 * movement, an aggression-scaled enemy chaser, a complexity-scaled
 * activation puzzle, and a stamina system. Every tunable comes from the
 * difficultyConfig JSON object {difficulty, enemyAggression,
 * puzzleComplexity, staminaRate, permadeath} passed in at construction.
 */
export class GameEngine {
  constructor(container, { difficultyConfig, settings, callbacks }) {
    this.container = container;
    this.difficultyConfig = difficultyConfig;
    this.settings = settings;
    this.callbacks = callbacks; // { onHud, onGameOver }

    this.keys = new Set();
    this.joystick = { x: 0, y: 0 };
    this.sprintHeld = false;
    this.interactRequested = false;

    this.stamina = STAMINA_MAX;
    this.elapsed = 0;
    this.status = 'playing'; // playing | gameover
    this.invulnerableUntil = 0;
    this._walkPhase = 0;
    this._demonPhase = 0;

    this.puzzleSequence = this._buildPuzzleSequence();
    this.puzzleProgress = 0;
    this.puzzleHintIndex = this.difficultyConfig.puzzleComplexity === 'advanced' ? -1 : this.puzzleSequence[0];

    this._lastHudEmit = 0;
    this._raf = null;
    this._clock = new THREE.Clock();

    this._initScene();
    this._bindInput();
  }

  _buildPuzzleSequence() {
    const length = PUZZLE_LENGTHS[this.difficultyConfig.puzzleComplexity] ?? 3;
    const pool = [0, 1, 2, 3];
    const sequence = [];
    for (let i = 0; i < length; i++) {
      sequence.push(pool[Math.floor(Math.random() * pool.length)]);
    }
    return sequence;
  }

  _initScene() {
    const { clientWidth: width, clientHeight: height } = this.container;
    const graphics = this.settings?.graphics ?? 'Medium';
    const hd3d = !!this.settings?.hd3d;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x030305);
    this.scene.fog = new THREE.Fog(0x030305, 10, 30);

    this.camera = new THREE.PerspectiveCamera(62, width / height, 0.1, 100);
    this.camera.position.set(0, 7, 9);

    const pixelRatioCap = hd3d ? window.devicePixelRatio : Math.min(window.devicePixelRatio, 1.5);
    const antialias = graphics === 'High' || graphics === 'Ultra';
    this.renderer = new THREE.WebGLRenderer({ antialias, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(pixelRatioCap);
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = graphics === 'High' || graphics === 'Ultra';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.container.appendChild(this.renderer.domElement);

    // Lighting — dim, cold, and moody on purpose.
    this.scene.add(new THREE.HemisphereLight(0x3a3a70, 0x0a0a10, 0.6));
    this.scene.add(new THREE.AmbientLight(0x4a3d6a, 0.32));
    const moon = new THREE.DirectionalLight(0x9fb4ff, 1.3);
    moon.position.set(-6, 12, 4);
    moon.castShadow = this.renderer.shadowMap.enabled;
    this.scene.add(moon);
    const rim = new THREE.PointLight(0x7c3aed, 1.1, 30);
    rim.position.set(0, 4, -9);
    this.scene.add(rim);

    // Ground
    const groundTex = makeStoneTexture({
      base: '#121017',
      speckle: { light: '#3a3550', dark: '#000000' },
      crackAlpha: 0.5,
      repeat: 12,
    });
    const groundGeo = new THREE.PlaneGeometry(ARENA_HALF_SIZE * 2.4, ARENA_HALF_SIZE * 2.4, 1, 1);
    const groundMat = new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.96 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = this.renderer.shadowMap.enabled;
    this.scene.add(ground);

    // Boundary walls (simple keep silhouette)
    const wallTex = makeStoneTexture({
      base: '#1a1822',
      speckle: { light: '#332e44', dark: '#000000' },
      crackAlpha: 0.4,
      repeat: 6,
    });
    const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.92 });
    const wallHeight = 3.4;
    const wallThickness = 0.6;
    const wallSpan = ARENA_HALF_SIZE * 2 + wallThickness;
    [
      [0, -ARENA_HALF_SIZE, wallSpan, wallThickness],
      [0, ARENA_HALF_SIZE, wallSpan, wallThickness],
      [-ARENA_HALF_SIZE, 0, wallThickness, wallSpan],
      [ARENA_HALF_SIZE, 0, wallThickness, wallSpan],
    ].forEach(([x, z, w, d]) => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, wallHeight, d), wallMat);
      wall.position.set(x, wallHeight / 2, z);
      wall.receiveShadow = this.renderer.shadowMap.enabled;
      this.scene.add(wall);
    });

    // Torches around the arena — the main source of warm light in an
    // otherwise cold, dark scene.
    this._createTorches();

    // Floating embers for atmosphere.
    this._createEmbers();

    // Player — a stylized teenage-boy figure instead of a bare capsule.
    const playerGroup = this._createPlayerModel();
    playerGroup.position.set(0, 0, 6);
    const playerFill = new THREE.PointLight(0x9fc0ff, 0.9, 6);
    playerFill.position.set(0, 1.6, 0.6);
    playerGroup.add(playerFill);
    this.scene.add(playerGroup);
    this.player = playerGroup;
    this.spawnPoint = playerGroup.position.clone();

    // Enemy — a hunched, horned demon instead of a plain cone.
    const demonGroup = this._createDemonModel();
    demonGroup.position.set(0, 0, -6);
    this.scene.add(demonGroup);
    this.enemy = demonGroup;
    this.enemyWander = new THREE.Vector3((Math.random() - 0.5) * 2, 0, (Math.random() - 0.5) * 2);

    // Puzzle pillars
    this.pillars = PILLAR_POSITIONS.map((pos, i) => {
      const mat = new THREE.MeshStandardMaterial({
        color: PILLAR_COLORS[i],
        emissive: PILLAR_COLORS[i],
        emissiveIntensity: 0.15,
      });
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 2.2, 16), mat);
      pillar.position.copy(pos).setY(1.1);
      pillar.userData.index = i;
      pillar.userData.activated = false;
      pillar.castShadow = this.renderer.shadowMap.enabled;
      this.scene.add(pillar);
      return pillar;
    });

    // Scattered obstacles — rubble, broken pillar stumps, spike clusters.
    this._createObstacles();

    this._resizeHandler = () => this._onResize();
    window.addEventListener('resize', this._resizeHandler);
  }

  _createTorches() {
    const positions = [
      new THREE.Vector3(-ARENA_HALF_SIZE + 1.2, 2.6, -ARENA_HALF_SIZE + 1.2),
      new THREE.Vector3(ARENA_HALF_SIZE - 1.2, 2.6, -ARENA_HALF_SIZE + 1.2),
      new THREE.Vector3(-ARENA_HALF_SIZE + 1.2, 2.6, ARENA_HALF_SIZE - 1.2),
      new THREE.Vector3(ARENA_HALF_SIZE - 1.2, 2.6, ARENA_HALF_SIZE - 1.2),
      new THREE.Vector3(0, 2.6, -ARENA_HALF_SIZE + 1.2),
      new THREE.Vector3(0, 2.6, ARENA_HALF_SIZE - 1.2),
    ];
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x1c1a20, roughness: 0.8 });
    const flameMat = new THREE.MeshStandardMaterial({ color: 0xff9433, emissive: 0xff5500, emissiveIntensity: 1.8 });
    this.torches = positions.map((pos, i) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.2, 6), poleMat);
      pole.position.copy(pos).setY(pos.y - 0.6);
      this.scene.add(pole);

      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.3, 6), flameMat);
      flame.position.copy(pos);
      this.scene.add(flame);

      const light = new THREE.PointLight(0xff7a1a, 1.6, 13, 2);
      light.position.copy(pos);
      this.scene.add(light);

      return { light, flame, base: 1.6, seed: i * 1.7 + Math.random() * 5 };
    });
  }

  _createEmbers() {
    const count = 140;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * ARENA_HALF_SIZE * 2;
      positions[i * 3 + 1] = Math.random() * 4;
      positions[i * 3 + 2] = (Math.random() - 0.5) * ARENA_HALF_SIZE * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xff8844,
      size: 0.07,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.embers = new THREE.Points(geo, mat);
    this.scene.add(this.embers);
  }

  _createPlayerModel() {
    const shadows = this.renderer.shadowMap.enabled;
    const skin = new THREE.MeshStandardMaterial({ color: 0xc08552, roughness: 0.7 });
    const hair = new THREE.MeshStandardMaterial({ color: 0x241a14, roughness: 0.75 });
    const hoodie = new THREE.MeshStandardMaterial({ color: 0x293241, roughness: 0.75, emissive: 0x0b1220, emissiveIntensity: 0.15 });
    const jeans = new THREE.MeshStandardMaterial({ color: 0x1f2733, roughness: 0.8 });
    const shoe = new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.55 });

    const group = new THREE.Group();

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 16), skin);
    head.position.set(0, 1.66, 0);
    head.castShadow = shadows;
    group.add(head);

    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 16, 12, 0, Math.PI * 2, 0, Math.PI / 1.7),
      hair
    );
    hairCap.position.set(0, 1.72, 0);
    group.add(hairCap);

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.5, 4, 8), hoodie);
    torso.position.set(0, 1.28, 0);
    torso.castShadow = shadows;
    group.add(torso);

    const hood = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.06, 8, 12, Math.PI), hoodie);
    hood.position.set(0, 1.5, -0.1);
    hood.rotation.set(Math.PI / 2.4, 0, 0);
    group.add(hood);

    const armGeo = new THREE.CapsuleGeometry(0.09, 0.4, 4, 6);
    const handGeo = new THREE.SphereGeometry(0.09, 8, 8);
    const makeArm = (side) => {
      const arm = new THREE.Group();
      arm.position.set(0.35 * side, 1.5, 0);
      const mesh = new THREE.Mesh(armGeo, hoodie);
      mesh.position.y = -0.24;
      mesh.castShadow = shadows;
      arm.add(mesh);
      const hand = new THREE.Mesh(handGeo, skin);
      hand.position.y = -0.48;
      arm.add(hand);
      return arm;
    };
    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);
    group.add(leftArm, rightArm);

    const legGeo = new THREE.CapsuleGeometry(0.11, 0.42, 4, 6);
    const shoeGeo = new THREE.BoxGeometry(0.17, 0.09, 0.27);
    const makeLeg = (side) => {
      const leg = new THREE.Group();
      leg.position.set(0.14 * side, 0.9, 0);
      const mesh = new THREE.Mesh(legGeo, jeans);
      mesh.position.y = -0.32;
      mesh.castShadow = shadows;
      leg.add(mesh);
      const shoeMesh = new THREE.Mesh(shoeGeo, shoe);
      shoeMesh.position.set(0, -0.6, 0.04);
      leg.add(shoeMesh);
      return leg;
    };
    const leftLeg = makeLeg(-1);
    const rightLeg = makeLeg(1);
    group.add(leftLeg, rightLeg);

    this.playerParts = { leftArm, rightArm, leftLeg, rightLeg, head, hairCap };
    return group;
  }

  _createDemonModel() {
    const shadows = this.renderer.shadowMap.enabled;
    const hide = new THREE.MeshStandardMaterial({ color: 0x170406, roughness: 0.55, metalness: 0.15, emissive: 0x3a0505, emissiveIntensity: 0.25 });
    const horn = new THREE.MeshStandardMaterial({ color: 0x0c0507, roughness: 0.4 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0xff2200, emissive: 0xff3300, emissiveIntensity: 2.4 });
    const wingMat = new THREE.MeshStandardMaterial({ color: 0x0a0102, roughness: 0.85, side: THREE.DoubleSide });

    const group = new THREE.Group();

    const torso = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 1), hide);
    torso.scale.set(0.85, 1.25, 0.7);
    torso.position.set(0, 0.95, 0.05);
    torso.rotation.x = 0.3;
    torso.castShadow = shadows;
    group.add(torso);

    const head = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.55, 6), hide);
    head.rotation.x = -Math.PI / 2;
    head.position.set(0, 1.48, -0.32);
    head.castShadow = shadows;
    group.add(head);

    const hornGeo = new THREE.ConeGeometry(0.05, 0.38, 6);
    const leftHorn = new THREE.Mesh(hornGeo, horn);
    leftHorn.position.set(-0.13, 1.72, -0.1);
    leftHorn.rotation.set(-0.3, 0, 0.4);
    group.add(leftHorn);
    const rightHorn = new THREE.Mesh(hornGeo, horn);
    rightHorn.position.set(0.13, 1.72, -0.1);
    rightHorn.rotation.set(-0.3, 0, -0.4);
    group.add(rightHorn);

    const eyeGeo = new THREE.SphereGeometry(0.045, 8, 8);
    const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
    leftEye.position.set(-0.09, 1.5, -0.55);
    group.add(leftEye);
    const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
    rightEye.position.set(0.09, 1.5, -0.55);
    group.add(rightEye);
    const eyeGlow = new THREE.PointLight(0xff2200, 1.1, 3.5);
    eyeGlow.position.set(0, 1.5, -0.5);
    group.add(eyeGlow);

    const armGeo = new THREE.CylinderGeometry(0.06, 0.04, 0.6, 6);
    const clawGeo = new THREE.ConeGeometry(0.025, 0.14, 4);
    const makeArm = (side) => {
      const arm = new THREE.Group();
      arm.position.set(0.4 * side, 1.25, 0);
      const mesh = new THREE.Mesh(armGeo, hide);
      mesh.position.y = -0.3;
      mesh.rotation.z = 0.2 * side;
      mesh.castShadow = shadows;
      arm.add(mesh);
      for (let i = 0; i < 3; i++) {
        const claw = new THREE.Mesh(clawGeo, horn);
        claw.position.set(-0.06 + i * 0.06, -0.62, 0.02);
        claw.rotation.x = Math.PI / 2;
        arm.add(claw);
      }
      return arm;
    };
    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);
    group.add(leftArm, rightArm);

    const legGeo = new THREE.CylinderGeometry(0.08, 0.05, 0.5, 6);
    const makeLeg = (side) => {
      const leg = new THREE.Group();
      leg.position.set(0.2 * side, 0.55, 0.02);
      const mesh = new THREE.Mesh(legGeo, hide);
      mesh.position.y = -0.25;
      mesh.castShadow = shadows;
      leg.add(mesh);
      return leg;
    };
    const leftLeg = makeLeg(-1);
    const rightLeg = makeLeg(1);
    group.add(leftLeg, rightLeg);

    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0);
    wingShape.lineTo(0.55, 0.35);
    wingShape.lineTo(0.85, 0.1);
    wingShape.lineTo(0.68, -0.05);
    wingShape.lineTo(0.75, -0.25);
    wingShape.lineTo(0.4, -0.1);
    wingShape.lineTo(0, 0);
    const wingGeo = new THREE.ShapeGeometry(wingShape);
    const leftWing = new THREE.Mesh(wingGeo, wingMat);
    leftWing.position.set(-0.2, 1.25, 0.2);
    leftWing.rotation.y = Math.PI / 2.3;
    leftWing.rotation.z = 0.35;
    group.add(leftWing);
    const rightWing = new THREE.Mesh(wingGeo, wingMat);
    rightWing.position.set(0.2, 1.25, 0.2);
    rightWing.rotation.y = -Math.PI / 2.3;
    rightWing.rotation.z = -0.35;
    rightWing.scale.x = -1;
    group.add(rightWing);

    this.demonParts = { leftArm, rightArm, leftLeg, rightLeg, torso, eyeGlow, leftWing, rightWing };
    return group;
  }

  _createObstacles() {
    const shadows = this.renderer.shadowMap.enabled;
    const exclusions = [
      { x: 0, z: 6, r: 3 }, // player spawn
      { x: 0, z: -6, r: 2.5 }, // enemy spawn
      ...PILLAR_POSITIONS.map((p) => ({ x: p.x, z: p.z, r: 2.3 })),
    ];
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x33333d, roughness: 0.95 });
    const stumpMat = new THREE.MeshStandardMaterial({ color: 0x26232b, roughness: 0.9 });
    const spikeMat = new THREE.MeshStandardMaterial({ color: 0x15151a, roughness: 0.5, metalness: 0.45 });

    this.obstacles = [];
    let attempts = 0;
    while (this.obstacles.length < 16 && attempts < 500) {
      attempts++;
      const x = (Math.random() * 2 - 1) * (ARENA_HALF_SIZE - 2.5);
      const z = (Math.random() * 2 - 1) * (ARENA_HALF_SIZE - 2.5);
      const tooClose =
        exclusions.some((e) => Math.hypot(x - e.x, z - e.z) < e.r) ||
        this.obstacles.some((o) => Math.hypot(x - o.x, z - o.z) < o.radius + 2.4);
      if (tooClose) continue;

      const roll = Math.random();
      let mesh;
      let radius;
      if (roll < 0.5) {
        const scale = 0.55 + Math.random() * 0.55;
        mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(scale, 0), rockMat);
        mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
        mesh.position.set(x, scale * 0.55, z);
        radius = scale * 0.85;
      } else if (roll < 0.8) {
        const heightM = 0.5 + Math.random() * 0.6;
        mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, heightM, 8), stumpMat);
        mesh.position.set(x, heightM / 2, z);
        mesh.rotation.y = Math.random() * Math.PI;
        radius = 0.6;
      } else {
        mesh = new THREE.Group();
        const count = 3 + Math.floor(Math.random() * 3);
        for (let i = 0; i < count; i++) {
          const h = 0.4 + Math.random() * 0.5;
          const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08, h, 5), spikeMat);
          const ang = (i / count) * Math.PI * 2;
          spike.position.set(Math.cos(ang) * 0.25, h / 2, Math.sin(ang) * 0.25);
          spike.rotation.x = (Math.random() - 0.5) * 0.3;
          spike.rotation.z = (Math.random() - 0.5) * 0.3;
          spike.castShadow = shadows;
          mesh.add(spike);
        }
        mesh.position.set(x, 0, z);
        radius = 0.55;
      }
      if (mesh.isMesh) {
        mesh.castShadow = shadows;
        mesh.receiveShadow = shadows;
      }
      this.scene.add(mesh);
      this.obstacles.push({ x, z, radius, mesh });
    }
  }

  _resolveObstacles(x, z, entityRadius) {
    let px = x;
    let pz = z;
    for (const obs of this.obstacles) {
      const dx = px - obs.x;
      const dz = pz - obs.z;
      const dist = Math.hypot(dx, dz);
      const minDist = obs.radius + entityRadius;
      if (dist < minDist) {
        if (dist > 0.0001) {
          const push = minDist - dist;
          px += (dx / dist) * push;
          pz += (dz / dist) * push;
        } else {
          px += minDist;
        }
      }
    }
    return { x: px, z: pz };
  }

  _bindInput() {
    this._keydown = (e) => this.keys.add(e.code);
    this._keyup = (e) => {
      this.keys.delete(e.code);
      if (e.code === 'KeyE') this.interactRequested = true;
    };
    window.addEventListener('keydown', this._keydown);
    window.addEventListener('keyup', this._keyup);
  }

  setJoystick(x, y) {
    this.joystick.x = clamp(x, -1, 1);
    this.joystick.y = clamp(y, -1, 1);
  }

  setSprint(held) {
    this.sprintHeld = held;
  }

  requestInteract() {
    this.interactRequested = true;
  }

  start() {
    this._clock.start();
    const loop = () => {
      const dt = Math.min(this._clock.getDelta(), 0.08);
      if (this.status === 'playing') this._tick(dt);
      this._updateAtmosphere(dt);
      this.renderer.render(this.scene, this.camera);
      this._raf = requestAnimationFrame(loop);
    };
    this._raf = requestAnimationFrame(loop);
  }

  _tick(dt) {
    this.elapsed += dt;
    this._updatePlayer(dt);
    this._updateEnemy(dt);
    this._updatePuzzle();
    this._checkCatch();
    this._emitHud();
  }

  _updateAtmosphere(dt) {
    this.torches?.forEach((t) => {
      const n = Math.sin(this.elapsed * 9 + t.seed) * 0.35 + Math.sin(this.elapsed * 23 + t.seed) * 0.15;
      t.light.intensity = t.base + n;
      t.flame.scale.y = 1 + n * 0.3;
    });
    if (this.embers) {
      const posAttr = this.embers.geometry.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        let y = posAttr.getY(i) + dt * 0.4;
        if (y > 4) y = 0;
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;
    }
  }

  _movementVector() {
    let x = 0;
    let z = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) z -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) z += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    x += this.joystick.x;
    z += this.joystick.y;
    const len = Math.hypot(x, z);
    if (len > 1) {
      x /= len;
      z /= len;
    }
    return { x, z, magnitude: Math.min(len, 1) };
  }

  _updatePlayer(dt) {
    const { x, z, magnitude } = this._movementVector();
    const sensitivity = 0.6 + ((this.settings?.controls?.sensitivity ?? 50) / 100) * 0.8;
    const wantsSprint = (this.sprintHeld || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) && this.stamina > 2;
    const speed = PLAYER_BASE_SPEED * sensitivity * (wantsSprint ? PLAYER_SPRINT_MULTIPLIER : 1);

    let px = clamp(this.player.position.x + x * speed * dt, -ARENA_HALF_SIZE + 1, ARENA_HALF_SIZE - 1);
    let pz = clamp(this.player.position.z + z * speed * dt, -ARENA_HALF_SIZE + 1, ARENA_HALF_SIZE - 1);
    ({ x: px, z: pz } = this._resolveObstacles(px, pz, PLAYER_COLLIDE_RADIUS));
    this.player.position.x = clamp(px, -ARENA_HALF_SIZE + 1, ARENA_HALF_SIZE - 1);
    this.player.position.z = clamp(pz, -ARENA_HALF_SIZE + 1, ARENA_HALF_SIZE - 1);

    if (magnitude > 0.05) {
      const targetAngle = Math.atan2(x, z);
      this.player.rotation.y = targetAngle;
    }

    // Walk-cycle limb animation.
    const moving = magnitude > 0.05;
    this._walkPhase += moving ? dt * (wantsSprint ? 15 : 9) : dt * 2;
    if (this.playerParts) {
      const swing = moving ? Math.sin(this._walkPhase) * 0.55 : 0;
      this.playerParts.leftArm.rotation.x = swing;
      this.playerParts.rightArm.rotation.x = -swing;
      this.playerParts.leftLeg.rotation.x = -swing;
      this.playerParts.rightLeg.rotation.x = swing;
      const bob = moving ? Math.abs(Math.sin(this._walkPhase * 2)) * 0.03 : Math.sin(this.elapsed * 1.6) * 0.012;
      this.playerParts.head.position.y = 1.66 + bob;
      this.playerParts.hairCap.position.y = 1.72 + bob;
    }

    // Stamina: drains while sprinting (rate scaled by difficulty), regens otherwise.
    const rate = this.difficultyConfig.staminaRate ?? 1;
    if (wantsSprint && magnitude > 0.05) {
      this.stamina = clamp(this.stamina - STAMINA_SPRINT_DRAIN_PER_SEC * rate * dt, 0, STAMINA_MAX);
    } else {
      this.stamina = clamp(this.stamina + STAMINA_REGEN_PER_SEC * dt, 0, STAMINA_MAX);
    }

    // Camera follows player.
    const camTarget = new THREE.Vector3(this.player.position.x, 7, this.player.position.z + 9);
    this.camera.position.lerp(camTarget, 1 - Math.pow(0.001, dt));
    this.camera.lookAt(this.player.position.x, 1, this.player.position.z);
  }

  _updateEnemy(dt) {
    const aggression = clamp(this.difficultyConfig.enemyAggression ?? 0.5, 0, 1);
    const detectionRadius = 4 + aggression * 14; // EZZ: small radius, Devilish: huge
    const speed = ENEMY_BASE_SPEED * (0.4 + aggression * 1.3) * (1 + this.elapsed / 240); // slowly ramps up
    const toPlayer = new THREE.Vector3().subVectors(this.player.position, this.enemy.position);
    toPlayer.y = 0;
    const distance = toPlayer.length();

    let moveDir;
    if (distance < detectionRadius) {
      moveDir = toPlayer.normalize();
    } else {
      // Idle wander when the player is out of range — most noticeable on EZZ.
      if (Math.random() < 0.01) {
        this.enemyWander.set((Math.random() - 0.5) * 2, 0, (Math.random() - 0.5) * 2).normalize();
      }
      moveDir = this.enemyWander;
    }

    let ex = clamp(this.enemy.position.x + moveDir.x * speed * dt, -ARENA_HALF_SIZE + 1, ARENA_HALF_SIZE - 1);
    let ez = clamp(this.enemy.position.z + moveDir.z * speed * dt, -ARENA_HALF_SIZE + 1, ARENA_HALF_SIZE - 1);
    ({ x: ex, z: ez } = this._resolveObstacles(ex, ez, ENEMY_COLLIDE_RADIUS));
    this.enemy.position.x = clamp(ex, -ARENA_HALF_SIZE + 1, ARENA_HALF_SIZE - 1);
    this.enemy.position.z = clamp(ez, -ARENA_HALF_SIZE + 1, ARENA_HALF_SIZE - 1);
    if (moveDir.lengthSq() > 0.0001) {
      this.enemy.rotation.y = Math.atan2(moveDir.x, moveDir.z);
    }

    // Demon idle/chase animation — twitchier and faster the closer it gets.
    const hunting = distance < detectionRadius;
    this._demonPhase += dt * (3 + aggression * 6 + (hunting ? 3 : 0));
    if (this.demonParts) {
      const s = Math.sin(this._demonPhase);
      this.demonParts.leftArm.rotation.x = s * 0.6;
      this.demonParts.rightArm.rotation.x = -s * 0.6;
      this.demonParts.leftLeg.rotation.x = -s * 0.4;
      this.demonParts.rightLeg.rotation.x = s * 0.4;
      this.demonParts.torso.rotation.x = 0.3 + Math.sin(this._demonPhase * 0.5) * 0.06;
      const wingFlap = Math.sin(this._demonPhase * 1.5) * 0.3;
      this.demonParts.leftWing.rotation.z = 0.35 + wingFlap;
      this.demonParts.rightWing.rotation.z = -0.35 - wingFlap;
      this.demonParts.eyeGlow.intensity = 1.0 + Math.sin(this.elapsed * 8) * 0.3 + (hunting ? 0.9 : 0);
    }

    this._enemyDistance = distance;
  }

  _updatePuzzle() {
    if (!this.interactRequested) return;
    this.interactRequested = false;
    if (this.puzzleSolved) return;

    const nearPillar = this.pillars.find((p) => p.position.distanceTo(this.player.position) < 1.6);
    if (!nearPillar) return;

    const expected = this.puzzleSequence[this.puzzleProgress];
    if (nearPillar.userData.index === expected) {
      nearPillar.userData.activated = true;
      nearPillar.material.emissiveIntensity = 0.9;
      this.puzzleProgress += 1;
      if (this.difficultyConfig.puzzleComplexity !== 'advanced') {
        this.puzzleHintIndex = this.puzzleSequence[this.puzzleProgress] ?? -1;
      }
      if (this.puzzleProgress >= this.puzzleSequence.length) {
        this.puzzleSolved = true;
        this._endRun('solved');
      }
    } else {
      // Wrong pillar — reset progress and visuals.
      this.puzzleProgress = 0;
      this.pillars.forEach((p) => {
        p.userData.activated = false;
        p.material.emissiveIntensity = 0.15;
      });
      this.puzzleHintIndex = this.difficultyConfig.puzzleComplexity === 'advanced' ? -1 : this.puzzleSequence[0];
    }
  }

  _checkCatch() {
    if (this.elapsed < this.invulnerableUntil) return;
    if (this._enemyDistance !== undefined && this._enemyDistance < CATCH_RADIUS) {
      if (this.difficultyConfig.permadeath) {
        this._endRun('died');
      } else {
        // Soft hit: respawn player, brief invulnerability, run continues.
        this.player.position.copy(this.spawnPoint);
        this.stamina = clamp(this.stamina - 20, 0, STAMINA_MAX);
        this.invulnerableUntil = this.elapsed + 1.5;
      }
    }
  }

  _endRun(outcome) {
    if (this.status !== 'playing') return;
    this.status = 'gameover';
    this.callbacks.onGameOver?.(outcome, this.elapsed);
  }

  /** Called by the React layer when the player deliberately exits mid-run. */
  endRunManually() {
    if (this.status !== 'playing') return;
    this.status = 'gameover';
    this.callbacks.onGameOver?.('survived', this.elapsed);
  }

  _emitHud(force = false) {
    if (!force && this.elapsed - this._lastHudEmit < 0.1) return;
    this._lastHudEmit = this.elapsed;
    this.callbacks.onHud?.({
      stamina: this.stamina,
      staminaMax: STAMINA_MAX,
      elapsed: this.elapsed,
      puzzleProgress: this.puzzleProgress,
      puzzleTotal: this.puzzleSequence.length,
      puzzleHintIndex: this.puzzleHintIndex,
      enemyDistance: this._enemyDistance ?? null,
      sprinting: this.sprintHeld,
    });
  }

  _onResize() {
    if (!this.container || !this.renderer) return;
    const { clientWidth: width, clientHeight: height } = this.container;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  dispose() {
    if (this._raf) cancelAnimationFrame(this._raf);
    window.removeEventListener('resize', this._resizeHandler);
    window.removeEventListener('keydown', this._keydown);
    window.removeEventListener('keyup', this._keyup);
    this.scene?.traverse((obj) => {
      obj.geometry?.dispose?.();
      const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
      materials.forEach((m) => {
        if (!m) return;
        m.map?.dispose?.();
        m.dispose?.();
      });
    });
    this.renderer?.dispose();
    if (this.renderer?.domElement?.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
