// ============================================================================
// Golden Glade ("Golden Scene") — Hand-Painted Living Storybook Diorama (Phase 3)
// - Multi-layer hand-painted terrain splat with Tree-of-Savior warm sunlit
//   clearing vs cool cerulean-periwinkle canopy shadow washes & sun dapples
// - Aggressive static geometry merging + single-InstancedMesh tree canopies
//   reducing Golden Glade draw calls cleanly without sacrificing depth
// - Layered foreground/midground/background composition outside playable
//   32x32 combat collision boundaries
// ============================================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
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

function makeSoftLeafParticleTexture() {
  if (typeof document === 'undefined') {
    const t = new THREE.DataTexture(new Uint8Array([255, 240, 195, 255]), 1, 1);
    t.needsUpdate = true;
    return t;
  }
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  // Soft diamond-leaf petal for storybook drifting foliage motes
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 28);
  g.addColorStop(0.0, 'rgba(255, 252, 232, 1)');
  g.addColorStop(0.5, 'rgba(255, 238, 178, 0.72)');
  g.addColorStop(1.0, 'rgba(240, 224, 150, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(32, 32, 22, 13, -0.5, 0, Math.PI * 2);
  ctx.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makeGoldenMeadowFloor() {
  if (typeof document === 'undefined') {
    const t = new THREE.DataTexture(new Uint8Array([146, 172, 108, 255]), 1, 1);
    t.needsUpdate = true;
    return t;
  }
  return sharedTexLoader.load('/assets/painterly/terrain/meadow_grass.jpg');
}

/**
 * Multi-layer hand-painted terrain material with Tree-of-Savior split temperature:
 * warm golden-cream sunlit clearing vs cool cerulean-periwinkle outer shade washes.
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
    envMapIntensity: 0.14
  }));

  mat.customProgramCacheKey = () => 'golden-glade-terrain-v3';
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
        float nMacro = gFbm(wp * 0.13);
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

        float mossPatch = smoothstep(0.46, 0.68, nDetail * 0.60 + nMacro * 0.40);
        vec3 terrain = mix(colGrass * vec3(1.01, 1.03, 0.96), colMoss * vec3(1.02, 1.04, 0.99), mossPatch * 0.72);

        // Gently winding SW <-> NE cobblestone & earth trail
        float pathWave = sin((wp.x - wp.y) * 0.16) * 0.95 + (nDetail - 0.5) * 1.35;
        float pathDist = abs((wp.x + wp.y) * 0.70710678 + pathWave);
        float dirtMask = 1.0 - smoothstep(1.35, 2.55, pathDist);
        float stoneMask = 1.0 - smoothstep(0.65, 1.58, pathDist + (nDetail - 0.5) * 0.55);

        terrain = mix(terrain, colDirt, dirtMask * 0.76);
        terrain = mix(terrain, colStone, stoneMask * 0.88);

        // North-west sanctuary spur path toward archway (-7.2, -8.8)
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

        // Tree-of-Savior split temperature lighting wash:
        // Warm golden sunlit glade center transitioning to cool cerulean-periwinkle canopy shade around borders
        float coolGlade = smoothstep(8.2, 15.8, length(wp * vec2(0.95, 1.05)) + (nMacro - 0.5) * 3.8);
        float leafDapple = smoothstep(0.56, 0.78, gFbm(wp * 0.55 + vec2(1.4, -2.1)));
        float shadePool = clamp(coolGlade * (1.0 - leafDapple * 0.65), 0.0, 1.0);

        vec3 warmSunWash = vec3(1.04, 1.01, 0.94);
        vec3 coolBlueShade = vec3(0.76, 0.85, 0.99);
        vec3 lightingWash = mix(warmSunWash, coolBlueShade, shadePool * 0.62);
        // Subtle painterly dappled highlight blooms
        lightingWash += vec3(0.08, 0.07, 0.04) * leafDapple * (1.0 - coolGlade * 0.4);

        float outerDepth = 1.0 - smoothstep(13.5, 16.5, max(abs(wp.x), abs(wp.y))) * 0.09;
        diffuseColor.rgb *= terrain * lightingWash * outerDepth;
        `
      );
  };

  return mat;
}

/**
 * Helper to transform and prepare a geometry cleanly for BufferGeometryUtils.mergeGeometries.
 */
function prepareForMerge(geo, matrix = null, vertexColor = null) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (matrix) g.applyMatrix4(matrix);
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) {
    const cnt = g.attributes.position.count;
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(cnt * 2), 2));
  }
  if (vertexColor && !g.attributes.color) {
    const cnt = g.attributes.position.count;
    const arr = new Float32Array(cnt * 3);
    const c = vertexColor instanceof THREE.Color ? vertexColor : new THREE.Color(vertexColor);
    for (let i = 0; i < cnt; i++) {
      arr[i * 3] = c.r;
      arr[i * 3 + 1] = c.g;
      arr[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  }
  return g;
}

function mergeList(geos) {
  if (!geos.length) return null;
  const merged = mergeGeometries(geos, false);
  for (const g of geos) g.dispose();
  return merged;
}

function createAtlasCardGeometry(col, row, width, height, bend = 0.08, crownDir = null, unitUv = false) {
  const geo = new THREE.PlaneGeometry(width, height, 2, 2);
  const uv = geo.attributes.uv;
  if (!unitUv) {
    const u0 = col * 0.5 + 0.012;
    const u1 = col * 0.5 + 0.488;
    const v0 = (1 - row) * 0.5 + 0.012;
    const v1 = (1 - row) * 0.5 + 0.488;
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i);
      const v = uv.getY(i);
      uv.setXY(i, u0 + u * (u1 - u0), v0 + v * (v1 - v0));
    }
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
 * Generates tree trunk + bough geometries + canopy card descriptors into batch arrays.
 */
function accumulateTree(x, y, z, scale, seed, trunkGeos, shadowGeos, canopyInstances) {
  const rand = makeRng(seed);
  const baseMat = new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion(),
    new THREE.Vector3(scale, scale, scale)
  );

  // Soft ground contact shadow disc (only inside arena floor y <= 0.1)
  if (y > -0.25 && Math.abs(x) < 16.2 && Math.abs(z) < 16.2) {
    const sMat = new THREE.Matrix4().compose(
      new THREE.Vector3(x, 0.025, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)),
      new THREE.Vector3(3.8 * scale, 3.8 * scale, 1)
    );
    const sg = new THREE.PlaneGeometry(1, 1);
    shadowGeos.push(prepareForMerge(sg, sMat));
    sg.dispose();
  }

  const leanX = (rand() - 0.5) * 0.32;
  const leanZ = (rand() - 0.5) * 0.28;
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.05, 0),
    new THREE.Vector3(leanX * 0.35, 0.74, leanZ * 0.35),
    new THREE.Vector3(leanX * 0.85, 1.52, leanZ * 0.85),
    new THREE.Vector3(leanX * 1.1, 2.32, leanZ * 1.1)
  ]);
  const tGeo = new THREE.TubeGeometry(trunkCurve, 9, 0.28, 8, false);
  const tPos = tGeo.attributes.position;
  const tCol = new Float32Array(tPos.count * 3);
  const rootDark = new THREE.Color('#7f8da6');
  const barkTop = new THREE.Color('#ffffff');
  const tmpC = new THREE.Color();
  for (let i = 0; i < tPos.count; i++) {
    const py = tPos.getY(i);
    const t = Math.max(0, Math.min(1, py / 2.32));
    const center = trunkCurve.getPointAt(t);
    const taper = 1.24 - t * 0.62;
    tPos.setXYZ(i, center.x + (tPos.getX(i) - center.x) * taper, py, center.z + (tPos.getZ(i) - center.z) * taper);
    tmpC.copy(rootDark).lerp(barkTop, Math.min(1, t * 1.55));
    tCol[i * 3] = tmpC.r; tCol[i * 3 + 1] = tmpC.g; tCol[i * 3 + 2] = tmpC.b;
  }
  tGeo.setAttribute('color', new THREE.BufferAttribute(tCol, 3));
  tGeo.computeVertexNormals();
  trunkGeos.push(prepareForMerge(tGeo, baseMat));
  tGeo.dispose();

  for (const [p0, p1, rad] of [
    [new THREE.Vector3(leanX * 0.75, 1.42, leanZ * 0.75), new THREE.Vector3(leanX + 0.56, 2.08, leanZ + 0.22), 0.13],
    [new THREE.Vector3(leanX * 0.85, 1.58, leanZ * 0.85), new THREE.Vector3(leanX - 0.54, 2.18, leanZ - 0.26), 0.11]
  ]) {
    const mid = p0.clone().lerp(p1, 0.5).add(new THREE.Vector3(0, 0.14, 0));
    const bGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p0, mid, p1]), 5, rad, 6, false);
    const bc = new Float32Array(bGeo.attributes.position.count * 3).fill(1);
    bGeo.setAttribute('color', new THREE.BufferAttribute(bc, 3));
    trunkGeos.push(prepareForMerge(bGeo, baseMat));
    bGeo.dispose();
  }

  // 28 alpha-cutout canopy cards recorded for single InstancedMesh batch
  const crownX = x + leanX * 0.95 * scale;
  const crownY = y + 2.52 * scale;
  const crownZ = z + leanZ * 0.95 * scale;
  const layerRings = [
    { ly: -0.28, r: 0.78, count: 8, w: 1.55, h: 1.32, color: new THREE.Color('#a4c2b2') },
    { ly: 0.18, r: 0.92, count: 10, w: 1.65, h: 1.42, color: new THREE.Color('#dfedd0') },
    { ly: 0.66, r: 0.56, count: 7, w: 1.48, h: 1.28, color: new THREE.Color('#fff9dc') },
    { ly: 1.02, r: 0.18, count: 3, w: 1.32, h: 1.15, color: new THREE.Color('#fffdec') }
  ];

  const dummy = new THREE.Object3D();
  const phaseBase = rand() * Math.PI * 2;
  let cardIndex = 0;
  for (const ring of layerRings) {
    for (let i = 0; i < ring.count; i++) {
      const a = (i / ring.count) * Math.PI * 2 + rand() * 0.55 + ring.ly;
      const dist = ring.r * (0.72 + rand() * 0.42);
      const px = Math.cos(a) * dist * scale;
      const pz = Math.sin(a) * dist * scale;
      const py = (ring.ly + (rand() - 0.5) * 0.24) * scale;

      dummy.position.set(crownX + px, crownY + py, crownZ + pz);
      dummy.lookAt(crownX + px * 2.1, crownY + py + 0.65 * scale, crownZ + pz * 2.1);
      dummy.rotateZ((rand() - 0.5) * 0.65);
      dummy.rotateX((rand() - 0.5) * 0.35);
      dummy.scale.set(
        ring.w * (0.88 + rand() * 0.26) * scale,
        ring.h * (0.88 + rand() * 0.26) * scale,
        scale
      );
      dummy.updateMatrix();

      const colIdx = (cardIndex + i) % 2;
      const rowIdx = Math.floor(((cardIndex + i) % 4) / 2);
      cardIndex++;

      canopyInstances.push({
        matrix: dummy.matrix.clone(),
        color: ring.color,
        cellOffset: [colIdx * 0.5, (1 - rowIdx) * 0.5],
        phase: phaseBase + i * 0.35
      });
    }
  }
}

