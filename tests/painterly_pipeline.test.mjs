import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import GAME_DATA from '../public/js/shared_data.js';
import { loadChibiViews } from '../tools/rig/load-chibi.mjs';
import {
  BUILTIN_PRESET_ORDER,
  BUILTIN_PRESETS,
  PAINTERLY_SCHEMA_VERSION,
  clonePreset,
  exportPresetJson,
  importPresetJson,
  resetPresetSection,
  resolveCharacterPreset,
  validatePreset,
  validatePresetStorePayload
} from '../public/js/three/painterly_presets.js';
import { attachPainterlyController } from '../public/js/three/painterly_shader.js';
import { Stage } from '../public/js/three/stage.js';

const { ChibiView } = await loadChibiViews();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

test('all 5 built-in presets pass validation, differ meaningfully, and round-trip JSON', () => {
  assert.deepEqual(BUILTIN_PRESET_ORDER, [
    'original_baseline',
    'painterly_fantasy',
    'warm_storybook',
    'soft_watercolor',
    'woodland_fantasy'
  ]);

  const snapshots = new Set();
  for (const id of BUILTIN_PRESET_ORDER) {
    const preset = BUILTIN_PRESETS[id];
    assert.ok(preset, `Missing built-in preset ${id}`);
    const check = validatePreset(preset);
    assert.equal(check.ok, true, check.errors.join('; '));

    const json = exportPresetJson(preset);
    const reimported = importPresetJson(json);
    assert.equal(reimported.ok, true, reimported.errors.join('; '));
    assert.equal(reimported.preset.id, id);
    assert.equal(reimported.preset.schema, PAINTERLY_SCHEMA_VERSION);

    snapshots.add(JSON.stringify({
      shader: preset.shader,
      lighting: preset.lighting,
      post: preset.post,
      environment: preset.environment
    }));
  }
  assert.equal(snapshots.size, 5, 'Each built-in preset must define distinct visual parameters');
});

test('validatePreset rejects malformed JSON, wrong schema, invalid enums, out-of-range numbers, and bad hex colors', () => {
  assert.equal(importPresetJson('{not valid json').ok, false);
  assert.equal(validatePreset({ schema: 'wrong.v0', id: 'x', name: 'x' }).ok, false);

  const badMode = clonePreset(BUILTIN_PRESETS.painterly_fantasy);
  badMode.shader.mode = 'photoreal';
  assert.equal(validatePreset(badMode).ok, false);

  const badProj = clonePreset(BUILTIN_PRESETS.painterly_fantasy);
  badProj.camera.projection = 'fisheye';
  assert.equal(validatePreset(badProj).ok, false);

  const badRange = clonePreset(BUILTIN_PRESETS.painterly_fantasy);
  badRange.post.bloomStrength = 99;
  assert.equal(validatePreset(badRange).ok, false);

  const badHex = clonePreset(BUILTIN_PRESETS.painterly_fantasy);
  badHex.shader.shadowTint = 'not-a-hex';
  assert.equal(validatePreset(badHex).ok, false);

  const storeOverwrite = validatePresetStorePayload({
    schema: PAINTERLY_SCHEMA_VERSION,
    activeId: 'painterly_fantasy',
    presets: { painterly_fantasy: clonePreset(BUILTIN_PRESETS.painterly_fantasy) }
  });
  assert.equal(storeOverwrite.ok, false);
  assert.equal(storeOverwrite.builtInProtected, true);

  const reset = resetPresetSection({ ...badMode, shader: { ...badMode.shader, softShading: 0.1 } }, 'shader');
  assert.equal(reset.shader.softShading, BUILTIN_PRESETS.painterly_fantasy.shader.softShading);
});

