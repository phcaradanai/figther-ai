# Painterly Asset Provenance & Licensing Manifest

All Phase 2 painterly assets created under `public/assets/painterly/` are original works produced exclusively for `figther-ai` (`technic`). Zero proprietary assets from *Tree of Savior* or any third-party commercial game were extracted, ripped, or redistributed.

---

## 1. Original Textures, Foliage Atlases & Character Map Upgrades

| Repository Path | Dimensions | Format | Creation Method / Processing Pipeline | Target Material / Role | License & Provenance |
| --- | --- | --- | --- | --- | --- |
| `public/assets/painterly/terrain/golden_glade_sky.jpg` | 1376×768 | JPEG (sRGB) | Original hand-painted style AI panorama generation (`Painterly Sky Panorama Artist`) | `THEMES.golden_glade.skyPath` backdrop | Original project asset (`figther-ai`) |
| `public/assets/painterly/terrain/courtyard_medallion.jpg` | 1024×1024 | JPEG (sRGB) | Original hand-painted stone medallion generation (`Painterly Courtyard Texture Artist`) | `createGoldenTerrainMaterial()` center plaza (`r < 5.7m`) | Original project asset (`figther-ai`) |
| `public/assets/painterly/terrain/meadow_grass.jpg` | 1024×1024 | JPEG (sRGB) | Original seamless hand-painted meadow grass generation (`Painterly Meadow Texture Artist`) | Dual-rotated world-UV meadow base layer | Original project asset (`figther-ai`) |
| `public/assets/painterly/terrain/mossy_stone_path.jpg` | 1024×1024 | JPEG (sRGB) | Original seamless cobblestone path generation (`Painterly Stone Path Texture Artist`) | Winding SW–NE stone trail + sanctuary spur | Original project asset (`figther-ai`) |
| `public/assets/painterly/terrain/worn_dirt_gravel.jpg` | 1024×1024 | JPEG (sRGB) | Original seamless earth & pebble path generation (`Painterly Dirt Gravel Texture Artist`) | Soft trail shoulder + bark/stone grain source | Original project asset (`figther-ai`) |
| `public/assets/painterly/terrain/forest_moss.jpg` | 1024×1024 | JPEG (sRGB) | Original seamless moss & clover carpet generation (`Painterly Moss Texture Artist`) | Meadow moss patches + boulder moss blending | Original project asset (`figther-ai`) |
| `public/assets/painterly/foliage/canopy_clusters.png` | 1024×1024 | PNG RGBA | Original 2×2 painted broadleaf clusters processed through [tools/art/process_foliage_atlas.ps1](../../tools/art/process_foliage_atlas.ps1) (magenta key removal, spill suppression, 3-pass RGB edge dilation) | `createPainterlyTree()` alpha-cutout canopy cards + depth shadow cutouts | Original project asset (`figther-ai`) |
| `public/assets/painterly/foliage/vegetation_cards.png` | 1024×1024 | PNG RGBA | Original 2×2 grass/fern/shrub/ivy cards processed through [tools/art/process_foliage_atlas.ps1](../../tools/art/process_foliage_atlas.ps1) | Instanced ground foliage clusters & sanctuary archway ivy drapes | Original project asset (`figther-ai`) |
| `public/assets/painterly/props/sanctuary_stone.jpg` | 1024×1024 | JPEG (sRGB) | Original procedural FBM ashlar masonry + mineral brushwork synthesized by [tools/art/build_prop_textures.ps1](../../tools/art/build_prop_textures.ps1) | Carved sanctuary archway voussoirs, pilasters, plinths, and stone lanterns | Original project asset (`figther-ai`) |
| `public/assets/painterly/props/mossy_boulder.jpg` | 1024×1024 | JPEG (sRGB) | Original procedural FBM granite facets blended with `forest_moss.jpg` via [tools/art/build_prop_textures.ps1](../../tools/art/build_prop_textures.ps1) | Perimeter FBM-sculpted boulder clusters (`createMossyBoulder`) | Original project asset (`figther-ai`) |
| `public/assets/painterly/props/tree_bark.jpg` | 1024×1024 | JPEG (sRGB) | Original vertical-grain oak bark ridge & furrow synthesis via [tools/art/build_prop_textures.ps1](../../tools/art/build_prop_textures.ps1) | Tapered spline `TubeGeometry` trunks & boughs | Original project asset (`figther-ai`) |
| `public/assets/painterly/characters/knight/knight_body_painterly.png` | 1024×1024 | PNG (sRGB) | Non-destructive UV-locked bilateral denoise + palette harmony pass via [tools/art/upgrade_knight_textures.ps1](../../tools/art/upgrade_knight_textures.ps1) on existing repo GLB texture | `KnightBodyToSMat` painterly mode override (`flipY = false`) | Non-destructive texture pass on existing project character GLB (`hero-knight.glb`) |
| `public/assets/painterly/characters/knight/knight_helmet_painterly.png` | 512×512 | PNG (sRGB) | Same UV-locked non-destructive enhancement pass | `KnightHelmetToSMat` painterly mode override | Non-destructive texture pass on existing project gear GLB (`knight-gear.glb`) |
| `public/assets/painterly/characters/knight/knight_shield_painterly.png` | 512×512 | PNG (sRGB) | Same UV-locked non-destructive enhancement pass | `KnightShieldToSMat` painterly mode override | Non-destructive texture pass on existing project gear GLB (`knight-gear.glb`) |
| `public/assets/painterly/characters/knight/knight_sword_painterly.png` | 512×512 | PNG (sRGB) | Same UV-locked non-destructive enhancement pass | `KnightSwordToSMat` painterly mode override | Non-destructive texture pass on existing project gear GLB (`knight-gear.glb`) |

---

## 2. Reproducibility Scripts & Non-Destructive Guarantees

- **Original GLBs Untouched**: `public/assets/models/hero-knight.glb` and `public/assets/models/knight-gear.glb` (skeletons, rigs, animations, skin weights, and embedded baseline maps) remain unmodified. Switching `shader.mode` to `'original'` restores the exact unmodified `origMat` on every mesh.
- **Asset Processing Scripts (`tools/art/`)**:
  - [tools/art/process_foliage_atlas.ps1](../../tools/art/process_foliage_atlas.ps1): Deterministic `.NET System.Drawing` magenta chroma-key removal + green spill cleanup + RGB dilation.
  - [tools/art/build_prop_textures.ps1](../../tools/art/build_prop_textures.ps1): Deterministic C# pixel-level FBM brushstroke generator for stonework, mossy boulders, and oak bark.
  - [tools/art/upgrade_knight_textures.ps1](../../tools/art/upgrade_knight_textures.ps1): Deterministic bilateral cleanup and cool-crevice / gold-trim tonal lift for Knight textures.
