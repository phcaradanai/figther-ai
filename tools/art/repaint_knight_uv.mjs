// ============================================================================
// Non-Destructive UV-Aware Geometry & Baseline Texture Extractor for Iron Knight
// Parses hero-knight.glb and knight-gear.glb directly (read-only), extracts
// immutable baseline textures, computes 3D Crease/Cavity(AO)/ConvexRidge/UpLight
// per mesh triangle, and rasterizes UV-space guide buffers for painterly baking.
// ============================================================================
import fs from 'node:fs';
import path from 'node:path';

const SCRATCH_ROOT = 'C:\\Users\\phcar\\.gemini\\antigravity\\brain\\091895a8-11ab-4cff-a9c6-4eea4f5db074\\scratch\\phase3_knight';
const BASELINE_DIR = path.join(SCRATCH_ROOT, 'baseline');
const BAKED_DIR = path.join(SCRATCH_ROOT, 'baked');
fs.mkdirSync(BASELINE_DIR, { recursive: true });
fs.mkdirSync(BAKED_DIR, { recursive: true });

function parseGlb(filePath) {
  const buf = fs.readFileSync(filePath);
  const magic = buf.toString('ascii', 0, 4);
  if (magic !== 'glTF') throw new Error(`Not a GLB: ${filePath}`);
  const jsonLen = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
  const binChunkOffset = 20 + jsonLen;
  const binLen = buf.readUInt32LE(binChunkOffset);
  const bin = buf.subarray(binChunkOffset + 8, binChunkOffset + 8 + binLen);
  return { gltf, bin };
}

