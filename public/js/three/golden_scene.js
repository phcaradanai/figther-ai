// ============================================================================
// Golden Glade ("Golden Scene") — Hand-Painted Storybook Diorama Environment
// Authentic Tree of Savior-inspired original art pipeline:
// - Multi-layer hand-painted terrain shader splatting (courtyard medallion,
//   meadow grass, mossy stone path, worn dirt gravel, and forest moss)
// - Tapered bark-textured trees with layered alpha-cutout broadleaf canopies
//   and foliage shadow cutouts
// - Organic botanical vegetation clusters (clover grass, ferns, wildflowers, ivy)
// - Carved multi-voussoir sanctuary archway, ivy drapes, mossy granite clusters,
//   and stone garden lanterns
// - Restrained drifting sunlit pollen & leaves
// ============================================================================
import * as THREE from 'three';
import { makeShadowTexture } from './textures.js';

function makeRng(seed = 42) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function fbm2(x, z) {
  const n1 = Math.sin(x * 0.43 + 1.1) * Math.cos(z * 0.39 - 0.7);
  const n2 = Math.sin(x * 0.91 - z * 0.67 + 2.3) * 0.5;
  const n3 = Math.cos(x * 1.87 + z * 1.43 - 0.4) * 0.25;
  return (n1 + n2 + n3) * 0.28 + 0.5;
}

const sharedTexLoader = typeof document !== 'undefined' ? new THREE.TextureLoader() : null;

export function loadPainterlyAsset(stage, url, opts = {}) {
  let tex;
  if (sharedTexLoader) {
    tex = sharedTexLoader.load(url);
  } else {
    const px = new Uint8Array([190, 196, 175, 255]);
    tex = new THREE.DataTexture(px, 1, 1);
    tex.needsUpdate = true;
  }
  tex.colorSpace = opts.colorSpace || THREE.SRGBColorSpace;
  tex.wrapS = opts.wrapS ?? THREE.RepeatWrapping;
  tex.wrapT = opts.wrapT ?? THREE.RepeatWrapping;
  tex.anisotropy = opts.anisotropy ?? 8;
  if (opts.flipY !== undefined) tex.flipY = opts.flipY;
  return stage ? stage.track(tex) : tex;
}

