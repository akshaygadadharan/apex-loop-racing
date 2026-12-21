// main.js — Apex Loop Play Store Edition
// Multi-Track 3D Circuits, Jump Ramps & Airborne Physics, Garage Unlock/Upgrade System,
// 3-Star Career Objectives, Mobile Touch Controls, Auto-Gas, Gamepad API & HDR Drop-In Hooks.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { createPlayer } from './player.js';
import { getEffectiveInput, setTouchKey, setAutoGas, resetKeys } from './input.js';
import { createWorld } from './world.js';
import { ChaseCamera } from './camera.js';
import { createTrack } from './track.js';
import { UIManager } from './ui.js';
import { createScenery } from './scenery.js';
import { SkidManager } from './skidmarks.js';
import { TrafficManager, DIFFICULTY_PRESETS } from './traffic.js';
import { AudioManager } from './audio.js';
import { Gearbox } from './gearbox.js';
import { ParticleSystem } from './particles.js';
import { CARS, TRACKS, loadCareer, saveCareer, getCarEffectiveStats } from './data.js';

// --- 1. Career Save State ---
const career = loadCareer();
function getSelectedCar() {
    return CARS.find(c => c.id === career.selectedCar) || CARS[0];
}
function getSelectedTrack() {
    return TRACKS.find(t => t.id === career.selectedTrack) || TRACKS[0];
}

// --- 2. Scene, Camera, Renderer ---
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.1, 1400);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
document.body.appendChild(renderer.domElement);

// Minimal glare-free bloom so car paint & glass stay razor-sharp
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.12, 0.22, 1.25);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// --- 3. Core Systems ---
const chaseCam = new ChaseCamera(camera);
const ui = new UIManager();
const audioManager = new AudioManager();
const gearbox = new Gearbox();
const particles = new ParticleSystem(scene);
const skidManager = new SkidManager(scene);

// --- 4. Environment, Lights & Dynamic Track Container ---
const activeTrackCfg = getSelectedTrack();
const world = createWorld(scene, renderer, activeTrackCfg.mood);

const hemiLight = new THREE.HemisphereLight(activeTrackCfg.mood.hemiSky, activeTrackCfg.mood.hemiGround, 0.88);
scene.add(hemiLight);

const sunDirLight = new THREE.DirectionalLight(activeTrackCfg.mood.sunLight, activeTrackCfg.mood.sunIntensity);
sunDirLight.position.copy(world.sunDir).multiplyScalar(220);
sunDirLight.castShadow = true;
sunDirLight.shadow.mapSize.width = 2048;
sunDirLight.shadow.mapSize.height = 2048;
sunDirLight.shadow.camera.near = 20;
sunDirLight.shadow.camera.far = 520;
sunDirLight.shadow.camera.top = 210;
sunDirLight.shadow.camera.bottom = -210;
sunDirLight.shadow.camera.left = -260;
sunDirLight.shadow.camera.right = 200;
sunDirLight.shadow.bias = -0.0004;
scene.add(sunDirLight);

const trackContainer = new THREE.Group();
scene.add(trackContainer);
const sceneryContainer = new THREE.Group();
scene.add(sceneryContainer);

let track = null;
let scenery = null;
let traffic = null;
let currentDifficulty = 'medium';

function loadTrackEnvironment(trackCfg) {
    trackContainer.clear();
    sceneryContainer.clear();
    if (traffic) {
        scene.remove(traffic.group);
        traffic = null;
    }

    world.applyMood(trackCfg.mood);
    hemiLight.color.setHex(trackCfg.mood.hemiSky);
    hemiLight.groundColor.setHex(trackCfg.mood.hemiGround);
    sunDirLight.color.setHex(trackCfg.mood.sunLight);
    sunDirLight.intensity = trackCfg.mood.sunIntensity;

    track = createTrack(trackContainer, trackCfg);
    scenery = createScenery(sceneryContainer, track);
    ui.setMinimapTrack(track.minimapPoints);
    traffic = new TrafficManager(scene, track, currentDifficulty);
}

// --- 5. Player Hypercar ---
const player = createPlayer(getSelectedCar().color);
scene.add(player.mesh);

loadTrackEnvironment(activeTrackCfg);

