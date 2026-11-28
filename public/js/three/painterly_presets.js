// ============================================================================
// Shared Painterly Art Pipeline Presets, Schema & Persistence
// Consumed identically by both the live ThreeRenderer and Art & Combat Lab 2.0.
// Browser-and-Node safe (guards window, document, localStorage, fetch).
// ============================================================================

export const PAINTERLY_SCHEMA_VERSION = 'figther-ai.painterly-preset.v1';
export const DEFAULT_PRESET_ID = 'painterly_fantasy';

export const STORAGE_KEYS = Object.freeze({
  presets: 'figther_ai.painterly.presets.v1',
  activeId: 'figther_ai.painterly.active.v1'
});

export const TIME_OF_DAY_PRESETS = Object.freeze({
  morning: {
    id: 'morning',
    label: 'Morning Dew',
    sunAzimuth: 132,
    sunElevation: 42,
    sunColor: '#fff3d6',
    sunIntensity: 1.52,
    ambientColor: '#dce8f5',
    ambientIntensity: 0.28,
    hemiSkyColor: '#f5f0e2',
    hemiGroundColor: '#8ba4a8',
    hemiIntensity: 1.05,
    bounceColor: '#e2d2b5',
    bounceIntensity: 0.36
  },
  noon: {
    id: 'noon',
    label: 'Sunlit Midday',
    sunAzimuth: 155,
    sunElevation: 58,
    sunColor: '#fff5e2',
    sunIntensity: 1.65,
    ambientColor: '#dfe9f4',
    ambientIntensity: 0.24,
    hemiSkyColor: '#faf4e6',
    hemiGroundColor: '#90a6a8',
    hemiIntensity: 1.12,
    bounceColor: '#e4d5b7',
    bounceIntensity: 0.32
  },
  golden: {
    id: 'golden',
    label: 'Golden Storybook',
    sunAzimuth: 118,
    sunElevation: 28,
    sunColor: '#ffdda1',
    sunIntensity: 1.62,
    ambientColor: '#cbbfe0',
    ambientIntensity: 0.30,
    hemiSkyColor: '#ffe7c4',
    hemiGroundColor: '#7f728f',
    hemiIntensity: 0.96,
    bounceColor: '#e5b57c',
    bounceIntensity: 0.48
  },
  dusk: {
    id: 'dusk',
    label: 'Lavender Dusk',
    sunAzimuth: 105,
    sunElevation: 22,
    sunColor: '#ffc89b',
    sunIntensity: 1.38,
    ambientColor: '#a8a6d1',
    ambientIntensity: 0.34,
    hemiSkyColor: '#e8d0dc',
    hemiGroundColor: '#665c80',
    hemiIntensity: 0.92,
    bounceColor: '#c9927a',
    bounceIntensity: 0.40
  },
  woodland: {
    id: 'woodland',
    label: 'Woodland Glade',
    sunAzimuth: 138,
    sunElevation: 44,
    sunColor: '#f5eed0',
    sunIntensity: 1.44,
    ambientColor: '#bfd9d2',
    ambientIntensity: 0.32,
    hemiSkyColor: '#eef4dd',
    hemiGroundColor: '#5c7c71',
    hemiIntensity: 1.04,
    bounceColor: '#b9ca94',
    bounceIntensity: 0.42
  }
});

const BASE_TEMPLATE = {
  schema: PAINTERLY_SCHEMA_VERSION,
  version: 1,
  builtIn: false,
  material: {
    textureIntensity: 1.0,
    roughness: 0.78,
    metallic: 0.04,
    specularIntensity: 0.28,
    paintedAoIntensity: 0.42,
    tint: '#ffffff',
    filtering: 'linear_mip',
    albedoLift: 0.24,
    albedoWarmth: 0.08,
    albedoDesat: 0.06,
    surfaceSeparation: 0.85,
    overrides: {}
  },
  shader: {
    mode: 'painterly',
    softShading: 0.72,
    diffuseResponse: 0.88,
    shadowSoftness: 0.68,
    shadowTint: '#75688c',
    highlightTint: '#fff2d8',
    aoIntensity: 0.46,
    rimIntensity: 0.24,
    rimColor: '#ffe7be',
    rimPower: 2.8,
    painterlyGrain: 0.32,
    colorVariation: 0.16,
    outlineWidth: 0.75,
    outlineOpacity: 0.68,
    outlineColor: '#47362d',
    useRamp: false,
    rampSteps: 5
  },
  lighting: {
    timeOfDay: 'morning',
    sunAzimuth: 132,
    sunElevation: 42,
    sunIntensity: 1.56,
    sunColor: '#fff5df',
    ambientIntensity: 0.32,
    ambientColor: '#d2e2f7',
    hemiIntensity: 1.06,
    hemiSkyColor: '#f2f7ff',
    hemiGroundColor: '#7a8ea8',
    bounceIntensity: 0.34,
    bounceColor: '#dfcba8',
    contactShadowStrength: 0.94,
    contactShadowScale: 1.15,
    contactShadowColor: '#5c4b42',
    shadowSoftness: 2.2,
    envIntensity: 0.28
  },
  camera: {
    projection: 'perspective',
    elevation: 35.5,
    azimuth: 45,
    distance: 41,
    orthoZoom: 1.0,
    fov: 22,
    targetOffsetY: 0.35,
    followSmoothing: 4.5
  },
  environment: {
    groundTint: '#ffffff',
    terrainColorA: '#6b9445',
    terrainColorB: '#bfd878',
    propTint: '#fafaf6',
    grassDensity: 1.0,
    propsVisible: true,
    fogColor: '#dfe9ee',
    fogDensity: 0.30,
    atmosphericDepth: 0.44,
    windIntensity: 1.0,
    ambientParticles: 1.0
  },
  post: {
    enabled: true,
    exposure: 1.0,
    contrast: 1.03,
    saturation: 1.03,
    temperature: 0.06,
    tint: 0.01,
    gradeLift: '#040206',
    gradeGain: '#fffcf5',
    aoStrength: 0.24,
    bloomStrength: 0.06,
    bloomThreshold: 0.95,
    bloomRadius: 0.38,
    vignette: 0.14,
    antialias: true
  },
  vfx: {
    recolor: true,
    swordTrail: {
      root: [0.68, 0.48, 0.22],
      mid: [0.95, 0.76, 0.38],
      edge: [1.0, 0.96, 0.86]
    },
    hit: {
      outline: '#3b2316',
      body: '#e57b35',
      accent: '#f2b857',
      hot: '#fff0c8',
      spark: '#f2b857',
      damageText: '#ff8b3d',
      scale: 0.78
    },
    block: {
      shield: '#5b8fd9',
      shieldOpacity: 0.14,
      ring: '#74b9ff',
      spark: '#d6eeff',
      flash: '#9bc9f5',
      text: '#7dd3fc',
      scale: 0.86
    }
  },
  characterOverrides: {
    knight: { headBoost: 1.05 },
    ninja: { headBoost: 1.04 }
  }
};

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