test('golden_glade Stage builds cleanly and disposes all tracked GPU resources', () => {
  const prevDoc = globalThis.document;
  const noop = () => {};
  const fakeGrad = () => ({ addColorStop: noop });
  const fakeCtx = {
    fillStyle: '', strokeStyle: '', lineWidth: 1, globalAlpha: 1,
    createLinearGradient: fakeGrad, createRadialGradient: fakeGrad,
    fillRect: noop, strokeRect: noop, clearRect: noop, beginPath: noop,
    closePath: noop, moveTo: noop, lineTo: noop, arc: noop, ellipse: noop, quadraticCurveTo: noop,
    fill: noop, stroke: noop, save: noop, restore: noop, translate: noop, rotate: noop,
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    putImageData: noop
  };
  globalThis.document = {
    createElement: () => ({ width: 256, height: 256, getContext: () => fakeCtx })
  };
  try {
    const stage = new Stage(GAME_DATA.MAPS.golden_glade);
    assert.ok(stage.goldenCtrl, 'golden_glade must initialize goldenCtrl props controller');
    assert.ok(stage.disposables.length >= 25, `Expected tracked disposables, got ${stage.disposables.length}`);
    assert.ok(stage.goldenCtrl.canopyInst?.count > 200, 'batched canopyInst must hold all inner & framing tree cards');
    assert.ok(stage.goldenCtrl.grassInst?.count > 0, 'clustered grass cards must be populated');
    assert.ok(stage.goldenCtrl.fernInst?.count > 0, 'clustered fern cards must be populated');

    let disposeCalls = 0;
    for (const d of stage.disposables) {
      if (d && typeof d.dispose === 'function') {
        const orig = d.dispose.bind(d);
        d.dispose = () => { disposeCalls++; return orig(); };
      }
    }
    stage.dispose();
    assert.equal(stage.disposed, true);
    assert.equal(disposeCalls, stage.disposables.length, 'Every tracked resource must be disposed');
  } finally {
    if (prevDoc === undefined) delete globalThis.document;
    else globalThis.document = prevDoc;
  }
});

test('PainterlyMaterialController attaches to skinned Knight & Ninja, preserves hit-flash, and disposes cleanly', () => {
  for (const heroId of ['knight', 'ninja']) {
    const view = new ChibiView({
      heroId,
      gear: { weapon: heroId, armor: heroId, helmet: heroId, trinket: heroId },
      grounded: true,
      x: 0,
      y: 0,
      z: 0,
      facing: Math.PI / 2
    });
    const ctrl = attachPainterlyController(view, { heroId });
    const mats = ctrl.listMaterials();
    assert.ok(mats.length >= 1, `${heroId} must expose at least one material`);

    const custom = clonePreset(BUILTIN_PRESETS.painterly_fantasy);
    custom.material.overrides[mats[0].name] = {
      tint: '#ffd8a8',
      roughness: 0.65,
      metallic: 0.12,
      specularIntensity: 0.4,
      paintedAoIntensity: 0.5,
      textureIntensity: 1.1,
      filtering: 'linear'
    };

    ctrl.applyPreset(resolveCharacterPreset(custom, heroId), heroId);
    assert.ok(view.b.litMaterials.length >= 1, 'litMaterials must stay populated for hit-flashes');
    view.onHit(false);
    view.update({ heroId, gear: { weapon: heroId, armor: heroId, helmet: heroId, trinket: heroId }, grounded: true, x: 0, y: 0, z: 0, facing: 0 }, { dt: 1 / 60 });
    assert.ok(view.b.litMaterials[0].emissive.r > 0, 'hit-flash emissive must drive painterly materials');

    // Switch to Original fallback and back
    ctrl.applyPreset(BUILTIN_PRESETS.original_baseline, heroId);
    assert.ok(view.b.litMaterials.length >= 1, 'original fallback keeps litMaterials populated');

    ctrl.setTextureVariant?.('phase2');
    ctrl.setTextureVariant?.('phase3');

    ctrl.dispose();
    view.dispose();
  }
});

test('golden_glade exists in GAME_DATA.MAPS with walkable courtyard and spawns', () => {
  const map = GAME_DATA.MAPS.golden_glade;
  assert.ok(map, 'golden_glade map must exist');
  assert.equal(map.platforms.length >= 1, true);
  const court = map.platforms[0];
  assert.equal(court.id, 'golden_court');
  assert.ok(map.spawns.length >= 4);
  for (const sp of map.spawns) {
    assert.ok(sp.x >= court.x && sp.x <= court.x + court.w);
    assert.ok(sp.z >= court.z && sp.z <= court.z + court.d);
  }
});

