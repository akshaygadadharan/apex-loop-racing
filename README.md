<div align="center">

# 🏎️ APEX LOOP — 3D Arcade Grand Prix

**A high-speed 3D browser & mobile racing game built with Three.js, Vite, and WebAudio.**  
Real Lamborghini Aventador `.glb`, 3 winding elevated circuits, 7-speed V12 gearbox, drift-to-nitro physics, recorded multi-RPM engine audio, and Capacitor Android packaging.

[![CI Build](https://github.com/akshaygadadharan/apex-loop-racing/actions/workflows/ci.yml/badge.svg)](https://github.com/akshaygadadharan/apex-loop-racing/actions/workflows/ci.yml)
[![Vite](https://img.shields.io/badge/Vite-8.1-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Three.js](https://img.shields.io/badge/Three.js-0.185-000000?style=for-the-badge&logo=threedotjs&logoColor=white)](https://threejs.org/)
[![JavaScript](https://img.shields.io/badge/ES_Modules-JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Android](https://img.shields.io/badge/Capacitor-Play_Store_Ready-119EFF?style=for-the-badge&logo=capacitor&logoColor=white)](https://capacitorjs.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-24d66c?style=for-the-badge)](./LICENSE)

<br/>

**[▶ Play Live Demo](https://akshaygadadharan.github.io/apex-loop-racing/)** · **[🐛 Report Bug](https://github.com/akshaygadadharan/apex-loop-racing/issues/new?template=bug_report.yml)** · **[✨ Request Feature](https://github.com/akshaygadadharan/apex-loop-racing/issues/new?template=feature_request.yml)** · **[🤝 Contributing](./CONTRIBUTING.md)**

</div>

---

## ✨ Features

- **Real 3D Lamborghini Aventador (`public/models/car.glb`)** — Clearcoat metallic `MeshPhysicalMaterial` with live Garage paint switching, dark tinted reflective glass, grounded AO contact shadow, and separate re-pivoted `FL / FR / RL / RR` wheels that spin and steer.
- **3 Distinct 3D Spline Circuits (`CatmullRomCurve3`)**:
  - **Metropolis Dusk** — Rain-slicked city highway, glowing billboards, circling helicopters with volumetric searchlights, and an illuminated tunnel.
  - **Coastal Sunset** — Golden horizon sweepers and elevated viaduct ridges.
  - **Alpine Night** — High-altitude mountain climb (`+15.5m`) and cool indigo lighting.
- **7-Speed ISR Auto-Gearbox (`gearbox.js`)** — Realistic `8,500 RPM` V12 redline, per-gear speed ceilings (`1 → 7` + `R`), torque curves, shift cooldown, and downshifts into hairpins.
- **Arcade Drift, Jump Ramps & Nitro Shockwave** — Slip-angle drifting (`SPACE`) rapidly charges Nitro and builds Drift Score; hitting sloped `▲ JUMP ▲` ramps launches the car airborne with gravity physics and **`AIR TIME! +NITRO`** rewards.
- **Hybrid Recorded Audio Engine (`audio.js`)** — Crossfades and pitch-scales real recorded `engine_low.mp3` and `engine_high.mp3` stems by live RPM, layered with a looping cyberpunk racing soundtrack (`music.mp3`) that auto-ducks on impact, plus wind rush, tire screech, boost pad whoosh, and lap chimes.
- **Garage & Career Progression (`data.js`)** — 4 unlockable supercars (`Apex GT-X`, `Crimson V12`, `Venom R`, `Phantom EV`), `LVL 0 → 3` upgrades (`SPD`, `ACC`, `HND`, `NOS`), 3-star track objectives, coins, and `localStorage` persistence.
- **5-Second Crash Auto-Restart** — Dramatic collision overlay with spark burst, camera shake, live `5 → 1` countdown, and instant **`Restart Now`** option.
- **Multi-Input Ready** — Keyboard (`WASD` / Arrows), **Gamepad API** (Xbox / PlayStation / Bluetooth), **Mobile Touch Controls**, and **Auto-Gas toggle**.

---

## 🎮 Controls

| Action | Keyboard | Touch / Mobile | Gamepad |
|---|---|---|---|
| Accelerate | `W` / `↑` | Auto-Gas toggle | `RT` / `A` |
| Brake / Reverse | `S` / `↓` | — | `LT` / `B` |
| Steer | `A` `D` / `←` `→` | `◀` `▶` buttons | Left Stick |
| Drift (+Nitro) | `SPACE` | `DRIFT` button | `X` / `LB` |
| Nitro Boost | `SHIFT` | `NITRO` button | `Y` / `RB` |

---

## 🚀 Quick Start

```bash
git clone https://github.com/akshaygadadharan/apex-loop-racing.git
cd apex-loop-racing
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

### 📱 Package for Google Play Store (Capacitor Android)

```bash
npm install -D @capacitor/cli @capacitor/core @capacitor/android
npx cap add android
npm run cap:sync
npm run cap:android
```

---

## 🗂️ Project Architecture

```text
racing-game/
├── index.html              # Garage UI, Telemetry HUD, Touch Controls & Crash Modal
├── style.css               # Frosted-glass UI, responsive layout & speed-line overlay
├── main.js                 # Core game loop, drift/airborne physics, post-processing & state
├── data.js                 # Cars, tracks, mood presets, upgrade stats & localStorage save
├── player.js               # Aventador GLTF loader, clearcoat paint, wheel pivots & shadows
├── track.js                # 3D spline road generator, viaducts, tunnel, boost pads & ramps
├── world.js                # Procedural dusk/sunset/alpine sky shader & RoomEnvironment
├── scenery.js              # Skyscrapers, LED billboards & animated searchlight helicopters
├── traffic.js              # Competitive AI rival racers with rubber-banding & weaving
├── gearbox.js              # 7-speed Aventador ISR gearbox & V12 torque curve
├── audio.js                # Hybrid recorded MP3 RPM crossfader + music ducking + SFX
├── particles.js            # Pooled tire smoke, golden wheel sparks & nitro trails
├── skidmarks.js            # Fading tire skid ribbon manager
├── camera.js               # Showroom orbit camera + dynamic FOV chase camera & shake
├── input.js                # Unified Keyboard / Touch / Auto-Gas / Gamepad abstraction
├── ui.js                   # Live spline minimap, RPM/Nitro gauges, timer & toast alerts
├── textures.js             # Procedural PBR asphalt, concrete, carbon, glass & banner maps
├── capacitor.config.json   # Android AAB Play Store packaging configuration
└── public/
    ├── models/car.glb      # Lamborghini Aventador 3D model
    ├── audio/              # engine_low.mp3, engine_high.mp3, music.mp3
    └── ASSETS_GUIDE.md     # Asset drop-in & packaging documentation
```

---

## 🙏 Asset Credits

- **3D Car Model**: *Lamborghini Aventador* by **Ignition Labs** via [Poly Pizza](https://poly.pizza/m/5zUWP5UsLg-)
- **Audio & Music**: Free royalty-free audio via [Pixabay](https://pixabay.com/)

---

## 📄 License

Distributed under the **MIT License**. See [LICENSE](./LICENSE) for details.
