(function () {
    "use strict";

    let audioCtx = null;
    let enabled = true;
    let lastPlayTime = 0;

    try {
        const saved = localStorage.getItem("lab6_sfx_enabled");
        if (saved === "0") enabled = false;
    } catch (_) {}

    function getCtx() {
        if (!audioCtx) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return null;
            audioCtx = new Ctx();
        }
        if (audioCtx.state === "suspended") {
            audioCtx.resume().catch(() => {});
        }
        return audioCtx;
    }

    function tone(ctx, freqStart, freqEnd, duration, type, volume, startDelay = 0) {
        const t0 = ctx.currentTime + startDelay;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freqStart, t0);
        if (freqEnd !== freqStart) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(freqEnd, 20), t0 + duration);
        }
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(volume, t0 + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + duration + 0.02);
    }

    function noiseBurst(ctx, duration, filterFreq, volume, startDelay = 0) {
        const t0 = ctx.currentTime + startDelay;
        const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
        const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(filterFreq, t0);
        filter.Q.setValueAtTime(2.5, t0);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(volume, t0);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        src.start(t0);
        src.stop(t0 + duration + 0.01);
    }

    const SOUNDS = {
        // Стрибок — пружний 8-bit "боінг" угору
        jump(ctx) {
            tone(ctx, 240, 620, 0.14, "square", 0.09, 0);
            tone(ctx, 320, 780, 0.11, "triangle", 0.08, 0.03);
        },
        // Спринт / прискорення — швидкий електричний ривок
        sprint(ctx) {
            tone(ctx, 330, 520, 0.07, "sawtooth", 0.06, 0);
            tone(ctx, 495, 784, 0.08, "sawtooth", 0.06, 0.06);
            tone(ctx, 660, 1180, 0.12, "square", 0.05, 0.12);
            noiseBurst(ctx, 0.14, 2400, 0.06, 0.04);
        },
        // Біг / старт / відновлення руху — бадьорий ретро-сигнал
        run(ctx) {
            tone(ctx, 523.25, 523.25, 0.07, "square", 0.06, 0);
            tone(ctx, 659.25, 783.99, 0.11, "square", 0.06, 0.07);
        },
        // Пауза / стоп — м'який низхідний двотоновий сигнал
        pause(ctx) {
            tone(ctx, 587.33, 523.25, 0.09, "triangle", 0.1, 0);
            tone(ctx, 440, 329.63, 0.14, "triangle", 0.09, 0.09);
        },
        // Пікачу / блискавка / атака — іскри + милий синтезований писк
        pika(ctx) {
            tone(ctx, 760, 1120, 0.09, "triangle", 0.12, 0);
            tone(ctx, 980, 720, 0.07, "sine", 0.08, 0.07);
            tone(ctx, 660, 1380, 0.16, "triangle", 0.13, 0.14);
            tone(ctx, 1380, 920, 0.11, "sine", 0.09, 0.25);
            noiseBurst(ctx, 0.08, 3200, 0.08, 0.15);
            noiseBurst(ctx, 0.06, 4200, 0.06, 0.23);
        },
        // Ніч / вечір — спокійний прохолодний акорд
        night(ctx) {
            tone(ctx, 392.0, 392.0, 0.22, "sine", 0.08, 0);
            tone(ctx, 466.16, 466.16, 0.24, "sine", 0.07, 0.06);
            tone(ctx, 587.33, 587.33, 0.30, "sine", 0.06, 0.12);
        },
        // День / ранок / сонце — світлий мажорний дзвіночок
        day(ctx) {
            tone(ctx, 523.25, 523.25, 0.18, "triangle", 0.07, 0);
            tone(ctx, 659.25, 659.25, 0.20, "triangle", 0.07, 0.05);
            tone(ctx, 783.99, 783.99, 0.26, "sine", 0.08, 0.10);
        },
        // Покебол / зміна сцени — класичне "пінь-пінь-ПІНЬ"
        ball(ctx) {
            tone(ctx, 660, 660, 0.06, "square", 0.05, 0);
            tone(ctx, 880, 880, 0.06, "square", 0.05, 0.07);
            tone(ctx, 1318.5, 1318.5, 0.16, "triangle", 0.08, 0.14);
        },
        // Звичайний клік по будь-якій іншій кнопці
        click(ctx) {
            tone(ctx, 740, 990, 0.06, "square", 0.05, 0);
        }
    };

    function playSound(name) {
        if (!enabled) return;
        const now = performance.now();
        if (now - lastPlayTime < 35) return;
        lastPlayTime = now;
        const ctx = getCtx();
        if (!ctx) return;
        const fn = SOUNDS[name] || SOUNDS.click;
        fn(ctx);
    }

    function detectSoundForElement(el) {
        if (el.dataset && el.dataset.sound && SOUNDS[el.dataset.sound]) {
            return el.dataset.sound;
        }
        const label = (
            el.textContent + " " +
            (el.getAttribute("aria-label") || "") + " " +
            (el.getAttribute("title") || "") + " " +
            (el.id || "") + " " +
            (el.getAttribute("for") || "") + " " +
            (el.className || "")
        ).toLowerCase();

        if (/стриб|jump|hop|леті/.test(label)) return "jump";
        if (/спринт|sprint|turbo|dash|швидк|форс|fast/.test(label)) return "sprint";
        if (/пауз|стоп|pause|stop|freeze|зупин/.test(label)) return "pause";
        if (/блискав|атак|піка|pika|thunder|lightning|shock|zap|іскр|electric|струм/.test(label)) return "pika";
        if (/ніч|захід|night|dusk|sunset|темн|вечір/.test(label)) return "night";
        if (/день|ранок|світан|day|sun|morning|dawn|світл|погод|час|time/.test(label)) return "day";
        if (/покебол|pokeball|ball|catch|пійм|спрайт|sprite|персонаж/.test(label)) return "ball";
        if (/біг|ход|run|walk|старт|start|play|вперед|рух/.test(label)) return "run";
        return "click";
    }

    // Ловимо натискання на будь-які кнопки, label-перемикачі та посилання
    document.addEventListener("click", (e) => {
        const control = e.target.closest("button, label, a, [role='button']");
        if (!control || control.closest(".sfx-hud")) return;
        playSound(detectSoundForElement(control));
    }, true);

    // Додаткові звуки на клавіші (Space / ↑ — стрибок, Shift — спринт, P — Піка)
    document.addEventListener("keydown", (e) => {
        if (e.repeat) return;
        const tag = (e.target && e.target.tagName) || "";
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "BUTTON" || tag === "A") return;
        if (e.code === "Space" || e.code === "ArrowUp") playSound("jump");
        else if (e.key === "Shift") playSound("sprint");
        else if (e.key.toLowerCase() === "p") playSound("pika");
    });

    // Плаваюча міні-панель у правому нижньому кутку
    function mountHud() {
        if (document.querySelector(".sfx-hud")) return;

        const style = document.createElement("style");
        style.textContent = `
            .sfx-hud {
                position: fixed;
                right: 14px;
                bottom: 14px;
                z-index: 9999;
                display: flex;
                gap: 8px;
                align-items: center;
                font-family: ui-monospace, "Cascadia Mono", Consolas, monospace;
            }
            .sfx-btn {
                appearance: none;
                border: 2px solid #facc15;
                background: rgba(15, 23, 42, 0.9);
                color: #f8fafc;
                padding: 8px 12px;
                border-radius: 999px;
                font-size: 13px;
                font-weight: 700;
                line-height: 1;
                cursor: pointer;
                touch-action: manipulation;
                -webkit-tap-highlight-color: transparent;
                box-shadow: 0 6px 16px rgba(0, 0, 0, 0.35);
                transition: transform 0.12s ease, background 0.15s ease;
            }
            .sfx-btn:hover {
                transform: translateY(-2px);
                background: #1e293b;
            }
            .sfx-btn:active {
                transform: translateY(1px);
            }
            .sfx-btn--pika {
                border-color: #fde047;
                color: #fde047;
            }
            .sfx-btn--muted {
                border-color: #64748b;
                color: #94a3b8;
            }
        `;
        document.head.appendChild(style);

        const hud = document.createElement("div");
        hud.className = "sfx-hud";

        const pikaBtn = document.createElement("button");
        pikaBtn.type = "button";
        pikaBtn.className = "sfx-btn sfx-btn--pika";
        pikaBtn.textContent = "⚡ Піка!";
        pikaBtn.title = "Перевірити електричний звук";
        pikaBtn.addEventListener("click", () => {
            if (!enabled) {
                enabled = true;
                updateToggle();
            }
            playSound("pika");
        });

        const toggleBtn = document.createElement("button");
        toggleBtn.type = "button";
        toggleBtn.className = "sfx-btn";
        toggleBtn.addEventListener("click", () => {
            enabled = !enabled;
            try {
                localStorage.setItem("lab6_sfx_enabled", enabled ? "1" : "0");
            } catch (_) {}
            updateToggle();
            if (enabled) playSound("ball");
        });

        function updateToggle() {
            toggleBtn.textContent = enabled ? "🔊 Звук: ВКЛ" : "🔇 Звук: ВИКЛ";
            toggleBtn.classList.toggle("sfx-btn--muted", !enabled);
        }

        updateToggle();
        hud.appendChild(pikaBtn);
        hud.appendChild(toggleBtn);
        document.body.appendChild(hud);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", mountHud);
    } else {
        mountHud();
    }
})();