(function (global) {
    'use strict';

    const KwitisApp = (global.KwitisApp = global.KwitisApp || {});

    const THEME_UI_COLORS = {
        'crimson-imperial': { primary: '#ff2a54', title: '#ffd23f', sub: '#4fe0ff', body: '#27b7f5' },
        'blood-red':        { primary: '#dc2626', title: '#fca5a5', sub: '#ff4d6d', body: '#991b1b' },
        'pinoy-fiesta':     { primary: '#ff2a54', title: '#ffd23f', sub: '#00f5d4', body: '#00bbf9' },
        'cyber-manila':     { primary: '#ff0055', title: '#00f5d4', sub: '#9b5de5', body: '#1f1638' },
        'gold-blood':       { primary: '#b11226', title: '#ffd76a', sub: '#ff9e00', body: '#500b16' },
        'royal-gold':       { primary: '#f59e0b', title: '#fef08a', sub: '#fde047', body: '#b45309' },
        'arctic-aurora':    { primary: '#4fe0ff', title: '#ffffff', sub: '#a855f7', body: '#0284c7' },
        'ocean-cobalt':     { primary: '#3b82f6', title: '#93c5fd', sub: '#22d3ee', body: '#1d4ed8' },
        'solar-flare':      { primary: '#ff5400', title: '#ffd23f', sub: '#ff9e00', body: '#c2410c' },
        'emerald-jade':     { primary: '#10b981', title: '#a7f3d0', sub: '#ffd23f', body: '#047857' },
        'toxic-lime':       { primary: '#84cc16', title: '#d9f99d', sub: '#22d3ee', body: '#4d7c0f' },
        'sakura-rose':      { primary: '#fb7185', title: '#fbcfe8', sub: '#f472b6', body: '#e11d48' },
        'violet-storm':     { primary: '#ec4899', title: '#f472b6', sub: '#38bdf8', body: '#7e22ce' }
    };

    const PRESET_PALETTES = {
        'crimson-imperial': ['#ff2a54', '#b11226', '#ffd76a', '#fff6e9', '#ff4d6d'],
        'blood-red': ['#dc2626', '#991b1b', '#7f1d1d', '#ef4444', '#fca5a5', '#fff1f2'],
        'gold-blood': ['#ffd76a', '#ff9e00', '#b11226', '#fff6e9'],
        'royal-gold': ['#ffd76a', '#f59e0b', '#fef08a', '#ffffff', '#d97706'],
        'pinoy-fiesta': ['#ff2a54', '#ffd23f', '#00bbf9', '#00f5d4', '#fff6e9', '#f15bb5'],
        'cyber-manila': ['#ff0055', '#00f5d4', '#ffd76a', '#9b5de5', '#fff6e9'],
        'arctic-aurora': ['#4fe0ff', '#00f5d4', '#a855f7', '#ffffff', '#7dd3fc'],
        'ocean-cobalt': ['#3b82f6', '#60a5fa', '#22d3ee', '#93c5fd', '#ffffff'],
        'solar-flare': ['#ff5400', '#ff9e00', '#ffd23f', '#fff6e9', '#ff2a54'],
        'emerald-jade': ['#10b981', '#34d399', '#a7f3d0', '#ffd23f', '#ffffff'],
        'toxic-lime': ['#84cc16', '#a3e635', '#d9f99d', '#22d3ee', '#ffffff'],
        'sakura-rose': ['#fb7185', '#f472b6', '#fbcfe8', '#ffffff', '#fda4af'],
        'violet-storm': ['#a855f7', '#ec4899', '#38bdf8', '#ffffff', '#f472b6']
    };

    class Rocket {
        constructor(opts) {
            this.x = opts.x;
            this.y = opts.y;
            this.baseX = opts.x;
            this.vx = opts.vx || 0;
            this.vy = opts.vy || -620;
            this.targetY = opts.targetY;
            this.type = opts.type || 'peony';
            this.colors = opts.colors || ['#e01e37', '#ffd76a'];
            this.sizeScale = opts.sizeScale || 1;
            this.motion = opts.motion || 'straight'; // straight | spiral | corkscrew | helixA | helixB
            this.age = 0;
            this.phase = opts.phase || 0;
            this.exploded = false;
            this.trail = [];
            this.onExplode = opts.onExplode || null;
        }

        update(dt, engine) {
            if (this.exploded) return;
            this.age += dt;

            this.trail.push({ x: this.x, y: this.y });
            if (this.trail.length > 14) {
                this.trail.shift();
            }

            if (this.motion === 'spiral') {
                const spin = this.age * 16;
                this.x += (this.vx + Math.cos(spin) * 95) * dt;
                this.y += this.vy * dt;
                this.vy += 170 * dt;
                if (Math.random() < 0.85) {
                    engine.spawnTrailSpark(this.x, this.y, this.colors[0], 2.2);
                }
            } else if (this.motion === 'corkscrew') {
                const twist = this.age * 22;
                this.x += (this.vx + Math.sin(twist) * 145) * dt;
                this.y += this.vy * dt;
                this.vy += 165 * dt;
                if (Math.random() < 0.9) {
                    engine.spawnTrailSpark(this.x, this.y, '#ffd76a', 2.0);
                }
            } else if (this.motion === 'helixA' || this.motion === 'helixB') {
                const dir = this.motion === 'helixA' ? 1 : -1;
                const angle = this.age * 14 + this.phase;
                const envelope = Math.max(0.15, 1 - this.age * 0.65);
                this.baseX += this.vx * dt;
                this.x = this.baseX + Math.sin(angle) * 34 * dir * envelope;
                this.y += this.vy * dt;
                this.vy += 160 * dt;
                engine.spawnTrailSpark(this.x, this.y, dir > 0 ? '#e01e37' : '#ffd76a', 2.1);
            } else if (this.motion === 'kwitis') {
                // Fast slight bamboo-stick wobble as it shoots up
                this.x += (this.vx + Math.sin(this.age * 28 + this.phase) * 38) * dt;
                this.y += this.vy * dt;
                this.vy += 150 * dt;
                engine.spawnTrailSpark(this.x, this.y, '#ffd76a', 2.4);
                if (Math.random() < 0.6) {
                    engine.spawnTrailSpark(this.x, this.y, '#fff6e9', 1.6);
                }
            } else {
                this.x += this.vx * dt;
                this.y += this.vy * dt;
                this.vy += 180 * dt;
                if (Math.random() < 0.7) {
                    engine.spawnTrailSpark(this.x, this.y, '#ffd76a', 1.8);
                }
            }

            if (this.y <= this.targetY || this.vy >= -35) {
                this.exploded = true;
                if (this.onExplode) {
                    this.onExplode(this);
                }
            }
        }

        draw(ctx, glowEnabled) {
            if (this.exploded) return;
            ctx.save();
            if (this.trail.length > 1) {
                ctx.beginPath();
                ctx.moveTo(this.trail[0].x, this.trail[0].y);
                for (let i = 1; i < this.trail.length; i++) {
                    ctx.lineTo(this.trail[i].x, this.trail[i].y);
                }
                ctx.lineTo(this.x, this.y);
                ctx.strokeStyle = this.colors[0] || '#ffd76a';
                ctx.lineWidth = 2.4;
                ctx.globalAlpha = 0.85;
                ctx.stroke();
            }

            if (glowEnabled) {
                ctx.globalAlpha = 0.3;
                ctx.fillStyle = this.colors[0] || '#ffd76a';
                ctx.beginPath();
                ctx.arc(this.x, this.y, 7.5, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.globalAlpha = 1;
            ctx.fillStyle = '#fff6e9';
            ctx.beginPath();
            ctx.arc(this.x, this.y, 3.0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    class FireworksEngine {
        constructor(canvas, audioManager) {
            this.canvas = canvas;
            this.ctx = canvas.getContext('2d', { alpha: false });
            this.audio = audioManager;

            this.width = window.innerWidth;
            this.height = window.innerHeight;
            this.isMobile = this.width <= 768;
            this.dpr = Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.25 : 1.5);
            this.bgGradient = null;

            this.pool = new KwitisApp.ParticlePool(this.isMobile ? 850 : 1200);
            this.rockets = [];
            this.fountains = [];
            this.stars = [];
            this.embers = [];
            this.shootingStar = null;
            this.words = [];

            this.config = {
                preset: 'crimson-imperial',
                featuredType: 'balanced',
                explosionSize: 1.0,
                launchPower: 1.0,
                shakeIntensity: 0.4,
                particleDensity: 0.9,
                trailFade: 0.14,
                glowEnabled: true,
                finaleMessage: 'HAPPY NEW YEAR 2027',
                nickname: ''
            };

            this.shakeAmount = 0;
            this.flashEl = document.getElementById('flash-overlay');

            // Sky Finale Text State
            this.skyTextActive = false;
            this.skyTextAlpha = 0;
            this.skyTextScale = 0.86;
            this.skyTextTimer = 0;

            this.resize();
            this._initStars();
            this._initEmbers();
        }

        _initEmbers() {
            const count = this.isMobile ? 16 : 26;
            this.embers = [];
            for (let i = 0; i < count; i++) {
                this.embers.push({
                    x: Math.random() * this.width,
                    y: Math.random() * this.height,
                    vy: -(18 + Math.random() * 28),
                    vx: (Math.random() - 0.5) * 14,
                    r: 1.0 + Math.random() * 1.6,
                    phase: Math.random() * Math.PI * 2
                });
            }
        }

        resize() {
            this.width = window.innerWidth;
            this.height = window.innerHeight;
            this.isMobile = this.width <= 768;
            this.dpr = Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.25 : 1.5);

            this.canvas.width = Math.floor(this.width * this.dpr);
            this.canvas.height = Math.floor(this.height * this.dpr);
            this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

            const g = this.ctx.createLinearGradient(0, 0, this.width, this.height);
            g.addColorStop(0, '#07070c');
            g.addColorStop(0.5, '#12060b');
            g.addColorStop(1, '#09070e');
            this.bgGradient = g;

            this._initStars();
            this._initEmbers();
        }

        _initEmbers() {
            const count = this.isMobile ? 16 : 26;
            this.embers = [];
            for (let i = 0; i < count; i++) {
                this.embers.push({
                    x: Math.random() * this.width,
                    y: Math.random() * this.height,
                    vy: -(18 + Math.random() * 28),
                    vx: (Math.random() - 0.5) * 14,
                    r: 1.0 + Math.random() * 1.6,
                    phase: Math.random() * Math.PI * 2
                });
            }
        }

        _initStars() {
            const count = Math.min(130, Math.floor((this.width * this.height) / 11000));
            this.stars = [];
            for (let i = 0; i < count; i++) {
                this.stars.push({
                    x: Math.random() * this.width,
                    y: Math.random() * this.height * 0.78,
                    r: 0.6 + Math.random() * 1.4,
                    phase: Math.random() * Math.PI * 2,
                    speed: 0.8 + Math.random() * 2.0
                });
            }
        }

        setConfig(partial) {
            Object.assign(this.config, partial);
            if (partial.preset) {
                const ui = THEME_UI_COLORS[this.config.preset] || THEME_UI_COLORS['crimson-imperial'];
                const rootStyle = document.documentElement.style;
                rootStyle.setProperty('--accent', ui.primary);
                rootStyle.setProperty('--theme-primary', ui.primary);
                rootStyle.setProperty('--theme-title', ui.title);
                rootStyle.setProperty('--theme-sub', ui.sub);
                rootStyle.setProperty('--theme-body', ui.body);
            }
        }

        getPalette() {
            return PRESET_PALETTES[this.config.preset] || PRESET_PALETTES['crimson-imperial'];
        }

        reset() {
            this.pool.clear();
            this.rockets = [];
            this.fountains = [];
            this.words = [];
            this.shakeAmount = 0;
            this.skyTextActive = false;
            this.skyTextAlpha = 0;
            this.skyTextScale = 0.86;
            this.skyTextTimer = 0;
            this._clearSkyImmediate();
        }

        _clearSkyImmediate() {
            this.ctx.fillStyle = this.bgGradient || '#07070c';
            this.ctx.fillRect(0, 0, this.width, this.height);
        }

        showSkyText() {
            this.skyTextActive = true;
            this.skyTextAlpha = 0;
            this.skyTextScale = 0.85;
            this.skyTextTimer = 0;
        }

        spawnTrailSpark(x, y, color, size = 2.0) {
            this.pool.spawn({
                x,
                y,
                vx: (Math.random() - 0.5) * 35,
                vy: 25 + Math.random() * 45,
                gravity: 90,
                drag: 0.94,
                maxLife: 0.28 + Math.random() * 0.22,
                size,
                color,
                maxTrail: 3
            });
        }

        triggerFlash(strength = 0.35) {
            if (!this.flashEl) return;
            this.flashEl.style.opacity = String(Math.min(0.65, strength));
            setTimeout(() => {
                if (this.flashEl) this.flashEl.style.opacity = '0';
            }, 90);
        }

        addShake(amount) {
            this.shakeAmount = Math.min(24, this.shakeAmount + amount * this.config.shakeIntensity);
        }

        launchRocket(opts = {}) {
            const xRatio = opts.xRatio !== undefined ? opts.xRatio : 0.2 + Math.random() * 0.6;
            const yRatio = opts.yRatio !== undefined ? opts.yRatio : 0.22 + Math.random() * 0.26;
            const startX = this.width * xRatio;
            const startY = this.height + 10;
            const targetY = this.height * yRatio;

            const type = opts.type || (this.config.featuredType !== 'balanced' ? this.config.featuredType : 'peony');
            const palette = this.getPalette();
            const useTheme = this.config.preset !== 'crimson-imperial' || !opts.colors;
            const c1 = palette[Math.floor(Math.random() * palette.length)];
            const c2 = palette[Math.floor(Math.random() * palette.length)];
            const colors = useTheme ? [c1, c2] : opts.colors;

            const distance = startY - targetY;
            const baseVel = -Math.sqrt(2 * 180 * distance + 16000) * this.config.launchPower;
            const pan = xRatio * 2 - 1;

            if (type === 'kwitis' || opts.kwitis) {
                this.audio.playKwitis(pan, 0.6);
            } else if (opts.whistle) {
                this.audio.playWhistle(pan, 0.58);
            } else {
                this.audio.playLaunch(pan);
            }

            if (type === 'double-helix') {
                const vx = ((opts.vx || 0) + (Math.random() - 0.5) * 30);
                ['helixA', 'helixB'].forEach((motion) => {
                    this.rockets.push(new Rocket({
                        x: startX,
                        y: startY,
                        vx,
                        vy: baseVel,
                        targetY,
                        type: motion === 'helixA' ? 'chrysanthemum' : 'ring',
                        colors,
                        motion,
                        sizeScale: opts.sizeScale || 1.0,
                        onExplode: (r) => this.explode(r.x, r.y, r.type, r.colors, r.sizeScale)
                    }));
                });
                return;
            }

            if (type === 'fountain') {
                this.spawnFountain(startX, this.height - 8, opts.duration || 1.8, palette);
                return;
            }

            if (type === 'comet-rain') {
                this.spawnCometRain(palette);
                return;
            }

            const motion = opts.motion || (type === 'kwitis' ? 'kwitis' : type === 'spiral' ? 'spiral' : type === 'corkscrew' ? 'corkscrew' : 'straight');

            this.rockets.push(new Rocket({
                x: startX,
                y: startY,
                vx: opts.vx !== undefined ? opts.vx : (Math.random() - 0.5) * 45,
                vy: baseVel,
                targetY,
                type,
                colors,
                motion,
                sizeScale: opts.sizeScale || 1.0,
                onExplode: (r) => this.explode(r.x, r.y, r.type, r.colors, r.sizeScale)
            }));
        }

        spawnFountain(x, y, duration = 1.8, colors = ['#ffd76a', '#e01e37']) {
            this.fountains.push({ x, y, life: 0, duration, colors });
            this.audio.playLaunch((x / this.width) * 2 - 1);
        }

        spawnCometRain(colors = ['#ffd76a', '#fff6e9', '#e01e37']) {
            const count = Math.round(14 * this.config.particleDensity);
            for (let i = 0; i < count; i++) {
                const x = this.width * (0.08 + Math.random() * 0.84);
                const y = -15 - Math.random() * 80;
                this.pool.spawn({
                    x,
                    y,
                    vx: (Math.random() - 0.5) * 110,
                    vy: 230 + Math.random() * 190,
                    gravity: 95,
                    drag: 0.994,
                    maxLife: 1.45 + Math.random() * 0.7,
                    size: 2.8 + Math.random() * 1.4,
                    color: colors[i % colors.length],
                    maxTrail: 14,
                    twinkle: true
                });
            }
            this.audio.playSparkle(5, 0, 0.08);
        }

        explode(x, y, type = 'peony', colors = ['#e01e37', '#ffd76a'], sizeScale = 1.0) {
            const scale = sizeScale * this.config.explosionSize;
            const mobileFactor = this.isMobile ? 0.48 : 0.78;
            const density = this.config.particleDensity * mobileFactor;
            const pan = (x / this.width) * 2 - 1;

            if (type === 'kwitis') {
                this.audio.playKwitisBang(pan);
                this.addShake(4.2 * scale);
                this.triggerFlash(0.28);
                const count = Math.round(52 * density);
                for (let i = 0; i < count; i++) {
                    const angle = Math.random() * Math.PI * 2;
                    const speed = (140 + Math.random() * 240) * scale;
                    this.pool.spawn({
                        x,
                        y,
                        vx: Math.cos(angle) * speed,
                        vy: Math.sin(angle) * speed,
                        gravity: 165,
                        drag: 0.968,
                        maxLife: 0.75 + Math.random() * 0.35,
                        size: 2.6,
                        color: i % 2 === 0 ? '#fff6e9' : colors[i % colors.length],
                        maxTrail: 7,
                        twinkle: true
                    });
                }
                return;
            }

            if (type === 'finale-storm') {
                this.audio.playFinale(pan);
                this.addShake(11 * scale);
                this.triggerFlash(0.42);
            } else {
                this.audio.playExplosion(scale, pan);
                this.addShake(5.5 * scale);
                this.triggerFlash(0.24);
            }

            if (Math.random() < 0.42 && this.words.length < 3) {
                const popWords = ['BOOM!', 'PAK!', 'KABLAM!', 'PASABOG!', 'ANG LAKAS!', 'SHEESH!', 'WOW!'];
                this.words.push({
                    x: Math.max(70, Math.min(this.width - 70, x + (Math.random() - 0.5) * 60)),
                    y: Math.max(70, y + (Math.random() - 0.5) * 40),
                    text: popWords[Math.floor(Math.random() * popWords.length)],
                    life: 0.72,
                    angle: (Math.random() - 0.5) * 0.45
                });
            }

            // Subtle smoke puff (skipped on mobile to save fill-rate)
            if (!this.isMobile) {
                for (let s = 0; s < 2; s++) {
                    this.pool.spawn({
                        x: x + (Math.random() - 0.5) * 18,
                        y: y + (Math.random() - 0.5) * 18,
                        vx: (Math.random() - 0.5) * 25,
                        vy: -12 - Math.random() * 20,
                        gravity: -8,
                        drag: 0.96,
                        maxLife: 0.85,
                        size: 9 * scale,
                        color: '#2a1218',
                        maxTrail: 0,
                        isSmoke: true
                    });
                }
            }

            if (type === 'heart') {
                const count = Math.round(85 * density);
                for (let i = 0; i < count; i++) {
                    const t = (i / count) * Math.PI * 2;
                    const hx = 16 * Math.pow(Math.sin(t), 3);
                    const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
                    const speed = (13.5 + Math.random() * 1.8) * scale;
                    this.pool.spawn({
                        x,
                        y,
                        vx: hx * speed,
                        vy: hy * speed,
                        gravity: 75,
                        drag: 0.965,
                        maxLife: 1.55 + Math.random() * 0.35,
                        size: 2.7,
                        color: colors[i % colors.length],
                        maxTrail: 8,
                        twinkle: true
                    });
                }
                return;
            }

            if (type === 'ring') {
                const count = Math.round(72 * density);
                for (let i = 0; i < count; i++) {
                    const angle = (i / count) * Math.PI * 2;
                    const speed = (250 + Math.random() * 14) * scale;
                    this.pool.spawn({
                        x,
                        y,
                        vx: Math.cos(angle) * speed,
                        vy: Math.sin(angle) * speed,
                        gravity: 110,
                        drag: 0.975,
                        maxLife: 1.3 + Math.random() * 0.25,
                        size: 2.6,
                        color: colors[i % colors.length],
                        maxTrail: 9
                    });
                }
                return;
            }

            if (type === 'orbit') {
                const count = Math.round(64 * density);
                for (let i = 0; i < count; i++) {
                    const angle = (i / count) * Math.PI * 2;
                    this.pool.spawn({
                        x,
                        y,
                        gravity: 120,
                        drag: 0.978,
                        maxLife: 1.65,
                        size: 2.8,
                        color: colors[i % colors.length],
                        maxTrail: 10,
                        orbitMode: true,
                        orbitAngle: angle,
                        orbitRadius: 10 + (i % 3) * 12,
                        orbitAngularVel: (i % 2 === 0 ? 1 : -1) * 7.5,
                        orbitExpandRate: 185 * scale,
                        orbitDuration: 0.55
                    });
                }
                return;
            }

            if (type === 'willow') {
                const count = Math.round(95 * density);
                for (let i = 0; i < count; i++) {
                    const angle = Math.random() * Math.PI * 2;
                    const speed = (90 + Math.random() * 210) * scale;
                    this.pool.spawn({
                        x,
                        y,
                        vx: Math.cos(angle) * speed,
                        vy: Math.sin(angle) * speed,
                        gravity: 235,
                        drag: 0.968,
                        maxLife: 2.1 + Math.random() * 0.65,
                        size: 2.2,
                        color: i % 4 === 0 ? '#fff6e9' : colors[i % colors.length],
                        maxTrail: 14,
                        twinkle: true
                    });
                }
                return;
            }

            if (type === 'chrysanthemum' || type === 'finale-storm') {
                const count = Math.round((type === 'finale-storm' ? 140 : 105) * density);
                for (let i = 0; i < count; i++) {
                    const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
                    const speed = (140 + Math.random() * 260) * scale;
                    this.pool.spawn({
                        x,
                        y,
                        vx: Math.cos(angle) * speed,
                        vy: Math.sin(angle) * speed,
                        gravity: 145,
                        drag: 0.978,
                        maxLife: 1.55 + Math.random() * 0.5,
                        size: 2.6,
                        color: colors[i % colors.length],
                        maxTrail: 12,
                        twinkle: i % 3 === 0
                    });
                }
                return;
            }

            // Default: Peony / Spiral / Corkscrew burst
            const count = Math.round(85 * density);
            for (let i = 0; i < count; i++) {
                const angle = Math.random() * Math.PI * 2;
                const speed = (95 + Math.random() * 235) * scale;
                this.pool.spawn({
                    x,
                    y,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed,
                    gravity: 155,
                    drag: 0.976,
                    maxLife: 1.25 + Math.random() * 0.45,
                    size: 2.4 + Math.random() * 1.1,
                    color: colors[i % colors.length],
                    maxTrail: 7,
                    twinkle: Math.random() < 0.35
                });
            }
        }

        update(dt, timeSec) {
            // Decay screen shake
            this.shakeAmount *= Math.pow(0.04, dt);
            if (this.shakeAmount < 0.15) this.shakeAmount = 0;

            // Update ambient floating embers
            for (let i = 0; i < this.embers.length; i++) {
                const em = this.embers[i];
                em.x += (em.vx + Math.sin(timeSec * 1.4 + em.phase) * 8) * dt;
                em.y += em.vy * dt;
                if (em.y < -10) {
                    em.y = this.height + 10;
                    em.x = Math.random() * this.width;
                }
            }

            // Occasional shooting star
            if (!this.shootingStar && Math.random() < dt * 0.22) {
                this.shootingStar = {
                    x: Math.random() * this.width * 0.7,
                    y: Math.random() * this.height * 0.28,
                    vx: 420 + Math.random() * 220,
                    vy: 140 + Math.random() * 90,
                    life: 0.55
                };
            }
            if (this.shootingStar) {
                const ss = this.shootingStar;
                ss.x += ss.vx * dt;
                ss.y += ss.vy * dt;
                ss.life -= dt;
                if (ss.life <= 0) this.shootingStar = null;
            }

            // Update rockets
            for (let i = this.rockets.length - 1; i >= 0; i--) {
                this.rockets[i].update(dt, this);
                if (this.rockets[i].exploded) {
                    this.rockets.splice(i, 1);
                }
            }

            // Update fountains
            for (let i = this.fountains.length - 1; i >= 0; i--) {
                const f = this.fountains[i];
                f.life += dt;
                const sparks = Math.max(2, Math.round(4 * this.config.particleDensity));
                for (let s = 0; s < sparks; s++) {
                    this.pool.spawn({
                        x: f.x + (Math.random() - 0.5) * 10,
                        y: f.y,
                        vx: (Math.random() - 0.5) * 110,
                        vy: -(320 + Math.random() * 240) * this.config.launchPower,
                        gravity: 270,
                        drag: 0.985,
                        maxLife: 0.95 + Math.random() * 0.45,
                        size: 2.4,
                        color: f.colors[Math.floor(Math.random() * f.colors.length)],
                        maxTrail: 6,
                        twinkle: true
                    });
                }
                if (f.life >= f.duration) {
                    this.fountains.splice(i, 1);
                }
            }

            this.pool.updateAll(dt);

            for (let i = this.words.length - 1; i >= 0; i--) {
                this.words[i].life -= dt;
                if (this.words[i].life <= 0) {
                    this.words.splice(i, 1);
                }
            }

            // Update Sky Finale Text
            if (this.skyTextActive) {
                this.skyTextTimer += dt;
                this.skyTextAlpha = Math.min(1, this.skyTextAlpha + dt * 0.85);
                this.skyTextScale += (1 - this.skyTextScale) * Math.min(1, dt * 2.8);

                // Celebratory sparks around the sky text
                if (Math.random() < 0.45) {
                    const cx = this.width * 0.5 + (Math.random() - 0.5) * Math.min(this.width * 0.72, 680);
                    const cy = this.height * 0.42 + (Math.random() - 0.5) * 110;
                    this.pool.spawn({
                        x: cx,
                        y: cy,
                        vx: (Math.random() - 0.5) * 65,
                        vy: (Math.random() - 0.5) * 55,
                        gravity: 40,
                        drag: 0.96,
                        maxLife: 0.75 + Math.random() * 0.4,
                        size: 2.1,
                        color: Math.random() < 0.6 ? '#ffd76a' : '#fff6e9',
                        maxTrail: 4,
                        twinkle: true
                    });
                }
            }

            this.render(timeSec);
        }

        render(timeSec) {
            const ctx = this.ctx;
            ctx.save();

            // Trail fade backdrop using cached gradient
            ctx.globalAlpha = this.config.trailFade;
            ctx.fillStyle = this.bgGradient || '#07070c';
            ctx.fillRect(0, 0, this.width, this.height);
            ctx.globalAlpha = 1;

            // Screen shake transform
            if (this.shakeAmount > 0) {
                const dx = (Math.random() - 0.5) * this.shakeAmount * 2;
                const dy = (Math.random() - 0.5) * this.shakeAmount * 2;
                ctx.translate(dx, dy);
            }

            // Twinkling atmospheric stars
            for (let i = 0; i < this.stars.length; i++) {
                const st = this.stars[i];
                const alpha = 0.2 + 0.45 * (0.5 + 0.5 * Math.sin(timeSec * st.speed + st.phase));
                ctx.fillStyle = `rgba(255, 246, 233, ${alpha.toFixed(2)})`;
                ctx.beginPath();
                ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
                ctx.fill();
            }

            // Ambient rising embers in theme color
            const ui = THEME_UI_COLORS[this.config.preset] || THEME_UI_COLORS['crimson-imperial'];
            ctx.save();
            ctx.fillStyle = ui.title;
            for (let i = 0; i < this.embers.length; i++) {
                const em = this.embers[i];
                ctx.globalAlpha = 0.16 + 0.2 * (0.5 + 0.5 * Math.sin(timeSec * 2.5 + em.phase));
                ctx.beginPath();
                ctx.arc(em.x, em.y, em.r, 0, Math.PI * 2);
                ctx.fill();
            }
            if (this.shootingStar) {
                const ss = this.shootingStar;
                ctx.globalAlpha = Math.min(1, ss.life * 2);
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(ss.x, ss.y);
                ctx.lineTo(ss.x - ss.vx * 0.08, ss.y - ss.vy * 0.08);
                ctx.stroke();
            }
            ctx.restore();

            // Additive glow blending for fireworks
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            for (let i = 0; i < this.rockets.length; i++) {
                this.rockets[i].draw(ctx, this.config.glowEnabled);
            }
            this.pool.drawAll(ctx, this.config.glowEnabled);
            ctx.restore();

            if (this.words.length > 0) {
                this._drawWords(ctx);
            }

            // Sky Grand Finale Typography
            if (this.skyTextActive && this.skyTextAlpha > 0.01) {
                this._drawSkyText(ctx);
            }

            ctx.restore();
        }

        _drawWords(ctx) {
            ctx.save();
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.lineJoin = 'round';
            const baseSize = this.isMobile ? 22 : 28;
            ctx.font = `400 ${baseSize}px "Russo One", "Chakra Petch", sans-serif`;

            for (let i = 0; i < this.words.length; i++) {
                const w = this.words[i];
                const pop = Math.min(1, (0.72 - w.life) * 7);
                const s = 0.45 + 0.55 * pop;
                ctx.save();
                ctx.translate(w.x, w.y);
                ctx.rotate(w.angle);
                ctx.scale(s, s);
                ctx.globalAlpha = Math.min(1, w.life * 4);
                ctx.lineWidth = 5;
                ctx.strokeStyle = '#07070c';
                ctx.strokeText(w.text, 0, 0);
                ctx.fillStyle = (THEME_UI_COLORS[this.config.preset] || THEME_UI_COLORS['crimson-imperial']).title;
                ctx.fillText(w.text, 0, 0);
                ctx.restore();
            }
            ctx.restore();
        }

        _drawSkyText(ctx) {
            const msg = (this.config.finaleMessage || 'HAPPY NEW YEAR 2027').trim() || 'HAPPY NEW YEAR 2027';
            const nick = (this.config.nickname || '').trim();
            const maxWidth = this.width * 0.86;
            let fontSize = Math.max(24, Math.min(72, Math.floor(this.width * 0.08)));

            ctx.save();
            ctx.translate(this.width * 0.5, this.height * 0.41);
            ctx.scale(this.skyTextScale, this.skyTextScale);
            ctx.globalAlpha = this.skyTextAlpha;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            ctx.font = `400 ${fontSize}px "Russo One", "Chakra Petch", system-ui, sans-serif`;

            // Wrap into up to 2 lines on narrow screens if single line exceeds maxWidth
            let lines = [msg];
            if (ctx.measureText(msg).width > maxWidth && msg.includes(' ')) {
                const words = msg.split(/\s+/);
                const mid = Math.ceil(words.length / 2);
                lines = [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
            }

            // Shrink fontSize until the widest line fits inside maxWidth
            while (fontSize > 18) {
                ctx.font = `400 ${fontSize}px "Russo One", "Chakra Petch", system-ui, sans-serif`;
                const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
                if (widest <= maxWidth) break;
                fontSize -= 2;
            }

            const lineHeight = fontSize * 1.12;
            const totalTextH = lineHeight * lines.length;
            const startY = -totalTextH / 2 + lineHeight / 2;

            const ui = THEME_UI_COLORS[this.config.preset] || THEME_UI_COLORS['crimson-imperial'];
            ctx.shadowColor = ui.primary;
            ctx.shadowBlur = this.isMobile ? 18 : 28;

            const textGrad = ctx.createLinearGradient(0, -totalTextH * 0.5, 0, totalTextH * 0.5);
            textGrad.addColorStop(0, '#ffffff');
            textGrad.addColorStop(0.5, ui.title);
            textGrad.addColorStop(1, ui.primary);
            ctx.fillStyle = textGrad;

            for (let i = 0; i < lines.length; i++) {
                ctx.fillText(lines[i], 0, startY + i * lineHeight);
            }

            // Responsive subtitle
            const subText = nick ? `MULA KAY ${nick.toUpperCase()}  •  2027` : 'ISUBO ANG ULO NG KWITIS  •  2027';
            let subSize = Math.max(11, Math.min(20, Math.floor(fontSize * 0.3)));
            while (subSize > 9) {
                ctx.font = `700 ${subSize}px "Chakra Petch", system-ui, sans-serif`;
                if (ctx.measureText(subText).width <= maxWidth) break;
                subSize -= 1;
            }

            ctx.shadowColor = ui.primary;
            ctx.shadowBlur = 10;
            ctx.fillStyle = ui.sub;
            ctx.fillText(subText, 0, totalTextH * 0.5 + subSize * 1.35);
            ctx.restore();
        }

        captureScreenshot() {
            const link = document.createElement('a');
            link.download = 'isubo-ang-ulo-ng-kwitis-2027.png';
            link.href = this.canvas.toDataURL('image/png');
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    }

    KwitisApp.FireworksEngine = FireworksEngine;
})(window);
