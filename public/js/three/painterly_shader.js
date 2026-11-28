// ============================================================================
// Shared Painterly Rendering System (Characters, Props & Silhouette Outline)
// Works non-destructively with existing SkinnedMeshes, baked ChibiView meshes,
// emissive hit-flashes, and original material fallback.
// ============================================================================
import * as THREE from 'three';

const ROLE_IDS = Object.freeze({
  generic: 0,
  armor: 1,
  weapon: 2,
  shield: 3,
  cloth: 4,
  skin_hair: 5,
  leather: 6
});

export function classifyMaterialRole(meshName = '', matName = '') {
  const s = `${meshName} ${matName}`.toLowerCase();
  if (/cape|scarf|cloth|banner|flag|cloak|robe/.test(s)) return 'cloth';
  if (/face|skin|head|hair|ear|neck/.test(s)) return 'skin_hair';
  if (/sword|katana|blade|staff|gun|axe|weapon/.test(s)) return 'weapon';
  if (/shield/.test(s)) return 'shield';
  if (/helmet|helm|armor|cuirass|pauldron|greave|gauntlet|kabuto/.test(s)) return 'armor';
  if (/leather|boot|belt|holster|hat|strap/.test(s)) return 'leather';
  return 'generic';
}

export function applyTextureFiltering(tex, mode = 'linear_mip') {
  if (!tex) return;
  let minF = THREE.LinearMipmapLinearFilter;
  let magF = THREE.LinearFilter;
  let aniso = 8;
  if (mode === 'linear') {
    minF = THREE.LinearFilter;
    magF = THREE.LinearFilter;
    aniso = 4;
  } else if (mode === 'nearest') {
    minF = THREE.NearestFilter;
    magF = THREE.NearestFilter;
    aniso = 1;
  }
  if (tex.minFilter !== minF || tex.magFilter !== magF) {
    tex.minFilter = minF;
    tex.magFilter = magF;
    tex.anisotropy = aniso;
    tex.needsUpdate = true;
  }
}

export const PAINTERLY_TEXTURE_VARIANTS = Object.freeze({
  phase3: Object.freeze({
    KnightBodyToSMat: '/assets/painterly/characters/knight/knight_body_painterly.png',
    KnightHelmetToSMat: '/assets/painterly/characters/knight/knight_helmet_painterly.png',
    KnightShieldToSMat: '/assets/painterly/characters/knight/knight_shield_painterly.png',
    KnightSwordToSMat: '/assets/painterly/characters/knight/knight_sword_painterly.png'
  }),
  phase2: Object.freeze({
    KnightBodyToSMat: '/assets/painterly/characters/knight/phase2/knight_body_painterly.png',
    KnightHelmetToSMat: '/assets/painterly/characters/knight/phase2/knight_helmet_painterly.png',
    KnightShieldToSMat: '/assets/painterly/characters/knight/phase2/knight_shield_painterly.png',
    KnightSwordToSMat: '/assets/painterly/characters/knight/phase2/knight_sword_painterly.png'
  })
});

export const PAINTERLY_TEXTURE_OVERRIDES = PAINTERLY_TEXTURE_VARIANTS.phase3;

const overrideImageCache = new Map();

function applyTextureOverrideForMaterial(mat, sourceMat, variant = 'phase3') {
  const matName = sourceMat?.name || '';
  const variantMap = PAINTERLY_TEXTURE_VARIANTS[variant] || PAINTERLY_TEXTURE_VARIANTS.phase3;
  const url = variantMap[matName];
  if (!url || typeof document === 'undefined' || typeof Image === 'undefined') return;

  const installFromImage = (img) => {
    if (mat.userData.disposed) return;
    if ((mat.userData.texVariant || 'phase3') !== variant) return;
    const srcMap = sourceMat?.map || null;
    const tex = new THREE.Texture(img);
    tex.flipY = srcMap ? srcMap.flipY : false;
    tex.colorSpace = srcMap?.colorSpace || THREE.SRGBColorSpace;
    tex.wrapS = srcMap?.wrapS ?? THREE.RepeatWrapping;
    tex.wrapT = srcMap?.wrapT ?? THREE.RepeatWrapping;
    tex.generateMipmaps = true;
    applyTextureFiltering(tex, mat.userData.filterMode || 'linear_mip');
    tex.needsUpdate = true;
    if (mat.userData.ownedMap) mat.userData.ownedMap.dispose();
    mat.userData.ownedMap = tex;
    mat.map = tex;
    mat.needsUpdate = true;
  };

  mat.userData.texVariant = variant;
  let entry = overrideImageCache.get(url);
  if (!entry) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    entry = { img, loaded: false, waiters: [] };
    img.onload = () => {
      entry.loaded = true;
      for (const fn of entry.waiters.splice(0)) fn(img);
    };
    img.onerror = () => {
      entry.waiters.length = 0;
    };
    img.src = url;
    overrideImageCache.set(url, entry);
  }
  if (entry.loaded && entry.img.complete) {
    installFromImage(entry.img);
  } else {
    entry.waiters.push(installFromImage);
  }
}

