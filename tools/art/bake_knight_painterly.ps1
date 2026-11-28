Add-Type -AssemblyName System.Drawing

$scratchRoot = "C:\Users\phcar\.gemini\antigravity\brain\091895a8-11ab-4cff-a9c6-4eea4f5db074\scratch\phase3_knight"
$baselineDir = "$scratchRoot\baseline"
$bakedDir = "$scratchRoot\baked"
$outDir = "public\assets\painterly\characters\knight"
[System.IO.Directory]::CreateDirectory($outDir) | Out-Null

$cs = @"
using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;

public static class KnightPainterlyBaker {
    static float Clamp01(float x) { return x < 0f ? 0f : (x > 1f ? 1f : x); }
    static float Lerp(float a, float b, float t) { return a + (b - a) * t; }
    static float SmoothStep(float e0, float e1, float x) {
        float t = Clamp01((x - e0) / (e1 - e0));
        return t * t * (3f - 2f * t);
    }

    static float Hash2(int x, int y, int seed) {
        uint h = (uint)(x * 374761393 + y * 668265263 + seed * 1442695041);
        h = (h ^ (h >> 13)) * 1274126177u;
        return ((h ^ (h >> 16)) & 0x00FFFFFFu) / 16777216f;
    }

    static float ValueNoise(float x, float y, int seed) {
        int ix = (int)Math.Floor(x), iy = (int)Math.Floor(y);
        float fx = x - ix, fy = y - iy;
        float sx = fx * fx * (3f - 2f * fx);
        float sy = fy * fy * (3f - 2f * fy);
        float n00 = Hash2(ix, iy, seed), n10 = Hash2(ix + 1, iy, seed);
        float n01 = Hash2(ix, iy + 1, seed), n11 = Hash2(ix + 1, iy + 1, seed);
        return Lerp(Lerp(n00, n10, sx), Lerp(n01, n11, sx), sy);
    }

    static float BrushFbm(float u, float v, float scaleX, float scaleY, int seed) {
        float n1 = ValueNoise(u * scaleX, v * scaleY, seed);
        float n2 = ValueNoise(u * scaleX * 2.13f + 5.1f, v * scaleY * 2.13f + 2.7f, seed + 17);
        return n1 * 0.65f + n2 * 0.35f;
    }

    static void RgbToHsl(float r, float g, float b, out float h, out float s, out float l) {
        float max = Math.Max(r, Math.Max(g, b));
        float min = Math.Min(r, Math.Min(g, b));
        l = (max + min) * 0.5f;
        float d = max - min;
        if (d < 1e-5f) { h = 0f; s = 0f; return; }
        s = l > 0.5f ? d / (2f - max - min) : d / (max + min);
        if (max == r) h = ((g - b) / d + (g < b ? 6f : 0f)) / 6f;
        else if (max == g) h = ((b - r) / d + 2f) / 6f;
        else h = ((r - g) / d + 4f) / 6f;
    }

    static float[] LoadBaselineRgb(string imgPath, int expectedSize) {
        using (var src = new Bitmap(imgPath))
        using (var bmp = new Bitmap(expectedSize, expectedSize, PixelFormat.Format24bppRgb)) {
            using (var g = Graphics.FromImage(bmp)) {
                g.InterpolationMode = System.Drawing.Drawing2D.InterpolationMode.HighQualityBicubic;
                g.DrawImage(src, 0, 0, expectedSize, expectedSize);
            }
            var bd = bmp.LockBits(new Rectangle(0, 0, expectedSize, expectedSize), ImageLockMode.ReadOnly, PixelFormat.Format24bppRgb);
            byte[] raw = new byte[bd.Stride * expectedSize];
            Marshal.Copy(bd.Scan0, raw, 0, raw.Length);
            bmp.UnlockBits(bd);
            float[] rgb = new float[expectedSize * expectedSize * 3];
            for (int y = 0; y < expectedSize; y++) {
                int row = y * bd.Stride;
                int dst = y * expectedSize * 3;
                for (int x = 0; x < expectedSize; x++) {
                    rgb[dst + x * 3 + 0] = raw[row + x * 3 + 2] / 255f;
                    rgb[dst + x * 3 + 1] = raw[row + x * 3 + 1] / 255f;
                    rgb[dst + x * 3 + 2] = raw[row + x * 3 + 0] / 255f;
                }
            }
            return rgb;
        }
    }

