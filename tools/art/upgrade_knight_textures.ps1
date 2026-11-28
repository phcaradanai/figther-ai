Add-Type -AssemblyName System.Drawing

$srcDir = "C:\Users\phcar\.gemini\antigravity\brain\091895a8-11ab-4cff-a9c6-4eea4f5db074\scratch\knight_tex"
$outDir = "public\assets\painterly\characters\knight"
[System.IO.Directory]::CreateDirectory($outDir) | Out-Null

$cs = @"
using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public static class KnightTexUpgrader {
    static byte ClampByte(double v) {
        if (v < 0) return 0;
        if (v > 255) return 255;
        return (byte)Math.Round(v);
    }

    public static void Enhance(string inFile, string outFile) {
        using (var raw = new Bitmap(inFile))
        using (var src32 = new Bitmap(raw.Width, raw.Height, PixelFormat.Format32bppArgb)) {
            int w = raw.Width, h = raw.Height;
            using (var g = Graphics.FromImage(src32)) {
                g.DrawImage(raw, 0, 0, w, h);
            }
            var rect = new Rectangle(0, 0, w, h);
            var data = src32.LockBits(rect, ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
            int bytes = Math.Abs(data.Stride) * h;
            byte[] buf = new byte[bytes];
            byte[] smooth = new byte[bytes];
            Marshal.Copy(data.Scan0, buf, 0, bytes);

            int stride = w * 4;
            // Pass 1: Edge-preserving bilateral brushwork smoothing (cleans JPEG block noise, preserves UV boundaries)
            for (int y = 0; y < h; y++) {
                for (int x = 0; x < w; x++) {
                    int idx = y * stride + x * 4;
                    double cb = buf[idx], cg = buf[idx + 1], cr = buf[idx + 2];
                    double sb = cb * 2.0, sg = cg * 2.0, sr = cr * 2.0, sw = 2.0;
                    for (int dy = -1; dy <= 1; dy++) {
                        int ny = y + dy;
                        if (ny < 0 || ny >= h) continue;
                        for (int dx = -1; dx <= 1; dx++) {
                            if (dx == 0 && dy == 0) continue;
                            int nx = x + dx;
                            if (nx < 0 || nx >= w) continue;
                            int ni = ny * stride + nx * 4;
                            double nb = buf[ni], ng = buf[ni + 1], nr = buf[ni + 2];
                            double cd = Math.Abs(nr - cr) + Math.Abs(ng - cg) + Math.Abs(nb - cb);
                            if (cd < 52.0) {
                                double wt = 1.0 - cd / 60.0;
                                sb += nb * wt; sg += ng * wt; sr += nr * wt; sw += wt;
                            }
                        }
                    }
                    smooth[idx] = ClampByte(sb / sw);
                    smooth[idx + 1] = ClampByte(sg / sw);
                    smooth[idx + 2] = ClampByte(sr / sw);
                    smooth[idx + 3] = 255;
                }
            }

            // Pass 2: Hand-painted Tree of Savior color harmony, crevice shadow lift & material separation
            byte[] outBuf = new byte[bytes];
            for (int y = 0; y < h; y++) {
                for (int x = 0; x < w; x++) {
                    int idx = y * stride + x * 4;
                    double b = smooth[idx] / 255.0;
                    double gVal = smooth[idx + 1] / 255.0;
                    double r = smooth[idx + 2] / 255.0;

                    double luma = 0.299 * r + 0.587 * gVal + 0.114 * b;
                    double maxC = Math.Max(r, Math.Max(gVal, b));
                    double minC = Math.Min(r, Math.Min(gVal, b));
                    double chroma = maxC - minC;

                    int nx = Math.Min(w - 1, x + 2);
                    int ny = Math.Min(h - 1, y + 2);
                    int nIdx = ny * stride + nx * 4;
                    double nLuma = (0.299 * smooth[nIdx + 2] + 0.587 * smooth[nIdx + 1] + 0.114 * smooth[nIdx]) / 255.0;
                    double edgeDiff = luma - nLuma;

                    // Lift harsh near-black baked crevice shadows into luminous cool indigo-plum slate
                    if (luma < 0.26) {
                        double tDark = 1.0 - (luma / 0.26);
                        r = r * (1.0 - tDark * 0.44) + 0.23 * tDark;
                        gVal = gVal * (1.0 - tDark * 0.44) + 0.22 * tDark;
                        b = b * (1.0 - tDark * 0.38) + 0.32 * tDark;
                    }

                    bool isBlueCloth = (b - r) > 0.075 && chroma > 0.11;
                    bool isGold = (r - b) > 0.13 && (gVal - b) > 0.075 && luma > 0.23;
                    bool isSkin = (r - b) > 0.05 && (r - gVal) > 0.02 && (r - gVal) < 0.18 && luma > 0.42 && !isGold;
                    bool isLeather = (r - b) > 0.03 && luma <= 0.46 && !isGold && !isBlueCloth;
                    bool isSteel = chroma < 0.12 && luma >= 0.26;

                    if (isBlueCloth) {
                        // Rich cerulean-cobalt cloth with cool indigo shadow depth
                        r = r * 0.86 + 0.025;
                        gVal = gVal * 0.96 + 0.035;
                        b = Math.Min(0.95, b * 1.12 + 0.05);
                    } else if (isGold) {
                        // Burnished storybook honey-gold
                        r = Math.Min(0.97, r * 1.08 + 0.04);
                        gVal = Math.Min(0.88, gVal * 1.02 + 0.02);
                        b = b * 0.76;
                    } else if (isSkin) {
                        // Warm sunlit peach-cream skin & hair
                        r = Math.Min(0.98, r * 1.04 + 0.03);
                        gVal = Math.Min(0.90, gVal * 1.01 + 0.02);
                        b = b * 0.93 + 0.02;
                    } else if (isLeather) {
                        // Rich chestnut gouache leather
                        r = Math.Min(0.86, r * 1.14 + 0.035);
                        gVal = gVal * 0.97 + 0.015;
                        b = b * 0.80;
                    } else if (isSteel) {
                        // Warm ivory-silver lit steel, cool periwinkle shadow trough
                        double shadeT = Math.Max(0.0, Math.Min(1.0, (luma - 0.26) / 0.56));
                        r = r * 0.96 + shadeT * 0.06 + (1.0 - shadeT) * 0.02;
                        gVal = gVal * 0.97 + shadeT * 0.05 + (1.0 - shadeT) * 0.02;
                        b = b * 1.01 + shadeT * 0.015 + (1.0 - shadeT) * 0.075;
                    }

                    double brushRipple = Math.Sin(x * 0.23 + y * 0.14) * 0.011 + Math.Cos(x * 0.11 - y * 0.27) * 0.009;
                    double catchlight = Math.Max(-0.04, Math.Min(0.06, edgeDiff * 0.36));
                    double delta = brushRipple + catchlight;

                    outBuf[idx] = ClampByte((b + delta * 0.9) * 255.0);
                    outBuf[idx + 1] = ClampByte((gVal + delta) * 255.0);
                    outBuf[idx + 2] = ClampByte((r + delta * 1.05) * 255.0);
                    outBuf[idx + 3] = 255;
                }
            }

            Marshal.Copy(outBuf, 0, data.Scan0, bytes);
            src32.UnlockBits(data);
            src32.Save(outFile, ImageFormat.Png);
        }
    }
}
"@

Add-Type -TypeDefinition $cs -ReferencedAssemblies System.Drawing
[KnightTexUpgrader]::Enhance("$srcDir\tos_body_tex.jpg", "$outDir\knight_body_painterly.png")
[KnightTexUpgrader]::Enhance("$srcDir\tos_helmet_tex.jpg", "$outDir\knight_helmet_painterly.png")
[KnightTexUpgrader]::Enhance("$srcDir\tos_shield_tex.jpg", "$outDir\knight_shield_painterly.png")
[KnightTexUpgrader]::Enhance("$srcDir\tos_sword_tex.jpg", "$outDir\knight_sword_painterly.png")
Write-Output "Upgraded all 4 Knight textures cleanly!"
