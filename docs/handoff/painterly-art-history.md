# Painterly Art Pipeline — Experiment History & Visual Evidence

Chronological log of experiments, visual comparisons, rejected approaches, and the 3D-vs-2D-Sprite benchmark for `figther-ai`.

---

## 1. Visual Evidence Index

### Phase 3 — Character Illustration, Three-Way Research & Living Diorama (`docs/handoff/evidence/painterly-phase3/`)

| Shot | View & Context | Evidence File |
| --- | --- | --- |
| Approach A (`cam=13`) | Phase 2 `Painterly 3D` Iron Knight (`setTextureVariant('phase2')`, `Total 105c`) | [01_compare_A_phase2_knight_cam13.png](evidence/painterly-phase3/01_compare_A_phase2_knight_cam13.png) |
| Approach B (`cam=13`) | Phase 3 UV-repainted Illustrated 3D Knight (`Total 105c`, sepia seams, matte cloth/blade) | [02_compare_B_phase3_knight_cam13.png](evidence/painterly-phase3/02_compare_B_phase3_knight_cam13.png) |
| Approach C (`cam=13`) | Illustrated `512×512` 2D Sprite (`Kuwahara + Sobel ink`) next to Approach B (`Total 118c`) | [03_compare_C_2d_sprite_idle_cam13.png](evidence/painterly-phase3/03_compare_C_2d_sprite_idle_cam13.png) |
| Approach B vs C Turn (`az=105`) | Turning azimuth inspection showing 3D parallax & grounded shadows vs billboard (`Total 117c`) | [04_compare_B_vs_C_rotated_az105.png](evidence/painterly-phase3/04_compare_B_vs_C_rotated_az105.png) |
| Approach B vs C Attack (`t=0.44`) | Mid-swing `attack1` comparison with calligraphic sword ribbon (`Total 133c`) | [05_compare_B_vs_C_attack_t044.png](evidence/painterly-phase3/05_compare_B_vs_C_attack_t044.png) |
| Living Diorama (`cam=41`) | Golden Glade After: perimeter ruins seated on terrain mounds, cool outer shade washes (`Total 111c`) | [06_golden_glade_after_cam41.png](evidence/painterly-phase3/06_golden_glade_after_cam41.png) |
| Split Before/After (`cam=41`) | Side-by-side Split Original Baseline vs Phase 3 Painterly (`Total 192c`) | [07_golden_glade_split_cam41.png](evidence/painterly-phase3/07_golden_glade_split_cam41.png) |
| Illustrated VFX (`cam=24`) | Calligraphic `SwordTrail`, gouache dust, crescent impact & warm amber slash (`Total 116c`) | [08_illustrated_vfx_slash_cam24.png](evidence/painterly-phase3/08_illustrated_vfx_slash_cam24.png) |
| Scaling Benchmark (4 Fighters) | 4 combatants in Golden Glade (`Scene 106c / Total 146c`, 60 FPS) | [09_perf_4_combatants_cam41.png](evidence/painterly-phase3/09_perf_4_combatants_cam41.png) |
| Scaling Benchmark (8 Fighters) | 8 combatants in Golden Glade (`Scene 154c / Total 214c`, 60 FPS) | [10_perf_8_combatants_cam41.png](evidence/painterly-phase3/10_perf_8_combatants_cam41.png) |
| Live Game (`/?renderer=3d`) | Golden Glade in live arena with Iron Knight Excalibur Wave VFX & HUD | [11_live_game_golden_glade.png](evidence/painterly-phase3/11_live_game_golden_glade.png) |
| Motion Rig Lab Regression | Zero-regression verification of `/dev/motion-rig-lab.html` (`attack2_ik_r2`) | [12_motion_rig_lab_regression.png](evidence/painterly-phase3/12_motion_rig_lab_regression.png) |

### Phase 2 — Production Hand-Painted Art & Controlled Comparisons (`docs/handoff/evidence/painterly-phase2/`)

