import assert from 'node:assert/strict';
import http from 'node:http';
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
  validatePreset
} from '../public/js/three/painterly_presets.js';
import { attachPainterlyController } from '../public/js/three/painterly_shader.js';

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

test('validatePreset rejects malformed JSON, wrong schema, and invalid enum values', () => {
  assert.equal(importPresetJson('{not valid json').ok, false);
  assert.equal(validatePreset({ schema: 'wrong.v0', id: 'x', name: 'x' }).ok, false);

  const badMode = clonePreset(BUILTIN_PRESETS.painterly_fantasy);
  badMode.shader.mode = 'photoreal';
  assert.equal(validatePreset(badMode).ok, false);

  const badProj = clonePreset(BUILTIN_PRESETS.painterly_fantasy);
  badProj.camera.projection = 'fisheye';
  assert.equal(validatePreset(badProj).ok, false);

  const reset = resetPresetSection({ ...badMode, shader: { ...badMode.shader, softShading: 0.1 } }, 'shader');
  assert.equal(reset.shader.softShading, BUILTIN_PRESETS.painterly_fantasy.shader.softShading);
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

test('/api/painterly-presets GET and POST validation works on server.js', { timeout: 10000 }, async (t) => {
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
    env: { ...process.env, PORT: '0' },
    stdio: ['ignore', 'ignore', 'pipe', 'ipc']
  });
  t.after(() => child.kill());
  const port = await new Promise((resolve, reject) => {
    child.once('message', (m) => resolve(m.port));
    child.once('error', reject);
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

  const badPostStatus = await new Promise((resolve, reject) => {
    const req = http.request(`http://127.0.0.1:${port}/api/painterly-presets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, (res) => resolve(res.statusCode));
    req.on('error', reject);
    req.end('{"invalid":true}');
  });
  assert.equal(badPostStatus, 400);
});
