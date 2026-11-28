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
    sunIntensity: 1.52,
    sunColor: '#fff2d6',
    ambientIntensity: 0.28,
    ambientColor: '#d9e3f2',
    hemiIntensity: 1.04,
    hemiSkyColor: '#f6efe0',
    hemiGroundColor: '#869ea3',
    bounceIntensity: 0.36,
    bounceColor: '#dfcba8',
    contactShadowStrength: 0.94,
    contactShadowScale: 1.15,
    contactShadowColor: '#5c4b42',
    shadowSoftness: 2.2,
    envIntensity: 0.30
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
    groundTint: '#f2ece0',
    terrainColorA: '#5f7d40',
    terrainColorB: '#9db360',
    propTint: '#eef0e2',
    grassDensity: 1.0,
    propsVisible: true,
    fogColor: '#e9e2ce',
    fogDensity: 0.32,
    atmosphericDepth: 0.45,
    windIntensity: 1.0,
    ambientParticles: 1.0
  },
  post: {
    enabled: true,
    exposure: 1.0,
    contrast: 1.03,
    saturation: 1.03,
    temperature: 0.08,
    tint: 0.01,
    gradeLift: '#040206',
    gradeGain: '#fffcf5',
    aoStrength: 0.14,
    bloomStrength: 0.09,
    bloomThreshold: 0.90,
    bloomRadius: 0.42,
    vignette: 0.18,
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
      hot: '#fff2cc',
      spark: '#f2b857',
      damageText: '#ff8b3d',
      scale: 0.84
    },
    block: {
      shield: '#5b8fd9',
      shieldOpacity: 0.15,
      ring: '#74b9ff',
      spark: '#d6eeff',
      flash: '#9bc9f5',
      text: '#7dd3fc',
      scale: 0.88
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
        outlineColor: '#47362d'
      },
      lighting: {
        timeOfDay: 'morning',
        sunAzimuth: 132,
        sunElevation: 42,
        sunIntensity: 1.52,
        sunColor: '#fff2d6',
        ambientIntensity: 0.28,
        ambientColor: '#d9e3f2',
        hemiIntensity: 1.04,
        hemiSkyColor: '#f6efe0',
        hemiGroundColor: '#869ea3',
        bounceIntensity: 0.36,
        bounceColor: '#dfcba8',
        contactShadowStrength: 0.95,
        contactShadowScale: 1.15,
        contactShadowColor: '#5c4b42',
        shadowSoftness: 2.2,
        envIntensity: 0.30
      },
      post: {
        enabled: true,
        exposure: 1.0,
        contrast: 1.03,
        saturation: 1.03,
        temperature: 0.08,
        tint: 0.01,
        gradeLift: '#040206',
        gradeGain: '#fffcf5',
        aoStrength: 0.14,
        bloomStrength: 0.09,
        bloomThreshold: 0.90,
        bloomRadius: 0.42,
        vignette: 0.18,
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
        groundTint: '#f5e2c6',
        terrainColorA: '#9ea85a',
        terrainColorB: '#dfc196',
        propTint: '#f5e6cf',
        grassDensity: 1.05,
        propsVisible: true,
        fogColor: '#edd5b5',
        fogDensity: 0.38,
        atmosphericDepth: 0.54,
        windIntensity: 1.1,
        ambientParticles: 1.3
      },
      post: {
        enabled: true,
        exposure: 1.02,
        contrast: 1.04,
        saturation: 1.06,
        temperature: 0.16,
        tint: 0.03,
        gradeLift: '#070306',
        gradeGain: '#fff6e8',
        aoStrength: 0.16,
        bloomStrength: 0.12,
        bloomThreshold: 0.88,
        bloomRadius: 0.48,
        vignette: 0.22,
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
        groundTint: '#f7f3ea',
        terrainColorA: '#9eb584',
        terrainColorB: '#e3d9bc',
        propTint: '#f5f4ea',
        grassDensity: 0.95,
        propsVisible: true,
        fogColor: '#efeadd',
        fogDensity: 0.42,
        atmosphericDepth: 0.62,
        windIntensity: 0.85,
        ambientParticles: 1.1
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
        aoStrength: 0.10,
        bloomStrength: 0.13,
        bloomThreshold: 0.86,
        bloomRadius: 0.55,
        vignette: 0.12,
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
        groundTint: '#e3ecd6',
        terrainColorA: '#7ea15b',
        terrainColorB: '#c5be92',
        propTint: '#e0ead5',
        grassDensity: 1.35,
        propsVisible: true,
        fogColor: '#c7d8c0',
        fogDensity: 0.46,
        atmosphericDepth: 0.65,
        windIntensity: 1.25,
        ambientParticles: 1.45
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
        aoStrength: 0.16,
        bloomStrength: 0.08,
        bloomThreshold: 0.91,
        bloomRadius: 0.44,
        vignette: 0.20,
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
  if (!obj.id || typeof obj.id !== 'string') {
    errors.push('Missing string field "id"');
  }
  if (!obj.name || typeof obj.name !== 'string') {
    errors.push('Missing string field "name"');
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
  if (errors.length > 0) {
    return { ok: false, errors, preset: null };
  }
  return { ok: true, errors: [], preset: normalizePreset(obj) };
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
          const check = validatePreset(entry);
          if (check.ok) {
            store.presets[id] = check.preset;
            store.presets[id].builtIn = !!BUILTIN_PRESETS[id];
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
  const { store: st, preset: saved } = savePresetToStore(preset, store, true);
  if (typeof fetch !== 'function') return { ok: false, store: st, preset: saved };
  try {
    const res = await fetch('/api/painterly-presets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        schema: PAINTERLY_SCHEMA_VERSION,
        activeId: st.activeId,
        presets: st.presets
      })
    });
    return { ok: res.ok, store: st, preset: saved };
  } catch {
    return { ok: false, store: st, preset: saved };
  }
}