| Shot | View & Context | Evidence File |
| --- | --- | --- |
| Controlled Before (`cam=41`) | `Original Baseline` at gameplay scale (`0.15s`, `348c / 87,652t`) | [01_before_original_cam41.png](evidence/painterly-phase2/01_before_original_cam41.png) |
| Controlled After (`cam=41`) | `Painterly Fantasy` at gameplay scale (`0.15s`, `Scene 348c / Total 706c`, `AO 0.24`, `Bloom 0.06`) | [02_after_painterly_fantasy_cam41.png](evidence/painterly-phase2/02_after_painterly_fantasy_cam41.png) |
| Split Comparison (`cam=41`) | Side-by-side Split Before vs After at `0.15s` | [03_split_before_after_cam41.png](evidence/painterly-phase2/03_split_before_after_cam41.png) |
| Combat Contact (`cam=41`) | `attack1` hit flash & de-overlapped floating damage (`0.44s`) | [04_combat_contact_cam41.png](evidence/painterly-phase2/04_combat_contact_cam41.png) |
| Close-Up Before (`cam=13`) | `Original Baseline` Knight armor, cape, and plaza (`0.15s`) | [05_before_original_closeup_cam13.png](evidence/painterly-phase2/05_before_original_closeup_cam13.png) |
| Close-Up After (`cam=13`) | `Painterly Fantasy` Knight upgraded albedo + Depth-Aware AO (`0.15s`) | [06_after_painterly_closeup_cam13.png](evidence/painterly-phase2/06_after_painterly_closeup_cam13.png) |
| 512×512 Sprite vs 3D (`cam=13`) | Live 3D Knight beside `512×512` baked sprite twin | [07_sprite_512_vs_3d_closeup.png](evidence/painterly-phase2/07_sprite_512_vs_3d_closeup.png) |
| Warm Storybook (`cam=41`) | Golden-hour preset on upgraded Golden Glade | [08_preset_warm_storybook.png](evidence/painterly-phase2/08_preset_warm_storybook.png) |
| Soft Watercolor (`cam=41`) | High-key watercolor/gouache preset on upgraded Golden Glade | [09_preset_soft_watercolor.png](evidence/painterly-phase2/09_preset_soft_watercolor.png) |
| Woodland Fantasy (`cam=41`) | Woodland glade preset with cool mossy shadows | [10_preset_woodland_fantasy.png](evidence/painterly-phase2/10_preset_woodland_fantasy.png) |
| Live Game (`/?renderer=3d`) | Golden Glade in live arena with Iron Knight skill VFX & HUD | [11_live_game_golden_glade.png](evidence/painterly-phase2/11_live_game_golden_glade.png) |
| Motion Rig Lab Regression | Zero-regression check of `/dev/motion-rig-lab.html` (`attack2_ik_r2`) | [12_motion_rig_lab_regression.png](evidence/painterly-phase2/12_motion_rig_lab_regression.png) |

### Phase 1 — Pipeline Baseline (`docs/handoff/evidence/painterly-pipeline/`)