// --- 6. Game & Physics State ---
let gameMode = 'menu'; // 'menu' | 'countdown' | 'racing' | 'finished'
let countdownTimers = [];
let raceStartTime = 0;

let carPos = new THREE.Vector3();
let carHeading = 0;
let speed = 0;
let airHeight = 0;
let velY = 0;
let isAirborne = false;
let rampCooldown = 0;

let driftAngle = 0;
let steerVisual = 0;
let pitchVisual = 0;
let rollVisual = 0;
let slopePitch = 0;
let nitro = 1.0;
let lastGear = '1';
let nearMissCooldown = 0;
let driftToastCooldown = 0;
let boostPadCooldown = 0;
let padSurgeTimer = 0;
let driftScore = 0;
let boostPadsHit = 0;

let playerT = 0;
let prevT = 0;
let lapsCompleted = 0;
let playerProgress = 0;
const TOTAL_LAPS = 3;

const leftWheelWorldPos = new THREE.Vector3();
const rightWheelWorldPos = new THREE.Vector3();
const exhaustWorldPos = new THREE.Vector3();
const forwardVec = new THREE.Vector3();

// --- 7. DOM References & Garage UI ---
const startScreen = document.getElementById('start-screen');
const startBtn = document.getElementById('start-btn');
const countdownDisplay = document.getElementById('countdown-display');
const finishScreen = document.getElementById('finish-screen');
const finishRankTitle = document.getElementById('finish-rank-title');
const finishStarsEl = document.getElementById('finish-stars');
const finishTimeEl = document.getElementById('finish-time');
const finishRewardEl = document.getElementById('finish-reward');
const finishRestartBtn = document.getElementById('finish-restart-btn');
const finishMenuBtn = document.getElementById('finish-menu-btn');
const crashScreen = document.getElementById('crash-screen');
const crashTimerEl = document.getElementById('crash-timer');
const crashNowBtn = document.getElementById('crash-now-btn');
const crashMenuBtn = document.getElementById('crash-menu-btn');
let crashInterval = null;

const coinsDisplay = document.getElementById('coins-display');
const carTabsEl = document.getElementById('car-tabs');
const carNameLabel = document.getElementById('car-name-label');
const carUpgLabel = document.getElementById('car-upg-label');
const carActionBtn = document.getElementById('car-action-btn');
const trackListEl = document.getElementById('track-list');
const autogasCheck = document.getElementById('autogas-check');

function renderGarageUI() {
    coinsDisplay.textContent = `🪙 ${career.coins}`;
    const car = getSelectedCar();
    const isUnlocked = career.unlockedCars.includes(car.id);
    const upgLvl = career.upgrades[car.id] || 0;
    const boostPct = upgLvl * 4;

    carNameLabel.textContent = car.name;
    carUpgLabel.textContent = isUnlocked ? `LVL ${upgLvl}/3` : 'LOCKED';
    player.setPaintColor(car.color);

    document.getElementById('stat-spd').style.width = `${Math.min(100, car.bars.spd + boostPct)}%`;
    document.getElementById('stat-acc').style.width = `${Math.min(100, car.bars.acc + boostPct)}%`;
    document.getElementById('stat-hnd').style.width = `${Math.min(100, car.bars.hnd + boostPct)}%`;
    document.getElementById('stat-nos').style.width = `${Math.min(100, car.bars.nos + boostPct)}%`;

    if (!isUnlocked) {
        carActionBtn.textContent = `Unlock Car — ${car.price} Coins`;
        carActionBtn.disabled = career.coins < car.price;
    } else if (upgLvl >= 3) {
        carActionBtn.textContent = 'MAX UPGRADED';
        carActionBtn.disabled = true;
    } else {
        const upgCost = (upgLvl + 1) * 400;
        carActionBtn.textContent = `Upgrade (LVL ${upgLvl + 1}) — ${upgCost} Coins`;
        carActionBtn.disabled = career.coins < upgCost;
    }

    // Car tabs
    carTabsEl.innerHTML = '';
    CARS.forEach(c => {
        const btn = document.createElement('button');
        btn.className = 'car-tab' + (c.id === car.id ? ' selected' : '');
        const owned = career.unlockedCars.includes(c.id);
        btn.textContent = owned ? c.name.split(' ')[0] : `🔒 ${c.name.split(' ')[0]}`;
        btn.style.borderBottom = `3px solid #${c.color.toString(16).padStart(6, '0')}`;
        btn.addEventListener('click', () => {
            career.selectedCar = c.id;
            saveCareer(career);
            renderGarageUI();
        });
        carTabsEl.appendChild(btn);
    });

    // Track cards
    trackListEl.innerHTML = '';
    TRACKS.forEach(t => {
        const btn = document.createElement('button');
        btn.className = 'track-card' + (t.id === career.selectedTrack ? ' selected' : '');
        const stars = career.stars[t.id] || 0;
        const starText = '★'.repeat(stars) + '☆'.repeat(3 - stars);
        btn.innerHTML = `<div><strong>${t.name}</strong><small>${t.subtitle}</small></div><div class="track-stars">${starText}</div>`;
        btn.addEventListener('click', () => {
            if (career.selectedTrack === t.id) return;
            career.selectedTrack = t.id;
            saveCareer(career);
            loadTrackEnvironment(t);
            resetRaceState();
            renderGarageUI();
        });
        trackListEl.appendChild(btn);
    });

    // Disable race button if selected car is locked
    startBtn.disabled = !isUnlocked;
    startBtn.textContent = isUnlocked ? 'Race Now' : 'Unlock Car First';
}

