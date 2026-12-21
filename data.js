// data.js — Play Store Game Database: Unlockable Cars, Upgrades, Multi-Track Definitions & Career Save.
import * as THREE from 'three';

export const CARS = [
    {
        id: 'apex_gtx',
        name: 'Apex GT-X',
        color: 0x009fc4,
        price: 0,
        stats: { speed: 0.44, accel: 1.0, handling: 1.0, nitro: 1.0 },
        bars: { spd: 72, acc: 74, hnd: 78, nos: 72 }
    },
    {
        id: 'crimson_v12',
        name: 'Crimson V12',
        color: 0xd1262c,
        price: 1200,
        stats: { speed: 0.48, accel: 1.08, handling: 0.96, nitro: 1.12 },
        bars: { spd: 86, acc: 82, hnd: 74, nos: 84 }
    },
    {
        id: 'venom_r',
        name: 'Venom R',
        color: 0x76e01d,
        price: 2800,
        stats: { speed: 0.50, accel: 1.16, handling: 1.18, nitro: 1.18 },
        bars: { spd: 88, acc: 90, hnd: 94, nos: 86 }
    },
    {
        id: 'phantom_ev',
        name: 'Phantom EV',
        color: 0x7b2cff,
        price: 5000,
        stats: { speed: 0.54, accel: 1.28, handling: 1.12, nitro: 1.32 },
        bars: { spd: 96, acc: 98, hnd: 89, nos: 97 }
    }
];

export const TRACKS = [
    {
        id: 'metropolis_dusk',
        name: 'Metropolis Dusk',
        subtitle: 'Rain-slicked city highway',
        mood: {
            bg: 0x28233a,
            fog: 0x2a243b,
            fogDensity: 0.0028,
            top: 0x191a2e,
            mid: 0x3a324d,
            horizon: 0x8e6b72,
            sun: 0xffc088,
            hemiSky: 0x8892c8,
            hemiGround: 0x3b2c40,
            sunLight: 0xffb88c,
            sunIntensity: 2.25,
            asphaltRoughness: 0.28,
            asphaltMetalness: 0.42
        },
        points: [
            new THREE.Vector3(0, 0, 10),
            new THREE.Vector3(0, 0, -90),
            new THREE.Vector3(-48, 3.0, -162),
            new THREE.Vector3(-135, 9.5, -162),
            new THREE.Vector3(-206, 6.5, -96),
            new THREE.Vector3(-192, 1.2, -8),
            new THREE.Vector3(-212, 0.0, 92),
            new THREE.Vector3(-145, 3.2, 168),
            new THREE.Vector3(-42, 5.2, 148),
            new THREE.Vector3(16, 1.0, 96)
        ],
        ramps: [
            { t: 0.22, lateral: -3.0 },
            { t: 0.70, lateral: 2.5 }
        ]
    },
    {
        id: 'coastal_sunset',
        name: 'Coastal Sunset',
        subtitle: 'Golden horizon sweepers',
        mood: {
            bg: 0x6fa2d4,
            fog: 0xd8bea8,
            fogDensity: 0.0018,
            top: 0x1b4e9e,
            mid: 0x5fa2df,
            horizon: 0xf6c394,
            sun: 0xfff5d8,
            hemiSky: 0x9ec5f0,
            hemiGround: 0x6b5842,
            sunLight: 0xffe4bd,
            sunIntensity: 2.6,
            asphaltRoughness: 0.62,
            asphaltMetalness: 0.12
        },
        points: [
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(0, 0.5, -110),
            new THREE.Vector3(-75, 5.0, -175),
            new THREE.Vector3(-175, 11.0, -145),
            new THREE.Vector3(-225, 6.0, -45),
            new THREE.Vector3(-155, 2.0, 15),
            new THREE.Vector3(-205, 4.0, 120),
            new THREE.Vector3(-115, 8.0, 185),
            new THREE.Vector3(-18, 2.5, 120)
        ],
        ramps: [
            { t: 0.18, lateral: 0.0 },
            { t: 0.55, lateral: 3.0 },
            { t: 0.84, lateral: -2.0 }
        ]
    },
    {
        id: 'alpine_night',
        name: 'Alpine Night',
        subtitle: 'High-altitude hairpins',
        mood: {
            bg: 0x0b1021,
            fog: 0x10172b,
            fogDensity: 0.0032,
            top: 0x060a16,
            mid: 0x131d38,
            horizon: 0x3b4d78,
            sun: 0xc2d8ff,
            hemiSky: 0x6d84bd,
            hemiGround: 0x1e2538,
            sunLight: 0xaac4ff,
            sunIntensity: 1.9,
            asphaltRoughness: 0.34,
            asphaltMetalness: 0.36
        },
        points: [
            new THREE.Vector3(0, 0, 15),
            new THREE.Vector3(0, 2.0, -85),
            new THREE.Vector3(-80, 11.0, -155),
            new THREE.Vector3(-165, 15.5, -135),
            new THREE.Vector3(-210, 9.0, -40),
            new THREE.Vector3(-150, 4.0, 35),
            new THREE.Vector3(-215, 6.5, 130),
            new THREE.Vector3(-125, 12.0, 175),
            new THREE.Vector3(-32, 4.5, 110)
        ],
        ramps: [
            { t: 0.30, lateral: -2.5 },
            { t: 0.68, lateral: 0.0 }
        ]
    }
];

const SAVE_KEY = 'apex_loop_career_v1';

export function loadCareer() {
    const defaults = {
        coins: 500,
        unlockedCars: ['apex_gtx'],
        selectedCar: 'apex_gtx',
        selectedTrack: 'metropolis_dusk',
        upgrades: {}, // { [carId]: level 0..3 }
        stars: {},    // { [trackId]: 0..3 }
        bestTimes: {} // { [trackId]: ms }
    };
    try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return defaults;
        return { ...defaults, ...JSON.parse(raw) };
    } catch {
        return defaults;
    }
}

export function saveCareer(data) {
    try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch { /* ignore storage quota errors */ }
}

export function getCarEffectiveStats(car, upgradeLevel = 0) {
    const bonus = 1 + upgradeLevel * 0.06;
    return {
        topSpeed: car.stats.speed * bonus,
        accel: car.stats.accel * bonus,
        handling: car.stats.handling * (1 + upgradeLevel * 0.03),
        nitroRate: car.stats.nitro * (1 + upgradeLevel * 0.05)
    };
}