function makeSoftPollenTexture() {
  if (typeof document === 'undefined') {
    const t = new THREE.DataTexture(new Uint8Array([255, 240, 195, 255]), 1, 1);
    t.needsUpdate = true;
    return t;
  }
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 28);
  g.addColorStop(0.0, 'rgba(255, 250, 224, 1)');
  g.addColorStop(0.45, 'rgba(255, 236, 176, 0.72)');
  g.addColorStop(1.0, 'rgba(255, 226, 150, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Fallback procedural/neutral floor canvas kept exported for utility compatibility.
 */
export function makeGoldenMeadowFloor() {
  if (typeof document === 'undefined') {
    const t = new THREE.DataTexture(new Uint8Array([146, 172, 108, 255]), 1, 1);
    t.needsUpdate = true;
    return t;
  }
  return sharedTexLoader.load('/assets/painterly/terrain/meadow_grass.jpg');
}

/**
 * Builds the multi-layer hand-painted terrain material for the 32x32 Golden Glade plaza.
 */
export function createGoldenTerrainMaterial(stage) {
  const medallionTex = loadPainterlyAsset(stage, '/assets/painterly/terrain/courtyard_medallion.jpg', {
    wrapS: THREE.ClampToEdgeWrapping,
    wrapT: THREE.ClampToEdgeWrapping
  });
  const grassTex = loadPainterlyAsset(stage, '/assets/painterly/terrain/meadow_grass.jpg');
  const stonePathTex = loadPainterlyAsset(stage, '/assets/painterly/terrain/mossy_stone_path.jpg');
  const dirtTex = loadPainterlyAsset(stage, '/assets/painterly/terrain/worn_dirt_gravel.jpg');
  const mossTex = loadPainterlyAsset(stage, '/assets/painterly/terrain/forest_moss.jpg');

  const mat = stage.track(new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: medallionTex,
    roughness: 0.94,
    metalness: 0.0,
    envMapIntensity: 0.16
  }));

  mat.customProgramCacheKey = () => 'golden-glade-terrain-v2';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTexMedallion = { value: medallionTex };
    shader.uniforms.uTexGrass = { value: grassTex };
    shader.uniforms.uTexStonePath = { value: stonePathTex };
    shader.uniforms.uTexDirt = { value: dirtTex };
    shader.uniforms.uTexMoss = { value: mossTex };

    shader.vertexShader =
      `varying vec3 vTerrainWorldPos;\n` +
      shader.vertexShader.replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>\n  vTerrainWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
      );

    shader.fragmentShader =
      `
      varying vec3 vTerrainWorldPos;
      uniform sampler2D uTexMedallion;
      uniform sampler2D uTexGrass;
      uniform sampler2D uTexStonePath;
      uniform sampler2D uTexDirt;
      uniform sampler2D uTexMoss;

      float gHash2(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float gNoise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(gHash2(i), gHash2(i + vec2(1.0, 0.0)), f.x),
          mix(gHash2(i + vec2(0.0, 1.0)), gHash2(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      float gFbm(vec2 p) {
        return gNoise2(p) * 0.56 + gNoise2(p * 2.13 + 3.7) * 0.29 + gNoise2(p * 4.41 - 1.9) * 0.15;
      }
      ` +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        /* glsl */`
        vec2 wp = vTerrainWorldPos.xz;
        float nMacro = gFbm(wp * 0.14);
        float nDetail = gFbm(wp * 0.42 + 4.2);

        // Two rotated/scaled reads eliminate visible repeat grid inside meadow_grass.jpg
        vec2 uvGrassA = wp * 0.165;
        vec2 uvGrassB = vec2(wp.x * 0.115 - wp.y * 0.095, wp.x * 0.095 + wp.y * 0.115) + vec2(0.37, 0.61);
        vec3 colGrass = mix(
          texture2D(uTexGrass, uvGrassA).rgb,
          texture2D(uTexGrass, uvGrassB).rgb,
          smoothstep(0.28, 0.72, nMacro)
        );

        vec3 colMoss = texture2D(uTexMoss, wp * 0.19 + 0.13).rgb;
        vec3 colDirt = texture2D(uTexDirt, wp * 0.21 - 0.27).rgb;
        vec3 colStone = texture2D(uTexStonePath, wp * 0.24 + 0.08).rgb;

        // Soft organic moss carpets woven into the bright meadow base
        float mossPatch = smoothstep(0.47, 0.69, nDetail * 0.62 + nMacro * 0.38);
        vec3 terrain = mix(colGrass * vec3(1.02, 1.04, 0.96), colMoss * vec3(1.03, 1.05, 0.98), mossPatch * 0.72);

        // Gently winding SW <-> NE pathway (signed distance with organic bend)
        float pathWave = sin((wp.x - wp.y) * 0.16) * 0.95 + (nDetail - 0.5) * 1.35;
        float pathDist = abs((wp.x + wp.y) * 0.70710678 + pathWave);
        float dirtMask = 1.0 - smoothstep(1.35, 2.55, pathDist);
        float stoneMask = 1.0 - smoothstep(0.65, 1.58, pathDist + (nDetail - 0.5) * 0.55);

        terrain = mix(terrain, colDirt, dirtMask * 0.78);
        terrain = mix(terrain, colStone, stoneMask * 0.90);

        // North-west sanctuary spur path toward (-7.2, -8.8)
        float nwDist = length(wp - vec2(-4.4, -5.2));
        float nwPathLine = abs((wp.x - wp.y * 0.85) * 0.72 + (nDetail - 0.5) * 0.75);
        float nwMask = (1.0 - smoothstep(0.55, 1.35, nwPathLine)) * (1.0 - smoothstep(5.5, 9.8, nwDist));
        terrain = mix(terrain, colStone * 1.04, nwMask * 0.76);

        // Central carved limestone courtyard medallion (~10.4m diameter)
        vec2 medUv = wp / 11.4 + 0.5;
        vec3 colMed = texture2D(uTexMedallion, clamp(medUv, 0.02, 0.98)).rgb;
        float rad = length(wp) + (nDetail - 0.5) * 1.15;
        float medMask = (1.0 - smoothstep(3.85, 5.15, rad)) * step(abs(medUv.x - 0.5), 0.48) * step(abs(medUv.y - 0.5), 0.48);
        terrain = mix(terrain, colMed, medMask);

        // Soft watercolor corner vignette & sunlight variation without muddying whites
        float sunDapple = mix(0.92, 1.07, nMacro);
        float outerShade = 1.0 - smoothstep(12.2, 16.5, max(abs(wp.x), abs(wp.y))) * 0.14;
        diffuseColor.rgb *= terrain * sunDapple * outerShade;
        `
      );
  };

  return mat;
}

/**
 * Creates a single quad card mapped to one cell in a 2x2 texture atlas.
 */
function createAtlasCardGeometry(col, row, width, height, bend = 0.08, crownDir = null) {
  const geo = new THREE.PlaneGeometry(width, height, 2, 2);
  const uv = geo.attributes.uv;
  const u0 = col * 0.5 + 0.012;
  const u1 = col * 0.5 + 0.488;
  const v0 = (1 - row) * 0.5 + 0.012;
  const v1 = (1 - row) * 0.5 + 0.488;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i);
    const v = uv.getY(i);
    uv.setXY(i, u0 + u * (u1 - u0), v0 + v * (v1 - v0));
  }

  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const nx = px / (width * 0.5);
    const ny = py / (height * 0.5);
    const zCurve = -bend * (nx * nx * 0.65 + ny * ny * 0.45);
    pos.setZ(i, zCurve);
    if (crownDir) {
      const n = new THREE.Vector3(crownDir.x + px * 0.25, crownDir.y + py * 0.35 + 0.45, crownDir.z + 0.25).normalize();
      norm.setXYZ(i, n.x, n.y, n.z);
    }
  }
  if (!crownDir) geo.computeVertexNormals();
  return geo;
}

