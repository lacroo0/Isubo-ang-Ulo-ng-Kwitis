(function (global) {
    'use strict';

    const KwitisApp = (global.KwitisApp = global.KwitisApp || {});

    class Particle {
        constructor() {
            this.active = false;
            this.trailX = new Float32Array(14);
            this.trailY = new Float32Array(14);
            this.trailCount = 0;
            this.reset();
        }

        reset() {
            this.x = 0;
            this.y = 0;
            this.vx = 0;
            this.vy = 0;
            this.gravity = 160;
            this.drag = 0.985;
            this.life = 0;
            this.maxLife = 1.4;
            this.size = 2.4;
            this.color = '#ffd76a';
            this.alpha = 1;
            this.trailCount = 0;
            this.maxTrail = 6;
            this.twinkle = false;
            this.isSmoke = false;
            this.orbitMode = false;
            this.orbitCenterX = 0;
            this.orbitCenterY = 0;
            this.orbitAngle = 0;
            this.orbitRadius = 0;
            this.orbitAngularVel = 0;
            this.orbitExpandRate = 0;
            this.orbitDuration = 0;
        }

        init(opts) {
            this.reset();
            this.active = true;
            this.x = opts.x;
            this.y = opts.y;
            this.vx = opts.vx || 0;
            this.vy = opts.vy || 0;
            this.gravity = opts.gravity !== undefined ? opts.gravity : 165;
            this.drag = opts.drag !== undefined ? opts.drag : 0.982;
            this.maxLife = opts.maxLife || 1.4;
            this.size = opts.size || 2.5;
            this.color = opts.color || '#ffd76a';
            this.maxTrail = Math.min(10, opts.maxTrail !== undefined ? opts.maxTrail : 6);
            this.twinkle = Boolean(opts.twinkle);
            this.isSmoke = Boolean(opts.isSmoke);

            if (opts.orbitMode) {
                this.orbitMode = true;
                this.orbitCenterX = opts.x;
                this.orbitCenterY = opts.y;
                this.orbitAngle = opts.orbitAngle || 0;
                this.orbitRadius = opts.orbitRadius || 12;
                this.orbitAngularVel = opts.orbitAngularVel || 6.5;
                this.orbitExpandRate = opts.orbitExpandRate || 85;
                this.orbitDuration = opts.orbitDuration || 0.52;
            }
        }

        update(dt) {
            if (!this.active) return;

            this.life += dt;
            if (this.life >= this.maxLife) {
                this.active = false;
                return;
            }

            if (this.maxTrail > 0) {
                if (this.trailCount < this.maxTrail) {
                    this.trailX[this.trailCount] = this.x;
                    this.trailY[this.trailCount] = this.y;
                    this.trailCount++;
                } else {
                    for (let i = 1; i < this.maxTrail; i++) {
                        this.trailX[i - 1] = this.trailX[i];
                        this.trailY[i - 1] = this.trailY[i];
                    }
                    this.trailX[this.maxTrail - 1] = this.x;
                    this.trailY[this.maxTrail - 1] = this.y;
                }
            }

            if (this.orbitMode && this.life < this.orbitDuration) {
                this.orbitAngle += this.orbitAngularVel * dt;
                this.orbitRadius += this.orbitExpandRate * dt;
                const nextX = this.orbitCenterX + Math.cos(this.orbitAngle) * this.orbitRadius;
                const nextY = this.orbitCenterY + Math.sin(this.orbitAngle) * this.orbitRadius;
                const invDt = 1 / Math.max(dt, 0.001);
                this.vx = (nextX - this.x) * invDt;
                this.vy = (nextY - this.y) * invDt;
                this.x = nextX;
                this.y = nextY;
            } else {
                const frameDrag = Math.pow(this.drag, dt * 60);
                this.vx *= frameDrag;
                this.vy = this.vy * frameDrag + this.gravity * dt;
                this.x += this.vx * dt;
                this.y += this.vy * dt;
            }

            const progress = this.life / this.maxLife;
            this.alpha = Math.max(0, 1 - progress * progress);
            if (this.twinkle && progress > 0.35) {
                this.alpha *= 0.45 + Math.random() * 0.55;
            }
        }

        // Round particles with smooth trails & cheap additive halo (no shadowBlur)
        draw(ctx, glowEnabled) {
            if (!this.active || this.alpha <= 0.02) return;

            if (this.isSmoke) {
                ctx.globalAlpha = this.alpha * 0.14;
                ctx.fillStyle = this.color;
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.size * (1 + this.life * 1.2), 0, Math.PI * 2);
                ctx.fill();
                return;
            }

            if (this.trailCount > 1) {
                ctx.beginPath();
                ctx.moveTo(this.trailX[0], this.trailY[0]);
                for (let i = 1; i < this.trailCount; i++) {
                    ctx.lineTo(this.trailX[i], this.trailY[i]);
                }
                ctx.lineTo(this.x, this.y);
                ctx.strokeStyle = this.color;
                ctx.lineWidth = Math.max(0.9, this.size * 0.72);
                ctx.globalAlpha = this.alpha * 0.58;
                ctx.stroke();
            }

            if (glowEnabled) {
                ctx.globalAlpha = this.alpha * 0.24;
                ctx.fillStyle = this.color;
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.size * 2.4, 0, Math.PI * 2);
                ctx.fill();
            }

            ctx.globalAlpha = this.alpha;
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    class ParticlePool {
        constructor(maxSize = 1400) {
            this.maxSize = maxSize;
            this.pool = [];
            for (let i = 0; i < maxSize; i++) {
                this.pool.push(new Particle());
            }
            this.cursor = 0;
        }

        spawn(opts) {
            for (let i = 0; i < this.maxSize; i++) {
                const idx = (this.cursor + i) % this.maxSize;
                if (!this.pool[idx].active) {
                    this.pool[idx].init(opts);
                    this.cursor = (idx + 1) % this.maxSize;
                    return this.pool[idx];
                }
            }
            const fallback = this.pool[this.cursor];
            fallback.init(opts);
            this.cursor = (this.cursor + 1) % this.maxSize;
            return fallback;
        }

        updateAll(dt) {
            for (let i = 0; i < this.maxSize; i++) {
                if (this.pool[i].active) {
                    this.pool[i].update(dt);
                }
            }
        }

        drawAll(ctx, glowEnabled) {
            ctx.lineCap = 'round';
            for (let i = 0; i < this.maxSize; i++) {
                if (this.pool[i].active) {
                    this.pool[i].draw(ctx, glowEnabled);
                }
            }
        }

        clear() {
            for (let i = 0; i < this.maxSize; i++) {
                this.pool[i].active = false;
            }
        }
    }

    KwitisApp.Particle = Particle;
    KwitisApp.ParticlePool = ParticlePool;
})(window);
