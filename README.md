# ISUBO ANG ULO NG KWITIS — New Year 2027 Cinematic Fireworks

> *"Salubungin ang 2027 nang may pasabog."*

A self-contained, zero-dependency, futuristic crimson-and-gold HTML5 Canvas & Web Audio API New Year 2027 fireworks experience.

## Project Structure

```text
ONLINE PAPUTOK/
├── index.html
├── README.md
├── css/
│   ├── style.css
│   ├── animations.css
│   └── responsive.css
├── js/
│   ├── particle.js
│   ├── audio.js
│   ├── fireworks.js
│   ├── choreography.js
│   ├── countdown.js
│   ├── ui.js
│   └── main.js
└── assets/
    └── music/
        └── ISUBOANGULONGKWITIS.mp3
```

## How to Run Locally

1. Open `index.html` directly in any modern browser (Chrome, Edge, Firefox, Safari) — no build step or backend required.
   - Alternatively, serve the folder with any static server (e.g., `npx serve .` or VS Code Live Server).
2. Your rock soundtrack (`assets/music/ISUBOANGULONGKWITIS.mp3`) is preloaded as the default track. You can also preview, clear, or replace it with any `.mp3`, `.wav`, or `.ogg` file.
3. Click **Customize Show** (or the gear icon) before starting to tune colors, presets, explosion size, launch power, screen shake, particle density, trail length, or the Grand Finale sky text.
4. Click **START FIREWORKS** to begin the exact cinematic sequence:
   - **10-Second Countdown** (`10` down to `1`) with your rock soundtrack playing.
   - **Rock Music Fades Out** smoothly as ignition begins.
   - **10-Second Automatic Fireworks Show** featuring Spiral Rockets, Corkscrew Rockets, Double Helix, Orbit Bursts, Heart Explosion, Comet Rain, Willow, Ring Explosion, Chrysanthemum, Fountains, and Finale Storm — all with synthesized Web Audio API sound effects.
   - **HAPPY NEW YEAR 2027** sky reveal + **Rock Music Restarts from 0:00**.
   - **Final Celebration & Fade-to-Black** with a **REPLAY SHOW** button and **Save Sky PNG** screenshot capture (`isubo-ang-ulo-ng-kwitis-2027.png`).

## Browser Notes & Limitations

- **Autoplay Policy**: Modern browsers block audio playback until a user interaction occurs; clicking **Preview** or **START FIREWORKS** unlocks both the HTML5 Audio soundtrack and the Web Audio API synthesizer.
- **Background Tabs**: When the browser tab is hidden, animation frames are paused and delta-time is clamped on return to prevent particle bursts from piling up.
