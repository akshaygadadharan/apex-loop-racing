// traffic.js — Competitive AI Rival Supercars racing along the 3D winding spline with elevation & lane weaving.
import * as THREE from 'three';
import { createContactShadowTexture } from './textures.js';

export const DIFFICULTY_PRESETS = {
    easy: {
        carCount: 4,
        speedScale: 0.72,
        collisionRadiusSq: 6.2,
        label: 'Easy'
    },
    medium: {
        carCount: 5,
        speedScale: 0.86,
        collisionRadiusSq: 6.8,
        label: 'Medium'
    },
    hard: {
        carCount: 5,
        speedScale: 0.99,
        collisionRadiusSq: 7.4,
        label: 'Hard'
    }
};

export class TrafficManager {
    constructor(scene, track, difficulty = 'medium') {
        this.scene = scene;
        this.track = track;
        this.aiCars = [];
        this.group = new THREE.Group();
        this.lookMat = new THREE.Matrix4();
        scene.add(this.group);
        this.setDifficulty(difficulty);
    }

    setDifficulty(difficulty) {
        this.difficulty = difficulty;
        this.preset = DIFFICULTY_PRESETS[difficulty] || DIFFICULTY_PRESETS.medium;
        this.rebuild();
    }

    rebuild() {
        this.aiCars.forEach(car => this.group.remove(car.mesh));
        this.aiCars = [];

        const bodyColors = [0x76e01d, 0x7b2cff, 0xcf2424, 0xf2a922, 0x00b8e6];
        const total = this.preset.carCount;

        for (let i = 0; i < total; i++) {
            const { group: carGroup, wheels } = this._buildRivalCar(bodyColors[i % bodyColors.length]);
            // Stagger rival grid slightly ahead of the player start line at t = 0
            const t = (0.014 + i * 0.012) % 1;
            const lane = (i % 2 === 0 ? -4.2 : 4.2);

            this.group.add(carGroup);
            this.aiCars.push({
                mesh: carGroup,
                wheels,
                t,
                progress: t, // monotonic race progress (laps + t)
                lane,
                targetLane: lane,
                laneTimer: 2 + Math.random() * 4,
                baseSpeed: (0.025 + i * 0.0012) * this.preset.speedScale
            });

            this._placeOnSpline(this.aiCars[i]);
        }
    }

