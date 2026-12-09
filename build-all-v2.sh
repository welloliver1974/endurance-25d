#!/bin/bash
# build-all-v2.sh - Complete V2 build pipeline for Endurance 25D

set -e

echo "🏁 Endurance 25D V2 - Complete Build Pipeline"
echo "=============================================="

# 1. Clean
echo "🧹 Cleaning..."
rm -rf node_modules package-lock.json out dist-builds
rm -rf android/app/build

# 2. Install
echo "📦 Installing dependencies..."
npm install

# 3. Test
echo "🧪 Running tests..."
npm test

# 4. Type check
echo "🔍 Type checking..."
npx tsc --noEmit

# 5. Web build
echo "🌐 Building Web/PWA..."
npm run build

# 6. Android debug
echo "📱 Building Android Debug APK..."
npm run android:debug

# 7. Windows
echo "💻 Building Windows Desktop..."
npm run desktop:build

# 8. Verify artifacts
echo ""
echo "✅ Build Complete! Artifacts:"
echo "-------------------------------"
ls -la out/ 2>/dev/null && echo "Web: out/ ✓" || echo "Web: ❌"
ls -la android/app/build/outputs/apk/debug/app-debug.apk 2>/dev/null && echo "Android: app-debug.apk ✓" || echo "Android: ❌"
ls -la dist-builds/Endurance-25D-V2-*.msi 2>/dev/null && echo "Windows: MSI ✓" || echo "Windows: ❌"
ls -la dist-builds/Endurance-25D-V2-*-setup.exe 2>/dev/null && echo "Windows: Setup EXE ✓" || echo "Windows: ❌"
ls -la dist-builds/Endurance-25D-V2-*-portable.exe 2>/dev/null && echo "Windows: Portable EXE ✓" || echo "Windows: ❌"

echo ""
echo "🎮 All V2 features compiled and ready!"
echo "Test on device/emulator before distribution."