(function (global) {
    'use strict';

    const KwitisApp = (global.KwitisApp = global.KwitisApp || {});

    class ChoreographyController {
        constructor(engine) {
            this.engine = engine;
            this.duration = 10.0;
            this.elapsed = 0;
            this.running = false;
            this.cues = [];
            this.onComplete = null;
        }

        _buildCues() {
            const featured = this.engine.config.featuredType;
            const pickType = (defaultType) => (featured && featured !== 'balanced' ? featured : defaultType);

            return [
                // 0-1s: First dramatic crimson rocket launch + opening Kwitis volley
                { time: 0.05, fired: false, fn: () => this.engine.launchRocket({ xRatio: 0.5, yRatio: 0.25, type: 'chrysanthemum', colors: ['#e01e37', '#ffd76a'], sizeScale: 1.25, whistle: true }) },
                { time: 0.45, fired: false, fn: () => this.engine.launchRocket({ xRatio: 0.28, yRatio: 0.22, type: 'kwitis', sizeScale: 1.05 }) },
                { time: 0.72, fired: false, fn: () => this.engine.launchRocket({ xRatio: 0.72, yRatio: 0.22, type: 'kwitis', sizeScale: 1.05 }) },

                // 1-2s: Spiral Rocket and Corkscrew effects
                { time: 1.05, fired: false, fn: () => this.engine.launchRocket({ xRatio: 0.3, yRatio: 0.28, type: 'spiral', motion: 'spiral', colors: ['#ffd76a', '#e01e37'], sizeScale: 1.05 }) },
                { time: 1.45, fired: false, fn: () => this.engine.launchRocket({ xRatio: 0.7, yRatio: 0.26, type: 'corkscrew', motion: 'corkscrew', colors: ['#e01e37', '#fff6e9'], sizeScale: 1.05, whistle: true }) },

                // 2-3s: Gold and crimson Peony explosions
                { time: 2.1, fired: false, fn: () => this.engine.launchRocket({ xRatio: 0.24, yRatio: 0.32, type: pickType('peony'), colors: ['#ffd76a', '#d4af37'], sizeScale: 1.1 }) },
                { time: 2.35, fired: false, fn: () => this.engine.launchRocket({ xRatio: 0.76, yRatio: 0.32, type: pickType('peony'), colors: ['#e01e37', '#b11226'], sizeScale: 1.1 }) },
                { time: 2.65, fired: false, fn: () => {
                    this.engine.launchRocket({ xRatio: 0.5, yRatio: 0.22, type: 'peony', colors: ['#ffd76a', '#e01e37', '#fff6e9'], sizeScale: 1.2 });
                    this.engine.launchRocket({ xRatio: 0.36, yRatio: 0.26, type: 'kwitis', sizeScale: 1.0 });
                    this.engine.launchRocket({ xRatio: 0.64, yRatio: 0.26, type: 'kwitis', sizeScale: 1.0 });
                }},

                // 3-4s: Double Helix and Ring Explosion
                { time: 3.1, fired: false, fn: () => this.engine.launchRocket({ xRatio: 0.38, yRatio: 0.25, type: 'double-helix', colors: ['#e01e37', '#ffd76a'], sizeScale: 1.15 }) },
                { time: 3.55, fired: false, fn: () => this.engine.launchRocket({ xRatio: 0.68, yRatio: 0.28, type: 'ring', colors: ['#ffd76a', '#fff6e9', '#e01e37'], sizeScale: 1.15 }) },

                // 4-5s: Heart Explosion
                { time: 4.1, fired: false, fn: () => this.engine.launchRocket({ xRatio: 0.5, yRatio: 0.28, type: 'heart', colors: ['#e01e37', '#ffd76a'], sizeScale: 1.25, whistle: true }) },
                { time: 4.55, fired: false, fn: () => this.engine.launchRocket({ xRatio: 0.22, yRatio: 0.36, type: pickType('ring'), colors: ['#ffd76a', '#e01e37'], sizeScale: 0.95 }) },
                { time: 4.65, fired: false, fn: () => this.engine.launchRocket({ xRatio: 0.78, yRatio: 0.36, type: pickType('ring'), colors: ['#ffd76a', '#e01e37'], sizeScale: 0.95 }) },

                // 5-6s: Comet Rain and Willow effects
                { time: 5.05, fired: false, fn: () => this.engine.spawnCometRain(this.engine.getPalette()) },
                { time: 5.3, fired: false, fn: () => this.engine.launchRocket({ xRatio: 0.35, yRatio: 0.24, type: 'willow', colors: ['#ffd76a', '#fff6e9'], sizeScale: 1.2 }) },
                { time: 5.55, fired: false, fn: () => this.engine.launchRocket({ xRatio: 0.65, yRatio: 0.24, type: 'willow', colors: ['#ffd76a', '#d4af37'], sizeScale: 1.2 }) },

                // 6-7s: Multiple synchronized Chrysanthemum explosions
                { time: 6.05, fired: false, fn: () => {
                    this.engine.launchRocket({ xRatio: 0.2, yRatio: 0.3, type: 'chrysanthemum', colors: ['#e01e37', '#ffd76a'], sizeScale: 1.1 });
                    this.engine.launchRocket({ xRatio: 0.5, yRatio: 0.22, type: 'chrysanthemum', colors: ['#ffd76a', '#fff6e9'], sizeScale: 1.25 });
                    this.engine.launchRocket({ xRatio: 0.8, yRatio: 0.3, type: 'chrysanthemum', colors: ['#e01e37', '#ff4d6d'], sizeScale: 1.1 });
                }},

                // 7-8s: Large colorful multi-layer explosions (Orbit Burst + Fountain)
                { time: 7.05, fired: false, fn: () => {
                    this.engine.launchRocket({ xRatio: 0.32, yRatio: 0.25, type: 'orbit', colors: ['#ffd76a', '#e01e37', '#00f5d4'], sizeScale: 1.2 });
                    this.engine.launchRocket({ xRatio: 0.68, yRatio: 0.25, type: 'orbit', colors: ['#ff4d6d', '#ffd76a', '#fff6e9'], sizeScale: 1.2 });
                    this.engine.spawnFountain(this.engine.width * 0.2, this.engine.height - 8, 1.8, this.engine.getPalette());
                    this.engine.spawnFountain(this.engine.width * 0.8, this.engine.height - 8, 1.8, this.engine.getPalette());
                }},

                // 8-9s: Finale Storm begins
                { time: 8.05, fired: false, fn: () => {
                    this.engine.launchRocket({ xRatio: 0.25, yRatio: 0.24, type: 'finale-storm', colors: ['#e01e37', '#ffd76a', '#fff6e9'], sizeScale: 1.25, whistle: true });
                    this.engine.launchRocket({ xRatio: 0.5, yRatio: 0.2, type: 'spiral', motion: 'spiral', colors: ['#ffd76a', '#e01e37'], sizeScale: 1.2 });
                    this.engine.launchRocket({ xRatio: 0.75, yRatio: 0.24, type: 'finale-storm', colors: ['#ffd76a', '#e01e37', '#fff6e9'], sizeScale: 1.25 });
                }},
                { time: 8.55, fired: false, fn: () => {
                    this.engine.launchRocket({ xRatio: 0.38, yRatio: 0.28, type: 'corkscrew', motion: 'corkscrew', colors: ['#e01e37', '#ffd76a'], sizeScale: 1.15 });
                    this.engine.launchRocket({ xRatio: 0.62, yRatio: 0.28, type: 'heart', colors: ['#e01e37', '#ffd76a'], sizeScale: 1.15 });
                    this.engine.launchRocket({ xRatio: 0.16, yRatio: 0.2, type: 'kwitis', sizeScale: 1.1 });
                    this.engine.launchRocket({ xRatio: 0.84, yRatio: 0.2, type: 'kwitis', sizeScale: 1.1 });
                }},

                // 9-10s: Massive grand finale with overlapping bursts
                { time: 9.0, fired: false, fn: () => {
                    this.engine.launchRocket({ xRatio: 0.18, yRatio: 0.28, type: 'finale-storm', colors: ['#ffd76a', '#e01e37', '#fff6e9'], sizeScale: 1.3 });
                    this.engine.launchRocket({ xRatio: 0.4, yRatio: 0.2, type: 'finale-storm', colors: ['#e01e37', '#ffd76a', '#fff6e9'], sizeScale: 1.35, whistle: true });
                    this.engine.launchRocket({ xRatio: 0.6, yRatio: 0.2, type: 'finale-storm', colors: ['#ffd76a', '#e01e37', '#fff6e9'], sizeScale: 1.35 });
                    this.engine.launchRocket({ xRatio: 0.82, yRatio: 0.28, type: 'finale-storm', colors: ['#e01e37', '#ffd76a', '#fff6e9'], sizeScale: 1.3 });
                }},
                { time: 9.35, fired: false, fn: () => {
                    this.engine.explode(this.engine.width * 0.5, this.engine.height * 0.26, 'finale-storm', this.engine.getPalette(), 1.45);
                }}
            ];
        }

        start(onComplete) {
            this.reset();
            this.cues = this._buildCues();
            this.onComplete = onComplete;
            this.running = true;
            this.elapsed = 0;
        }

        reset() {
            this.running = false;
            this.elapsed = 0;
            this.cues = [];
            this.onComplete = null;
        }

        update(dt) {
            if (!this.running) return 0;

            this.elapsed += dt;
            for (let i = 0; i < this.cues.length; i++) {
                const cue = this.cues[i];
                if (!cue.fired && this.elapsed >= cue.time) {
                    cue.fired = true;
                    cue.fn();
                }
            }

            const remaining = Math.max(0, this.duration - this.elapsed);
            if (this.elapsed >= this.duration) {
                this.running = false;
                const cb = this.onComplete;
                this.onComplete = null;
                if (cb) cb();
            }
            return remaining;
        }
    }

    KwitisApp.ChoreographyController = ChoreographyController;
})(window);
