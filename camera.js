// camera.js — Cinematic menu orbit camera + dynamic spring-chase camera with FOV warp and impact shake.
import * as THREE from 'three';

export class ChaseCamera {
    constructor(camera) {
        this.camera = camera;
        this.baseOffset = new THREE.Vector3(0, 2.75, 7.2);
        this.lookOffset = new THREE.Vector3(0, 0.95, -4.0);
        this.currentPos = new THREE.Vector3();
        this.currentLook = new THREE.Vector3();
        this.hasInitialized = false;
        this.shakeAmount = 0;
        this.orbitAngle = 0.65;
        this.tmpDesiredPos = new THREE.Vector3();
        this.tmpDesiredLook = new THREE.Vector3();
    }

    addShake(amount) {
        this.shakeAmount = Math.min(0.65, Math.max(this.shakeAmount, amount));
    }

    updateOrbit(targetMesh, dt = 0.016) {
        this.orbitAngle += dt * 0.28;
        const radius = 8.4;
        const camX = targetMesh.position.x + Math.cos(this.orbitAngle) * radius;
        const camZ = targetMesh.position.z + Math.sin(this.orbitAngle) * radius;
        const camY = targetMesh.position.y + 2.35 + Math.sin(this.orbitAngle * 1.5) * 0.35;

        this.camera.position.lerp(new THREE.Vector3(camX, camY, camZ), 0.08);
        this.camera.lookAt(targetMesh.position.x, targetMesh.position.y + 0.85, targetMesh.position.z);

        // Smoothly reset FOV to crisp showroom angle
        this.camera.fov += (52 - this.camera.fov) * 0.08;
        this.camera.updateProjectionMatrix();
        this.hasInitialized = false;
    }

    update(targetMesh, speedNorm = 0, steer = 0, isBoosting = false, dt = 0.016) {
        // Pull camera slightly further & lower when blasting nitro
        const zPull = this.baseOffset.z + speedNorm * 1.15 + (isBoosting ? 1.1 : 0);
        const yLift = this.baseOffset.y - (isBoosting ? 0.18 : 0);
        const xSwing = steer * -0.95;

        this.tmpDesiredPos.set(xSwing, yLift, zPull);
        this.tmpDesiredPos.applyQuaternion(targetMesh.quaternion);
        this.tmpDesiredPos.add(targetMesh.position);

        this.tmpDesiredLook.copy(this.lookOffset);
        this.tmpDesiredLook.applyQuaternion(targetMesh.quaternion);
        this.tmpDesiredLook.add(targetMesh.position);

        const posLerp = 1 - Math.exp(-dt * 9.5);
        const lookLerp = 1 - Math.exp(-dt * 12.0);

        if (!this.hasInitialized) {
            this.currentPos.copy(this.tmpDesiredPos);
            this.currentLook.copy(this.tmpDesiredLook);
            this.hasInitialized = true;
        } else {
            this.currentPos.lerp(this.tmpDesiredPos, posLerp);
            this.currentLook.lerp(this.tmpDesiredLook, lookLerp);
        }

        // Dynamic speed/boost micro shake + crash shake decay
        let sx = 0, sy = 0;
        const rumble = (isBoosting ? 0.045 : 0) + Math.max(0, speedNorm - 0.72) * 0.02;
        const totalShake = this.shakeAmount + rumble;
        if (totalShake > 0.001) {
            sx = (Math.random() - 0.5) * totalShake;
            sy = (Math.random() - 0.5) * totalShake;
        }
        this.shakeAmount = Math.max(0, this.shakeAmount - dt * 1.4);

        this.camera.position.set(
            this.currentPos.x + sx,
            this.currentPos.y + sy,
            this.currentPos.z
        );
        this.camera.lookAt(this.currentLook);

        // Dynamic FOV speed warp (64° idle -> 88° top speed/nitro)
        const targetFov = 64 + speedNorm * 14 + (isBoosting ? 10 : 0);
        this.camera.fov += (targetFov - this.camera.fov) * (1 - Math.exp(-dt * 7.5));
        this.camera.updateProjectionMatrix();
    }

    reset() {
        this.hasInitialized = false;
        this.shakeAmount = 0;
    }
}
