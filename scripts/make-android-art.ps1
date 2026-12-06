# Generates Android launcher icons and splash screens from the PWA artwork.
# Usage: powershell -ExecutionPolicy Bypass -File scripts/make-android-art.ps1
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$res = Join-Path $root 'android\app\src\main\res'
$iconSrc = Join-Path $root 'public\icons\icon-512.png'
$adaptiveSrc = Join-Path $root 'public\icons\icon-512-maskable.png'
$splashSrc = Join-Path $root 'public\icons\og-image.png'
$bg = [System.Drawing.ColorTranslator]::FromHtml('#050A14')

function New-ScaledImage {
  param([string]$Source, [int]$Width, [int]$Height, [string]$Target, [bool]$Cover)
  $img = [System.Drawing.Image]::FromFile($Source)
  $bmp = New-Object System.Drawing.Bitmap($Width, $Height)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.Clear($bg)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $scale = if ($Cover) {
    [Math]::Max($Width / $img.Width, $Height / $img.Height)
  } else {
    [Math]::Min($Width / $img.Width, $Height / $img.Height)
  }
  $w = [int][Math]::Round($img.Width * $scale)
  $h = [int][Math]::Round($img.Height * $scale)
  $x = [int](($Width - $w) / 2)
  $y = [int](($Height - $h) / 2)
  $g.DrawImage($img, $x, $y, $w, $h)
  $bmp.Save($Target, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose(); $img.Dispose()
}

$icons = @(
  @{ dir = 'mipmap-mdpi'; legacy = 48; fg = 108 },
  @{ dir = 'mipmap-hdpi'; legacy = 72; fg = 162 },
  @{ dir = 'mipmap-xhdpi'; legacy = 96; fg = 216 },
  @{ dir = 'mipmap-xxhdpi'; legacy = 144; fg = 324 },
  @{ dir = 'mipmap-xxxhdpi'; legacy = 192; fg = 432 }
)

foreach ($icon in $icons) {
  $dir = Join-Path $res $icon.dir
  New-ScaledImage -Source $iconSrc -Width $icon.legacy -Height $icon.legacy -Target (Join-Path $dir 'ic_launcher.png') -Cover $true
  New-ScaledImage -Source $iconSrc -Width $icon.legacy -Height $icon.legacy -Target (Join-Path $dir 'ic_launcher_round.png') -Cover $true
  New-ScaledImage -Source $adaptiveSrc -Width $icon.fg -Height $icon.fg -Target (Join-Path $dir 'ic_launcher_foreground.png') -Cover $true
}

$splashes = @(
  @{ dir = 'drawable'; w = 480; h = 320 },
  @{ dir = 'drawable-land-mdpi'; w = 480; h = 320 },
  @{ dir = 'drawable-land-hdpi'; w = 800; h = 480 },
  @{ dir = 'drawable-land-xhdpi'; w = 1280; h = 720 },
  @{ dir = 'drawable-land-xxhdpi'; w = 1600; h = 960 },
  @{ dir = 'drawable-land-xxxhdpi'; w = 1920; h = 1280 },
  @{ dir = 'drawable-port-mdpi'; w = 320; h = 480 },
  @{ dir = 'drawable-port-hdpi'; w = 480; h = 800 },
  @{ dir = 'drawable-port-xhdpi'; w = 720; h = 1280 },
  @{ dir = 'drawable-port-xxhdpi'; w = 960; h = 1600 },
  @{ dir = 'drawable-port-xxxhdpi'; w = 1280; h = 1920 }
)

foreach ($splash in $splashes) {
  New-ScaledImage -Source $splashSrc -Width $splash.w -Height $splash.h -Target (Join-Path (Join-Path $res $splash.dir) 'splash.png') -Cover $true
}

$launcherBackground = Join-Path $res 'values\ic_launcher_background.xml'
@"
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#050A14</color>
</resources>
"@ | Set-Content -Path $launcherBackground -Encoding UTF8

Write-Output 'Android icons and splash screens generated.'
