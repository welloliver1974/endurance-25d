# Generates the PWA / store artwork for Endurance 25D with System.Drawing.
# Run from anywhere:  powershell -ExecutionPolicy Bypass -File scripts/make-icons.ps1

Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$icons = Join-Path $root 'public/icons'
New-Item -ItemType Directory -Force -Path $icons | Out-Null

function New-Canvas([int]$w, [int]$h) {
  $bmp = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  return @{ Bitmap = $bmp; Graphics = $g }
}

function C([string]$hex) { return [System.Drawing.ColorTranslator]::FromHtml($hex) }
function B([string]$hex) { return New-Object System.Drawing.SolidBrush((C $hex)) }
function P([string]$hex, [float]$width) { return New-Object System.Drawing.Pen((C $hex), $width) }

function RoundedPath([float]$x, [float]$y, [float]$w, [float]$h, [float]$r) {
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  if ($r -le 0.01) {
    $path.AddRectangle((New-Object System.Drawing.RectangleF($x, $y, $w, $h)))
    return $path
  }
  $d = $r * 2
  $path.AddArc($x, $y, $d, $d, 180, 90)
  $path.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
  $path.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
  $path.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
  $path.CloseFigure()
  return $path
}

function Draw-Stripe($g, [float]$x, [float]$y, [float]$w, [float]$h, [float]$skew = 16) {
  # Parallelogram stripe segments: amber / near-black, leaning right.
  $amber = B '#FFB020'
  $dark = B '#141414'
  $seg = $w / 10
  for ($i = 0; $i -lt 10; $i++) {
    $brush = if ($i % 2 -eq 0) { $amber } else { $dark }
    $x0 = $x + $i * $seg
    $points = @(
      (New-Object System.Drawing.PointF(($x0 + $skew), $y)),
      (New-Object System.Drawing.PointF(($x0 + $seg + $skew + 0.6), $y)),
      (New-Object System.Drawing.PointF(($x0 + $seg + 0.6), ($y + $h))),
      (New-Object System.Drawing.PointF($x0, ($y + $h)))
    )
    $g.FillPolygon($brush, $points)
  }
  $amber.Dispose(); $dark.Dispose()
}

function Draw-Wordmark($g, [float]$cx, [float]$cy, [float]$mark, [float]$shadowOffset) {
  $family = New-Object System.Drawing.FontFamily('Arial Black')
  $fmt = New-Object System.Drawing.StringFormat
  $fmt.Alignment = [System.Drawing.StringAlignment]::Center
  $fmt.LineAlignment = [System.Drawing.StringAlignment]::Center
  $fmt.FormatFlags = [System.Drawing.StringFormatFlags]::NoWrap

  # Measure at 100px and scale the font so the wordmark is exactly $mark wide.
  $probe = New-Object System.Drawing.Font($family, 100, [System.Drawing.FontStyle]::Italic, [System.Drawing.GraphicsUnit]::Pixel)
  $probeSize = $g.MeasureString('25D', $probe, 4096, $fmt)
  $fontSize = 100 * ($mark / [Math]::Max(1, $probeSize.Width))
  $probe.Dispose()

  $font = New-Object System.Drawing.Font($family, $fontSize, [System.Drawing.FontStyle]::Italic, [System.Drawing.GraphicsUnit]::Pixel)
  $one = $g.MeasureString('25', $font, 4096, $fmt)
  $d = $g.MeasureString('D', $font, 4096, $fmt)
  $total = $one.Width + $d.Width

  $state = $g.Save()
  $g.TranslateTransform($cx, $cy)

  $shadow = B '#1A1006'
  $white = B '#F7FAFF'
  $amber = B '#FFB020'
  $g.DrawString('25D', $font, $shadow, $shadowOffset, $shadowOffset, $fmt)
  $g.DrawString('25', $font, $white, (-$total / 2 + $one.Width / 2), 0, $fmt)
  $g.DrawString('D', $font, $amber, ($total / 2 - $d.Width / 2), 0, $fmt)

  $g.Restore($state)
  $shadow.Dispose(); $white.Dispose(); $amber.Dispose(); $font.Dispose(); $fmt.Dispose()
}