/**
 * Tapered curved bark trunk + multi-card alpha-cutout broadleaf foliage cluster tree.
 */
function createPainterlyTree(stage, sharedAssets, x, y, z, scale, seed) {
  const rand = makeRng(seed);
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.scale.setScalar(scale);

  // Soft ground contact shadow
  const shMat = stage.track(new THREE.MeshBasicMaterial({
    map: stage.track(makeShadowTexture()),
    color: '#46523e',
    transparent: true,
    opacity: 0.58,
    depthWrite: false
  }));
  const shadowDisc = new THREE.Mesh(stage.track(new THREE.PlaneGeometry(3.8, 3.8)), shMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.025;
  group.add(shadowDisc);

  // Organic curved oak trunk built along CatmullRom path + flared root collar
  const leanX = (rand() - 0.5) * 0.32;
  const leanZ = (rand() - 0.5) * 0.28;
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.05, 0),
    new THREE.Vector3(leanX * 0.35, 0.72, leanZ * 0.35),
    new THREE.Vector3(leanX * 0.85, 1.48, leanZ * 0.85),
    new THREE.Vector3(leanX * 1.1, 2.25, leanZ * 1.1)
  ]);
  const trunkGeo = stage.track(new THREE.TubeGeometry(trunkCurve, 10, 0.28, 9, false));
  // Taper radius smoothly from flared roots to upper crown junction
  const tPos = trunkGeo.attributes.position;
  const tCol = new Float32Array(tPos.count * 3);
  const rootDark = new THREE.Color('#8e937c');
  const barkTop = new THREE.Color('#ffffff');
  const tmpC = new THREE.Color();
  for (let i = 0; i < tPos.count; i++) {
    const py = tPos.getY(i);
    const t = Math.max(0, Math.min(1, py / 2.25));
    const center = trunkCurve.getPointAt(t);
    const taper = 1.24 - t * 0.62;
    const vx = center.x + (tPos.getX(i) - center.x) * taper;
    const vz = center.z + (tPos.getZ(i) - center.z) * taper;
    tPos.setXYZ(i, vx, py, vz);
    tmpC.copy(rootDark).lerp(barkTop, Math.min(1, t * 1.5));
    tCol[i * 3] = tmpC.r;
    tCol[i * 3 + 1] = tmpC.g;
    tCol[i * 3 + 2] = tmpC.b;
  }
  trunkGeo.setAttribute('color', new THREE.BufferAttribute(tCol, 3));
  trunkGeo.computeVertexNormals();

  const trunk = new THREE.Mesh(trunkGeo, sharedAssets.barkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  group.add(trunk);

  // Two sculpted boughs branching into the foliage crown
  const boughConfigs = [
    [new THREE.Vector3(leanX * 0.75, 1.38, leanZ * 0.75), new THREE.Vector3(leanX + 0.56, 2.02, leanZ + 0.22), 0.13],
    [new THREE.Vector3(leanX * 0.85, 1.54, leanZ * 0.85), new THREE.Vector3(leanX - 0.54, 2.15, leanZ - 0.26), 0.11]
  ];
  for (const [p0, p1, rad] of boughConfigs) {
    const mid = p0.clone().lerp(p1, 0.5).add(new THREE.Vector3(0, 0.14, 0));
    const bGeo = stage.track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p0, mid, p1]), 6, rad, 7, false));
    const bPos = bGeo.attributes.position;
    for (let i = 0; i < bPos.count; i++) {
      const dist = bPos.getY(i) - p0.y;
      const f = Math.max(0.4, 1.0 - dist * 0.45);
      const cx = p0.x + (p1.x - p0.x) * (1 - f);
      const cz = p0.z + (p1.z - p0.z) * (1 - f);
      bPos.setX(i, cx + (bPos.getX(i) - cx) * (0.6 + 0.4 * f));
      bPos.setZ(i, cz + (bPos.getZ(i) - cz) * (0.6 + 0.4 * f));
    }
    bGeo.computeVertexNormals();
    const bough = new THREE.Mesh(bGeo, sharedAssets.barkMat);
    bough.castShadow = true;
    bough.receiveShadow = true;
    group.add(bough);
  }

  // Layered Illustrated Canopy: 28 intersected alpha-cutout painted broadleaf cluster cards
  const canopyGroup = new THREE.Group();
  canopyGroup.position.set(leanX * 0.95, 2.48, leanZ * 0.95);
  group.add(canopyGroup);

  const layerRings = [
    { y: -0.28, r: 0.78, count: 8, scaleW: 1.55, scaleH: 1.32, tint: '#cdd8b0' },
    { y: 0.18, r: 0.92, count: 10, scaleW: 1.65, scaleH: 1.42, tint: '#eef2d8' },
    { y: 0.66, r: 0.56, count: 7, scaleW: 1.48, scaleH: 1.28, tint: '#fff9e6' },
    { y: 1.02, r: 0.18, count: 3, scaleW: 1.32, scaleH: 1.15, tint: '#fffceb' }
  ];

  let cardIndex = 0;
  for (const ring of layerRings) {
    for (let i = 0; i < ring.count; i++) {
      const a = (i / ring.count) * Math.PI * 2 + rand() * 0.55 + ring.y;
      const dist = ring.r * (0.72 + rand() * 0.42);
      const px = Math.cos(a) * dist;
      const pz = Math.sin(a) * dist;
      const py = ring.y + (rand() - 0.5) * 0.24;

      const cellCol = (cardIndex + i) % 2;
      const cellRow = Math.floor(((cardIndex + i) % 4) / 2);
      const crownDir = new THREE.Vector3(px, Math.max(0.25, py + 0.55), pz).normalize();
      const cardGeo = stage.track(createAtlasCardGeometry(
        cellCol,
        cellRow,
        ring.scaleW * (0.88 + rand() * 0.26),
        ring.scaleH * (0.88 + rand() * 0.26),
        0.16,
        crownDir
      ));

      const cardMat = sharedAssets.canopyMaterials[(cardIndex++) % sharedAssets.canopyMaterials.length];
      const mesh = new THREE.Mesh(cardGeo, cardMat);
      mesh.position.set(px, py, pz);
      // Orient card outward from crown center with playful storybook tilt toward sun & viewer
      mesh.lookAt(px * 2.1, py + 0.65, pz * 2.1);
      mesh.rotateZ((rand() - 0.5) * 0.65);
      mesh.rotateX((rand() - 0.5) * 0.35);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.customDepthMaterial = sharedAssets.canopyDepthMat;
      canopyGroup.add(mesh);
    }
  }

  return { group, canopyGroup, phase: rand() * Math.PI * 2 };
}