    _buildRivalCar(color) {
        const group = new THREE.Group();
        if (!this._aoTex) this._aoTex = createContactShadowTexture();
        const aoShadow = new THREE.Mesh(
            new THREE.PlaneGeometry(2.55, 4.9),
            new THREE.MeshBasicMaterial({
                map: this._aoTex,
                transparent: true,
                depthWrite: false,
                opacity: 0.85
            })
        );
        aoShadow.rotation.x = -Math.PI / 2;
        aoShadow.position.set(0, 0.035, 0);
        group.add(aoShadow);
        const paintMat = new THREE.MeshPhysicalMaterial({
            color,
            metalness: 0.72,
            roughness: 0.18,
            clearcoat: 1.0,
            clearcoatRoughness: 0.05
        });
        const carbonMat = new THREE.MeshStandardMaterial({ color: 0x1b1d24, roughness: 0.4, metalness: 0.3 });
        const glassMat = new THREE.MeshPhysicalMaterial({
            color: 0x0b1220,
            metalness: 0.9,
            roughness: 0.06,
            clearcoat: 1.0
        });
        const tireMat = new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.88 });
        const rimMat = new THREE.MeshStandardMaterial({ color: 0xd0d4dc, metalness: 0.92, roughness: 0.22 });
        const tlMat = new THREE.MeshStandardMaterial({ color: 0xc81a1a, emissive: 0xdd1818, emissiveIntensity: 0.45, roughness: 0.2 });

        // Low sculpted rival wedge body
        const profile = new THREE.Shape();
        profile.moveTo(-2.0, 0.2);
        profile.lineTo(-2.02, 0.42);
        profile.quadraticCurveTo(-1.4, 0.72, -0.6, 0.76);
        profile.lineTo(1.75, 0.78);
        profile.lineTo(2.02, 0.66);
        profile.lineTo(2.02, 0.26);
        profile.closePath();

        const bGeo = new THREE.ExtrudeGeometry(profile, {
            depth: 1.76,
            bevelEnabled: true,
            bevelThickness: 0.07,
            bevelSize: 0.05,
            bevelSegments: 3
        });
        bGeo.translate(0, 0, -0.88);
        bGeo.rotateY(Math.PI / 2); // nose faces -Z like player
        const body = new THREE.Mesh(bGeo, paintMat);
        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);

        // Glass canopy
        const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.38, 1.85), glassMat);
        canopy.position.set(0, 0.92, 0.15);
        canopy.castShadow = true;
        group.add(canopy);

        // Rear wing
        const wing = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.05, 0.32), carbonMat);
        wing.position.set(0, 1.05, 1.92);
        group.add(wing);

        // Thin rear LED strip (+Z tail)
        const tlBar = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.06, 0.06), tlMat);
        tlBar.position.set(0, 0.6, 2.04);
        group.add(tlBar);

        // Wheels
        const wheelGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.3, 18);
        const rimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.32, 8);
        const wheels = [];
        [
            { x: -0.94, z: -1.24 }, { x: 0.94, z: -1.24 },
            { x: -0.95, z: 1.24 }, { x: 0.95, z: 1.24 }
        ].forEach(p => {
            const wg = new THREE.Group();
            const tire = new THREE.Mesh(wheelGeo, tireMat);
            tire.rotation.z = Math.PI / 2;
            tire.castShadow = true;
            wg.add(tire);
            const rim = new THREE.Mesh(rimGeo, rimMat);
            rim.rotation.z = Math.PI / 2;
            wg.add(rim);
            wg.position.set(p.x, 0.4, p.z);
            group.add(wg);
            wheels.push(wg);
        });

        return { group, wheels };
    }

    _placeOnSpline(car) {
        const s = this.track.sampleAt(car.t);
        const pos = s.point.clone().addScaledVector(s.right, car.lane);
        car.mesh.position.set(pos.x, pos.y + 0.02, pos.z);
        // Car model faces -Z, so Z-axis basis points backward (-tangent)
        const back = s.tangent.clone().negate();
        const right = s.right;
        const up = s.up;
        this.lookMat.makeBasis(right, up, back);
        car.mesh.quaternion.setFromRotationMatrix(this.lookMat);
    }

    update(dt = 0.016, playerProgress = 0) {
        this.aiCars.forEach(car => {
            // Subtle competitive rubber-banding so races stay thrilling
            const delta = playerProgress - car.progress;
            let rubber = 1.0;
            if (delta > 0.08) rubber = 1.18;
            else if (delta < -0.12) rubber = 0.86;

            const speedT = car.baseSpeed * rubber;
            const dT = speedT * dt;
            car.t = (car.t + dT) % 1;
            car.progress += dT;

            // Gentle lane weaving
            car.laneTimer -= dt;
            if (car.laneTimer <= 0) {
                car.laneTimer = 2.5 + Math.random() * 4.5;
                car.targetLane = (Math.random() - 0.5) * 12.0;
            }
            car.lane += (car.targetLane - car.lane) * Math.min(1, dt * 1.4);

            this._placeOnSpline(car);
            car.wheels.forEach(w => {
                w.rotation.x -= speedT * 52 * dt;
            });
        });
    }

    getPlayerPositionRank(playerProgress) {
        let rank = 1;
        for (const car of this.aiCars) {
            if (car.progress > playerProgress) rank++;
        }
        return { rank, total: this.aiCars.length + 1 };
    }

    reset() {
        this.rebuild();
    }
}
