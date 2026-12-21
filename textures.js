// textures.js — Crisp photorealistic procedural PBR textures (asphalt, glass skyscrapers, concrete, carbon, palm bark).
import * as THREE from 'three';

function createCanvas(w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    return { canvas, ctx: canvas.getContext('2d') };
}

function configureRepeat(tex, rx, ry, isColor = true) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
    tex.anisotropy = 8;
    if (isColor) {
        tex.colorSpace = THREE.SRGBColorSpace;
    }
    tex.needsUpdate = true;
    return tex;
}

export function createAsphaltTextures() {
    const size = 512;
    const { canvas: diffC, ctx: dCtx } = createCanvas(size, size);
    const { canvas: roughC, ctx: rCtx } = createCanvas(size, size);
    const { canvas: bumpC, ctx: bCtx } = createCanvas(size, size);

    // Clean sunlit charcoal tarmac (matches Asphalt Legends city/coastal roads)
    dCtx.fillStyle = '#2d3038';
    dCtx.fillRect(0, 0, size, size);

    rCtx.fillStyle = '#9e9e9e';
    rCtx.fillRect(0, 0, size, size);

    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    // Fine stone aggregate grain
    for (let i = 0; i < 32000; i++) {
        const x = Math.random() * size;
        const y = Math.random() * size;
        const s = 1 + Math.random() * 1.8;
        const v = 34 + Math.floor(Math.random() * 34);
        dCtx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
        dCtx.fillRect(x, y, s, s);

        const bv = 95 + Math.floor(Math.random() * 75);
        bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bCtx.fillRect(x, y, s, s);

        const rv = 115 + Math.floor(Math.random() * 95);
        rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rCtx.fillRect(x, y, s, s);
    }

    // Subtle tire wear sheen patches
    for (let i = 0; i < 10; i++) {
        const x = Math.random() * size;
        const y = Math.random() * size;
        const rad = 45 + Math.random() * 85;
        const grad = rCtx.createRadialGradient(x, y, 5, x, y, rad);
        grad.addColorStop(0, 'rgba(62,62,62,0.55)');
        grad.addColorStop(1, 'rgba(155,155,155,0)');
        rCtx.fillStyle = grad;
        rCtx.beginPath();
        rCtx.arc(x, y, rad, 0, Math.PI * 2);
        rCtx.fill();
    }

    return {
        map: configureRepeat(new THREE.CanvasTexture(diffC), 16, 16, true),
        roughnessMap: configureRepeat(new THREE.CanvasTexture(roughC), 16, 16, false),
        bumpMap: configureRepeat(new THREE.CanvasTexture(bumpC), 16, 16, false)
    };
}

export function createGroundTextures() {
    const size = 512;
    const { canvas: diffC, ctx: dCtx } = createCanvas(size, size);
    const { canvas: bumpC, ctx: bCtx } = createCanvas(size, size);

    // Sun-kissed coastal park grass
    dCtx.fillStyle = '#3c5c32';
    dCtx.fillRect(0, 0, size, size);

    bCtx.fillStyle = '#7e7e7e';
    bCtx.fillRect(0, 0, size, size);

    for (let i = 0; i < 70; i++) {
        const x = Math.random() * size;
        const y = Math.random() * size;
        const r = 24 + Math.random() * 68;
        const grad = dCtx.createRadialGradient(x, y, 4, x, y, r);
        grad.addColorStop(0, Math.random() > 0.5 ? 'rgba(78,108,54,0.42)' : 'rgba(42,68,36,0.38)');
        grad.addColorStop(1, 'rgba(60,92,50,0)');
        dCtx.fillStyle = grad;
        dCtx.beginPath();
        dCtx.arc(x, y, r, 0, Math.PI * 2);
        dCtx.fill();
    }

    for (let i = 0; i < 18000; i++) {
        const x = Math.random() * size;
        const y = Math.random() * size;
        const g = 55 + Math.floor(Math.random() * 48);
        dCtx.fillStyle = `rgb(${Math.floor(g * 0.7)},${g},${Math.floor(g * 0.48)})`;
        dCtx.fillRect(x, y, 2, 2);

        const bv = 90 + Math.floor(Math.random() * 80);
        bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bCtx.fillRect(x, y, 2, 2);
    }

    return {
        map: configureRepeat(new THREE.CanvasTexture(diffC), 32, 32, true),
        bumpMap: configureRepeat(new THREE.CanvasTexture(bumpC), 32, 32, false)
    };
}

export function createCarbonTexture() {
    const size = 64;
    const { canvas, ctx } = createCanvas(size, size);
    ctx.fillStyle = '#181a20';
    ctx.fillRect(0, 0, size, size);

    const step = 8;
    for (let y = 0; y < size; y += step) {
        for (let x = 0; x < size; x += step) {
            const alt = ((x / step) + (y / step)) % 2 === 0;
            const g = ctx.createLinearGradient(x, y, x + step, y + step);
            g.addColorStop(0, alt ? '#323640' : '#12141a');
            g.addColorStop(1, alt ? '#14171e' : '#2a2e38');
            ctx.fillStyle = g;
            ctx.fillRect(x, y, step, step);
        }
    }
    return configureRepeat(new THREE.CanvasTexture(canvas), 4, 4, true);
}

