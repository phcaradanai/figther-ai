# Painterly Art Pipeline — Experiment History & Visual Evidence

Chronological log of experiments, visual comparisons, rejected approaches, and the 3D-vs-2D-Sprite benchmark for `figther-ai`.

---

## 1. Visual Evidence Index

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

---

## 3. 3D vs Baked 2D Sprite Evaluation

Evaluated using the built-in **3D vs Baked 2D Sprite Benchmark** (`#chkSpriteEval` in Lab 2.0, [07_3d_vs_sprite_benchmark.png](evidence/painterly-pipeline/07_3d_vs_sprite_benchmark.png)):
- **Observed**: Baking the posed `ChibiView` into a `256×256` billboard sprite reduces per-character rendering to 1 draw call with a crisp silhouette.
- **Trade-offs**:
  1. **Lighting & Shadows**: Baked sprites cannot receive real-time directional shadows, ground bounce tint shifts, or dynamic lantern/VFX illumination from the arena.
  2. **Camera & Mix-and-Match Gear**: Supporting arbitrary camera azimuth/elevation, 10 heroes × 4 transferable gear slots (weapons, helmets, capes), and smooth 60 FPS IK combat (`attack2_ik_r2`) would require baking thousands of sprite frames per loadout.
  3. **Performance**: Real-time 3D `Painterly Fantasy` already sustains **60 FPS (16.7 ms)** at **52 draw calls**.
- **Decision**: **Keep real-time 3D painterly rendering**; do not migrate characters to 2D sprites.