export function deepMerge(target, source) {
  if (!source || typeof source !== 'object' || Array.isArray(source)) return target;
  const out = Array.isArray(target) ? [...target] : { ...target };
  for (const [k, v] of Object.entries(source)) {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      out[k] = deepMerge(out[k] && typeof out[k] === 'object' ? out[k] : {}, v);
    } else if (Array.isArray(v)) {
      out[k] = v.map((x) => (x && typeof x === 'object' ? deepClone(x) : x));
    } else if (v !== undefined) {
      out[k] = v;
    }
  }
  return out;
}

function makePreset(id, name, description, overrides) {
  return deepMerge(deepClone(BASE_TEMPLATE), {
    id,
    name,
    description,
    builtIn: true,
    ...overrides
  });
}

export const BUILTIN_PRESETS = Object.freeze({
  original_baseline: makePreset(
    'original_baseline',
    'Original Baseline',
    'ตัวเกมเดิมก่อนอัปเกรด (ToS Toon ดั้งเดิม, RoomEnvironment IBL 0.72, ไม่มี post-processing)',
    {
      material: {
        textureIntensity: 1.0,
        roughness: 0.90,
        metallic: 0.0,
        specularIntensity: 0.5,
        paintedAoIntensity: 0.0,
        tint: '#ffffff',
        filtering: 'linear_mip',
        albedoLift: 0.0,
        albedoWarmth: 0.0,
        albedoDesat: 0.0,
        surfaceSeparation: 0.0
      },
      shader: {
        mode: 'original',
        softShading: 0.0,
        diffuseResponse: 1.0,
        shadowSoftness: 0.25,
        shadowTint: '#808080',
        highlightTint: '#ffffff',
        aoIntensity: 0.0,
        rimIntensity: 0.0,
        rimColor: '#ffffff',
        rimPower: 3.0,
        painterlyGrain: 0.0,
        colorVariation: 0.0,
        outlineWidth: 0.0,
        outlineOpacity: 0.0,
        outlineColor: '#2b1b16',
        useRamp: false,
        rampSteps: 4
      },
      lighting: {
        timeOfDay: 'noon',
        sunAzimuth: 157,
        sunElevation: 61,
        sunIntensity: 1.7,
        sunColor: '#fff0d4',
        ambientIntensity: 0.0,
        ambientColor: '#ffffff',
        hemiIntensity: 1.0,
        hemiSkyColor: '#fff5e0',
        hemiGroundColor: '#a7bfd9',
        bounceIntensity: 0.0,
        bounceColor: '#ffffff',
        contactShadowStrength: 0.92,
        contactShadowScale: 1.08,
        contactShadowColor: '#ffffff',
        shadowSoftness: 1.0,
        envIntensity: 0.72
      },
      environment: {
        groundTint: '#ffffff',
        terrainColorA: '#8da466',
        terrainColorB: '#d8caa4',
        propTint: '#ffffff',
        grassDensity: 1.0,
        propsVisible: true,
        fogColor: '#f6e7cc',
        fogDensity: 0.25,
        atmosphericDepth: 0.35,
        windIntensity: 0.85,
        ambientParticles: 0.65
      },
      post: {
        enabled: false,
        exposure: 1.02,
        contrast: 1.0,
        saturation: 1.0,
        temperature: 0.0,
        tint: 0.0,
        gradeLift: '#000000',
        gradeGain: '#ffffff',
        aoStrength: 0.0,
        bloomStrength: 0.0,
        bloomThreshold: 0.92,
        bloomRadius: 0.45,
        vignette: 0.0,
        antialias: true
      },
      vfx: {
        recolor: false,
        swordTrail: {
          root: [0.22, 0.50, 0.98],
          mid: [0.20, 0.55, 1.00],
          edge: [0.94, 0.99, 1.00]
        },
        hit: {
          outline: '#3a1c00',
          body: '#ffd46e',
          accent: '#ffb02a',
          hot: '#fff7e2',
          spark: '#ffd46e',
          damageText: '#ffb15c',
          scale: 1.0
        },
        block: {
          shield: '#60a5fa',
          shieldOpacity: 0.22,
          ring: '#bfe7ff',
          spark: '#bfdbfe',
          flash: '#93c5fd',
          text: '#60a5fa',
          scale: 1.0
        }
      },
      characterOverrides: {
        knight: { headBoost: 1.0 },
        ninja: { headBoost: 1.0 }
      }
    }
  ),

  painterly_fantasy: makePreset(
    'painterly_fantasy',
    'Painterly Fantasy',
    'โทนหลัก Tree of Savior: แสงครีมอุ่นตัดเงาลาเวนเดอร์เย็น แยกเนื้อโลหะ/ผ้า/ผิว ขอบซิลูเอตซีเปียบาง',
    {
      material: {
        textureIntensity: 1.04,
        roughness: 0.78,
        metallic: 0.04,
        specularIntensity: 0.28,
        paintedAoIntensity: 0.44,
        tint: '#ffffff',
        albedoLift: 0.24,
        albedoWarmth: 0.08,
        albedoDesat: 0.06,
        surfaceSeparation: 0.85
      },
      shader: {
        mode: 'painterly',
        softShading: 0.76,
        diffuseResponse: 0.90,
        shadowSoftness: 0.72,
        shadowTint: '#687ca6',
        highlightTint: '#fff4dc',
        aoIntensity: 0.42,
        rimIntensity: 0.22,
        rimColor: '#ffe7be',
        rimPower: 2.8,
        painterlyGrain: 0.28,
        colorVariation: 0.14,
        outlineWidth: 0.75,
        outlineOpacity: 0.68,
        outlineColor: '#3f2e28'
      },
      lighting: {
        timeOfDay: 'morning',
        sunAzimuth: 132,
        sunElevation: 42,
        sunIntensity: 1.56,
        sunColor: '#fff5df',
        ambientIntensity: 0.32,
        ambientColor: '#d2e2f7',
        hemiIntensity: 1.06,
        hemiSkyColor: '#f2f7ff',
        hemiGroundColor: '#7a8ea8',
        bounceIntensity: 0.34,
        bounceColor: '#dfcba8',
        contactShadowStrength: 0.95,
        contactShadowScale: 1.15,
        contactShadowColor: '#5c4b42',
        shadowSoftness: 2.2,
        envIntensity: 0.28
      },
      post: {
        enabled: true,
        exposure: 1.0,
        contrast: 1.03,
        saturation: 1.03,
        temperature: 0.06,
        tint: 0.01,
        gradeLift: '#040206',
        gradeGain: '#fffcf5',
        aoStrength: 0.24,
        bloomStrength: 0.06,
        bloomThreshold: 0.95,
        bloomRadius: 0.38,
        vignette: 0.14,
        antialias: true
      }
    }
  ),

  warm_storybook: makePreset(
    'warm_storybook',
    'Warm Storybook',
    'บรรยากาศนิทานยามเย็นสีทอง: แดดอุ่นเข้ม 30° เงาพลัม-ม่วงอ่อน และแสงสะท้อนพื้นสีอำพัน',
    {
      material: {
        textureIntensity: 1.05,
        roughness: 0.80,
        metallic: 0.03,
        specularIntensity: 0.24,
        paintedAoIntensity: 0.48,
        tint: '#fff6ea',
        albedoLift: 0.26,
        albedoWarmth: 0.16,
        albedoDesat: 0.08,
        surfaceSeparation: 0.88
      },
      shader: {
        mode: 'painterly',
        softShading: 0.78,
        diffuseResponse: 0.86,
        shadowSoftness: 0.74,
        shadowTint: '#6c5475',
        highlightTint: '#ffe3b3',
        aoIntensity: 0.48,
        rimIntensity: 0.30,
        rimColor: '#ffd491',
        rimPower: 2.5,
        painterlyGrain: 0.38,
        colorVariation: 0.20,
        outlineWidth: 0.80,
        outlineOpacity: 0.72,
        outlineColor: '#4c3228'
      },
      lighting: {
        timeOfDay: 'golden',
        sunAzimuth: 118,
        sunElevation: 28,
        sunIntensity: 1.62,
        sunColor: '#ffdda1',
        ambientIntensity: 0.30,
        ambientColor: '#cbbfe0',
        hemiIntensity: 0.96,
        hemiSkyColor: '#ffe7c4',
        hemiGroundColor: '#7f728f',
        bounceIntensity: 0.48,
        bounceColor: '#e5b57c',
        contactShadowStrength: 0.96,
        contactShadowScale: 1.18,
        contactShadowColor: '#5e423d',
        shadowSoftness: 2.6,
        envIntensity: 0.26
      },
      environment: {
        groundTint: '#fff8ee',
        terrainColorA: '#8ea852',
        terrainColorB: '#d9c698',
        propTint: '#fff9f0',
        grassDensity: 1.05,
        propsVisible: true,
        fogColor: '#ecdcc4',
        fogDensity: 0.36,
        atmosphericDepth: 0.50,
        windIntensity: 1.1,
        ambientParticles: 1.25
      },
      post: {
        enabled: true,
        exposure: 1.02,
        contrast: 1.04,
        saturation: 1.05,
        temperature: 0.14,
        tint: 0.02,
        gradeLift: '#070306',
        gradeGain: '#fff6e8',
        aoStrength: 0.26,
        bloomStrength: 0.08,
        bloomThreshold: 0.93,
        bloomRadius: 0.44,
        vignette: 0.16,
        antialias: true
      }
    }
  ),

  soft_watercolor: makePreset(
    'soft_watercolor',
    'Soft Watercolor',
    'ภาพสีน้ำ-กูอาชนุ่มฟุ้ง: คอนทราสต์เบาสบาย เงาสีฟ้าอมเทาโปร่ง ลายกระดาษและฝีแปรงชัดขึ้น',
    {
      material: {
        textureIntensity: 0.94,
        roughness: 0.88,
        metallic: 0.01,
        specularIntensity: 0.16,
        paintedAoIntensity: 0.34,
        tint: '#fffcf7',
        albedoLift: 0.31,
        albedoWarmth: 0.04,
        albedoDesat: 0.16,
        surfaceSeparation: 0.65
      },
      shader: {
        mode: 'painterly',
        softShading: 0.86,
        diffuseResponse: 0.82,
        shadowSoftness: 0.84,
        shadowTint: '#8ba2be',
        highlightTint: '#fff9ed',
        aoIntensity: 0.36,
        rimIntensity: 0.20,
        rimColor: '#fff6e0',
        rimPower: 3.1,
        painterlyGrain: 0.52,
        colorVariation: 0.24,
        outlineWidth: 0.55,
        outlineOpacity: 0.52,
        outlineColor: '#5e4c44'
      },
      lighting: {
        timeOfDay: 'morning',
        sunAzimuth: 140,
        sunElevation: 46,
        sunIntensity: 1.32,
        sunColor: '#fff6e3',
        ambientIntensity: 0.38,
        ambientColor: '#e4ecf7',
        hemiIntensity: 1.18,
        hemiSkyColor: '#fcf8ee',
        hemiGroundColor: '#9eb6c2',
        bounceIntensity: 0.34,
        bounceColor: '#e6dcc8',
        contactShadowStrength: 0.82,
        contactShadowScale: 1.14,
        contactShadowColor: '#6f6563',
        shadowSoftness: 3.0,
        envIntensity: 0.22
      },
      environment: {
        groundTint: '#fcfcf9',
        terrainColorA: '#8bb06c',
        terrainColorB: '#d9dfb8',
        propTint: '#fbfbf7',
        grassDensity: 0.95,
        propsVisible: true,
        fogColor: '#e7eef0',
        fogDensity: 0.38,
        atmosphericDepth: 0.56,
        windIntensity: 0.85,
        ambientParticles: 1.05
      },
      post: {
        enabled: true,
        exposure: 1.04,
        contrast: 0.95,
        saturation: 0.94,
        temperature: 0.05,
        tint: 0.02,
        gradeLift: '#07060a',
        gradeGain: '#fffdf8',
        aoStrength: 0.18,
        bloomStrength: 0.09,
        bloomThreshold: 0.92,
        bloomRadius: 0.50,
        vignette: 0.11,
        antialias: true
      }
    }
  ),

  woodland_fantasy: makePreset(
    'woodland_fantasy',
    'Woodland Fantasy',
    'ทุ่งป่าโบราณแสงลอดใบไม้: เงาเขียวมอสส์เย็น พุ่มหญ้าหนาแน่น ละอองป่าและหมอกลึกนุ่มนวล',
    {
      material: {
        textureIntensity: 1.02,
        roughness: 0.80,
        metallic: 0.04,
        specularIntensity: 0.25,
        paintedAoIntensity: 0.46,
        tint: '#f8fbf2',
        albedoLift: 0.24,
        albedoWarmth: 0.02,
        albedoDesat: 0.08,
        surfaceSeparation: 0.84
      },
      shader: {
        mode: 'painterly',
        softShading: 0.74,
        diffuseResponse: 0.87,
        shadowSoftness: 0.72,
        shadowTint: '#4f6d69',
        highlightTint: '#faf4d4',
        aoIntensity: 0.50,
        rimIntensity: 0.26,
        rimColor: '#e4f0ba',
        rimPower: 2.7,
        painterlyGrain: 0.36,
        colorVariation: 0.20,
        outlineWidth: 0.75,
        outlineOpacity: 0.66,
        outlineColor: '#363b2c'
      },
      lighting: {
        timeOfDay: 'woodland',
        sunAzimuth: 138,
        sunElevation: 44,
        sunIntensity: 1.44,
        sunColor: '#f5eed0',
        ambientIntensity: 0.32,
        ambientColor: '#bfd9d2',
        hemiIntensity: 1.04,
        hemiSkyColor: '#eef4dd',
        hemiGroundColor: '#5c7c71',
        bounceIntensity: 0.42,
        bounceColor: '#b9ca94',
        contactShadowStrength: 0.96,
        contactShadowScale: 1.16,
        contactShadowColor: '#414f44',
        shadowSoftness: 2.4,
        envIntensity: 0.28
      },
      environment: {
        groundTint: '#f4f8ee',
        terrainColorA: '#659648',
        terrainColorB: '#b9d182',
        propTint: '#f2f7ec',
        grassDensity: 1.35,
        propsVisible: true,
        fogColor: '#d3e2d8',
        fogDensity: 0.42,
        atmosphericDepth: 0.60,
        windIntensity: 1.25,
        ambientParticles: 1.4
      },
      post: {
        enabled: true,
        exposure: 0.99,
        contrast: 1.04,
        saturation: 1.01,
        temperature: -0.02,
        tint: -0.02,
        gradeLift: '#020504',
        gradeGain: '#f9fcf2',
        aoStrength: 0.28,
        bloomStrength: 0.06,
        bloomThreshold: 0.94,
        bloomRadius: 0.40,
        vignette: 0.16,
        antialias: true
      }
    }
  )
});