function createSharedUniforms() {
  return {
    uSoftShading: { value: 0.72 },
    uDiffuseResponse: { value: 0.88 },
    uShadowSoftness: { value: 0.68 },
    uShadowTint: { value: new THREE.Color('#75688c') },
    uHighlightTint: { value: new THREE.Color('#fff2d8') },
    uAoIntensity: { value: 0.46 },
    uRimIntensity: { value: 0.24 },
    uRimColor: { value: new THREE.Color('#ffe7be') },
    uRimPower: { value: 2.8 },
    uPainterlyGrain: { value: 0.32 },
    uColorVariation: { value: 0.16 },
    uOutlineColor: { value: new THREE.Color('#47362d') },
    uOutlineOpacity: { value: 0.25 },
    uUseRamp: { value: 0.0 },
    uRampSteps: { value: 5.0 },
    uGlobalTexIntensity: { value: 1.0 },
    uGlobalRoughness: { value: 0.78 },
    uGlobalMetallic: { value: 0.04 },
    uGlobalSpecIntensity: { value: 0.28 },
    uGlobalPaintedAo: { value: 0.42 },
    uGlobalTint: { value: new THREE.Color('#ffffff') },
    uAlbedoLift: { value: 0.24 },
    uAlbedoWarmth: { value: 0.08 },
    uAlbedoDesat: { value: 0.06 },
    uSurfaceSeparation: { value: 0.85 }
  };
}

const PAINTERLY_NOISE_GLSL = /* glsl */`
float pHash31(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}
float pNoise3(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float n000 = pHash31(i + vec3(0.0, 0.0, 0.0));
  float n100 = pHash31(i + vec3(1.0, 0.0, 0.0));
  float n010 = pHash31(i + vec3(0.0, 1.0, 0.0));
  float n110 = pHash31(i + vec3(1.0, 1.0, 0.0));
  float n001 = pHash31(i + vec3(0.0, 0.0, 1.0));
  float n101 = pHash31(i + vec3(1.0, 0.0, 1.0));
  float n011 = pHash31(i + vec3(0.0, 1.0, 1.0));
  float n111 = pHash31(i + vec3(1.0, 1.0, 1.0));
  return mix(
    mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
    mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
    f.z
  );
}
float pFbmStroke(vec3 p) {
  // Anisotropic gouache stroke sampling (stretched gently along vertical brush sweep)
  vec3 sp = vec3(p.x * 11.0, p.y * 5.5 + p.x * 2.0, p.z * 11.0);
  float a = pNoise3(sp);
  float b = pNoise3(sp * 2.15 + vec3(7.1, 3.4, 5.2));
  return a * 0.65 + b * 0.35;
}
`;