function readAccessor(gltf, bin, accIdx) {
  const acc = gltf.accessors[accIdx];
  const bv = gltf.bufferViews[acc.bufferView || 0];
  const byteOffset = (bv.byteOffset || 0) + (acc.byteOffset || 0);
  const numComps = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[acc.type];
  if (!numComps) throw new Error(`Unsupported accessor type ${acc.type}`);
  const count = acc.count;
  const stride = bv.byteStride || (numComps * (acc.componentType === 5126 || acc.componentType === 5125 ? 4 : acc.componentType === 5123 ? 2 : 1));

  const out = acc.componentType === 5123 || acc.componentType === 5125
    ? new Uint32Array(count * numComps)
    : new Float32Array(count * numComps);

  for (let i = 0; i < count; i++) {
    const base = byteOffset + i * stride;
    for (let c = 0; c < numComps; c++) {
      const off = base + c * (acc.componentType === 5126 || acc.componentType === 5125 ? 4 : acc.componentType === 5123 || acc.componentType === 5122 ? 2 : 1);
      if (acc.componentType === 5126) out[i * numComps + c] = bin.readFloatLE(off);
      else if (acc.componentType === 5123) out[i * numComps + c] = bin.readUInt16LE(off);
      else if (acc.componentType === 5125) out[i * numComps + c] = bin.readUInt32LE(off);
      else if (acc.componentType === 5121) out[i * numComps + c] = acc.normalized ? bin.readUInt8(off) / 255 : bin.readUInt8(off);
      else throw new Error(`Unsupported componentType ${acc.componentType}`);
    }
  }
  return out;
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function computeMeshFeatures(primitives, partMaskValFn) {
  const primData = [];
  for (const prim of primitives) {
    const pos = prim.pos;
    const norm = prim.norm;
    const uv = prim.uv;
    const idx = prim.idx;
    const vCount = pos.length / 3;
    const triCount = idx.length / 3;

    // Bounding box & vertex spatial hash for fast 3D cavity occlusion + convex ridge detection
    let minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < vCount; i++) {
      const y = pos[i * 3 + 1];
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const spanY = Math.max(0.001, maxY - minY);

    // Spatial cell size = 0.08m
    const cellSz = 0.08;
    const grid = new Map();
    const cellKey = (ix, iy, iz) => `${ix},${iy},${iz}`;
    for (let i = 0; i < vCount; i++) {
      const ix = Math.floor(pos[i * 3] / cellSz);
      const iy = Math.floor(pos[i * 3 + 1] / cellSz);
      const iz = Math.floor(pos[i * 3 + 2] / cellSz);
      const k = cellKey(ix, iy, iz);
      let arr = grid.get(k);
      if (!arr) { arr = []; grid.set(k, arr); }
      arr.push(i);
    }

    const vertAo = new Float32Array(vCount);
    const vertConvex = new Float32Array(vCount);
    const vertUp = new Float32Array(vCount);
    const vertH = new Float32Array(vCount);

    const searchR = 0.12;
    const searchR2 = searchR * searchR;
    for (let i = 0; i < vCount; i++) {
      const px = pos[i * 3], py = pos[i * 3 + 1], pz = pos[i * 3 + 2];
      const nx = norm[i * 3], ny = norm[i * 3 + 1], nz = norm[i * 3 + 2];
      vertUp[i] = clamp01(ny * 0.5 + 0.5);
      vertH[i] = clamp01((py - minY) / spanY);

      const ix0 = Math.floor(px / cellSz);
      const iy0 = Math.floor(py / cellSz);
      const iz0 = Math.floor(pz / cellSz);
      let occSum = 0;
      let convSum = 0;
      let weightSum = 0.0001;

      for (let dz = -1; dz <= 1; dz++) {
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const list = grid.get(cellKey(ix0 + dx, iy0 + dy, iz0 + dz));
            if (!list) continue;
            for (let m = 0; m < list.length; m++) {
              const j = list[m];
              if (j === i) continue;
              const vx = pos[j * 3] - px;
              const vy = pos[j * 3 + 1] - py;
              const vz = pos[j * 3 + 2] - pz;
              const d2 = vx * vx + vy * vy + vz * vz;
              if (d2 < 1e-6 || d2 > searchR2) continue;
              const d = Math.sqrt(d2);
              const invD = 1 / d;
              const proj = (vx * nx + vy * ny + vz * nz) * invD;
              const distW = 1 - d / searchR;
              weightSum += distW;
              if (proj > 0.14) occSum += (proj - 0.14) * distW;
              else if (proj < -0.18) convSum += (-proj - 0.18) * distW;
            }
          }
        }
      }
      vertAo[i] = clamp01((occSum / weightSum) * 2.4);
      vertConvex[i] = clamp01((convSum / weightSum) * 2.1);
    }

    // Triangle normals and edge dihedral crease detection (mapped cleanly by rounded 3D position key)
    const triNorms = new Float32Array(triCount * 3);
    const posKey = (vi) => `${Math.round(pos[vi * 3] * 1000)},${Math.round(pos[vi * 3 + 1] * 1000)},${Math.round(pos[vi * 3 + 2] * 1000)}`;
    const edgeTris = new Map();
    for (let t = 0; t < triCount; t++) {
      const i0 = idx[t * 3], i1 = idx[t * 3 + 1], i2 = idx[t * 3 + 2];
      const ax = pos[i1 * 3] - pos[i0 * 3], ay = pos[i1 * 3 + 1] - pos[i0 * 3 + 1], az = pos[i1 * 3 + 2] - pos[i0 * 3 + 2];
      const bx = pos[i2 * 3] - pos[i0 * 3], by = pos[i2 * 3 + 1] - pos[i0 * 3 + 1], bz = pos[i2 * 3 + 2] - pos[i0 * 3 + 2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      const len = Math.hypot(nx, ny, nz) || 1;
      triNorms[t * 3] = nx / len;
      triNorms[t * 3 + 1] = ny / len;
      triNorms[t * 3 + 2] = nz / len;

      const keys = [posKey(i0), posKey(i1), posKey(i2)];
      for (let e = 0; e < 3; e++) {
        const ka = keys[e], kb = keys[(e + 1) % 3];
        const ek = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
        let list = edgeTris.get(ek);
        if (!list) { list = []; edgeTris.set(ek, list); }
        list.push(t);
      }
    }

    // Per-triangle edge crease strength (edge 0 = (0->1), edge 1 = (1->2), edge 2 = (2->0))
    const triEdgeCrease = new Float32Array(triCount * 3);
    const triEdgeRidge = new Float32Array(triCount * 3);
    for (let t = 0; t < triCount; t++) {
      const i0 = idx[t * 3], i1 = idx[t * 3 + 1], i2 = idx[t * 3 + 2];
      const keys = [posKey(i0), posKey(i1), posKey(i2)];
      const n0x = triNorms[t * 3], n0y = triNorms[t * 3 + 1], n0z = triNorms[t * 3 + 2];
      for (let e = 0; e < 3; e++) {
        const ka = keys[e], kb = keys[(e + 1) % 3];
        const ek = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
        const adj = edgeTris.get(ek);
        if (!adj || adj.length === 1) {
          // Boundary edge (cape hem, cuffs, shield rim) -> crisp ink line!
          triEdgeCrease[t * 3 + e] = 0.88;
          triEdgeRidge[t * 3 + e] = 0.45;
          continue;
        }
        let minDot = 1.0;
        let maxConvex = 0.0;
        for (const ot of adj) {
          if (ot === t) continue;
          const d = n0x * triNorms[ot * 3] + n0y * triNorms[ot * 3 + 1] + n0z * triNorms[ot * 3 + 2];
          if (d < minDot) minDot = d;
          // Convex check via triangle centroids
          const oi0 = idx[ot * 3], oi1 = idx[ot * 3 + 1], oi2 = idx[ot * 3 + 2];
          const cx = (pos[oi0 * 3] + pos[oi1 * 3] + pos[oi2 * 3]) / 3 - pos[idx[t * 3 + e] * 3];
          const cy = (pos[oi0 * 3 + 1] + pos[oi1 * 3 + 1] + pos[oi2 * 3 + 1]) / 3 - pos[idx[t * 3 + e] * 3 + 1];
          const cz = (pos[oi0 * 3 + 2] + pos[oi1 * 3 + 2] + pos[oi2 * 3 + 2]) / 3 - pos[idx[t * 3 + e] * 3 + 2];
          const side = cx * n0x + cy * n0y + cz * n0z;
          if (side < -0.002 && d < 0.86) maxConvex = Math.max(maxConvex, clamp01((0.86 - d) * 2.2));
        }
        triEdgeCrease[t * 3 + e] = minDot < 0.78 ? clamp01((0.78 - minDot) * 2.4) : 0.0;
        triEdgeRidge[t * 3 + e] = maxConvex;
      }
    }

    primData.push({
      name: prim.name,
      partMask: partMaskValFn(prim.name),
      uv,
      idx,
      triCount,
      vertAo,
      vertConvex,
      vertUp,
      vertH,
      triEdgeCrease,
      triEdgeRidge
    });
  }
  return primData;
}

