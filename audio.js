// audio.js — Hybrid Studio Audio Engine:
// Auto-loads real recorded .mp3 stems from public/audio/ (engine_low.mp3, engine_high.mp3, music.mp3)
// with RPM crossfading + collision ducking, and silently falls back to layered WebAudio synth if absent.
export class AudioManager {
    constructor() {
        this.ctx = null;
        this.engineOsc = null;
        this.engineSubOsc = null;
        this.engineFilter = null;
        this.engineGain = null;
        this.nitroGain = null;
        this.screechGain = null;
        this.windGain = null;

        // Real recorded audio stem nodes
        this.stemsLoaded = false;
        this.lowSrc = null;
        this.highSrc = null;
        this.lowGain = null;
        this.highGain = null;
        this.musicGain = null;
        this.musicDuck = 1.0;
    }

    _ensureContext() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            this.ctx = new AudioCtx();
            this._setupEngine();
            this._setupNoiseLoops();
            this._tryLoadRecordedStems();
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
        }
    }

    async _loadBuffer(url) {
        try {
            const res = await fetch(url);
            if (!res.ok) return null;
            const ct = res.headers.get('content-type') || '';
            if (ct.includes('text/html')) return null; // Vite SPA fallback guard
            const arr = await res.arrayBuffer();
            return await this.ctx.decodeAudioData(arr);
        } catch {
            return null;
        }
    }

    async _tryLoadRecordedStems() {
        if (!this.ctx) return;
        const [lowBuf, highBuf, musicBuf] = await Promise.all([
            this._loadBuffer('./audio/engine_low.mp3'),
            this._loadBuffer('./audio/engine_high.mp3'),
            this._loadBuffer('./audio/music.mp3')
        ]);

        if (lowBuf && highBuf) {
            this.lowSrc = this.ctx.createBufferSource();
            this.lowSrc.buffer = lowBuf;
            this.lowSrc.loop = true;
            // Skip ignition starter crank on repeat loops so idle rumbles seamlessly
            this.lowSrc.loopStart = Math.min(3.5, Math.max(0, lowBuf.duration * 0.35));
            this.lowSrc.loopEnd = Math.max(this.lowSrc.loopStart + 0.5, lowBuf.duration - 0.15);
            this.lowGain = this.ctx.createGain();
            this.lowGain.gain.value = 0;
            this.lowSrc.connect(this.lowGain);
            this.lowGain.connect(this.ctx.destination);
            this.lowSrc.start(0, this.lowSrc.loopStart);

            this.highSrc = this.ctx.createBufferSource();
            this.highSrc.buffer = highBuf;
            this.highSrc.loop = true;
            this.highSrc.loopStart = Math.min(1.5, Math.max(0, highBuf.duration * 0.08));
            this.highSrc.loopEnd = Math.max(this.highSrc.loopStart + 1.0, highBuf.duration - 0.3);
            this.highGain = this.ctx.createGain();
            this.highGain.gain.value = 0;
            this.highSrc.connect(this.highGain);
            this.highGain.connect(this.ctx.destination);
            this.highSrc.start(0, this.highSrc.loopStart);

            this.stemsLoaded = true;
            if (this.engineGain) this.engineGain.gain.value = 0;
        }

        if (musicBuf) {
            const mSrc = this.ctx.createBufferSource();
            mSrc.buffer = musicBuf;
            mSrc.loop = true;
            this.musicGain = this.ctx.createGain();
            this.musicGain.gain.value = 0.24;
            mSrc.connect(this.musicGain);
            this.musicGain.connect(this.ctx.destination);
            mSrc.start();
        }
    }

    _setupEngine() {
        this.engineOsc = this.ctx.createOscillator();
        this.engineOsc.type = 'sawtooth';
        this.engineOsc.frequency.value = 65;

        this.engineSubOsc = this.ctx.createOscillator();
        this.engineSubOsc.type = 'triangle';
        this.engineSubOsc.frequency.value = 32.5;

        this.engineFilter = this.ctx.createBiquadFilter();
        this.engineFilter.type = 'lowpass';
        this.engineFilter.frequency.value = 420;
        this.engineFilter.Q.value = 2.2;

        this.engineGain = this.ctx.createGain();
        this.engineGain.gain.value = 0;

        this.engineOsc.connect(this.engineFilter);
        this.engineSubOsc.connect(this.engineFilter);
        this.engineFilter.connect(this.engineGain);
        this.engineGain.connect(this.ctx.destination);

        this.engineOsc.start();
        this.engineSubOsc.start();
    }

    _createNoiseBuffer(seconds = 1.5) {
        const bufferSize = Math.floor(this.ctx.sampleRate * seconds);
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
        return buffer;
    }

    _setupNoiseLoops() {
        const noiseBuf = this._createNoiseBuffer(1.5);

        const nitroSrc = this.ctx.createBufferSource();
        nitroSrc.buffer = noiseBuf;
        nitroSrc.loop = true;
        const nitroFilter = this.ctx.createBiquadFilter();
        nitroFilter.type = 'bandpass';
        nitroFilter.frequency.value = 1200;
        nitroFilter.Q.value = 1.1;
        this.nitroGain = this.ctx.createGain();
        this.nitroGain.gain.value = 0;
        nitroSrc.connect(nitroFilter);
        nitroFilter.connect(this.nitroGain);
        this.nitroGain.connect(this.ctx.destination);
        nitroSrc.start();

        const screechSrc = this.ctx.createBufferSource();
        screechSrc.buffer = noiseBuf;
        screechSrc.loop = true;
        const screechFilter = this.ctx.createBiquadFilter();
        screechFilter.type = 'bandpass';
        screechFilter.frequency.value = 1900;
        screechFilter.Q.value = 6.5;
        this.screechGain = this.ctx.createGain();
        this.screechGain.gain.value = 0;
        screechSrc.connect(screechFilter);
        screechFilter.connect(this.screechGain);
        this.screechGain.connect(this.ctx.destination);
        screechSrc.start();

        const windSrc = this.ctx.createBufferSource();
        windSrc.buffer = noiseBuf;
        windSrc.loop = true;
        const windFilter = this.ctx.createBiquadFilter();
        windFilter.type = 'lowpass';
        windFilter.frequency.value = 680;
        this.windGain = this.ctx.createGain();
        this.windGain.gain.value = 0;
        windSrc.connect(windFilter);
        windFilter.connect(this.windGain);
        this.windGain.connect(this.ctx.destination);
        windSrc.start();
    }

    playBeep() {
        this._ensureContext();
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = 520;
        gain.gain.value = 0.14;
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.18);
        osc.stop(this.ctx.currentTime + 0.19);
    }

    playGo() {
        this._ensureContext();
        if (!this.ctx) return;
        [880, 1174].forEach((freq, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.value = freq;
            gain.gain.value = 0.08;
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(this.ctx.currentTime + idx * 0.04);
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.36);
            osc.stop(this.ctx.currentTime + 0.38);
        });
    }

    playShift() {
        if (!this.ctx || !this.engineGain || this.stemsLoaded) return;
        const t = this.ctx.currentTime;
        this.engineGain.gain.setTargetAtTime(0.02, t, 0.02);
        this.engineGain.gain.setTargetAtTime(0.11, t + 0.07, 0.04);
    }

    playBoostPad() {
        this._ensureContext();
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(280, t);
        osc.frequency.exponentialRampToValueAtTime(980, t + 0.28);
        gain.gain.setValueAtTime(0.14, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.34);
    }

    playBump() {
        this._ensureContext();
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(140, t);
        osc.frequency.exponentialRampToValueAtTime(48, t + 0.14);
        gain.gain.setValueAtTime(0.14, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.17);

        // Duck music briefly on impact
        if (this.musicGain) {
            this.musicGain.gain.setTargetAtTime(0.08, t, 0.04);
            this.musicGain.gain.setTargetAtTime(0.24, t + 0.35, 0.2);
        }
    }

    playLapChime() {
        this._ensureContext();
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        [523.25, 659.25, 783.99].forEach((f, i) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.value = f;
            gain.gain.setValueAtTime(0.09, t + i * 0.06);
            gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.06 + 0.35);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(t + i * 0.06);
            osc.stop(t + i * 0.06 + 0.38);
        });
    }

    updateEngine(rpmFraction, speedNorm, isBoosting, isDrifting) {
        if (!this.ctx) return;
        const t = this.ctx.currentTime;

        if (this.stemsLoaded && this.lowSrc && this.highSrc) {
            // Smooth crossfade & pitch scaling across real recorded V10/V12 engine loops
            const lowVol = (1 - rpmFraction) * (0.28 + speedNorm * 0.16);
            const highVol = rpmFraction * (0.32 + (isBoosting ? 0.18 : 0));
            this.lowGain.gain.setTargetAtTime(lowVol, t, 0.05);
            this.highGain.gain.setTargetAtTime(highVol, t, 0.05);
            this.lowSrc.playbackRate.setTargetAtTime(0.85 + rpmFraction * 0.55, t, 0.05);
            this.highSrc.playbackRate.setTargetAtTime(0.75 + rpmFraction * 0.8 + (isBoosting ? 0.18 : 0), t, 0.05);
        } else if (this.engineOsc) {
            const baseFreq = 58 + rpmFraction * 195 + (isBoosting ? 42 : 0);
            this.engineOsc.frequency.setTargetAtTime(baseFreq, t, 0.04);
            this.engineSubOsc.frequency.setTargetAtTime(baseFreq * 0.5, t, 0.04);
            this.engineFilter.frequency.setTargetAtTime(360 + rpmFraction * 1450 + (isBoosting ? 600 : 0), t, 0.05);
            this.engineGain.gain.setTargetAtTime(Math.min(0.13, 0.032 + speedNorm * 0.07 + rpmFraction * 0.025), t, 0.05);
        }

        if (this.nitroGain) this.nitroGain.gain.setTargetAtTime(isBoosting ? 0.08 : 0, t, 0.06);
        if (this.screechGain) this.screechGain.gain.setTargetAtTime(isDrifting ? 0.045 : 0, t, 0.06);
        if (this.windGain) {
            const windAmt = Math.max(0, (speedNorm - 0.38) * 0.095) + (isBoosting ? 0.04 : 0);
            this.windGain.gain.setTargetAtTime(windAmt, t, 0.08);
        }
    }

    silenceEngine() {
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        if (this.engineGain) this.engineGain.gain.setTargetAtTime(0, t, 0.08);
        if (this.lowGain) this.lowGain.gain.setTargetAtTime(0, t, 0.08);
        if (this.highGain) this.highGain.gain.setTargetAtTime(0, t, 0.08);
        if (this.nitroGain) this.nitroGain.gain.setTargetAtTime(0, t, 0.06);
        if (this.screechGain) this.screechGain.gain.setTargetAtTime(0, t, 0.06);
        if (this.windGain) this.windGain.gain.setTargetAtTime(0, t, 0.06);
    }
}