    // Joint-bilateral filter smoothing JPEG block noise inside uniform color islands without blurring material edges
    static float[] BilateralClean(float[] src, byte[] geoRgba, int S, int radius) {
        float[] dst = new float[S * S * 3];
        for (int y = 0; y < S; y++) {
            for (int x = 0; x < S; x++) {
                int i0 = (y * S + x) * 3;
                float r0 = src[i0], g0 = src[i0 + 1], b0 = src[i0 + 2];
                float sr = 0, sg = 0, sb = 0, sw = 0;
                for (int dy = -radius; dy <= radius; dy++) {
                    int yy = Math.Max(0, Math.Min(S - 1, y + dy));
                    for (int dx = -radius; dx <= radius; dx++) {
                        int xx = Math.Max(0, Math.Min(S - 1, x + dx));
                        if (geoRgba[(yy * S + xx) * 4 + 3] == 0 && geoRgba[(y * S + x) * 4 + 3] > 0) continue;
                        int ij = (yy * S + xx) * 3;
                        float r = src[ij], g = src[ij + 1], b = src[ij + 2];
                        float dc2 = (r - r0) * (r - r0) + (g - g0) * (g - g0) + (b - b0) * (b - b0);
                        float ds2 = (dx * dx + dy * dy) / (float)(radius * radius + 1);
                        float w = (float)Math.Exp(-dc2 * 38.0 - ds2 * 1.4);
                        sr += r * w; sg += g * w; sb += b * w; sw += w;
                    }
                }
                if (sw < 1e-4f) {
                    dst[i0] = r0; dst[i0 + 1] = g0; dst[i0 + 2] = b0;
                } else {
                    dst[i0] = sr / sw; dst[i0 + 1] = sg / sw; dst[i0 + 2] = sb / sw;
                }
            }
        }
        return dst;
    }

    static float[] DilateGutters(float[] img, byte[] maskRgba, int S, int passes) {
        float[] cur = (float[])img.Clone();
        byte[] cov = new byte[S * S];
        for (int i = 0; i < S * S; i++) cov[i] = maskRgba[i * 4 + 3] > 0 ? (byte)1 : (byte)0;

        for (int pass = 0; pass < passes; pass++) {
            float[] next = (float[])cur.Clone();
            byte[] nextCov = (byte[])cov.Clone();
            for (int y = 0; y < S; y++) {
                for (int x = 0; x < S; x++) {
                    int idx = y * S + x;
                    if (cov[idx] == 1) continue;
                    float sr = 0, sg = 0, sb = 0; int cnt = 0;
                    for (int dy = -1; dy <= 1; dy++) {
                        int yy = y + dy; if (yy < 0 || yy >= S) continue;
                        for (int dx = -1; dx <= 1; dx++) {
                            int xx = x + dx; if (xx < 0 || xx >= S) continue;
                            int ni = yy * S + xx;
                            if (cov[ni] == 1) {
                                sr += cur[ni * 3 + 0];
                                sg += cur[ni * 3 + 1];
                                sb += cur[ni * 3 + 2];
                                cnt++;
                            }
                        }
                    }
                    if (cnt > 0) {
                        next[idx * 3 + 0] = sr / cnt;
                        next[idx * 3 + 1] = sg / cnt;
                        next[idx * 3 + 2] = sb / cnt;
                        nextCov[idx] = 1;
                    }
                }
            }
            cur = next;
            cov = nextCov;
        }
        return cur;
    }