carActionBtn.addEventListener('click', () => {
    const car = getSelectedCar();
    const isUnlocked = career.unlockedCars.includes(car.id);
    if (!isUnlocked) {
        if (career.coins >= car.price) {
            career.coins -= car.price;
            career.unlockedCars.push(car.id);
            saveCareer(career);
            audioManager.playLapChime();
            renderGarageUI();
        }
    } else {
        const lvl = career.upgrades[car.id] || 0;
        const cost = (lvl + 1) * 400;
        if (lvl < 3 && career.coins >= cost) {
            career.coins -= cost;
            career.upgrades[car.id] = lvl + 1;
            saveCareer(career);
            audioManager.playLapChime();
            renderGarageUI();
        }
    }
});

// Difficulty selector
const diffBtns = document.querySelectorAll('.diff-btn');
diffBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        diffBtns.forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        currentDifficulty = btn.dataset.diff;
    });
});

// Auto-gas toggle
autogasCheck.addEventListener('change', (e) => {
    setAutoGas(e.target.checked);
});

// Mobile touch button wiring
document.querySelectorAll('#touch-controls .touch-btn').forEach(btn => {
    const keyName = btn.dataset.key;
    const press = (e) => { e.preventDefault(); setTouchKey(keyName, true); };
    const release = (e) => { e.preventDefault(); setTouchKey(keyName, false); };
    btn.addEventListener('touchstart', press, { passive: false });
    btn.addEventListener('touchend', release, { passive: false });
    btn.addEventListener('mousedown', press);
    btn.addEventListener('mouseup', release);
    btn.addEventListener('mouseleave', release);
});

function ordinal(n) {
    if (n === 1) return '1ST PLACE!';
    if (n === 2) return '2ND PLACE!';
    if (n === 3) return '3RD PLACE!';
    return `${n}TH PLACE`;
}

function clearCountdownTimers() {
    countdownTimers.forEach(id => clearTimeout(id));
    countdownTimers = [];
    if (crashInterval) {
        clearInterval(crashInterval);
        crashInterval = null;
    }
}

function triggerCrash() {
    if (gameMode !== 'racing') return;
    gameMode = 'crashed';
    audioManager.playBump();
    audioManager.silenceEngine();
    chaseCam.addShake(0.65);
    particles.emitSparks(player.mesh.position.clone().add(new THREE.Vector3(0, 0.7, 0)), 26);
    player.setBoostVisual(0, 0);

    let remaining = 5;
    if (crashTimerEl) crashTimerEl.textContent = String(remaining);
    if (crashScreen) crashScreen.style.display = 'flex';

    if (crashInterval) clearInterval(crashInterval);
    crashInterval = setInterval(() => {
        remaining--;
        if (crashTimerEl) crashTimerEl.textContent = String(Math.max(0, remaining));
        if (remaining <= 0) {
            clearInterval(crashInterval);
            crashInterval = null;
            if (crashScreen) crashScreen.style.display = 'none';
            beginRace();
        }
    }, 1000);
}

