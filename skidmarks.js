// skidmarks.js
import * as THREE from 'three';

// Spawns small fading tire-mark planes at the given world position/rotation
// and fades + removes them over time.
export class SkidManager {
    constructor(scene) {
        this.scene = scene;
        this.marks = [];
        this.geo = new THREE.PlaneGeometry(0.18, 0.5);
        this.maxMarks = 220;
    }

    spawn(worldPos, rotation) {
        const mat = new THREE.MeshBasicMaterial({
            color: 0x0a0a0a,
            transparent: true,
            opacity: 0.5,
            depthWrite: false
        });
        const mark = new THREE.Mesh(this.geo, mat);
        mark.rotation.x = -Math.PI / 2;
        mark.rotation.z = -rotation.y;
        mark.position.set(worldPos.x, 0.02, worldPos.z);
        this.scene.add(mark);

        this.marks.push({ mesh: mark, life: 1.0 });

        if (this.marks.length > this.maxMarks) {
            const old = this.marks.shift();
            this.scene.remove(old.mesh);
        }
    }

    update() {
        for (let i = this.marks.length - 1; i >= 0; i--) {
            const m = this.marks[i];
            m.life -= 0.0025;
            if (m.life <= 0) {
                this.scene.remove(m.mesh);
                this.marks.splice(i, 1);
            } else {
                m.mesh.material.opacity = 0.5 * m.life;
            }
        }
    }

    clear() {
        this.marks.forEach(m => this.scene.remove(m.mesh));
        this.marks = [];
    }
}