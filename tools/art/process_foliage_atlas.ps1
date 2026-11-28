param(
  [Parameter(Mandatory=$true)][string]$InputPath,
  [Parameter(Mandatory=$true)][string]$OutputPath,
  [double]$MagentaThreshold = 138.0,
  [double]$SoftBand = 52.0
)

Add-Type -AssemblyName System.Drawing

$cs = @"
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;

public static class FoliageAtlasProcessor {
    public static void Process(string inPath, string outPath, double thresh, double band) {
        using (var raw = new Bitmap(inPath))
        using (var dst = new Bitmap(1024, 1024, PixelFormat.Format32bppArgb)) {
            using (var g = Graphics.FromImage(dst)) {
                g.InterpolationMode = InterpolationMode.HighQualityBicubic;
                g.DrawImage(raw, 0, 0, 1024, 1024);
            }
            int w = 1024, h = 1024;
            var rect = new Rectangle(0, 0, w, h);
            var data = dst.LockBits(rect, ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
            int bytes = Math.Abs(data.Stride) * h;
            byte[] buf = new byte[bytes];
            Marshal.Copy(data.Scan0, buf, 0, bytes);

            for (int i = 0; i < bytes; i += 4) {
                int b = buf[i];
                int g = buf[i + 1];
                int r = buf[i + 2];

                int magScore = Math.Min(r, b) - g;
                double dist = Math.Sqrt((255 - r) * (255 - r) + g * g + (255 - b) * (255 - b));

                int alpha;
                if (dist < thresh || magScore > 58) {
                    alpha = 0;
                } else if (dist < thresh + band || magScore > 24) {
                    double t1 = (dist - thresh) / band;
                    double t2 = (58.0 - magScore) / 34.0;
                    double t = Math.Max(0.0, Math.Min(1.0, Math.Min(t1, t2)));
                    alpha = (int)Math.Round(t * 255.0);
                } else {
                    alpha = 255;
                }

                if (alpha > 0 && alpha < 255) {
                    int maxRB = Math.Max(r, b);
                    if (g < maxRB) {
                        int cap = Math.Min(255, (int)(g * 1.12 + 14));
                        if (r > cap) r = cap;
                        if (b > cap) b = cap;
                    }
                }

                buf[i] = (byte)b;
                buf[i + 1] = (byte)g;
                buf[i + 2] = (byte)r;
                buf[i + 3] = (byte)alpha;
            }

            // Dilate opaque RGB into transparent pixels (3 passes) to prevent mipmap pink halos
            byte[] cur = (byte[])buf.Clone();
            byte[] next = (byte[])buf.Clone();
            int stride = w * 4;
            int[] offs = new int[] { -4, 4, -stride, stride, -stride - 4, -stride + 4, stride - 4, stride + 4 };
            for (int pass = 0; pass < 3; pass++) {
                for (int y = 1; y < h - 1; y++) {
                    int row = y * stride;
                    for (int x = 1; x < w - 1; x++) {
                        int idx = row + x * 4;
                        if (cur[idx + 3] == 0 && !(cur[idx] == 52 && cur[idx+1] == 104 && cur[idx+2] == 62)) {
                            int sb = 0, sg = 0, sr = 0, cnt = 0;
                            for (int k = 0; k < 8; k++) {
                                int ni = idx + offs[k];
                                if (cur[ni + 3] > 80 || (pass > 0 && (cur[ni] != 255 || cur[ni+2] != 255))) {
                                    if (cur[ni + 3] > 32) {
                                        sb += cur[ni]; sg += cur[ni + 1]; sr += cur[ni + 2]; cnt++;
                                    }
                                }
                            }
                            if (cnt > 0) {
                                next[idx] = (byte)(sb / cnt);
                                next[idx + 1] = (byte)(sg / cnt);
                                next[idx + 2] = (byte)(sr / cnt);
                            } else if (pass == 2) {
                                next[idx] = 52; next[idx + 1] = 104; next[idx + 2] = 62;
                            }
                        }
                    }
                }
                Buffer.BlockCopy(next, 0, cur, 0, bytes);
            }

            Marshal.Copy(cur, 0, data.Scan0, bytes);
            dst.UnlockBits(data);
            Directory.CreateDirectory(Path.GetDirectoryName(outPath));
            dst.Save(outPath, ImageFormat.Png);
        }
    }
}
"@

Add-Type -TypeDefinition $cs -ReferencedAssemblies System.Drawing
[FoliageAtlasProcessor]::Process($InputPath, $OutputPath, $MagentaThreshold, $SoftBand)
Write-Output "Saved clean 1024x1024 RGBA atlas: $OutputPath"