function rasterizeUvMaps(size, primList, flipV = false) {
  // flipV = false matches Three.js GLTFLoader (flipY = false: uv.y = 0 is row 0 top of PNG/JPG!)
  const geoBuf = new Uint8Array(size * size * 4);
  const maskBuf = new Uint8Array(size * size * 4);
  let coveredPixels = 0;

  for (const p of primList) {
    const { uv, idx, triCount, vertAo, vertConvex, vertUp, vertH, triEdgeCrease, triEdgeRidge, partMask } = p;
    for (let t = 0; t < triCount; t++) {
      const i0 = idx[t * 3], i1 = idx[t * 3 + 1], i2 = idx[t * 3 + 2];
      const u0 = uv[i0 * 2], v0 = flipV ? 1 - uv[i0 * 2 + 1] : uv[i0 * 2 + 1];
      const u1 = uv[i1 * 2], v1 = flipV ? 1 - uv[i1 * 2 + 1] : uv[i1 * 2 + 1];
      const u2 = uv[i2 * 2], v2 = flipV ? 1 - uv[i2 * 2 + 1] : uv[i2 * 2 + 1];

      const x0 = u0 * size, y0 = v0 * size;
      const x1 = u1 * size, y1 = v1 * size;
      const x2 = u2 * size, y2 = v2 * size;

      const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
      if (Math.abs(area) < 1e-4) continue;
      const invArea = 1 / area;

      const minX = Math.max(0, Math.floor(Math.min(x0, x1, x2) - 1));
      const maxX = Math.min(size - 1, Math.ceil(Math.max(x0, x1, x2) + 1));
      const minY = Math.max(0, Math.floor(Math.min(y0, y1, y2) - 1));
      const maxY = Math.min(size - 1, Math.ceil(Math.max(y0, y1, y2) + 1));

      // Pixel-space edge lengths for 1.6px crisp edge crease anti-aliasing
      const len01 = Math.max(1, Math.hypot(x1 - x0, y1 - y0));
      const len12 = Math.max(1, Math.hypot(x2 - x1, y2 - y1));
      const len20 = Math.max(1, Math.hypot(x0 - x2, y0 - y2));

      const ec01 = triEdgeCrease[t * 3 + 0], ec12 = triEdgeCrease[t * 3 + 1], ec20 = triEdgeCrease[t * 3 + 2];
      const er01 = triEdgeRidge[t * 3 + 0], er12 = triEdgeRidge[t * 3 + 1], er20 = triEdgeRidge[t * 3 + 2];

      for (let py = minY; py <= maxY; py++) {
        const cy = py + 0.5;
        for (let px = minX; px <= maxX; px++) {
          const cx = px + 0.5;
          const w0 = ((x1 - cx) * (y2 - cy) - (x2 - cx) * (y1 - cy)) * invArea;
          const w1 = ((x2 - cx) * (y0 - cy) - (x0 - cx) * (y2 - cy)) * invArea;
          const w2 = 1 - w0 - w1;
          if (w0 < -0.02 || w1 < -0.02 || w2 < -0.02) continue;

          const cw0 = clamp01(w0), cw1 = clamp01(w1), cw2 = clamp01(w2);
          const normSum = cw0 + cw1 + cw2 || 1;
          const b0 = cw0 / normSum, b1 = cw1 / normSum, b2 = cw2 / normSum;

          // Distance in pixels to each triangle edge
          const d01 = Math.abs(w2 * area) / len01;
          const d12 = Math.abs(w0 * area) / len12;
          const d20 = Math.abs(w1 * area) / len20;

          const ink01 = ec01 * Math.max(0, 1 - d01 / 1.55);
          const ink12 = ec12 * Math.max(0, 1 - d12 / 1.55);
          const ink20 = ec20 * Math.max(0, 1 - d20 / 1.55);
          const edgeInk = clamp01(Math.max(ink01, ink12, ink20));

          const rd01 = er01 * Math.max(0, 1 - d01 / 2.2);
          const rd12 = er12 * Math.max(0, 1 - d12 / 2.2);
          const rd20 = er20 * Math.max(0, 1 - d20 / 2.2);
          const vertRidge = b0 * vertConvex[i0] + b1 * vertConvex[i1] + b2 * vertConvex[i2];
          const ridge = clamp01(Math.max(vertRidge, rd01, rd12, rd20));

          const ao = clamp01(b0 * vertAo[i0] + b1 * vertAo[i1] + b2 * vertAo[i2]);
          const up = clamp01(b0 * vertUp[i0] + b1 * vertUp[i1] + b2 * vertUp[i2]);
          const hh = clamp01(b0 * vertH[i0] + b1 * vertH[i1] + b2 * vertH[i2]);

          const idx4 = (py * size + px) * 4;
          if (geoBuf[idx4 + 3] === 0) coveredPixels++;
          geoBuf[idx4 + 0] = Math.max(geoBuf[idx4 + 0], Math.round(edgeInk * 255));
          geoBuf[idx4 + 1] = Math.round(ao * 255);
          geoBuf[idx4 + 2] = Math.max(geoBuf[idx4 + 2], Math.round(ridge * 255));
          geoBuf[idx4 + 3] = 255;

          maskBuf[idx4 + 0] = Math.round(up * 255);
          maskBuf[idx4 + 1] = Math.round(hh * 255);
          maskBuf[idx4 + 2] = partMask;
          maskBuf[idx4 + 3] = 255;
        }
      }
    }
  }
  return { geoBuf, maskBuf, coveredPixels };
}