function accumulateBoulder(x, y, z, sx, sy, sz, seed, rockGeos) {
  const rand = makeRng(seed);
  const geo = new THREE.IcosahedronGeometry(0.68, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
    const n = fbm2(vx * 3.1 + seed * 0.7, vz * 3.1 - vy * 2.2);
    const facet = 0.78 + n * 0.44;
    vx *= facet;
    vz *= facet * (0.88 + vx * 0.22);
    vy = vy < -0.15 ? -0.15 + (vy + 0.15) * 0.28 : vy * (0.85 + n * 0.28);
    pos.setXYZ(i, vx, vy, vz);
  }
  geo.computeVertexNormals();
  const m4 = new THREE.Matrix4().compose(
    new THREE.Vector3(x, y + sy * 0.16, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rand() * Math.PI * 2, 0)),
    new THREE.Vector3(sx, sy, sz)
  );
  rockGeos.push(prepareForMerge(geo, m4));
  geo.dispose();
}

function accumulateArchwayAndRuins(stoneGeos, trimStoneGeos, ivyGeos, ironGeos) {
  const archGroupMat = new THREE.Matrix4().compose(
    new THREE.Vector3(-7.2, 0, -8.8),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI * 0.22, 0)),
    new THREE.Vector3(1, 1, 1)
  );

  const pushBox = (list, parentM, w, h, d, lx, ly, lz, rz = 0) => {
    const g = new THREE.BoxGeometry(w, h, d);
    const local = new THREE.Matrix4().compose(
      new THREE.Vector3(lx, ly, lz),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, rz)),
      new THREE.Vector3(1, 1, 1)
    );
    list.push(prepareForMerge(g, new THREE.Matrix4().multiplyMatrices(parentM, local)));
    g.dispose();
  };
  const pushCyl = (list, parentM, rt, rb, h, seg, lx, ly, lz) => {
    const g = new THREE.CylinderGeometry(rt, rb, h, seg);
    const local = new THREE.Matrix4().makeTranslation(lx, ly, lz);
    list.push(prepareForMerge(g, new THREE.Matrix4().multiplyMatrices(parentM, local)));
    g.dispose();
  };

  // Arch plinth & pilasters & 9-voussoir stone wedge arch
  pushBox(trimStoneGeos, archGroupMat, 4.1, 0.22, 1.48, 0, 0.11, 0);
  pushBox(stoneGeos, archGroupMat, 3.65, 0.18, 1.24, 0, 0.30, 0);
  for (const sx of [-1.28, 1.28]) {
    pushBox(trimStoneGeos, archGroupMat, 0.76, 0.26, 0.76, sx, 0.52, 0);
    pushCyl(stoneGeos, archGroupMat, 0.24, 0.28, 2.25, 8, sx, 1.78, 0);
    pushCyl(trimStoneGeos, archGroupMat, 0.32, 0.26, 0.12, 8, sx, 2.90, 0);
    pushBox(trimStoneGeos, archGroupMat, 0.68, 0.22, 0.68, sx, 3.06, 0);
  }
  const archR = 1.28, centerY = 3.16, numStones = 9;
  for (let i = 0; i < numStones; i++) {
    const ang = ((i + 0.5) / numStones) * Math.PI;
    const isKey = i === 4;
    pushBox(
      isKey ? trimStoneGeos : stoneGeos,
      archGroupMat,
      isKey ? 0.50 : 0.42,
      isKey ? 0.56 : 0.42,
      isKey ? 0.62 : 0.52 + (i % 2) * 0.04,
      Math.cos(ang) * archR,
      centerY + Math.sin(ang) * archR,
      0,
      ang - Math.PI / 2
    );
  }

  // Ivy cards on archway & background ruin walls (single merged geometry)
  const baseIvy = createAtlasCardGeometry(1, 1, 0.95, 1.05, 0.06);
  for (const [ix, iy, iz, ry, sc] of [
    [-1.12, 3.35, 0.34, 0.12, 0.72],
    [-0.78, 3.92, 0.32, -0.25, 0.65],
    [0.92, 3.72, -0.32, 0.18, 0.68],
    [1.18, 2.75, 0.32, -0.14, 0.70]
  ]) {
    const lm = new THREE.Matrix4().compose(
      new THREE.Vector3(ix, iy, iz),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry + (iz < 0 ? Math.PI : 0), 0)),
      new THREE.Vector3(sc, sc, sc)
    );
    ivyGeos.push(prepareForMerge(baseIvy, new THREE.Matrix4().multiplyMatrices(archGroupMat, lm)));
  }

  // Sculpted stone garden lanterns inside arena margins
  for (const [lx, lz] of [[-9.8, 7.6], [7.8, -9.8]]) {
    const pm = new THREE.Matrix4().makeTranslation(lx, 0, lz);
    pushBox(trimStoneGeos, pm, 0.56, 0.22, 0.56, 0, 0.11, 0);
    pushCyl(stoneGeos, pm, 0.15, 0.20, 0.56, 8, 0, 0.50, 0);
    pushBox(trimStoneGeos, pm, 0.42, 0.10, 0.42, 0, 0.80, 0);
    const roof = new THREE.ConeGeometry(0.44, 0.26, 4);
    const rm = new THREE.Matrix4().compose(
      new THREE.Vector3(lx, 1.15, lz),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 4, 0)),
      new THREE.Vector3(1, 1, 1)
    );
    trimStoneGeos.push(prepareForMerge(roof, rm));
    roof.dispose();
  }

  // Background framing ruined sanctuary walls strictly outside [-16, +16] collision arena
  const ruinWalls = [
    { x: -13.2, y: -0.6, z: -17.4, ry: 0.18, len: 6.4, h: 2.3 },
    { x: -1.8, y: -0.65, z: -17.8, ry: -0.14, len: 5.8, h: 2.0 },
    { x: -17.6, y: -0.7, z: -11.5, ry: 1.38, len: 6.0, h: 2.2 }
  ];
  for (const rw of ruinWalls) {
    const wm = new THREE.Matrix4().compose(
      new THREE.Vector3(rw.x, rw.y, rw.z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rw.ry, 0)),
      new THREE.Vector3(1, 1, 1)
    );
    pushBox(trimStoneGeos, wm, rw.len + 0.5, 0.45, 1.15, 0, 0.22, 0);
    pushBox(stoneGeos, wm, rw.len, rw.h, 0.82, 0, 0.45 + rw.h * 0.5, 0);
    pushBox(trimStoneGeos, wm, rw.len + 0.25, 0.22, 0.96, 0, 0.45 + rw.h + 0.11, 0);
    pushCyl(stoneGeos, wm, 0.26, 0.30, rw.h + 0.85, 8, -rw.len * 0.42, (rw.h + 0.85) * 0.5, 0.12);
    const lmIvy = new THREE.Matrix4().compose(
      new THREE.Vector3(0.4, 0.45 + rw.h * 0.68, 0.45),
      new THREE.Quaternion(),
      new THREE.Vector3(1.2, 1.1, 1.0)
    );
    ivyGeos.push(prepareForMerge(baseIvy, new THREE.Matrix4().multiplyMatrices(wm, lmIvy)));
  }
  baseIvy.dispose();

  // Dynamic swaying hanging lantern on NW archway (1 lightweight articulated pivot + light)
  const ironMat = new THREE.MeshStandardMaterial({ color: '#453c3d', roughness: 0.65, metalness: 0.28 });
  const lanternPivot = new THREE.Group();
  lanternPivot.position.set(-7.2, 4.10, -8.8);
  return { ironMat, lanternPivot };
}

