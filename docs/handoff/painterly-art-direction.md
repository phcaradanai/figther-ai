# Tree of Savior Inspired Painterly Art Direction & Shared Pipeline

## 1. Initial Visual Audit & Root-Cause Analysis

### Verified Technical Causes of the Original Look
1. **Muddy/Darkened Character Diffuse (`public/js/three/chibi.js`)**:
   - Skinned GLBs (`hero-knight.glb`, `knight-gear.glb`, `hero-ninja.glb`, `ninja-gear.glb`, etc.) embed single baked albedo JPEGs (`1024×1024` body, `512×512` gear) with `metallicFactor: 0, roughnessFactor: 0.88–0.95` and no normal/AO/MR maps.
   - `makeToSMaterial()` wrapped them in `MeshToonMaterial` with `TOS_RAMP` (floor `0.58`) and darkened grazing Fresnel angles by 54% (`tosInk`), pulling armor steel and dark cloth down into muddy charcoal-brown against bright floors.
2. **Zero Surface Material Separation**:
   - Armor plate, weapon steel, shield trim, cloth cape, leather boots, and skin shared identical diffuse/roughness behavior with no separation between matte woven cloth, softly brushed steel, warm gold trim, and skin.
3. **Flawed Lab-Only Prototype (`public/dev/art_tone_shader.js`)**:
   - Discarded `reflectedLight` (breaking real directional shadow reception and scene lighting), used hardcoded Knight-only color ramps that bleached the helmet chalk-white, and was completely disconnected from `renderer3d.js`.
4. **Harsh IBL & Missing Split-Temperature Lighting (`public/js/three/renderer3d.js`)**:
   - High `RoomEnvironment` IBL (`environmentIntensity: 0.72`) added uniform plastic reflections, post-processing was disabled (`useBloom = false`), and there was no warm-sunlight / cool-shadow split, ground bounce fill, or orthographic camera parity.
5. **Bare Environment Benchmark (`sky_temple`)**:
   - `Sky Temple` was an open square stone slab with tiny cone rim tufts — lacking atmospheric depth, layered foliage, architectural framing, and natural surface cohesion.

---

## 2. Art Direction Pillars (Original Storybook Fantasy)

- **Warm Sunlit Key / Cool Ambient Shadows**: Cream-gold directional sunlight (`#fff2d6`) paired with soft lavender-slate shadow fill (`#75688c`) and warm ground bounce (`#dfcba8`), replacing flat gray or muddy black shadows.
- **Non-Destructive Albedo & Material Separation**: Shadow-lifting S-curve (`albedoLift`) recovers baked darks without blowing highlights white; per-role + pixel-chroma classification separates matte gouache cloth/skin from softly brushed armor and gold trim (`surfaceSeparation`).
- **Tactile Gouache & Storybook Detail**: Object-space anisotropic brushstroke grain (`painterlyGrain`) and localized warm/cool pigment variation (`colorVariation`) locked to rest-pose vertices so textures never swim during skeletal animation.
- **Subtle Warm-Sepia Silhouette Readability**: `0.75px` `#47362d` depth-aware silhouette contour (`PainterlyOutlinePass`) + top-weighted warm rim light (`rimIntensity: 0.24`) keeps characters crisp at gameplay scale (`camDist = 41`) without thick black outlines.
- **Restrained Post-Processing**: Gentle bloom (`0.09` strength, `0.90` threshold), warm temperature grading, subtle screen-space AO (`0.14`), soft vignette (`0.18`), and FXAA.

---

## 3. Shared Production Rendering Architecture

Both the live game (`/?renderer=3d`) and **Art & Combat Lab 2.0** (`/dev/art-combat-lab.html`) execute the exact same modules:

- **`public/js/three/painterly_presets.js`**: Schema (`figther-ai.painterly-preset.v1`), 5 built-in presets, Time-of-Day profiles, `localStorage` persistence, JSON import/export validation, and server sync (`/api/painterly-presets`).
- **`public/js/three/painterly_shader.js`**: `createPainterlyMaterial`, `attachPainterlyController` (preserves `SkinnedMesh` weights, `emissive` hit-flashes, stealth opacity, and instant `'original'` fallback), and multi-target `PainterlyOutlinePass`.
- **`public/js/three/painterly_post.js`**: `PainterlyLightingRig` (sun + ambient + hemisphere + ground bounce), `PainterlyCameraRig` (synchronized Perspective & Orthographic + azimuth-aligned `transformInputByCamera`), and `PainterlyPostStack` (`EffectComposer`: Render → conditional Bloom → Output → GradeShader → FXAA).
- **`public/js/three/golden_scene.js` & `public/js/three/stage.js`**: Playable `golden_glade` diorama (`MAPS.golden_glade`) and real-time `applyPainterlyEnvironment()` controls across stages.
- **`server.js` (`/api/painterly-presets`)**: Persists lab-published presets to `public/assets/presets/painterly_presets.json` so changes approved in the lab take effect immediately in the live game without code edits.

