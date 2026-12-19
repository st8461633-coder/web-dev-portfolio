// Звуки механічної клавіатури через Web Audio API (без зовнішніх аудіофайлів)
(() => {
    let audioCtx = null;
    let noiseBuffer = null;
    let soundEnabled = true;
    let pressedKeyEl = null;

    function initAudio() {
        if (!audioCtx) {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (!AudioContextClass) return null;
            audioCtx = new AudioContextClass();

            // Короткий буфер білого шуму (перевикористовується для всіх натискань)
            const length = Math.floor(audioCtx.sampleRate * 0.08);
            noiseBuffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
            const data = noiseBuffer.getChannelData(0);
            for (let i = 0; i < length; i++) {
                data[i] = Math.random() * 2 - 1;
            }
        }

        if (audioCtx.state === 'suspended') {
            audioCtx.resume().catch(() => {});
        }
        return audioCtx;
    }

    function playSound(kind = 'normal', isRelease = false) {
        if (!soundEnabled) return;
        if (isRelease && !audioCtx) return;

        const ctx = initAudio();
        if (!ctx || !noiseBuffer) return;

        const now = ctx.currentTime;
        const jitter = (Math.random() - 0.5) * 260;

        // Характер звуку для різних типів клавіш
        const presets = {
            normal: { freq: 2400, q: 2.2, noiseVol: 0.22, bodyStart: 290, bodyEnd: 110, bodyVol: 0.14, dur: 0.032 },
            space:  { freq: 950,  q: 1.4, noiseVol: 0.26, bodyStart: 175, bodyEnd: 65,  bodyVol: 0.24, dur: 0.06  },
            big:    { freq: 1450, q: 1.7, noiseVol: 0.24, bodyStart: 220, bodyEnd: 80,  bodyVol: 0.19, dur: 0.048 },
            mod:    { freq: 1900, q: 2.0, noiseVol: 0.20, bodyStart: 250, bodyEnd: 95,  bodyVol: 0.15, dur: 0.038 },
        };

        const p = presets[kind] || presets.normal;
        const volScale = isRelease ? 0.35 : 1;

        // 1. Клацання світча (відфільтрований шум)
        const noise = ctx.createBufferSource();
        noise.buffer = noiseBuffer;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime((isRelease ? p.freq * 1.25 : p.freq) + jitter, now);
        filter.Q.setValueAtTime(p.q, now);

        const noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(0.001, now);
        noiseGain.gain.linearRampToValueAtTime(p.noiseVol * volScale, now + 0.002);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, now + (isRelease ? p.dur * 0.65 : p.dur));

        noise.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(ctx.destination);
        noise.start(now);
        noise.stop(now + 0.075);

        // 2. Низький «тук» корпусу (тільки при натисканні вниз)
        if (!isRelease) {
            const osc = ctx.createOscillator();
            const oscGain = ctx.createGain();

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(p.bodyStart + jitter * 0.1, now);
            osc.frequency.exponentialRampToValueAtTime(p.bodyEnd, now + p.dur);

            oscGain.gain.setValueAtTime(0.001, now);
            oscGain.gain.linearRampToValueAtTime(p.bodyVol, now + 0.002);
            oscGain.gain.exponentialRampToValueAtTime(0.001, now + p.dur + 0.012);

            osc.connect(oscGain);
            oscGain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + p.dur + 0.02);
        }
    }

    function getKindFromElement(el) {
        if (el.classList.contains('key--space')) return 'space';
        if (el.classList.contains('key--accent-enter') || el.textContent.includes('Backspace')) return 'big';
        if (el.classList.contains('key--mod') || el.classList.contains('key--accent-esc')) return 'mod';
        return 'normal';
    }

    function getKindFromEvent(e) {
        const code = e.code || '';
        if (code === 'Space') return 'space';
        if (code === 'Enter' || code === 'NumpadEnter' || code === 'Backspace') return 'big';
        if (
            code.startsWith('Shift') ||
            code.startsWith('Control') ||
            code.startsWith('Alt') ||
            code.startsWith('Meta') ||
            code === 'Tab' ||
            code === 'CapsLock' ||
            code === 'Escape'
        ) {
            return 'mod';
        }
        return 'normal';
    }

    // Клік / тап по клавішах на сторінці
    document.addEventListener('pointerdown', (e) => {
        const keyEl = e.target.closest('.key');
        if (!keyEl || keyEl.disabled) return;
        pressedKeyEl = keyEl;
        playSound(getKindFromElement(keyEl), false);
    });

    document.addEventListener('pointerup', () => {
        if (!pressedKeyEl) return;
        playSound(getKindFromElement(pressedKeyEl), true);
        pressedKeyEl = null;
    });

    document.addEventListener('pointercancel', () => {
        pressedKeyEl = null;
    });

    // Натискання реальної фізичної клавіатури
    document.addEventListener('keydown', (e) => {
        if (e.repeat) return;
        playSound(getKindFromEvent(e), false);
    });

    document.addEventListener('keyup', (e) => {
        playSound(getKindFromEvent(e), true);
    });

    // Кнопка ввімкнення / вимкнення звуку в шапці
    const headerNav = document.querySelector('.header-nav');
    if (headerNav) {
        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = 'back-link';
        toggleBtn.style.cursor = 'pointer';
        toggleBtn.style.fontFamily = 'inherit';
        toggleBtn.setAttribute('aria-pressed', 'true');
        toggleBtn.textContent = 'Звук: Увімк';

        toggleBtn.addEventListener('click', () => {
            soundEnabled = !soundEnabled;
            toggleBtn.textContent = soundEnabled ? 'Звук: Увімк' : 'Звук: Вимк';
            toggleBtn.setAttribute('aria-pressed', String(soundEnabled));
            if (soundEnabled) {
                playSound('mod', false);
            }
        });

        headerNav.prepend(toggleBtn);
    }
})();
(function () {
    const viewport = document.querySelector(".fit-viewport");
    const target = document.querySelector(".fit-target");
    if (!viewport || !target) return;

    const MOBILE_MAX = 900;
    const BOTTOM_PAD = 18;
    const EXTRA_SHADOW_H = 12;

    function fitToScreen() {
        if (window.innerWidth > MOBILE_MAX) {
            viewport.style.height = "";
            target.style.transform = "";
            return;
        }

        const natW = target.offsetWidth;
        const natH = target.offsetHeight;
        if (!natW || !natH) return;

        const rect = viewport.getBoundingClientRect();
        const topOffset = Math.max(rect.top + window.scrollY, 0);
        const vpH = window.visualViewport
            ? window.visualViewport.height
            : window.innerHeight;

        const availW = Math.max(viewport.clientWidth, 100);
        const availH = Math.max(vpH - topOffset - BOTTOM_PAD, 120);

        const scale = Math.min(availW / natW, availH / natH, 1);

        target.style.transform = `translateX(-50%) scale(${scale})`;
        viewport.style.height = `${Math.ceil(natH * scale + EXTRA_SHADOW_H * scale)}px`;
    }

    fitToScreen();
    window.addEventListener("load", fitToScreen);
    window.addEventListener("resize", fitToScreen);
    window.addEventListener("orientationchange", () => setTimeout(fitToScreen, 120));
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(fitToScreen);
    }

    viewport.addEventListener("dblclick", (e) => {
        e.preventDefault();
    });
})();