/**
 * Sculpted flat-seated mossy granite boulder using FBM chiseled planes (non-spherical).
 */
function createMossyBoulder(stage, rockMat, x, y, z, sx, sy, sz, seed) {
  const rand = makeRng(seed);
  const geo = stage.track(new THREE.IcosahedronGeometry(0.68, 2));
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let vx = pos.getX(i);
    let vy = pos.getY(i);
    let vz = pos.getZ(i);
    const n = fbm2(vx * 3.1 + seed * 0.7, vz * 3.1 - vy * 2.2);
    const facet = 0.78 + n * 0.44;
    vx *= facet;
    vz *= facet * (0.88 + (vx * 0.22));
    // Flatten underside so stones ground naturally into the soil
    vy = vy < -0.15 ? -0.15 + (vy + 0.15) * 0.28 : vy * (0.85 + n * 0.28);
    pos.setXYZ(i, vx, vy, vz);
  }
  geo.computeVertexNormals();

  const rock = new THREE.Mesh(geo, rockMat);
  rock.position.set(x, y + sy * 0.16, z);
  rock.scale.set(sx, sy, sz);
  rock.rotation.y = rand() * Math.PI * 2;
  rock.castShadow = true;
  rock.receiveShadow = true;
  return rock;
}

/**
 * Builds carved stone arch using multiple radial wedge voussoirs, fluted pilasters, and trailing ivy.
 */
