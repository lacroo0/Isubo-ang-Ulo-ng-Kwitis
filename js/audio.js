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
            const dur = 0.42;
            this._trackVoice(dur);

            const dest = this._createPanner(pan);
            const src = this.ctx.createBufferSource();
            src.buffer = this.noiseBuffer;

            const filter = this.ctx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(320, t);
            filter.frequency.exponentialRampToValueAtTime(1650, t + dur);
            filter.Q.setValueAtTime(2.4, t);

            const gain = this.ctx.createGain();
            gain.gain.setValueAtTime(0.001, t);
            gain.gain.linearRampToValueAtTime(0.18, t + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

            src.connect(filter);
            filter.connect(gain);
            gain.connect(dest);

            src.start(t, Math.random() * 0.5, dur);
            src.stop(t + dur);
        }

        playWhistle(pan = 0, dur = 0.6) {
            if (!this._canSpawnVoice()) return;
            const t = this.ctx.currentTime;
            this._trackVoice(dur);

            const dest = this._createPanner(pan);
            const osc = this.ctx.createOscillator();
            osc.type = 'sine';
            const startFreq = 720 + Math.random() * 240;
            const endFreq = startFreq + 1150 + Math.random() * 450;
            osc.frequency.setValueAtTime(startFreq, t);
            osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur);

            const gain = this.ctx.createGain();
            gain.gain.setValueAtTime(0.001, t);
            gain.gain.linearRampToValueAtTime(0.085, t + 0.06);
            gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

            osc.connect(gain);
            gain.connect(dest);

            osc.start(t);
            osc.stop(t + dur);
        }

        playExplosion(intensity = 1.0, pan = 0) {
            if (!this._canSpawnVoice()) return;
            const t = this.ctx.currentTime;
            const dur = 0.95;
            this._trackVoice(dur);

            const dest = this._createPanner(pan);
            const scale = Math.max(0.45, Math.min(1.4, intensity));

            // 1. Deep bass impact
            const subOsc = this.ctx.createOscillator();
            subOsc.type = 'sine';
            subOsc.frequency.setValueAtTime(125 + Math.random() * 25, t);
            subOsc.frequency.exponentialRampToValueAtTime(32, t + 0.34);

            const subGain = this.ctx.createGain();
            subGain.gain.setValueAtTime(0.55 * scale, t);
            subGain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);

            subOsc.connect(subGain);
            subGain.connect(dest);
            subOsc.start(t);
            subOsc.stop(t + 0.4);

            // 2. Explosive noise burst
            const noise = this.ctx.createBufferSource();
            noise.buffer = this.noiseBuffer;

            const lp = this.ctx.createBiquadFilter();
            lp.type = 'lowpass';
            lp.frequency.setValueAtTime(2400 + Math.random() * 700, t);
            lp.frequency.exponentialRampToValueAtTime(260, t + dur);

            const nGain = this.ctx.createGain();
            nGain.gain.setValueAtTime(0.42 * scale, t);
            nGain.gain.exponentialRampToValueAtTime(0.001, t + dur);

            noise.connect(lp);
            lp.connect(nGain);
            nGain.connect(dest);
            noise.start(t, Math.random() * 0.6, dur);
            noise.stop(t + dur);

            // 3. Subtle high-frequency crackle
            this.playSparkle(2, pan, 0.14 * scale);
        }

        playSparkle(count = 3, pan = 0, baseGain = 0.06) {
            if (!this._canSpawnVoice()) return;
            const t = this.ctx.currentTime;
            const dest = this._createPanner(pan);

            for (let i = 0; i < count; i++) {
                const offset = 0.08 + Math.random() * 0.38;
                const dur = 0.07 + Math.random() * 0.08;
                const osc = this.ctx.createOscillator();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(2200 + Math.random() * 2600, t + offset);
                osc.frequency.exponentialRampToValueAtTime(900 + Math.random() * 600, t + offset + dur);

                const gain = this.ctx.createGain();
                gain.gain.setValueAtTime(0.001, t + offset);
                gain.gain.linearRampToValueAtTime(baseGain * (0.6 + Math.random() * 0.5), t + offset + 0.01);
                gain.gain.exponentialRampToValueAtTime(0.001, t + offset + dur);

                osc.connect(gain);
                gain.connect(dest);
                osc.start(t + offset);
                osc.stop(t + offset + dur + 0.02);
            }
        }

        playFinale(pan = 0) {
            if (!this._canSpawnVoice()) return;
            this.playExplosion(1.35, pan);
            setTimeout(() => this.playSparkle(5, pan * 0.6, 0.085), 110);
        }
    }

    KwitisApp.AudioManager = AudioManager;
})(window);
