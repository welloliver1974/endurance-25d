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

# Newest source file we care about. An artifact older than this is stale: it was
# built from code that has since changed. Without this check the script happily
# renames yesterday's binary to today's version number - the file looks new, the
# code inside is old, and every downstream step "succeeds".
function Get-NewestSourceTime {
    $paths = @(
        (Join-Path $root 'src'),
        (Join-Path $root 'public'),
        (Join-Path $root 'package.json'),
        (Join-Path $root 'next.config.mjs')
    )
    $newest = Get-Item (Join-Path $root 'package.json')
    foreach ($p in $paths) {
        if (-not (Test-Path $p)) { continue }
        $item = Get-Item $p
        if ($item.PSIsContainer) {
            Get-ChildItem $p -Recurse -File -ErrorAction SilentlyContinue | ForEach-Object {
                if ($_.LastWriteTime -gt $newest.LastWriteTime) { $newest = $_ }
            }
        } elseif ($item.LastWriteTime -gt $newest.LastWriteTime) {
            $newest = $item
        }
    }
    return $newest
}

$newestSource = Get-NewestSourceTime

function Copy-Artifact([string]$Source, [string]$Name) {
    if (-not (Test-Path $Source)) {
        Write-Host "  -  $Name (not built)" -ForegroundColor DarkGray
        return $false
    }
    $file    = Get-Item $Source
    $builtAt = $file.LastWriteTime
    $stale   = $builtAt -lt $newestSource.LastWriteTime
    $target  = Join-Path $out $Name
    $mb = [math]::Round($file.Length / 1MB, 1)

    if ($stale) {
        # Do not leave a stale binary wearing the new version number.
        if (Test-Path $target) { Remove-Item $target -Force }
        Write-Host "  !! $Name ($mb MB) - STALE" -ForegroundColor Red
        Write-Host "     built $($builtAt.ToString('dd/MM/yyyy HH:mm:ss'))" -ForegroundColor Red
        Write-Host "     newest source is $($newestSource.LastWriteTime.ToString('dd/MM/yyyy HH:mm:ss')) ($($newestSource.Name))" -ForegroundColor Red
        Write-Host "     This binary predates the current code. Rebuild it:" -ForegroundColor Yellow
        Write-Host "       npm run android:debug / npm run desktop:build" -ForegroundColor Yellow
        $script:staleCount++
    } else {
        Write-Host "  OK $Name ($mb MB, built $($builtAt.ToString('dd/MM HH:mm')))" -ForegroundColor Green
    }
    return $true
}

Write-Host ""
Write-Host "Endurance 25D $version - collecting artifacts" -ForegroundColor Cyan
Write-Host "--------------------------------------------------"

$found = 0
$staleCount = 0

# --- Android (Gradle default output) ---
$apk = Join-Path $root 'android\app\build\outputs\apk\debug\app-debug.apk'
if (Copy-Artifact $apk "Endurance-25D-$version-debug.apk") { $found++ }

# Also accept an already-renamed APK from a signed release build.
$relApk = Join-Path $root 'android\app\build\outputs\apk\release\app-release.apk'
if (Copy-Artifact $relApk "Endurance-25D-$version-release.apk") { $found++ }

# --- Windows (Tauri 2 bundler output) ---
# target/release/bundle ACCUMULATES every build ever made, so taking "all files"
# copies a dozen old installers onto the same target name. Take only the newest
# file per artifact kind, or nothing is collected at all.
$bundle = Join-Path $root 'src-tauri\target\release\bundle'
if (Test-Path $bundle) {
    $kinds = @(
        @{ Pattern = '*.msi'; Suffix = 'windows-x64.msi' },
        @{ Pattern = '*-setup.exe'; Suffix = 'windows-x64-setup.exe' },
        @{ Pattern = '*portable*.exe'; Suffix = 'windows-x64-portable.exe' }
    )
    foreach ($kind in $kinds) {
        $newest = Get-ChildItem -Path $bundle -Recurse -Filter $kind.Pattern -File -ErrorAction SilentlyContinue |
            Sort-Object LastWriteTime -Descending | Select-Object -First 1
        if ($newest) {
            if (Copy-Artifact $newest.FullName "Endurance-25D-$version-$($kind.Suffix)") { $found++ }
        } else {
            Write-Host "  -  Endurance-25D-$version-$($kind.Suffix) (not built)" -ForegroundColor DarkGray
        }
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

if ($staleCount -gt 0) {
    Write-Host ""
    Write-Host "$staleCount of $found artifact(s) are STALE - do not publish them." -ForegroundColor Red
    Write-Host "They were built before the current source. Rebuild, then run this again." -ForegroundColor Red
    exit 2
}

Write-Host "$found artifact(s) in $out" -ForegroundColor Green
Get-ChildItem $out -File | Select-Object Name, @{n='MB';e={[math]::Round($_.Length/1MB,1)}} |
    Format-Table -AutoSize

if ($Open) { Start-Process explorer.exe $out }