---

## 4. Five Built-In Presets

| Preset ID | Name | Visual Profile |
| --- | --- | --- |
| `original_baseline` | **Original Baseline** | Exact pre-upgrade `makeToSMaterial`, `envIntensity: 0.72`, no post-FX, no outline |
| `painterly_fantasy` | **Painterly Fantasy** *(Default)* | Warm cream sun + lavender-slate cool shadows, lifted armor/cloth separation, `0.75px` `#47362d` contour |
| `warm_storybook` | **Warm Storybook** | Golden-hour `28°` sun (`#ffdda1`), plum-rose cool shadows, strong amber ground bounce (`0.48`) |
| `soft_watercolor` | **Soft Watercolor** | High-key airy wash, lower contrast (`0.95`), sky-wash shadows (`#8ba2be`), stronger brush grain (`0.52`), `0.55px` edge |
| `woodland_fantasy` | **Woodland Fantasy** | Forest-glade light, mossy-teal cool shadows (`#4f6d69`), lush grass (`1.35x`), elevated pollen particles (`1.45x`) |

---

## 5. Performance & Regression Comparison (Measured in Browser)

Measured live on `http://localhost:3010/dev/art-combat-lab.html` (`Golden Glade · Duel`, `0.15s`, `cam=41`, `Painterly Fantasy` vs `Original Baseline`):

| Mode | FPS | Frame Time | Scene Pass (Calls / Tris) | Total Incl. Shadows, Post & Outline (Calls / Tris) | Geometries / Textures |
| --- | --- | --- | --- | --- | --- |
| **Original Baseline** (`Original (4)`) | 60 FPS | 16.7 ms | 348 / 87,652 | 348 / 87,652 | 230 / 55 |
| **Painterly Fantasy** (`Single (3)`) | 60 FPS | 16.7 ms | 348 / 87,592 | 706 / 174,911 | 230 / 55 |
| **Close-Up 3D** (`cam=13`, `Single`) | 60 FPS | 16.7 ms | 258 / 85,366 | 526 / 170,459 | 230 / 55 |
| **Close-Up + 512×512 Sprite Twin** | 60 FPS | 16.7 ms | 278 / 124,164 | 549 / 209,619 | 230 / 56 |

- All existing animations, IK (`attack2_ik_r2`), foot locks, hit-stop, blade-contact hit sync, `KnightHolyVFX` + `FxSystem`, Motion Rig Lab, and live multiplayer combat remain 100% intact.

---

## 6. Phase 2 Production Art Pipeline Upgrades

1. **Multi-Layer Terrain & Hand-Painted Props (`public/js/three/golden_scene.js`, `stage.js`)**:
   - Replaced procedural canvas terrain and primitive sphere/triangle props with 5 hand-painted terrain maps blended via domain-warped FBM (`courtyard_medallion.jpg`, `meadow_grass.jpg`, `mossy_stone_path.jpg`, `worn_dirt_gravel.jpg`, `forest_moss.jpg`), a storybook ruin panorama sky (`golden_glade_sky.jpg`), curved bark-textured oak trees with 28 alpha-cutout leaf cluster cards (`canopy_clusters.png`) + leaf depth shadow cutouts, clustered ground flora (`vegetation_cards.png`), FBM-sculpted flat-bottom boulders, and a 9-voussoir stone archway with trailing ivy.
2. **Non-Destructive Knight Albedo Upgrade (`public/js/three/painterly_shader.js`)**:
   - Added UV-locked (`flipY = false`, `SRGBColorSpace`) texture overrides for `KnightBodyToSMat`, `KnightHelmetToSMat`, `KnightShieldToSMat`, and `KnightSwordToSMat`, toggleable cleanly via `shader.mode === 'original'` and disposed safely via `ownedMap`.
3. **Genuine Depth-Aware AO & Server Security (`painterly_post.js`, `server.js`, `painterly_presets.js`)**:
   - Upgraded AO from luminance micro-contrast to genuine dual-buffer `DepthTexture` linearization (`PainterlyDepthAoShader`) supporting Perspective and Orthographic cameras.
   - Restricted `/api/painterly-presets` `POST` to localhost + `X-Painterly-Confirm: publish`, enforced full schema/range/hex validation (`validatePresetStorePayload`), prevented built-in presets from being overwritten (`403`), and prevented stale `localStorage`/server caches from overriding updated built-in presets.
4. **Asset Provenance**: Documented in [asset-provenance-manifest.md](asset-provenance-manifest.md).
5. **Baked 2D Sprite Verdict**: Keep real-time 3D + painterly shader pipeline (see [painterly-art-history.md](painterly-art-history.md#3-3d-vs-baked-2d-sprite-evaluation)).