function resetRaceState() {
    clearCountdownTimers();
    const s = track.sampleAt(0);
    carPos.copy(s.point);
    carHeading = Math.atan2(-s.tangent.x, -s.tangent.z);
    speed = 0;
    airHeight = 0;
    velY = 0;
    isAirborne = false;
    rampCooldown = 0;
    driftAngle = 0;
    steerVisual = 0;
    pitchVisual = 0;
    rollVisual = 0;
    slopePitch = 0;
    nitro = 1.0;
    lastGear = '1';
    nearMissCooldown = 0;
    driftToastCooldown = 0;
    boostPadCooldown = 0;
    padSurgeTimer = 0;
    driftScore = 0;
    boostPadsHit = 0;
    playerT = 0;
    prevT = 0;
    lapsCompleted = 0;
    playerProgress = 0;
    gearbox.reset();

    player.mesh.position.set(carPos.x, carPos.y + 0.02, carPos.z);
    player.mesh.rotation.set(0, carHeading, 0);
    player.bodyGroup.rotation.set(0, 0, 0);
    player.setBrakeLights(false);
    player.setBoostVisual(0, 0);

    chaseCam.reset();
    skidManager.clear();
    particles.clear();
    resetKeys();
    ui.reset();
    ui.updateDifficulty(DIFFICULTY_PRESETS[currentDifficulty].label);
    track.setStartLights('off');
    traffic.setDifficulty(currentDifficulty);
}

function runCountdown(onComplete) {
    gameMode = 'countdown';
    countdownDisplay.style.display = 'block';
    countdownDisplay.style.color = '';
    countdownDisplay.innerText = '3';
    track.setStartLights('3');
    audioManager.playBeep();

    countdownTimers.push(setTimeout(() => {
        countdownDisplay.innerText = '2';
        track.setStartLights('2');
        audioManager.playBeep();
    }, 850));

    countdownTimers.push(setTimeout(() => {
        countdownDisplay.innerText = '1';
        track.setStartLights('1');
        audioManager.playBeep();
    }, 1700));

    countdownTimers.push(setTimeout(() => {
        countdownDisplay.innerText = 'GO!';
        countdownDisplay.style.color = '#24d66c';
        track.setStartLights('go');
        audioManager.playGo();
        onComplete();
        countdownTimers.push(setTimeout(() => {
            countdownDisplay.style.display = 'none';
            track.setStartLights('off');
        }, 850));
    }, 2550));
}

function beginRace() {
    if (!career.unlockedCars.includes(career.selectedCar)) return;
    resetRaceState();
    startScreen.style.display = 'none';
    finishScreen.style.display = 'none';
    if (crashScreen) crashScreen.style.display = 'none';
    runCountdown(() => {
        gameMode = 'racing';
        raceStartTime = performance.now();
    });
}

function triggerFinish() {
    if (gameMode === 'finished') return;
    gameMode = 'finished';
    audioManager.silenceEngine();
    player.setBoostVisual(0, 0);

    const { rank } = traffic.getPlayerPositionRank(playerProgress);
    const elapsedMs = performance.now() - raceStartTime;
    const mins = Math.floor(elapsedMs / 60000);
    const secs = Math.floor((elapsedMs % 60000) / 1000);
    const tenths = Math.floor((elapsedMs % 1000) / 100);

    // 3-Star Career Objectives
    let stars = 0;
    if (rank === 1) stars++;
    if (driftScore >= 400) stars++;
    if (boostPadsHit >= 2) stars++;
    if (stars === 0) stars = 1;

    const trkId = career.selectedTrack;
    career.stars[trkId] = Math.max(career.stars[trkId] || 0, stars);
    const prevBest = career.bestTimes[trkId] || 0;
    const isNewBest = !prevBest || elapsedMs < prevBest;
    if (isNewBest) career.bestTimes[trkId] = elapsedMs;

    const rewardCoins = (rank === 1 ? 450 : rank === 2 ? 300 : 180) + stars * 100 + Math.round(driftScore * 0.15);
    career.coins += rewardCoins;
    saveCareer(career);

    finishRankTitle.textContent = ordinal(rank);
    finishStarsEl.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    finishTimeEl.textContent = `Time: ${mins}:${secs.toString().padStart(2, '0')}.${tenths}  •  Drift: ${Math.round(driftScore)}${isNewBest ? '  •  NEW BEST!' : ''}`;
    finishRewardEl.textContent = `+${rewardCoins} Coins`;
    finishScreen.style.display = 'flex';
}