export function buildGoldenGladeProps(stage) {
  const controller = {
    grassInst: null,
    fernInst: null,
    flowerInst: null,
    canopyInst: null,
    maxGrassCount: 0,
    maxFernCount: 0,
    maxFlowerCount: 0,
    grassUniforms: {
      uTime: { value: 0 },
      uWindIntensity: { value: 1.0 },
      uGrassColorA: { value: new THREE.Color('#6b9445') },
      uGrassColorB: { value: new THREE.Color('#bfd878') }
    },
    propGroups: [],
    treeCanopies: [],
    lanternPivot: null,
    ambientPoints: null,
    ambientBasePos: null,
    ambientCount: 68,
    windIntensity: 1.0
  };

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
    color: '#e6e8ec',
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.14
  }));
  const stoneMat = stage.track(new THREE.MeshStandardMaterial({
    map: stoneTex,
    color: '#faf6ec',
    roughness: 0.88,
    metalness: 0.0,
    envMapIntensity: 0.16
  }));
  const trimStoneMat = stage.track(new THREE.MeshStandardMaterial({
    map: stoneTex,
    color: '#dcd7cc',
    roughness: 0.90,
    metalness: 0.0,
    envMapIntensity: 0.14
  }));
  const shadowMat = stage.track(new THREE.MeshBasicMaterial({
    map: stage.track(makeShadowTexture()),
    color: '#3f5062',
    transparent: true,
    opacity: 0.56,
    depthWrite: false
  }));
  const ivyMat = stage.track(new THREE.MeshStandardMaterial({
    map: vegTex,
    color: '#eaf2df',
    alphaTest: 0.40,
    side: THREE.DoubleSide,
    roughness: 0.90,
    metalness: 0.0,
    envMapIntensity: 0.14
  }));

  // Trees: 5 inner arena perimeter + 6 outer framing diorama grove (outside [-16, +16])
  const innerTreeSpecs = [
    [-13.2, 0, -12.8, 1.14, 101],
    [-13.8, 0, -4.5, 0.94, 102],
    [-3.8, 0, -13.6, 1.00, 103],
    [13.0, 0, -12.6, 1.06, 104],
    [-12.8, 0, 12.6, 0.92, 105]
  ];
  const outerTreeSpecs = [
    [-19.2, -1.2, -16.8, 1.48, 301],
    [-10.5, -1.0, -19.5, 1.42, 302],
    [3.8, -1.1, -19.4, 1.38, 303],
    [17.8, -1.2, -17.5, 1.50, 304],
    [-19.6, -1.3, 4.2, 1.36, 305],
    [18.6, -1.4, -3.5, 1.34, 306]
  ];
  const allTrees = [...innerTreeSpecs, ...outerTreeSpecs];

  const trunkGeos = [];
  const shadowGeos = [];
  const canopyInstances = [];
  for (const [tx, ty, tz, ts, tseed] of allTrees) {
    accumulateTree(tx, ty, tz, ts, tseed, trunkGeos, shadowGeos, canopyInstances);
  }

  // Merge all tree trunks + boughs into 1 Mesh (1 draw call)
  const mergedTrunks = stage.track(mergeList(trunkGeos));
  const trunkMesh = new THREE.Mesh(mergedTrunks, barkMat);
  trunkMesh.castShadow = true;
  trunkMesh.receiveShadow = true;
  stage.group.add(trunkMesh);
  controller.propGroups.push(trunkMesh);

  // Merge all ground tree contact shadows into 1 Mesh (1 draw call)
  if (shadowGeos.length) {
    const mergedShadows = stage.track(mergeList(shadowGeos));
    const shadowMesh = new THREE.Mesh(mergedShadows, shadowMat);
    shadowMesh.renderOrder = 1;
    stage.group.add(shadowMesh);
    controller.propGroups.push(shadowMesh);
  }

  // Batch ALL tree canopy leaf clusters into 1 InstancedMesh (1 draw call + 1 depth shadow pass!)
  const unitCardGeo = stage.track(createAtlasCardGeometry(0, 0, 1.0, 1.0, 0.16, new THREE.Vector3(0, 0.7, 0.6), true));
  const cellOffsets = new Float32Array(canopyInstances.length * 2);
  const swayPhases = new Float32Array(canopyInstances.length);
  for (let i = 0; i < canopyInstances.length; i++) {
    cellOffsets[i * 2] = canopyInstances[i].cellOffset[0];
    cellOffsets[i * 2 + 1] = canopyInstances[i].cellOffset[1];
    swayPhases[i] = canopyInstances[i].phase;
  }
  unitCardGeo.setAttribute('aCellOffset', new THREE.InstancedBufferAttribute(cellOffsets, 2));
  unitCardGeo.setAttribute('aSwayPhase', new THREE.InstancedBufferAttribute(swayPhases, 1));

  const patchCanopyShader = (shader) => {
    shader.uniforms.uTime = controller.grassUniforms.uTime;
    shader.uniforms.uWindIntensity = controller.grassUniforms.uWindIntensity;
    shader.vertexShader =
      `attribute vec2 aCellOffset;\nattribute float aSwayPhase;\nvarying vec2 vAtlasCell;\nuniform float uTime;\nuniform float uWindIntensity;\n` +
      shader.vertexShader
        .replace('#include <uv_vertex>', `#include <uv_vertex>\n  vAtlasCell = aCellOffset;`)
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           float csw = sin(uTime * 1.25 + aSwayPhase) * 0.045 * uWindIntensity * uv.y;
           transformed.x += csw;
           transformed.z += csw * 0.45;`
        );
    shader.fragmentShader =
      `varying vec2 vAtlasCell;\n` +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#ifdef USE_MAP
          vec2 cellUv = vec2(vAtlasCell.x + 0.012 + vMapUv.x * 0.476, vAtlasCell.y + 0.012 + vMapUv.y * 0.476);
          diffuseColor *= texture2D(map, cellUv);
        #endif`
      );
  };

  const canopyMat = stage.track(new THREE.MeshStandardMaterial({
    map: canopyTex,
    color: '#ffffff',
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.14
  }));
  canopyMat.customProgramCacheKey = () => 'golden-batched-canopy-v3';
  canopyMat.onBeforeCompile = patchCanopyShader;

  const canopyDepthMat = stage.track(new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: canopyTex,
    alphaTest: 0.42,
    side: THREE.DoubleSide
  }));
  canopyDepthMat.customProgramCacheKey = () => 'golden-batched-canopy-depth-v3';
  canopyDepthMat.onBeforeCompile = patchCanopyShader;

  const canopyInst = new THREE.InstancedMesh(unitCardGeo, canopyMat, canopyInstances.length);
  canopyInst.castShadow = true;
  canopyInst.receiveShadow = true;
  canopyInst.customDepthMaterial = canopyDepthMat;
  canopyInst.frustumCulled = false;
  for (let i = 0; i < canopyInstances.length; i++) {
    canopyInst.setMatrixAt(i, canopyInstances[i].matrix);
    canopyInst.setColorAt(i, canopyInstances[i].color);
  }
  canopyInst.instanceMatrix.needsUpdate = true;
  if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
  stage.group.add(canopyInst);
  controller.canopyInst = canopyInst;
  controller.propGroups.push(canopyInst);

  // Mossy perimeter boulders + outer cliff/terrace embankments (strictly outside [-16, +16]) -> 1 merged Mesh!
  const rockGeos = [];
  const rockSpecs = [
    [-11.2, 0, -10.8, 1.25, 0.92, 1.05, 201],
    [-12.2, 0, -9.4, 0.78, 0.60, 0.75, 202],
    [-14.1, 0, 2.4, 1.05, 0.78, 0.94, 203],
    [11.4, 0, -13.6, 1.12, 0.84, 0.98, 204],
    [13.6, 0, -7.8, 0.88, 0.68, 0.82, 205],
    [-8.6, 0, -14.0, 0.96, 0.72, 0.88, 206],
    [12.4, 0, 11.8, 0.92, 0.70, 0.86, 207],
    [8.2, 0, 12.9, 0.74, 0.56, 0.70, 208],
    // Outer world framing embankments (hides bare box rim along NW/NE/SW skyline)
    [-17.8, -1.2, -16.2, 4.6, 2.2, 3.8, 401],
    [-12.4, -1.3, -18.2, 4.8, 2.1, 3.6, 402],
    [-4.5, -1.4, -18.6, 4.4, 1.9, 3.4, 403],
    [4.6, -1.3, -18.5, 4.6, 2.0, 3.6, 404],
    [14.2, -1.2, -17.8, 4.9, 2.3, 3.8, 405],
    [-18.6, -1.3, -7.5, 3.8, 2.0, 4.5, 406],
    [-18.8, -1.4, 1.8, 3.6, 1.9, 4.4, 407],
    [-18.4, -1.3, 10.6, 3.8, 2.0, 4.2, 408],
    [18.2, -1.4, -10.4, 3.9, 2.1, 4.4, 409],
    // Seated mossy foundation banks directly under the perimeter ruin walls
    [-13.2, -1.05, -17.4, 5.2, 1.4, 2.8, 410],
    [-1.8, -1.10, -17.8, 4.8, 1.35, 2.6, 411],
    [-17.6, -1.15, -11.5, 2.8, 1.4, 5.0, 412]
  ];
  for (const [rx, ry, rz, sx, sy, sz, rseed] of rockSpecs) {
    accumulateBoulder(rx, ry, rz, sx, sy, sz, rseed, rockGeos);
  }
  const mergedRocks = stage.track(mergeList(rockGeos));
  const rocksMesh = new THREE.Mesh(mergedRocks, rockMat);
  rocksMesh.castShadow = true;
  rocksMesh.receiveShadow = true;
  stage.group.add(rocksMesh);
  controller.propGroups.push(rocksMesh);

  // Merge Archway, lanterns, ruined wall wings & ivy into batched static meshes (3 draw calls total)
  const stoneGeos = [];
  const trimStoneGeos = [];
  const ivyGeos = [];
  const { ironMat, lanternPivot } = accumulateArchwayAndRuins(stoneGeos, trimStoneGeos, ivyGeos, []);
  stage.track(ironMat);

  const stoneMesh = new THREE.Mesh(stage.track(mergeList(stoneGeos)), stoneMat);
  stoneMesh.castShadow = true;
  stoneMesh.receiveShadow = true;
  const trimMesh = new THREE.Mesh(stage.track(mergeList(trimStoneGeos)), trimStoneMat);
  trimMesh.castShadow = true;
  trimMesh.receiveShadow = true;
  const ivyMesh = new THREE.Mesh(stage.track(mergeList(ivyGeos)), ivyMat);
  ivyMesh.castShadow = true;
  stage.group.add(stoneMesh, trimMesh, ivyMesh);
  controller.propGroups.push(stoneMesh, trimMesh, ivyMesh);

  // Hanging dynamic amber lantern (kept unmerged so wind gently sways it)
  const chain = new THREE.Mesh(stage.track(new THREE.CylinderGeometry(0.02, 0.02, 0.55, 6)), ironMat);
  chain.position.y = -0.28;
  const housing = new THREE.Mesh(stage.track(new THREE.CylinderGeometry(0.15, 0.11, 0.28, 6)), ironMat);
  housing.position.y = -0.62;
  const amberCore = new THREE.Mesh(
    stage.track(new THREE.OctahedronGeometry(0.095, 1)),
    stage.track(new THREE.MeshBasicMaterial({ color: '#ffcb74' }))
  );
  amberCore.position.y = -0.62;
  const lanternGlowMat = stage.track(new THREE.MeshBasicMaterial({ color: '#ffd37d' }));
  for (const [lx, lz] of [[-9.8, 7.6], [7.8, -9.8]]) {
    const gm = new THREE.Mesh(stage.track(new THREE.BoxGeometry(0.22, 0.18, 0.22)), lanternGlowMat);
    gm.position.set(lx, 0.94, lz);
    stage.group.add(gm);
    controller.propGroups.push(gm);
  }
  const lanternLight = new THREE.PointLight('#ffca7a', 2.0, 9.5, 2);
  lanternLight.position.set(-7.2, 3.2, -8.6);
  lanternPivot.add(chain, housing, amberCore);
  stage.group.add(lanternPivot, lanternLight);
  controller.propGroups.push(lanternPivot);
  controller.lanternPivot = lanternPivot;

  // Clustered Hand-Painted Vegetation Cards (Grass+Clover, Ferns, Flowering Shrubs -> 3 InstancedMeshes)
  const makeVegCardGeo = (col, row, w, h) => {
    const gA = createAtlasCardGeometry(col, row, w, h, 0.04, new THREE.Vector3(0, 1, 0.2));
    const gB = createAtlasCardGeometry(col, row, w, h, 0.04, new THREE.Vector3(0.2, 1, 0));
    gA.translate(0, h * 0.45, 0);
    gB.rotateY(Math.PI * 0.44);
    gB.translate(0, h * 0.45, 0);
    const merged = mergeGeometries([gA, gB], false);
    gA.dispose();
    gB.dispose();
    return merged;
  };

  const makeVegInstMat = (key, tintStrength = 0.22) => {
    const m = stage.track(new THREE.MeshStandardMaterial({
      map: vegTex,
      color: '#ffffff',
      alphaTest: 0.42,
      side: THREE.DoubleSide,
      roughness: 0.94,
      metalness: 0.0,
      envMapIntensity: 0.10
    }));
    m.customProgramCacheKey = () => `golden-veg-card-v3-${key}`;
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = controller.grassUniforms.uTime;
      shader.uniforms.uWindIntensity = controller.grassUniforms.uWindIntensity;
      shader.uniforms.uGrassColorA = controller.grassUniforms.uGrassColorA;
      shader.uniforms.uGrassColorB = controller.grassUniforms.uGrassColorB;
      shader.vertexShader =
        `varying float vLocalH;\nvarying float vCoolShade;\nuniform float uTime;\nuniform float uWindIntensity;\n` +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           vLocalH = clamp(position.y / 0.85, 0.0, 1.0);
           vec3 instOrig = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
           vCoolShade = smoothstep(8.2, 15.8, length(instOrig.xz));
           float sw = sin(uTime * 1.9 + instOrig.x * 0.55 + instOrig.z * 0.42) * 0.075 * uWindIntensity;
           transformed.x += sw * vLocalH * vLocalH;
           transformed.z += sw * 0.5 * vLocalH * vLocalH;`
        );
      shader.fragmentShader =
        `varying float vLocalH;\nvarying float vCoolShade;\nuniform vec3 uGrassColorA;\nuniform vec3 uGrassColorB;\n` +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
           vec3 tintMix = mix(uGrassColorA, uGrassColorB, vLocalH);
           vec3 shadeTint = mix(vec3(1.0), vec3(0.80, 0.88, 1.02), vCoolShade * 0.58);
           diffuseColor.rgb *= mix(vec3(1.0), tintMix * 1.12, ${tintStrength.toFixed(2)}) * shadeTint;`
        );
    };
    return m;
  };

  const grassGeo = stage.track(makeVegCardGeo(0, 0, 0.86, 0.72));
  const fernGeo = stage.track(makeVegCardGeo(1, 0, 0.92, 0.78));
  const shrubGeo = stage.track(makeVegCardGeo(0, 1, 0.96, 0.84));
  const grassMat = makeVegInstMat('grass', 0.22);
  const fernMat = makeVegInstMat('fern', 0.16);
  const shrubMat = makeVegInstMat('shrub', 0.12);

  const rand = makeRng(2028);
  const dummy = new THREE.Object3D();
  const clusterAnchors = [];
  for (const [tx, , tz, ts] of innerTreeSpecs) clusterAnchors.push([tx, tz, 1.65 * ts, 14, 0.45, 0.35]);
  for (const [rx, , rz, sx] of rockSpecs.slice(0, 8)) clusterAnchors.push([rx, rz, 1.15 * sx + 0.65, 10, 0.52, 0.28]);
  clusterAnchors.push([-7.2, -8.8, 2.35, 12, 0.45, 0.38]);
  clusterAnchors.push([-9.8, 7.6, 1.35, 7, 0.35, 0.42]);
  clusterAnchors.push([7.8, -9.8, 1.35, 7, 0.35, 0.42]);
  for (const [px, pz, rad, cnt] of [
    [-11.5, 4.2, 2.8, 18], [9.8, 10.6, 3.2, 22], [11.6, -2.8, 2.8, 18],
    [-4.2, 11.4, 2.8, 18], [4.5, -11.6, 2.6, 16], [-13.0, 9.8, 2.4, 15],
    [13.2, 6.2, 2.4, 15], [1.2, 13.4, 2.4, 15], [-1.5, -13.2, 2.4, 14]
  ]) clusterAnchors.push([px, pz, rad, cnt, 0.30, 0.32]);

  const grassTransforms = [];
  const fernTransforms = [];
  const shrubTransforms = [];
  const isCombatZoneClear = (x, z) => {
    if (Math.hypot(x, z) < 6.8) return false;
    if (Math.abs(x + z) * Math.SQRT1_2 < 2.2) return false;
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

  controller.grassInst = fillInstanced(grassGeo, grassMat, grassTransforms);
  controller.baseGrassCount = grassTransforms.length;
  controller.maxGrassCount = grassTransforms.length;
  controller.fernInst = fillInstanced(fernGeo, fernMat, fernTransforms);
  controller.maxFernCount = fernTransforms.length;
  controller.flowerInst = fillInstanced(shrubGeo, shrubMat, shrubTransforms);
  controller.maxFlowerCount = shrubTransforms.length;

  // Distant scenic islets + background sanctuary ruins pillars
  for (const [ix, iy, iz, ir] of [[-29, -4.5, -28, 6.2], [28, -5.0, -28, 5.4], [-30, -5.5, 22, 4.8]]) {
    stage.islet(ix, iy, iz, ir);
  }

  // Gentle storybook drifting falling leaves & sunlit pollen motes
  const pCount = controller.ambientCount;
  const pPos = new Float32Array(pCount * 3);
  const pBase = new Float32Array(pCount * 3);
  const pCol = new Float32Array(pCount * 3);
  const leafColors = [new THREE.Color('#fff2be'), new THREE.Color('#ffe19c'), new THREE.Color('#d2eb9e'), new THREE.Color('#f7df99')];
  for (let i = 0; i < pCount; i++) {
    const px = (rand() - 0.5) * 32;
    const py = 0.75 + rand() * 4.4;
    const pz = (rand() - 0.5) * 32;
    pPos[i * 3] = pBase[i * 3] = px;
    pPos[i * 3 + 1] = pBase[i * 3 + 1] = py;
    pPos[i * 3 + 2] = pBase[i * 3 + 2] = pz;
    const c = leafColors[i % leafColors.length];
    pCol[i * 3] = c.r; pCol[i * 3 + 1] = c.g; pCol[i * 3 + 2] = c.b;
  }
  const pGeo = stage.track(new THREE.BufferGeometry());
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  const pMat = stage.track(new THREE.PointsMaterial({
    size: 0.19,
    map: stage.track(makeSoftLeafParticleTexture()),
    vertexColors: true,
    transparent: true,
    opacity: 0.54,
    depthWrite: false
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
        arr[j] = ((bx + t * 0.36 * w + Math.sin(t * 0.8 + i) * 0.45 + 16) % 32) - 16;
        arr[j + 1] = by + Math.sin(t * 1.05 + i * 0.7) * 0.28;
        arr[j + 2] = ((bz + t * 0.16 * w + Math.cos(t * 0.7 + i) * 0.35 + 16) % 32) - 16;
      }
      posAttr.needsUpdate = true;
    }
  });

  return controller;
}
