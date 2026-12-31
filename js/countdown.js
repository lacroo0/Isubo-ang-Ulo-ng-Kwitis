(function (global) {
    'use strict';

    const KwitisApp = (global.KwitisApp = global.KwitisApp || {});

    class CountdownController {
        constructor(engine) {
            this.engine = engine;
            this.screenEl = document.getElementById('countdown-screen');
            this.numberEl = document.getElementById('countdown-number');
            this.subtextEl = document.getElementById('countdown-subtext');

            this.active = false;
            this.timerId = null;
            this.current = 10;
            this.showDisplay = true;
        }

        setDisplayEnabled(enabled) {
            this.showDisplay = Boolean(enabled);
        }

        start(onFinished) {
            if (this.active) return;
            this.active = true;
            this.current = 10;

            if (this.showDisplay) {
                this.screenEl.classList.remove('hidden');
                this.screenEl.classList.add('active');
            }

            this._renderTick(this.current);

            this.timerId = setInterval(() => {
                if (!this.active) return;
                this.current -= 1;

                if (this.current >= 1) {
                    this._renderTick(this.current);
                } else {
                    this.stop();
                    if (onFinished) onFinished();
                }
            }, 1000);
        }

        _renderTick(num) {
            if (!this.showDisplay) return;

            this.numberEl.textContent = String(num);
            this.numberEl.classList.remove('animate-tick');
            void this.numberEl.offsetWidth; // Force reflow for CSS animation restart
            this.numberEl.classList.add('animate-tick');

            if (num <= 1) {
                this.subtextEl.textContent = 'PUTUKAN NA SA 2027!';
                this.engine.addShake(5.5);
                this.screenEl.classList.remove('countdown-shake');
                void this.screenEl.offsetWidth;
                this.screenEl.classList.add('countdown-shake');
            } else if (num <= 3) {
                this.subtextEl.textContent = 'SISINDI NA ANG MGA PAPUTOK!';
                this.engine.addShake(4.2);
                this.screenEl.classList.remove('countdown-shake');
                void this.screenEl.offsetWidth;
                this.screenEl.classList.add('countdown-shake');
            } else if (num <= 5) {
                this.subtextEl.textContent = 'TAKPAN ANG MGA TENGA!';
                this.engine.addShake(2.2);
            } else if (num <= 7) {
                this.subtextEl.textContent = 'LAKASAN ANG ROCK MUSIC!';
            } else {
                this.subtextEl.textContent = 'HANDA NA BA SA PASABOG?!';
            }
        }

        stop() {
            this.active = false;
            if (this.timerId !== null) {
                clearInterval(this.timerId);
                this.timerId = null;
            }
            this.screenEl.classList.remove('active', 'countdown-shake');
            this.screenEl.classList.add('hidden');
        }
    }

    KwitisApp.CountdownController = CountdownController;
})(window);
