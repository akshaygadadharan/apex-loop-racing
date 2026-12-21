// world.js — Clean, glare-free multi-track sky shader + drifting clouds + balanced RoomEnvironment reflections.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createAsphaltTextures } from './textures.js';

export function createWorld(scene, renderer, mood = {}) {
    const bgHex = mood.bg ?? 0x28233a;
    const fogHex = mood.fog ?? 0x2a243b;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(fogHex, mood.fogDensity ?? 0.0028);

    // Clean, subtle, balanced reflections — zero harsh EXR glare or startup lag
    if (renderer) {
        const pmrem = new THREE.PMREMGenerator(renderer);
        const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        scene.environment = envTex;
        scene.environmentIntensity = 0.42;
        pmrem.dispose();
    }

    const sunDir = new THREE.Vector3(-0.52, 0.16, -0.84).normalize();

    const skyGeo = new THREE.SphereGeometry(720, 36, 24);
    const skyMat = new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
            topColor: { value: new THREE.Color(mood.top ?? 0x191a2e) },
            midColor: { value: new THREE.Color(mood.mid ?? 0x3a324d) },
            horizonColor: { value: new THREE.Color(mood.horizon ?? 0x8e6b72) },
            sunColor: { value: new THREE.Color(mood.sun ?? 0xffc088) },
            sunDir: { value: sunDir },
            time: { value: 0 }
        },
        vertexShader: `
            varying vec3 vWorldPos;
            void main() {
                vec4 wp = modelMatrix * vec4(position, 1.0);
                vWorldPos = wp.xyz;
                gl_Position = projectionMatrix * viewMatrix * wp;
            }
        `,
        fragmentShader: `
            uniform vec3 topColor;
            uniform vec3 midColor;
            uniform vec3 horizonColor;
            uniform vec3 sunColor;
            uniform vec3 sunDir;
            uniform float time;
            varying vec3 vWorldPos;

            float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
            float noise(vec2 p) {
                vec2 i = floor(p); vec2 f = fract(p);
                f = f * f * (3.0 - 2.0 * f);
                return mix(
                    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
                    f.y
                );
            }
            float fbm(vec2 p) {
                float v = 0.0; float a = 0.5;
                for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.04; a *= 0.5; }
                return v;
            }

            void main() {
                vec3 dir = normalize(vWorldPos);
                float h = clamp(dir.y, 0.0, 1.0);
                vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.28, h));
                col = mix(col, topColor, smoothstep(0.24, 0.85, h));

                float sunAmt = max(dot(dir, sunDir), 0.0);
                col += sunColor * pow(sunAmt, 10.0) * 0.28;

                if (dir.y > 0.02) {
                    vec2 uv = dir.xz / (dir.y + 0.16) * 1.2 + vec2(time * 0.009, time * 0.003);
                    float c = fbm(uv);
                    float mask = smoothstep(0.42, 0.82, c) * smoothstep(0.02, 0.22, dir.y);
                    vec3 cloudCol = mix(vec3(0.26, 0.22, 0.34), sunColor, pow(sunAmt, 2.2) * 0.55);
                    col = mix(col, cloudCol, mask * 0.62);
                }
                gl_FragColor = vec4(col, 1.0);
            }
        `
    });
    scene.add(new THREE.Mesh(skyGeo, skyMat));

    const groundTex = createAsphaltTextures();
    groundTex.map.repeat.set(22, 22);
    groundTex.roughnessMap.repeat.set(22, 22);
    const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(1400, 1400),
        new THREE.MeshStandardMaterial({
            color: 0x262936,
            map: groundTex.map,
            roughnessMap: groundTex.roughnessMap,
            roughness: 0.48,
            metalness: 0.18
        })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(-110, -1.2, 0);
    ground.receiveShadow = true;
    scene.add(ground);

    function applyMood(newMood) {
        if (!newMood) return;
        scene.background.setHex(newMood.bg);
        scene.fog.color.setHex(newMood.fog);
        scene.fog.density = newMood.fogDensity;
        skyMat.uniforms.topColor.value.setHex(newMood.top);
        skyMat.uniforms.midColor.value.setHex(newMood.mid);
        skyMat.uniforms.horizonColor.value.setHex(newMood.horizon);
        skyMat.uniforms.sunColor.value.setHex(newMood.sun);
    }

    return {
        ground,
        sunDir,
        applyMood,
        update(timeSec) {
            skyMat.uniforms.time.value = timeSec;
        }
    };
}
