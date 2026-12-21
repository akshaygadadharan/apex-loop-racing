// player.js — Exact Jesko-style Electric Teal-Cyan Hero Hypercar matching the uploaded reference image.
// Clean clearcoat paint + dark carbon aero + wraparound fighter-jet glass canopy + swan-neck wing.
// ZERO unwanted underglow, ZERO pointlights, ZERO spotlights, ZERO blurry halo blobs.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createCarbonTexture, createContactShadowTexture } from './textures.js';

export function createPlayer(bodyColor = 0x009fc4) {
    const car = new THREE.Group();
    const bodyGroup = new THREE.Group();
    car.add(bodyGroup);

    // Grounded soft ambient-occlusion contact shadow beneath chassis (no light emission)
    const aoShadow = new THREE.Mesh(
        new THREE.PlaneGeometry(2.75, 5.35),
        new THREE.MeshBasicMaterial({
            map: createContactShadowTexture(),
            transparent: true,
            depthWrite: false,
            opacity: 0.92
        })
    );
    aoShadow.rotation.x = -Math.PI / 2;
    aoShadow.position.set(0, 0.032, 0);
    car.add(aoShadow);

    const carbonTex = createCarbonTexture();

    // Signature glossy metallic Electric Teal-Cyan clearcoat paint (matches reference hero car)
    const paintMat = new THREE.MeshPhysicalMaterial({
        color: bodyColor,
        metalness: 0.78,
        roughness: 0.14,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        reflectivity: 1.0
    });

    const carbonMat = new THREE.MeshPhysicalMaterial({
        color: 0x16181f,
        map: carbonTex,
        metalness: 0.35,
        roughness: 0.28,
        clearcoat: 0.75,
        clearcoatRoughness: 0.1
    });

    const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0x060a12,
        metalness: 0.92,
        roughness: 0.03,
        clearcoat: 1.0,
        clearcoatRoughness: 0.02,
        transparent: true,
        opacity: 0.95
    });

    const rimMat = new THREE.MeshStandardMaterial({
        color: 0x2a2d35, // dark forged gunmetal/bronze like reference
        metalness: 0.88,
        roughness: 0.24
    });

    const rotorMat = new THREE.MeshStandardMaterial({
        color: 0x8e949f,
        metalness: 0.85,
        roughness: 0.32
    });

    const caliperMat = new THREE.MeshStandardMaterial({
        color: 0x22262f,
        metalness: 0.5,
        roughness: 0.32
    });

    const titaniumMat = new THREE.MeshStandardMaterial({
        color: 0xd0d5de,
        metalness: 1.0,
        roughness: 0.18
    });

    // --- 1. Sculpted Jesko-Style Low Aerodynamic Body Shell (Nose faces -Z) ---
    const sideProfile = new THREE.Shape();
    sideProfile.moveTo(-2.26, 0.19);   // protruding splitter base
    sideProfile.lineTo(-2.24, 0.36);   // sharp low nose tip
    sideProfile.quadraticCurveTo(-2.05, 0.56, -1.58, 0.63); // ultra-low hood slope
    sideProfile.quadraticCurveTo(-1.12, 0.74, -0.74, 0.80); // muscular front fender peak
    sideProfile.lineTo(0.82, 0.80);    // tight waisted beltline
    sideProfile.quadraticCurveTo(1.52, 0.88, 2.08, 0.74);   // sweeping rear haunch
    sideProfile.lineTo(2.22, 0.64);    // sharp Kamm-tail rear deck
    sideProfile.lineTo(2.22, 0.27);    // rear fascia
    sideProfile.lineTo(1.88, 0.20);    // aggressive rear diffuser exit
    sideProfile.lineTo(-1.90, 0.18);   // flat carbon floorpan
    sideProfile.closePath();

    const bodyWidth = 1.9;
    const bodyGeo = new THREE.ExtrudeGeometry(sideProfile, {
        depth: bodyWidth,
        bevelEnabled: true,
        bevelThickness: 0.08,
        bevelSize: 0.055,
        bevelSegments: 5,
        curveSegments: 16
    });
    bodyGeo.translate(0, 0, -bodyWidth / 2);
    bodyGeo.rotateY(Math.PI / 2); // -X (nose) -> -Z, +X (tail) -> +Z
    const mainBody = new THREE.Mesh(bodyGeo, paintMat);
    mainBody.castShadow = true;
    mainBody.receiveShadow = true;
    bodyGroup.add(mainBody);

    // --- 2. Signature Gloss Carbon Hood Insert & Dual Vent Bays ---
    const hoodCarbon = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.03, 1.38), carbonMat);
    hoodCarbon.position.set(0, 0.675, -1.42);
    hoodCarbon.rotation.x = 0.16;
    bodyGroup.add(hoodCarbon);

    // Subtle thin teal center pin-stripe on carbon hood
    const hoodPin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.034, 1.38), paintMat);
    hoodPin.position.set(0, 0.678, -1.42);
    hoodPin.rotation.x = 0.16;
    bodyGroup.add(hoodPin);

    // Lower protruding carbon aero splitter + side canards (matches reference!)
    const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.045, 0.56), carbonMat);
    splitter.position.set(0, 0.17, -2.20);
    bodyGroup.add(splitter);

    // Thin painted teal accent lip along splitter edge (paint only — NO light!)
    const splitterLip = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.024, 0.06), paintMat);
    splitterLip.position.set(0, 0.185, -2.47);
    bodyGroup.add(splitterLip);

    // Front side aero canards
    [-1.08, 1.08].forEach(x => {
        const canard = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.42), carbonMat);
        canard.position.set(x, 0.27, -2.08);
        canard.rotation.x = 0.18;
        bodyGroup.add(canard);
    });

    // Recessed matte black lower nose grille
    const grille = new THREE.Mesh(
        new THREE.BoxGeometry(1.62, 0.2, 0.1),
        new THREE.MeshStandardMaterial({ color: 0x090b0f, roughness: 0.9 })
    );
    grille.position.set(0, 0.30, -2.26);
    bodyGroup.add(grille);

    // Sculpted carbon side skirts & deep side intake aero blades
    const underTray = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.06, 4.45), carbonMat);
    underTray.position.set(0, 0.175, 0);
    bodyGroup.add(underTray);

    [-1.02, 1.02].forEach(x => {
        const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 2.2), carbonMat);
        skirt.position.set(x, 0.20, 0.0);
        bodyGroup.add(skirt);

        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.34, 0.98), carbonMat);
        blade.position.set(x * 0.99, 0.51, 0.45);
        bodyGroup.add(blade);
    });

    // --- 3. Iconic Wrap-Around Black Fighter-Jet Visor Cockpit ---
    const visorGeo = new THREE.SphereGeometry(0.92, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2);
    visorGeo.scale(0.84, 0.50, 1.48);
    const visor = new THREE.Mesh(visorGeo, glassMat);
    visor.position.set(0, 0.72, -0.05);
    visor.castShadow = true;
    bodyGroup.add(visor);

    // Teal roof center fin & carbon spine over the canopy (exact Jesko detail!)
    const roofTeal = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.95), paintMat);
    roofTeal.position.set(0, 1.155, 0.16);
    roofTeal.rotation.x = -0.08;
    bodyGroup.add(roofTeal);

    const roofCarbon = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.055, 1.42), carbonMat);
    roofCarbon.position.set(0, 1.145, 0.38);
    roofCarbon.rotation.x = -0.18;
    bodyGroup.add(roofCarbon);

    // Aerodynamic wing mirrors on slender stalks
    [-0.98, 0.98].forEach(x => {
        const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.06), carbonMat);
        stalk.position.set(x, 0.87, -0.45);
        bodyGroup.add(stalk);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.08, 0.15), carbonMat);
        cap.position.set(x * 1.12, 0.90, -0.44);
        bodyGroup.add(cap);
    });

    // --- 4. High-Mounted Swan-Neck Carbon GT Rear Wing with TEAL Endplates (matches reference!) ---
    [-0.56, 0.56].forEach(x => {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.46, 0.22), carbonMat);
        strut.position.set(x, 1.00, 1.98);
        strut.rotation.x = 0.24;
        strut.castShadow = true;
        bodyGroup.add(strut);
    });

    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.05, 0.4), carbonMat);
    wing.position.set(0, 1.21, 2.08);
    wing.rotation.x = -0.11;
    wing.castShadow = true;
    bodyGroup.add(wing);

    // Teal-painted side wing endplates matching reference
    [-1.04, 1.04].forEach(x => {
        const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.30, 0.50), paintMat);
        endplate.position.set(x, 1.18, 2.08);
        bodyGroup.add(endplate);
    });

    // Rear engine bay diffuser + center exhaust
    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.22, 0.28), carbonMat);
    diffuser.position.set(0, 0.26, 2.18);
    bodyGroup.add(diffuser);
    [-0.64, -0.32, 0.32, 0.64].forEach(fx => {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.2, 0.26), carbonMat);
        fin.position.set(fx, 0.25, 2.28);
        bodyGroup.add(fin);
    });

    // Center-exit Jesko titanium exhaust + flame cone (ONLY visible when boosting!)
    const centerPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.125, 0.22, 16), titaniumMat);
    centerPipe.rotation.x = Math.PI / 2;
    centerPipe.position.set(0, 0.38, 2.24);
    bodyGroup.add(centerPipe);

    const flameGeo = new THREE.ConeGeometry(0.12, 1.05, 12);
    flameGeo.rotateX(Math.PI / 2);
    flameGeo.translate(0, 0, 0.52);
    const flameMat = new THREE.MeshBasicMaterial({
        color: 0x38b6ff,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });
    const centerFlame = new THREE.Mesh(flameGeo, flameMat);
    centerFlame.position.set(0, 0.38, 2.34);
    centerFlame.visible = false;
    bodyGroup.add(centerFlame);

    // --- 5. Clean Razor-Thin LED Blades (NO blurry sprites, NO road light blobs!) ---
    const hlMat = new THREE.MeshStandardMaterial({
        color: 0xf4f8ff,
        emissive: 0xdceeff,
        emissiveIntensity: 0.62,
        roughness: 0.1
    });
    [-0.68, 0.68].forEach(x => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.05, 0.12), hlMat);
        hl.position.set(x, 0.51, -2.18);
        hl.rotation.y = x > 0 ? -0.2 : 0.2;
        bodyGroup.add(hl);
    });

    const taillightMat = new THREE.MeshStandardMaterial({
        color: 0xb81818,
        emissive: 0xee1c1c,
        emissiveIntensity: 0.5,
        roughness: 0.18
    });
    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.05, 0.06), taillightMat);
    tailBar.position.set(0, 0.60, 2.24);
    bodyGroup.add(tailBar);

    // --- 6. Dark Forged Gunmetal 5-Spoke Wheels with Rotors & Calipers ---
    const tireGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.34, 28);
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.88, metalness: 0.04 });
    const barrelGeo = new THREE.CylinderGeometry(0.285, 0.285, 0.35, 24);
    const rotorGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.04, 20);
    const spokeGeo = new THREE.BoxGeometry(0.36, 0.036, 0.52);

    const wheels = [];
    const frontPivots = [];
    const wheelSpecs = [
        { x: -1.01, z: -1.34, front: true },
        { x: 1.01, z: -1.34, front: true },
        { x: -1.03, z: 1.28, front: false },
        { x: 1.03, z: 1.28, front: false }
    ];

    wheelSpecs.forEach(spec => {
        const pivot = new THREE.Group();
        pivot.position.set(spec.x, 0.42, spec.z);
        car.add(pivot);

        const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.11), caliperMat);
        caliper.position.set(spec.x > 0 ? -0.06 : 0.06, 0.06, 0.13);
        pivot.add(caliper);

        const spinGroup = new THREE.Group();
        pivot.add(spinGroup);

        const tire = new THREE.Mesh(tireGeo, tireMat);
        tire.rotation.z = Math.PI / 2;
        tire.castShadow = true;
        spinGroup.add(tire);

        const barrel = new THREE.Mesh(barrelGeo, rimMat);
        barrel.rotation.z = Math.PI / 2;
        spinGroup.add(barrel);

        const rotor = new THREE.Mesh(rotorGeo, rotorMat);
        rotor.rotation.z = Math.PI / 2;
        rotor.position.x = spec.x > 0 ? -0.05 : 0.05;
        spinGroup.add(rotor);

        for (let s = 0; s < 5; s++) {
            const spoke = new THREE.Mesh(spokeGeo, rimMat);
            spoke.rotation.x = (s * Math.PI * 2) / 5;
            spoke.scale.set(0.22, 1, 0.54);
            spoke.position.x = spec.x > 0 ? 0.15 : -0.15;
            spinGroup.add(spoke);
        }

        wheels.push(spinGroup);
        if (spec.front) frontPivots.push(pivot);
    });

    function setBrakeLights(isBraking) {
        taillightMat.emissiveIntensity = isBraking ? 1.8 : 0.5;
        taillightMat.color.setHex(isBraking ? 0xff2828 : 0xb81818);
    }

    function setBoostVisual(intensity, timeSec) {
        const active = intensity > 0.05;
        centerFlame.visible = active;
        if (active) {
            const flicker = 0.85 + Math.sin(timeSec * 60) * 0.25;
            centerFlame.scale.set(0.95, 0.95, (1.0 + intensity * 1.1) * flicker);
        }
    }

    let bodyPaintMat = paintMat;
    let activeWheels = wheels;
    let activeFrontPivots = frontPivots;
    const proceduralWheelPivots = [];
    car.children.forEach(ch => {
        if (ch !== bodyGroup && ch !== aoShadow) proceduralWheelPivots.push(ch);
    });

    function setPaintColor(hex) {
        paintMat.color.setHex(hex);
        if (bodyPaintMat && bodyPaintMat !== paintMat) {
            bodyPaintMat.color.setHex(hex);
        }
    }

    // Auto-loads public/models/car.glb (real Lamborghini Aventador!) with exact orientation,
    // ground alignment, clearcoat paint switching, steerable front wheels & spinning axles.
    const loader = new GLTFLoader();
    loader.load(
        './models/car.glb',
        (gltf) => {
            const customCar = gltf.scene;
            const rawBox = new THREE.Box3().setFromObject(customCar);
            const rawSize = new THREE.Vector3();
            const rawCenter = new THREE.Vector3();
            rawBox.getSize(rawSize);
            rawBox.getCenter(rawCenter);

            // Scale longest horizontal dimension to ~4.65m
            const targetLen = 4.65;
            const scale = targetLen / Math.max(rawSize.z, rawSize.x, 0.01);

            const wrapper = new THREE.Group();
            customCar.scale.setScalar(scale);
            // Center horizontally & sit tires cleanly on y = 0
            customCar.position.set(
                -rawCenter.x * scale,
                -rawBox.min.y * scale,
                -rawCenter.z * scale
            );
            wrapper.add(customCar);
            // Aventador .glb nose faces +Z; rotate PI so nose faces game forward (-Z)
            wrapper.rotation.y = Math.PI;

            const newWheels = [];
            const newFrontPivots = [];
            const wheelNodes = [];

            customCar.traverse(obj => {
                if (!obj.isMesh) return;
                obj.castShadow = true;
                obj.receiveShadow = true;

                const name = (obj.name || '').toLowerCase();
                if (name.includes('body')) {
                    const origMat = obj.material;
                    bodyPaintMat = new THREE.MeshPhysicalMaterial({
                        color: paintMat.color.clone(),
                        map: origMat?.map || null,
                        metalness: 0.72,
                        roughness: 0.16,
                        clearcoat: 1.0,
                        clearcoatRoughness: 0.05,
                        reflectivity: 1.0
                    });
                    obj.material = bodyPaintMat;
                } else if (name.includes('glass')) {
                    obj.material = new THREE.MeshPhysicalMaterial({
                        color: 0x080d16,
                        metalness: 0.92,
                        roughness: 0.04,
                        clearcoat: 1.0,
                        clearcoatRoughness: 0.02,
                        transparent: true,
                        opacity: 0.88
                    });
                } else if (name.includes('wheel')) {
                    wheelNodes.push(obj);
                }
            });

            // Re-pivot each wheel around its own axle center so they spin & steer cleanly!
            wheelNodes.forEach(wheelMesh => {
                wheelMesh.geometry.computeBoundingBox();
                const wb = wheelMesh.geometry.boundingBox;
                const wc = new THREE.Vector3();
                wb.getCenter(wc);

                const parent = wheelMesh.parent;
                const pivot = new THREE.Group();
                pivot.position.copy(wc);
                parent.add(pivot);

                const spinGroup = new THREE.Group();
                pivot.add(spinGroup);

                wheelMesh.position.set(-wc.x, -wc.y, -wc.z);
                spinGroup.add(wheelMesh);

                newWheels.push(spinGroup);
                const wName = (wheelMesh.name || '').toLowerCase();
                if (wName.includes('_fl') || wName.includes('_fr')) {
                    newFrontPivots.push(pivot);
                }
            });

            // Remove procedural car & wheels cleanly so ONLY the real Aventador renders!
            bodyGroup.clear();
            proceduralWheelPivots.forEach(p => car.remove(p));

            // Keep razor-thin taillight bar & center flame attached at Aventador tail (+Z)
            taillightMat.emissiveIntensity = 0.75;
            tailBar.position.set(0, 0.72, 2.26);
            bodyGroup.add(tailBar);
            centerFlame.position.set(0, 0.34, 2.38);
            bodyGroup.add(centerFlame);

            bodyGroup.add(wrapper);

            if (newWheels.length > 0) {
                activeWheels = newWheels;
                activeFrontPivots = newFrontPivots;
            }
        },
        undefined,
        () => {}
    );

    return {
        mesh: car,
        bodyGroup,
        get wheels() { return activeWheels; },
        get frontPivots() { return activeFrontPivots; },
        setBrakeLights,
        setBoostVisual,
        setPaintColor
    };
}
