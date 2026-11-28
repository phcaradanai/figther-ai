Add-Type -AssemblyName System.Drawing

$outDir = "public\assets\painterly\props"
[System.IO.Directory]::CreateDirectory($outDir) | Out-Null

$cs = @"
using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public static class PropTexBuilder {
    static float Frac(float x) { return x - (float)Math.Floor(x); }
    static float Clamp01(float x) { return x < 0f ? 0f : (x > 1f ? 1f : x); }
    static float Lerp(float a, float b, float t) { return a + (b - a) * t; }
    static float SmoothStep(float e0, float e1, float x) {
        float t = Clamp01((x - e0) / (e1 - e0));
        return t * t * (3f - 2f * t);
    }

    static float Hash2Periodic(int x, int y, int pxPeriod, int pyPeriod, int seed) {
        int px = ((x % pxPeriod) + pxPeriod) % pxPeriod;
        int py = ((y % pyPeriod) + pyPeriod) % pyPeriod;
        uint h = (uint)(px * 374761393 + py * 668265263 + seed * 1442695041);
        h = (h ^ (h >> 13)) * 1274126177u;
        return ((h ^ (h >> 16)) & 0x00FFFFFFu) / 16777216f;
    }

    static float TileNoise(float u, float v, int periodX, int periodY, int seed) {
        float x = u * periodX;
        float y = v * periodY;
        int ix = (int)Math.Floor(x);
        int iy = (int)Math.Floor(y);
        float fx = x - ix;
        float fy = y - iy;
        float sx = fx * fx * (3f - 2f * fx);
        float sy = fy * fy * (3f - 2f * fy);
        float n00 = Hash2Periodic(ix, iy, periodX, periodY, seed);
        float n10 = Hash2Periodic(ix + 1, iy, periodX, periodY, seed);
        float n01 = Hash2Periodic(ix, iy + 1, periodX, periodY, seed);
        float n11 = Hash2Periodic(ix + 1, iy + 1, periodX, periodY, seed);
        return Lerp(Lerp(n00, n10, sx), Lerp(n01, n11, sx), sy);
    }

    static float FbmTile(float u, float v, int baseX, int baseY, int octaves, int seed) {
        float sum = 0f, amp = 0.5f, norm = 0f;
        int px = baseX, py = baseY;
        for (int i = 0; i < octaves; i++) {
            sum += TileNoise(u, v, px, py, seed + i * 31) * amp;
            norm += amp;
            amp *= 0.5f;
            px *= 2;
            py *= 2;
        }
        return sum / norm;
    }

    struct ImgBuf {
        public int W, H;
        public byte[] Data;
    }

    static ImgBuf LoadImg(string path) {
        using (var src = new Bitmap(path))
        using (var fmt = new Bitmap(src.Width, src.Height, PixelFormat.Format24bppRgb)) {
            using (var g = Graphics.FromImage(fmt)) g.DrawImage(src, 0, 0, src.Width, src.Height);
            var bd = fmt.LockBits(new Rectangle(0, 0, fmt.Width, fmt.Height), ImageLockMode.ReadOnly, PixelFormat.Format24bppRgb);
            byte[] buf = new byte[bd.Stride * bd.Height];
            Marshal.Copy(bd.Scan0, buf, 0, buf.Length);
            fmt.UnlockBits(bd);
            byte[] compact = new byte[fmt.Width * fmt.Height * 3];
            for (int y = 0; y < fmt.Height; y++) {
                Buffer.BlockCopy(buf, y * bd.Stride, compact, y * fmt.Width * 3, fmt.Width * 3);
            }
            return new ImgBuf { W = fmt.Width, H = fmt.Height, Data = compact };
        }
    }

    static void SampleImg(ref ImgBuf img, float u, float v, out float r, out float g, out float b) {
        float fu = Frac(u) * img.W;
        float fv = Frac(v) * img.H;
        int x0 = ((int)Math.Floor(fu)) % img.W; if (x0 < 0) x0 += img.W;
        int y0 = ((int)Math.Floor(fv)) % img.H; if (y0 < 0) y0 += img.H;
        int x1 = (x0 + 1) % img.W;
        int y1 = (y0 + 1) % img.H;
        float tx = fu - (float)Math.Floor(fu);
        float ty = fv - (float)Math.Floor(fv);

        int i00 = (y0 * img.W + x0) * 3;
        int i10 = (y0 * img.W + x1) * 3;
        int i01 = (y1 * img.W + x0) * 3;
        int i11 = (y1 * img.W + x1) * 3;

        r = Lerp(Lerp(img.Data[i00+2], img.Data[i10+2], tx), Lerp(img.Data[i01+2], img.Data[i11+2], tx), ty) / 255f;
        g = Lerp(Lerp(img.Data[i00+1], img.Data[i10+1], tx), Lerp(img.Data[i01+1], img.Data[i11+1], tx), ty) / 255f;
        b = Lerp(Lerp(img.Data[i00+0], img.Data[i10+0], tx), Lerp(img.Data[i01+0], img.Data[i11+0], tx), ty) / 255f;
    }

    static void SaveRgb(string path, int S, float[] rgb) {
        using (var bmp = new Bitmap(S, S, PixelFormat.Format24bppRgb)) {
            var bd = bmp.LockBits(new Rectangle(0, 0, S, S), ImageLockMode.WriteOnly, PixelFormat.Format24bppRgb);
            byte[] raw = new byte[bd.Stride * S];
            for (int y = 0; y < S; y++) {
                int row = y * bd.Stride;
                int src = y * S * 3;
                for (int x = 0; x < S; x++) {
                    raw[row + x * 3 + 0] = (byte)(Clamp01(rgb[src + x * 3 + 2]) * 255f);
                    raw[row + x * 3 + 1] = (byte)(Clamp01(rgb[src + x * 3 + 1]) * 255f);
                    raw[row + x * 3 + 2] = (byte)(Clamp01(rgb[src + x * 3 + 0]) * 255f);
                }
            }
            Marshal.Copy(raw, 0, bd.Scan0, raw.Length);
            bmp.UnlockBits(bd);
            ImageCodecInfo enc = null;
            foreach (var c in ImageCodecInfo.GetImageEncoders()) {
                if (c.MimeType == "image/jpeg") { enc = c; break; }
            }
            var ep = new EncoderParameters(1);
            ep.Param[0] = new EncoderParameter(Encoder.Quality, 93L);
            bmp.Save(path, enc, ep);
        }
    }

    // Carved ivory-cream limestone ashlar masonry with fine mineral brushwork and delicate seam patina
    public static void BuildSanctuaryStone(string courtPath, string dirtPath, string outPath) {
        const int S = 1024;
        var court = LoadImg(courtPath);
        var dirt = LoadImg(dirtPath);
        float[] rgb = new float[S * S * 3];

        for (int y = 0; y < S; y++) {
            float v = y / (float)S;
            for (int x = 0; x < S; x++) {
                float u = x / (float)S;

                // Gentle hand-chiseled block edge wobble
                float wx = (FbmTile(u, v, 8, 8, 3, 11) - 0.5f) * 0.015f;
                float wy = (FbmTile(u + 0.37f, v + 0.19f, 8, 8, 3, 29) - 0.5f) * 0.013f;
                float bu = u + wx;
                float bv = v + wy;

                int rows = 4;
                float rowF = bv * rows;
                int rowIdx = ((int)Math.Floor(rowF) % rows + rows) % rows;
                float rowLocalY = rowF - (float)Math.Floor(rowF);
                int cols = (rowIdx % 2 == 0) ? 3 : 2;
                float colOffset = (rowIdx % 2 == 1) ? 0.50f : ((rowIdx == 2) ? 0.25f : 0.0f);
                float colF = (bu + colOffset / cols) * cols;
                int colIdx = ((int)Math.Floor(colF) % cols + cols) % cols;
                float colLocalX = colF - (float)Math.Floor(colF);

                float edgeX = Math.Min(colLocalX, 1f - colLocalX) * (1f / cols);
                float edgeY = Math.Min(rowLocalY, 1f - rowLocalY) * (1f / rows);
                float edgeD = Math.Min(edgeX, edgeY);

                // Extract subtle mineral grain from neutral pebble/dirt brushstroke texture (desaturated to pale travertine)
                float dr, dg, db;
                SampleImg(ref dirt, u * 2.2f + colIdx * 0.17f, v * 2.2f + rowIdx * 0.29f, out dr, out dg, out db);
                float grain = (dr * 0.35f + dg * 0.45f + db * 0.20f) - 0.5f;

                // Soft gouache wash & limestone speckles
                float wash = (FbmTile(u, v, 6, 6, 4, 91) - 0.5f) * 0.09f;
                float fineGrain = (FbmTile(u, v, 24, 24, 3, 123) - 0.5f) * 0.05f;
                float blockHash = Hash2Periodic(colIdx, rowIdx, cols, rows, 77);
                float baseTone = 0.89f + (blockHash - 0.5f) * 0.08f + wash + grain * 0.14f + fineGrain;

                // Warm cream/ivory limestone vs subtle cool limestone blocks
                float warmth = (blockHash - 0.5f) * 0.06f;
                float rCol = baseTone * (1.01f + warmth);
                float gCol = baseTone * 0.965f;
                float bCol = baseTone * (0.865f - warmth * 0.8f);

                // Painted top-left sunlit stone chamfer + bottom-right cool periwinkle shadow chamfer
                float topCh = SmoothStep(0.005f, 0.022f, rowLocalY / rows) * (1f - SmoothStep(0.022f, 0.052f, rowLocalY / rows));
                float leftCh = SmoothStep(0.005f, 0.022f, colLocalX / cols) * (1f - SmoothStep(0.022f, 0.052f, colLocalX / cols));
                float hi = Math.Max(topCh, leftCh) * 0.09f;
                float botCh = SmoothStep(0.005f, 0.024f, (1f - rowLocalY) / rows) * (1f - SmoothStep(0.024f, 0.054f, (1f - rowLocalY) / rows));
                float rightCh = SmoothStep(0.005f, 0.024f, (1f - colLocalX) / cols) * (1f - SmoothStep(0.024f, 0.054f, (1f - colLocalX) / cols));
                float sh = Math.Max(botCh, rightCh) * 0.15f;

                rCol = rCol + hi - sh * 1.05f;
                gCol = gCol + hi * 0.95f - sh * 0.92f;
                bCol = bCol + hi * 0.78f - sh * 0.62f;

                // Subtle sepia ink mortar groove + ambient seam darkening
                float seamGlow = 1f - SmoothStep(0.004f, 0.022f, edgeD);
                rCol = Lerp(rCol, 0.44f, seamGlow * 0.45f);
                gCol = Lerp(gCol, 0.39f, seamGlow * 0.45f);
                bCol = Lerp(bCol, 0.36f, seamGlow * 0.45f);

                float mortar = 1f - SmoothStep(0.002f, 0.007f, edgeD);
                rCol = Lerp(rCol, 0.29f, mortar * 0.86f);
                gCol = Lerp(gCol, 0.25f, mortar * 0.86f);
                bCol = Lerp(bCol, 0.24f, mortar * 0.86f);

                // Subtle olive-sage patina tucked sparingly along seams (paint wash, not giant leaves!)
                float mossWash = SmoothStep(0.56f, 0.75f, FbmTile(u, v, 8, 8, 4, 307)) * (1f - SmoothStep(0.003f, 0.028f, edgeD));
                rCol = Lerp(rCol, 0.45f, mossWash * 0.58f);
                gCol = Lerp(gCol, 0.55f, mossWash * 0.58f);
                bCol = Lerp(bCol, 0.33f, mossWash * 0.58f);

                int idx = (y * S + x) * 3;
                rgb[idx + 0] = rCol;
                rgb[idx + 1] = gCol;
                rgb[idx + 2] = bCol;
            }
        }
        SaveRgb(outPath, S, rgb);
    }

    // Painterly gouache granite boulder + velvety painted moss crown (no closed isoline rings)
    public static void BuildMossyBoulder(string dirtPath, string mossPath, string outPath) {
        const int S = 1024;
        var dirt = LoadImg(dirtPath);
        var moss = LoadImg(mossPath);
        float[] rgb = new float[S * S * 3];

        for (int y = 0; y < S; y++) {
            float v = y / (float)S;
            for (int x = 0; x < S; x++) {
                float u = x / (float)S;

                float wu = (FbmTile(u, v, 5, 5, 4, 411) - 0.5f) * 0.08f;
                float wv = (FbmTile(u + 0.5f, v + 0.2f, 5, 5, 4, 433) - 0.5f) * 0.08f;

                float dr1, dg1, db1, dr2, dg2, db2;
                SampleImg(ref dirt, u * 1.8f + wu, v * 1.8f + wv, out dr1, out dg1, out db1);
                SampleImg(ref dirt, v * 1.4f + 0.41f - wv, u * 1.4f + 0.17f + wu, out dr2, out dg2, out db2);
                float pebbleGrain = ((dr1 * 0.4f + dg1 * 0.4f + db1 * 0.2f) + (dr2 * 0.4f + dg2 * 0.4f + db2 * 0.2f)) * 0.5f;

                // Broad angular gouache rock facets using multi-scale FBM
                float planeA = FbmTile(u + wu, v + wv, 4, 4, 4, 457);
                float planeB = FbmTile(u * 1.2f - wv, v * 1.2f + wu, 8, 8, 3, 479);
                float lum = Clamp01(0.45f + (planeA - 0.5f) * 0.36f + (planeB - 0.5f) * 0.16f + (pebbleGrain - 0.5f) * 0.22f);

                // Warm sunlit highlight granite vs soft lavender-cool slate shadow
                float rCol = Lerp(0.36f, 0.77f, lum);
                float gCol = Lerp(0.36f, 0.74f, lum);
                float bCol = Lerp(0.43f, 0.69f, lum);

                // Sharp upper facet rim highlight
                float ridge = SmoothStep(0.60f, 0.76f, planeA * 0.7f + planeB * 0.3f);
                rCol += ridge * 0.08f;
                gCol += ridge * 0.075f;
                bCol += ridge * 0.05f;

                // Soft dark-slate crevices in lowest FBM hollows (not thin contour worms!)
                float hollow = 1f - SmoothStep(0.24f, 0.40f, lum);
                rCol = Lerp(rCol, 0.24f, hollow * 0.55f);
                gCol = Lerp(gCol, 0.24f, hollow * 0.55f);
                bCol = Lerp(bCol, 0.30f, hollow * 0.55f);

                // Velvety painted moss cushions sourced cleanly from forest_moss.jpg
                float mossField = FbmTile(u, v, 5, 5, 5, 521);
                float mossMask = SmoothStep(0.51f, 0.66f, mossField);
                float mosR, mosG, mosB;
                SampleImg(ref moss, u * 1.5f + wu * 0.3f, v * 1.5f + wv * 0.3f, out mosR, out mosG, out mosB);

                rCol = Lerp(rCol, mosR * 1.04f, mossMask * 0.90f);
                gCol = Lerp(gCol, mosG * 1.03f, mossMask * 0.90f);
                bCol = Lerp(bCol, mosB * 0.94f, mossMask * 0.90f);

                int idx = (y * S + x) * 3;
                rgb[idx + 0] = rCol;
                rgb[idx + 1] = gCol;
                rgb[idx + 2] = bCol;
            }
        }
        SaveRgb(outPath, S, rgb);
    }

    // Painterly vertical-grain Tree of Savior oak bark (NO horizontal isolines, NO green clover blobs)
    public static void BuildTreeBark(string dirtPath, string outPath) {
        const int S = 1024;
        var dirt = LoadImg(dirtPath);
        float[] rgb = new float[S * S * 3];
        const float TAU = 6.2831853f;

        for (int y = 0; y < S; y++) {
            float v = y / (float)S;
            for (int x = 0; x < S; x++) {
                float u = x / (float)S;

                // Gentle vertical grain sway
                float sway = (FbmTile(u, v, 5, 2, 3, 601) - 0.5f) * 0.045f
                           + (FbmTile(u, v, 10, 4, 3, 617) - 0.5f) * 0.018f;
                float gu = u + sway;

                // Layered periodic vertical flutes (big plates + secondary ridges + fibrous striations)
                float flute1 = 0.5f + 0.5f * (float)Math.Cos(gu * TAU * 7f + FbmTile(u, v, 4, 2, 2, 631) * 1.8f);
                float flute2 = 0.5f + 0.5f * (float)Math.Cos(gu * TAU * 15f + FbmTile(u, v, 8, 3, 2, 643) * 2.2f);
                float fiber  = FbmTile(gu, v, 48, 3, 3, 659);
                float vertShade = FbmTile(u, v, 8, 2, 3, 677);

                // Source brushed pigment variation vertically stretched from dirt texture
                float dr, dg, db;
                SampleImg(ref dirt, gu * 2.5f, v * 0.65f, out dr, out dg, out db);
                float brush = (dr * 0.35f + dg * 0.45f + db * 0.20f) - 0.5f;

                float plate = Clamp01(flute1 * 0.48f + flute2 * 0.24f + fiber * 0.24f + (vertShade - 0.5f) * 0.20f + brush * 0.14f);

                // Warm oak palette: plum-umber groove -> warm chestnut -> honey-sienna sunlit ridge
                float deepR = 0.23f, deepG = 0.16f, deepB = 0.16f;
                float midR  = 0.52f, midG  = 0.35f, midB  = 0.23f;
                float hiR   = 0.76f, hiG   = 0.57f, hiB   = 0.39f;

                float tMid = SmoothStep(0.18f, 0.56f, plate);
                float tHi  = SmoothStep(0.62f, 0.90f, plate);

                float rCol = Lerp(Lerp(deepR, midR, tMid), hiR, tHi);
                float gCol = Lerp(Lerp(deepG, midG, tMid), hiG, tHi);
                float bCol = Lerp(Lerp(deepB, midB, tMid), hiB, tHi);

                // Deep dark-sepia vertical bark fissures in flute troughs
                float fissure = 1f - SmoothStep(0.12f, 0.30f, flute1 * 0.65f + flute2 * 0.35f);
                rCol = Lerp(rCol, 0.16f, fissure * 0.72f);
                gCol = Lerp(gCol, 0.11f, fissure * 0.72f);
                bCol = Lerp(bCol, 0.12f, fissure * 0.72f);

                // Subtle olive-grey lichen wash (soft bark tint, no leaf stamps)
                float lichen = SmoothStep(0.64f, 0.80f, FbmTile(u, v, 6, 4, 4, 733)) * (1f - tHi * 0.6f);
                rCol = Lerp(rCol, 0.46f, lichen * 0.32f);
                gCol = Lerp(gCol, 0.52f, lichen * 0.32f);
                bCol = Lerp(bCol, 0.36f, lichen * 0.32f);

                int idx = (y * S + x) * 3;
                rgb[idx + 0] = rCol;
                rgb[idx + 1] = gCol;
                rgb[idx + 2] = bCol;
            }
        }
        SaveRgb(outPath, S, rgb);
    }
}
"@

Add-Type -TypeDefinition $cs -ReferencedAssemblies System.Drawing
[PropTexBuilder]::BuildSanctuaryStone(
    "public\assets\painterly\terrain\courtyard_medallion.jpg",
    "public\assets\painterly\terrain\worn_dirt_gravel.jpg",
    "$outDir\sanctuary_stone.jpg"
)
[PropTexBuilder]::BuildMossyBoulder(
    "public\assets\painterly\terrain\worn_dirt_gravel.jpg",
    "public\assets\painterly\terrain\forest_moss.jpg",
    "$outDir\mossy_boulder.jpg"
)
[PropTexBuilder]::BuildTreeBark(
    "public\assets\painterly\terrain\worn_dirt_gravel.jpg",
    "$outDir\tree_bark.jpg"
)
Write-Output "Built refined sanctuary_stone.jpg, mossy_boulder.jpg, tree_bark.jpg"