export const BUILTIN_PRESET_ORDER = Object.freeze([
  'original_baseline',
  'painterly_fantasy',
  'warm_storybook',
  'soft_watercolor',
  'woodland_fantasy'
]);

export function clonePreset(preset) {
  return deepClone(preset);
}

export function normalizePreset(raw, fallbackId = DEFAULT_PRESET_ID) {
  const baseId = raw && BUILTIN_PRESETS[raw.id] ? raw.id : fallbackId;
  const template = BUILTIN_PRESETS[baseId] || BUILTIN_PRESETS[DEFAULT_PRESET_ID];
  const merged = deepMerge(deepClone(template), raw || {});
  merged.schema = PAINTERLY_SCHEMA_VERSION;
  merged.version = Number(merged.version) || 1;
  merged.id = String(merged.id || baseId || 'custom_preset').trim() || 'custom_preset';
  merged.name = String(merged.name || merged.id).trim();
  merged.description = String(merged.description || '');
  merged.builtIn = !!BUILTIN_PRESETS[merged.id] && raw?.builtIn !== false;
  return merged;
}

const HEX_COLOR_RE = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const SAFE_ID_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/i;

function checkFiniteRange(errors, path, val, min, max) {
  if (typeof val !== 'number' || !Number.isFinite(val) || val < min || val > max) {
    errors.push(`Field "${path}" must be a finite number in [${min}, ${max}]`);
  }
}