| Shot | View & Context | Evidence File |
| --- | --- | --- |
| Baseline Lab | Pre-upgrade A/B/C Sky Temple at `cam=41` | [00_baseline_lab_stand_cam41.png](evidence/painterly-pipeline/00_baseline_lab_stand_cam41.png) |
| Baseline Game | Pre-upgrade `/?renderer=3d` live arena | [00_baseline_live_game.png](evidence/painterly-pipeline/00_baseline_live_game.png) |
| Golden Split (`cam=41`) | Before (Original) \| After (Painterly Fantasy) in Golden Glade | [01_golden_split_cam41.png](evidence/painterly-pipeline/01_golden_split_cam41.png) |
| Golden Close-Up (`cam=13`) | Armor, cape, gold trim, leather & silhouette contour detail | [02_golden_split_closeup_cam13.png](evidence/painterly-pipeline/02_golden_split_closeup_cam13.png) |
| Warm Storybook Combat | Side-by-side Before vs Warm Storybook on hit frame | [03_warm_storybook_side_hit.png](evidence/painterly-pipeline/03_warm_storybook_side_hit.png) |
| Soft Watercolor | High-key airy watercolor/gouache wash preset | [04_soft_watercolor_single.png](evidence/painterly-pipeline/04_soft_watercolor_single.png) |
| Woodland Fantasy | Sunlit forest glade preset with dense grass & cool moss shadows | [05_woodland_fantasy_single.png](evidence/painterly-pipeline/05_woodland_fantasy_single.png) |
| Orthographic Framing | Synchronized Orthographic 2.5D projection check | [06_painterly_orthographic.png](evidence/painterly-pipeline/06_painterly_orthographic.png) |
| 3D vs Sprite Benchmark | Real-time 3D Knight beside `256×256` baked sprite twin | [07_3d_vs_sprite_benchmark.png](evidence/painterly-pipeline/07_3d_vs_sprite_benchmark.png) |
| Golden Playable Sandbox | Interactive WASD + J/K/L combat in Golden Glade | [08_golden_playable_combat.png](evidence/painterly-pipeline/08_golden_playable_combat.png) |
| Sky Temple Hit (`0.43s`) | Side-by-side Original vs Painterly Fantasy on Sky Temple | [09_sky_temple_side_hit.png](evidence/painterly-pipeline/09_sky_temple_side_hit.png) |
| Live Game (`/?renderer=3d`) | Golden Glade + Painterly Fantasy running live with bots & VFX | [10_live_game_golden_glade.png](evidence/painterly-pipeline/10_live_game_golden_glade.png) |
| Motion Rig Lab Check | Zero-regression verification of `/dev/motion-rig-lab.html` | [11_motion_rig_lab_regression.png](evidence/painterly-pipeline/11_motion_rig_lab_regression.png) |

---

## 2. Experiment Log & Rejected Approaches

### Experiment 1 — Legacy `art_tone_shader.js` ("ลดโทน 3D" Proof)
- **Hypothesis**: Override fragment output directly via hardcoded Knight steel/tan/cloth palette remapping and fixed `uLightDir`.
- **Outcome (Rejected)**:
  - Discarded `reflectedLight`, breaking real directional shadow reception and scene lighting changes.
  - Hardcoded luma remapping bleached Knight's helmet and pauldrons chalk-white (`00_baseline_lab_stand_cam41.png`, panels B/C).
  - Could not generalize cleanly to Ninja, Mage, Cowboy, Samurai, or procedural gear.
- **Replacement**: `MeshStandardMaterial` `onBeforeCompile` injection in `public/js/three/painterly_shader.js` that preserves real `reflectedLight` + shadows + `emissive` hit-flashes, lifts dark shadows via a non-bleaching S-curve, separates surface roles, and adds warm/cool split shading.

### Experiment 2 — Golden Glade Stepping-Stone Cylinders & Specular Grass
- **First Iteration**: Used 3D heptagon `CylinderGeometry` discs along the path and `MeshStandardMaterial` (`roughness: 0.92`) on grass tufts (`00` internal review).
- **Finding**: 3D discs read as flat yellow coins over overlapping brown ovals, grass poked through slabs, and default specular/IBL gave grass blades a pale gray glare.
- **Refinement (Accepted)**:
  - Painted organic irregular flagstones directly onto the `1024×1024` gouache floor texture with soft drop-shadow borders and earth washes.
  - Replaced protruding path discs with two subtle stone garden lantern posts beside the path.
  - Lowered grass `envMapIntensity` to `0.05` (`roughness: 1.0`), tuned lush olive-sage tones (`#5f7d40` → `#9db360`), excluded grass spawns from the stone path and tree trunks, and repositioned the NW Sanctuary Archway to `(-7.2, 0, -8.8)` at `0.84` scale so it frames cleanly inside `cam=41`.

### Experiment 3 — Split-Divider 2D Overlay & Composer Scissor Alignment
- **First Iteration**: Drew `drawOverlayForPass` on the Before pass using `vx=0, vw=splitPx`, causing duplicate shifted nameplates left of the divider.
- **Fix (Accepted)**: Projected both passes against full viewport width `(0, w)` while clipping `octx` to `[0, splitPx]` (Before) and `[splitPx, w]` (After), and blitted `EffectComposer` output through a clean viewport quad (`renderPostToViewport`) with accurate `renderPass` call/triangle capture.

