// track.js — Real 3D Winding Spline Circuit with elevation changes, sweeping drift curves,
// concrete barriers, apex kerbs, sunlit skyline bridge, and an illuminated coastal tunnel.
import * as THREE from 'three';
import {
    createAsphaltTextures,
    createConcreteTexture,
    createCheckeredTexture,
    createBannerTexture
} from './textures.js';

export function createTrack(scene, trackConfig = null) {
    const trackGroup = new THREE.Group();
    const ROAD_WIDTH = 22;
    const HALF_W = ROAD_WIDTH / 2;
    const SEGMENTS = 360;

    // Closed 3D winding circuit with hills, sweeping S-curves, tunnel straight, and skyline crest
    const controlPoints = (trackConfig && trackConfig.points) ? trackConfig.points : [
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
    ];

    const curve = new THREE.CatmullRomCurve3(controlPoints, true, 'centripetal', 0.5);
    const totalLength = curve.getLength();
    const UP = new THREE.Vector3(0, 1, 0);

    // Pre-sample frames along spline for fast, jitter-free geometry & physics lookups
    const samples = [];
    for (let i = 0; i < SEGMENTS; i++) {
        const t = i / SEGMENTS;
        const point = curve.getPointAt(t);
        const tangent = curve.getTangentAt(t).normalize();
        const right = new THREE.Vector3().crossVectors(tangent, UP).normalize();
        const up = new THREE.Vector3().crossVectors(right, tangent).normalize();
        samples.push({ t, point, tangent, right, up });
    }

    function sampleAt(tInput) {
        const t = ((tInput % 1) + 1) % 1;
        const f = t * SEGMENTS;
        const i0 = Math.floor(f) % SEGMENTS;
        const i1 = (i0 + 1) % SEGMENTS;
        const alpha = f - Math.floor(f);
        const s0 = samples[i0];
        const s1 = samples[i1];

        const point = new THREE.Vector3().lerpVectors(s0.point, s1.point, alpha);
        const tangent = new THREE.Vector3().lerpVectors(s0.tangent, s1.tangent, alpha).normalize();
        const right = new THREE.Vector3().crossVectors(tangent, UP).normalize();
        const up = new THREE.Vector3().crossVectors(right, tangent).normalize();
        return { t, point, tangent, right, up };
    }

    function findNearest(pos, hintT = -1) {
        let bestIdx = 0;
        let bestDistSq = Infinity;

        if (hintT >= 0) {
            const center = Math.floor((((hintT % 1) + 1) % 1) * SEGMENTS);
            const window = 24;
            for (let off = -window; off <= window; off++) {
                const idx = (center + off + SEGMENTS) % SEGMENTS;
                const p = samples[idx].point;
                const dx = pos.x - p.x;
                const dz = pos.z - p.z;
                const dSq = dx * dx + dz * dz;
                if (dSq < bestDistSq) {
                    bestDistSq = dSq;
                    bestIdx = idx;
                }
            }
        } else {
            for (let i = 0; i < SEGMENTS; i++) {
                const p = samples[i].point;
                const dx = pos.x - p.x;
                const dz = pos.z - p.z;
                const dSq = dx * dx + dz * dz;
                if (dSq < bestDistSq) {
                    bestDistSq = dSq;
                    bestIdx = i;
                }
            }
        }

        const s = samples[bestIdx];
        const rel = new THREE.Vector3(pos.x - s.point.x, 0, pos.z - s.point.z);
        const along = rel.dot(s.tangent);
        const refinedT = (((bestIdx / SEGMENTS) + (along / totalLength)) % 1 + 1) % 1;
        const refined = sampleAt(refinedT);
        const lateral = (pos.x - refined.point.x) * refined.right.x + (pos.z - refined.point.z) * refined.right.z;

        return {
            t: refinedT,
            point: refined.point,
            tangent: refined.tangent,
            right: refined.right,
            up: refined.up,
            lateral
        };
    }

    // --- 1. Materials ---
    const asphaltTex = createAsphaltTextures();
    asphaltTex.map.repeat.set(1, 36);
    asphaltTex.roughnessMap.repeat.set(1, 36);
    asphaltTex.bumpMap.repeat.set(1, 36);

    const mood = (trackConfig && trackConfig.mood) || {};
    const asphaltMat = new THREE.MeshStandardMaterial({
        color: 0x2a2c38,
        map: asphaltTex.map,
        roughnessMap: asphaltTex.roughnessMap,
        bumpMap: asphaltTex.bumpMap,
        bumpScale: 0.05,
        roughness: mood.asphaltRoughness ?? 0.28,
        metalness: mood.asphaltMetalness ?? 0.42
    });

    const concreteMat = new THREE.MeshStandardMaterial({
        map: createConcreteTexture(),
        roughness: 0.85,
        metalness: 0.04
    });

    const underDeckMat = new THREE.MeshStandardMaterial({
        color: 0x565c66,
        roughness: 0.88,
        metalness: 0.1
    });

    const steelMat = new THREE.MeshStandardMaterial({
        color: 0x3b424e,
        metalness: 0.75,
        roughness: 0.32
    });

    const lineMat = new THREE.MeshStandardMaterial({ color: 0xf4f5f7, roughness: 0.5 });
    const kerbRedMat = new THREE.MeshStandardMaterial({ color: 0xd12e2e, roughness: 0.55 });
    const kerbWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.55 });

    // --- 2. Build Ribbon Road Surface + Solid Bridge Deck Skirt ---
    const roadPositions = [];
    const roadUvs = [];
    const roadIndices = [];

    const skirtPositions = [];
    const skirtIndices = [];

    for (let i = 0; i <= SEGMENTS; i++) {
        const s = samples[i % SEGMENTS];
        const vCoord = i / SEGMENTS;
        const leftPt = s.point.clone().addScaledVector(s.right, -HALF_W);
        const rightPt = s.point.clone().addScaledVector(s.right, HALF_W);

        roadPositions.push(leftPt.x, leftPt.y + 0.02, leftPt.z);
        roadPositions.push(rightPt.x, rightPt.y + 0.02, rightPt.z);
        roadUvs.push(0, vCoord, 1, vCoord);

        // Underside skirt down to ground so elevated hills look like real engineered road viaducts
        skirtPositions.push(leftPt.x, leftPt.y + 0.02, leftPt.z);
        skirtPositions.push(leftPt.x, Math.min(-0.5, leftPt.y - 3.0), leftPt.z);
        skirtPositions.push(rightPt.x, rightPt.y + 0.02, rightPt.z);
        skirtPositions.push(rightPt.x, Math.min(-0.5, rightPt.y - 3.0), rightPt.z);

        if (i < SEGMENTS) {
            const b = i * 2;
            roadIndices.push(b, b + 1, b + 2);
            roadIndices.push(b + 1, b + 3, b + 2);

            const sb = i * 4;
            // Left skirt wall
            skirtIndices.push(sb, sb + 4, sb + 1);
            skirtIndices.push(sb + 1, sb + 4, sb + 5);
            // Right skirt wall
            skirtIndices.push(sb + 2, sb + 3, sb + 6);
            skirtIndices.push(sb + 3, sb + 7, sb + 6);
        }
    }

    const roadGeo = new THREE.BufferGeometry();
    roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadPositions, 3));
    roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(roadUvs, 2));
    roadGeo.setIndex(roadIndices);
    roadGeo.computeVertexNormals();
    const roadMesh = new THREE.Mesh(roadGeo, asphaltMat);
    roadMesh.receiveShadow = true;
    trackGroup.add(roadMesh);

    const skirtGeo = new THREE.BufferGeometry();
    skirtGeo.setAttribute('position', new THREE.Float32BufferAttribute(skirtPositions, 3));
    skirtGeo.setIndex(skirtIndices);
    skirtGeo.computeVertexNormals();
    const skirtMesh = new THREE.Mesh(skirtGeo, underDeckMat);
    skirtMesh.castShadow = true;
    skirtMesh.receiveShadow = true;
    trackGroup.add(skirtMesh);

    // --- 3. Support Pillars under elevated bridge sections ---
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x7e838c, roughness: 0.85 });
    for (let i = 0; i < SEGMENTS; i += 10) {
        const s = samples[i];
        if (s.point.y > 2.0) {
            const h = s.point.y + 0.5;
            [-6.5, 6.5].forEach(lat => {
                const p = s.point.clone().addScaledVector(s.right, lat);
                const col = new THREE.Mesh(new THREE.BoxGeometry(2.2, h, 2.2), pillarMat);
                col.position.set(p.x, h / 2 - 0.5, p.z);
                col.castShadow = true;
                col.receiveShadow = true;
                trackGroup.add(col);
            });
        }
    }

    // --- 4. Concrete Jersey Barriers + Steel Top Rail + Apex Kerbs + Lane Dashes ---
    const dummy = new THREE.Object3D();
    const wallGeo = new THREE.BoxGeometry(0.65, 1.15, 1.0);
    const railGeo = new THREE.BoxGeometry(0.16, 0.16, 1.0);
    const kerbGeo = new THREE.BoxGeometry(1.15, 0.11, 1.0);
    const dashGeo = new THREE.PlaneGeometry(0.38, 3.6);
    dashGeo.rotateX(-Math.PI / 2);

    const wallInst = new THREE.InstancedMesh(wallGeo, concreteMat, SEGMENTS * 2);
    const railInst = new THREE.InstancedMesh(railGeo, steelMat, SEGMENTS * 2);
    const kerbRedInst = new THREE.InstancedMesh(kerbGeo, kerbRedMat, SEGMENTS);
    const kerbWhiteInst = new THREE.InstancedMesh(kerbGeo, kerbWhiteMat, SEGMENTS);
    const dashCount = Math.floor(SEGMENTS / 2);
    const dashInst = new THREE.InstancedMesh(dashGeo, lineMat, dashCount);

    let wi = 0, kri = 0, kwi = 0, di = 0;
    const lookMatrix = new THREE.Matrix4();
    const q = new THREE.Quaternion();

    for (let i = 0; i < SEGMENTS; i++) {
        const s0 = samples[i];
        const s1 = samples[(i + 1) % SEGMENTS];
        const segVec = new THREE.Vector3().subVectors(s1.point, s0.point);
        const segLen = segVec.length() + 0.16;
        const dir = segVec.clone().normalize();
        const right = new THREE.Vector3().crossVectors(dir, UP).normalize();
        const up = new THREE.Vector3().crossVectors(right, dir).normalize();
        lookMatrix.makeBasis(right, up, dir);
        q.setFromRotationMatrix(lookMatrix);

        const mid = new THREE.Vector3().addVectors(s0.point, s1.point).multiplyScalar(0.5);

        // Left & Right barriers
        [-1, 1].forEach(side => {
            const bp = mid.clone().addScaledVector(right, side * (HALF_W + 0.35));
            dummy.position.set(bp.x, bp.y + 0.56, bp.z);
            dummy.quaternion.copy(q);
            dummy.scale.set(1, 1, segLen);
            dummy.updateMatrix();
            wallInst.setMatrixAt(wi, dummy.matrix);

            dummy.position.set(bp.x, bp.y + 1.24, bp.z);
            dummy.updateMatrix();
            railInst.setMatrixAt(wi, dummy.matrix);
            wi++;

            // Alternating red/white apex kerbs along inner edge
            const kp = mid.clone().addScaledVector(right, side * (HALF_W - 0.65));
            dummy.position.set(kp.x, kp.y + 0.04, kp.z);
            dummy.quaternion.copy(q);
            dummy.scale.set(1, 1, segLen);
            dummy.updateMatrix();
            if ((i + (side > 0 ? 0 : 1)) % 2 === 0) {
                if (kri < SEGMENTS) kerbRedInst.setMatrixAt(kri++, dummy.matrix);
            } else {
                if (kwi < SEGMENTS) kerbWhiteInst.setMatrixAt(kwi++, dummy.matrix);
            }
        });

        // Center dashed racing lines
        if (i % 2 === 0 && di < dashCount) {
            dummy.position.set(mid.x, mid.y + 0.055, mid.z);
            dummy.quaternion.copy(q);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            dashInst.setMatrixAt(di++, dummy.matrix);
        }
    }

    wallInst.instanceMatrix.needsUpdate = true;
    railInst.instanceMatrix.needsUpdate = true;
    kerbRedInst.instanceMatrix.needsUpdate = true;
    kerbWhiteInst.instanceMatrix.needsUpdate = true;
    dashInst.instanceMatrix.needsUpdate = true;
    wallInst.castShadow = true;
    wallInst.receiveShadow = true;

    trackGroup.add(wallInst, railInst, kerbRedInst, kerbWhiteInst, dashInst);

    // --- 5. Illuminated Highway Tunnel (along t ~ 0.49 .. 0.60) ---
    const tunnelStart = Math.floor(SEGMENTS * 0.48);
    const tunnelEnd = Math.floor(SEGMENTS * 0.59);
    const tunnelMat = new THREE.MeshStandardMaterial({
        color: 0x3b404b,
        roughness: 0.78,
        metalness: 0.2,
        side: THREE.DoubleSide
    });
    const ceilingStripMat = new THREE.MeshBasicMaterial({ color: 0xfff0cc });

    for (let i = tunnelStart; i < tunnelEnd; i++) {
        const s0 = samples[i];
        const s1 = samples[(i + 1) % SEGMENTS];
        const segVec = new THREE.Vector3().subVectors(s1.point, s0.point);
        const segLen = segVec.length() + 0.25;
        const dir = segVec.clone().normalize();
        const right = new THREE.Vector3().crossVectors(dir, UP).normalize();
        const up = new THREE.Vector3().crossVectors(right, dir).normalize();
        const mid = new THREE.Vector3().addVectors(s0.point, s1.point).multiplyScalar(0.5);

        lookMatrix.makeBasis(right, up, dir);
        const mq = new THREE.Quaternion().setFromRotationMatrix(lookMatrix);

        const arch = new THREE.Mesh(
            new THREE.CylinderGeometry(HALF_W + 1.2, HALF_W + 1.2, segLen, 14, 1, true, 0, Math.PI),
            tunnelMat
        );
        arch.position.set(mid.x, mid.y + 0.4, mid.z);
        arch.quaternion.copy(mq);
        arch.rotateZ(Math.PI / 2);
        arch.rotateX(Math.PI / 2);
        trackGroup.add(arch);

        // Crisp overhead linear tunnel light bar every 3rd segment
        if (i % 3 === 0) {
            const bar = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.24, 0.45), ceilingStripMat);
            bar.position.set(mid.x, mid.y + HALF_W - 0.1, mid.z);
            bar.quaternion.copy(mq);
            trackGroup.add(bar);
        }
    }

    // --- 6. Start / Finish Line & Overhead Steel Gantry at t = 0 ---
    const startSample = sampleAt(0);
    const startLook = new THREE.Matrix4().makeBasis(startSample.right, startSample.up, startSample.tangent);
    const startQuat = new THREE.Quaternion().setFromRotationMatrix(startLook);

    const finishTex = createCheckeredTexture();
    const finishGeo = new THREE.PlaneGeometry(ROAD_WIDTH, 4.2);
    finishGeo.rotateX(-Math.PI / 2);
    const finishLine = new THREE.Mesh(
        finishGeo,
        new THREE.MeshStandardMaterial({ map: finishTex, roughness: 0.5 })
    );
    finishLine.position.set(startSample.point.x, startSample.point.y + 0.06, startSample.point.z);
    finishLine.quaternion.copy(startQuat);
    finishLine.receiveShadow = true;
    trackGroup.add(finishLine);

    const gantry = new THREE.Group();
    gantry.position.copy(startSample.point);
    gantry.quaternion.copy(startQuat);

    const pGeo = new THREE.BoxGeometry(1.5, 11.8, 1.5);
    [-HALF_W - 0.8, HALF_W + 0.8].forEach(px => {
        const pillar = new THREE.Mesh(pGeo, steelMat);
        pillar.position.set(px, 5.9, 0);
        pillar.castShadow = true;
        gantry.add(pillar);
    });

    const beam = new THREE.Mesh(new THREE.BoxGeometry(ROAD_WIDTH + 3.2, 1.9, 1.9), steelMat);
    beam.position.set(0, 11.0, 0);
    beam.castShadow = true;
    gantry.add(beam);

    const bannerTex = createBannerTexture('APEX LOOP  //  COASTAL GP', '#141922', '#ff5a1f');
    const bannerMat = new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.45 });
    const bGeo = new THREE.PlaneGeometry(ROAD_WIDTH - 1.5, 3.4);
    const bFront = new THREE.Mesh(bGeo, bannerMat);
    bFront.position.set(0, 11.0, 1.0);
    gantry.add(bFront);
    const bBack = new THREE.Mesh(bGeo, bannerMat);
    bBack.rotation.y = Math.PI;
    bBack.position.set(0, 11.0, -1.0);
    gantry.add(bBack);

    const startLights = [];
    for (let i = 0; i < 5; i++) {
        const mat = new THREE.MeshBasicMaterial({ color: 0x222222 });
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 12), mat);
        bulb.position.set(-5.6 + i * 2.8, 9.4, 0.92);
        gantry.add(bulb);
        startLights.push(mat);
    }
    trackGroup.add(gantry);

    function setStartLights(state) {
        startLights.forEach((mat, i) => {
            if (state === 'off') mat.color.setHex(0x222222);
            else if (state === 'go') mat.color.setHex(0x24d66c);
            else if (state === '3') mat.color.setHex(i < 2 ? 0xe82a2a : 0x222222);
            else if (state === '2') mat.color.setHex(i < 4 ? 0xe82a2a : 0x222222);
            else if (state === '1') mat.color.setHex(0xe82a2a);
        });
    }

    // --- 7. Overhead Distance / Curve Chevron Signs ---
    const chevronTex = createBannerTexture('>>>  DRIFT  >>>', '#1b2029', '#f2b134');
    const chevronMat = new THREE.MeshStandardMaterial({ map: chevronTex, roughness: 0.45 });
    [0.14, 0.34, 0.72, 0.88].forEach(tVal => {
        const s = sampleAt(tVal);
        const sign = new THREE.Mesh(new THREE.BoxGeometry(7.5, 2.2, 0.25), chevronMat);
        const sp = s.point.clone().addScaledVector(s.right, HALF_W + 2.2);
        sign.position.set(sp.x, sp.y + 3.4, sp.z);
        const m = new THREE.Matrix4().makeBasis(s.right, s.up, s.tangent);
        sign.quaternion.setFromRotationMatrix(m);
        sign.rotateY(-0.35);
        trackGroup.add(sign);
    });

    // --- 8. On-Road Nitro Boost Pads (recessed chevron strips for instant speed surges) ---
    const boostPadSpecs = [
        { t: 0.08, lateral: -3.5 },
        { t: 0.26, lateral: 3.0 },
        { t: 0.44, lateral: 0.0 },
        { t: 0.62, lateral: -3.0 },
        { t: 0.80, lateral: 2.5 },
        { t: 0.93, lateral: 0.0 }
    ];
    const padTex = createBannerTexture('>>> BOOST >>>', '#0055aa', '#00f0ff');
    const padMat = new THREE.MeshStandardMaterial({
        map: padTex,
        emissive: 0x004466,
        emissiveIntensity: 0.16,
        roughness: 0.42
    });
    const padGeo = new THREE.PlaneGeometry(4.2, 9.5);
    padGeo.rotateX(-Math.PI / 2);
    const boostPads = [];
    boostPadSpecs.forEach(spec => {
        const s = sampleAt(spec.t);
        const p = s.point.clone().addScaledVector(s.right, spec.lateral);
        const m = new THREE.Matrix4().makeBasis(s.right, s.up, s.tangent);
        const pad = new THREE.Mesh(padGeo, padMat);
        pad.position.set(p.x, p.y + 0.055, p.z);
        pad.quaternion.setFromRotationMatrix(m);
        trackGroup.add(pad);
        boostPads.push({ pos: p, radiusSq: 18.0 });
    });

    // --- 9. Clean Daylight Highway Lamp Poles (strong speed parallax without glow blobs) ---
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x525a66, metalness: 0.72, roughness: 0.35 });
    for (let i = 0; i < SEGMENTS; i += 14) {
        if (i >= tunnelStart && i <= tunnelEnd) continue;
        const s = samples[i];
        const bp = s.point.clone().addScaledVector(s.right, HALF_W + 1.45);
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 9.5, 6), poleMat);
        mast.position.set(bp.x, bp.y + 4.75, bp.z);
        mast.castShadow = true;
        trackGroup.add(mast);

        const arm = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.16), poleMat);
        const ap = bp.clone().addScaledVector(s.right, -1.2);
        arm.position.set(ap.x, bp.y + 9.4, ap.z);
        const m = new THREE.Matrix4().makeBasis(s.right, s.up, s.tangent);
        arm.quaternion.setFromRotationMatrix(m);
        trackGroup.add(arm);
    }

    // --- 10. Physical Stunt Jump Ramps (launches player car airborne!) ---
    const rampSpecs = (trackConfig && trackConfig.ramps) || [
        { t: 0.22, lateral: -3.0 },
        { t: 0.70, lateral: 2.5 }
    ];
    const rampTex = createBannerTexture('▲ JUMP ▲', '#2b2214', '#f2b134');
    const rampMat = new THREE.MeshStandardMaterial({ map: rampTex, roughness: 0.48, metalness: 0.35 });
    const rampGeo = new THREE.BoxGeometry(5.8, 0.35, 9.2);
    const ramps = [];
    rampSpecs.forEach(spec => {
        const s = sampleAt(spec.t);
        const p = s.point.clone().addScaledVector(s.right, spec.lateral);
        const m = new THREE.Matrix4().makeBasis(s.right, s.up, s.tangent);
        const ramp = new THREE.Mesh(rampGeo, rampMat);
        ramp.position.set(p.x, p.y + 0.95, p.z);
        ramp.quaternion.setFromRotationMatrix(m);
        ramp.rotateX(-0.22); // sloped upward along +tangent direction
        ramp.castShadow = true;
        ramp.receiveShadow = true;
        trackGroup.add(ramp);
        ramps.push({ pos: p, radiusSq: 19.0 });
    });

    scene.add(trackGroup);

    const minimapPoints = [];
    for (let i = 0; i < 120; i++) {
        const p = curve.getPointAt(i / 120);
        minimapPoints.push({ x: p.x, z: p.z });
    }

    return {
        group: trackGroup,
        curve,
        totalLength,
        halfWidth: HALF_W,
        sampleAt,
        findNearest,
        setStartLights,
        minimapPoints,
        boostPads,
        ramps
    };
}