function checkHex(errors, path, val) {
  if (typeof val !== 'string' || !HEX_COLOR_RE.test(val.trim())) {
    errors.push(`Field "${path}" must be a #RGB or #RRGGBB hex color`);
  }
}

export function validatePreset(raw) {
  const errors = [];
  let obj = raw;
  if (typeof raw === 'string') {
    try {
      obj = JSON.parse(raw);
    } catch (err) {
      return { ok: false, errors: [`Invalid JSON: ${err.message}`], preset: null };
    }
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    return { ok: false, errors: ['Preset payload must be a JSON object'], preset: null };
  }
  if (obj.schema && obj.schema !== PAINTERLY_SCHEMA_VERSION) {
    errors.push(`Unsupported preset schema "${obj.schema}" (expected "${PAINTERLY_SCHEMA_VERSION}")`);
  }
  if (!obj.id || typeof obj.id !== 'string' || !SAFE_ID_RE.test(obj.id.trim())) {
    errors.push('Missing or invalid string field "id"');
  }
  if (!obj.name || typeof obj.name !== 'string' || obj.name.trim().length > 80) {
    errors.push('Missing or invalid string field "name"');
  }
  for (const section of ['material', 'shader', 'lighting', 'camera', 'environment', 'post']) {
    if (!obj[section] || typeof obj[section] !== 'object' || Array.isArray(obj[section])) {
      errors.push(`Missing object section "${section}"`);
    }
  }
  if (obj.shader && !['painterly', 'original'].includes(obj.shader.mode)) {
    errors.push(`Invalid shader.mode "${obj.shader.mode}"`);
  }
  if (obj.camera && !['perspective', 'orthographic'].includes(obj.camera.projection)) {
    errors.push(`Invalid camera.projection "${obj.camera.projection}"`);
  }
  if (obj.material) {
    const m = obj.material;
    if (m.textureIntensity !== undefined) checkFiniteRange(errors, 'material.textureIntensity', m.textureIntensity, 0, 2);
    if (m.roughness !== undefined) checkFiniteRange(errors, 'material.roughness', m.roughness, 0, 1);
    if (m.metallic !== undefined) checkFiniteRange(errors, 'material.metallic', m.metallic, 0, 1);
    if (m.specularIntensity !== undefined) checkFiniteRange(errors, 'material.specularIntensity', m.specularIntensity, 0, 2);
    if (m.paintedAoIntensity !== undefined) checkFiniteRange(errors, 'material.paintedAoIntensity', m.paintedAoIntensity, 0, 1.5);
    if (m.albedoLift !== undefined) checkFiniteRange(errors, 'material.albedoLift', m.albedoLift, -0.5, 1);
    if (m.albedoWarmth !== undefined) checkFiniteRange(errors, 'material.albedoWarmth', m.albedoWarmth, -1, 1);
    if (m.albedoDesat !== undefined) checkFiniteRange(errors, 'material.albedoDesat', m.albedoDesat, 0, 1);
    if (m.surfaceSeparation !== undefined) checkFiniteRange(errors, 'material.surfaceSeparation', m.surfaceSeparation, 0, 1.5);
    if (m.tint !== undefined) checkHex(errors, 'material.tint', m.tint);
    if (m.filtering !== undefined && !['linear_mip', 'linear', 'nearest'].includes(m.filtering)) {
      errors.push(`Invalid material.filtering "${m.filtering}"`);
    }
    if (m.overrides !== undefined && (typeof m.overrides !== 'object' || Array.isArray(m.overrides) || m.overrides === null)) {
      errors.push('Field "material.overrides" must be a plain object');
    }
  }
  if (obj.shader) {
    const s = obj.shader;
    if (s.softShading !== undefined) checkFiniteRange(errors, 'shader.softShading', s.softShading, 0, 1);
    if (s.diffuseResponse !== undefined) checkFiniteRange(errors, 'shader.diffuseResponse', s.diffuseResponse, 0, 2);
    if (s.shadowSoftness !== undefined) checkFiniteRange(errors, 'shader.shadowSoftness', s.shadowSoftness, 0, 1);
    if (s.aoIntensity !== undefined) checkFiniteRange(errors, 'shader.aoIntensity', s.aoIntensity, 0, 1.5);
    if (s.rimIntensity !== undefined) checkFiniteRange(errors, 'shader.rimIntensity', s.rimIntensity, 0, 2);
    if (s.rimPower !== undefined) checkFiniteRange(errors, 'shader.rimPower', s.rimPower, 0.5, 10);
    if (s.painterlyGrain !== undefined) checkFiniteRange(errors, 'shader.painterlyGrain', s.painterlyGrain, 0, 1.5);
    if (s.colorVariation !== undefined) checkFiniteRange(errors, 'shader.colorVariation', s.colorVariation, 0, 1);
    if (s.outlineWidth !== undefined) checkFiniteRange(errors, 'shader.outlineWidth', s.outlineWidth, 0, 5);
    if (s.outlineOpacity !== undefined) checkFiniteRange(errors, 'shader.outlineOpacity', s.outlineOpacity, 0, 1);
    if (s.rampSteps !== undefined) checkFiniteRange(errors, 'shader.rampSteps', s.rampSteps, 2, 12);
    if (s.useRamp !== undefined && typeof s.useRamp !== 'boolean') errors.push('Field "shader.useRamp" must be boolean');
    if (s.shadowTint !== undefined) checkHex(errors, 'shader.shadowTint', s.shadowTint);
    if (s.highlightTint !== undefined) checkHex(errors, 'shader.highlightTint', s.highlightTint);
    if (s.rimColor !== undefined) checkHex(errors, 'shader.rimColor', s.rimColor);
    if (s.outlineColor !== undefined) checkHex(errors, 'shader.outlineColor', s.outlineColor);
  }
  if (obj.lighting) {
    const l = obj.lighting;
    if (l.sunAzimuth !== undefined) checkFiniteRange(errors, 'lighting.sunAzimuth', l.sunAzimuth, -360, 360);
    if (l.sunElevation !== undefined) checkFiniteRange(errors, 'lighting.sunElevation', l.sunElevation, 0, 90);
    if (l.sunIntensity !== undefined) checkFiniteRange(errors, 'lighting.sunIntensity', l.sunIntensity, 0, 5);
    if (l.ambientIntensity !== undefined) checkFiniteRange(errors, 'lighting.ambientIntensity', l.ambientIntensity, 0, 3);
    if (l.hemiIntensity !== undefined) checkFiniteRange(errors, 'lighting.hemiIntensity', l.hemiIntensity, 0, 3);
    if (l.bounceIntensity !== undefined) checkFiniteRange(errors, 'lighting.bounceIntensity', l.bounceIntensity, 0, 3);
    if (l.contactShadowStrength !== undefined) checkFiniteRange(errors, 'lighting.contactShadowStrength', l.contactShadowStrength, 0, 2);
    if (l.contactShadowScale !== undefined) checkFiniteRange(errors, 'lighting.contactShadowScale', l.contactShadowScale, 0.2, 3);
    if (l.shadowSoftness !== undefined) checkFiniteRange(errors, 'lighting.shadowSoftness', l.shadowSoftness, 0, 8);
    if (l.envIntensity !== undefined) checkFiniteRange(errors, 'lighting.envIntensity', l.envIntensity, 0, 2);
    for (const cKey of ['sunColor', 'ambientColor', 'hemiSkyColor', 'hemiGroundColor', 'bounceColor', 'contactShadowColor']) {
      if (l[cKey] !== undefined) checkHex(errors, `lighting.${cKey}`, l[cKey]);
    }
  }
  if (obj.camera) {
    const c = obj.camera;
    if (c.elevation !== undefined) checkFiniteRange(errors, 'camera.elevation', c.elevation, 5, 89);
    if (c.azimuth !== undefined) checkFiniteRange(errors, 'camera.azimuth', c.azimuth, -360, 360);
    if (c.distance !== undefined) checkFiniteRange(errors, 'camera.distance', c.distance, 3, 120);
    if (c.orthoZoom !== undefined) checkFiniteRange(errors, 'camera.orthoZoom', c.orthoZoom, 0.2, 5);
    if (c.fov !== undefined) checkFiniteRange(errors, 'camera.fov', c.fov, 10, 90);
    if (c.targetOffsetY !== undefined) checkFiniteRange(errors, 'camera.targetOffsetY', c.targetOffsetY, -5, 10);
    if (c.followSmoothing !== undefined) checkFiniteRange(errors, 'camera.followSmoothing', c.followSmoothing, 0.1, 30);
  }
  if (obj.environment) {
    const e = obj.environment;
    if (e.grassDensity !== undefined) checkFiniteRange(errors, 'environment.grassDensity', e.grassDensity, 0, 2);
    if (e.fogDensity !== undefined) checkFiniteRange(errors, 'environment.fogDensity', e.fogDensity, 0, 2);
    if (e.atmosphericDepth !== undefined) checkFiniteRange(errors, 'environment.atmosphericDepth', e.atmosphericDepth, 0, 2);
    if (e.windIntensity !== undefined) checkFiniteRange(errors, 'environment.windIntensity', e.windIntensity, 0, 3);
    if (e.ambientParticles !== undefined) checkFiniteRange(errors, 'environment.ambientParticles', e.ambientParticles, 0, 3);
    if (e.propsVisible !== undefined && typeof e.propsVisible !== 'boolean') errors.push('Field "environment.propsVisible" must be boolean');
    for (const cKey of ['groundTint', 'terrainColorA', 'terrainColorB', 'propTint', 'fogColor']) {
      if (e[cKey] !== undefined) checkHex(errors, `environment.${cKey}`, e[cKey]);
    }
  }
  if (obj.post) {
    const p = obj.post;
    if (p.enabled !== undefined && typeof p.enabled !== 'boolean') errors.push('Field "post.enabled" must be boolean');
    if (p.antialias !== undefined && typeof p.antialias !== 'boolean') errors.push('Field "post.antialias" must be boolean');
    if (p.exposure !== undefined) checkFiniteRange(errors, 'post.exposure', p.exposure, 0.2, 3);
    if (p.contrast !== undefined) checkFiniteRange(errors, 'post.contrast', p.contrast, 0.5, 2);
    if (p.saturation !== undefined) checkFiniteRange(errors, 'post.saturation', p.saturation, 0, 2);
    if (p.temperature !== undefined) checkFiniteRange(errors, 'post.temperature', p.temperature, -1, 1);
    if (p.tint !== undefined) checkFiniteRange(errors, 'post.tint', p.tint, -1, 1);
    if (p.aoStrength !== undefined) checkFiniteRange(errors, 'post.aoStrength', p.aoStrength, 0, 1);
    if (p.bloomStrength !== undefined) checkFiniteRange(errors, 'post.bloomStrength', p.bloomStrength, 0, 1.5);
    if (p.bloomThreshold !== undefined) checkFiniteRange(errors, 'post.bloomThreshold', p.bloomThreshold, 0.1, 2);
    if (p.bloomRadius !== undefined) checkFiniteRange(errors, 'post.bloomRadius', p.bloomRadius, 0, 2);
    if (p.vignette !== undefined) checkFiniteRange(errors, 'post.vignette', p.vignette, 0, 1);
    if (p.gradeLift !== undefined) checkHex(errors, 'post.gradeLift', p.gradeLift);
    if (p.gradeGain !== undefined) checkHex(errors, 'post.gradeGain', p.gradeGain);
  }
  if (errors.length > 0) {
    return { ok: false, errors, preset: null };
  }
  return { ok: true, errors: [], preset: normalizePreset(obj) };
}

