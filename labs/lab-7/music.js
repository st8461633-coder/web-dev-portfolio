(function () {
    "use strict";

    const FREQ = {
        G2: 98.00, A2: 110.00, Bb2: 116.54, C3: 130.81, D3: 146.83,
        Eb3: 155.56, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00,
        Bb3: 233.08, B3: 246.94, C4: 261.63, D4: 293.66, Eb4: 311.13,
        E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, Bb4: 466.16,
        B4: 493.88, C5: 523.25, D5: 587.33, Eb5: 622.25, E5: 659.26,
        F5: 698.46, G5: 783.99, A5: 880.00
    };

    const TRACKS = [
        {
            name: "Щедрик",
            unitSec: 0.21, // 1 восьма доля (3/4)
            sleighBeat: 2,
            layers: [
                {
                    vol: 0.14,
                    bell: true,
                    notes: [
                        ["Bb4",2],["A4",1],["Bb4",1],["G4",2],
                        ["Bb4",2],["A4",1],["Bb4",1],["G4",2],
                        ["Bb4",2],["A4",1],["Bb4",1],["G4",2],
                        ["Bb4",2],["A4",1],["Bb4",1],["G4",2],

                        ["Bb4",2],["A4",1],["Bb4",1],["G4",2],
                        ["Bb4",2],["A4",1],["Bb4",1],["G4",2],
                        ["Bb4",2],["A4",1],["Bb4",1],["G4",2],
                        ["Bb4",2],["A4",1],["Bb4",1],["G4",2],

                        ["D5",2],["C5",1],["D5",1],["Bb4",2],
                        ["D5",2],["C5",1],["D5",1],["Bb4",2],
                        ["D5",2],["C5",1],["D5",1],["Bb4",2],
                        ["D5",2],["C5",1],["D5",1],["Bb4",2],

                        ["G5",2],["G5",1],["G5",1],["F5",1],["Eb5",1],
                        ["D5",2],["D5",1],["D5",1],["C5",1],["Bb4",1],
                        ["C5",2],["C5",1],["C5",1],["D5",1],["C5",1],
                        ["Bb4",2],["A4",1],["Bb4",1],["G4",2]
                    ]
                },
                {
                    vol: 0.085,
                    bell: false,
                    notes: [
                        [null,6],[null,6],["G3",6],["G3",6],
                        ["G3",6],["F3",6],["Eb3",6],["D3",6],
                        ["Bb4",2],["A4",1],["Bb4",1],["G4",2],
                        ["Bb4",2],["A4",1],["Bb4",1],["G4",2],
                        ["Bb4",2],["A4",1],["Bb4",1],["G4",2],
                        ["Bb4",2],["A4",1],["Bb4",1],["G4",2],
                        ["G3",6],["Bb2",6],["C3",6],["G3",6]
                    ]
                },
                {
                    vol: 0.065,
                    bell: false,
                    notes: [
                        [null,48],
                        ["G3",6],["F3",6],["Eb3",6],["D3",6],
                        [null,24]
                    ]
                }
            ]
        },
        {
            name: "Jingle Bells",
            unitSec: 0.34, // 1 чвертна доля (4/4)
            sleighBeat: 1,
            layers: [
                {
                    vol: 0.14,
                    bell: true,
                    notes: [
                        ["B4",1],["B4",1],["B4",2],
                        ["B4",1],["B4",1],["B4",2],
                        ["B4",1],["D5",1],["G4",1.5],["A4",0.5],
                        ["B4",4],
                        ["C5",1],["C5",1],["C5",1.5],["C5",0.5],
                        ["C5",1],["B4",1],["B4",1],["B4",0.5],["B4",0.5],
                        ["B4",1],["A4",1],["A4",1],["B4",1],
                        ["A4",2],["D5",2],

                        ["B4",1],["B4",1],["B4",2],
                        ["B4",1],["B4",1],["B4",2],
                        ["B4",1],["D5",1],["G4",1.5],["A4",0.5],
                        ["B4",4],
                        ["C5",1],["C5",1],["C5",1.5],["C5",0.5],
                        ["C5",1],["B4",1],["B4",1],["B4",0.5],["B4",0.5],
                        ["D5",1],["D5",1],["C5",1],["A4",1],
                        ["G4",4]
                    ]
                },
                {
                    vol: 0.08,
                    bell: false,
                    notes: [
                        ["G2",2],["D3",2],["G2",2],["D3",2],["G2",2],["D3",2],["G2",2],["D3",2],
                        ["C3",2],["G2",2],["G2",2],["D3",2],["A2",2],["E3",2],["D3",2],["D3",2],
                        ["G2",2],["D3",2],["G2",2],["D3",2],["G2",2],["D3",2],["G2",2],["D3",2],
                        ["C3",2],["G2",2],["G2",2],["D3",2],["D3",2],["D3",2],["G2",4]
                    ]
                }
            ]
        }
    ];

    let audioCtx = null;
    let noiseBuffer = null;
    let trackGain = null;
    let isPlaying = false;
    let userPaused = false;
    let trackIndex = 0;
    let loopTimer = null;

    function ensureAudio() {
        if (!audioCtx) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return null;
            audioCtx = new Ctx();
            const len = Math.floor(audioCtx.sampleRate * 0.09);
            noiseBuffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
            const data = noiseBuffer.getChannelData(0);
            for (let i = 0; i < len; i++) {
                data[i] = Math.random() * 2 - 1;
            }
        }
        if (audioCtx.state === "suspended") {
            audioCtx.resume().catch(() => {});
        }
        return audioCtx;
    }

    function playBellNote(dest, freq, startTime, duration, vol, sparkly) {
        const osc1 = audioCtx.createOscillator();
        const g1 = audioCtx.createGain();
        osc1.type = sparkly ? "sine" : "triangle";
        osc1.frequency.setValueAtTime(freq, startTime);

        g1.gain.setValueAtTime(0.0001, startTime);
        g1.gain.linearRampToValueAtTime(vol, startTime + 0.008);
        g1.gain.exponentialRampToValueAtTime(0.0001, startTime + Math.max(duration * 1.45, 0.25));

        osc1.connect(g1);
        g1.connect(dest);
        osc1.start(startTime);
        osc1.stop(startTime + Math.max(duration * 1.5, 0.28));

        if (sparkly) {
            const osc2 = audioCtx.createOscillator();
            const g2 = audioCtx.createGain();
            osc2.type = "sine";
            osc2.frequency.setValueAtTime(freq * 2, startTime);
            g2.gain.setValueAtTime(0.0001, startTime);
            g2.gain.linearRampToValueAtTime(vol * 0.28, startTime + 0.006);
            g2.gain.exponentialRampToValueAtTime(0.0001, startTime + Math.min(duration * 1.1, 0.55));
            osc2.connect(g2);
            g2.connect(dest);
            osc2.start(startTime);
            osc2.stop(startTime + Math.min(duration * 1.15, 0.6));
        }
    }

    function playSleighBell(dest, startTime) {
        if (!noiseBuffer) return;
        const src = audioCtx.createBufferSource();
        src.buffer = noiseBuffer;
        const filter = audioCtx.createBiquadFilter();
        filter.type = "highpass";
        filter.frequency.setValueAtTime(6200, startTime);
        const gain = audioCtx.createGain();
        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.linearRampToValueAtTime(0.022, startTime + 0.005);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.075);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(dest);
        src.start(startTime);
        src.stop(startTime + 0.085);
    }

    function playUiChime() {
        const ctx = ensureAudio();
        if (!ctx) return;
        const t = ctx.currentTime;
        playBellNote(ctx.destination, FREQ.G5, t, 0.2, 0.06, true);
        playBellNote(ctx.destination, FREQ.D5, t + 0.05, 0.24, 0.05, true);
    }

    function fadeOutCurrentGain() {
        if (trackGain && audioCtx) {
            const old = trackGain;
            trackGain = null;
            const t = audioCtx.currentTime;
            old.gain.cancelScheduledValues(t);
            old.gain.setTargetAtTime(0.0001, t, 0.04);
            setTimeout(() => {
                try { old.disconnect(); } catch (_) {}
            }, 250);
        }
    }

    function scheduleTrack() {
        if (!isPlaying) return;
        const ctx = ensureAudio();
        if (!ctx) return;

        fadeOutCurrentGain();
        const bus = ctx.createGain();
        bus.gain.setValueAtTime(0.75, ctx.currentTime);
        bus.connect(ctx.destination);
        trackGain = bus;

        const track = TRACKS[trackIndex];
        const t0 = ctx.currentTime + 0.06;
        let maxTotalUnits = 0;

        track.layers.forEach((layer) => {
            let cursor = 0;
            layer.notes.forEach(([note, units]) => {
                const dur = units * track.unitSec;
                if (note && FREQ[note]) {
                    playBellNote(bus, FREQ[note], t0 + cursor * track.unitSec, dur, layer.vol, layer.bell);
                }
                cursor += units;
            });
            if (cursor > maxTotalUnits) maxTotalUnits = cursor;
        });

        for (let u = 0; u < maxTotalUnits; u += track.sleighBeat) {
            playSleighBell(bus, t0 + u * track.unitSec);
        }

        const totalMs = maxTotalUnits * track.unitSec * 1000;
        loopTimer = setTimeout(() => {
            if (isPlaying) scheduleTrack();
        }, totalMs + 140);
    }

    function stopMusic(manual = true) {
        isPlaying = false;
        if (manual) userPaused = true;
        if (loopTimer) {
            clearTimeout(loopTimer);
            loopTimer = null;
        }
        fadeOutCurrentGain();
        updateButtons();
    }

    function startMusic() {
        const ctx = ensureAudio();
        if (!ctx) return;
        if (loopTimer) {
            clearTimeout(loopTimer);
            loopTimer = null;
        }
        userPaused = false;
        isPlaying = true;
        scheduleTrack();
        updateButtons();
    }

    function nextTrack() {
        trackIndex = (trackIndex + 1) % TRACKS.length;
        if (isPlaying) {
            if (loopTimer) clearTimeout(loopTimer);
            scheduleTrack();
        }
        updateButtons();
    }

    let playBtn = null;
    let trackBtn = null;

    function updateButtons() {
        if (!playBtn || !trackBtn) return;
        const tName = TRACKS[trackIndex].name;
        playBtn.textContent = isPlaying ? `⏸ ${tName}` : `▶ ${tName}`;
        playBtn.classList.toggle("ny-btn--active", isPlaying);
        const nextName = TRACKS[(trackIndex + 1) % TRACKS.length].name;
        trackBtn.textContent = "⏭";
        trackBtn.title = `Наступний трек: ${nextName}`;
        trackBtn.setAttribute("aria-label", `Перемкнути на трек ${nextName}`);
    }

    // Дзвіночок на перемикачі листівки; автозапуск музики при першому відкритті листівки
    document.addEventListener("click", (e) => {
        const el = e.target.closest("button, label");
        if (!el || el.closest(".ny-player")) return;
        const txt = (el.textContent || "").toLowerCase();
        if (/відкрити листівку|open/.test(txt) && !isPlaying && !userPaused) {
            startMusic();
        } else {
            playUiChime();
        }
    });

    function mountPlayer() {
        if (document.querySelector(".ny-player")) return;

        const style = document.createElement("style");
        style.textContent = `
            .ny-player {
                position: fixed;
                right: 16px;
                bottom: 16px;
                z-index: 9999;
                display: flex;
                gap: 6px;
                align-items: center;
                padding: 6px;
                border-radius: 999px;
                background: rgba(16, 54, 43, 0.92);
                border: 1.5px solid #f6c453;
                box-shadow: 0 8px 24px rgba(0, 0, 0, 0.38);
                backdrop-filter: blur(8px);
                -webkit-backdrop-filter: blur(8px);
                font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
            }
            .ny-btn {
                appearance: none;
                border: none;
                background: rgba(255, 255, 255, 0.08);
                color: #fffaf0;
                padding: 8px 13px;
                border-radius: 999px;
                font-size: 13px;
                font-weight: 600;
                line-height: 1;
                cursor: pointer;
                touch-action: manipulation;
                -webkit-tap-highlight-color: transparent;
                transition: background 0.16s ease, transform 0.12s ease;
            }
            .ny-btn:hover {
                background: rgba(246, 196, 83, 0.24);
                transform: translateY(-1px);
            }
            .ny-btn--active {
                background: #d94350;
                color: #fffaf0;
            }
            .ny-btn--active:hover {
                background: #c53643;
            }
            .ny-btn--icon {
                padding: 8px 10px;
            }
        `;
        document.head.appendChild(style);

        const wrap = document.createElement("div");
        wrap.className = "ny-player";
        wrap.setAttribute("aria-label", "Новорічний музичний плеєр");

        playBtn = document.createElement("button");
        playBtn.type = "button";
        playBtn.className = "ny-btn";
        playBtn.addEventListener("click", () => {
            if (isPlaying) stopMusic(true);
            else startMusic();
        });

        trackBtn = document.createElement("button");
        trackBtn.type = "button";
        trackBtn.className = "ny-btn ny-btn--icon";
        trackBtn.addEventListener("click", nextTrack);

        wrap.appendChild(playBtn);
        wrap.appendChild(trackBtn);
        document.body.appendChild(wrap);
        updateButtons();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", mountPlayer);
    } else {
        mountPlayer();
    }
})();