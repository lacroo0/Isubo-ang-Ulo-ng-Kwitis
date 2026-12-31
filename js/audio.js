(function (global) {
    'use strict';

    const KwitisApp = (global.KwitisApp = global.KwitisApp || {});

    class AudioManager {
        constructor() {
            this.ctx = null;
            this.masterGain = null;
            this.compressor = null;
            this.noiseBuffer = null;

            this.sfxVolume = 0.95;
            this.musicVolume = 0.65;

            this.musicEl = new Audio();
            this.musicEl.preload = 'auto';
            this.musicEl.loop = false;
            this.musicEl.volume = this.musicVolume;

            this.objectUrl = null;
            this.trackName = 'ISUBOANGULONGKWITIS.mp3';
            this.hasTrack = true;
            this.isDefaultTrack = true;
            this.fadeRafId = null;
            this.activeVoices = 0;
            this.maxVoices = 36;

            this._loadDefaultTrack();
        }

        _loadDefaultTrack() {
            this.musicEl.src = 'assets/music/ISUBOANGULONGKWITIS.mp3';
            this.trackName = 'ISUBOANGULONGKWITIS.mp3';
            this.hasTrack = true;
            this.isDefaultTrack = true;
        }

        unlockAudio() {
            const AudioCtx = global.AudioContext || global.webkitAudioContext;
            if (!AudioCtx) return false;

            if (!this.ctx) {
                this.ctx = new AudioCtx();
                this.compressor = this.ctx.createDynamicsCompressor();
                this.compressor.threshold.setValueAtTime(-14, this.ctx.currentTime);
                this.compressor.knee.setValueAtTime(18, this.ctx.currentTime);
                this.compressor.ratio.setValueAtTime(6, this.ctx.currentTime);
                this.compressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
                this.compressor.release.setValueAtTime(0.18, this.ctx.currentTime);

                this.masterGain = this.ctx.createGain();
                this.masterGain.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);

                this.compressor.connect(this.masterGain);
                this.masterGain.connect(this.ctx.destination);
                this.noiseBuffer = this._createNoiseBuffer(2.0);
            }

            if (this.ctx.state === 'suspended') {
                this.ctx.resume().catch(() => {});
            }
            return true;
        }

        _createNoiseBuffer(seconds) {
            const sampleRate = this.ctx.sampleRate;
            const length = Math.floor(sampleRate * seconds);
            const buffer = this.ctx.createBuffer(1, length, sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < length; i++) {
                data[i] = Math.random() * 2 - 1;
            }
            return buffer;
        }

        setSfxVolume(vol) {
            this.sfxVolume = Math.max(0, Math.min(1, Number(vol)));
            if (this.masterGain && this.ctx) {
                this.masterGain.gain.setTargetAtTime(this.sfxVolume, this.ctx.currentTime, 0.03);
            }
        }

        setUploadedTrack(file) {
            if (!file) return;
            this.stopMusic();
            if (this.objectUrl) {
                URL.revokeObjectURL(this.objectUrl);
                this.objectUrl = null;
            }
            this.objectUrl = URL.createObjectURL(file);
            this.musicEl.src = this.objectUrl;
            this.trackName = file.name;
            this.hasTrack = true;
            this.isDefaultTrack = false;
        }

        clearTrack() {
            this.stopMusic();
            if (this.objectUrl) {
                URL.revokeObjectURL(this.objectUrl);
                this.objectUrl = null;
            }
            this.musicEl.removeAttribute('src');
            this.musicEl.load();
            this.trackName = '';
            this.hasTrack = false;
            this.isDefaultTrack = false;
        }

        isMusicPlaying() {
            return this.hasTrack && !this.musicEl.paused && !this.musicEl.ended;
        }

        async ensureMusicPlayingForCountdown() {
            if (!this.hasTrack) return;
            this._cancelFade();
            this.musicEl.loop = false;
            this.musicEl.volume = this.musicVolume;

            if (!this.musicEl.paused && !this.musicEl.ended) {
                return;
            }

            try {
                await this.musicEl.play();
            } catch (err) {
                // Autoplay blocked or missing file handled gracefully
            }
        }

        fadeOutMusic(durationMs = 650) {
            this._cancelFade();
            if (!this.hasTrack || this.musicEl.paused) {
                this.musicEl.pause();
                return;
            }

            const startVol = this.musicEl.volume;
            const startTime = performance.now();

            const step = (now) => {
                const elapsed = now - startTime;
                const progress = Math.min(1, elapsed / durationMs);
                this.musicEl.volume = Math.max(0, startVol * (1 - progress));

                if (progress < 1) {
                    this.fadeRafId = requestAnimationFrame(step);
                } else {
                    this.fadeRafId = null;
                    this.musicEl.pause();
                    this.musicEl.volume = this.musicVolume;
                }
            };

            this.fadeRafId = requestAnimationFrame(step);
        }

        async restartMusicFromBeginning() {
            if (!this.hasTrack) return;
            this._cancelFade();
            this.musicEl.pause();
            try {
                this.musicEl.currentTime = 0;
            } catch (err) {
                // Ignore if metadata not yet loaded
            }
            this.musicEl.volume = this.musicVolume;
            try {
                await this.musicEl.play();
            } catch (err) {
                // Graceful handling
            }
        }

        stopMusic() {
            this._cancelFade();
            this.musicEl.pause();
            try {
                this.musicEl.currentTime = 0;
            } catch (err) {
                // Ignore
            }
            this.musicEl.volume = this.musicVolume;
        }

        _cancelFade() {
            if (this.fadeRafId !== null) {
                cancelAnimationFrame(this.fadeRafId);
                this.fadeRafId = null;
            }
        }

        _createPanner(pan) {
            if (this.ctx.createStereoPanner) {
                const panner = this.ctx.createStereoPanner();
                panner.pan.setValueAtTime(Math.max(-0.85, Math.min(0.85, pan)), this.ctx.currentTime);
                panner.connect(this.compressor);
                return panner;
            }
            return this.compressor;
        }

        _canSpawnVoice() {
            return Boolean(this.ctx && this.ctx.state === 'running' && this.sfxVolume > 0.01 && this.activeVoices < this.maxVoices);
        }

        _trackVoice(durationSec) {
            this.activeVoices++;
            setTimeout(() => {
                this.activeVoices = Math.max(0, this.activeVoices - 1);
            }, durationSec * 1000 + 80);
        }

        playLaunch(pan = 0) {
            if (!this._canSpawnVoice()) return;
            const t = this.ctx.currentTime;
            const dur = 0.52;
            this._trackVoice(dur);

            const dest = this._createPanner(pan);

            // Ignition pop + airy rocket tail whoosh
            const src = this.ctx.createBufferSource();
            src.buffer = this.noiseBuffer;

            const filter = this.ctx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(480, t);
            filter.frequency.exponentialRampToValueAtTime(1900, t + 0.14);
            filter.frequency.exponentialRampToValueAtTime(750, t + dur);
            filter.Q.setValueAtTime(1.1, t);

            const gain = this.ctx.createGain();
            gain.gain.setValueAtTime(0.001, t);
            gain.gain.linearRampToValueAtTime(0.24, t + 0.03);
            gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

            src.connect(filter);
            filter.connect(gain);
            gain.connect(dest);

            src.start(t, Math.random() * 0.5, dur);
            src.stop(t + dur);
        }

        playWhistle(pan = 0, dur = 0.55) {
            // Breathy screeching rocket rush (filtered noise, no toy-bird sine chirp)
            if (!this._canSpawnVoice()) return;
            const t = this.ctx.currentTime;
            this._trackVoice(dur);

            const dest = this._createPanner(pan);
            const src = this.ctx.createBufferSource();
            src.buffer = this.noiseBuffer;

            const bp = this.ctx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.setValueAtTime(950, t);
            bp.frequency.exponentialRampToValueAtTime(2400, t + dur * 0.85);
            bp.Q.setValueAtTime(7.5, t);

            const gain = this.ctx.createGain();
            gain.gain.setValueAtTime(0.001, t);
            gain.gain.linearRampToValueAtTime(0.16, t + 0.06);
            gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

            src.connect(bp);
            bp.connect(gain);
            gain.connect(dest);

            src.start(t, Math.random() * 0.4, dur);
            src.stop(t + dur);
        }

        playExplosion(intensity = 1.0, pan = 0) {
            if (!this._canSpawnVoice()) return;
            const t = this.ctx.currentTime;
            const dur = 1.45;
            this._trackVoice(dur);

            const dest = this._createPanner(pan);
            const scale = Math.max(0.5, Math.min(1.45, intensity));

            // 1. Sharp initial shell crack (punchy transient)
            const crackOsc = this.ctx.createOscillator();
            crackOsc.type = 'triangle';
            crackOsc.frequency.setValueAtTime(175 + Math.random() * 35, t);
            crackOsc.frequency.exponentialRampToValueAtTime(36, t + 0.14);

            const crackGain = this.ctx.createGain();
            crackGain.gain.setValueAtTime(0.65 * scale, t);
            crackGain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);

            crackOsc.connect(crackGain);
            crackGain.connect(dest);
            crackOsc.start(t);
            crackOsc.stop(t + 0.18);

            // 2. Deep chest-thumping sub-bass boom
            const subOsc = this.ctx.createOscillator();
            subOsc.type = 'sine';
            subOsc.frequency.setValueAtTime(72 + Math.random() * 14, t);
            subOsc.frequency.exponentialRampToValueAtTime(24, t + 0.52);

            const subGain = this.ctx.createGain();
            subGain.gain.setValueAtTime(0.7 * scale, t);
            subGain.gain.exponentialRampToValueAtTime(0.001, t + 0.58);

            subOsc.connect(subGain);
            subGain.connect(dest);
            subOsc.start(t);
            subOsc.stop(t + 0.6);

            // 3. Full-bodied explosive roar & echoing rumble tail
            const noise = this.ctx.createBufferSource();
            noise.buffer = this.noiseBuffer;

            const lp = this.ctx.createBiquadFilter();
            lp.type = 'lowpass';
            lp.frequency.setValueAtTime(3200 + Math.random() * 600, t);
            lp.frequency.exponentialRampToValueAtTime(380, t + 0.25);
            lp.frequency.exponentialRampToValueAtTime(110, t + dur);

            const nGain = this.ctx.createGain();
            nGain.gain.setValueAtTime(0.72 * scale, t);
            nGain.gain.exponentialRampToValueAtTime(0.18 * scale, t + 0.22);
            nGain.gain.exponentialRampToValueAtTime(0.001, t + dur);

            noise.connect(lp);
            lp.connect(nGain);
            nGain.connect(dest);
            noise.start(t, Math.random() * 0.4, dur);
            noise.stop(t + dur);

            // 4. Authentic dry noise crackles (no chirping oscillators)
            this.playSparkle(4, pan, 0.15 * scale);
        }

        playSparkle(count = 4, pan = 0, baseGain = 0.14) {
            if (!this._canSpawnVoice()) return;
            const t = this.ctx.currentTime;
            const dest = this._createPanner(pan);

            for (let i = 0; i < count; i++) {
                const offset = 0.08 + Math.random() * 0.55;
                const dur = 0.018 + Math.random() * 0.025;
                const src = this.ctx.createBufferSource();
                src.buffer = this.noiseBuffer;

                const hp = this.ctx.createBiquadFilter();
                hp.type = 'bandpass';
                hp.frequency.setValueAtTime(2600 + Math.random() * 2800, t + offset);
                hp.Q.setValueAtTime(1.8, t + offset);

                const gain = this.ctx.createGain();
                gain.gain.setValueAtTime(baseGain * (0.6 + Math.random() * 0.6), t + offset);
                gain.gain.exponentialRampToValueAtTime(0.001, t + offset + dur);

                src.connect(hp);
                hp.connect(gain);
                gain.connect(dest);
                src.start(t + offset, Math.random() * 1.2, dur);
                src.stop(t + offset + dur + 0.01);
            }
        }

        playKwitis(pan = 0, dur = 0.62) {
            // Iconic Pinoy Kwitis: gritty airy rising screech ("SHHHWEEEEEEE...")
            if (!this._canSpawnVoice()) return;
            const t = this.ctx.currentTime;
            this._trackVoice(dur);

            const dest = this._createPanner(pan);

            // 1. Gritty air-hiss tail (bandpass noise sweeping up)
            const noise = this.ctx.createBufferSource();
            noise.buffer = this.noiseBuffer;

            const bp = this.ctx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.setValueAtTime(1100, t);
            bp.frequency.exponentialRampToValueAtTime(3400 + Math.random() * 600, t + dur);
            bp.Q.setValueAtTime(4.2, t);

            const nGain = this.ctx.createGain();
            nGain.gain.setValueAtTime(0.001, t);
            nGain.gain.linearRampToValueAtTime(0.24, t + 0.04);
            nGain.gain.exponentialRampToValueAtTime(0.001, t + dur);

            noise.connect(bp);
            bp.connect(nGain);
            nGain.connect(dest);
            noise.start(t, Math.random() * 0.5, dur);
            noise.stop(t + dur);

            // 2. Subtle sawtooth screech filtered through narrow bandpass for that bamboo-tube whistle
            const osc = this.ctx.createOscillator();
            osc.type = 'sawtooth';
            const f0 = 620 + Math.random() * 140;
            osc.frequency.setValueAtTime(f0, t);
            osc.frequency.exponentialRampToValueAtTime(f0 * 2.9, t + dur);

            const oscBp = this.ctx.createBiquadFilter();
            oscBp.type = 'bandpass';
            oscBp.frequency.setValueAtTime(f0 * 1.4, t);
            oscBp.frequency.exponentialRampToValueAtTime(f0 * 3.1, t + dur);
            oscBp.Q.setValueAtTime(6.0, t);

            const oGain = this.ctx.createGain();
            oGain.gain.setValueAtTime(0.001, t);
            oGain.gain.linearRampToValueAtTime(0.09, t + 0.05);
            oGain.gain.exponentialRampToValueAtTime(0.001, t + dur);

            osc.connect(oscBp);
            oscBp.connect(oGain);
            oGain.connect(dest);
            osc.start(t);
            osc.stop(t + dur);
        }

        playMascotWeee(dur = 1.15) {
            // Iconic loud rising "weeeeeeee!" whistle for the mascot blast-off after countdown
            if (!this._canSpawnVoice()) return;
            const t = this.ctx.currentTime;
            this._trackVoice(dur);

            const dest = this._createPanner(0);

            // 1. Expressive rising whistle ("weeeeeeee") with slight bamboo-kwitis vibrato
            const whistle = this.ctx.createOscillator();
            whistle.type = 'sine';
            whistle.frequency.setValueAtTime(520, t);
            whistle.frequency.exponentialRampToValueAtTime(1450, t + dur * 0.45);
            whistle.frequency.exponentialRampToValueAtTime(2400, t + dur * 0.92);

            const harmonic = this.ctx.createOscillator();
            harmonic.type = 'triangle';
            harmonic.frequency.setValueAtTime(1040, t);
            harmonic.frequency.exponentialRampToValueAtTime(2900, t + dur * 0.45);
            harmonic.frequency.exponentialRampToValueAtTime(4200, t + dur * 0.92);

            const lfo = this.ctx.createOscillator();
            lfo.type = 'sine';
            lfo.frequency.setValueAtTime(18, t);
            const lfoGain = this.ctx.createGain();
            lfoGain.gain.setValueAtTime(32, t);
            lfo.connect(lfoGain);
            lfoGain.connect(whistle.frequency);

            const wGain = this.ctx.createGain();
            wGain.gain.setValueAtTime(0.001, t);
            wGain.gain.linearRampToValueAtTime(0.32, t + 0.08);
            wGain.gain.setValueAtTime(0.30, t + dur * 0.72);
            wGain.gain.exponentialRampToValueAtTime(0.001, t + dur);

            const hGain = this.ctx.createGain();
            hGain.gain.setValueAtTime(0.001, t);
            hGain.gain.linearRampToValueAtTime(0.11, t + 0.08);
            hGain.gain.exponentialRampToValueAtTime(0.001, t + dur);

            whistle.connect(wGain);
            harmonic.connect(hGain);
            wGain.connect(dest);
            hGain.connect(dest);

            // 2. Rocket thrust air-hiss underneath
            const noise = this.ctx.createBufferSource();
            noise.buffer = this.noiseBuffer;

            const bp = this.ctx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.setValueAtTime(950, t);
            bp.frequency.exponentialRampToValueAtTime(3600, t + dur);
            bp.Q.setValueAtTime(2.6, t);

            const nGain = this.ctx.createGain();
            nGain.gain.setValueAtTime(0.001, t);
            nGain.gain.linearRampToValueAtTime(0.24, t + 0.06);
            nGain.gain.exponentialRampToValueAtTime(0.001, t + dur);

            noise.connect(bp);
            bp.connect(nGain);
            nGain.connect(dest);

            whistle.start(t);
            harmonic.start(t);
            lfo.start(t);
            noise.start(t, Math.random() * 0.4, dur);

            whistle.stop(t + dur);
            harmonic.stop(t + dur);
            lfo.stop(t + dur);
            noise.stop(t + dur);
        }

        playKwitisBang(pan = 0) {
            // Iconic snappy "PAK!" firecracker pop at the peak
            if (!this._canSpawnVoice()) return;
            const t = this.ctx.currentTime;
            const dur = 0.42;
            this._trackVoice(dur);

            const dest = this._createPanner(pan);

            const punch = this.ctx.createOscillator();
            punch.type = 'triangle';
            punch.frequency.setValueAtTime(240 + Math.random() * 40, t);
            punch.frequency.exponentialRampToValueAtTime(48, t + 0.09);

            const pGain = this.ctx.createGain();
            pGain.gain.setValueAtTime(0.62, t);
            pGain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);

            punch.connect(pGain);
            pGain.connect(dest);
            punch.start(t);
            punch.stop(t + 0.12);

            const snap = this.ctx.createBufferSource();
            snap.buffer = this.noiseBuffer;

            const hp = this.ctx.createBiquadFilter();
            hp.type = 'bandpass';
            hp.frequency.setValueAtTime(1900, t);
            hp.frequency.exponentialRampToValueAtTime(650, t + dur);
            hp.Q.setValueAtTime(0.9, t);

            const sGain = this.ctx.createGain();
            sGain.gain.setValueAtTime(0.68, t);
            sGain.gain.exponentialRampToValueAtTime(0.001, t + dur);

            snap.connect(hp);
            hp.connect(sGain);
            sGain.connect(dest);
            snap.start(t, Math.random() * 0.6, dur);
            snap.stop(t + dur);
        }

        playFinale(pan = 0) {
            if (!this._canSpawnVoice()) return;
            this.playExplosion(1.4, pan);
            setTimeout(() => this.playSparkle(7, pan * 0.5, 0.18), 90);
        }
    }

    KwitisApp.AudioManager = AudioManager;
})(window);