export function validatePresetStorePayload(payload) {
  const errors = [];
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { ok: false, builtInProtected: false, errors: ['Preset store payload must be an object'], store: null };
  }
  if (payload.schema !== PAINTERLY_SCHEMA_VERSION) {
    errors.push(`Unsupported store schema "${payload.schema}" (expected "${PAINTERLY_SCHEMA_VERSION}")`);
  }
  if (typeof payload.activeId !== 'string' || !SAFE_ID_RE.test(payload.activeId.trim())) {
    errors.push('Missing or invalid store activeId');
  }
  if (!payload.presets || typeof payload.presets !== 'object' || Array.isArray(payload.presets)) {
    errors.push('Field "presets" must be a map object');
  }
  if (errors.length > 0) {
    return { ok: false, builtInProtected: false, errors, store: null };
  }

  const entries = Object.entries(payload.presets);
  if (entries.length > 64) {
    return { ok: false, builtInProtected: false, errors: ['Too many custom presets (max 64)'], store: null };
  }

  const cleanPresets = {};
  for (const [id, rawEntry] of entries) {
    if (BUILTIN_PRESETS[id] || (rawEntry && BUILTIN_PRESETS[rawEntry.id])) {
      return {
        ok: false,
        builtInProtected: true,
        errors: [`Built-in production preset "${id}" is immutable and cannot be overwritten`],
        store: null
      };
    }
    const check = validatePreset({ ...rawEntry, id });
    if (!check.ok) {
      errors.push(`Preset "${id}": ${check.errors.join(', ')}`);
      continue;
    }
    check.preset.builtIn = false;
    cleanPresets[id] = check.preset;
  }

  const activeId = payload.activeId.trim();
  if (!BUILTIN_PRESETS[activeId] && !cleanPresets[activeId]) {
    errors.push(`activeId "${activeId}" does not match any built-in or submitted custom preset`);
  }
  if (errors.length > 0) {
    return { ok: false, builtInProtected: false, errors, store: null };
  }
  return {
    ok: true,
    builtInProtected: false,
    errors: [],
    store: {
      schema: PAINTERLY_SCHEMA_VERSION,
      activeId,
      presets: cleanPresets
    }
  };
}

