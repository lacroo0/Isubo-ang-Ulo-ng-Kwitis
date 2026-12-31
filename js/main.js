(function (global) {
    'use strict';

    const KwitisApp = (global.KwitisApp = global.KwitisApp || {});

    class AppController {
        constructor() {
            this.canvas = document.getElementById('sky-canvas');
            this.audio = new KwitisApp.AudioManager();
            this.engine = new KwitisApp.FireworksEngine(this.canvas, this.audio);
            this.choreography = new KwitisApp.ChoreographyController(this.engine);
            this.countdown = new KwitisApp.CountdownController(this.engine);
            this.ui = new KwitisApp.UIController(this);

            this.state = 'OPENING'; // OPENING | COUNTDOWN | SHOW | FINALE
            document.body.dataset.state = 'opening';
            this.rafId = null;
            this.lastTime = performance.now();
            this.finaleTimers = [];
            this.isHidden = false;

            this._bindGlobalEvents();
            this._startLoop();
        }

        _bindGlobalEvents() {
            window.addEventListener('resize', () => this.engine.resize());
            document.addEventListener('visibilitychange', () => {
                this.isHidden = document.hidden;
                if (!document.hidden) {
                    this.lastTime = performance.now();
                }
            });
        }

        _startLoop() {
            if (this.rafId !== null) return;

            const frame = (now) => {
                this.rafId = requestAnimationFrame(frame);
                if (this.isHidden) return;

                const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
                this.lastTime = now;

                if (this.state === 'SHOW') {
                    const remaining = this.choreography.update(dt);
                    this.ui.updateShowTimer(remaining);
                }

                this.engine.update(dt, now / 1000);
            };

            this.rafId = requestAnimationFrame(frame);
        }

        requestStartShow() {
            if (this.state !== 'OPENING') return;
            this.audio.unlockAudio();

            if (!this.audio.hasTrack) {
                this.ui.openNoMusicModal();
                return;
            }
            this.startSequence(false);
        }

        startSequence(allowNoMusic = false) {
            if (this.state === 'COUNTDOWN' || this.state === 'SHOW') return;
            if (!allowNoMusic && !this.audio.hasTrack) return;

            this._clearFinaleTimers();
            this.ui.setPanelOpen(false);
            this.ui.hideOpening();
            this.ui.hideCelebration();
            this.ui.setFadeToBlack(false);

            this.state = 'COUNTDOWN';
            document.body.dataset.state = 'countdown';
            this.ui.setPhase('COUNTDOWN', false);

            // Continue rock music if already playing from preview, otherwise start it
            this.audio.ensureMusicPlayingForCountdown();

            this.countdown.start(() => {
                this._beginFireworksShow();
            });
        }

        _beginFireworksShow() {
            this.state = 'SHOW';
            document.body.dataset.state = 'show';
            this.ui.setPhase('FIREWORKS SHOW', true);
            this.ui.updateShowTimer(10.0);

            // Fade out rock music quickly so the mascot's "weeeeeeee" blast-off stands out
            this.audio.fadeOutMusic(350);

            // Launch the Kwitis mascot flying upward with its iconic "weeeeeeee" sound
            this._launchMascotSkyward();

            const startShowTimer = setTimeout(() => {
                if (this.state !== 'SHOW') return;
                this.choreography.start(() => {
                    this._triggerGrandFinale();
                });
            }, 700);
            this.finaleTimers.push(startShowTimer);
        }

        _launchMascotSkyward() {
            const el = document.getElementById('mascot-launch');
            if (!el) return;
            this.audio.playMascotWeee(1.15);
            el.classList.remove('hidden', 'fly');
            void el.offsetWidth;
            el.classList.add('fly');

            // Spawn rising spark trail along center as the mascot blasts off
            for (let i = 0; i < 18; i++) {
                const st = setTimeout(() => {
                    if (this.state !== 'SHOW') return;
                    const progress = i / 17;
                    const x = this.engine.width * 0.5 + Math.sin(i * 0.9) * 14;
                    const y = this.engine.height * (0.64 - progress * 0.58);
                    this.engine.spawnTrailSpark(x, y, '#ffd23f', 3.2);
                    this.engine.spawnTrailSpark(x + (Math.random() - 0.5) * 12, y + 12, '#fff6e9', 2.4);
                }, i * 50);
                this.finaleTimers.push(st);
            }

            // Celebratory pop as the mascot reaches the sky
            const peakBurst = setTimeout(() => {
                if (this.state !== 'SHOW') return;
                this.audio.playKwitisBang(0);
                this.engine.explode(this.engine.width * 0.5, this.engine.height * 0.16, 'peony', ['#ffd76a', '#ff2a54', '#fff6e9'], 1.05);
            }, 950);
            this.finaleTimers.push(peakBurst);

            const hideTimer = setTimeout(() => {
                el.classList.add('hidden');
                el.classList.remove('fly');
            }, 1200);
            this.finaleTimers.push(hideTimer);
        }

        _triggerGrandFinale() {
            this.state = 'FINALE';
            document.body.dataset.state = 'finale';
            this.ui.setPhase('HAPPY NEW YEAR 2027', false);

            // Reveal HAPPY NEW YEAR 2027 in the sky
            this.engine.showSkyText();

            // Restart uploaded rock music FROM THE BEGINNING
            this.audio.restartMusicFromBeginning();

            // Celebratory background bursts behind the sky text
            const burst1 = setTimeout(() => {
                if (this.state !== 'FINALE') return;
                this.engine.launchRocket({ xRatio: 0.2, yRatio: 0.24, type: 'willow', colors: ['#ffd76a', '#fff6e9'], sizeScale: 1.15 });
                this.engine.launchRocket({ xRatio: 0.8, yRatio: 0.24, type: 'willow', colors: ['#ffd76a', '#fff6e9'], sizeScale: 1.15 });
            }, 350);

            const showFooter = setTimeout(() => {
                if (this.state !== 'FINALE') return;
                this.ui.showCelebration();
            }, 1800);

            const fadeBlack = setTimeout(() => {
                if (this.state !== 'FINALE') return;
                this.ui.setFadeToBlack(true);
            }, 6500);

            // Keep celebratory fireworks popping in the background during Finale
            const types = ['peony', 'ring', 'chrysanthemum', 'willow', 'spiral'];
            for (let i = 1; i <= 4; i++) {
                const t = setTimeout(() => {
                    if (this.state !== 'FINALE') return;
                    this.engine.launchRocket({
                        xRatio: 0.18 + Math.random() * 0.64,
                        yRatio: 0.18 + Math.random() * 0.22,
                        type: types[i % types.length],
                        sizeScale: 1.05
                    });
                }, i * 1700);
                this.finaleTimers.push(t);
            }

            this.finaleTimers.push(burst1, showFooter, fadeBlack);
        }

        replayShow() {
            this._clearFinaleTimers();
            this.audio.stopMusic();
            this.countdown.stop();
            this.choreography.reset();
            this.engine.reset();
            this.ui.hideCelebration();
            this.ui.setFadeToBlack(false);

            this.state = 'OPENING';
            // Restart entire experience from the beginning and play uploaded music from the beginning
            this.audio.restartMusicFromBeginning();
            this.startSequence(true);
        }

        returnToOpening() {
            this._clearFinaleTimers();
            this.audio.stopMusic();
            this.countdown.stop();
            this.choreography.reset();
            this.engine.reset();
            this.state = 'OPENING';
            document.body.dataset.state = 'opening';
            this.ui.setPhase('STANDBY', false);
            this.ui.showOpening();
            this.ui.syncMusicUI();
        }

        captureScreenshot() {
            this.engine.captureScreenshot();
            this.ui.showToast('Saved isubo-ang-ulo-ng-kwitis-2027.png');
        }

        _clearFinaleTimers() {
            while (this.finaleTimers.length > 0) {
                clearTimeout(this.finaleTimers.pop());
            }
        }
    }

    document.addEventListener('DOMContentLoaded', () => {
        KwitisApp.app = new AppController();
    });
})(window);