function collectTarget(glbPath, meshFilter, outKey, outSize, partMaskFn) {
  const { gltf, bin } = parseGlb(glbPath);
  // Save immutable baselines
  for (const img of gltf.images || []) {
    const bv = gltf.bufferViews[img.bufferView];
    const start = bv.byteOffset || 0;
    const raw = bin.subarray(start, start + bv.byteLength);
    const ext = (img.mimeType || '').includes('png') ? 'png' : 'jpg';
    const outImg = path.join(BASELINE_DIR, `${img.name}.${ext}`);
    fs.writeFileSync(outImg, raw);
  }

  const prims = [];
  for (const mesh of gltf.meshes) {
    if (!meshFilter(mesh.name)) continue;
    for (const prim of mesh.primitives) {
      prims.push({
        name: mesh.name,
        pos: readAccessor(gltf, bin, prim.attributes.POSITION),
        norm: readAccessor(gltf, bin, prim.attributes.NORMAL),
        uv: readAccessor(gltf, bin, prim.attributes.TEXCOORD_0),
        idx: readAccessor(gltf, bin, prim.indices)
      });
    }
  }
  const features = computeMeshFeatures(prims, partMaskFn);
  const { geoBuf, maskBuf, coveredPixels } = rasterizeUvMaps(outSize, features, false);
  fs.writeFileSync(path.join(BAKED_DIR, `${outKey}_geo.rgba`), geoBuf);
  fs.writeFileSync(path.join(BAKED_DIR, `${outKey}_mask.rgba`), maskBuf);
  const pct = ((coveredPixels / (outSize * outSize)) * 100).toFixed(1);
  console.log(`Baked ${outKey} (${outSize}x${outSize}): prims=${prims.length}, uvCoverage=${pct}%`);
}

collectTarget(
  'public/assets/models/hero-knight.glb',
  () => true,
  'knight_body',
  1024,
  (meshName) => (meshName.toLowerCase().includes('cape') ? 255 : 0)
);
collectTarget(
  'public/assets/models/knight-gear.glb',
  (n) => n.toLowerCase().includes('helmet'),
  'knight_helmet',
  512,
  () => 0
);
collectTarget(
  'public/assets/models/knight-gear.glb',
  (n) => n.toLowerCase().includes('shield'),
  'knight_shield',
  512,
  () => 0
);
collectTarget(
  'public/assets/models/knight-gear.glb',
  (n) => n.toLowerCase().includes('sword'),
  'knight_sword',
  512,
  () => 0
);