export function exportPresetJson(preset) {
  const normalized = normalizePreset(preset);
  return JSON.stringify(normalized, null, 2);
}

export function importPresetJson(jsonText) {
  return validatePreset(jsonText);
}

export function resolveCharacterPreset(preset, heroId) {
  const normalized = normalizePreset(preset);
  const override = heroId && normalized.characterOverrides?.[heroId];
  if (!override) return normalized;
  return deepMerge(normalized, {
    material: override.material || {},
    shader: override.shader || {},
    character: { headBoost: override.headBoost ?? 1.0 }
  });
}

export function resetPresetSection(preset, sectionKey, templatePresetId = null) {
  const sourceId = templatePresetId && BUILTIN_PRESETS[templatePresetId]
    ? templatePresetId
    : (BUILTIN_PRESETS[preset?.id] ? preset.id : DEFAULT_PRESET_ID);
  const template = BUILTIN_PRESETS[sourceId];
  const next = clonePreset(preset);
  if (sectionKey === 'all') {
    return deepMerge(clonePreset(template), { id: next.id, name: next.name, builtIn: next.builtIn });
  }
  if (template[sectionKey] !== undefined) {
    next[sectionKey] = deepClone(template[sectionKey]);
  }
  return next;
}

// ----------------------------------------------------------------------------
// Persistent Store (Browser localStorage + optional Server /api/painterly-presets)
// ----------------------------------------------------------------------------
function getStorage() {
  try {
    if (typeof localStorage !== 'undefined') return localStorage;
  } catch {}
  return null;
}