function Save-Png($bitmap, [string]$path) {
  $bitmap.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
}

# ------------------------------------------------------------------ icon art
function New-Icon([int]$size, [bool]$maskable = $false, [bool]$rounded = $true) {
  $c = New-Canvas $size $size
  $g = $c.Graphics
  $bmp = $c.Bitmap
  $g.Clear([System.Drawing.Color]::Transparent)

  $inset = if ($maskable) { 0.0 } else { $size * 0.045 }
  $radius = if ($maskable -or -not $rounded) { 0.0 } else { $size * 0.22 }
  $rect = RoundedPath $inset $inset ($size - $inset * 2) ($size - $inset * 2) $radius

  $bg = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    (New-Object System.Drawing.RectangleF(0, 0, $size, $size)),
    (C '#14233D'),
    (C '#050810'),
    90
  )
  $g.FillPath($bg, $rect)

  # warm halo behind the wordmark
  for ($i = 10; $i -ge 1; $i--) {
    $alpha = [int](42 * ($i / 10.0) * ($i / 10.0))
    $halo = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb($alpha, 255, 176, 32))
    $pad = $size * (0.10 + 0.028 * $i)
    $g.FillEllipse($halo, $size * 0.5 - $pad, $size * 0.44 - $pad * 0.86, $pad * 2, $pad * 1.72)
    $halo.Dispose()
  }

  $mark = if ($maskable) { $size * 0.62 } else { $size * 0.7 }
  Draw-Wordmark $g ($size * 0.5) ($size * 0.46) $mark ($size * 0.012)

  Draw-Stripe $g ($size * 0.16) ($size * 0.68) ($size * 0.68) ($size * 0.045)

  $dash = B '#3B4A63'
  for ($i = 0; $i -lt 4; $i++) {
    $g.FillRectangle($dash, $size * (0.22 + $i * 0.15), $size * 0.79, $size * 0.06, $size * 0.012)
  }
  $dash.Dispose()

  if (-not $maskable) {
    $border = P '#FFB02066' 2
    $g.DrawPath($border, $rect)
    $border.Dispose()
  }

  $bg.Dispose(); $rect.Dispose()
  $path = Join-Path $icons ("icon-$size" + $(if ($maskable) { '-maskable' } else { '' }) + '.png')
  Save-Png $bmp $path
  $g.Dispose(); $bmp.Dispose()
  Write-Host "  $path"
}

Write-Host 'Endurance 25D - generating icons'
New-Icon 512 $false $true
New-Icon 512 $true $false
New-Icon 192 $false $true
New-Icon 180 $false $true

# 32px favicon
$fx = New-Canvas 32 32
$fg = $fx.Graphics
$fb = $fx.Bitmap
$fg.Clear((C '#070B14'))
$fFont = New-Object System.Drawing.Font((New-Object System.Drawing.FontFamily('Arial Black')), 19, [System.Drawing.FontStyle]::Italic, [System.Drawing.GraphicsUnit]::Pixel)
$fFmt = New-Object System.Drawing.StringFormat
$fFmt.Alignment = [System.Drawing.StringAlignment]::Center
$fFmt.LineAlignment = [System.Drawing.StringAlignment]::Center
$white = B '#F7FAFF'
$amber = B '#FFB020'
$fg.DrawString('25', $fFont, $white, 9, 9, $fFmt)
$fg.DrawString('D', $fFont, $amber, 23, 9, $fFmt)
$fg.FillRectangle($amber, 5, 25, 22, 2)
$favPath = Join-Path $icons 'favicon-32.png'
Save-Png $fb $favPath
$white.Dispose(); $amber.Dispose(); $fFont.Dispose(); $fFmt.Dispose()
$fg.Dispose(); $fb.Dispose()
Write-Host "  $favPath"