startBtn.addEventListener('click', beginRace);
finishRestartBtn.addEventListener('click', beginRace);
if (crashNowBtn) crashNowBtn.addEventListener('click', beginRace);
if (crashMenuBtn) crashMenuBtn.addEventListener('click', () => {
    clearCountdownTimers();
    audioManager.silenceEngine();
    if (crashScreen) crashScreen.style.display = 'none';
    resetRaceState();
    renderGarageUI();
    gameMode = 'menu';
    startScreen.style.display = 'flex';
});
finishMenuBtn.addEventListener('click', () => {
    clearCountdownTimers();
    audioManager.silenceEngine();
    finishScreen.style.display = 'none';
    resetRaceState();
    renderGarageUI();
    gameMode = 'menu';
    startScreen.style.display = 'flex';
});

renderGarageUI();
resetRaceState();

// --- 8. Main Animation Loop ---
let prevTime = performance.now();
let elapsedTime = 0;

function animate(now = performance.now()) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
    prevTime = now;
    const dtScale = dt * 60;
    elapsedTime += dt;

    world.update(elapsedTime);
    if (scenery) scenery.update(elapsedTime);

    const isRacing = gameMode === 'racing';
    const inp = getEffectiveInput();
    const carData = getSelectedCar();
    const effStats = getCarEffectiveStats(carData, career.upgrades[carData.id] || 0);
    const baseMaxSpeed = effStats.topSpeed;
    const boostMaxSpeed = effStats.topSpeed * 1.4;

    let isBoosting = false;
    let isDrifting = false;
    let isBraking = false;
    let targetSteer = 0;

    if (isRacing) {
        // On-Road Boost Pad check
        boostPadCooldown = Math.max(0, boostPadCooldown - dt);
        padSurgeTimer = Math.max(0, padSurgeTimer - dt);
        if (track.boostPads && boostPadCooldown <= 0 && !isAirborne) {
            for (const pad of track.boostPads) {
                if (carPos.distanceToSquared(pad.pos) < pad.radiusSq) {
                    boostPadCooldown = 1.1;
                    padSurgeTimer = 1.05;
                    boostPadsHit++;
                    nitro = Math.min(1, nitro + 0.35);
                    speed = Math.min(boostMaxSpeed + 0.06, speed + 0.14);
                    chaseCam.addShake(0.2);
                    audioManager.playBoostPad();
                    ui.showToast('BOOST PAD!  +SPEED', '#00f0ff');
                    break;
                }
            }
        }

        // Physical Jump Ramp Launch!
        rampCooldown = Math.max(0, rampCooldown - dt);
        if (track.ramps && rampCooldown <= 0 && !isAirborne && speed > 0.2) {
            for (const ramp of track.ramps) {
                if (carPos.distanceToSquared(ramp.pos) < ramp.radiusSq) {
                    isAirborne = true;
                    rampCooldown = 1.5;
                    velY = 7.5 + speed * 14.0;
                    nitro = Math.min(1, nitro + 0.3);
                    audioManager.playBoostPad();
                    ui.showToast('AIR TIME!  +NITRO', '#ffae00');
                    break;
                }
            }
        }

        // Gravity & Airborne height physics
        if (isAirborne) {
            velY -= 22.0 * dt;
            airHeight += velY * dt;
            if (airHeight <= 0) {
                airHeight = 0;
                velY = 0;
                isAirborne = false;
                chaseCam.addShake(0.25);
                particles.emitSparks(player.mesh.position, 10);
                audioManager.playBump();
            }
        }

        // Nitro Boost
        if ((inp.boost && nitro > 0.02 && inp.w) || padSurgeTimer > 0) {
            isBoosting = true;
            if (padSurgeTimer <= 0) {
                nitro = Math.max(0, nitro - dt * (0.3 / effStats.nitroRate));
            }
        } else {
            nitro = Math.min(1, nitro + dt * 0.06 * effStats.nitroRate);
        }

        const maxSpd = isBoosting ? boostMaxSpeed : baseMaxSpeed;
        const gb = gearbox.update(-speed, inp.w, inp.s);
        if (gb.gearLabel !== lastGear && gb.gearLabel !== 'R' && lastGear !== 'R') {
            audioManager.playShift();
        }
        lastGear = gb.gearLabel;

        if (inp.w) {
            const accel = (gb.force * 0.45 * effStats.accel) + (isBoosting ? 0.011 : 0);
            speed += accel * dtScale;
        }
        if (inp.s) {
            if (speed > 0.02) {
                isBraking = true;
                speed -= 0.016 * dtScale;
            } else {
                speed -= 0.007 * dtScale;
            }
        }
        if (!inp.w && !inp.s) {
            if (speed > 0) speed = Math.max(0, speed - 0.005 * dtScale);
            if (speed < 0) speed = Math.min(0, speed + 0.005 * dtScale);
        }
        speed = Math.max(-0.14, Math.min(maxSpd, speed));

        // Steering & Drift
        if (inp.a) targetSteer += 1;
        if (inp.d) targetSteer -= 1;

        isDrifting = !isAirborne && inp.drift && speed > 0.16 && Math.abs(targetSteer) > 0;
        const driftTarget = isDrifting ? targetSteer * 0.36 : 0;
        driftAngle += (driftTarget - driftAngle) * Math.min(1, dt * (isDrifting ? 6.5 : 8.0));

        if (Math.abs(speed) > 0.004) {
            const dir = speed >= 0 ? 1 : -1;
            const turnRate = (isDrifting ? 0.044 : 0.03) * effStats.handling;
            const spdFactor = Math.min(1.0, Math.abs(speed) / 0.15);
            carHeading += targetSteer * turnRate * spdFactor * dir * dtScale;
        }

        if (isDrifting) {
            speed *= Math.pow(0.996, dtScale);
            nitro = Math.min(1, nitro + dt * 0.24 * effStats.nitroRate);
            driftScore += dt * 420 * (speed / baseMaxSpeed);
            driftToastCooldown -= dt;
            if (driftToastCooldown <= 0) {
                driftToastCooldown = 1.1;
                ui.showToast(`DRIFT  +${Math.round(driftScore)}`, '#ffae00');
            }
        } else {
            driftToastCooldown = Math.max(0, driftToastCooldown - dt);
        }

        forwardVec.set(-Math.sin(carHeading), 0, -Math.cos(carHeading));
        carPos.addScaledVector(forwardVec, speed * dtScale);

        // Project onto 3D spline for elevation & barrier clamp
        const nearest = track.findNearest(carPos, playerT);
        const maxLat = track.halfWidth - 1.55;
        if (Math.abs(nearest.lateral) > maxLat) {
            const clampedLat = Math.sign(nearest.lateral) * maxLat;
            carPos.x = nearest.point.x + nearest.right.x * clampedLat;
            carPos.z = nearest.point.z + nearest.right.z * clampedLat;
            speed *= 0.88;
            chaseCam.addShake(0.14);
            particles.emitSparks(player.mesh.position, 4);
        }

        carPos.y += (nearest.point.y - carPos.y) * Math.min(1, dt * 16);
        const facingDot = nearest.tangent.dot(forwardVec);
        const airPitch = isAirborne ? Math.max(-0.22, Math.min(0.28, velY * 0.025)) : 0;
        const targetSlope = Math.asin(Math.max(-0.35, Math.min(0.35, nearest.tangent.y))) * facingDot + airPitch;
        slopePitch += (targetSlope - slopePitch) * Math.min(1, dt * 10);

        // Lap & progress
        prevT = playerT;
        playerT = nearest.t;
        if (prevT > 0.82 && playerT < 0.18) {
            lapsCompleted++;
            if (lapsCompleted >= TOTAL_LAPS) {
                triggerFinish();
            } else {
                ui.updateLap(lapsCompleted + 1);
                audioManager.playLapChime();
                ui.showToast(`LAP ${lapsCompleted + 1} / ${TOTAL_LAPS}`, '#f2b134');
            }
        } else if (prevT < 0.18 && playerT > 0.82) {
            lapsCompleted = Math.max(0, lapsCompleted - 1);
        }
        playerProgress = lapsCompleted + playerT;

        // Rival AI & Takedown/Bump
        traffic.update(dt, playerProgress);
        const { rank, total } = traffic.getPlayerPositionRank(playerProgress);
        ui.updatePosition(rank, total);

        nearMissCooldown = Math.max(0, nearMissCooldown - dt);
        const colSq = DIFFICULTY_PRESETS[currentDifficulty].collisionRadiusSq;
        const nearSq = colSq + 13.0;
        for (const rival of traffic.aiCars) {
            const dSq = carPos.distanceToSquared(rival.mesh.position);
            if (dSq < colSq && !isAirborne) {
                triggerCrash();
                break;
            } else if (dSq < nearSq && speed > 0.25 && nearMissCooldown <= 0) {
                nearMissCooldown = 1.5;
                nitro = Math.min(1, nitro + 0.22);
                ui.showToast('NEAR MISS!  +NITRO', '#38bdf8');
            }
        }

        player.mesh.position.set(carPos.x, carPos.y + airHeight + 0.02, carPos.z);
        player.mesh.rotation.order = 'YXZ';
        player.mesh.rotation.y = carHeading + driftAngle * 0.85;
        player.mesh.rotation.x = slopePitch;

        if (isDrifting || isBraking) {
            player.wheels[2].getWorldPosition(leftWheelWorldPos);
            player.wheels[3].getWorldPosition(rightWheelWorldPos);
            skidManager.spawn(leftWheelWorldPos, player.mesh.rotation);
            skidManager.spawn(rightWheelWorldPos, player.mesh.rotation);
            if (Math.random() > 0.22) {
                particles.emitSmoke(leftWheelWorldPos);
                particles.emitSmoke(rightWheelWorldPos);
            }
            if (isDrifting && Math.random() > 0.5) {
                particles.emitSparks(leftWheelWorldPos, 2);
                particles.emitSparks(rightWheelWorldPos, 2);
            }
        }
        if (isBoosting) {
            exhaustWorldPos.set(0, 0.36, 2.55).applyMatrix4(player.mesh.matrixWorld);
            particles.emitNitro(exhaustWorldPos, Math.random() > 0.65);
        }

        const speedNorm = Math.min(1, Math.abs(speed) / boostMaxSpeed);
        ui.updateSpeed(speed, isBoosting);
        ui.updateTelemetry(gb.gearLabel, gb.rpmFraction, nitro);
        ui.updateTimer(now - raceStartTime);
        audioManager.updateEngine(gb.rpmFraction, speedNorm, isBoosting, isDrifting);
    } else if (gameMode === 'menu' || gameMode === 'countdown') {
        traffic.update(dt * 0.35, 0);
        ui.updateSpeed(0, false);
    }

    steerVisual += (targetSteer * 0.44 - steerVisual) * Math.min(1, dt * 12);
    player.frontPivots.forEach(p => { p.rotation.y = steerVisual; });
    player.wheels.forEach(w => { w.rotation.x -= speed * 2.1 * dtScale; });

    const targetPitch = isRacing ? (isBraking ? -0.045 : (inp.w ? (isBoosting ? 0.04 : 0.02) : 0)) : 0;
    const targetRoll = isRacing ? (targetSteer + driftAngle * 1.4) * Math.min(1, Math.abs(speed) / 0.28) * 0.05 : 0;
    pitchVisual += (targetPitch - pitchVisual) * Math.min(1, dt * 10);
    rollVisual += (targetRoll - rollVisual) * Math.min(1, dt * 10);
    player.bodyGroup.rotation.x = pitchVisual;
    player.bodyGroup.rotation.z = rollVisual;

    player.setBrakeLights(isBraking);
    player.setBoostVisual(isBoosting ? 1.0 : 0, elapsedTime);

    skidManager.update();
    particles.update(dt);
    ui.drawMinimap(player.mesh.position, traffic.aiCars);

    const speedNormCam = Math.min(1, Math.abs(speed) / boostMaxSpeed);
    if (gameMode === 'menu') {
        chaseCam.updateOrbit(player.mesh, dt);
    } else {
        chaseCam.update(player.mesh, speedNormCam, targetSteer, isBoosting, dt);
    }

    composer.render();
}

animate();

window.addEventListener('resize', () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer.setSize(w, h);
    bloomPass.resolution.set(w, h);
});
