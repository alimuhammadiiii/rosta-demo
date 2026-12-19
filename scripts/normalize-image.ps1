<#
.SYNOPSIS
  Normalizes a product photo: trims uniform borders, pads to a square on a clean
  background, resizes and saves as optimized JPEG so every product image in the
  catalog shares the exact same look and aspect ratio.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File scripts\normalize-image.ps1 -InputPath C:\raw\a.png -OutputPath public\images\products\a.jpg
#>
param(
  [Parameter(Mandatory = $true)][string]$InputPath,
  [Parameter(Mandatory = $true)][string]$OutputPath,
  [int]$Size = 800,
  [int]$Quality = 84,
  [double]$Padding = 0.07
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @"
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;

public static class ProductImageNormalizer
{
    // Returns a short human readable summary of what was done.
    public static string Run(string input, string output, int size, int quality, double padding)
    {
        using (Bitmap raw = new Bitmap(input))
        using (Bitmap flat = new Bitmap(raw.Width, raw.Height, PixelFormat.Format24bppRgb))
        {
            int w = raw.Width, h = raw.Height;

            // 1) Detect the background colour from the four corners (transparent corners are ignored).
            int r = 0, g = 0, b = 0, n = 0;
            int[] cx = new int[] { 0, w - 1, 0, w - 1 };
            int[] cy = new int[] { 0, 0, h - 1, h - 1 };
            bool uniform = true;
            Color first = Color.Empty;
            for (int i = 0; i < 4; i++)
            {
                Color c = raw.GetPixel(cx[i], cy[i]);
                if (c.A < 128) continue;
                if (n == 0) first = c;
                else if (Math.Abs(c.R - first.R) + Math.Abs(c.G - first.G) + Math.Abs(c.B - first.B) > 40) uniform = false;
                r += c.R; g += c.G; b += c.B; n++;
            }
            Color bg = n == 0 ? Color.White : Color.FromArgb(r / n, g / n, b / n);
            if (n == 0) uniform = true;
            // Near white becomes pure white so the whole catalogue looks identical.
            if (bg.R >= 244 && bg.G >= 244 && bg.B >= 244) { bg = Color.White; uniform = true; }

            // 2) Flatten onto the background (removes alpha) into a 24bpp buffer.
            using (Graphics gf = Graphics.FromImage(flat))
            {
                gf.Clear(bg);
                gf.DrawImage(raw, 0, 0, w, h);
            }

            BitmapData bd = flat.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadWrite, PixelFormat.Format24bppRgb);
            int stride = bd.Stride;
            byte[] px = new byte[Math.Abs(stride) * h];
            System.Runtime.InteropServices.Marshal.Copy(bd.Scan0, px, 0, px.Length);

            // 2b) Light studio backgrounds (off-white, soft gradients, faint shadows) are
            //     snapped to pure white so every catalogue image shares one clean background.
            bool whitened = false;
            if (uniform && bg.R >= 212 && bg.G >= 212 && bg.B >= 212)
            {
                for (int y = 0; y < h; y++)
                {
                    int o = y * stride;
                    for (int x = 0; x < w; x++, o += 3)
                    {
                        int d = Math.Abs(px[o] - bg.B) + Math.Abs(px[o + 1] - bg.G) + Math.Abs(px[o + 2] - bg.R);
                        if (d <= 20) { px[o] = 255; px[o + 1] = 255; px[o + 2] = 255; }
                        else if (d < 72)
                        {
                            double t = 1.0 - (d - 20) / 52.0;
                            px[o] = (byte)(px[o] + (255 - px[o]) * t);
                            px[o + 1] = (byte)(px[o + 1] + (255 - px[o + 1]) * t);
                            px[o + 2] = (byte)(px[o + 2] + (255 - px[o + 2]) * t);
                        }
                    }
                }
                System.Runtime.InteropServices.Marshal.Copy(px, 0, bd.Scan0, px.Length);
                bg = Color.White;
                whitened = true;
            }
            flat.UnlockBits(bd);

            // 3) Trim uniform borders.
            int left = 0, top = 0, right = w - 1, bottom = h - 1;
            if (uniform)
            {
                int tol = 34;
                int sx = Math.Max(1, w / 220), sy = Math.Max(1, h / 220);
                while (top < h - 1 && IsBg(px, stride, 0, w, top, sx, true, bg, tol)) top++;
                while (bottom > top && IsBg(px, stride, 0, w, bottom, sx, true, bg, tol)) bottom--;
                while (left < w - 1 && IsBg(px, stride, left, h, 0, sy, false, bg, tol)) left++;
                while (right > left && IsBg(px, stride, right, h, 0, sy, false, bg, tol)) right--;
                // Guard against "trimming" a blank image down to nothing.
                if (right - left < w * 0.12 || bottom - top < h * 0.12) { left = 0; top = 0; right = w - 1; bottom = h - 1; }
            }
            int cw = right - left + 1, ch = bottom - top + 1;

            // 4) Compose a square canvas.
            int pad = (int)Math.Round(size * padding);
            int inner = size - pad * 2;
            double scale = Math.Min((double)inner / cw, (double)inner / ch);
            int dw = Math.Max(1, (int)Math.Round(cw * scale)), dh = Math.Max(1, (int)Math.Round(ch * scale));
            int dx = (size - dw) / 2, dy = (size - dh) / 2;

            ImageCodecInfo codec = ImageCodecInfo.GetImageEncoders()[1];
            foreach (ImageCodecInfo c in ImageCodecInfo.GetImageEncoders()) if (c.MimeType == "image/jpeg") codec = c;

            using (Bitmap dst = new Bitmap(size, size, PixelFormat.Format24bppRgb))
            using (Graphics gfx = Graphics.FromImage(dst))
            using (ImageAttributes ia = new ImageAttributes())
            {
                gfx.InterpolationMode = InterpolationMode.HighQualityBicubic;
                gfx.SmoothingMode = SmoothingMode.HighQuality;
                gfx.PixelOffsetMode = PixelOffsetMode.HighQuality;
                gfx.CompositingQuality = CompositingQuality.HighQuality;
                ia.SetWrapMode(WrapMode.TileFlipXY);
                gfx.Clear(bg);
                gfx.DrawImage(flat, new Rectangle(dx, dy, dw, dh), left, top, cw, ch, GraphicsUnit.Pixel, ia);

                EncoderParameters ep = new EncoderParameters(1);
                ep.Param[0] = new EncoderParameter(Encoder.Quality, (long)quality);
                dst.Save(output, codec, ep);
            }
            return string.Format("OK {0}x{1} -> {2}x{3} crop[{4},{5},{6},{7}] bg=#{8:X2}{9:X2}{10:X2}{11}", w, h, size, size, left, top, right, bottom, bg.R, bg.G, bg.B, whitened ? " whitened" : "");
        }
    }

    // Scans one row (row=true) or one column and tells whether it is entirely background.
    private static bool IsBg(byte[] px, int stride, int fixedCoord, int length, int line, int step, bool row, Color bg, int tol)
    {
        for (int i = 0; i < length; i += step)
        {
            int x = row ? i : fixedCoord;
            int y = row ? line : i;
            int o = y * stride + x * 3;
            int d = Math.Abs(px[o] - bg.B) + Math.Abs(px[o + 1] - bg.G) + Math.Abs(px[o + 2] - bg.R);
            if (d > tol) return false;
        }
        return true;
    }
}
"@

$outDir = Split-Path -Parent $OutputPath
if ($outDir) { New-Item -ItemType Directory -Force -Path $outDir | Out-Null }
$resolved = (Resolve-Path -LiteralPath $InputPath).Path
[ProductImageNormalizer]::Run($resolved, $OutputPath, $Size, $Quality, $Padding)