Copy-Item (Join-Path $icons 'icon-180.png') (Join-Path $icons 'apple-touch-icon.png') -Force

# ------------------------------------------------------------------ OG image
$w = 1200; $h = 630
$c = New-Canvas $w $h
$g = $c.Graphics
$bmp = $c.Bitmap

$bg = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
  (New-Object System.Drawing.RectangleF(0, 0, $w, $h)),
  (C '#101B30'),
  (C '#04060C'),
  90
)
$g.FillRectangle($bg, 0, 0, $w, $h)

# sunset glow (soft radial halo + disc)
$glowPath = New-Object System.Drawing.Drawing2D.GraphicsPath
$glowPath.AddEllipse(1004, 196, 182, 182)
$glowBrush = New-Object System.Drawing.Drawing2D.PathGradientBrush($glowPath)
$glowBrush.CenterColor = [System.Drawing.Color]::FromArgb(110, 255, 150, 40)
$glowBrush.SurroundColors = @([System.Drawing.Color]::FromArgb(0, 255, 150, 40))
$g.FillPath($glowBrush, $glowPath)
$glowBrush.Dispose(); $glowPath.Dispose()
$sun = B '#FFB020'
$g.FillEllipse($sun, 1057, 249, 76, 76)
$sun.Dispose()

# distant hills (run to the left edge so there is no vertical seam)
$hill = B '#16233B'
$hills = New-Object System.Drawing.Drawing2D.GraphicsPath
$hills.AddLine(0, 630, 0, 552)
$hills.AddBezier(0, 552, 420, 470, 760, 402, 1200, 350)
$hills.AddLine(1200, 630, 0, 630)
$hills.CloseFigure()
$g.FillPath($hill, $hills)
$hill2 = B '#1D2E4C'
$hills2 = New-Object System.Drawing.Drawing2D.GraphicsPath
$hills2.AddLine(0, 630, 0, 604)
$hills2.AddBezier(0, 604, 420, 552, 800, 520, 1200, 444)
$hills2.AddLine(1200, 630, 0, 630)
$hills2.CloseFigure()
$g.FillPath($hill2, $hills2)
$hill.Dispose(); $hill2.Dispose(); $hills.Dispose(); $hills2.Dispose()

# road perspective
$road = B '#262B36'
$g.FillPolygon($road, @(
  (New-Object System.Drawing.PointF(762, 630)),
  (New-Object System.Drawing.PointF(1018, 630)),
  (New-Object System.Drawing.PointF(904, 392)),
  (New-Object System.Drawing.PointF(876, 392))
))
$road.Dispose()

$shoulder = B '#FFB020'
$g.FillPolygon($shoulder, @(
  (New-Object System.Drawing.PointF(747, 630)),
  (New-Object System.Drawing.PointF(766, 630)),
  (New-Object System.Drawing.PointF(878, 392)),
  (New-Object System.Drawing.PointF(874, 392))
))
$g.FillPolygon($shoulder, @(
  (New-Object System.Drawing.PointF(1014, 630)),
  (New-Object System.Drawing.PointF(1033, 630)),
  (New-Object System.Drawing.PointF(906, 392)),
  (New-Object System.Drawing.PointF(902, 392))
))
$shoulder.Dispose()

$dashBrush = B '#EDEFF4'
$y = 612.0; $dh = 15.0
while ($y -gt 404) {
  $t = ($y - 392) / 238.0
  $dw = 3.0 * (0.5 + (1 - $t) * 2.6)
  $x = 890 - 4 * (1 - $t) - ($dw / 2)
  $g.FillRectangle($dashBrush, $x, $y, $dw, $dh)
  $y -= $dh * 2.45
  $dh *= 0.855
}
$dashBrush.Dispose()

