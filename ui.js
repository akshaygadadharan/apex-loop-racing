// ui.js — Asphalt Legends style telemetry HUD: position rank, lap, timer, gear, RPM, nitro, toast & live spline minimap.
export class UIManager {
    constructor() {
        this.lapValueEl = document.getElementById('lap-value');
        this.posValueEl = document.getElementById('pos-value');
        this.posTotalEl = document.getElementById('pos-total');
        this.speedValueEl = document.getElementById('speed-value');
        this.diffValueEl = document.getElementById('diff-value');
        this.gearValueEl = document.getElementById('gear-value');
        this.rpmFillEl = document.getElementById('rpm-fill');
        this.nitroFillEl = document.getElementById('nitro-fill');
        this.timerEl = document.getElementById('race-timer');
        this.toastEl = document.getElementById('hud-toast');
        this.speedLinesEl = document.getElementById('speed-lines');
        this.minimapCanvas = document.getElementById('minimap-canvas');
        this.minimapCtx = this.minimapCanvas ? this.minimapCanvas.getContext('2d') : null;
        this.toastTimeout = null;
        this.minimapBounds = null;
    }

    setMinimapTrack(points) {
        if (!points || points.length === 0) return;
        let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
        points.forEach(p => {
            if (p.x < minX) minX = p.x;
            if (p.x > maxX) maxX = p.x;
            if (p.z < minZ) minZ = p.z;
            if (p.z > maxZ) maxZ = p.z;
        });
        this.minimapBounds = { points, minX, maxX, minZ, maxZ };
    }

    updateLap(lap) {
        if (this.lapValueEl) this.lapValueEl.textContent = lap;
    }

    updatePosition(rank, total) {
        if (this.posValueEl) this.posValueEl.textContent = rank;
        if (this.posTotalEl) this.posTotalEl.textContent = `/ ${total}`;
    }

    updateSpeed(speed, isBoosting = false) {
        const kmh = Math.round(Math.abs(speed) * 485);
        if (this.speedValueEl) this.speedValueEl.textContent = kmh;
        if (this.speedLinesEl) {
            const intensity = isBoosting ? 0.9 : Math.max(0, (Math.abs(speed) - 0.27) / 0.24);
            this.speedLinesEl.style.opacity = Math.min(0.95, intensity).toFixed(2);
        }
    }

    updateTelemetry(gearLabel, rpmFraction, nitroFraction) {
        if (this.gearValueEl) this.gearValueEl.textContent = gearLabel;
        if (this.rpmFillEl) {
            const pct = Math.max(4, Math.min(100, rpmFraction * 100));
            this.rpmFillEl.style.width = `${pct}%`;
            this.rpmFillEl.style.background = rpmFraction > 0.86
                ? 'linear-gradient(90deg, #f2b134, #ff2e38)'
                : 'linear-gradient(90deg, #38bdf8, #3ddc84, #f2b134)';
        }
        if (this.nitroFillEl) {
            const pct = Math.max(0, Math.min(100, nitroFraction * 100));
            this.nitroFillEl.style.width = `${pct}%`;
            this.nitroFillEl.style.background = pct >= 98
                ? 'linear-gradient(90deg, #ff5a1f, #ffae00, #fff3a0)'
                : 'linear-gradient(90deg, #007bff, #00e5ff)';
        }
    }

    updateTimer(elapsedMs) {
        if (!this.timerEl) return;
        const mins = Math.floor(elapsedMs / 60000);
        const secs = Math.floor((elapsedMs % 60000) / 1000);
        const tenths = Math.floor((elapsedMs % 1000) / 100);
        this.timerEl.textContent = `${mins}:${secs.toString().padStart(2, '0')}.${tenths}`;
    }

    updateDifficulty(diffLabel) {
        if (this.diffValueEl) this.diffValueEl.textContent = diffLabel.toUpperCase();
    }

    showToast(text, color = '#ffae00') {
        if (!this.toastEl) return;
        this.toastEl.textContent = text;
        this.toastEl.style.color = color;
        this.toastEl.classList.add('visible');
        clearTimeout(this.toastTimeout);
        this.toastTimeout = setTimeout(() => {
            this.toastEl.classList.remove('visible');
        }, 1050);
    }

    drawMinimap(playerPos, aiCars) {
        if (!this.minimapCtx || !this.minimapCanvas || !this.minimapBounds) return;
        const ctx = this.minimapCtx;
        const w = this.minimapCanvas.width;
        const h = this.minimapCanvas.height;
        ctx.clearRect(0, 0, w, h);

        const { points, minX, maxX, minZ, maxZ } = this.minimapBounds;
        const pad = 12;
        const spanX = Math.max(1, maxX - minX);
        const spanZ = Math.max(1, maxZ - minZ);
        const scale = Math.min((w - pad * 2) / spanX, (h - pad * 2) / spanZ);
        const ox = (w - spanX * scale) / 2;
        const oz = (h - spanZ * scale) / 2;

        const mapX = (x) => ox + (x - minX) * scale;
        const mapZ = (z) => oz + (z - minZ) * scale;

        // Track ribbon
        ctx.beginPath();
        points.forEach((p, idx) => {
            if (idx === 0) ctx.moveTo(mapX(p.x), mapZ(p.z));
            else ctx.lineTo(mapX(p.x), mapZ(p.z));
        });
        ctx.closePath();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
        ctx.lineWidth = 7;
        ctx.lineJoin = 'round';
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Start dot
        const s0 = points[0];
        ctx.fillStyle = '#24d66c';
        ctx.fillRect(mapX(s0.x) - 4, mapZ(s0.z) - 2, 8, 4);

        // AI rival dots
        ctx.fillStyle = '#f2b134';
        aiCars.forEach(car => {
            ctx.beginPath();
            ctx.arc(mapX(car.mesh.position.x), mapZ(car.mesh.position.z), 2.8, 0, Math.PI * 2);
            ctx.fill();
        });

        // Player dot
        ctx.fillStyle = '#ff3b30';
        ctx.beginPath();
        ctx.arc(mapX(playerPos.x), mapZ(playerPos.z), 4.2, 0, Math.PI * 2);
        ctx.fill();
    }

    reset() {
        this.updateLap(1);
        this.updatePosition(1, 6);
        this.updateSpeed(0, false);
        this.updateTelemetry('1', 0, 1);
        this.updateTimer(0);
    }
}