function createSanctuaryArchway(stage, stoneMat, trimStoneMat, ivyMat, x, y, z) {
  const archGroup = new THREE.Group();
  archGroup.position.set(x, y, z);
  archGroup.rotation.y = Math.PI * 0.22;

  const ironMat = stage.track(new THREE.MeshStandardMaterial({ color: '#453c3d', roughness: 0.65, metalness: 0.28 }));

  // Tiered stepped stone plinth
  const plinthA = new THREE.Mesh(stage.track(new THREE.BoxGeometry(4.1, 0.22, 1.48)), trimStoneMat);
  plinthA.position.y = 0.11;
  const plinthB = new THREE.Mesh(stage.track(new THREE.BoxGeometry(3.65, 0.18, 1.24)), stoneMat);
  plinthB.position.y = 0.30;
  for (const m of [plinthA, plinthB]) {
    m.castShadow = true;
    m.receiveShadow = true;
    archGroup.add(m);
  }

  // Twin carved pilasters with chamfered pedestals, octagonal shafts, & molded capitals
  for (const sx of [-1.28, 1.28]) {
    const pedBase = new THREE.Mesh(stage.track(new THREE.BoxGeometry(0.76, 0.26, 0.76)), trimStoneMat);
    pedBase.position.set(sx, 0.52, 0);
    const shaft = new THREE.Mesh(stage.track(new THREE.CylinderGeometry(0.24, 0.28, 2.25, 8)), stoneMat);
    shaft.position.set(sx, 1.78, 0);
    const ringNeck = new THREE.Mesh(stage.track(new THREE.CylinderGeometry(0.32, 0.26, 0.12, 8)), trimStoneMat);
    ringNeck.position.set(sx, 2.90, 0);
    const cap = new THREE.Mesh(stage.track(new THREE.BoxGeometry(0.68, 0.22, 0.68)), trimStoneMat);
    cap.position.set(sx, 3.06, 0);
    for (const m of [pedBase, shaft, ringNeck, cap]) {
      m.castShadow = true;
      m.receiveShadow = true;
      archGroup.add(m);
    }
  }

  // Multi-voussoir carved stone arch (9 weathered stone wedges around semicircle)
  const archR = 1.28;
  const centerY = 3.16;
  const numStones = 9;
  for (let i = 0; i < numStones; i++) {
    const ang = ((i + 0.5) / numStones) * Math.PI;
    const isKey = i === Math.floor(numStones / 2);
    const w = isKey ? 0.50 : 0.42;
    const h = isKey ? 0.56 : 0.42;
    const d = isKey ? 0.62 : 0.52 + (i % 2) * 0.04;
    const wedge = new THREE.Mesh(
      stage.track(new THREE.BoxGeometry(w, h, d)),
      isKey ? trimStoneMat : stoneMat
    );
    wedge.position.set(Math.cos(ang) * archR, centerY + Math.sin(ang) * archR, 0);
    wedge.rotation.z = ang - Math.PI / 2;
    wedge.castShadow = true;
    wedge.receiveShadow = true;
    archGroup.add(wedge);
  }

  // Draped hand-painted trailing ivy & moss cards (atlas quadrant col=1, row=1)
  const ivySpots = [
    [-1.12, 3.35, 0.34, 0.12, 0.72],
    [-0.78, 3.92, 0.32, -0.25, 0.65],
    [0.92, 3.72, -0.32, 0.18, 0.68],
    [1.18, 2.75, 0.32, -0.14, 0.70]
  ];
  const ivyGeo = stage.track(createAtlasCardGeometry(1, 1, 0.95, 1.05, 0.06));
  for (const [ix, iy, iz, ry, sc] of ivySpots) {
    const ivy = new THREE.Mesh(ivyGeo, ivyMat);
    ivy.position.set(ix, iy, iz);
    ivy.rotation.y = ry + (iz < 0 ? Math.PI : 0);
    ivy.scale.setScalar(sc);
    ivy.castShadow = true;
    archGroup.add(ivy);
  }

  // Hanging wrought-iron amber lantern (warm soft core, no excessive bloom blowout)
  const lanternPivot = new THREE.Group();
  lanternPivot.position.set(0, 4.10, 0);
  const chain = new THREE.Mesh(stage.track(new THREE.CylinderGeometry(0.02, 0.02, 0.55, 6)), ironMat);
  chain.position.y = -0.28;
  const housing = new THREE.Mesh(stage.track(new THREE.CylinderGeometry(0.15, 0.11, 0.28, 6)), ironMat);
  housing.position.y = -0.62;
  const amberCore = new THREE.Mesh(
    stage.track(new THREE.OctahedronGeometry(0.095, 1)),
    stage.track(new THREE.MeshBasicMaterial({ color: '#ffcb74' }))
  );
  amberCore.position.y = -0.62;
  lanternPivot.add(chain, housing, amberCore);
  archGroup.add(lanternPivot);

  const lanternLight = new THREE.PointLight('#ffca7a', 2.0, 9.5, 2);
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
      uGrassColorA: { value: new THREE.Color('#7fa852') },
      uGrassColorB: { value: new THREE.Color('#cde089') }
    },
    propGroups: [],
    treeCanopies: [],
    lanternPivot: null,
    ambientPoints: null,
    ambientBasePos: null,
    ambientCount: 72,
    windIntensity: 1.0
  };

  // Load hand-painted prop & foliage atlases
  const canopyTex = loadPainterlyAsset(stage, '/assets/painterly/foliage/canopy_clusters.png', { flipY: true });
  const vegTex = loadPainterlyAsset(stage, '/assets/painterly/foliage/vegetation_cards.png', { flipY: true });
  const barkTex = loadPainterlyAsset(stage, '/assets/painterly/props/tree_bark.jpg');
  barkTex.repeat.set(1.6, 2.4);
  const boulderTex = loadPainterlyAsset(stage, '/assets/painterly/props/mossy_boulder.jpg');
  const stoneTex = loadPainterlyAsset(stage, '/assets/painterly/props/sanctuary_stone.jpg');
  stoneTex.repeat.set(1.2, 1.2);

  const barkMat = stage.track(new THREE.MeshStandardMaterial({
    map: barkTex,
    vertexColors: true,
    roughness: 0.94,
    metalness: 0.0,
    envMapIntensity: 0.14
  }));

  const rockMat = stage.track(new THREE.MeshStandardMaterial({
    map: boulderTex,
    color: '#ebe7de',
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.16
  }));

  const stoneMat = stage.track(new THREE.MeshStandardMaterial({
    map: stoneTex,
    color: '#faf6ec',
    roughness: 0.88,
    metalness: 0.0,
    envMapIntensity: 0.18
  }));
  const trimStoneMat = stage.track(new THREE.MeshStandardMaterial({
    map: stoneTex,
    color: '#dfd8c8',
    roughness: 0.90,
    metalness: 0.0,
    envMapIntensity: 0.16
  }));

  // Alpha-cutout depth material for dappled painted leaf cast shadows
  const canopyDepthMat = stage.track(new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: canopyTex,
    alphaTest: 0.42
  }));

  // 3 softly varied foliage canopy materials (warm crown, lush mid, cool under-shade)
  const canopyMaterials = ['#f7f8e8', '#e6eed8', '#ccd9c4'].map((tint, idx) => {
    const m = stage.track(new THREE.MeshStandardMaterial({
      map: canopyTex,
      color: tint,
      alphaTest: 0.42,
      side: THREE.DoubleSide,
      roughness: 0.92,
      metalness: 0.0,
      envMapIntensity: 0.14
    }));
    m.customProgramCacheKey = () => `golden-canopy-sway-${idx}`;
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = controller.grassUniforms.uTime;
      shader.uniforms.uWindIntensity = controller.grassUniforms.uWindIntensity;
      shader.vertexShader =
        `uniform float uTime;\nuniform float uWindIntensity;\n` +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           vec3 wpC = (modelMatrix * vec4(transformed, 1.0)).xyz;
           float sw = sin(uTime * 1.35 + wpC.x * 0.7 + wpC.z * 0.5) * 0.055 * uWindIntensity;
           transformed.x += sw * (uv.y);
           transformed.z += sw * 0.45 * (uv.y);`
        );
    };
    return m;
  });

  const ivyMat = stage.track(new THREE.MeshStandardMaterial({
    map: vegTex,
    color: '#eff3e2',
    alphaTest: 0.40,
    side: THREE.DoubleSide,
    roughness: 0.90,
    metalness: 0.0,
    envMapIntensity: 0.15
  }));

  // 1. Sculpted Stone Garden Lanterns near pathway entries
  const lanternGlowMat = stage.track(new THREE.MeshBasicMaterial({ color: '#ffd37d' }));
  for (const [lx, lz] of [[-9.8, 7.6], [7.8, -9.8]]) {
    const post = new THREE.Group();
    post.position.set(lx, 0, lz);
    const base = new THREE.Mesh(stage.track(new THREE.BoxGeometry(0.56, 0.22, 0.56)), trimStoneMat);
    base.position.y = 0.11;
    const shaft = new THREE.Mesh(stage.track(new THREE.CylinderGeometry(0.15, 0.20, 0.56, 8)), stoneMat);
    shaft.position.y = 0.50;
    const tray = new THREE.Mesh(stage.track(new THREE.BoxGeometry(0.42, 0.10, 0.42)), trimStoneMat);
    tray.position.y = 0.80;
    const glow = new THREE.Mesh(stage.track(new THREE.BoxGeometry(0.22, 0.18, 0.22)), lanternGlowMat);
    glow.position.y = 0.94;
    const roof = new THREE.Mesh(stage.track(new THREE.ConeGeometry(0.44, 0.26, 4)), trimStoneMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 1.15;
    for (const m of [base, shaft, tray, roof]) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
    post.add(base, shaft, tray, glow, roof);
    stage.group.add(post);
    controller.propGroups.push(post);
  }

  // 2. Perimeter Broadleaf Trees (leaves crisp, natural cluster framing)
  const treeSpecs = [
    [-13.2, 0, -12.8, 1.14, 101],
    [-13.8, 0, -4.5, 0.94, 102],
    [-3.8, 0, -13.6, 1.00, 103],
    [13.0, 0, -12.6, 1.06, 104],
    [-12.8, 0, 12.6, 0.92, 105]
  ];
  const sharedTreeAssets = { barkMat, canopyMaterials, canopyDepthMat };
  for (const [tx, ty, tz, ts, tseed] of treeSpecs) {
    const tree = createPainterlyTree(stage, sharedTreeAssets, tx, ty, tz, ts, tseed);
    stage.group.add(tree.group);
    controller.propGroups.push(tree.group);
    controller.treeCanopies.push(tree);
  }

  // 3. Sculpted Mossy Boulder Clusters (primary + secondary accent stones)
  const rockSpecs = [
    [-11.2, 0, -10.8, 1.25, 0.92, 1.05, 201],
    [-12.2, 0, -9.4, 0.78, 0.60, 0.75, 202],
    [-14.1, 0, 2.4, 1.05, 0.78, 0.94, 203],
    [11.4, 0, -13.6, 1.12, 0.84, 0.98, 204],
    [13.6, 0, -7.8, 0.88, 0.68, 0.82, 205],
    [-8.6, 0, -14.0, 0.96, 0.72, 0.88, 206],
    [12.4, 0, 11.8, 0.92, 0.70, 0.86, 207],
    [8.2, 0, 12.9, 0.74, 0.56, 0.70, 208]
  ];
  for (const [rx, ry, rz, sx, sy, sz, rseed] of rockSpecs) {
    const boulder = createMossyBoulder(stage, rockMat, rx, ry, rz, sx, sy, sz, rseed);
    stage.group.add(boulder);
    controller.propGroups.push(boulder);
  }

  // 4. Clustered Hand-Painted Vegetation Cards (Grass+Clover, Ferns, Flowering Shrublets)
  // Build wind-swaying double-crossed foliage card materials keyed per quadrant in vegetation_cards.png
  const makeVegCardGeo = (col, row, w, h) => {
    const gA = createAtlasCardGeometry(col, row, w, h, 0.04, new THREE.Vector3(0, 1, 0.2));
    const gB = createAtlasCardGeometry(col, row, w, h, 0.04, new THREE.Vector3(0.2, 1, 0));
    gA.translate(0, h * 0.45, 0);
    gB.rotateY(Math.PI * 0.44);
    gB.translate(0, h * 0.45, 0);
    const posA = gA.attributes.position.array;
    const posB = gB.attributes.position.array;
    const normA = gA.attributes.normal.array;
    const normB = gB.attributes.normal.array;
    const uvA = gA.attributes.uv.array;
    const uvB = gB.attributes.uv.array;
    const idxA = gA.index.array;
    const idxB = gB.index.array;
    const vertCountA = gA.attributes.position.count;

    const merged = new THREE.BufferGeometry();
    const pos = new Float32Array(posA.length + posB.length);
    pos.set(posA, 0);
    pos.set(posB, posA.length);
    const norm = new Float32Array(normA.length + normB.length);
    norm.set(normA, 0);
    norm.set(normB, normA.length);
    const uv = new Float32Array(uvA.length + uvB.length);
    uv.set(uvA, 0);
    uv.set(uvB, uvA.length);
    const indices = new Uint16Array(idxA.length + idxB.length);
    indices.set(idxA, 0);
    for (let i = 0; i < idxB.length; i++) indices[idxA.length + i] = idxB[i] + vertCountA;

    merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
    merged.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    merged.setIndex(new THREE.BufferAttribute(indices, 1));
    gA.dispose();
    gB.dispose();
    return merged;
  };

  const makeVegInstMat = (key, tintStrength = 0.25) => {
    const m = stage.track(new THREE.MeshStandardMaterial({
      map: vegTex,
      color: '#ffffff',
      alphaTest: 0.42,
      side: THREE.DoubleSide,
      roughness: 0.94,
      metalness: 0.0,
      envMapIntensity: 0.10
    }));
    m.customProgramCacheKey = () => `golden-veg-card-${key}`;
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = controller.grassUniforms.uTime;
      shader.uniforms.uWindIntensity = controller.grassUniforms.uWindIntensity;
      shader.uniforms.uGrassColorA = controller.grassUniforms.uGrassColorA;
      shader.uniforms.uGrassColorB = controller.grassUniforms.uGrassColorB;
      shader.vertexShader =
        `varying float vLocalH;\nuniform float uTime;\nuniform float uWindIntensity;\n` +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           vLocalH = clamp(position.y / 0.85, 0.0, 1.0);
           vec3 instOrig = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
           float sw = sin(uTime * 1.9 + instOrig.x * 0.55 + instOrig.z * 0.42) * 0.075 * uWindIntensity;
           transformed.x += sw * vLocalH * vLocalH;
           transformed.z += sw * 0.5 * vLocalH * vLocalH;`
        );
      shader.fragmentShader =
        `varying float vLocalH;\nuniform vec3 uGrassColorA;\nuniform vec3 uGrassColorB;\n` +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
           vec3 tintMix = mix(uGrassColorA, uGrassColorB, vLocalH);
           diffuseColor.rgb *= mix(vec3(1.0), tintMix * 1.15, ${tintStrength.toFixed(2)});`
        );
    };
    return m;
  };

  const grassGeo = stage.track(makeVegCardGeo(0, 0, 0.86, 0.72));
  const fernGeo = stage.track(makeVegCardGeo(1, 0, 0.92, 0.78));
  const shrubGeo = stage.track(makeVegCardGeo(0, 1, 0.96, 0.84));
  const grassMat = makeVegInstMat('grass', 0.24);
  const fernMat = makeVegInstMat('fern', 0.18);
  const shrubMat = makeVegInstMat('shrub', 0.14);

  const rand = makeRng(2028);
  const dummy = new THREE.Object3D();

  // Build organic botanical cluster centers (around trees, rocks, lanterns, & outer meadow edges)
  const clusterAnchors = [];
  for (const [tx, , tz, ts] of treeSpecs) {
    clusterAnchors.push([tx, tz, 1.65 * ts, 14, 0.45, 0.35]);
  }
  for (const [rx, , rz, sx] of rockSpecs) {
    clusterAnchors.push([rx, rz, 1.15 * sx + 0.65, 10, 0.52, 0.28]);
  }
  clusterAnchors.push([-7.2, -8.8, 2.35, 12, 0.45, 0.38]); // Around archway plinth
  clusterAnchors.push([-9.8, 7.6, 1.35, 7, 0.35, 0.42]);  // SW lantern garden
  clusterAnchors.push([7.8, -9.8, 1.35, 7, 0.35, 0.42]);  // NE lantern garden
  // Perimeter meadow grove pockets (far from central arena combat circle)
  for (const [px, pz, rad, cnt] of [
    [-11.5, 4.2, 2.8, 18], [9.8, 10.6, 3.2, 22], [11.6, -2.8, 2.8, 18],
    [-4.2, 11.4, 2.8, 18], [4.5, -11.6, 2.6, 16], [-13.0, 9.8, 2.4, 15],
    [13.2, 6.2, 2.4, 15], [1.2, 13.4, 2.4, 15], [-1.5, -13.2, 2.4, 14]
  ]) {
    clusterAnchors.push([px, pz, rad, cnt, 0.30, 0.32]);
  }

  const grassTransforms = [];
  const fernTransforms = [];
  const shrubTransforms = [];

  const isCombatZoneClear = (x, z) => {
    if (Math.hypot(x, z) < 6.8) return false; // Keep central medallion clear
    const diagDist = Math.abs(x + z) * Math.SQRT1_2;
    if (diagDist < 2.2) return false; // Keep diagonal stepping path clear
    if (Math.abs(x) > 15.2 || Math.abs(z) > 15.2) return false;
    return true;
  };

  for (const [cx, cz, radius, count, fernRatio, flowerRatio] of clusterAnchors) {
    for (let i = 0; i < count; i++) {
      const ang = rand() * Math.PI * 2;
      const dist = radius * (0.42 + rand() * 0.78);
      const px = cx + Math.cos(ang) * dist;
      const pz = cz + Math.sin(ang) * dist;
      if (!isCombatZoneClear(px, pz)) continue;

      const roll = rand();
      const rotY = rand() * Math.PI * 2;
      const sc = 0.76 + rand() * 0.56;
      const item = { px, pz, rotY, sx: sc * (0.95 + rand() * 0.25), sy: sc * (0.85 + rand() * 0.32) };
      if (roll < fernRatio) fernTransforms.push(item);
      else if (roll < fernRatio + flowerRatio) shrubTransforms.push(item);
      else grassTransforms.push(item);
    }
  }

  const fillInstanced = (geo, mat, list) => {
    const inst = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length));
    inst.receiveShadow = true;
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      dummy.position.set(it.px, 0, it.pz);
      dummy.rotation.set(0, it.rotY, 0);
      dummy.scale.set(it.sx, it.sy, it.sx);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.count = list.length;
    inst.instanceMatrix.needsUpdate = true;
    stage.group.add(inst);
    controller.propGroups.push(inst);
    return inst;
  };

  const grassInst = fillInstanced(grassGeo, grassMat, grassTransforms);
  const fernInst = fillInstanced(fernGeo, fernMat, fernTransforms);
  const shrubInst = fillInstanced(shrubGeo, shrubMat, shrubTransforms);
  controller.grassInst = grassInst;
  controller.baseGrassCount = grassTransforms.length;
  controller.maxGrassCount = grassTransforms.length;
  controller.fernInst = fernInst;
  controller.maxFernCount = fernTransforms.length;
  controller.flowerInst = shrubInst;
  controller.maxFlowerCount = shrubTransforms.length;

  // 5. North-West Carved Sanctuary Archway & Amber Lantern
  const arch = createSanctuaryArchway(stage, stoneMat, trimStoneMat, ivyMat, -7.2, 0, -8.8);
  stage.group.add(arch.group);
  controller.propGroups.push(arch.group);
  controller.lanternPivot = arch.lanternPivot;

  // 6. Distant Scenic Story-Book Islets
  for (const [ix, iy, iz, ir] of [[-26, -3.5, -24, 5.4], [25, -4.5, -25, 4.8], [-27, -5.0, 20, 4.2]]) {
    stage.islet(ix, iy, iz, ir);
  }

  // 7. Gentle Sunlit Pollen & Falling Leaf Particles
  const pCount = controller.ambientCount;
  const pPos = new Float32Array(pCount * 3);
  const pBase = new Float32Array(pCount * 3);
  const pCol = new Float32Array(pCount * 3);
  const pollenColors = [new THREE.Color('#fff4c4'), new THREE.Color('#ffe59e'), new THREE.Color('#dff2bd')];
  for (let i = 0; i < pCount; i++) {
    const px = (rand() - 0.5) * 30;
    const py = 0.55 + rand() * 4.2;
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
    size: 0.16,
    map: stage.track(makeSoftPollenTexture()),
    vertexColors: true,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }));
  const points = new THREE.Points(pGeo, pMat);
  points.frustumCulled = false;
  stage.group.add(points);
  controller.ambientPoints = points;
  controller.ambientBasePos = pBase;
  controller.propGroups.push(points);

  stage.animated.push((t) => {
    controller.grassUniforms.uTime.value = t;
    const w = controller.windIntensity;
    for (const tc of controller.treeCanopies) {
      tc.canopyGroup.rotation.z = Math.sin(t * 1.1 + tc.phase) * 0.018 * w;
      tc.canopyGroup.rotation.x = Math.cos(t * 0.85 + tc.phase) * 0.014 * w;
    }
    if (controller.lanternPivot) {
      controller.lanternPivot.rotation.z = Math.sin(t * 1.7) * 0.042 * w;
      controller.lanternPivot.rotation.x = Math.cos(t * 1.3) * 0.022 * w;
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
        arr[j] = ((bx + t * 0.34 * w + Math.sin(t * 0.8 + i) * 0.42 + 15) % 30) - 15;
        arr[j + 1] = by + Math.sin(t * 1.1 + i * 0.7) * 0.24;
        arr[j + 2] = ((bz + t * 0.14 * w + Math.cos(t * 0.7 + i) * 0.32 + 15) % 30) - 15;
      }
      posAttr.needsUpdate = true;
    }
  });

  return controller;
}
