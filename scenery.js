// scenery.js — Moody Metropolis matching reference: dense glass skyscrapers, glowing cyan/magenta
// LED billboards, warm amber streetlamps, and two animated circling helicopters with searchlights!
import * as THREE from 'three';
import { createGlassTowerTexture, createConcreteTexture, createBillboardTexture } from './textures.js';

export function createScenery(scene, track) {
    const isClearOfTrack = (x, z, minClear = 20) => {
        if (!track) return true;
        const p = new THREE.Vector3(x, 0, z);
        const res = track.findNearest(p, -1);
        return Math.abs(res.lateral) > track.halfWidth + minClear && p.distanceTo(res.point) > track.halfWidth + minClear;
    };

    // --- 1. Dense Towering Dusk Skyscrapers + Vibrant LED Digital Billboards ---
    const glassTex = createGlassTowerTexture();
    const towerMat = new THREE.MeshPhysicalMaterial({
        color: 0x5c6478,
        map: glassTex,
        emissive: 0x1a1d2e,
        emissiveIntensity: 0.45,
        metalness: 0.82,
        roughness: 0.18,
        clearcoat: 0.85,
        clearcoatRoughness: 0.08
    });

    const billboardPalettes = [
        ['#00e5ff', '#ff2eb8', 'APEX'],
        ['#ff3898', '#6b2eff', 'NITRO'],
        ['#4dd2ff', '#ff944d', 'VELOX'],
        ['#a855f7', '#00e5ff', 'TURBO'],
        ['#ff6b81', '#3b82f6', 'SHIFT']
    ];
    const billboardMats = billboardPalettes.map(([p, s, title]) =>
        new THREE.MeshBasicMaterial({ map: createBillboardTexture(p, s, title) })
    );

    const towerCount = 62;
    for (let i = 0; i < towerCount; i++) {
        const angle = (i / towerCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.06;
        const dist = 62 + Math.random() * 215;
        const x = -105 + Math.cos(angle) * dist;
        const z = Math.sin(angle) * dist;
        if (!isClearOfTrack(x, z, 18)) continue;

        const w = 18 + Math.random() * 22;
        const d = 18 + Math.random() * 20;
        const h = 46 + Math.random() * 115;

        const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), towerMat);
        tower.position.set(x, h / 2 - 1, z);
        tower.rotation.y = Math.atan2(-105 - x, -z);
        scene.add(tower);

        // Attach large vibrant glowing LED digital billboard on ~55% of city towers facing the track
        if (i % 2 === 0 || dist < 140) {
            const bMat = billboardMats[i % billboardMats.length];
            const bw = w * 0.78;
            const bh = Math.min(28, h * 0.34);
            const board = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), bMat);
            board.position.set(0, Math.min(22, h * 0.32) - h / 2 + bh / 2, d / 2 + 0.35);
            tower.add(board);
        }
    }

    // --- 2. Sunlit/Dusk Grandstand near Start Straight ---
    const concreteMat = new THREE.MeshStandardMaterial({ map: createConcreteTexture(), roughness: 0.78 });
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x3a4152, roughness: 0.35, metalness: 0.65 });
    const stand = new THREE.Group();
    for (let t = 0; t < 4; t++) {
        const tier = new THREE.Mesh(new THREE.BoxGeometry(38, 1.3, 2.0), concreteMat);
        tier.position.set(0, 0.65 + t * 1.15, -t * 1.7);
        stand.add(tier);
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(40, 0.5, 11.5), canopyMat);
    roof.position.set(0, 8.8, -3.2);
    roof.rotation.x = 0.08;
    stand.add(roof);
    stand.position.set(24, 0, -10);
    stand.rotation.y = -Math.PI / 2;
    scene.add(stand);

    // --- 3. Two Circling Helicopters with Spinning Rotors & Volumetric Searchlights! ---
    const helicopters = [];
    const heliBodyMat = new THREE.MeshStandardMaterial({ color: 0x242834, metalness: 0.75, roughness: 0.28 });
    const heliGlassMat = new THREE.MeshStandardMaterial({ color: 0x101c2e, metalness: 0.9, roughness: 0.1 });
    const rotorMat = new THREE.MeshBasicMaterial({ color: 0x111318, transparent: true, opacity: 0.8 });
    const searchlightMat = new THREE.MeshBasicMaterial({
        color: 0xeaf4ff,
        transparent: true,
        opacity: 0.18,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
    });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    function createHelicopter(orbitRadius, height, speed, phase) {
        const heli = new THREE.Group();

        // Fuselage
        const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.35, 3.8), heliBodyMat);
        heli.add(body);
        const nose = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 10), heliGlassMat);
        nose.scale.set(0.95, 0.78, 1.2);
        nose.position.set(0, -0.05, 1.85);
        heli.add(nose);

        // Tail boom & fin
        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.45, 4.0), heliBodyMat);
        tail.position.set(0, 0.25, -3.5);
        heli.add(tail);
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.4, 0.8), heliBodyMat);
        fin.position.set(0, 0.75, -5.3);
        heli.add(fin);

        // Main rotor
        const rotor = new THREE.Group();
        rotor.position.set(0, 0.95, 0);
        const b1 = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.06, 0.28), rotorMat);
        const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 7.2), rotorMat);
        rotor.add(b1, b2);
        heli.add(rotor);

        // Volumetric spotlight cone angled down onto the racing city
        const coneGeo = new THREE.ConeGeometry(9.5, 44, 20, 1, true);
        coneGeo.translate(0, -22, 0);
        const cone = new THREE.Mesh(coneGeo, searchlightMat);
        cone.position.set(0, -0.6, 1.2);
        cone.rotation.x = -0.32;
        heli.add(cone);

        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 8), bulbMat);
        bulb.position.set(0, -0.6, 1.2);
        heli.add(bulb);

        heli.scale.setScalar(1.35);
        scene.add(heli);
        helicopters.push({ mesh: heli, rotor, cone, orbitRadius, height, speed, phase });
    }

    createHelicopter(115, 42, 0.24, 0.2);
    createHelicopter(155, 56, -0.18, 2.8);

    return {
        treePositions: [],
        update(timeSec) {
            helicopters.forEach(h => {
                const a = timeSec * h.speed + h.phase;
                const x = -105 + Math.cos(a) * h.orbitRadius;
                const z = Math.sin(a) * h.orbitRadius;
                h.mesh.position.set(x, h.height + Math.sin(timeSec * 0.9 + h.phase) * 2.5, z);
                const nextA = a + (h.speed > 0 ? 0.05 : -0.05);
                const nx = -105 + Math.cos(nextA) * h.orbitRadius;
                const nz = Math.sin(nextA) * h.orbitRadius;
                h.mesh.lookAt(nx, h.height, nz);
                h.rotor.rotation.y = timeSec * 22;
                h.cone.rotation.z = Math.sin(timeSec * 1.1 + h.phase) * 0.22;
            });
        }
    };
}