export function createPainterlyMaterial(sourceMat, role = 'generic', sharedUniforms = createSharedUniforms(), extraOpts = {}) {
  const localUniforms = {
    uRoleId: { value: ROLE_IDS[role] ?? 0 },
    uMatTexIntensity: { value: 1.0 },
    uMatTint: { value: new THREE.Color('#ffffff') },
    uMatHasOverride: { value: 0.0 },
    uMatRoughness: { value: 0.78 },
    uMatMetallic: { value: 0.04 },
    uMatSpecIntensity: { value: 0.28 },
    uMatPaintedAo: { value: 0.42 },
    uHasMap: { value: sourceMat?.map ? 1.0 : 0.0 }
  };

  const mat = new THREE.MeshStandardMaterial({
    name: sourceMat?.name ? `${sourceMat.name}_Painterly` : 'PainterlyStandard',
    map: sourceMat?.map || null,
    color: sourceMat?.color ? sourceMat.color.clone() : new THREE.Color('#ffffff'),
    vertexColors: !!sourceMat?.vertexColors,
    side: extraOpts.doubleSide ? THREE.DoubleSide : (sourceMat?.side ?? THREE.FrontSide),
    transparent: !!sourceMat?.transparent,
    opacity: sourceMat?.opacity ?? 1.0,
    alphaTest: sourceMat?.alphaTest ?? 0.0,
    roughness: 0.78,
    metalness: 0.04,
    envMapIntensity: 0.35
  });

  mat.userData.keepUnmerged = true;
  mat.userData.painterlyRole = role;
  mat.userData.localUniforms = localUniforms;
  mat.userData.filterMode = extraOpts.filtering || 'linear_mip';
  applyTextureOverrideForMaterial(mat, sourceMat);
  mat.customProgramCacheKey = () => `painterly-tos-std-v1-${!!(sourceMat?.map || mat.map) ? 'map' : 'nomap'}-${!!sourceMat?.vertexColors ? 'vc' : 'novc'}`;

  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, sharedUniforms, localUniforms);

    shader.vertexShader =
      `varying vec3 vObjPos;\nvarying vec3 vObjNormal;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\n  vObjPos = position;\n  vObjNormal = normal;`
      );

    const fragUniformHeader = /* glsl */`
      varying vec3 vObjPos;
      varying vec3 vObjNormal;
      uniform float uRoleId;
      uniform float uMatTexIntensity;
      uniform vec3 uMatTint;
      uniform float uMatHasOverride;
      uniform float uMatRoughness;
      uniform float uMatMetallic;
      uniform float uMatSpecIntensity;
      uniform float uMatPaintedAo;
      uniform float uHasMap;

      uniform float uSoftShading;
      uniform float uDiffuseResponse;
      uniform float uShadowSoftness;
      uniform vec3 uShadowTint;
      uniform vec3 uHighlightTint;
      uniform float uAoIntensity;
      uniform float uRimIntensity;
      uniform vec3 uRimColor;
      uniform float uRimPower;
      uniform float uPainterlyGrain;
      uniform float uColorVariation;
      uniform vec3 uOutlineColor;
      uniform float uOutlineOpacity;
      uniform float uUseRamp;
      uniform float uRampSteps;
      uniform float uGlobalTexIntensity;
      uniform float uGlobalRoughness;
      uniform float uGlobalMetallic;
      uniform float uGlobalSpecIntensity;
      uniform float uGlobalPaintedAo;
      uniform vec3 uGlobalTint;
      uniform float uAlbedoLift;
      uniform float uAlbedoWarmth;
      uniform float uAlbedoDesat;
      uniform float uSurfaceSeparation;
      ${PAINTERLY_NOISE_GLSL}
    `;

    shader.fragmentShader =
      fragUniformHeader +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          /* glsl */`
          #include <color_fragment>
          float pBaseLum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
          // Texture contrast modulation around midtone
          float pTexInt = uGlobalTexIntensity * uMatTexIntensity;
          vec3 pCol = mix(vec3(0.45), diffuseColor.rgb, pTexInt);

          // Non-destructive shadow-recovery S-curve (lifts muddy baked darks without blowing whites)
          float pLum = max(dot(pCol, vec3(0.299, 0.587, 0.114)), 0.001);
          float pLiftFactor = 1.0 + uAlbedoLift * (1.0 - smoothstep(0.05, 0.65, pLum)) * 1.35;
          pCol = clamp(pCol * pLiftFactor + vec3(uAlbedoLift * 0.06), 0.0, 0.96);

          // Warmth & saturation restraint
          pCol.r *= 1.0 + uAlbedoWarmth * 0.28;
          pCol.g *= 1.0 + uAlbedoWarmth * 0.08;
          pCol.b *= 1.0 - uAlbedoWarmth * 0.24;
          float pLumAfter = dot(pCol, vec3(0.299, 0.587, 0.114));
          pCol = mix(pCol, vec3(pLumAfter), clamp(uAlbedoDesat, 0.0, 0.85));

          // Surface classification heuristics + mesh role for hair/skin/cloth/armor/weapon separation
          float pMaxC = max(pCol.r, max(pCol.g, pCol.b));
          float pMinC = min(pCol.r, min(pCol.g, pCol.b));
          float pChroma = pMaxC - pMinC;
          float isWarmPeach = smoothstep(0.05, 0.24, pCol.r - pCol.b) * smoothstep(0.32, 0.62, pLumAfter) * (1.0 - smoothstep(0.22, 0.42, pCol.r - pCol.g));
          float isGoldTrim = smoothstep(0.14, 0.35, pCol.r - pCol.b) * smoothstep(0.10, 0.28, pCol.g - pCol.b) * smoothstep(0.25, 0.55, pLumAfter);
          float isCoolCloth = smoothstep(0.04, 0.18, pCol.b - pCol.r) * smoothstep(0.04, 0.16, pChroma);
          float isDarkLeather = (1.0 - smoothstep(0.08, 0.28, pLumAfter)) * smoothstep(0.02, 0.14, pCol.r - pCol.b);

          float pEffRough = mix(uGlobalRoughness, uMatRoughness, uMatHasOverride);
          float pEffMetal = mix(uGlobalMetallic, uMatMetallic, uMatHasOverride);
          float pEffSpec = mix(uGlobalSpecIntensity, uMatSpecIntensity, uMatHasOverride);

          // Role adjustments blended by uSurfaceSeparation
          float roleRough = pEffRough;
          float roleMetal = pEffMetal;
          float roleSpec = pEffSpec;
          if (uRoleId > 0.5 && uRoleId < 2.5) {
            // Armor or Weapon
            roleRough = mix(pEffRough * 0.72, pEffRough * 1.10, isDarkLeather);
            roleMetal = mix(pEffMetal + 0.18, 0.02, isDarkLeather);
            roleSpec = mix(pEffSpec * 1.35, pEffSpec * 0.6, isDarkLeather);
          } else if (uRoleId > 2.5 && uRoleId < 3.5) {
            // Shield: painted metal rim + matte painted crest
            roleRough = mix(pEffRough * 0.88, pEffRough * 0.62, isGoldTrim);
            roleMetal = mix(pEffMetal + 0.08, 0.28, isGoldTrim);
            roleSpec = mix(pEffSpec * 0.9, pEffSpec * 1.4, isGoldTrim);
          } else if (uRoleId > 3.5 && uRoleId < 4.5) {
            // Cloth / Cape: matte woven gouache fabric
            roleRough = clamp(pEffRough + 0.14, 0.4, 0.98);
            roleMetal = 0.0;
            roleSpec = pEffSpec * 0.45;
          } else if (uRoleId > 4.5 && uRoleId < 5.5) {
            // Skin & Hair: soft velvety matte
            roleRough = clamp(pEffRough + 0.08, 0.4, 0.96);
            roleMetal = 0.0;
            roleSpec = pEffSpec * 0.55;
          } else {
            // Generic full-body mesh (e.g. Knight/Ninja body): pixel-level separation
            roleRough = mix(pEffRough, pEffRough * 0.68, max(isGoldTrim, (1.0 - pChroma * 2.5) * smoothstep(0.28, 0.62, pLumAfter)));
            roleRough = mix(roleRough, clamp(pEffRough + 0.13, 0.45, 0.98), max(isCoolCloth, isWarmPeach));
            roleMetal = mix(pEffMetal, 0.24, isGoldTrim * 0.85);
            roleMetal = mix(roleMetal, 0.0, clamp(isCoolCloth + isWarmPeach, 0.0, 1.0));
            roleSpec = mix(pEffSpec, pEffSpec * 1.45, isGoldTrim);
            roleSpec = mix(roleSpec, pEffSpec * 0.48, max(isCoolCloth, isWarmPeach));
          }

          float pFinalRough = clamp(mix(pEffRough, roleRough, uSurfaceSeparation), 0.18, 0.98);
          float pFinalMetal = clamp(mix(pEffMetal, roleMetal, uSurfaceSeparation), 0.0, 0.80);
          float pFinalSpec = clamp(mix(pEffSpec, roleSpec, uSurfaceSeparation), 0.0, 1.5);

          // Organic brushstroke & localized warm/cool pigment variation (object-space, animation-locked)
          float pStroke = pFbmStroke(vObjPos) - 0.5;
          float pPatch = pNoise3(vObjPos * 3.4 + vec3(1.7, 4.2, 2.9)) - 0.5;
          pCol *= 1.0 + pStroke * uPainterlyGrain * 0.22;
          vec3 pShift = mix(vec3(0.95, 0.98, 1.05), vec3(1.05, 1.01, 0.94), clamp(pPatch + 0.5, 0.0, 1.0));
          pCol *= mix(vec3(1.0), pShift, uColorVariation * 1.4);

          diffuseColor.rgb = clamp(pCol * uGlobalTint * uMatTint, 0.0, 1.0);
          `
        )
        .replace(
          '#include <metalnessmap_fragment>',
          /* glsl */`
          #include <metalnessmap_fragment>
          roughnessFactor = pFinalRough;
          metalnessFactor = pFinalMetal;
          `
        )
        .replace(
          '#include <lights_physical_fragment>',
          /* glsl */`
          #include <lights_physical_fragment>
          float isMatteSurface = max(isCoolCloth, max(isWarmPeach, isDarkLeather));
          material.specularColor *= mix(pFinalSpec * 1.45, pFinalSpec * 0.28, isMatteSurface);
          material.specularF90 = mix(0.65, 0.22, isMatteSurface);
          `
        )
        .replace(
          '#include <lights_fragment_end>',
          /* glsl */`
          #include <lights_fragment_end>
          // Illustration-oriented soft diffuse shaping + cool periwinkle shadow wash
          float pDirLuma = dot(reflectedLight.directDiffuse, vec3(0.299, 0.587, 0.114));
          float pBaseLumL = max(dot(material.diffuseColor, vec3(0.299, 0.587, 0.114)), 0.02);
          float pDirectTerm = clamp(pDirLuma / pBaseLumL, 0.0, 1.8);

          if (uUseRamp > 0.5) {
            float steps = max(2.0, floor(uRampSteps + 0.5));
            float q = floor(clamp(pDirectTerm, 0.0, 1.0) * steps + 0.5) / steps;
            float smoothT = smoothstep(0.0, 1.0, pDirectTerm);
            float rampMix = mix(q, smoothT, uShadowSoftness * 0.72);
            float safeDenom = max(pDirectTerm, 0.04);
            reflectedLight.directDiffuse *= mix(1.0, rampMix / safeDenom, uSoftShading * 0.65);
          }

          // Soft wrap term lifts spherical 3D terminators into flat storybook chiaroscuro
          float pWrapLift = smoothstep(0.55, 0.0, pDirectTerm) * uSoftShading;
          reflectedLight.indirectDiffuse += material.diffuseColor * uShadowTint * (0.28 * pWrapLift);

          // Warm lit highlights, cool lavender-periwinkle ambient shadow harmony
          reflectedLight.directDiffuse *= mix(vec3(1.0), uHighlightTint, uSoftShading * 0.58) * uDiffuseResponse;
          float pShadowMask = 1.0 - smoothstep(0.05, mix(0.36, 0.78, uShadowSoftness), pDirectTerm);
          reflectedLight.indirectDiffuse *= mix(vec3(1.0), uShadowTint * 1.38, pShadowMask * uSoftShading * 0.72);

          // Gentle Painted Ambient Occlusion (textures already bake 3D crevice AO cleanly)
          float pEffAo = mix(uGlobalPaintedAo, uMatPaintedAo, uMatHasOverride);
          float pNormalAo = mix(0.74, 1.0, smoothstep(-0.75, 0.55, normalize(vObjNormal).y));
          float pHeightAo = mix(0.86, 1.0, smoothstep(-0.05, 0.65, vObjPos.y));
          float pTotalAo = mix(1.0, pNormalAo * pHeightAo, clamp(uAoIntensity * (0.45 + pEffAo), 0.0, 1.0));
          reflectedLight.indirectDiffuse *= pTotalAo;
          reflectedLight.directDiffuse *= mix(1.0, pTotalAo, 0.28);

          // Crisp illustrated edge rim on upper body/shoulders for gameplay clarity
          float pNdv = clamp(abs(dot(normalize(geometryNormal), normalize(geometryViewDir))), 0.0, 1.0);
          float pRim = smoothstep(0.52, 0.92, pow(1.0 - pNdv, max(1.0, uRimPower)));
          float pTopMask = smoothstep(-0.25, 0.50, normalize(geometryNormal).y);
          reflectedLight.indirectDiffuse += uRimColor * (pRim * uRimIntensity * mix(0.35, 0.95, pTopMask));

          // Delicate warm-sepia inner contour at extreme grazing silhouette only
          float pInnerInk = smoothstep(0.78, 0.95, 1.0 - pNdv) * uOutlineOpacity * 0.42;
          reflectedLight.directDiffuse = mix(reflectedLight.directDiffuse, reflectedLight.directDiffuse * uOutlineColor, pInnerInk);
          reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, reflectedLight.indirectDiffuse * uOutlineColor, pInnerInk);
          `
        );
  };

  mat.needsUpdate = true;
  return mat;
}