    public static void BakeTexture(string basePath, string geoPath, string maskPath, string outPath, int S, string kind) {
        byte[] geo = File.ReadAllBytes(geoPath);
        byte[] mask = File.ReadAllBytes(maskPath);
        float[] raw = LoadBaselineRgb(basePath, S);
        float[] clean = BilateralClean(raw, geo, S, 2);
        float[] res = new float[S * S * 3];

        // Compute luma + chroma gradient edges (catches painted filigree/trim borders like shield cross & gauntlets)
        float[] gradEdge = new float[S * S];
        for (int y = 1; y < S - 1; y++) {
            for (int x = 1; x < S - 1; x++) {
                int iL = (y * S + x - 1) * 3, iR = (y * S + x + 1) * 3;
                int iU = ((y - 1) * S + x) * 3, iD = ((y + 1) * S + x) * 3;
                float gx = Math.Abs(clean[iR] - clean[iL]) + Math.Abs(clean[iR + 1] - clean[iL + 1]) + Math.Abs(clean[iR + 2] - clean[iL + 2]);
                float gy = Math.Abs(clean[iD] - clean[iU]) + Math.Abs(clean[iD + 1] - clean[iU + 1]) + Math.Abs(clean[iD + 2] - clean[iU + 2]);
                gradEdge[y * S + x] = Clamp01((gx + gy) * 0.95f - 0.14f);
            }
        }

        for (int y = 0; y < S; y++) {
            float v = y / (float)S;
            for (int x = 0; x < S; x++) {
                float u = x / (float)S;
                int p = y * S + x;
                int p3 = p * 3, p4 = p * 4;

                float r = clean[p3 + 0];
                float g = clean[p3 + 1];
                float b = clean[p3 + 2];

                float edgeInk = geo[p4 + 0] / 255f;
                float geoAo = geo[p4 + 1] / 255f;
                float ridge = geo[p4 + 2] / 255f;
                float upLight = mask[p4 + 0] / 255f;
                float relH = mask[p4 + 1] / 255f;
                bool isCape = mask[p4 + 2] > 128;

                float h, s, l;
                RgbToHsl(r, g, b, out h, out s, out l);

                // Anisotropic gouache brushstroke pigment micro-variation
                float brush = BrushFbm(u, v, isCape ? 24f : 32f, isCape ? 10f : 26f, 901) - 0.5f;
                float broadWash = BrushFbm(u, v, 8f, 8f, 947) - 0.5f;

                // Lift crushed dark baseline shadows non-linearly so illustration lines remain distinguishable
                float lumBoost = 1f + (1f - SmoothStep(0.06f, 0.52f, l)) * 0.58f;
                float nr = Clamp01(r * lumBoost + 0.045f);
                float ng = Clamp01(g * lumBoost + 0.042f);
                float nb = Clamp01(b * lumBoost + 0.055f);

                bool isBlueCloth = isCape || (b > r + 0.07f && b > g + 0.01f && s > 0.18f);
                bool isGoldTrim = (!isBlueCloth && r > g * 0.98f && g > b * 1.25f && s > 0.24f && l > 0.22f);
                bool isWarmBrownOrSkin = (!isBlueCloth && !isGoldTrim && r > b + 0.06f && s > 0.14f);
                bool isSwordBlade = (kind == "sword" && !isGoldTrim && !isWarmBrownOrSkin);

                if (isSwordBlade) {
                    // Matte ToS illustrated sword: slate-teal steel blade with crisp pale center ridge highlight
                    float tonal = Clamp01(l * 0.88f + upLight * 0.14f + brush * 0.06f);
                    nr = Lerp(0.30f, 0.78f, tonal);
                    ng = Lerp(0.36f, 0.85f, tonal);
                    nb = Lerp(0.44f, 0.89f, tonal);
                    // Cool slate ambient shadow in fuller/guard recess
                    nr = Lerp(nr, 0.24f, geoAo * 0.55f);
                    ng = Lerp(ng, 0.30f, geoAo * 0.55f);
                    nb = Lerp(nb, 0.42f, geoAo * 0.55f);
                    // Crisp illustrated steel bevel stroke along blade ridge
                    nr = Lerp(nr, 0.94f, ridge * 0.78f);
                    ng = Lerp(ng, 0.96f, ridge * 0.78f);
                    nb = Lerp(nb, 0.99f, ridge * 0.78f);
                } else if (isBlueCloth) {
                    // Hand-painted royal cerulean cloak/tunic folds: indigo cavity wash + soft sky highlight
                    float foldShade = Clamp01(geoAo * 0.85f + (1f - upLight) * 0.18f);
                    float foldSun = Clamp01(upLight * 0.55f + relH * 0.25f + ridge * 0.45f);
                    nr = nr * 0.88f + 0.04f + brush * 0.045f + broadWash * 0.03f;
                    ng = ng * 0.96f + 0.05f + brush * 0.045f + broadWash * 0.03f;
                    nb = nb * 1.04f + 0.07f + brush * 0.035f + broadWash * 0.02f;
                    // Cool indigo-periwinkle fold hollows
                    nr = Lerp(nr, nr * 0.62f, foldShade * 0.65f);
                    ng = Lerp(ng, ng * 0.70f, foldShade * 0.55f);
                    nb = Lerp(nb, nb * 0.92f + 0.08f, foldShade * 0.45f);
                    // Soft sunlit sky-blue crest + cream edge catch
                    nr = Lerp(nr, Math.Min(0.88f, nr + 0.20f), foldSun * 0.40f);
                    ng = Lerp(ng, Math.Min(0.93f, ng + 0.18f), foldSun * 0.40f);
                    nb = Lerp(nb, Math.Min(0.99f, nb + 0.12f), foldSun * 0.40f);
                } else if (isGoldTrim) {
                    // Illustrated honey-gold filigree & trim
                    nr = Clamp01(nr * 1.04f + 0.08f + brush * 0.04f);
                    ng = Clamp01(ng * 0.98f + 0.04f + brush * 0.035f);
                    nb = Clamp01(nb * 0.72f + 0.01f);
                    // Warm bronze-umber crevice shading
                    nr = Lerp(nr, nr * 0.58f, geoAo * 0.65f);
                    ng = Lerp(ng, ng * 0.48f, geoAo * 0.65f);
                    nb = Lerp(nb, nb * 0.45f, geoAo * 0.65f);
                    // Pale cream-gold edge gleam
                    nr = Lerp(nr, 0.99f, ridge * 0.55f);
                    ng = Lerp(ng, 0.93f, ridge * 0.55f);
                    nb = Lerp(nb, 0.68f, ridge * 0.55f);
                } else if (isWarmBrownOrSkin) {
                    // Warm chestnut leather & luminous peach-ivory skin
                    nr = Clamp01(nr * 1.05f + 0.04f + brush * 0.035f);
                    ng = Clamp01(ng * 1.01f + 0.03f + brush * 0.030f);
                    nb = Clamp01(nb * 0.95f + 0.03f + brush * 0.025f);
                    // Cool mauve-brown shadow tint in cavities
                    nr = Lerp(nr, nr * 0.72f, geoAo * 0.58f);
                    ng = Lerp(ng, ng * 0.68f, geoAo * 0.58f);
                    nb = Lerp(nb, nb * 0.78f + 0.03f, geoAo * 0.52f);
                    // Crisp warm highlight edge
                    nr = Lerp(nr, Math.Min(0.98f, nr + 0.12f), ridge * 0.35f);
                    ng = Lerp(ng, Math.Min(0.95f, ng + 0.10f), ridge * 0.35f);
                } else {
                    // Pearl-ivory & soft lavender-silver armor plates (Signature ToS storybook knight tone)
                    float plateTone = Clamp01(l * 0.92f + 0.12f + brush * 0.045f + broadWash * 0.035f);
                    nr = Lerp(0.58f, 0.94f, plateTone);
                    ng = Lerp(0.60f, 0.92f, plateTone);
                    nb = Lerp(0.71f, 0.89f, plateTone);
                    // Painted cool periwinkle-lavender ambient occlusion shadows
                    nr = Lerp(nr, 0.44f, geoAo * 0.70f);
                    ng = Lerp(ng, 0.48f, geoAo * 0.65f);
                    nb = Lerp(nb, 0.66f, geoAo * 0.52f);
                    // Warm ivory painted plate edge highlight
                    nr = Lerp(nr, 0.99f, ridge * 0.62f);
                    ng = Lerp(ng, 0.97f, ridge * 0.62f);
                    nb = Lerp(nb, 0.90f, ridge * 0.55f);
                }

                // Hand-inked warm sepia internal detail seams (3D mesh creases + crisp material edges)
                float inkStr = Clamp01(edgeInk * 0.68f + gradEdge[p] * 0.34f);
                if (kind == "sword") inkStr = Clamp01(edgeInk * 0.78f + gradEdge[p] * 0.40f);
                // Delicate sepia ink (#3b2a24) multiplied softly rather than harsh pure black
                float inkR = nr * 0.30f + 0.08f;
                float inkG = ng * 0.24f + 0.06f;
                float inkB = nb * 0.25f + 0.06f;
                nr = Lerp(nr, inkR, inkStr * 0.78f);
                ng = Lerp(ng, inkG, inkStr * 0.78f);
                nb = Lerp(nb, inkB, inkStr * 0.78f);

                res[p3 + 0] = nr;
                res[p3 + 1] = ng;
                res[p3 + 2] = nb;
            }
        }

        float[] dilated = DilateGutters(res, mask, S, 4);
        using (var bmp = new Bitmap(S, S, PixelFormat.Format24bppRgb)) {
            var bd = bmp.LockBits(new Rectangle(0, 0, S, S), ImageLockMode.WriteOnly, PixelFormat.Format24bppRgb);
            byte[] rawOut = new byte[bd.Stride * S];
            for (int y = 0; y < S; y++) {
                int row = y * bd.Stride;
                int src = y * S * 3;
                for (int x = 0; x < S; x++) {
                    rawOut[row + x * 3 + 0] = (byte)(Clamp01(dilated[src + x * 3 + 2]) * 255f);
                    rawOut[row + x * 3 + 1] = (byte)(Clamp01(dilated[src + x * 3 + 1]) * 255f);
                    rawOut[row + x * 3 + 2] = (byte)(Clamp01(dilated[src + x * 3 + 0]) * 255f);
                }
            }
            Marshal.Copy(rawOut, 0, bd.Scan0, rawOut.Length);
            bmp.UnlockBits(bd);
            bmp.Save(outPath, ImageFormat.Png);
        }
    }
}
"@

Add-Type -TypeDefinition $cs -ReferencedAssemblies System.Drawing
[KnightPainterlyBaker]::BakeTexture("$baselineDir\tos_body_tex.jpg", "$bakedDir\knight_body_geo.rgba", "$bakedDir\knight_body_mask.rgba", "$outDir\knight_body_painterly.png", 1024, "body")
[KnightPainterlyBaker]::BakeTexture("$baselineDir\tos_helmet_tex.jpg", "$bakedDir\knight_helmet_geo.rgba", "$bakedDir\knight_helmet_mask.rgba", "$outDir\knight_helmet_painterly.png", 512, "helmet")
[KnightPainterlyBaker]::BakeTexture("$baselineDir\tos_shield_tex.jpg", "$bakedDir\knight_shield_geo.rgba", "$bakedDir\knight_shield_mask.rgba", "$outDir\knight_shield_painterly.png", 512, "shield")
[KnightPainterlyBaker]::BakeTexture("$baselineDir\tos_sword_tex.jpg", "$bakedDir\knight_sword_geo.rgba", "$bakedDir\knight_sword_mask.rgba", "$outDir\knight_sword_painterly.png", 512, "sword")
Write-Output "Repainted 4 UV-guided Knight painterly textures cleanly."