export function createCheckeredTexture() {
    const { canvas, ctx } = createCanvas(256, 512);
    const cols = 4;
    const rows = 16;
    const cw = canvas.width / cols;
    const ch = canvas.height / rows;
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            ctx.fillStyle = (r + c) % 2 === 0 ? '#f4f4f2' : '#1c1f24';
            ctx.fillRect(c * cw, r * ch, cw, ch);
        }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
}

export function createGlassTowerTexture() {
    const { canvas, ctx } = createCanvas(256, 512);
    // Reflects golden sunset horizon near lower-mid, cool azure sky up top
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#3a5d8c');
    grad.addColorStop(0.55, '#6481a4');
    grad.addColorStop(0.85, '#c9937a');
    grad.addColorStop(1, '#585a68');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 512);

    // Clean architectural curtain wall mullions
    for (let y = 0; y < 512; y += 22) {
        ctx.fillStyle = 'rgba(28,36,48,0.68)';
        ctx.fillRect(0, y, 256, 4);
    }
    for (let x = 0; x < 256; x += 28) {
        ctx.fillStyle = 'rgba(28,36,48,0.55)';
        ctx.fillRect(x, 0, 3, 512);
    }
    // Random subtle interior warm glow panes
    for (let y = 6; y < 500; y += 22) {
        for (let x = 4; x < 248; x += 28) {
            if (Math.random() > 0.78) {
                ctx.fillStyle = 'rgba(255,228,185,0.28)';
                ctx.fillRect(x, y, 22, 14);
            }
        }
    }
    return configureRepeat(new THREE.CanvasTexture(canvas), 1, 1, true);
}

export function createConcreteTexture() {
    const size = 256;
    const { canvas, ctx } = createCanvas(size, size);
    ctx.fillStyle = '#9ea2a8';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 6000; i++) {
        const v = 135 + Math.floor(Math.random() * 48);
        ctx.fillStyle = `rgb(${v},${v},${v - 2})`;
        ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2);
    }
    ctx.strokeStyle = 'rgba(70,74,80,0.45)';
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, size - 4, size - 4);
    return configureRepeat(new THREE.CanvasTexture(canvas), 1, 1, true);
}

export function createSmokeTexture() {
    const size = 128;
    const { canvas, ctx } = createCanvas(size, size);
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
    grad.addColorStop(0, 'rgba(245, 246, 250, 0.72)');
    grad.addColorStop(0.45, 'rgba(215, 220, 228, 0.34)');
    grad.addColorStop(1, 'rgba(200, 205, 215, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
}

export function createRadialGlowTexture(innerColor = 'rgba(255,255,255,1)', outerColor = 'rgba(255,255,255,0)') {
    const size = 128;
    const { canvas, ctx } = createCanvas(size, size);
    const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    grad.addColorStop(0, innerColor);
    grad.addColorStop(0.35, innerColor.replace(',1)', ',0.4)'));
    grad.addColorStop(1, outerColor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
}

export function createContactShadowTexture() {
    const w = 128, h = 256;
    const { canvas, ctx } = createCanvas(w, h);
    ctx.clearRect(0, 0, w, h);
    const grad = ctx.createRadialGradient(w / 2, h / 2, 16, w / 2, h / 2, h / 2.05);
    grad.addColorStop(0, 'rgba(0,0,0,0.72)');
    grad.addColorStop(0.55, 'rgba(0,0,0,0.42)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.scale(0.55, 1.0);
    ctx.translate(w * 0.41, 0);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
}

export function createBillboardTexture(primary = '#00e5ff', secondary = '#ff2eb8', title = 'APEX') {
    const { canvas, ctx } = createCanvas(256, 384);
    const grad = ctx.createLinearGradient(0, 0, 256, 384);
    grad.addColorStop(0, primary);
    grad.addColorStop(0.55, '#1d1c3d');
    grad.addColorStop(1, secondary);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 384);

    // Subtle geometric tech grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 3;
    for (let y = 24; y < 360; y += 36) {
        ctx.beginPath();
        ctx.moveTo(16, y);
        ctx.lineTo(240, y);
        ctx.stroke();
    }

    // Glowing diagonal accent ribbon
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = '700 62px Rajdhani, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 128, 175);

    ctx.font = '600 26px Space Mono, monospace';
    ctx.fillStyle = primary;
    ctx.fillText('SECTOR 04', 128, 232);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
}

export function createBannerTexture(text, bg = '#151c28', accent = '#ff6a00') {
    const { canvas, ctx } = createCanvas(512, 128);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 128);

    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 512, 12);
    ctx.fillRect(0, 116, 512, 12);

    ctx.font = '700 54px Rajdhani, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 66);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
}