/**
 * Attaches a non-destructive painterly material controller to a ChibiView (or Group).
 * Keeps ChibiView.b.litMaterials synchronized so hit-flashes, Super Armor, and stealth work cleanly.
 */
export function attachPainterlyController(targetViewOrRoot, opts = {}) {
  const view = targetViewOrRoot?.root ? targetViewOrRoot : null;
  const root = view ? view.root : targetViewOrRoot;
  const sharedUniforms = createSharedUniforms();
  const baseHeadScale = view?.R?.head ? view.R.head.scale.x : 1.0;

  const records = [];
  const matCache = new Map();
  const createdMaterials = [];
  const namedMaterials = new Map();
  let lastMode = null;

  root.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    const origMat = obj.material;
    const origArr = Array.isArray(origMat) ? origMat : [origMat];
    const isBackSideOutline = origArr.every((m) => m.side === THREE.BackSide);
    const isUnlitBasic = origArr.every((m) => m.isMeshBasicMaterial && m.side !== THREE.BackSide);

    let painterMat = origMat;
    if (!isBackSideOutline && !isUnlitBasic) {
      const role = classifyMaterialRole(obj.name, origArr[0]?.name || '');
      const buildOne = (m) => {
        const key = `${m.uuid}|${role}`;
        if (matCache.has(key)) return matCache.get(key);
        const pm = createPainterlyMaterial(m, role, sharedUniforms, {
          doubleSide: m.side === THREE.DoubleSide
        });
        matCache.set(key, pm);
        createdMaterials.push(pm);
        const label = m.name || obj.name || `Material_${createdMaterials.length}`;
        if (!namedMaterials.has(label)) {
          namedMaterials.set(label, { label, role, origMat: m, painterMat: pm });
        }
        return pm;
      };
      painterMat = Array.isArray(origMat) ? origArr.map(buildOne) : buildOne(origMat);
    }

    records.push({
      mesh: obj,
      origMat,
      origVisible: obj.visible,
      isBackSideOutline,
      isUnlitBasic,
      painterMat
    });
  });

  function syncLitMaterials(usePainterly) {
    if (!view?.b) return;
    const activeSet = new Set();
    for (const r of records) {
      if (r.isBackSideOutline || r.isUnlitBasic) continue;
      const mat = usePainterly ? r.painterMat : r.origMat;
      const arr = Array.isArray(mat) ? mat : [mat];
      for (const m of arr) {
        if (m && m.emissive) activeSet.add(m);
      }
    }
    view.b.litMaterials = [...activeSet];
  }

  function applyPreset(preset, heroId = opts.heroId || null) {
    if (!preset) return;
    const shader = preset.shader || {};
    const matCfg = preset.material || {};
    const charOverride = heroId ? preset.characterOverrides?.[heroId] : null;
    const isOriginal = shader.mode === 'original';

    if (lastMode !== shader.mode) {
      lastMode = shader.mode;
      for (const r of records) {
        if (r.isBackSideOutline) {
          r.mesh.visible = isOriginal ? r.origVisible : false;
        } else {
          r.mesh.material = isOriginal ? r.origMat : r.painterMat;
          r.mesh.visible = r.origVisible;
        }
      }
      syncLitMaterials(!isOriginal);
    }

    if (view?.R?.head) {
      const boost = isOriginal ? 1.0 : (charOverride?.headBoost ?? 1.0);
      view.R.head.scale.setScalar(baseHeadScale * boost);
    }

    if (isOriginal) {
      // Restore linear_mip filtering if needed
      for (const entry of namedMaterials.values()) {
        applyTextureFiltering(entry.origMat.map, 'linear_mip');
      }
      return;
    }

    sharedUniforms.uSoftShading.value = shader.softShading ?? 0.72;
    sharedUniforms.uDiffuseResponse.value = shader.diffuseResponse ?? 0.88;
    sharedUniforms.uShadowSoftness.value = shader.shadowSoftness ?? 0.68;
    sharedUniforms.uShadowTint.value.set(shader.shadowTint || '#75688c');
    sharedUniforms.uHighlightTint.value.set(shader.highlightTint || '#fff2d8');
    sharedUniforms.uAoIntensity.value = shader.aoIntensity ?? 0.46;
    sharedUniforms.uRimIntensity.value = shader.rimIntensity ?? 0.24;
    sharedUniforms.uRimColor.value.set(shader.rimColor || '#ffe7be');
    sharedUniforms.uRimPower.value = shader.rimPower ?? 2.8;
    sharedUniforms.uPainterlyGrain.value = shader.painterlyGrain ?? 0.32;
    sharedUniforms.uColorVariation.value = shader.colorVariation ?? 0.16;
    sharedUniforms.uOutlineColor.value.set(shader.outlineColor || '#47362d');
    sharedUniforms.uOutlineOpacity.value = shader.outlineOpacity ?? 0.68;
    sharedUniforms.uUseRamp.value = shader.useRamp ? 1.0 : 0.0;
    sharedUniforms.uRampSteps.value = shader.rampSteps ?? 5;

    sharedUniforms.uGlobalTexIntensity.value = matCfg.textureIntensity ?? 1.0;
    sharedUniforms.uGlobalRoughness.value = matCfg.roughness ?? 0.78;
    sharedUniforms.uGlobalMetallic.value = matCfg.metallic ?? 0.04;
    sharedUniforms.uGlobalSpecIntensity.value = matCfg.specularIntensity ?? 0.28;
    sharedUniforms.uGlobalPaintedAo.value = matCfg.paintedAoIntensity ?? 0.42;
    sharedUniforms.uGlobalTint.value.set(matCfg.tint || '#ffffff');
    sharedUniforms.uAlbedoLift.value = matCfg.albedoLift ?? 0.24;
    sharedUniforms.uAlbedoWarmth.value = matCfg.albedoWarmth ?? 0.08;
    sharedUniforms.uAlbedoDesat.value = matCfg.albedoDesat ?? 0.06;
    sharedUniforms.uSurfaceSeparation.value = matCfg.surfaceSeparation ?? 0.85;

    const overrides = matCfg.overrides || {};
    for (const [label, entry] of namedMaterials.entries()) {
      const ov = overrides[label];
      const lu = entry.painterMat.userData.localUniforms;
      const filterMode = ov?.filtering || matCfg.filtering || 'linear_mip';
      entry.painterMat.userData.filterMode = filterMode;
      applyTextureFiltering(entry.painterMat.map, filterMode);
      entry.painterMat.envMapIntensity = preset.lighting?.envIntensity ?? 0.3;

      if (ov && !ov.disabled) {
        lu.uMatHasOverride.value = 1.0;
        lu.uMatTexIntensity.value = ov.textureIntensity ?? 1.0;
        lu.uMatTint.value.set(ov.tint || '#ffffff');
        lu.uMatRoughness.value = ov.roughness ?? matCfg.roughness ?? 0.78;
        lu.uMatMetallic.value = ov.metallic ?? matCfg.metallic ?? 0.04;
        lu.uMatSpecIntensity.value = ov.specularIntensity ?? matCfg.specularIntensity ?? 0.28;
        lu.uMatPaintedAo.value = ov.paintedAoIntensity ?? matCfg.paintedAoIntensity ?? 0.42;
      } else {
        lu.uMatHasOverride.value = 0.0;
        lu.uMatTexIntensity.value = 1.0;
        lu.uMatTint.value.set('#ffffff');
      }
    }
  }

  function setTextureVariant(variant = 'phase3') {
    for (const entry of namedMaterials.values()) {
      applyTextureOverrideForMaterial(entry.painterMat, entry.origMat, variant);
    }
  }

  function listMaterials() {
    return Array.from(namedMaterials.values()).map((e) => ({
      name: e.label,
      role: e.role,
      hasMap: !!e.origMat.map
    }));
  }

  function dispose() {
    for (const r of records) {
      r.mesh.material = r.origMat;
      r.mesh.visible = r.origVisible;
    }
    if (view?.R?.head) {
      view.R.head.scale.setScalar(baseHeadScale);
    }
    syncLitMaterials(false);
    for (const m of createdMaterials) {
      m.userData.disposed = true;
      if (m.userData.ownedMap) {
        m.userData.ownedMap.dispose();
        m.userData.ownedMap = null;
      }
      m.dispose();
    }
    createdMaterials.length = 0;
    matCache.clear();
    namedMaterials.clear();
  }

  return {
    root,
    sharedUniforms,
    listMaterials,
    applyPreset,
    setTextureVariant,
    dispose
  };
}

