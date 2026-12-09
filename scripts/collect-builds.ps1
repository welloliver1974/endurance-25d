# collect-builds.ps1 — gather the built artifacts into dist-builds/ with versioned names.
#
# Why this exists: `npm run android:debug` and `npm run desktop:build` write to
# Gradle's and Cargo's own output folders (deep inside android/ and src-tauri/),
# never to dist-builds/. The old BUILD_V2_COMPLETE.md told the user to run
# build-all-v2.sh, which expects artifacts that nothing produces, so the binaries
# existed but were impossible to find.
#
# Usage:
#   powershell -ExecutionPolicy Bypass -File scripts/collect-builds.ps1
#   powershell -ExecutionPolicy Bypass -File scripts/collect-builds.ps1 -Open
#
# -Open reveals dist-builds/ in Explorer when done.

param([switch]$Open)

$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$out  = Join-Path $root 'dist-builds'
New-Item -ItemType Directory -Force -Path $out | Out-Null

# Single source of truth for the version: package.json.
$pkg     = Get-Content (Join-Path $root 'package.json') -Raw | ConvertFrom-Json
$version = $pkg.version

function Copy-Artifact([string]$Source, [string]$Name) {
    if (-not (Test-Path $Source)) {
        Write-Host "  -  $Name (not built)" -ForegroundColor DarkGray
        return $false
    }
    $target = Join-Path $out $Name
    Copy-Item $Source $target -Force
    $mb = [math]::Round((Get-Item $target).Length / 1MB, 1)
    Write-Host "  OK $Name ($mb MB)" -ForegroundColor Green
    return $true
}

Write-Host ""
Write-Host "Endurance 25D $version - collecting artifacts" -ForegroundColor Cyan
Write-Host "--------------------------------------------------"

$found = 0

# --- Android (Gradle default output) ---
$apk = Join-Path $root 'android\app\build\outputs\apk\debug\app-debug.apk'
if (Copy-Artifact $apk "Endurance-25D-$version-debug.apk") { $found++ }

# Also accept an already-renamed APK from a signed release build.
$relApk = Join-Path $root 'android\app\build\outputs\apk\release\app-release.apk'
if (Copy-Artifact $relApk "Endurance-25D-$version-release.apk") { $found++ }

# --- Windows (Tauri 2 bundler output) ---
$bundle = Join-Path $root 'src-tauri\target\release\bundle'
if (Test-Path $bundle) {
    Get-ChildItem -Path $bundle -Recurse -Include *.msi, *.exe -File | ForEach-Object {
        $suffix = switch ($_.Extension) {
            '.msi' { 'windows-x64.msi' }
            '.exe' {
                if ($_.Name -match 'setup') { 'windows-x64-setup.exe' }
                elseif ($_.Name -match 'portable') { 'windows-x64-portable.exe' }
                else { 'windows-x64.exe' }
            }
        }
        if (Copy-Artifact $_.FullName "Endurance-25D-$version-$suffix") { $found++ }
    }
} else {
    Write-Host "  -  Windows bundles (not built: run npm run desktop:build)" -ForegroundColor DarkGray
}

Write-Host "--------------------------------------------------"

if ($found -eq 0) {
    Write-Host "Nothing found. Build first:" -ForegroundColor Yellow
    Write-Host "  npm run android:debug      (APK)"
    Write-Host "  npm run desktop:build      (MSI + setup EXE)"
    exit 1
}

# Hashes, same format the previous releases used.
Get-ChildItem $out -File | Where-Object { $_.Name -ne 'SHA256SUMS.txt' } |
    ForEach-Object {
        $h = (Get-FileHash $_.FullName -Algorithm SHA256).Hash.ToLower()
        "$h  $($_.Name)"
    } | Set-Content (Join-Path $out 'SHA256SUMS.txt') -Encoding ASCII

Write-Host "$found artifact(s) in $out" -ForegroundColor Green
Get-ChildItem $out -File | Select-Object Name, @{n='MB';e={[math]::Round($_.Length/1MB,1)}} |
    Format-Table -AutoSize

if ($Open) { Start-Process explorer.exe $out }
