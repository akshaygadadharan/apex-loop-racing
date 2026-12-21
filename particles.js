// particles.js — Lightweight pooled particle system for tire smoke, crash sparks, and nitro trails.
import * as THREE from 'three';
import { createSmokeTexture, createRadialGlowTexture } from './textures.js';

export class ParticleSystem {
    constructor(scene) {
        this.scene = scene;
        this.smokeTex = createSmokeTexture();
        this.sparkTex = createRadialGlowTexture('rgba(255,210,120,1)', 'rgba(255,90,10,0)');
        this.nitroTex = createRadialGlowTexture('rgba(80,240,255,1)', 'rgba(0,110,255,0)');
        this.particles = [];
        this.maxParticles = 180;
    }

    _spawn(tex, pos, vel, size, life, grow, color, additive = false) {
        if (this.particles.length >= this.maxParticles) {
            const oldest = this.particles.shift();
            this.scene.remove(oldest.sprite);
            oldest.sprite.material.dispose();
        }
        const mat = new THREE.SpriteMaterial({
            map: tex,
            color,
            transparent: true,
            opacity: additive ? 0.95 : 0.45,
            depthWrite: false,
            blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending
        });
        const sprite = new THREE.Sprite(mat);
        sprite.position.copy(pos);
        sprite.scale.set(size, size, 1);
        this.scene.add(sprite);

        this.particles.push({
            sprite,
            vel,
            life,
            maxLife: life,
            size,
            grow,
            baseOpacity: additive ? 0.95 : 0.45
        });
    }

    emitSmoke(pos) {
        const vel = new THREE.Vector3(
            (Math.random() - 0.5) * 0.06,
            0.03 + Math.random() * 0.035,
            (Math.random() - 0.5) * 0.06
        );
        this._spawn(this.smokeTex, pos, vel, 0.75 + Math.random() * 0.35, 0.75, 2.2, 0xd8dfe8, false);
    }

    emitSparks(pos, count = 14) {
        for (let i = 0; i < count; i++) {
            const vel = new THREE.Vector3(
                (Math.random() - 0.5) * 0.45,
                0.08 + Math.random() * 0.28,
                (Math.random() - 0.5) * 0.45
            );
            this._spawn(this.sparkTex, pos, vel, 0.35 + Math.random() * 0.25, 0.45 + Math.random() * 0.25, -0.4, 0xffcc66, true);
        }
    }

    emitNitro(pos, isMagenta = false) {
        const vel = new THREE.Vector3(
            (Math.random() - 0.5) * 0.04,
            (Math.random() - 0.5) * 0.02,
            (Math.random() - 0.5) * 0.04
        );
        const col = isMagenta ? 0xff2ec8 : 0x00f0ff;
        this._spawn(this.nitroTex, pos, vel, 0.55, 0.28, 1.4, col, true);
    }

    emitRibbonTrail(pos, colorHex = 0x00e5ff) {
        const vel = new THREE.Vector3(0, 0.01, 0);
        this._spawn(this.nitroTex, pos, vel, 0.48, 0.42, 0.85, colorHex, true);
    }

    update(dt = 0.016) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.life -= dt;
            if (p.life <= 0) {
                this.scene.remove(p.sprite);
                p.sprite.material.dispose();
                this.particles.splice(i, 1);
                continue;
            }
            p.sprite.position.addScaledVector(p.vel, dt * 60);
            const t = p.life / p.maxLife;
            const s = Math.max(0.05, p.size + (1 - t) * p.grow);
            p.sprite.scale.set(s, s, 1);
            p.sprite.material.opacity = p.baseOpacity * t;
        }
    }

    clear() {
        this.particles.forEach(p => {
            this.scene.remove(p.sprite);
            p.sprite.material.dispose();
        });
        this.particles = [];
    }
}