### Experiment 4 — Phase 3 Illustrated Sprite Filter & Outline Stage Caching
- **Hypothesis**: Compare Phase 2 `Painterly 3D` (A), Phase 3 `UV-Repainted 3D` (B), and an additional `512×512` `IllustratedSpriteShader` 2D pass (4-quadrant Kuwahara brush + depth/luminance Sobel sepia ink + paper grain) (C), while eliminating the 706-draw-call duplication across shadow/outline passes.
- **Finding**:
  - `PainterlyOutlinePass` was previously re-rendering the entire `stageGroup` depth pass and triggering `shadowMap.autoUpdate` on secondary passes; reusing `sceneDepthTex` via `maskDepthTestMat` and instancing/merging Golden Glade foliage & masonry cut Total Draw Calls from **706** down to **111** (`Geo 230 -> 43`).
  - Approach C's `Kuwahara + Sobel ink` filter looks crisp and storybook-painted at its baked camera angle (`03_compare_C_2d_sprite_idle_cam13.png`), but breaks down when orbiting (`04_compare_B_vs_C_rotated_az105.png`) due to billboard flatness, missing live ground contact shadows, missing dynamic directional rim/specular shifts, and prohibitive multi-gear frame memory.

---

## 3. 3D vs Baked 2D Sprite Evaluation (Phase 2) & Three-Way Phase 3 Verdict

Evaluated across Approach **A** (Phase 2 Painterly 3D), **B** (Phase 3 UV-Repainted Illustrated 3D), and **C** (`512×512` Kuwahara+Sobel Illustrated 2D Sprite) using `setCharCompareMode('A'|'B'|'C')` in Art & Combat Lab 2.0 ([01](evidence/painterly-phase3/01_compare_A_phase2_knight_cam13.png), [02](evidence/painterly-phase3/02_compare_B_phase3_knight_cam13.png), [03](evidence/painterly-phase3/03_compare_C_2d_sprite_idle_cam13.png), [04](evidence/painterly-phase3/04_compare_B_vs_C_rotated_az105.png), [05](evidence/painterly-phase3/05_compare_B_vs_C_attack_t044.png)):

| Criterion | Approach A (Phase 2 3D) | Approach B (Phase 3 UV-Repainted 3D) | Approach C (512×512 Kuwahara+Ink 2D Sprite) |
| --- | --- | --- | --- |
| **Idle & Detail Cohesion** | Clean but smoother 3D cloth/sword gradients | Crisp sepia seams, honey-gold trim, royal cerulean cape folds, matte blade ridge matching Golden Glade | Strong painted silhouette at baked angle, slight edge shimmer on fine trim |
| **Movement & Attack Sync** | Smooth 60 FPS continuous IK | Smooth 60 FPS IK + continuous calligraphic `SwordTrail` attachment | Requires high-frame animation atlas baking; decouples 3D ribbon attachment |
| **Turning (`az=105`)** | True continuous 3D parallax | True continuous 3D parallax | Flat billboard card skews relative to scene (`04_compare_B_vs_C_rotated_az105.png`) |
| **Silhouette & Lighting** | Dynamic shadow & rim (`0.75px` sepia ink) | Dynamic shadow, cool periwinkle cavity AO, matte cloth response & crisp sepia contour | Baked directional lighting freezes when character rotates or crosses warm/cool terrain washes |
| **Draw Calls & Memory** | `Scene 76c / Total 105c` (`Geo 43`) | `Scene 76c / Total 105c` (`+4` compact PNGs, `Geo 43`) | `Scene 89c / Total 118c` for 1 twin; scaling to 10 heroes × 4 gear slots demands GBs of atlases |
| **Production Cost** | Low | Moderate (one-time offline UV bake per character) | Prohibitive (combinatorial multi-slot gear & angle baking) |

- **Decision**: **Adopt Approach B (UV-repainted real-time 3D + illustration shading)** for production; retain Approach A (`phase2/`) as non-destructive comparison reference and keep Approach C inside Lab R&D only.
