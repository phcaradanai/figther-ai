// ============================================================================
// Art & Combat Lab 2.0 — Real-Time Property Inspector, Presets & Undo/Redo UI
// ============================================================================
import {
  BUILTIN_PRESET_ORDER,
  TIME_OF_DAY_PRESETS,
  clonePreset,
  createCustomPreset,
  deleteCustomPreset,
  duplicatePreset,
  exportPresetJson,
  importPresetJson,
  publishPresetToServer,
  renameCustomPreset,
  resetPresetSection,
  savePresetToStore
} from '/js/three/painterly_presets.js';

function getPath(obj, path) {
  let cur = obj;
  for (const part of path.split('.')) {
    if (cur == null) return undefined;
    cur = cur[part];
  }
  return cur;
}

function setPath(obj, path, val) {
  const parts = path.split('.');
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const k = parts[i];
    if (!cur[k] || typeof cur[k] !== 'object') cur[k] = {};
    cur = cur[k];
  }
  cur[parts[parts.length - 1]] = val;
}

export function createLabInspectorUI(host) {
  const {
    container,
    getPreset,
    getStore,
    onPresetMutate,
    onStoreChange,
    onSwitchStage,
    onCameraAction,
    onSpriteEvalToggle,
    getAvailableMaterials
  } = host;

  const undoStack = [];
  const redoStack = [];
  let activeTab = 'shader';
  let selectedMaterialName = '__ALL__';

  function pushUndo(prevSnapshot) {
    undoStack.push(clonePreset(prevSnapshot));
    if (undoStack.length > 50) undoStack.shift();
    redoStack.length = 0;
    syncHistoryButtons();
  }

  function undo() {
    if (!undoStack.length) return;
    redoStack.push(clonePreset(getPreset()));
    const prev = undoStack.pop();
    onPresetMutate(prev, { skipUndo: true });
    renderTabBody();
    syncHistoryButtons();
  }

  function redo() {
    if (!redoStack.length) return;
    undoStack.push(clonePreset(getPreset()));
    const next = redoStack.pop();
    onPresetMutate(next, { skipUndo: true });
    renderTabBody();
    syncHistoryButtons();
  }

  function mutate(fn) {
    const before = clonePreset(getPreset());
    const draft = clonePreset(before);
    fn(draft);
    pushUndo(before);
    onPresetMutate(draft);
  }

  function mutateContinuous(beforeSnap, fn) {
    const draft = clonePreset(getPreset());
    fn(draft);
    onPresetMutate(draft, { liveOnly: true });
  }

  container.innerHTML = `
    <div class="insp-head">
      <div class="insp-title-row">
        <strong>Painterly Studio 2.0</strong>
        <div class="insp-hist-btns">
          <button id="btnUndo" title="Undo (Ctrl+Z)" disabled>↶</button>
          <button id="btnRedo" title="Redo (Ctrl+Y)" disabled>↷</button>
          <button id="btnResetAll" title="รีเซ็ตค่า Preset ปัจจุบัน">↺ Reset</button>
        </div>
      </div>
      <div class="insp-preset-row">
        <select id="selPreset" aria-label="Visual Preset"></select>
        <button id="btnSavePreset" title="บันทึก Preset ปัจจุบันลงเครื่อง">Save</button>
        <button id="btnApplyGame" class="accent-btn" title="บันทึกและส่ง Preset นี้เข้าเกมจริง (/?renderer=3d)">Apply to Game</button>
      </div>
      <div class="insp-preset-actions">
        <button id="btnNewPreset" title="สร้าง Preset ใหม่">+ New</button>
        <button id="btnDupPreset" title="ทำสำเนา Preset">Dup</button>
        <button id="btnRenPreset" title="เปลี่ยนชื่อ Preset">Rename</button>
        <button id="btnDelPreset" title="ลบ Preset ที่สร้างเอง">Del</button>
        <button id="btnJsonPreset" title="Import / Export JSON">JSON</button>
      </div>
      <div id="presetSaveMsg" class="insp-msg" hidden></div>
    </div>

    <div class="insp-tabs" role="tablist">
      <button data-tab="material">Material</button>
      <button data-tab="shader" class="active">Shader</button>
      <button data-tab="lighting">Light</button>
      <button data-tab="camera">Camera</button>
      <button data-tab="environment">Env</button>
      <button data-tab="post">Post</button>
    </div>

    <div id="inspBody" class="insp-body"></div>

    <div id="jsonModal" class="json-modal" hidden>
      <div class="json-head">
        <strong>Preset JSON (Import / Export)</strong>
        <button id="btnCloseJson">✕</button>
      </div>
      <textarea id="txtPresetJson" spellcheck="false"></textarea>
      <div class="json-foot">
        <button id="btnCopyJson">Copy JSON</button>
        <button id="btnImportJson" class="accent-btn">Import &amp; Apply</button>
      </div>
      <div id="jsonErr" class="insp-err" hidden></div>
    </div>
  `;

  const selPreset = container.querySelector('#selPreset');
  const inspBody = container.querySelector('#inspBody');
  const btnUndo = container.querySelector('#btnUndo');
  const btnRedo = container.querySelector('#btnRedo');
  const btnDelPreset = container.querySelector('#btnDelPreset');
  const saveMsg = container.querySelector('#presetSaveMsg');
  const jsonModal = container.querySelector('#jsonModal');
  const txtPresetJson = container.querySelector('#txtPresetJson');
  const jsonErr = container.querySelector('#jsonErr');

  function showStatus(msg) {
    saveMsg.textContent = msg;
    saveMsg.hidden = false;
    clearTimeout(showStatus._t);
    showStatus._t = setTimeout(() => { saveMsg.hidden = true; }, 2600);
  }

  function syncHistoryButtons() {
    btnUndo.disabled = undoStack.length === 0;
    btnRedo.disabled = redoStack.length === 0;
  }

  function refreshPresetDropdown() {
    const st = getStore();
    const active = getPreset();
    selPreset.innerHTML = '';
    const orderedIds = [
      ...BUILTIN_PRESET_ORDER.filter((id) => st.presets[id]),
      ...Object.keys(st.presets).filter((id) => !BUILTIN_PRESET_ORDER.includes(id))
    ];
    for (const id of orderedIds) {
      const p = st.presets[id];
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.builtIn ? p.name : `★ ${p.name}`;
      selPreset.appendChild(opt);
    }
    if (st.presets[active.id]) selPreset.value = active.id;
    btnDelPreset.disabled = !!active.builtIn;
  }

  // Control builders
  function makeSectionResetBtn(sectionKey) {
    const row = document.createElement('div');
    row.className = 'sec-head';
    const span = document.createElement('span');
    span.textContent = sectionKey.toUpperCase();
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mini-btn';
    btn.textContent = 'Reset Section';
    btn.onclick = () => {
      mutate((draft) => {
        const reset = resetPresetSection(draft, sectionKey);
        draft[sectionKey] = reset[sectionKey];
      });
      renderTabBody();
    };
    row.append(span, btn);
    return row;
  }

  function addSlider(parent, { label, path, min, max, step, tip, getVal, setVal }) {
    const preset = getPreset();
    const val = getVal ? getVal(preset) : (getPath(preset, path) ?? min);
    const wrap = document.createElement('div');
    wrap.className = 'ctrl-row';
    if (tip) wrap.title = tip;

    const top = document.createElement('div');
    top.className = 'ctrl-top';
    const lbl = document.createElement('label');
    lbl.textContent = label;
    const num = document.createElement('input');
    num.type = 'number';
    num.min = min;
    num.max = max;
    num.step = step;
    num.value = Number(val).toFixed(step >= 1 ? 0 : step >= 0.1 ? 1 : 2);
    top.append(lbl, num);

    const range = document.createElement('input');
    range.type = 'range';
    range.min = min;
    range.max = max;
    range.step = step;
    range.value = val;

    let dragStartSnap = null;
    range.addEventListener('pointerdown', () => {
      dragStartSnap = clonePreset(getPreset());
    });
    range.addEventListener('input', () => {
      const v = Number(range.value);
      num.value = v.toFixed(step >= 1 ? 0 : step >= 0.1 ? 1 : 2);
      mutateContinuous(dragStartSnap, (d) => {
        if (setVal) setVal(d, v);
        else setPath(d, path, v);
      });
    });
    range.addEventListener('change', () => {
      if (dragStartSnap) {
        pushUndo(dragStartSnap);
        dragStartSnap = null;
      }
      onPresetMutate(getPreset());
    });
    num.addEventListener('change', () => {
      const v = Math.max(min, Math.min(max, Number(num.value) || 0));
      range.value = v;
      num.value = v.toFixed(step >= 1 ? 0 : step >= 0.1 ? 1 : 2);
      mutate((d) => {
        if (setVal) setVal(d, v);
        else setPath(d, path, v);
      });
    });

    wrap.append(top, range);
    parent.appendChild(wrap);
  }

  function addColor(parent, { label, path, tip, getVal, setVal }) {
    const preset = getPreset();
    const val = getVal ? getVal(preset) : (getPath(preset, path) || '#ffffff');
    const wrap = document.createElement('div');
    wrap.className = 'ctrl-inline';
    if (tip) wrap.title = tip;
    const lbl = document.createElement('label');
    lbl.textContent = label;
    const inp = document.createElement('input');
    inp.type = 'color';
    inp.value = val;
    let snap = null;
    inp.addEventListener('pointerdown', () => { snap = clonePreset(getPreset()); });
    inp.addEventListener('input', () => {
      mutateContinuous(snap, (d) => {
        if (setVal) setVal(d, inp.value);
        else setPath(d, path, inp.value);
      });
    });
    inp.addEventListener('change', () => {
      if (snap) { pushUndo(snap); snap = null; }
      onPresetMutate(getPreset());
    });
    wrap.append(lbl, inp);
    parent.appendChild(wrap);
  }

  function addSelect(parent, { label, path, options, tip, getVal, setVal, onChange }) {
    const preset = getPreset();
    const val = getVal ? getVal(preset) : getPath(preset, path);
    const wrap = document.createElement('div');
    wrap.className = 'ctrl-inline';
    if (tip) wrap.title = tip;
    const lbl = document.createElement('label');
    lbl.textContent = label;
    const sel = document.createElement('select');
    for (const o of options) {
      const opt = document.createElement('option');
      opt.value = o.value;
      opt.textContent = o.label;
      sel.appendChild(opt);
    }
    sel.value = val;
    sel.onchange = () => {
      if (onChange) {
        onChange(sel.value);
      } else {
        mutate((d) => {
          if (setVal) setVal(d, sel.value);
          else setPath(d, path, sel.value);
        });
      }
    };
    wrap.append(lbl, sel);
    parent.appendChild(wrap);
  }

  function addToggle(parent, { label, path, tip, getVal, setVal }) {
    const preset = getPreset();
    const val = !!(getVal ? getVal(preset) : getPath(preset, path));
    const wrap = document.createElement('label');
    wrap.className = 'ctrl-toggle';
    if (tip) wrap.title = tip;
    const chk = document.createElement('input');
    chk.type = 'checkbox';
    chk.checked = val;
    chk.onchange = () => {
      mutate((d) => {
        if (setVal) setVal(d, chk.checked);
        else setPath(d, path, chk.checked);
      });
    };
    const txt = document.createElement('span');
    txt.textContent = label;
    wrap.append(chk, txt);
    parent.appendChild(wrap);
  }

  function makeAdvancedGroup(parent, title = 'Advanced Controls') {
    const det = document.createElement('details');
    det.className = 'adv-group';
    const sum = document.createElement('summary');
    sum.textContent = title;
    det.appendChild(sum);
    parent.appendChild(det);
    return det;
  }

  function renderMaterialTab() {
    inspBody.appendChild(makeSectionResetBtn('material'));
    const mats = getAvailableMaterials ? getAvailableMaterials() : [];
    const matOptions = [
      { value: '__ALL__', label: 'All Materials (Global)' },
      ...mats.map((m) => ({ value: m.name, label: `${m.name} (${m.role})` }))
    ];
    addSelect(inspBody, {
      label: 'Target Surface',
      options: matOptions,
      getVal: () => selectedMaterialName,
      onChange: (val) => {
        selectedMaterialName = val;
        renderTabBody();
      },
      tip: 'เลือกปรับทั้งตัวละครหรือแยกเฉพาะวัสดุ (เกราะ/ดาบ/โล่/ผ้าคลุม/ผิว)'
    });

    const isGlobal = selectedMaterialName === '__ALL__';
    const ensureOverride = (d) => {
      if (!d.material.overrides) d.material.overrides = {};
      if (!d.material.overrides[selectedMaterialName]) {
        d.material.overrides[selectedMaterialName] = {
          tint: d.material.tint,
          roughness: d.material.roughness,
          metallic: d.material.metallic,
          specularIntensity: d.material.specularIntensity,
          paintedAoIntensity: d.material.paintedAoIntensity,
          textureIntensity: d.material.textureIntensity,
          filtering: d.material.filtering
        };
      }
      return d.material.overrides[selectedMaterialName];
    };
    const readMat = (d, key) => (isGlobal ? d.material[key] : (d.material.overrides?.[selectedMaterialName]?.[key] ?? d.material[key]));
    const writeMat = (d, key, val) => {
      if (isGlobal) d.material[key] = val;
      else ensureOverride(d)[key] = val;
    };

    addColor(inspBody, {
      label: 'Material Tint',
      getVal: (d) => readMat(d, 'tint') || '#ffffff',
      setVal: (d, v) => writeMat(d, 'tint', v),
      tip: 'โทนสีเคลือบวัสดุ (ไม่ทำลายเทกซ์เจอร์เดิม)'
    });
    addSlider(inspBody, {
      label: 'Texture Intensity', min: 0.4, max: 1.6, step: 0.02,
      getVal: (d) => readMat(d, 'textureIntensity') ?? 1.0,
      setVal: (d, v) => writeMat(d, 'textureIntensity', v),
      tip: 'ความคมชัดและความเปรียบต่างของเทกซ์เจอร์ฐาน'
    });
    addSlider(inspBody, {
      label: 'Roughness', min: 0.15, max: 1.0, step: 0.02,
      getVal: (d) => readMat(d, 'roughness') ?? 0.78,
      setVal: (d, v) => writeMat(d, 'roughness', v),
      tip: 'ความด้านแบบสีน้ำ/กูอาช (ค่ายิ่งสูงยิ่งลดความเงาพลาสติก)'
    });
    addSlider(inspBody, {
      label: 'Metallic', min: 0.0, max: 0.85, step: 0.02,
      getVal: (d) => readMat(d, 'metallic') ?? 0.04,
      setVal: (d, v) => writeMat(d, 'metallic', v),
      tip: 'ความเป็นโลหะของวัสดุ (ควรคุมให้ต่ำสำหรับสไตล์ภาพวาด ToS)'
    });
    addSlider(inspBody, {
      label: 'Specular Intensity', min: 0.0, max: 1.2, step: 0.02,
      getVal: (d) => readMat(d, 'specularIntensity') ?? 0.28,
      setVal: (d, v) => writeMat(d, 'specularIntensity', v),
      tip: 'ความแรงของแสงสะท้อนบนผิว'
    });
    addSlider(inspBody, {
      label: 'Painted AO Intensity', min: 0.0, max: 1.0, step: 0.02,
      getVal: (d) => readMat(d, 'paintedAoIntensity') ?? 0.42,
      setVal: (d, v) => writeMat(d, 'paintedAoIntensity', v),
      tip: 'น้ำหนักเงาซอกพับแบบระบายสี'
    });
    addSelect(inspBody, {
      label: 'Texture Filtering',
      options: [
        { value: 'linear_mip', label: 'Trilinear + Mipmap (Smooth)' },
        { value: 'linear', label: 'Bilinear (Crisp)' },
        { value: 'nearest', label: 'Nearest (Pixelated)' }
      ],
      getVal: (d) => readMat(d, 'filtering') || 'linear_mip',
      setVal: (d, v) => writeMat(d, 'filtering', v),
      tip: 'โหมดการกรองพิกเซลของเทกซ์เจอร์'
    });

    if (!isGlobal) {
      const btnClear = document.createElement('button');
      btnClear.className = 'mini-btn full-btn';
      btnClear.textContent = `Reset Override for ${selectedMaterialName}`;
      btnClear.onclick = () => {
        mutate((d) => { if (d.material.overrides) delete d.material.overrides[selectedMaterialName]; });
        renderTabBody();
      };
      inspBody.appendChild(btnClear);
    }

    const adv = makeAdvancedGroup(inspBody, 'Albedo Tone & Surface Separation');
    addSlider(adv, { label: 'Albedo Shadow Lift', path: 'material.albedoLift', min: 0.0, max: 0.65, step: 0.01, tip: 'ยกเงามืดในเทกซ์เจอร์ที่มืดทึบโดยไม่ฟอกขาวไฮไลต์' });
    addSlider(adv, { label: 'Albedo Warmth', path: 'material.albedoWarmth', min: -0.35, max: 0.45, step: 0.01, tip: 'ปรับสมดุลอุ่น-เย็นของสีเทกซ์เจอร์ฐาน' });
    addSlider(adv, { label: 'Albedo Desaturation', path: 'material.albedoDesat', min: 0.0, max: 0.60, step: 0.01, tip: 'ลดความฉูดฉาดของสีดิบให้กลมกลืนสไตล์หนังสือนิทาน' });
    addSlider(adv, { label: 'Surface Separation', path: 'material.surfaceSeparation', min: 0.0, max: 1.0, step: 0.02, tip: 'แยกค่าความเงา-ด้านระหว่างเกราะ โลหะ ผ้าคลุม และผิวหนัง' });
  }

  function renderShaderTab() {
    inspBody.appendChild(makeSectionResetBtn('shader'));
    addSelect(inspBody, {
      label: 'Shader Mode',
      path: 'shader.mode',
      options: [
        { value: 'painterly', label: 'Painterly ToS (Upgraded)' },
        { value: 'original', label: 'Original Material Fallback' }
      ],
      tip: 'สลับระหว่างเชดเดอร์ภาพวาดสีน้ำกับวัสดุเดิมของเกมทันที'
    });
    addSlider(inspBody, { label: 'Soft Shading', path: 'shader.softShading', min: 0.0, max: 1.0, step: 0.02, tip: 'ความนุ่มนวลของการไล่โทนแสงและเงาแบบสีน้ำ' });
    addSlider(inspBody, { label: 'Diffuse Response', path: 'shader.diffuseResponse', min: 0.4, max: 1.4, step: 0.02, tip: 'ระดับความสว่างจากการรับแสงหลักของพื้นผิว' });
    addSlider(inspBody, { label: 'Shadow Softness', path: 'shader.shadowSoftness', min: 0.0, max: 1.0, step: 0.02, tip: 'ความกว้างและความฟุ้งของรอยต่อระหว่างแสงกับเงา' });
    addColor(inspBody, { label: 'Shadow Tint', path: 'shader.shadowTint', tip: 'สีของเงาตกกระทบ (แนะนำโทนม่วงลาเวนเดอร์/ฟ้าเย็น)' });
    addColor(inspBody, { label: 'Highlight Tint', path: 'shader.highlightTint', tip: 'สีโทนอุ่นของส่วนรับแสงแดด' });
    addSlider(inspBody, { label: 'AO Intensity', path: 'shader.aoIntensity', min: 0.0, max: 1.0, step: 0.02, tip: 'ความเข้มเงาซอกลึกบนตัวละคร' });
    addSlider(inspBody, { label: 'Rim Light Intensity', path: 'shader.rimIntensity', min: 0.0, max: 0.85, step: 0.02, tip: 'แสงขอบช่วยให้ซิลูเอตตัวละครเด่นชัดในระยะเกมจริง' });
    addColor(inspBody, { label: 'Rim Color', path: 'shader.rimColor', tip: 'สีของแสงขอบตัวละคร' });
    addSlider(inspBody, { label: 'Painterly Brush Grain', path: 'shader.painterlyGrain', min: 0.0, max: 1.0, step: 0.02, tip: 'ลายฝีแปรงกูอาชบนพื้นผิวตัวละคร' });
    addSlider(inspBody, { label: 'Color Variation', path: 'shader.colorVariation', min: 0.0, max: 0.6, step: 0.02, tip: 'การไล่เฉดสีอุ่น-เย็นเฉพาะจุดแบบงานวาดมือ' });

    const adv = makeAdvancedGroup(inspBody, 'Outline, Ramp & Proportions');
    addSlider(adv, { label: 'Rim Power', path: 'shader.rimPower', min: 1.2, max: 6.0, step: 0.1, tip: 'ความแคบของขอบแสง Rim' });
    addSlider(adv, { label: 'Outline Width (px)', path: 'shader.outlineWidth', min: 0.0, max: 2.5, step: 0.05, tip: 'ความหนาเส้นซิลูเอตภายนอก (แนะนำ 0.5 - 0.9 px)' });
    addSlider(adv, { label: 'Outline Opacity', path: 'shader.outlineOpacity', min: 0.0, max: 1.0, step: 0.02, tip: 'ความเข้มเส้นขอบซีเปีย' });
    addColor(adv, { label: 'Outline Color', path: 'shader.outlineColor', tip: 'สีเส้นขอบตัวละคร (ควรใช้สีน้ำตาลเข้มแทนดำสนิท)' });
    addToggle(adv, { label: 'Enable Soft Shading Ramp', path: 'shader.useRamp', tip: 'เปิดใช้แถบไล่ระดับแสงแบบขั้นนุ่ม' });
    addSlider(adv, { label: 'Ramp Steps', path: 'shader.rampSteps', min: 2, max: 10, step: 1, tip: 'จำนวนขั้นของแถบไล่ระดับแสง' });
    addSlider(adv, { label: 'Knight Head Scale', path: 'characterOverrides.knight.headBoost', min: 0.95, max: 1.25, step: 0.01, tip: 'ขยายสัดส่วนศีรษะอัศวินเล็กน้อยเพื่ออ่านท่าชัดขึ้น' });
  }

  function renderLightingTab() {
    inspBody.appendChild(makeSectionResetBtn('lighting'));
    addSelect(inspBody, {
      label: 'Time of Day',
      path: 'lighting.timeOfDay',
      options: [
        ...Object.values(TIME_OF_DAY_PRESETS).map((t) => ({ value: t.id, label: t.label })),
        { value: 'custom', label: 'Custom' }
      ],
      onChange: (tod) => {
        const tpl = TIME_OF_DAY_PRESETS[tod];
        mutate((d) => {
          d.lighting.timeOfDay = tod;
          if (tpl) Object.assign(d.lighting, tpl);
        });
        renderTabBody();
      },
      tip: 'เลือกชุดแสงตามช่วงเวลาแบบทันที'
    });
    addSlider(inspBody, { label: 'Sun Azimuth (°)', path: 'lighting.sunAzimuth', min: 0, max: 360, step: 1, tip: 'ทิศทางแสงอาทิตย์รอบสนาม' });
    addSlider(inspBody, { label: 'Sun Elevation (°)', path: 'lighting.sunElevation', min: 10, max: 85, step: 1, tip: 'มุมสูงของดวงอาทิตย์' });
    addSlider(inspBody, { label: 'Sun Intensity', path: 'lighting.sunIntensity', min: 0.2, max: 3.0, step: 0.04, tip: 'ความสว่างของแสงหลัก' });
    addColor(inspBody, { label: 'Sun Color', path: 'lighting.sunColor', tip: 'สีของแสงอาทิตย์' });
    addSlider(inspBody, { label: 'Ambient Intensity', path: 'lighting.ambientIntensity', min: 0.0, max: 1.0, step: 0.02, tip: 'ความสว่างแสงบรรยากาศโดยรวม' });
    addColor(inspBody, { label: 'Ambient Color', path: 'lighting.ambientColor', tip: 'สีแสงบรรยากาศในส่วนเงา' });
    addSlider(inspBody, { label: 'Hemisphere Intensity', path: 'lighting.hemiIntensity', min: 0.2, max: 2.0, step: 0.02, tip: 'ความสว่างแสงฟ้ากับแสงสะท้อนพื้น' });
    addColor(inspBody, { label: 'Hemi Sky Color', path: 'lighting.hemiSkyColor', tip: 'สีแสงจากท้องฟ้า' });
    addColor(inspBody, { label: 'Hemi Ground Color', path: 'lighting.hemiGroundColor', tip: 'สีแสงสะท้อนจากพื้นด้านล่าง' });

    const adv = makeAdvancedGroup(inspBody, 'Ground Bounce, Shadows & IBL');
    addSlider(adv, { label: 'Ground Bounce Intensity', path: 'lighting.bounceIntensity', min: 0.0, max: 1.0, step: 0.02, tip: 'แสงสะท้อนอุ่นจากพื้นดินเข้าสู่ใต้คางและชุด' });
    addColor(adv, { label: 'Ground Bounce Color', path: 'lighting.bounceColor', tip: 'สีแสงสะท้อนจากพื้น' });
    addSlider(adv, { label: 'Contact Shadow Strength', path: 'lighting.contactShadowStrength', min: 0.0, max: 1.0, step: 0.02, tip: 'ความเข้มเงาวงกลมใต้เท้าตัวละคร' });
    addSlider(adv, { label: 'Contact Shadow Scale', path: 'lighting.contactShadowScale', min: 0.6, max: 1.8, step: 0.02, tip: 'ขนาดเงาใต้เท้า' });
    addColor(adv, { label: 'Contact Shadow Color', path: 'lighting.contactShadowColor', tip: 'สีเงาใต้เท้า' });
    addSlider(adv, { label: 'Shadow Softness', path: 'lighting.shadowSoftness', min: 0.5, max: 5.0, step: 0.1, tip: 'ความฟุ้งของขอบเงาบนพื้น' });
    addSlider(adv, { label: 'Env IBL Intensity', path: 'lighting.envIntensity', min: 0.0, max: 1.2, step: 0.02, tip: 'ความแรงของแสงสะท้อนสิ่งแวดล้อม (ต่ำ = ไม่เป็นพลาสติก)' });
  }

  function renderCameraTab() {
    inspBody.appendChild(makeSectionResetBtn('camera'));
    addSelect(inspBody, {
      label: 'Projection',
      path: 'camera.projection',
      options: [
        { value: 'perspective', label: 'Perspective (22° Diorama)' },
        { value: 'orthographic', label: 'Orthographic (2.5D Isometric)' }
      ],
      tip: 'สลับกล้อง Perspective กับ Orthographic เพื่อเทียบสัดส่วนภาพ'
    });
    const quickRow = document.createElement('div');
    quickRow.className = 'quick-grid';
    for (const [lbl, action] of [
      ['Gameplay (41)', () => onCameraAction('preset_dist', 41)],
      ['Mid (24)', () => onCameraAction('preset_dist', 24)],
      ['Close-Up (12)', () => onCameraAction('preset_dist', 12)],
      ['Reset Orbit', () => onCameraAction('reset_orbit')]
    ]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = lbl;
      b.onclick = action;
      quickRow.appendChild(b);
    }
    inspBody.appendChild(quickRow);

    addSlider(inspBody, { label: 'Camera Distance', path: 'camera.distance', min: 6, max: 65, step: 0.5, tip: 'ระยะกล้อง (41 = ระยะเกมจริง)' });
    addSlider(inspBody, { label: 'Elevation (°)', path: 'camera.elevation', min: 10, max: 75, step: 0.5, tip: 'มุมก้มของกล้อง (ค่ามาตรฐาน ~35.5°)' });
    addSlider(inspBody, { label: 'Azimuth (°)', path: 'camera.azimuth', min: -180, max: 180, step: 1, tip: 'มุมหมุนรอบฉาก (45° = มุมไอโซเมตริกมาตรฐาน)' });
    addSlider(inspBody, { label: 'FOV (°)', path: 'camera.fov', min: 14, max: 50, step: 0.5, tip: 'มุมกว้างเลนส์ในโหมด Perspective' });
    addSlider(inspBody, { label: 'Ortho Zoom', path: 'camera.orthoZoom', min: 0.4, max: 2.5, step: 0.05, tip: 'ระดับการซูมในโหมด Orthographic' });
    addSlider(inspBody, { label: 'Framing Y Offset', path: 'camera.targetOffsetY', min: -0.5, max: 2.0, step: 0.05, tip: 'ระดับความสูงจุดโฟกัสของกล้อง' });
    addSlider(inspBody, { label: 'Follow Smoothing', path: 'camera.followSmoothing', min: 1.0, max: 15.0, step: 0.5, tip: 'ความนุ่มนวลในการติดตามตัวละครขณะเคลื่อนที่' });
  }

  function renderEnvironmentTab() {
    inspBody.appendChild(makeSectionResetBtn('environment'));
    addSelect(inspBody, {
      label: 'Active Map',
      options: [
        { value: 'golden_glade', label: 'Golden Glade (Golden Scene)' },
        { value: 'sky_temple', label: 'Sky Temple (Courtyard)' },
        { value: 'mossgate_ruins', label: 'Mossgate Ruins' }
      ],
      getVal: () => host.getCurrentMapId(),
      onChange: (mapId) => onSwitchStage(mapId),
      tip: 'สลับฉากที่กำลังแสดงใน Lab'
    });
    addColor(inspBody, { label: 'Ground Tint', path: 'environment.groundTint', tip: 'ปรับโทนสีพื้นสนาม' });
    addColor(inspBody, { label: 'Grass Base Color', path: 'environment.terrainColorA', tip: 'สีโคนหญ้าใน Golden Glade' });
    addColor(inspBody, { label: 'Grass Tip Color', path: 'environment.terrainColorB', tip: 'สีปลายหญ้าที่รับแดด' });
    addColor(inspBody, { label: 'Prop Tint', path: 'environment.propTint', tip: 'โทนสีต้นไม้ โขดหิน และซุ้มประตู' });
    addSlider(inspBody, { label: 'Grass & Flower Density', path: 'environment.grassDensity', min: 0.0, max: 1.5, step: 0.05, tip: 'ความหนาแน่นของกอหญ้าและดอกไม้' });
    addToggle(inspBody, { label: 'Show Environment Props', path: 'environment.propsVisible', tip: 'เปิด/ซ่อนต้นไม้ หิน หญ้า และซุ้มประตู' });
    addColor(inspBody, { label: 'Fog Color', path: 'environment.fogColor', tip: 'สีหมอกบรรยากาศระยะไกล' });
    addSlider(inspBody, { label: 'Fog Density', path: 'environment.fogDensity', min: 0.0, max: 1.5, step: 0.02, tip: 'ระยะเริ่มเกิดหมอกบรรยากาศ' });
    addSlider(inspBody, { label: 'Atmospheric Depth', path: 'environment.atmosphericDepth', min: 0.0, max: 1.5, step: 0.02, tip: 'ความลึกของชั้นหมอกด้านหลังฉาก' });
    addSlider(inspBody, { label: 'Wind Intensity', path: 'environment.windIntensity', min: 0.0, max: 2.5, step: 0.05, tip: 'แรงลมที่พัดยอดไม้ หญ้า และโคมไฟ' });
    addSlider(inspBody, { label: 'Ambient Particles', path: 'environment.ambientParticles', min: 0.0, max: 2.0, step: 0.05, tip: 'ปริมาณละอองแสงและเกสรลอยในอากาศ' });
  }

  function renderPostTab() {
    inspBody.appendChild(makeSectionResetBtn('post'));
    addToggle(inspBody, { label: 'Enable Post-Processing Stack', path: 'post.enabled', tip: 'เปิด/ปิด Post-Processing (Color Grade, Bloom, FXAA)' });
    addSlider(inspBody, { label: 'Exposure', path: 'post.exposure', min: 0.6, max: 1.5, step: 0.02, tip: 'ค่าการรับแสงรวมของภาพ' });
    addSlider(inspBody, { label: 'Contrast', path: 'post.contrast', min: 0.75, max: 1.35, step: 0.01, tip: 'ความเปรียบต่างของแสง-เงา' });
    addSlider(inspBody, { label: 'Saturation', path: 'post.saturation', min: 0.5, max: 1.4, step: 0.01, tip: 'ความอิ่มตัวของสีภาพรวม' });
    addSlider(inspBody, { label: 'Color Temperature', path: 'post.temperature', min: -0.5, max: 0.5, step: 0.02, tip: 'ปรับความอุ่น/เย็นของทั้งเฟรม' });
    addSlider(inspBody, { label: 'Green / Magenta Tint', path: 'post.tint', min: -0.4, max: 0.4, step: 0.02, tip: 'ชดเชยโทนเขียว-ม่วง' });
    addSlider(inspBody, { label: 'Depth-Aware AO', path: 'post.aoStrength', min: 0.0, max: 0.6, step: 0.02, tip: 'เงาซอกขอบจากบัฟเฟอร์ความลึกเพื่อเพิ่มมิติ' });
    addSlider(inspBody, { label: 'Bloom Strength', path: 'post.bloomStrength', min: 0.0, max: 0.5, step: 0.01, tip: 'แสงฟุ้งนุ่มเฉพาะจุดสว่างจัด' });
    addSlider(inspBody, { label: 'Bloom Threshold', path: 'post.bloomThreshold', min: 0.5, max: 1.2, step: 0.02, tip: 'ขีดจำกัดความสว่างก่อนเกิด Bloom' });
    addSlider(inspBody, { label: 'Vignette', path: 'post.vignette', min: 0.0, max: 0.6, step: 0.02, tip: 'กรอบเงาจางรอบขอบจอแบบหนังสือนิทาน' });
    addToggle(inspBody, { label: 'FXAA Anti-Aliasing', path: 'post.antialias', tip: 'ลบรอยหยักขอบภาพ' });

    const adv = makeAdvancedGroup(inspBody, 'Color Grading & Sprite R&D Experiment');
    addColor(adv, { label: 'Shadow Lift Tint', path: 'post.gradeLift', tip: 'ย้อมสีส่วนมืดของภาพ' });
    addColor(adv, { label: 'Highlight Gain Tint', path: 'post.gradeGain', tip: 'ย้อมสีส่วนสว่างของภาพ' });

    const spriteWrap = document.createElement('div');
    spriteWrap.className = 'sprite-eval-box';
    const chkLabel = document.createElement('label');
    chkLabel.className = 'ctrl-toggle';
    const chk = document.createElement('input');
    chk.type = 'checkbox';
    chk.id = 'chkSpriteEval';
    chk.onchange = () => onSpriteEvalToggle?.(chk.checked);
    const sp = document.createElement('span');
    sp.textContent = '3D vs Baked 2D Sprite Benchmark';
    chkLabel.append(chk, sp);
    const info = document.createElement('p');
    info.id = 'spriteEvalInfo';
    info.className = 'muted-note';
    info.textContent = 'แสดงสไปรต์ 2D ที่เบกจาก Knight 3D ไว้ข้างตัวจริงเพื่อเทียบความคมและข้อจำกัดด้านมุมหมุน/แสง';
    spriteWrap.append(chkLabel, info);
    adv.appendChild(spriteWrap);
  }

  function renderTabBody() {
    inspBody.innerHTML = '';
    for (const btn of container.querySelectorAll('.insp-tabs button')) {
      btn.classList.toggle('active', btn.dataset.tab === activeTab);
    }
    if (activeTab === 'material') renderMaterialTab();
    else if (activeTab === 'shader') renderShaderTab();
    else if (activeTab === 'lighting') renderLightingTab();
    else if (activeTab === 'camera') renderCameraTab();
    else if (activeTab === 'environment') renderEnvironmentTab();
    else if (activeTab === 'post') renderPostTab();
  }

  // Tab & button wiring
  for (const btn of container.querySelectorAll('.insp-tabs button')) {
    btn.onclick = () => {
      activeTab = btn.dataset.tab;
      renderTabBody();
    };
  }

  selPreset.onchange = () => {
    const id = selPreset.value;
    const st = getStore();
    if (st.presets[id]) {
      pushUndo(getPreset());
      onPresetMutate(clonePreset(st.presets[id]), { switchId: id, skipUndo: true });
      refreshPresetDropdown();
      renderTabBody();
    }
  };

  btnUndo.onclick = undo;
  btnRedo.onclick = redo;
  container.querySelector('#btnResetAll').onclick = () => {
    mutate((d) => resetPresetSection(d, 'all'));
    renderTabBody();
    showStatus('รีเซ็ต Preset เป็นค่าเริ่มต้นแล้ว');
  };

  container.querySelector('#btnSavePreset').onclick = () => {
    const saved = savePresetToStore(getPreset(), getStore(), true);
    onStoreChange(saved.store);
    refreshPresetDropdown();
    showStatus(`บันทึก "${saved.preset.name}" ลงเครื่องแล้ว`);
  };

  container.querySelector('#btnApplyGame').onclick = async () => {
    const prevId = getPreset().id;
    const res = await publishPresetToServer(getPreset(), getStore());
    onStoreChange(res.store);
    if (res.preset && res.preset.id !== prevId) {
      onPresetMutate(res.preset, { switchId: res.preset.id, skipUndo: true });
    }
    refreshPresetDropdown();
    showStatus(res.ok ? `ส่ง "${res.preset.name}" เข้าเกมจริงเรียบร้อย!` : 'บันทึก LocalStorage แล้ว (Server ไม่ตอบสนอง)');
  };

  container.querySelector('#btnNewPreset').onclick = () => {
    const name = prompt('ตั้งชื่อ Preset ใหม่:', `${getPreset().name} Custom`);
    if (!name) return;
    const res = createCustomPreset(name, getPreset(), getStore());
    onStoreChange(res.store);
    onPresetMutate(res.preset, { switchId: res.preset.id, skipUndo: true });
    refreshPresetDropdown();
    renderTabBody();
    showStatus(`สร้าง "${res.preset.name}" แล้ว`);
  };

  container.querySelector('#btnDupPreset').onclick = () => {
    const res = duplicatePreset(getPreset().id, null, getStore());
    if (!res) return;
    onStoreChange(res.store);
    onPresetMutate(res.preset, { switchId: res.preset.id, skipUndo: true });
    refreshPresetDropdown();
    renderTabBody();
    showStatus(`ทำสำเนา "${res.preset.name}" แล้ว`);
  };

  container.querySelector('#btnRenPreset').onclick = () => {
    const cur = getPreset();
    const next = prompt('เปลี่ยนชื่อ Preset:', cur.name);
    if (!next) return;
    const res = renameCustomPreset(cur.id, next, getStore());
    if (res.ok) {
      onStoreChange(res.store);
      onPresetMutate(res.preset, { skipUndo: true });
      refreshPresetDropdown();
      showStatus(`เปลี่ยนชื่อเป็น "${res.preset.name}" แล้ว`);
    }
  };

  btnDelPreset.onclick = () => {
    const cur = getPreset();
    if (cur.builtIn) return;
    const res = deleteCustomPreset(cur.id, getStore());
    if (res.ok) {
      onStoreChange(res.store);
      const next = clonePreset(res.store.presets[res.store.activeId]);
      onPresetMutate(next, { switchId: next.id, skipUndo: true });
      refreshPresetDropdown();
      renderTabBody();
      showStatus('ลบ Preset แล้ว');
    }
  };

  container.querySelector('#btnJsonPreset').onclick = () => {
    txtPresetJson.value = exportPresetJson(getPreset());
    jsonErr.hidden = true;
    jsonModal.hidden = false;
  };
  container.querySelector('#btnCloseJson').onclick = () => { jsonModal.hidden = true; };
  container.querySelector('#btnCopyJson').onclick = () => {
    navigator.clipboard?.writeText(txtPresetJson.value);
    showStatus('คัดลอก JSON แล้ว');
  };
  container.querySelector('#btnImportJson').onclick = () => {
    const check = importPresetJson(txtPresetJson.value);
    if (!check.ok) {
      jsonErr.textContent = check.errors.join(' | ');
      jsonErr.hidden = false;
      return;
    }
    jsonErr.hidden = true;
    const saved = savePresetToStore(check.preset, getStore(), true);
    onStoreChange(saved.store);
    onPresetMutate(saved.preset, { switchId: saved.preset.id });
    refreshPresetDropdown();
    renderTabBody();
    jsonModal.hidden = true;
    showStatus(`นำเข้า "${saved.preset.name}" สำเร็จ`);
  };

  refreshPresetDropdown();
  renderTabBody();

  return {
    undo,
    redo,
    refresh: () => {
      refreshPresetDropdown();
      renderTabBody();
      syncHistoryButtons();
    },
    setTab: (tab) => {
      activeTab = tab;
      renderTabBody();
    }
  };
}
