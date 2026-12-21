# Production Asset Drop-In Guide (Zero Code Changes Needed)

The game engine already has automatic loaders wired for studio-grade 3D, HDRI, and audio assets.
When any file below is missing, the game silently uses its built-in procedural fallback with zero errors.

## 1. Studio Supercar `.glb` Model
- **Path**: `public/models/car.glb`
- **Loader**: `GLTFLoader` in `player.js` (auto-scales to `4.4m`, centers, enables shadows)
- **Recommended free sources**: Sketchfab (CC0 / CC-BY `.glb`), Blender exports (`< 80k` tris for smooth 60 FPS on mobile)

## 2. Real Dusk/City HDRI Reflections
- **Path**: `public/env/sky.hdr`
- **Loader**: `RGBELoader` + `PMREMGenerator` in `world.js`
- **Recommended free sources**: Poly Haven (1K or 2K `.hdr` equirectangular map)

## 3. Recorded Engine Audio Stems & Racing Soundtrack
- **Paths**:
  - `public/audio/engine_low.mp3` — Idle / low-RPM loop
  - `public/audio/engine_high.mp3` — High-RPM redline scream loop
  - `public/audio/music.mp3` — Background electronic soundtrack (auto-ducks on rival bump)
- **Loader**: Hybrid crossfade engine in `audio.js`

## 4. Build for Google Play Store (Android AAB / APK)
```bash
npm install -D @capacitor/cli @capacitor/core @capacitor/android
npx cap add android
npm run cap:sync
npm run cap:android
```
Then in Android Studio: **Build → Generate Signed Bundle / APK (AAB)** for Play Store upload.
