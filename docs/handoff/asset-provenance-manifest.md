# Painterly Asset Provenance & Licensing Manifest

All Phase 2 and Phase 3 painterly assets created under `public/assets/painterly/` are original works produced exclusively for `figther-ai` (`technic`). Zero proprietary assets from *Tree of Savior* or any third-party commercial game were extracted, ripped, or redistributed.

---

## 0. Generation Providers, Source Models & Licensing Terms

- **AI Generation Provider**: Google Antigravity built-in Gemini image generation (`image-generator` subagent) used strictly for original stylized textures and foliage atlases (zero copyrighted reference sampling). Prompt themes specified hand-painted watercolor/gouache brush textures, warm sunlit cream/olive-gold meadow tones, cool slate-periwinkle moss shadows, seamless stone/gravel/moss surfaces, and isolated magenta-key botanical clusters.
- **Deterministic Scripted Bakes (`tools/art/`)**: Node.js (`repaint_knight_uv.mjs`) + compiled C# `.NET System.Drawing` (`process_foliage_atlas.ps1`, `build_prop_textures.ps1`, `upgrade_knight_textures.ps1`, `bake_knight_painterly.ps1`) running offline on CPU.
- **Immutable Project Character Source GLBs**: `public/assets/models/hero-knight.glb` (`node_0`, `KnightCapeMesh`) and `public/assets/models/knight-gear.glb` (`KnightHelmetMesh`, `KnightShieldMesh`, `KnightSwordMesh`). Geometry, skeletons, skin weights, and embedded baseline JPEGs remain untouched.
- **Commercial Usage & Ownership**: Original project assets generated and synthesized specifically for `figther-ai` (`technic`) under repository ownership, cleared for internal and commercial distribution alongside the repository without third-party proprietary asset encumbrances.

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
| `public/assets/painterly/characters/knight/knight_body_painterly.png` | 1024×1024 | PNG (sRGB) | UV-aware 3D mesh bake via [tools/art/repaint_knight_uv.mjs](../../tools/art/repaint_knight_uv.mjs) + [tools/art/bake_knight_painterly.ps1](../../tools/art/bake_knight_painterly.ps1) over immutable `hero-knight.glb` baseline (`node_0`, `KnightCapeMesh`): sepia ink seams, cool periwinkle cavity AO, cream bevel strokes, honey-gold trim, royal cerulean cape folds, 4-pass UV dilation | `KnightBodyToSMat` `phase3` override (`flipY = false`) | Non-destructive UV repaint over project `hero-knight.glb` |
| `public/assets/painterly/characters/knight/knight_helmet_painterly.png` | 512×512 | PNG (sRGB) | Same UV-baked 3D crease/ridge/AO pipeline (`KnightHelmetMesh`) | `KnightHelmetToSMat` `phase3` override | Non-destructive UV repaint over project `knight-gear.glb` |
| `public/assets/painterly/characters/knight/knight_shield_painterly.png` | 512×512 | PNG (sRGB) | Same UV-baked pipeline (`KnightShieldMesh`) | `KnightShieldToSMat` `phase3` override | Non-destructive UV repaint over project `knight-gear.glb` |
| `public/assets/painterly/characters/knight/knight_sword_painterly.png` | 512×512 | PNG (sRGB) | Same UV-baked pipeline (`KnightSwordMesh`): matte slate-teal blade + pale center ridge | `KnightSwordToSMat` `phase3` override | Non-destructive UV repaint over project `knight-gear.glb` |
| `public/assets/painterly/characters/knight/phase2/knight_*_painterly.png` | 1024 / 512 | PNG (sRGB) | Preserved Phase 2 bilateral denoise snapshots used by `setTextureVariant('phase2')` for A/B/C comparison | Approach A (`Phase 2`) reference textures | Non-destructive Phase 2 snapshot |

---

## 2. Reproducibility Scripts & Non-Destructive Guarantees

- **Original GLBs Untouched**: `public/assets/models/hero-knight.glb` and `public/assets/models/knight-gear.glb` (skeletons, rigs, animations, skin weights, and embedded baseline maps) remain unmodified. Switching `shader.mode` to `'original'` restores the exact unmodified `origMat` on every mesh.
- **Asset Processing Scripts (`tools/art/`)**:
  - [tools/art/process_foliage_atlas.ps1](../../tools/art/process_foliage_atlas.ps1): Deterministic `.NET System.Drawing` magenta chroma-key removal + green spill cleanup + RGB dilation.
  - [tools/art/build_prop_textures.ps1](../../tools/art/build_prop_textures.ps1): Deterministic C# pixel-level FBM brushstroke generator for stonework, mossy boulders, and oak bark.
  - [tools/art/upgrade_knight_textures.ps1](../../tools/art/upgrade_knight_textures.ps1): Phase 2 deterministic bilateral cleanup and cool-crevice / gold-trim tonal lift for Knight textures.
  - [tools/art/repaint_knight_uv.mjs](../../tools/art/repaint_knight_uv.mjs): Phase 3 GLB parser & UV-space 3D geometry guide baker (`CreaseInk`, `GeoAO`, `ConvexRidge`, `UpLight`, `PartMask`) reading `hero-knight.glb` and `knight-gear.glb` without altering them.
  - [tools/art/bake_knight_painterly.ps1](../../tools/art/bake_knight_painterly.ps1): Phase 3 compiled C# UV-guided painterly baker producing the illustrated `knight_{body,helmet,shield,sword}_painterly.png` maps with 4-pass UV gutter dilation.