# player car (rear view)
$cx = 890.0; $cy = 506.0; $cw = 140.0; $ch = 86.0
$top = $cy - $ch / 2
$bottom = $cy + $ch / 2
$body = B '#E8EBF2'
$g.FillPolygon($body, @(
  (New-Object System.Drawing.PointF(($cx - $cw * 0.46), $bottom)),
  (New-Object System.Drawing.PointF(($cx + $cw * 0.46), $bottom)),
  (New-Object System.Drawing.PointF(($cx + $cw * 0.33), $top)),
  (New-Object System.Drawing.PointF(($cx - $cw * 0.33), $top))
))
$body.Dispose()
# dark cockpit + airbox
$glass = B '#0B0E14'
$g.FillEllipse($glass, ($cx - 28), ($cy - 30), 56, 22)
$g.FillRectangle($glass, ($cx - 11), ($top + 9), 22, 16)
$glass.Dispose()
# red rear wing, stripe and taillights
$red = B '#C2181D'
$g.FillRectangle($red, ($cx - 58), ($cy + 25), 116, 14)
$g.FillRectangle($red, ($cx - 44), ($cy - 40), 88, 9)
$g.FillRectangle($red, ($cx - 36), ($cy + 9), 22, 6)
$g.FillRectangle($red, ($cx + 14), ($cy + 9), 22, 6)
$red.Dispose()

# left: wordmark and copy
$g.DrawString('ENDURANCE', (New-Object System.Drawing.Font('Segoe UI', 24, [System.Drawing.FontStyle]::Bold)), (B '#FFB020'), 74, 92)

$titleFont = New-Object System.Drawing.Font((New-Object System.Drawing.FontFamily('Arial Black')), 142, [System.Drawing.FontStyle]::Italic, [System.Drawing.GraphicsUnit]::Pixel)
$titleFmt = New-Object System.Drawing.StringFormat
$titleFmt.FormatFlags = [System.Drawing.StringFormatFlags]::NoWrap
$white = B '#F7FAFF'
$amber = B '#FFB020'
$g.DrawString('25', $titleFont, $white, 60, 132)
$m25 = $g.MeasureString('25', $titleFont)
$g.DrawString('D', $titleFont, $amber, (60 + $m25.Width - 12), 132)
$white.Dispose(); $amber.Dispose()

Draw-Stripe $g 76 324 300 12

$subFont = New-Object System.Drawing.Font('Segoe UI', 25, [System.Drawing.FontStyle]::Regular)
$sub = B '#C9D3E3'
$sub2 = B '#7F8CA3'
$g.DrawString('FIVE DAYS. 1,300 CARS. ONE CLOCK.', $subFont, $sub, 76, 366)
$g.DrawString('A 2.5D arcade racing remaster', $subFont, $sub2, 76, 408)
$sub.Dispose(); $sub2.Dispose()

$chips = @('DAY', 'SUNSET', 'NIGHT', 'SNOW', 'NEON CITY')
$x = 76.0
$chipFont = New-Object System.Drawing.Font('Segoe UI', 15, [System.Drawing.FontStyle]::Bold)
$chipBrush = B '#D8BF8A'
$chipPen = P '#FFB02070' 1.5
foreach ($chip in $chips) {
  $size = $g.MeasureString($chip, $chipFont)
  $rectChip = RoundedPath $x 496 ($size.Width + 20) 34 3
  $g.DrawPath($chipPen, $rectChip)
  $g.DrawString($chip, $chipFont, $chipBrush, ($x + 10), 503)
  $x += $size.Width + 32
  $rectChip.Dispose()
}
$chipFont.Dispose(); $chipBrush.Dispose(); $chipPen.Dispose()

$ogPath = Join-Path $icons 'og-image.png'
Save-Png $bmp $ogPath
Write-Host "  $ogPath"

$g.Dispose(); $bmp.Dispose()
Write-Host 'done.'
