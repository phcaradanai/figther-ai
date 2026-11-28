# คู่มือ Art & Combat Lab 2.0 (`/dev/art-combat-lab.html`)

หน้า Lab สำหรับปรับแต่ง ตรวจเทียบ และส่งต่อค่า **Painterly Art Pipeline** (วัสดุ เชดเดอร์ แสง กล้อง สิ่งแวดล้อม และ Post-FX) ร่วมกับเกมจริงแบบ **Before | After** บนฉาก `Golden Glade` และ `Sky Temple`

> ดูเอกสารทิศทางศิลปะและประวัติการทดลองฉบับเต็มได้ที่ [painterly-art-direction.md](painterly-art-direction.md) และ [painterly-art-history.md](painterly-art-history.md)

## 1. วิธีเปิดใช้งาน
1. รันเซิร์ฟเวอร์เกมเดิมจากรากโปรเจกต์:
   ```powershell
   npm start
   ```
2. เปิด Chrome ไปที่:
   - `http://localhost:3000/dev/art-combat-lab.html` (หรือพอร์ตที่ตั้งไว้เช่น `:3010`)

## 2. โหมดเทียบภาพและคีย์ลัด (Comparison Workspace)
- `1` — **Split**: ตัวแบ่งเทียบ Before (Original) | After (Active Preset) แบบลากปรับตำแหน่งได้
- `2` — **Side-by-Side**: เทียบ 2 ช่องคู่กัน (ซิงค์กล้อง แอนิเมชัน และท่าทาง)
- `3` — **Single**: แสดงเฉพาะ Preset ปัจจุบันเต็มจอ
- `4` — **Original**: แสดงผล Original Baseline เต็มจอ
- `5` — **A | B | C**: โหมดเทียบ 3 ช่องเดิมเพื่อความเข้ากันได้ย้อนหลัง
- `[` — เปิด/ซ่อนแผง Inspector ด้านขวา
- `Ctrl+Z` / `Ctrl+Y` — Undo / Redo การปรับแต่ง
- `R` — เล่นซ้ำ, `P` / `Space` — หยุด/เล่นต่อ, `,` / `.` — ถอย/เดินทีละ 1 เฟรม
- **ลากเมาส์** บน Viewport เพื่อหมุนมุมกล้อง (Orbit) และ **Scroll** เพื่อซูม, **Capture PNG** เพื่อบันทึกภาพความละเอียดเต็ม

## 3. แผงควบคุม Real-time (6 แท็บ) & Preset Management
- **Material**: ปรับแยกทุกพื้นผิว (Global หรือแยก Mesh เกราะ/ดาบ/โล่/ผ้าคลุม/ผิว), Tint, Texture Intensity, Roughness, Metallic, Specular, Painted AO, Filtering, Shadow Lift, Surface Separation
- **Shader**: สลับ Painterly / Original fallback, Soft Shading, Diffuse Response, Shadow Softness, Shadow/Highlight Tint, AO, Rim Light, Brush Grain, Color Variation, Outline, Ramp
- **Light**: Time-of-Day presets, Sun Azimuth/Elevation/Color/Intensity, Ambient, Hemisphere, Ground Bounce, Contact Shadow, Shadow Softness, Env IBL
- **Camera**: สลับ Perspective / Orthographic, Elevation, Azimuth, Distance, FOV, Ortho Zoom, Framing Y, Follow Smoothing
- **Env**: สลับฉาก (`Golden Glade`, `Sky Temple`, `Mossgate Ruins`), Ground/Prop Tint, Grass Colors & Density, Prop Visibility, Fog, Atmospheric Depth, Wind, Ambient Particles
- **Post**: Exposure, Contrast, Saturation, Temperature, Tint, Screen-Space AO, Bloom, Vignette, FXAA, Color Grading Lift/Gain และตัวเลือกทดลอง **3D vs Baked 2D Sprite Benchmark**
- **Apply to Game**: บันทึกลง `localStorage` และส่งค่าไปยัง `/api/painterly-presets` ([painterly_presets.json](../../public/assets/presets/painterly_presets.json)) เพื่อใช้ในเกมจริง (`/?renderer=3d`) ทันที

## 4. ฉากทดสอบ (Scenarios)
- **`golden_duel`** (`Golden Glade · Duel`): ฉาก Golden Scene ประลองมาตรฐาน Knight vs Ninja
- **`golden_playable`** (`Golden Glade · Playable`): โหมดบังคับเล่นจริง WASD เดิน · J ตีคอมโบ · K กระโดด · L ป้องกัน
- **`golden_showcase`** (`Golden Glade · Walk`): เดินวนตรวจแสงเงาและการแยกผิววัสดุ
- **`hit` / `block` / `miss` / `attack2_hit`**: ฉากเทียบผลต่อสู้และ `attack2_ik_r2` บน `Sky Temple` เดิม