export function loadPresetStore() {
  const store = {
    activeId: DEFAULT_PRESET_ID,
    presets: {}
  };
  for (const id of BUILTIN_PRESET_ORDER) {
    store.presets[id] = clonePreset(BUILTIN_PRESETS[id]);
  }
  const ls = getStorage();
  if (!ls) return store;
  try {
    const rawMap = ls.getItem(STORAGE_KEYS.presets);
    if (rawMap) {
      const parsed = JSON.parse(rawMap);
      if (parsed && typeof parsed === 'object') {
        for (const [id, entry] of Object.entries(parsed)) {
          if (BUILTIN_PRESETS[id]) continue;
          const check = validatePreset(entry);
          if (check.ok) {
            store.presets[id] = check.preset;
            store.presets[id].builtIn = false;
          }
        }
      }
    }
    const active = ls.getItem(STORAGE_KEYS.activeId);
    if (active && store.presets[active]) {
      store.activeId = active;
    }
  } catch {}
  return store;
}

export function savePresetStore(store) {
  const ls = getStorage();
  if (!ls || !store) return false;
  try {
    const toSave = {};
    for (const [id, preset] of Object.entries(store.presets || {})) {
      toSave[id] = normalizePreset(preset);
    }
    ls.setItem(STORAGE_KEYS.presets, JSON.stringify(toSave));
    if (store.activeId) {
      ls.setItem(STORAGE_KEYS.activeId, store.activeId);
    }
    return true;
  } catch {
    return false;
  }
}

