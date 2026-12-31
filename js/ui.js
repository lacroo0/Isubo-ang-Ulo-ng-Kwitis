(function (global) {
    'use strict';

    const KwitisApp = (global.KwitisApp = global.KwitisApp || {});

    class UIController {
        constructor(app) {
            this.app = app;

            this.openingScreen = document.getElementById('opening-screen');
            this.celebrationScreen = document.getElementById('celebration-screen');
            this.fadeBlackOverlay = document.getElementById('fade-black-overlay');
            this.phaseLabel = document.getElementById('phase-label');
            this.timerBadge = document.getElementById('show-timer-badge');

            this.controlPanel = document.getElementById('control-panel');
            this.btnTogglePanel = document.getElementById('btn-toggle-panel');
            this.btnClosePanel = document.getElementById('btn-close-panel');
            this.btnOpenControls = document.getElementById('btn-open-controls');

            this.musicFilename = document.getElementById('music-filename');
            this.musicBadge = document.getElementById('music-status-badge');

            this.noMusicModal = document.getElementById('no-music-modal');
            this.toastEl = document.getElementById('toast-notification');
            this.toastTimer = null;

            this._bindEvents();
            this.syncMusicUI();
            this._startBubbleQuips();
        }

        _startBubbleQuips() {
            const bubbleEl = document.getElementById('mascot-bubble');
            if (!bubbleEl) return;
            const quips = [
                'Psst! Pindutin mo ako para sindihan!',
                'Handa na ba ang rock vibes para sa 2027?!',
                'I-tap ang langit para mag-test ng kwitis!',
                'Ilagay ang pangalan mo para lumabas sa langit!',
                'Salubungin natin ang 2027 nang may pasabog!'
            ];
            let idx = 0;
            setInterval(() => {
                if (this.app.state !== 'OPENING') return;
                idx = (idx + 1) % quips.length;
                bubbleEl.textContent = quips[idx];
            }, 4200);
        }

        _bindEvents() {
            // Opening & Show Actions
            document.getElementById('btn-start-show').addEventListener('click', () => this.app.requestStartShow());
            document.getElementById('btn-replay-show').addEventListener('click', () => this.app.replayShow());
            document.getElementById('btn-back-opening').addEventListener('click', () => this.app.returnToOpening());

            // Interactive sky tap/click & subtle drag sparkle trail during Opening or Finale
            this.app.canvas.addEventListener('pointerdown', (e) => {
                if (this.app.state === 'OPENING' || this.app.state === 'FINALE') {
                    this.app.audio.unlockAudio();
                    const xRatio = Math.max(0.08, Math.min(0.92, e.clientX / window.innerWidth));
                    const yRatio = Math.max(0.14, Math.min(0.65, e.clientY / window.innerHeight));
                    this.app.engine.launchRocket({ xRatio, yRatio });
                }
            });

            let lastSparkTime = 0;
            this.app.canvas.addEventListener('pointermove', (e) => {
                if (this.app.state !== 'OPENING' && this.app.state !== 'FINALE') return;
                const now = performance.now();
                if (now - lastSparkTime < 45) return;
                lastSparkTime = now;
                const palette = this.app.engine.getPalette();
                const col = palette[Math.floor(Math.random() * palette.length)];
                this.app.engine.spawnTrailSpark(e.clientX, e.clientY, col, 2.2);
            });

            // Screenshot & Fullscreen
            document.getElementById('btn-screenshot').addEventListener('click', () => this.app.captureScreenshot());
            document.getElementById('btn-celebration-capture').addEventListener('click', () => this.app.captureScreenshot());
            document.getElementById('btn-fullscreen').addEventListener('click', () => this.toggleFullscreen());

            // Control Panel Drawer
            this.btnTogglePanel.addEventListener('click', () => this.togglePanel());
            this.btnClosePanel.addEventListener('click', () => this.setPanelOpen(false));
            this.btnOpenControls.addEventListener('click', () => this.setPanelOpen(true));

            // Missing Music Modal
            document.getElementById('btn-continue-no-music').addEventListener('click', () => {
                this.closeNoMusicModal();
                this.app.startSequence(true);
            });
            document.getElementById('btn-cancel-no-music').addEventListener('click', () => this.closeNoMusicModal());

            // Control Panel Inputs
            const presetEl = document.getElementById('ctrl-preset');
            const sizeEl = document.getElementById('ctrl-size');
            const powerEl = document.getElementById('ctrl-power');
            const shakeEl = document.getElementById('ctrl-shake');
            const densityEl = document.getElementById('ctrl-density');
            const trailsEl = document.getElementById('ctrl-trails');
            const sfxVolEl = document.getElementById('ctrl-sfx-vol');
            const showCdEl = document.getElementById('ctrl-show-countdown');
            const glowEl = document.getElementById('ctrl-glow-mode');
            const msgEl = document.getElementById('ctrl-message');

            presetEl.addEventListener('change', (e) => {
                this.app.engine.setConfig({ preset: e.target.value });
            });

            sizeEl.addEventListener('input', (e) => {
                const v = Number(e.target.value);
                document.getElementById('val-size').textContent = `${v.toFixed(2)}x`;
                this.app.engine.setConfig({ explosionSize: v });
            });

            powerEl.addEventListener('input', (e) => {
                const v = Number(e.target.value);
                document.getElementById('val-power').textContent = `${v.toFixed(2)}x`;
                this.app.engine.setConfig({ launchPower: v });
            });

            shakeEl.addEventListener('input', (e) => {
                const v = Number(e.target.value);
                document.getElementById('val-shake').textContent = `${Math.round(v * 100)}%`;
                this.app.engine.setConfig({ shakeIntensity: v });
            });

            densityEl.addEventListener('input', (e) => {
                const v = Number(e.target.value);
                document.getElementById('val-density').textContent = `${Math.round(v * 100)}%`;
                this.app.engine.setConfig({ particleDensity: v });
            });

            trailsEl.addEventListener('input', (e) => {
                const v = Number(e.target.value);
                const label = v <= 0.08 ? 'Long' : v >= 0.2 ? 'Crisp' : 'Normal';
                document.getElementById('val-trails').textContent = label;
                this.app.engine.setConfig({ trailFade: v });
            });

            sfxVolEl.addEventListener('input', (e) => {
                const v = Number(e.target.value);
                document.getElementById('val-sfx-vol').textContent = `${Math.round(v * 100)}%`;
                this.app.audio.setSfxVolume(v);
            });

            if (showCdEl) {
                showCdEl.addEventListener('change', (e) => {
                    this.app.countdown.setDisplayEnabled(e.target.checked);
                });
            }

            glowEl.addEventListener('change', (e) => {
                this.app.engine.setConfig({ glowEnabled: e.target.checked });
            });

            msgEl.addEventListener('input', (e) => {
                this.app.engine.setConfig({ finaleMessage: e.target.value });
            });

            const nickEl = document.getElementById('ctrl-nickname');
            if (nickEl) {
                nickEl.addEventListener('input', (e) => {
                    this.app.engine.setConfig({ nickname: e.target.value });
                });
            }

            document.getElementById('btn-test-burst').addEventListener('click', () => {
                this.app.audio.unlockAudio();
                this.app.engine.launchRocket({
                    xRatio: 0.35 + Math.random() * 0.3,
                    yRatio: 0.24 + Math.random() * 0.14
                });
            });

            document.getElementById('btn-reset-controls').addEventListener('click', () => {
                presetEl.value = 'crimson-imperial';
                sizeEl.value = '1.0';
                powerEl.value = '1.0';
                shakeEl.value = '1.0';
                densityEl.value = '1.0';
                trailsEl.value = '0.14';
                sfxVolEl.value = '0.85';
                if (showCdEl) showCdEl.checked = true;
                glowEl.checked = true;
                msgEl.value = 'HAPPY NEW YEAR 2027';

                document.getElementById('val-size').textContent = '1.00x';
                document.getElementById('val-power').textContent = '1.00x';
                document.getElementById('val-shake').textContent = '100%';
                document.getElementById('val-density').textContent = '100%';
                document.getElementById('val-trails').textContent = 'Normal';
                document.getElementById('val-sfx-vol').textContent = '85%';

                this.app.engine.setConfig({
                    preset: 'crimson-imperial',
                    featuredType: 'balanced',
                    explosionSize: 1.0,
                    launchPower: 1.0,
                    shakeIntensity: 1.0,
                    particleDensity: 1.0,
                    trailFade: 0.14,
                    glowEnabled: true,
                    finaleMessage: 'HAPPY NEW YEAR 2027'
                });
                this.app.audio.setSfxVolume(0.85);
                this.app.countdown.setDisplayEnabled(true);
                this.showToast('Controls reset to defaults.');
            });
        }

        syncMusicUI() {
            const audio = this.app.audio;
            this.musicFilename.textContent = audio.trackName || 'ISUBOANGULONGKWITIS.mp3';
            this.musicFilename.title = this.musicFilename.textContent;
            this.musicBadge.textContent = 'ROCK';
            this.musicBadge.className = 'track-tag';
        }

        setPhase(label, showTimer = false) {
            if (this.phaseLabel) {
                this.phaseLabel.textContent = label;
            }
            if (this.timerBadge) {
                if (showTimer) {
                    this.timerBadge.classList.remove('hidden');
                } else {
                    this.timerBadge.classList.add('hidden');
                }
            }
        }

        updateShowTimer(secondsRemaining) {
            if (this.timerBadge) {
                this.timerBadge.textContent = `${secondsRemaining.toFixed(1)}s`;
            }
        }

        showOpening() {
            this.openingScreen.classList.remove('hidden');
            this.openingScreen.classList.add('active');
            this.celebrationScreen.classList.remove('active');
            this.celebrationScreen.classList.add('hidden');
            this.fadeBlackOverlay.classList.remove('active');
        }

        hideOpening() {
            this.openingScreen.classList.remove('active');
            this.openingScreen.classList.add('hidden');
        }

        showCelebration() {
            this.celebrationScreen.classList.remove('hidden');
            this.celebrationScreen.classList.add('active');
        }

        hideCelebration() {
            this.celebrationScreen.classList.remove('active');
            this.celebrationScreen.classList.add('hidden');
        }

        setFadeToBlack(active) {
            if (active) {
                this.fadeBlackOverlay.classList.add('active');
            } else {
                this.fadeBlackOverlay.classList.remove('active');
            }
        }

        togglePanel() {
            const isClosed = this.controlPanel.classList.contains('closed');
            this.setPanelOpen(isClosed);
        }

        setPanelOpen(open) {
            if (open) {
                this.controlPanel.classList.remove('closed');
                this.controlPanel.setAttribute('aria-hidden', 'false');
                this.btnTogglePanel.setAttribute('aria-expanded', 'true');
            } else {
                this.controlPanel.classList.add('closed');
                this.controlPanel.setAttribute('aria-hidden', 'true');
                this.btnTogglePanel.setAttribute('aria-expanded', 'false');
            }
        }

        openNoMusicModal() {
            this.noMusicModal.classList.remove('hidden');
        }

        closeNoMusicModal() {
            this.noMusicModal.classList.add('hidden');
        }

        toggleFullscreen() {
            if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen().catch(() => {
                    this.showToast('Fullscreen was blocked by your browser.');
                });
            } else {
                document.exitFullscreen().catch(() => {});
            }
        }

        showToast(message) {
            this.toastEl.textContent = message;
            this.toastEl.classList.remove('hidden');
            clearTimeout(this.toastTimer);
            this.toastTimer = setTimeout(() => {
                this.toastEl.classList.add('hidden');
            }, 2800);
        }
    }

    KwitisApp.UIController = UIController;
})(window);
