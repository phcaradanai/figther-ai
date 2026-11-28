// ============================================================================
// Golden Glade ("Golden Scene") — Hand-Painted Storybook Diorama Benchmark
// Includes:
// - 1024x1024 gouache-painted meadow, moss, & stepping-stone courtyard texture
// - Wind-swaying instanced grass tufts & wildflowers (scaled by grassDensity)
// - Weathered limestone pathway slabs & curbs
// - Layered painterly storybook trees & mossy boulders with ground contact shadows
// - North-west Sanctuary Archway & swaying amber lantern shrine
// - Floating sunlit pollen & petal ambient particles
// ============================================================================
import * as THREE from 'three';
import { makeParticleAtlas, makeShadowTexture } from './textures.js';

function makeRng(seed = 42) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function paintBrushStroke(ctx, x, y, len, wid, angle, color, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, len * 0.5, wid * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Generates a 1024x1024 hand-painted gouache meadow + stone pathway + central courtyard medallion.
 */
export function makeGoldenMeadowFloor() {
  const S = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  const rand = makeRng(1707);

  // 1. Rich warm sage-olive meadow wash
  const baseGrad = ctx.createRadialGradient(S * 0.5, S * 0.5, S * 0.08, S * 0.5, S * 0.5, S * 0.72);
  baseGrad.addColorStop(0.0, '#9db26e');
  baseGrad.addColorStop(0.55, '#869e5d');
  baseGrad.addColorStop(1.0, '#6c834c');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, S, S);

  // 2. Watercolor / gouache painterly mottled washes across grass
  const meadowTones = ['#9fb671', '#b4c278', '#738b52', '#8fa664', '#637846', '#c1c681'];
  for (let i = 0; i < 420; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const col = meadowTones[Math.floor(rand() * meadowTones.length)];
    paintBrushStroke(ctx, x, y, 42 + rand() * 88, 16 + rand() * 38, rand() * Math.PI, col, 0.10 + rand() * 0.14);
  }

  // 3. Organic Hand-Painted Flagstone Pathway running SW -> NE across the glade
  const pathPts = [];
  for (let i = 0; i <= 22; i++) {
    const t = i / 22;
    const px = S * (0.10 + t * 0.80) + Math.sin(t * Math.PI * 2.0) * 26;
    const py = S * (0.90 - t * 0.80) + Math.cos(t * Math.PI * 1.5) * 20;
    pathPts.push([px, py]);
  }
  // Soft worn earth & moss bed along the path
  for (const [px, py] of pathPts) {
    paintBrushStroke(ctx, px, py, 118, 86, -0.78, '#7a7549', 0.18);
    paintBrushStroke(ctx, px, py, 86, 62, -0.78, '#958761', 0.22);
  }

  // Spaced organic hand-painted flagstones (irregular stone shapes, never overlapping coin stacks)
  const drawFlagstone = (cx, cy, rw, rh, ang, tone) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    const trace = (ox, oy) => {
      ctx.beginPath();
      const verts = 7;
      for (let v = 0; v < verts; v++) {
        const a = (v / verts) * Math.PI * 2;
        const radScale = 0.82 + ((v * 37) % 10) * 0.025;
        const vx = ox + Math.cos(a) * rw * radScale;
        const vy = oy + Math.sin(a) * rh * radScale;
        if (v === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      }
      ctx.closePath();
    };
    ctx.globalAlpha = 0.36;
    ctx.fillStyle = '#4e4435';
    trace(2.5, 3.5);
    ctx.fill();

    ctx.globalAlpha = 0.90;
    const g = ctx.createLinearGradient(-rw, -rh, rw, rh);
    g.addColorStop(0, '#eadcbe');
    g.addColorStop(0.55, tone);
    g.addColorStop(1, '#ab9976');
    ctx.fillStyle = g;
    trace(0, 0);
    ctx.fill();

    ctx.globalAlpha = 0.38;
    ctx.strokeStyle = '#635642';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  };

  for (let i = 0; i < pathPts.length; i++) {
    const [px, py] = pathPts[i];
    if (Math.hypot(px - S * 0.5, py - S * 0.5) < S * 0.22) continue;
    const sideShift = (i % 2 === 0 ? -1 : 1) * (10 + rand() * 14);
    const toneA = i % 3 === 0 ? '#d8c8a3' : '#cbb992';
    drawFlagstone(px + sideShift * 0.6, py - sideShift * 0.6, 22 + rand() * 9, 16 + rand() * 7, -0.78 + (rand() - 0.5) * 0.5, toneA);
    if (rand() > 0.35) {
      drawFlagstone(px - sideShift * 1.1, py + sideShift * 1.1, 14 + rand() * 7, 11 + rand() * 6, rand() * Math.PI, '#c2af88');
    }
  }

  // 4. Central Weathered Storybook Courtyard Ring (keeps duel silhouettes crystal clear!)
  const cx = S * 0.5;
  const cy = S * 0.5;
  const ringWash = ctx.createRadialGradient(cx, cy, S * 0.04, cx, cy, S * 0.25);
  ringWash.addColorStop(0.0, 'rgba(229, 215, 182, 0.96)');
  ringWash.addColorStop(0.70, 'rgba(211, 194, 155, 0.92)');
  ringWash.addColorStop(0.90, 'rgba(164, 155, 114, 0.72)');
  ringWash.addColorStop(1.0, 'rgba(134, 158, 93, 0.0)');
  ctx.fillStyle = ringWash;
  ctx.beginPath();
  ctx.arc(cx, cy, S * 0.255, 0, Math.PI * 2);
  ctx.fill();

  // Concentric painted stone paver seams & subtle sun-compass motif
  ctx.save();
  ctx.translate(cx, cy);
  for (const [rad, lw, col, alpha] of [
    [S * 0.205, 5, '#7e6f56', 0.52],
    [S * 0.195, 3, '#f2e6ca', 0.55],
    [S * 0.125, 4, '#8a7a5f', 0.48],
    [S * 0.068, 3, '#9a865f', 0.42]
  ]) {
    ctx.strokeStyle = col;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Radial stone joint lines
  ctx.strokeStyle = '#7b6b52';
  ctx.globalAlpha = 0.36;
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const inner = i % 2 === 0 ? S * 0.068 : S * 0.125;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
    ctx.lineTo(Math.cos(a) * S * 0.205, Math.sin(a) * S * 0.205);
    ctx.stroke();
  }
  // Moss crevices encroaching gently on outer ring
  for (let i = 0; i < 28; i++) {
    const a = rand() * Math.PI * 2;
    const d = S * (0.19 + rand() * 0.06);
    paintBrushStroke(ctx, Math.cos(a) * d, Math.sin(a) * d, 24 + rand() * 34, 12 + rand() * 18, a, '#789251', 0.38);
  }
  ctx.restore();

  // 5. Fine grass blade flecks & clover dots in outer meadow
  for (let i = 0; i < 1600; i++) {
    const x = rand() * S;
    const y = rand() * S;
    if (Math.hypot(x - cx, y - cy) < S * 0.19) continue;
    ctx.globalAlpha = 0.14 + rand() * 0.18;
    ctx.fillStyle = rand() > 0.45 ? '#b9ca7c' : '#5f7742';
    ctx.fillRect(x, y, 2 + rand() * 4, 1.5 + rand() * 2.5);
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeSoftLeafTexture() {
  const S = 128;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(S * 0.5, S * 0.45, S * 0.05, S * 0.5, S * 0.5, S * 0.48);
  grad.addColorStop(0.0, 'rgba(255,255,255,0.96)');
  grad.addColorStop(0.65, 'rgba(255,255,255,0.75)');
  grad.addColorStop(1.0, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, S, S);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCrossedGrassGeometry() {
  // Two crossed, gently curved blades per tuft (only 12 triangles per tuft!)
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];
  let vBase = 0;

  for (const yaw of [0, Math.PI / 2.2]) {
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    const bend = 0.09;
    const pts = [
      [-0.08, 0.0, 0.0, 0, 0],
      [0.08, 0.0, 0.0, 1, 0],
      [-0.055, 0.22, bend * 0.35, 0, 0.55],
      [0.055, 0.22, bend * 0.35, 1, 0.55],
      [0.0, 0.46, bend, 0.5, 1.0]
    ];
    for (const [lx, ly, lz, u, v] of pts) {
      positions.push(lx * cos - lz * sin, ly, lx * sin + lz * cos);
      normals.push(0, 1, 0);
      uvs.push(u, v);
    }
    indices.push(
      vBase + 0, vBase + 1, vBase + 2,
      vBase + 1, vBase + 3, vBase + 2,
      vBase + 2, vBase + 3, vBase + 4
    );
    vBase += 5;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createPainterlyTree(stage, x, y, z, scale, seed) {
  const rand = makeRng(seed);
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.scale.setScalar(scale);

  // Soft contact shadow underneath tree
  const shMat = stage.track(new THREE.MeshBasicMaterial({
    map: makeShadowTexture(),
    color: '#4b4537',
    transparent: true,
    opacity: 0.65,
    depthWrite: false
  }));
  const shadowDisc = new THREE.Mesh(stage.track(new THREE.PlaneGeometry(3.4, 3.4)), shMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.03;
  group.add(shadowDisc);

  // Organic curved trunk + root flare
  const barkMat = stage.track(new THREE.MeshStandardMaterial({
    color: '#795a42',
    roughness: 0.92,
    metalness: 0.0
  }));
  const trunk = new THREE.Mesh(stage.track(new THREE.CylinderGeometry(0.16, 0.34, 1.85, 8)), barkMat);
  trunk.position.y = 0.92;
  trunk.rotation.z = (rand() - 0.5) * 0.08;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  group.add(trunk);

  // Secondary branch fork
  const branch = new THREE.Mesh(stage.track(new THREE.CylinderGeometry(0.08, 0.14, 0.95, 6)), barkMat);
  branch.position.set(0.24, 1.55, 0.08);
  branch.rotation.z = -0.58;
  branch.castShadow = true;
  group.add(branch);

  // Multi-sphere soft storybook foliage canopy (warm sunlit top + cool sage lower puffs)
  const canopyGroup = new THREE.Group();
  canopyGroup.position.y = 2.05;
  group.add(canopyGroup);

  const canopyPuffs = [
    [0, 0.35, 0, 1.05, '#6b9449'],
    [-0.65, 0.02, 0.25, 0.78, '#587f3e'],
    [0.68, 0.08, -0.18, 0.76, '#769f51'],
    [0.12, 0.12, 0.62, 0.72, '#648b44'],
    [-0.18, 0.15, -0.58, 0.74, '#507539'],
    [0.05, 0.85, 0.04, 0.68, '#8cb35b']
  ];
  for (const [cx, cy, cz, cr, hex] of canopyPuffs) {
    const geo = stage.track(new THREE.IcosahedronGeometry(cr, 2));
    // Soft vertex color gradient from cool moss base to warm sunlit crown
    const pos = geo.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    const baseC = new THREE.Color(hex);
    const lowC = baseC.clone().multiplyScalar(0.64).lerp(new THREE.Color('#3b5a4d'), 0.30);
    const hiC = baseC.clone().lerp(new THREE.Color('#ced88a'), 0.28);
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const ny = (pos.getY(i) / cr) * 0.5 + 0.5;
      tmp.copy(lowC).lerp(hiC, ny);
      cols[i * 3] = tmp.r;
      cols[i * 3 + 1] = tmp.g;
      cols[i * 3 + 2] = tmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    const mat = stage.track(new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.96,
      metalness: 0.0,
      envMapIntensity: 0.08
    }));
    const puff = new THREE.Mesh(geo, mat);
    puff.position.set(cx, cy, cz);
    puff.scale.set(1.06, 0.86, 1.04);
    puff.castShadow = true;
    puff.receiveShadow = true;
    canopyGroup.add(puff);
  }

  return { group, canopyGroup, phase: rand() * Math.PI * 2 };
}

function createMossyBoulder(stage, x, y, z, sx, sy, sz, seed) {
  const rand = makeRng(seed);
  const geo = stage.track(new THREE.DodecahedronGeometry(0.65, 1));
  const pos = geo.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  const stoneC = new THREE.Color('#9e9584');
  const shadeC = new THREE.Color('#6b665d');
  const mossC = new THREE.Color('#779656');
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const jitter = 0.88 + rand() * 0.22;
    pos.setXYZ(i, vx * jitter, vy * jitter, vz * jitter);
    const up = Math.max(0, Math.min(1, vy * 0.9 + 0.45));
    tmp.copy(shadeC).lerp(stoneC, up);
    if (vy > 0.15) tmp.lerp(mossC, (vy - 0.15) * 0.95);
    cols[i * 3] = tmp.r;
    cols[i * 3 + 1] = tmp.g;
    cols[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  geo.computeVertexNormals();

  const mat = stage.track(new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.0
  }));
  const rock = new THREE.Mesh(geo, mat);
  rock.position.set(x, y + sy * 0.32, z);
  rock.scale.set(sx, sy, sz);
  rock.rotation.y = rand() * Math.PI * 2;
  rock.castShadow = true;
  rock.receiveShadow = true;
  return rock;
}

function createSanctuaryArchway(stage, x, y, z) {
  const archGroup = new THREE.Group();
  archGroup.position.set(x, y, z);
  archGroup.rotation.y = Math.PI * 0.22;

  const stoneMat = stage.track(new THREE.MeshStandardMaterial({ color: '#d8cbb0', roughness: 0.88, metalness: 0.02 }));
  const stoneDarkMat = stage.track(new THREE.MeshStandardMaterial({ color: '#a89b82', roughness: 0.92, metalness: 0.0 }));
  const mossMat = stage.track(new THREE.MeshStandardMaterial({ color: '#749854', roughness: 0.90, metalness: 0.0 }));

  // Stepped stone plinth
  const plinth = new THREE.Mesh(stage.track(new THREE.BoxGeometry(3.8, 0.26, 1.35)), stoneDarkMat);
  plinth.position.y = 0.13;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  archGroup.add(plinth);

  // Twin weathered columns
  for (const sx of [-1.28, 1.28]) {
    const base = new THREE.Mesh(stage.track(new THREE.BoxGeometry(0.62, 0.30, 0.62)), stoneDarkMat);
    base.position.set(sx, 0.41, 0);
    const col = new THREE.Mesh(stage.track(new THREE.CylinderGeometry(0.22, 0.26, 2.25, 10)), stoneMat);
    col.position.set(sx, 1.68, 0);
    const cap = new THREE.Mesh(stage.track(new THREE.BoxGeometry(0.58, 0.24, 0.58)), stoneDarkMat);
    cap.position.set(sx, 2.92, 0);
    for (const m of [base, col, cap]) {
      m.castShadow = true;
      m.receiveShadow = true;
      archGroup.add(m);
    }
  }

  // Curved keystone arch lintel
  const lintel = new THREE.Mesh(stage.track(new THREE.TorusGeometry(1.28, 0.22, 8, 18, Math.PI)), stoneMat);
  lintel.position.set(0, 2.95, 0);
  lintel.castShadow = true;
  lintel.receiveShadow = true;
  archGroup.add(lintel);

  // Keystone emblem & mossy vine drape
  const keystone = new THREE.Mesh(stage.track(new THREE.BoxGeometry(0.42, 0.56, 0.52)), stoneDarkMat);
  keystone.position.set(0, 4.24, 0);
  keystone.castShadow = true;
  archGroup.add(keystone);

  for (const [mx, my, mz, mr] of [[-0.95, 3.62, 0.14, 0.24], [-0.55, 3.98, 0.16, 0.20], [1.05, 3.30, -0.12, 0.22], [1.22, 2.65, 0.18, 0.18]]) {
    const vine = new THREE.Mesh(stage.track(new THREE.IcosahedronGeometry(mr, 1)), mossMat);
    vine.position.set(mx, my, mz);
    vine.castShadow = true;
    archGroup.add(vine);
  }

  // Hanging wrought-iron amber lantern
  const ironMat = stage.track(new THREE.MeshStandardMaterial({ color: '#453b38', roughness: 0.72, metalness: 0.25 }));
  const lanternPivot = new THREE.Group();
  lanternPivot.position.set(0, 3.92, 0);
  const chain = new THREE.Mesh(stage.track(new THREE.CylinderGeometry(0.02, 0.02, 0.55, 6)), ironMat);
  chain.position.y = -0.28;
  const housing = new THREE.Mesh(stage.track(new THREE.CylinderGeometry(0.14, 0.11, 0.28, 6)), ironMat);
  housing.position.y = -0.62;
  const amberCore = new THREE.Mesh(
    stage.track(new THREE.SphereGeometry(0.095, 10, 8)),
    stage.track(new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffcb77').multiplyScalar(1.45) }))
  );
  amberCore.position.y = -0.62;
  lanternPivot.add(chain, housing, amberCore);
  archGroup.add(lanternPivot);

  // Subtle warm local lantern fill light (low intensity, no harsh hot spot)
  const lanternLight = new THREE.PointLight('#ffca7a', 2.4, 9, 2);
  lanternLight.position.set(0, 3.2, 0.2);
  archGroup.add(lanternLight);

  return { group: archGroup, lanternPivot, lanternLight };
}

export function buildGoldenGladeProps(stage) {
  const controller = {
    grassInst: null,
    flowerInst: null,
    maxGrassCount: 0,
    maxFlowerCount: 0,
    grassUniforms: {
      uTime: { value: 0 },
      uWindIntensity: { value: 1.0 },
      uGrassColorA: { value: new THREE.Color('#5f7d40') },
      uGrassColorB: { value: new THREE.Color('#9db360') }
    },
    propGroups: [],
    treeCanopies: [],
    lanternPivot: null,
    ambientPoints: null,
    ambientBasePos: null,
    ambientCount: 120,
    windIntensity: 1.0
  };

  // 1. Low Weathered Stone Garden Lantern Posts & Stepping Curbs along path edges (never obstructing combat)
  const postStoneMat = stage.track(new THREE.MeshStandardMaterial({ color: '#c4b698', roughness: 0.94, metalness: 0.0, envMapIntensity: 0.1 }));
  const lanternGlowMat = stage.track(new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd380').multiplyScalar(1.3) }));
  const stonePostSpecs = [[-9.8, 7.6], [7.8, -9.8]];
  for (const [lx, lz] of stonePostSpecs) {
    const post = new THREE.Group();
    post.position.set(lx, 0, lz);
    const base = new THREE.Mesh(stage.track(new THREE.BoxGeometry(0.46, 0.24, 0.46)), postStoneMat);
    base.position.y = 0.12;
    const shaft = new THREE.Mesh(stage.track(new THREE.BoxGeometry(0.28, 0.52, 0.28)), postStoneMat);
    shaft.position.y = 0.50;
    const glow = new THREE.Mesh(stage.track(new THREE.BoxGeometry(0.20, 0.18, 0.20)), lanternGlowMat);
    glow.position.y = 0.85;
    const cap = new THREE.Mesh(stage.track(new THREE.ConeGeometry(0.36, 0.24, 4)), postStoneMat);
    cap.rotation.y = Math.PI / 4;
    cap.position.y = 1.04;
    for (const m of [base, shaft, cap]) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
    post.add(base, shaft, glow, cap);
    stage.group.add(post);
    controller.propGroups.push(post);
  }

  // 2. Instanced Wind-Swaying Painterly Grass Tufts (matte gouache, kept off stone ring, path & tree trunks)
  const grassCount = 1650;
  controller.baseGrassCount = 1100;
  controller.maxGrassCount = grassCount;
  const grassGeo = stage.track(createCrossedGrassGeometry());
  const grassMat = stage.track(new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 1.0,
    metalness: 0.0,
    envMapIntensity: 0.05,
    side: THREE.DoubleSide
  }));
  grassMat.customProgramCacheKey = () => 'golden-glade-grass-v2';
  grassMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = controller.grassUniforms.uTime;
    shader.uniforms.uWindIntensity = controller.grassUniforms.uWindIntensity;
    shader.uniforms.uGrassColorA = controller.grassUniforms.uGrassColorA;
    shader.uniforms.uGrassColorB = controller.grassUniforms.uGrassColorB;

    shader.vertexShader =
      `varying float vBladeH;\nvarying float vBladeSeed;\nuniform float uTime;\nuniform float uWindIntensity;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        /* glsl */`
        #include <begin_vertex>
        vBladeH = clamp(uv.y, 0.0, 1.0);
        vec3 instOrigin = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
        vBladeSeed = fract(sin(dot(instOrigin.xz, vec2(12.9898, 78.233))) * 43758.5453);
        float swayPhase = uTime * (1.8 + vBladeSeed * 0.8) + instOrigin.x * 0.45 + instOrigin.z * 0.38;
        float sway = sin(swayPhase) * 0.10 * uWindIntensity * vBladeH * vBladeH;
        transformed.x += sway;
        transformed.z += sway * 0.55;
        `
      );
    shader.fragmentShader =
      `varying float vBladeH;\nvarying float vBladeSeed;\nuniform vec3 uGrassColorA;\nuniform vec3 uGrassColorB;\n` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        /* glsl */`
        #include <color_fragment>
        vec3 baseGrass = mix(uGrassColorA * 0.78, uGrassColorB * 0.96, vBladeH);
        vec3 tipWarm = mix(baseGrass, baseGrass * vec3(1.06, 1.02, 0.86), vBladeSeed * 0.38);
        diffuseColor.rgb *= tipWarm;
        `
      );
  };

  const treeSpecs = [
    [-13.2, 0, -12.8, 1.12, 101],
    [-13.8, 0, -4.5, 0.92, 102],
    [-3.8, 0, -13.6, 0.98, 103],
    [13.0, 0, -12.6, 1.05, 104],
    [-12.8, 0, 12.6, 0.88, 105]
  ];

  const grassInst = new THREE.InstancedMesh(grassGeo, grassMat, grassCount);
  grassInst.receiveShadow = true;
  const rand = makeRng(2026);
  const dummy = new THREE.Object3D();
  const flowerCoords = [];
  let gi = 0;
  for (let attempt = 0; attempt < 5000 && gi < grassCount; attempt++) {
    const x = -15.4 + rand() * 30.8;
    const z = -15.4 + rand() * 30.8;
    const distCenter = Math.hypot(x, z);
    // Keep central stone arena ring open & readable for melee combat
    if (distCenter < 7.6) continue;
    // Keep stepping-stone diagonal corridor clean
    const diagDist = Math.abs(x + z) * Math.SQRT1_2;
    if (diagDist < 2.35) continue;
    // Keep away from tree bases & archway plinth
    if (treeSpecs.some(([tx, , tz]) => Math.hypot(x - tx, z - tz) < 1.35)) continue;
    if (Math.hypot(x + 7.2, z + 8.8) < 2.2) continue;

    dummy.position.set(x, 0.0, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    const sc = 0.75 + rand() * 0.72;
    dummy.scale.set(sc * 1.25, sc * (0.72 + rand() * 0.35), sc * 1.25);
    dummy.updateMatrix();
    grassInst.setMatrixAt(gi++, dummy.matrix);

    if (flowerCoords.length < 130 && rand() < 0.14) {
      flowerCoords.push([x + (rand() - 0.5) * 0.22, 0.20 * sc, z + (rand() - 0.5) * 0.22, sc]);
    }
  }
  grassInst.count = gi;
  controller.maxGrassCount = gi;
  grassInst.instanceMatrix.needsUpdate = true;
  stage.group.add(grassInst);
  controller.grassInst = grassInst;
  controller.propGroups.push(grassInst);

  // 3. Instanced Wildflowers (cream, buttercup, soft lavender)
  const flowerGeo = stage.track(new THREE.IcosahedronGeometry(0.085, 0));
  const flowerMat = stage.track(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85, metalness: 0.0 }));
  const flowerCount = flowerCoords.length;
  controller.maxFlowerCount = flowerCount;
  const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, Math.max(1, flowerCount));
  const flowerColors = [new THREE.Color('#fff4c2'), new THREE.Color('#ffd970'), new THREE.Color('#e3ccf5')];
  for (let i = 0; i < flowerCount; i++) {
    const [fx, fy, fz, fs] = flowerCoords[i];
    dummy.position.set(fx, fy, fz);
    dummy.rotation.set(0, rand() * Math.PI, 0);
    dummy.scale.setScalar(fs);
    dummy.updateMatrix();
    flowerInst.setMatrixAt(i, dummy.matrix);
    flowerInst.setColorAt(i, flowerColors[i % flowerColors.length]);
  }
  flowerInst.count = flowerCount;
  flowerInst.instanceMatrix.needsUpdate = true;
  if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
  stage.group.add(flowerInst);
  controller.flowerInst = flowerInst;
  controller.propGroups.push(flowerInst);

  // 4. Perimeter Stylized Trees (framed around NW/NE/SW edges so camera view is unobstructed)
  for (const [tx, ty, tz, ts, tseed] of treeSpecs) {
    const tree = createPainterlyTree(stage, tx, ty, tz, ts, tseed);
    stage.group.add(tree.group);
    controller.propGroups.push(tree.group);
    controller.treeCanopies.push(tree);
  }

  // 5. Mossy Perimeter Boulders
  const rockSpecs = [
    [-11.2, 0, -10.8, 1.15, 0.85, 0.95, 201],
    [-12.0, 0, -9.2, 0.72, 0.56, 0.70, 202],
    [-14.2, 0, 2.2, 0.95, 0.72, 0.88, 203],
    [11.4, 0, -13.6, 1.05, 0.78, 0.92, 204],
    [13.6, 0, -7.8, 0.82, 0.62, 0.78, 205],
    [-8.6, 0, -14.0, 0.90, 0.68, 0.82, 206],
    [12.4, 0, 11.8, 0.86, 0.65, 0.82, 207],
    [-13.6, 0, 8.6, 0.78, 0.58, 0.75, 208]
  ];
  for (const [rx, ry, rz, sx, sy, sz, rseed] of rockSpecs) {
    const rock = createMossyBoulder(stage, rx, ry, rz, sx, sy, sz, rseed);
    stage.group.add(rock);
    controller.propGroups.push(rock);
  }

  // 6. North-West Sanctuary Archway & Amber Lantern (positioned cleanly inside cam=41 framing)
  const arch = createSanctuaryArchway(stage, -7.2, 0, -8.8);
  arch.group.scale.setScalar(0.84);
  stage.group.add(arch.group);
  controller.propGroups.push(arch.group);
  controller.lanternPivot = arch.lanternPivot;

  // 7. Distant Floating Painterly Islets (gives diorama horizon depth)
  const distantIslets = [
    [-29, -4.5, -18, 4.2],
    [-14, -5.0, -31, 4.8],
    [16, -4.2, -30, 4.5],
    [30, -5.5, -12, 3.8],
    [-28, -5.8, 18, 3.4]
  ];
  for (const [ix, iy, iz, ir] of distantIslets) {
    stage.islet(ix, iy, iz, ir);
  }

  // 8. Ambient Sunlit Pollen & Falling Leaf Particles
  const pCount = controller.ambientCount;
  const pPos = new Float32Array(pCount * 3);
  const pBase = new Float32Array(pCount * 3);
  const pCol = new Float32Array(pCount * 3);
  const pollenColors = [new THREE.Color('#fff0b5'), new THREE.Color('#ffe094'), new THREE.Color('#d7ebb0')];
  for (let i = 0; i < pCount; i++) {
    const px = (rand() - 0.5) * 30;
    const py = 0.45 + rand() * 4.2;
    const pz = (rand() - 0.5) * 30;
    pPos[i * 3] = pBase[i * 3] = px;
    pPos[i * 3 + 1] = pBase[i * 3 + 1] = py;
    pPos[i * 3 + 2] = pBase[i * 3 + 2] = pz;
    const c = pollenColors[i % pollenColors.length];
    pCol[i * 3] = c.r;
    pCol[i * 3 + 1] = c.g;
    pCol[i * 3 + 2] = c.b;
  }
  const pGeo = stage.track(new THREE.BufferGeometry());
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  const pMat = stage.track(new THREE.PointsMaterial({
    size: 0.19,
    map: stage.track(makeSoftLeafTexture()),
    vertexColors: true,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }));
  const points = new THREE.Points(pGeo, pMat);
  points.frustumCulled = false;
  stage.group.add(points);
  controller.ambientPoints = points;
  controller.ambientBasePos = pBase;
  controller.propGroups.push(points);

  // Per-frame subtle environmental motion
  stage.animated.push((t) => {
    controller.grassUniforms.uTime.value = t;
    const w = controller.windIntensity;
    for (const tc of controller.treeCanopies) {
      tc.canopyGroup.rotation.z = Math.sin(t * 1.1 + tc.phase) * 0.025 * w;
      tc.canopyGroup.rotation.x = Math.cos(t * 0.85 + tc.phase) * 0.018 * w;
    }
    if (controller.lanternPivot) {
      controller.lanternPivot.rotation.z = Math.sin(t * 1.7) * 0.045 * w;
      controller.lanternPivot.rotation.x = Math.cos(t * 1.3) * 0.025 * w;
    }
    if (controller.ambientPoints && controller.ambientBasePos) {
      const posAttr = controller.ambientPoints.geometry.attributes.position;
      const arr = posAttr.array;
      const activeCount = Math.min(controller.ambientCount, controller.ambientPoints.geometry.drawRange.count || controller.ambientCount);
      for (let i = 0; i < activeCount; i++) {
        const j = i * 3;
        const bx = controller.ambientBasePos[j];
        const by = controller.ambientBasePos[j + 1];
        const bz = controller.ambientBasePos[j + 2];
        arr[j] = ((bx + t * 0.38 * w + Math.sin(t * 0.8 + i) * 0.45 + 15) % 30) - 15;
        arr[j + 1] = by + Math.sin(t * 1.2 + i * 0.7) * 0.28;
        arr[j + 2] = ((bz + t * 0.16 * w + Math.cos(t * 0.7 + i) * 0.35 + 15) % 30) - 15;
      }
      posAttr.needsUpdate = true;
    }
  });

  return controller;
}