/**
 * Multi-character warm-sepia silhouette contour pass against scene depth.
 * Disables shadow-map auto-updates during mask generation and reuses the main
 * scene depth texture when available to avoid re-drawing the stage geometry.
 */
export class PainterlyOutlinePass {
  constructor() {
    this.maskRT = new THREE.WebGLRenderTarget(1, 1, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: true,
      stencilBuffer: false
    });
    this.depthOnlyMat = new THREE.MeshBasicMaterial({
      colorWrite: false,
      depthWrite: true
    });
    this.maskWhiteMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide
    });
    this.depthTestUniforms = {
      tSceneDepth: { value: null },
      uMaskSize: { value: new THREE.Vector2(1, 1) }
    };
    this.maskDepthTestMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide
    });
    this.maskDepthTestMat.customProgramCacheKey = () => 'painterly-outline-depth-test-v1';
    this.maskDepthTestMat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.depthTestUniforms);
      shader.fragmentShader =
        `uniform sampler2D tSceneDepth;\nuniform vec2 uMaskSize;\n` +
        shader.fragmentShader.replace(
          'void main() {',
          `void main() {
           vec2 sUv = clamp(gl_FragCoord.xy / max(uMaskSize, vec2(1.0)), 0.0, 1.0);
           float sceneD = texture2D(tSceneDepth, sUv).r;
           if (gl_FragCoord.z > sceneD + 0.0012) discard;`
        );
    };
    this.outlineMat = new THREE.ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      uniforms: {
        tMask: { value: this.maskRT.texture },
        uTexel: { value: new THREE.Vector2(1, 1) },
        uRadius: { value: 0.75 },
        uColor: { value: new THREE.Color('#47362d') },
        uAlpha: { value: 0.68 }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D tMask;
        uniform vec2 uTexel;
        uniform float uRadius;
        uniform vec3 uColor;
        uniform float uAlpha;
        varying vec2 vUv;
        void main() {
          float center = texture2D(tMask, vUv).a;
          if (center > 0.5) discard;
          vec2 stepPx = uTexel * uRadius;
          float n = 0.0;
          n = max(n, texture2D(tMask, vUv + vec2( stepPx.x, 0.0)).a);
          n = max(n, texture2D(tMask, vUv + vec2(-stepPx.x, 0.0)).a);
          n = max(n, texture2D(tMask, vUv + vec2(0.0,  stepPx.y)).a);
          n = max(n, texture2D(tMask, vUv + vec2(0.0, -stepPx.y)).a);
          vec2 diag = stepPx * 0.7071;
          n = max(n, texture2D(tMask, vUv + vec2( diag.x,  diag.y)).a);
          n = max(n, texture2D(tMask, vUv + vec2(-diag.x,  diag.y)).a);
          n = max(n, texture2D(tMask, vUv + vec2( diag.x, -diag.y)).a);
          n = max(n, texture2D(tMask, vUv + vec2(-diag.x, -diag.y)).a);
          float edge = clamp((n - center) * 1.05, 0.0, 1.0) * uAlpha;
          if (edge < 0.02) discard;
          gl_FragColor = vec4(uColor, edge);
          #include <colorspace_fragment>
        }
      `
    });
    this.quadGeo = new THREE.PlaneGeometry(2, 2);
    this.outlineScene = new THREE.Scene();
    this.outlineScene.add(new THREE.Mesh(this.quadGeo, this.outlineMat));
    this.outlineCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }

  ensureSize(w, h) {
    if (this.maskRT.width !== w || this.maskRT.height !== h) {
      this.maskRT.setSize(w, h);
    }
  }

  render(renderer, scene, camera, { stageGroup, targets = [], hiddenDuringMask = [], sceneDepthTex = null, vx, vy, vw, vh, dpr, shader }) {
    if (!shader || shader.mode === 'original') return;
    const widthPx = shader.outlineWidth ?? 0;
    const alpha = shader.outlineOpacity ?? 0;
    if (widthPx <= 0.01 || alpha <= 0.01 || !targets.length) return;

    const rtW = Math.max(1, Math.round(vw * dpr));
    const rtH = Math.max(1, Math.round(vh * dpr));
    this.ensureSize(rtW, rtH);

    const prevBg = scene.background;
    const prevFog = scene.fog;
    const prevOverride = scene.overrideMaterial;
    const prevAutoClear = renderer.autoClear;
    const prevScissorTest = renderer.getScissorTest();
    const prevTarget = renderer.getRenderTarget();
    const prevShadowAuto = renderer.shadowMap.autoUpdate;
    const prevStageVis = stageGroup ? stageGroup.visible : true;
    const prevTargetVis = targets.map((t) => (t ? t.visible : false));
    const prevHiddenVis = hiddenDuringMask.map((o) => (o ? o.visible : false));

    try {
      // Never re-render directional shadow maps during outline mask passes
      renderer.shadowMap.autoUpdate = false;
      scene.background = null;
      scene.fog = null;

      renderer.setRenderTarget(this.maskRT);
      renderer.setViewport(0, 0, rtW, rtH);
      renderer.setScissorTest(false);
      renderer.setClearColor(0x000000, 0);
      renderer.clear(true, true, false);
      renderer.autoClear = false;

      for (const o of hiddenDuringMask) if (o) o.visible = false;

      if (sceneDepthTex && vx === 0 && vy === 0) {
        // Reuse main scene depth buffer instead of re-rendering the entire stage geometry
        this.depthTestUniforms.tSceneDepth.value = sceneDepthTex;
        this.depthTestUniforms.uMaskSize.value.set(rtW, rtH);
        if (stageGroup) stageGroup.visible = false;
        for (let i = 0; i < targets.length; i++) {
          if (targets[i]) targets[i].visible = prevTargetVis[i];
        }
        scene.overrideMaterial = this.maskDepthTestMat;
        renderer.render(scene, camera);
      } else {
        for (const t of targets) if (t) t.visible = false;
        if (stageGroup) stageGroup.visible = true;
        scene.overrideMaterial = this.depthOnlyMat;
        renderer.render(scene, camera);

        if (stageGroup) stageGroup.visible = false;
        for (let i = 0; i < targets.length; i++) {
          if (targets[i]) targets[i].visible = prevTargetVis[i];
        }
        scene.overrideMaterial = this.maskWhiteMat;
        renderer.render(scene, camera);
      }
    } finally {
      scene.overrideMaterial = prevOverride;
      scene.background = prevBg;
      scene.fog = prevFog;
      if (stageGroup) stageGroup.visible = prevStageVis;
      for (let i = 0; i < targets.length; i++) {
        if (targets[i]) targets[i].visible = prevTargetVis[i];
      }
      for (let i = 0; i < hiddenDuringMask.length; i++) {
        if (hiddenDuringMask[i]) hiddenDuringMask[i].visible = prevHiddenVis[i];
      }
      renderer.shadowMap.autoUpdate = prevShadowAuto;
    }

    renderer.setRenderTarget(prevTarget);
    renderer.setViewport(vx, vy, vw, vh);
    renderer.setScissorTest(true);
    renderer.setScissor(vx, vy, vw, vh);
    this.outlineMat.uniforms.uTexel.value.set(1 / rtW, 1 / rtH);
    this.outlineMat.uniforms.uRadius.value = widthPx * dpr;
    this.outlineMat.uniforms.uColor.value.set(shader.outlineColor || '#47362d');
    this.outlineMat.uniforms.uAlpha.value = alpha;
    renderer.render(this.outlineScene, this.outlineCamera);

    renderer.autoClear = prevAutoClear;
    renderer.setScissorTest(prevScissorTest);
  }

  dispose() {
    this.maskRT.dispose();
    this.depthOnlyMat.dispose();
    this.maskWhiteMat.dispose();
    this.maskDepthTestMat.dispose();
    this.outlineMat.dispose();
    this.quadGeo.dispose();
  }
}