export function getActivePreset(store = null) {
  const st = store || loadPresetStore();
  return clonePreset(st.presets[st.activeId] || st.presets[DEFAULT_PRESET_ID] || BUILTIN_PRESETS[DEFAULT_PRESET_ID]);
}

export function setActivePresetId(id, store = null) {
  const st = store || loadPresetStore();
  if (st.presets[id]) {
    st.activeId = id;
    savePresetStore(st);
  }
  return st;
}

export function savePresetToStore(preset, store = null, makeActive = true) {
  const st = store || loadPresetStore();
  const normalized = normalizePreset(preset);
  st.presets[normalized.id] = normalized;
  if (makeActive) st.activeId = normalized.id;
  savePresetStore(st);
  return { store: st, preset: clonePreset(normalized) };
}

export function createCustomPreset(name, basePreset = null, store = null) {
  const st = store || loadPresetStore();
  const cleanName = String(name || 'Custom Painterly').trim() || 'Custom Painterly';
  const slugBase = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'custom';
  let id = slugBase;
  let n = 2;
  while (st.presets[id] || BUILTIN_PRESETS[id]) {
    id = `${slugBase}_${n++}`;
  }
  const source = basePreset ? normalizePreset(basePreset) : clonePreset(BUILTIN_PRESETS[DEFAULT_PRESET_ID]);
  const created = normalizePreset({
    ...source,
    id,
    name: cleanName,
    builtIn: false,
    description: `Custom preset based on ${source.name}`
  });
  st.presets[id] = created;
  st.activeId = id;
  savePresetStore(st);
  return { store: st, preset: clonePreset(created) };
}

export function renameCustomPreset(id, newName, store = null) {
  const st = store || loadPresetStore();
  const target = st.presets[id];
  if (!target) return { ok: false, store: st };
  target.name = String(newName || target.name).trim() || target.name;
  savePresetStore(st);
  return { ok: true, store: st, preset: clonePreset(target) };
}

export function duplicatePreset(id, newName = null, store = null) {
  const st = store || loadPresetStore();
  const source = st.presets[id];
  if (!source) return null;
  return createCustomPreset(newName || `${source.name} Copy`, source, st);
}

export function deleteCustomPreset(id, store = null) {
  const st = store || loadPresetStore();
  if (!st.presets[id] || BUILTIN_PRESETS[id]) return { ok: false, store: st };
  delete st.presets[id];
  if (st.activeId === id) st.activeId = DEFAULT_PRESET_ID;
  savePresetStore(st);
  return { ok: true, store: st };
}

export async function syncPresetsFromServer(store = null) {
  const st = store || loadPresetStore();
  if (typeof fetch !== 'function') return st;
  try {
    const res = await fetch('/api/painterly-presets', { cache: 'no-store' });
    if (!res.ok) return st;
    const data = await res.json();
    if (data?.presets && typeof data.presets === 'object') {
      for (const [id, entry] of Object.entries(data.presets)) {
        if (BUILTIN_PRESETS[id]) continue;
        const check = validatePreset(entry);
        if (check.ok) st.presets[id] = check.preset;
      }
    }
    if (data?.activeId && st.presets[data.activeId]) {
      st.activeId = data.activeId;
    }
    savePresetStore(st);
  } catch {}
  return st;
}

export async function publishPresetToServer(preset, store = null) {
  let st = store || loadPresetStore();
  let targetPreset = normalizePreset(preset);
  if (BUILTIN_PRESETS[targetPreset.id]) {
    const canon = JSON.stringify(BUILTIN_PRESETS[targetPreset.id]);
    const current = JSON.stringify({ ...targetPreset, builtIn: true });
    if (canon !== current) {
      const cloned = createCustomPreset(`${targetPreset.name} Custom`, targetPreset, st);
      st = cloned.store;
      targetPreset = cloned.preset;
    } else {
      st.activeId = targetPreset.id;
      savePresetStore(st);
    }
  } else {
    const saved = savePresetToStore({ ...targetPreset, builtIn: false }, st, true);
    st = saved.store;
    targetPreset = saved.preset;
  }

  const customPresets = {};
  for (const [id, entry] of Object.entries(st.presets || {})) {
    if (!BUILTIN_PRESETS[id]) customPresets[id] = normalizePreset({ ...entry, builtIn: false });
  }

  if (typeof fetch !== 'function') return { ok: false, store: st, preset: targetPreset };
  try {
    const res = await fetch('/api/painterly-presets', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Painterly-Confirm': 'publish'
      },
      body: JSON.stringify({
        schema: PAINTERLY_SCHEMA_VERSION,
        activeId: st.activeId,
        presets: customPresets
      })
    });
    return { ok: res.ok, store: st, preset: targetPreset };
  } catch {
    return { ok: false, store: st, preset: targetPreset };
  }
}