test('/api/painterly-presets uses isolated temp store, enforces localhost & reverse-proxy auth, and protects built-ins', { timeout: 10000 }, async (t) => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'painterly-preset-test-'));
  const isolatedPresetPath = path.join(tmpDir, 'painterly_presets.json');
  t.after(() => fs.rmSync(tmpDir, { recursive: true, force: true }));

  const serverPath = path.join(__dirname, '../server.js');
  const child = spawn(process.execPath, ['-e', `
    const http = require('node:http');
    const createServer = http.createServer;
    http.createServer = function (...args) {
      const s = createServer.apply(this, args);
      s.once('listening', () => process.send({ port: s.address().port }));
      return s;
    };
    require(${JSON.stringify(serverPath)});
  `], {
    env: { ...process.env, PORT: '0', PAINTERLY_PRESETS_PATH: isolatedPresetPath },
    stdio: ['ignore', 'ignore', 'pipe', 'ipc']
  });
  t.after(() => child.kill());
  const port = await new Promise((resolve, reject) => {
    child.once('message', (m) => resolve(m.port));
    child.once('error', reject);
  });

  const postJson = (headers, payload) => new Promise((resolve, reject) => {
    const req = http.request(`http://127.0.0.1:${port}/api/painterly-presets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers }
    }, (res) => {
      let body = '';
      res.on('data', (c) => { body += c; });
      res.on('end', () => resolve({ status: res.statusCode, body: body ? JSON.parse(body) : null }));
    });
    req.on('error', reject);
    req.end(typeof payload === 'string' ? payload : JSON.stringify(payload));
  });

  const getRes = await new Promise((resolve, reject) => {
    http.get(`http://127.0.0.1:${port}/api/painterly-presets`, (res) => {
      let body = '';
      res.on('data', (c) => { body += c; });
      res.on('end', () => resolve({ status: res.statusCode, json: JSON.parse(body) }));
    }).on('error', reject);
  });
  assert.equal(getRes.status, 200);
  assert.equal(getRes.json.schema, PAINTERLY_SCHEMA_VERSION);

  // Reverse-proxied non-loopback client -> 403 even with confirm header
  const proxyRes = await postJson(
    { 'X-Painterly-Confirm': 'publish', 'X-Forwarded-For': '203.0.113.5' },
    { schema: PAINTERLY_SCHEMA_VERSION, activeId: 'painterly_fantasy', presets: {} }
  );
  assert.equal(proxyRes.status, 403);

  // Missing X-Painterly-Confirm header -> 403
  const unauthRes = await postJson({}, { schema: PAINTERLY_SCHEMA_VERSION, activeId: 'painterly_fantasy', presets: {} });
  assert.equal(unauthRes.status, 403);

  // Attempting to overwrite built-in preset -> 403
  const overwriteRes = await postJson(
    { 'X-Painterly-Confirm': 'publish' },
    { schema: PAINTERLY_SCHEMA_VERSION, activeId: 'painterly_fantasy', presets: { painterly_fantasy: clonePreset(BUILTIN_PRESETS.painterly_fantasy) } }
  );
  assert.equal(overwriteRes.status, 403);

  // Out-of-range schema field -> 400
  const badPreset = clonePreset(BUILTIN_PRESETS.painterly_fantasy);
  badPreset.id = 'bad_range_test';
  badPreset.builtIn = false;
  badPreset.post.exposure = 500;
  const badSchemaRes = await postJson(
    { 'X-Painterly-Confirm': 'publish' },
    { schema: PAINTERLY_SCHEMA_VERSION, activeId: 'bad_range_test', presets: { bad_range_test: badPreset } }
  );
  assert.equal(badSchemaRes.status, 400);

  // Valid custom preset publish -> 200 written ONLY to isolated temp file
  const goodPreset = clonePreset(BUILTIN_PRESETS.painterly_fantasy);
  goodPreset.id = 'test_custom_publish';
  goodPreset.name = 'Test Custom Publish';
  goodPreset.builtIn = false;
  const okRes = await postJson(
    { 'X-Painterly-Confirm': 'publish' },
    { schema: PAINTERLY_SCHEMA_VERSION, activeId: 'test_custom_publish', presets: { test_custom_publish: goodPreset } }
  );
  assert.equal(okRes.status, 200);
  assert.equal(okRes.body.activeId, 'test_custom_publish');
  assert.equal(fs.existsSync(isolatedPresetPath), true);
});
