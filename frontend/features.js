/**
 * Amethyst Music — Глобальные возможности:
 * 1) Глобальный поиск (кнопка в шапке сайта + Ctrl + K)
 * 2) Компактный поповер «Таймер сна» над мини-плеером
 * 3) Полноэкранный режим «Сейчас играет» (клик по обложке/названию в плеере) с синхронизированным текстом
 */
(function () {
    // Очищаем старые ключи тем/скорости/эквалайзера/сдвига, если они оставались в localStorage
    try {
        localStorage.removeItem('amethyst_theme_mode');
        localStorage.removeItem('amethyst_playback_rate');
        localStorage.removeItem('amethyst_eq_state');
        localStorage.removeItem('amethyst_lrc_offsets');
    } catch (e) {}

    function esc(text) {
        return String(text ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    // Парсер синхронизированных текстов формата LRC ([mm:ss.xx] Строка)
    function parseLrc(text) {
        if (!text || typeof text !== 'string') return null;
        const lines = text.split(/\r?\n/);
        const parsed = [];
        const re = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;
        for (const raw of lines) {
            let match;
            const times = [];
            re.lastIndex = 0;
            while ((match = re.exec(raw)) !== null) {
                const m = Number(match[1]);
                const s = Number(match[2]);
                const msRaw = match[3] || '0';
                const ms = Number(msRaw.padEnd(3, '0').slice(0, 3));
                times.push(m * 60 + s + ms / 1000);
            }
            if (times.length > 0) {
                const lyric = raw.replace(re, '').trim();
                for (const t of times) {
                    parsed.push({ time: t, text: lyric || '♪' });
                }
            }
        }
        if (parsed.length < 3) return null;
        parsed.sort((a, b) => a.time - b.time);
        return parsed;
    }

    function injectStyles() {
        if (document.getElementById('amethystFeaturesStyles')) return;
        const style = document.createElement('style');
        style.id = 'amethystFeaturesStyles';
        style.textContent = `
            /* Кнопка глобального поиска в верхней шапке (аметистовое стекло) */
            .af-nav-search-btn {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                width: 36px;
                height: 36px;
                padding: 0;
                border-radius: 50%;
                background: linear-gradient(145deg, rgba(216, 180, 254, 0.22), rgba(139, 92, 246, 0.16));
                border: 1px solid rgba(233, 213, 255, 0.34);
                box-shadow: 0 4px 14px rgba(168, 85, 247, 0.22), inset 0 1px 1px rgba(255, 255, 255, 0.34);
                color: #f5f3ff;
                cursor: pointer;
                transition: transform 0.18s ease, background 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease, color 0.18s ease;
                order: 3;
                margin-left: 10px;
                margin-right: 0;
                flex-shrink: 0;
            }
            .af-nav-search-btn:hover {
                color: #fff;
                background: linear-gradient(145deg, rgba(216, 180, 254, 0.38), rgba(139, 92, 246, 0.28));
                border-color: rgba(243, 232, 255, 0.58);
                box-shadow: 0 6px 20px rgba(168, 85, 247, 0.45), inset 0 1px 1px rgba(255, 255, 255, 0.5);
                transform: scale(1.06);
            }
            @media (max-width: 768px) {
                .af-nav-search-btn {
                    order: 2;
                    margin-left: auto;
                    margin-right: 8px;
                }
            }

            /* Global Search Modal (Ctrl+K) */
            .af-overlay {
                position: fixed;
                inset: 0;
                z-index: 100010;
                background: rgba(5, 4, 11, 0.78);
                backdrop-filter: blur(18px);
                -webkit-backdrop-filter: blur(18px);
                display: none;
                align-items: flex-start;
                justify-content: center;
                padding: 8vh 16px 24px;
                overscroll-behavior: contain;
            }
            .af-overlay.open { display: flex; }
            .af-search-box {
                width: 100%;
                max-width: 640px;
                background:
                    linear-gradient(135deg, rgba(124, 58, 237, 0.22) 0%, rgba(24, 16, 46, 0.72) 52%, rgba(232, 121, 249, 0.16) 100%);
                backdrop-filter: blur(34px) saturate(1.8);
                -webkit-backdrop-filter: blur(34px) saturate(1.8);
                border: 1px solid rgba(216, 180, 254, 0.26);
                border-radius: 22px;
                box-shadow: 0 28px 80px rgba(8, 3, 24, 0.76), 0 0 44px rgba(139, 92, 246, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.28);
                overflow: hidden;
                color: #f8f7ff;
            }
            .af-search-head {
                display: flex;
                align-items: center;
                gap: 12px;
                padding: 14px 18px;
                border-bottom: 1px solid rgba(255, 255, 255, 0.08);
            }
            .af-search-input {
                flex: 1;
                background: transparent;
                border: none;
                outline: none;
                color: #fff;
                font-size: 1.02em;
                font-family: inherit;
            }
            .af-kbd {
                font-size: 0.74em;
                color: #9e96b8;
                padding: 3px 8px;
                border-radius: 7px;
                background: rgba(255, 255, 255, 0.06);
                border: 1px solid rgba(255, 255, 255, 0.1);
            }
            .af-search-results {
                max-height: 62vh;
                overflow-y: auto;
                overscroll-behavior: contain;
                padding: 10px 12px 14px;
                scrollbar-width: none;
                -ms-overflow-style: none;
            }
            .af-search-results::-webkit-scrollbar {
                display: none;
            }
            .af-search-group-title {
                font-size: 0.74em;
                text-transform: uppercase;
                letter-spacing: 0.08em;
                color: #9e96b8;
                padding: 10px 10px 6px;
                font-weight: 600;
            }
            .af-search-item {
                display: flex;
                align-items: center;
                gap: 12px;
                padding: 9px 10px;
                border-radius: 12px;
                cursor: pointer;
                transition: background 0.14s ease;
            }
            .af-search-item:hover { background: rgba(157, 92, 255, 0.18); }
            .af-search-thumb {
                width: 38px; height: 38px; border-radius: 9px;
                background: rgba(124, 58, 237, 0.25); overflow: hidden; flex-shrink: 0;
                display: flex; align-items: center; justify-content: center; color: #c084fc;
            }
            .af-search-thumb img { width: 100%; height: 100%; object-fit: cover; }
            .af-search-meta { min-width: 0; flex: 1; }
            .af-search-title { font-size: 0.92em; font-weight: 600; color: #f8f7ff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
            .af-search-sub { font-size: 0.8em; color: #9e96b8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
            .af-search-empty { text-align: center; padding: 34px 16px; color: #9e96b8; font-size: 0.92em; }

            /* Компактный поповер «Таймер сна» — цветное матовое стекло под обложку */
            .af-sleep-popover {
                position: fixed;
                bottom: 108px;
                right: 20px;
                width: 280px;
                background:
                    linear-gradient(140deg, var(--amethyst-dock-c1, rgba(124, 58, 237, 0.24)) 0%, rgba(22, 15, 42, 0.72) 54%, var(--amethyst-dock-c2, rgba(236, 72, 153, 0.18)) 100%);
                backdrop-filter: blur(34px) saturate(1.8);
                -webkit-backdrop-filter: blur(34px) saturate(1.8);
                border: 1px solid var(--amethyst-dock-border, rgba(216, 180, 254, 0.28));
                border-radius: 20px;
                box-shadow: 0 24px 64px rgba(8, 3, 24, 0.68), 0 0 36px var(--amethyst-dock-glow, rgba(168, 85, 247, 0.18)), inset 0 1px 0 rgba(255, 255, 255, 0.28);
                z-index: 100002;
                color: #f8f7ff;
                padding: 14px 16px 16px;
                display: none;
                transition: border-color 0.55s ease, box-shadow 0.55s ease;
            }
            .af-sleep-popover.open { display: block; }
            .af-sleep-head {
                display: flex;
                align-items: center;
                justify-content: space-between;
                margin-bottom: 12px;
                font-size: 0.88em;
                font-weight: 600;
            }
            .af-sleep-status {
                font-size: 0.82em;
                color: #e9d5ff;
                font-variant-numeric: tabular-nums;
            }
            .af-pills { display: flex; flex-wrap: wrap; gap: 7px; }
            .af-pill {
                padding: 7px 13px; border-radius: 999px; border: 1px solid rgba(233,213,255,0.28);
                background: linear-gradient(145deg, rgba(216,180,254,0.18), rgba(139,92,246,0.12));
                backdrop-filter: blur(18px) saturate(1.7); -webkit-backdrop-filter: blur(18px) saturate(1.7);
                color: #f3ecff; font-size: 0.82em; font-weight: 500;
                box-shadow: 0 4px 14px rgba(10,4,28,0.22), inset 0 1px 1px rgba(255,255,255,0.28);
                cursor: pointer; font-family: inherit; display: inline-flex; align-items: center; gap: 6px;
                transition: all 0.16s ease;
            }
            .af-pill:hover {
                background: linear-gradient(145deg, rgba(216,180,254,0.34), rgba(139,92,246,0.24));
                border-color: rgba(243,232,255,0.52); color: #fff;
                box-shadow: 0 6px 20px rgba(168,85,247,0.38), inset 0 1px 1px rgba(255,255,255,0.44);
            }
            .af-pill.active {
                background: linear-gradient(145deg, rgba(216,180,254,0.44) 0%, rgba(139,92,246,0.34) 52%, rgba(192,132,252,0.42) 100%);
                border-color: rgba(243,232,255,0.60); color: #fff;
                box-shadow: 0 6px 22px rgba(168,85,247,0.50), inset 0 1px 1px rgba(255,255,255,0.56);
            }
            .af-close-btn {
                width: 38px; height: 38px; border-radius: 50%; border: 1px solid rgba(216,180,254,0.3);
                background: linear-gradient(135deg, rgba(168,85,247,0.22), rgba(236,72,153,0.16));
                backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
                box-shadow: 0 8px 24px rgba(12,4,30,0.42), inset 0 1px 0 rgba(255,255,255,0.32);
                color: #f8f7ff; cursor: pointer; font-size: 1.35em; line-height: 1;
                display: inline-flex; align-items: center; justify-content: center;
                transition: all 0.18s ease;
            }
            .af-close-btn:hover { background: linear-gradient(135deg, rgba(168,85,247,0.45), rgba(236,72,153,0.38)); border-color: rgba(244,114,182,0.65); transform: scale(1.06); color: #fff; }

            /* Focus Mode (Now Playing Fullscreen — цветное матовое стекло и плавный переход) */
            .af-focus-overlay {
                --focus-c1: rgba(139, 92, 246, 0.42);
                --focus-c2: rgba(236, 72, 153, 0.30);
                --focus-c3: rgba(56, 189, 248, 0.22);
                position: fixed;
                inset: 0;
                z-index: 100005;
                background:
                    radial-gradient(ellipse 68% 60% at 18% 22%, var(--focus-c1), transparent 62%),
                    radial-gradient(ellipse 64% 58% at 84% 76%, var(--focus-c2), transparent 64%),
                    radial-gradient(ellipse 58% 50% at 62% 14%, var(--focus-c3), transparent 62%),
                    rgba(10, 6, 24, 0.68);
                backdrop-filter: blur(44px) saturate(1.9);
                -webkit-backdrop-filter: blur(44px) saturate(1.9);
                display: flex;
                flex-direction: column;
                color: #f8f7ff;
                overflow: hidden;
                overscroll-behavior: contain;
                opacity: 0;
                visibility: hidden;
                pointer-events: none;
                transition:
                    opacity 0.42s cubic-bezier(0.22, 1, 0.36, 1),
                    visibility 0s linear 0.42s;
            }
            .af-focus-overlay.open {
                opacity: 1;
                visibility: visible;
                pointer-events: auto;
                transition:
                    opacity 0.48s cubic-bezier(0.22, 1, 0.36, 1),
                    visibility 0s linear 0s;
            }
            .af-focus-bg {
                position: absolute;
                inset: -64px;
                background-size: cover;
                background-position: center;
                filter: blur(68px) saturate(2.15) brightness(0.66);
                opacity: 0;
                transform: scale(1.16);
                pointer-events: none;
                z-index: 0;
                transition:
                    background-image 0.7s ease,
                    opacity 0.65s cubic-bezier(0.22, 1, 0.36, 1),
                    transform 0.75s cubic-bezier(0.22, 1, 0.36, 1);
                animation: afBgDrift 22s ease-in-out infinite alternate;
                animation-play-state: paused;
                will-change: transform, opacity;
            }
            .af-focus-overlay.open .af-focus-bg {
                opacity: 0.74;
                transform: scale(1.04);
            }
            .af-focus-overlay.open.is-playing .af-focus-bg {
                animation-play-state: running;
            }
            @keyframes afBgDrift {
                0% { transform: scale(1.04) translate3d(-1.5%, -1%, 0) rotate(0deg); }
                50% { transform: scale(1.12) translate3d(1.5%, 1.2%, 0) rotate(1.5deg); }
                100% { transform: scale(1.06) translate3d(-1%, 1.5%, 0) rotate(-1.2deg); }
            }
            .af-focus-top {
                position: absolute;
                top: 20px;
                right: 24px;
                z-index: 10;
                display: flex;
                align-items: center;
                justify-content: flex-end;
                opacity: 0;
                transform: translate3d(0, -14px, 0) scale(0.9);
                transition:
                    transform 0.36s cubic-bezier(0.4, 0, 0.2, 1),
                    opacity 0.3s ease;
            }
            .af-focus-overlay.open .af-focus-top {
                opacity: 1;
                transform: translate3d(0, 0, 0) scale(1);
                transition:
                    transform 0.52s cubic-bezier(0.22, 1, 0.36, 1) 0.04s,
                    opacity 0.44s ease 0.04s;
            }
            .af-focus-top .af-close-btn {
                width: 40px;
                height: 40px;
                font-size: 1.25em;
                color: #ffffff;
                background: linear-gradient(145deg, rgba(216, 180, 254, 0.28) 0%, rgba(139, 92, 246, 0.20) 52%, rgba(192, 132, 252, 0.26) 100%);
                backdrop-filter: blur(22px) saturate(1.9);
                -webkit-backdrop-filter: blur(22px) saturate(1.9);
                border: 1px solid rgba(233, 213, 255, 0.42);
                box-shadow: 0 8px 24px rgba(10, 4, 28, 0.28), 0 0 18px rgba(168, 85, 247, 0.28), inset 0 1px 1px rgba(255, 255, 255, 0.52), inset 0 -1px 3px rgba(192, 132, 252, 0.18);
            }
            .af-focus-top .af-close-btn:hover {
                background: linear-gradient(145deg, rgba(216, 180, 254, 0.44) 0%, rgba(139, 92, 246, 0.32) 52%, rgba(192, 132, 252, 0.42) 100%);
                border-color: rgba(243, 232, 255, 0.64);
                box-shadow: 0 10px 28px rgba(10, 4, 28, 0.34), 0 0 26px rgba(168, 85, 247, 0.48), inset 0 1px 1px rgba(255, 255, 255, 0.65);
                transform: scale(1.07);
            }
            .af-focus-main {
                position: relative;
                z-index: 2;
                flex: 1;
                display: grid;
                grid-template-columns: minmax(280px, 430px) minmax(340px, 680px);
                justify-content: center;
                gap: 36px;
                align-items: center;
                max-width: 1200px;
                width: 100%;
                margin: 0 auto;
                padding: 20px 32px 32px;
                min-height: 0;
            }
            .af-focus-left {
                position: relative;
                display: flex;
                flex-direction: column;
                align-items: center;
                text-align: center;
                padding: 28px 26px;
                border-radius: 28px;
                background: linear-gradient(145deg, rgba(139, 92, 246, 0.20) 0%, rgba(26, 16, 48, 0.38) 48%, rgba(236, 72, 153, 0.16) 100%);
                backdrop-filter: blur(32px) saturate(1.8);
                -webkit-backdrop-filter: blur(32px) saturate(1.8);
                border: 1px solid rgba(216, 180, 254, 0.26);
                box-shadow: 0 28px 72px rgba(10, 4, 28, 0.5), 0 0 46px rgba(139, 92, 246, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.28);
                overflow: hidden;
                opacity: 0;
                transform: translate3d(0, 48px, 0) scale(0.93);
                transition:
                    transform 0.34s cubic-bezier(0.4, 0, 0.2, 1),
                    opacity 0.28s ease;
                will-change: transform, opacity;
            }
            .af-focus-overlay.open .af-focus-left {
                opacity: 1;
                transform: translate3d(0, 0, 0) scale(1);
                transition:
                    transform 0.62s cubic-bezier(0.22, 1, 0.36, 1) 0.05s,
                    opacity 0.52s ease 0.05s;
            }
            .af-focus-left::before {
                content: '';
                position: absolute;
                top: 0; left: 14%; right: 14%; height: 1px;
                background: linear-gradient(90deg, transparent, rgba(192, 132, 252, 0.72), rgba(244, 114, 182, 0.65), rgba(125, 211, 252, 0.55), transparent);
                pointer-events: none;
            }
            .af-focus-cover {
                position: relative;
                width: min(290px, 68vw);
                height: min(290px, 68vw);
                border-radius: 22px;
                overflow: hidden;
                background: linear-gradient(135deg, rgba(139,92,246,0.28), rgba(236,72,153,0.18));
                border: 1px solid rgba(233,213,255,0.28);
                box-shadow: 0 18px 46px rgba(10,4,28,0.52), 0 0 24px rgba(168,85,247,0.16), inset 0 1px 0 rgba(255,255,255,0.3);
                display: flex;
                align-items: center;
                justify-content: center;
                margin-bottom: 20px;
                color: #e9d5ff;
                transform: scale(0.93);
                transition: transform 0.65s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.65s ease;
                will-change: transform;
            }
            .af-focus-overlay.is-playing .af-focus-cover {
                transform: scale(1);
                box-shadow: 0 28px 72px rgba(10,4,28,0.62), 0 0 48px rgba(192,132,252,0.34), inset 0 1px 0 rgba(255,255,255,0.36);
            }
            .af-focus-cover-img,
            .af-focus-cover-fallback {
                position: absolute;
                inset: 0;
                width: 100%;
                height: 100%;
                object-fit: cover;
                opacity: 0;
                transform: scale(1.05);
                transition:
                    opacity 0.44s cubic-bezier(0.22, 1, 0.36, 1),
                    transform 0.56s cubic-bezier(0.22, 1, 0.36, 1);
                will-change: opacity, transform;
            }
            .af-focus-cover-fallback {
                display: flex;
                align-items: center;
                justify-content: center;
            }
            .af-focus-cover-img.is-visible,
            .af-focus-cover-fallback.is-visible {
                opacity: 1;
                transform: scale(1);
            }
            .af-focus-meta {
                width: 100%;
                margin-bottom: 16px;
            }
            .af-focus-meta.is-swapping {
                animation: afMetaSwap 0.38s cubic-bezier(0.22, 1, 0.36, 1) both;
            }
            @keyframes afMetaSwap {
                0% { opacity: 0; transform: translate3d(0, 8px, 0); }
                100% { opacity: 1; transform: translate3d(0, 0, 0); }
            }
            .af-focus-title-row {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 10px;
                max-width: 100%;
                margin-bottom: 4px;
            }
            .af-focus-title {
                font-size: 1.46em;
                font-weight: 800;
                color: #fff;
                line-height: 1.22;
                overflow-wrap: anywhere;
            }
            .af-focus-like {
                width: 34px;
                height: 34px;
                flex-shrink: 0;
                border-radius: 50%;
                border: 1px solid transparent;
                background: transparent;
                color: rgba(255, 255, 255, 0.56);
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), background 0.2s ease, border-color 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;
            }
            .af-focus-like:hover {
                transform: scale(1.12);
                background: rgba(255, 255, 255, 0.12);
                border-color: rgba(255, 255, 255, 0.22);
                color: #fbcfe8;
            }
            .af-focus-like.liked {
                color: #f472b6;
                background: rgba(244, 114, 182, 0.16);
                border-color: rgba(244, 114, 182, 0.32);
                box-shadow: 0 0 18px rgba(244, 114, 182, 0.32), inset 0 1px 1px rgba(255, 255, 255, 0.32);
            }
            .af-focus-like.pop {
                animation: afLikePop 0.36s cubic-bezier(0.22, 1, 0.36, 1);
            }
            @keyframes afLikePop {
                0% { transform: scale(1); }
                45% { transform: scale(1.26); }
                100% { transform: scale(1); }
            }
            .af-focus-artist { font-size: 1.02em; color: #e9d5ff; cursor: pointer; }
            .af-focus-artist:hover { text-decoration: underline; }
            .af-focus-progress { width: 100%; margin-bottom: 18px; }
            .af-focus-bar-wrap {
                position: relative;
                width: 100%;
                height: 20px;
                display: flex;
                align-items: center;
                cursor: pointer;
                touch-action: none;
            }
            .af-focus-hover-time {
                position: absolute;
                bottom: calc(100% + 6px);
                left: 0;
                transform: translateX(-50%) translateY(4px) scale(0.94);
                padding: 4px 9px;
                border-radius: 9px;
                background: rgba(20, 13, 40, 0.88);
                backdrop-filter: blur(16px);
                -webkit-backdrop-filter: blur(16px);
                border: 1px solid rgba(216, 180, 254, 0.34);
                box-shadow: 0 10px 24px rgba(8, 3, 22, 0.5);
                color: #fff;
                font-size: 0.76em;
                font-weight: 600;
                font-variant-numeric: tabular-nums;
                line-height: 1.2;
                white-space: nowrap;
                pointer-events: none;
                opacity: 0;
                transition: opacity 0.16s ease, transform 0.16s cubic-bezier(0.22, 1, 0.36, 1);
                z-index: 6;
            }
            .af-focus-bar-wrap.hovering .af-focus-hover-time,
            .af-focus-bar-wrap.dragging .af-focus-hover-time {
                opacity: 1;
                transform: translateX(-50%) translateY(0) scale(1);
            }
            .af-focus-bar {
                position: relative;
                width: 100%;
                height: 6px;
                border-radius: 999px;
                background: rgba(216,180,254,0.2);
                box-shadow: inset 0 1px 2px rgba(0,0,0,0.35);
                transition: height 0.2s cubic-bezier(0.22, 1, 0.36, 1);
            }
            .af-focus-bar-wrap:hover .af-focus-bar,
            .af-focus-bar-wrap.dragging .af-focus-bar {
                height: 8px;
            }
            .af-focus-fill {
                position: relative;
                height: 100%;
                width: 0%;
                border-radius: 999px;
                background: linear-gradient(90deg, #8b5cf6, #e879f9, #7dd3fc);
                box-shadow: 0 0 14px rgba(232,121,249,0.75);
                transition: width 0.12s linear;
            }
            .af-focus-bar-wrap.dragging .af-focus-fill {
                transition: none;
            }
            .af-focus-thumb {
                position: absolute;
                right: -7px;
                top: 50%;
                width: 14px;
                height: 14px;
                border-radius: 50%;
                background: #ffffff;
                box-shadow: 0 0 14px rgba(232, 121, 249, 0.9), 0 2px 6px rgba(0, 0, 0, 0.45);
                transform: translateY(-50%) scale(0);
                transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1);
                pointer-events: none;
            }
            .af-focus-bar-wrap:hover .af-focus-thumb,
            .af-focus-bar-wrap.dragging .af-focus-thumb {
                transform: translateY(-50%) scale(1);
            }
            .af-focus-times { display: flex; justify-content: space-between; font-size: 0.78em; color: #e9d5ff; margin-top: 3px; font-variant-numeric: tabular-nums; }
            .af-focus-controls { display: flex; align-items: center; justify-content: center; gap: 14px; padding-bottom: 6px; }
            .af-focus-btn {
                position: relative;
                width: 46px; height: 46px; border-radius: 50%;
                border: 1px solid transparent;
                background: transparent;
                color: rgba(255, 255, 255, 0.92);
                cursor: pointer;
                display: inline-flex; align-items: center; justify-content: center;
                transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1), background 0.2s ease, border-color 0.2s ease, color 0.18s ease, box-shadow 0.2s ease;
            }
            .af-focus-btn svg { width: 22px; height: 22px; }
            .af-focus-btn:hover {
                color: #ffffff;
                background: rgba(192, 132, 252, 0.18);
                border-color: rgba(216, 180, 254, 0.34);
                box-shadow: 0 8px 22px rgba(10, 4, 28, 0.2), 0 0 20px rgba(168, 85, 247, 0.4), inset 0 1px 1px rgba(255, 255, 255, 0.38);
                transform: scale(1.08);
            }
            .af-focus-btn:active { transform: scale(0.92); }
            .af-focus-btn-sm {
                width: 40px;
                height: 40px;
                color: rgba(255, 255, 255, 0.80);
            }
            .af-focus-btn-sm svg { width: 17px; height: 17px; }
            .af-focus-btn-sm:hover {
                color: #ffffff;
                background: rgba(192, 132, 252, 0.18);
                border-color: rgba(216, 180, 254, 0.34);
                box-shadow: 0 8px 22px rgba(10, 4, 28, 0.2), 0 0 20px rgba(168, 85, 247, 0.4), inset 0 1px 1px rgba(255, 255, 255, 0.38);
            }
            .af-focus-btn-sm.active {
                color: #f3e8ff;
                background: linear-gradient(135deg, rgba(192, 132, 252, 0.32), rgba(139, 92, 246, 0.16));
                border-color: rgba(216, 180, 254, 0.42);
                box-shadow: 0 6px 18px rgba(10, 4, 28, 0.18), 0 0 18px rgba(168, 85, 247, 0.45), inset 0 1px 1px rgba(255, 255, 255, 0.45);
            }
            .af-focus-btn-sm.active::after {
                content: '';
                position: absolute;
                bottom: -8px;
                left: 50%;
                width: 4px;
                height: 4px;
                border-radius: 50%;
                background: #e9d5ff;
                transform: translateX(-50%);
                box-shadow: 0 0 10px rgba(192, 132, 252, 0.95);
            }
            .af-focus-btn.play {
                width: 64px; height: 64px;
                color: #ffffff;
                background: linear-gradient(145deg, rgba(216, 180, 254, 0.42) 0%, rgba(139, 92, 246, 0.30) 50%, rgba(192, 132, 252, 0.40) 100%);
                backdrop-filter: blur(26px) saturate(2);
                -webkit-backdrop-filter: blur(26px) saturate(2);
                border: 1px solid rgba(233, 213, 255, 0.55);
                box-shadow: 0 14px 36px rgba(10, 4, 28, 0.34), 0 0 30px rgba(168, 85, 247, 0.55), 0 0 60px rgba(139, 92, 246, 0.28), inset 0 1.5px 1px rgba(255, 255, 255, 0.65), inset 0 -2px 6px rgba(192, 132, 252, 0.25);
            }
            .af-focus-btn.play svg { width: 25px; height: 25px; filter: drop-shadow(0 0 6px rgba(233, 213, 255, 0.8)); }
            .af-focus-btn.play:hover {
                background: linear-gradient(145deg, rgba(216, 180, 254, 0.55) 0%, rgba(139, 92, 246, 0.40) 50%, rgba(192, 132, 252, 0.52) 100%);
                border-color: rgba(243, 232, 255, 0.72);
                box-shadow: 0 16px 40px rgba(10, 4, 28, 0.38), 0 0 38px rgba(168, 85, 247, 0.72), 0 0 76px rgba(139, 92, 246, 0.38), inset 0 1.5px 1px rgba(255, 255, 255, 0.78);
                transform: scale(1.07);
            }
            .af-focus-overlay.is-playing .af-focus-btn.play {
                animation: afAmethystPulse 2.8s ease-in-out infinite;
            }
            .af-focus-overlay.is-playing .af-focus-btn.play:hover { animation: none; }
            @keyframes afAmethystPulse {
                0%, 100% { box-shadow: 0 14px 36px rgba(10, 4, 28, 0.34), 0 0 26px rgba(168, 85, 247, 0.45), 0 0 52px rgba(139, 92, 246, 0.22), inset 0 1.5px 1px rgba(255, 255, 255, 0.65), inset 0 -2px 6px rgba(192, 132, 252, 0.25); }
                50% { box-shadow: 0 14px 36px rgba(10, 4, 28, 0.34), 0 0 40px rgba(192, 132, 252, 0.75), 0 0 80px rgba(139, 92, 246, 0.42), inset 0 1.5px 1px rgba(255, 255, 255, 0.7), inset 0 -2px 6px rgba(192, 132, 252, 0.35); }
            }
            .af-focus-btn.play:active { transform: scale(0.94); }
            .af-focus-lyrics-body.is-entering {
                animation: afLyricsEnter 0.42s cubic-bezier(0.22, 1, 0.36, 1) both;
            }
            @keyframes afLyricsEnter {
                0% { opacity: 0; transform: translate3d(0, 10px, 0); }
                100% { opacity: 1; transform: translate3d(0, 0, 0); }
            }

            .af-focus-lyrics-panel {
                position: relative;
                display: flex; flex-direction: column; height: 100%; max-height: 74vh; min-height: 280px;
                background: linear-gradient(145deg, rgba(56, 189, 248, 0.11) 0%, rgba(28, 17, 54, 0.40) 45%, rgba(168, 85, 247, 0.20) 78%, rgba(236, 72, 153, 0.16) 100%);
                backdrop-filter: blur(32px) saturate(1.85);
                -webkit-backdrop-filter: blur(32px) saturate(1.85);
                border: 1px solid rgba(216, 180, 254, 0.26);
                box-shadow: 0 28px 72px rgba(10, 4, 28, 0.5), 0 0 46px rgba(168, 85, 247, 0.15), inset 0 1px 0 rgba(255, 255, 255, 0.28);
                border-radius: 28px;
                padding: 18px 24px;
                overflow: hidden;
                opacity: 0;
                transform: translate3d(0, 62px, 0) scale(0.94);
                transition:
                    transform 0.34s cubic-bezier(0.4, 0, 0.2, 1),
                    opacity 0.26s ease;
                will-change: transform, opacity;
            }
            .af-focus-overlay.open .af-focus-lyrics-panel {
                opacity: 1;
                transform: translate3d(0, 0, 0) scale(1);
                transition:
                    transform 0.68s cubic-bezier(0.22, 1, 0.36, 1) 0.11s,
                    opacity 0.56s ease 0.11s;
            }
            .af-focus-lyrics-panel::before {
                content: '';
                position: absolute;
                top: 0; left: 12%; right: 12%; height: 1px;
                background: linear-gradient(90deg, transparent, rgba(125, 211, 252, 0.6), rgba(192, 132, 252, 0.72), rgba(244, 114, 182, 0.65), transparent);
                pointer-events: none;
            }
            .af-focus-right-toggle {
                position: absolute;
                top: 14px;
                right: 14px;
                z-index: 8;
                width: 40px;
                height: 40px;
                border-radius: 50%;
                border: 1px solid rgba(233, 213, 255, 0.42);
                background: linear-gradient(145deg, rgba(216, 180, 254, 0.28) 0%, rgba(139, 92, 246, 0.20) 52%, rgba(192, 132, 252, 0.26) 100%);
                backdrop-filter: blur(22px) saturate(1.9);
                -webkit-backdrop-filter: blur(22px) saturate(1.9);
                box-shadow: 0 8px 24px rgba(10, 4, 28, 0.28), 0 0 18px rgba(168, 85, 247, 0.28), inset 0 1px 1px rgba(255, 255, 255, 0.52), inset 0 -1px 3px rgba(192, 132, 252, 0.18);
                color: #ffffff;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1), background 0.2s ease, border-color 0.2s ease, color 0.18s ease, box-shadow 0.2s ease;
            }
            .af-focus-right-toggle:hover {
                transform: scale(1.07);
                color: #fff;
                background: linear-gradient(145deg, rgba(216, 180, 254, 0.44) 0%, rgba(139, 92, 246, 0.32) 52%, rgba(192, 132, 252, 0.42) 100%);
                border-color: rgba(243, 232, 255, 0.64);
                box-shadow: 0 10px 28px rgba(10, 4, 28, 0.34), 0 0 26px rgba(168, 85, 247, 0.48), inset 0 1px 1px rgba(255, 255, 255, 0.65);
            }
            .af-focus-right-toggle.is-queue {
                color: #ffffff;
                background: linear-gradient(145deg, rgba(216, 180, 254, 0.48) 0%, rgba(139, 92, 246, 0.36) 52%, rgba(192, 132, 252, 0.46) 100%);
                border-color: rgba(243, 232, 255, 0.68);
                box-shadow: 0 10px 28px rgba(10, 4, 28, 0.34), 0 0 30px rgba(168, 85, 247, 0.58), inset 0 1px 1px rgba(255, 255, 255, 0.68);
            }
            .af-focus-queue-body {
                display: none;
                flex-direction: column;
                gap: 6px;
                flex: 1;
                min-height: 0;
                overflow-y: auto;
                overflow-x: hidden;
                overscroll-behavior: contain;
                padding: 46px 4px 16px;
                scrollbar-width: none;
                -ms-overflow-style: none;
                -webkit-mask-image: linear-gradient(to bottom, transparent 0%, #000 8%, #000 92%, transparent 100%);
                mask-image: linear-gradient(to bottom, transparent 0%, #000 8%, #000 92%, transparent 100%);
            }
            .af-focus-queue-body::-webkit-scrollbar {
                display: none;
                width: 0;
                height: 0;
            }
            .af-focus-queue-body.active {
                display: flex;
                animation: afLyricsEnter 0.36s cubic-bezier(0.22, 1, 0.36, 1) both;
            }
            .af-fq-item {
                display: flex;
                align-items: center;
                gap: 12px;
                padding: 9px 12px;
                border-radius: 15px;
                border: 1px solid transparent;
                background: rgba(255, 255, 255, 0.04);
                cursor: pointer;
                transition: background 0.16s ease, border-color 0.16s ease, transform 0.16s ease;
            }
            .af-fq-item:hover {
                background: rgba(168, 85, 247, 0.16);
                border-color: rgba(216, 180, 254, 0.24);
            }
            .af-fq-item.active {
                background: linear-gradient(135deg, rgba(139, 92, 246, 0.34), rgba(236, 72, 153, 0.22));
                border-color: rgba(233, 213, 255, 0.4);
                box-shadow: 0 8px 24px rgba(139, 92, 246, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.24);
            }
            .af-fq-item.dragging { opacity: 0.4; }
            .af-fq-item.drag-over { border-top: 2px solid #e9d5ff; }
            .af-fq-num {
                width: 22px;
                text-align: center;
                font-size: 0.8em;
                font-weight: 700;
                color: rgba(233, 213, 255, 0.65);
                flex-shrink: 0;
                font-variant-numeric: tabular-nums;
            }
            .af-fq-thumb {
                width: 40px;
                height: 40px;
                border-radius: 10px;
                overflow: hidden;
                flex-shrink: 0;
                background: rgba(124, 58, 237, 0.28);
                display: flex;
                align-items: center;
                justify-content: center;
                color: #e9d5ff;
            }
            .af-fq-thumb img { width: 100%; height: 100%; object-fit: cover; }
            .af-fq-meta { flex: 1; min-width: 0; }
            .af-fq-title {
                font-size: 0.92em;
                font-weight: 600;
                color: #fff;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            .af-fq-artist {
                font-size: 0.78em;
                color: rgba(233, 213, 255, 0.72);
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
                margin-top: 1px;
            }
            .af-fq-dur {
                font-size: 0.76em;
                color: rgba(233, 213, 255, 0.65);
                font-variant-numeric: tabular-nums;
                flex-shrink: 0;
            }
            .af-fq-remove {
                width: 26px;
                height: 26px;
                border-radius: 50%;
                border: none;
                background: transparent;
                color: rgba(233, 213, 255, 0.55);
                font-size: 1.1em;
                line-height: 1;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                opacity: 0;
                transition: opacity 0.14s ease, background 0.14s ease, color 0.14s ease;
                flex-shrink: 0;
            }
            .af-fq-item:hover .af-fq-remove { opacity: 1; }
            .af-fq-remove:hover { background: rgba(244, 63, 94, 0.24); color: #ffe4e6; }
            .af-focus-lyrics-body {
                position: relative;
                flex: 1;
                overflow-y: auto;
                overflow-x: hidden;
                overscroll-behavior: contain;
                padding: 24px 8px 28px;
                white-space: pre-wrap;
                text-align: center;
                line-height: 1.65;
                font-size: 1.1em;
                color: rgba(248, 247, 255, 0.84);
                scrollbar-width: none;
                -ms-overflow-style: none;
                -webkit-mask-image: linear-gradient(to bottom, transparent 0%, #000 12%, #000 84%, transparent 100%);
                mask-image: linear-gradient(to bottom, transparent 0%, #000 12%, #000 84%, transparent 100%);
            }
            .af-focus-lyrics-body.is-synced {
                padding-top: 26%;
                padding-bottom: 34%;
            }
            .af-lyrics-status {
                min-height: 200px;
                height: 100%;
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 10px;
                padding: 24px 16px;
                text-align: center;
                color: rgba(248, 247, 255, 0.72);
                font-size: 0.96em;
                line-height: 1.5;
            }
            .af-focus-lyrics-body::-webkit-scrollbar {
                display: none;
                width: 0;
                height: 0;
            }
            .af-lrc-line {
                display: block;
                width: fit-content;
                max-width: 100%;
                padding: 11px 22px;
                margin: 7px auto;
                border-radius: 18px;
                border: 1px solid transparent;
                cursor: pointer;
                font-size: 1.28em;
                font-weight: 700;
                line-height: 1.38;
                letter-spacing: -0.015em;
                text-align: center;
                color: rgba(248, 247, 255, 0.96);
                opacity: 0.36;
                filter: blur(0.85px);
                transform-origin: center center;
                transform: translate3d(0, 2px, 0) scale(0.92);
                transition:
                    transform 0.62s cubic-bezier(0.22, 1, 0.36, 1),
                    opacity 0.55s cubic-bezier(0.22, 1, 0.36, 1),
                    filter 0.55s cubic-bezier(0.22, 1, 0.36, 1),
                    background 0.5s ease,
                    border-color 0.5s ease,
                    box-shadow 0.5s ease,
                    text-shadow 0.5s ease;
                will-change: transform, opacity, filter;
            }
            .af-lrc-line.past {
                opacity: 0.22;
                filter: blur(1.1px);
                transform: translate3d(0, -3px, 0) scale(0.90);
            }
            .af-lrc-line.near {
                opacity: 0.56;
                filter: blur(0.3px);
                transform: translate3d(0, 0, 0) scale(0.95);
            }
            .af-lrc-line:hover {
                opacity: 0.9;
                filter: blur(0);
                background: rgba(168, 85, 247, 0.12);
            }
            .af-lrc-line.active {
                opacity: 1;
                filter: blur(0);
                transform: translate3d(0, 0, 0) scale(1);
                color: #ffffff;
                text-shadow: 0 0 26px rgba(233, 213, 255, 0.55);
                background: linear-gradient(135deg, rgba(139, 92, 246, 0.34), rgba(236, 72, 153, 0.22));
                border-color: rgba(233, 213, 255, 0.38);
                box-shadow: 0 10px 28px rgba(139, 92, 246, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.28);
            }

            @media (max-width: 860px) {
                .af-focus-main { grid-template-columns: 1fr; overflow-y: auto; overscroll-behavior: contain; gap: 22px; padding: 12px 18px 28px; }
                .af-focus-left { padding: 20px 18px; }
                .af-focus-cover { width: 200px; height: 200px; }
                .af-focus-lyrics-panel { max-height: 44vh; }
            }

            /* ==================== Кастомные стеклянные выпадающие списки (Amethyst Liquid Glass) ==================== */
            select.af-native-select-hidden {
                position: absolute !important;
                width: 1px !important;
                height: 1px !important;
                padding: 0 !important;
                margin: -1px !important;
                overflow: hidden !important;
                clip: rect(0, 0, 0, 0) !important;
                clip-path: inset(50%) !important;
                white-space: nowrap !important;
                border: 0 !important;
                opacity: 0 !important;
                pointer-events: none !important;
            }
            .af-gs-wrap {
                position: relative;
                display: inline-flex;
                align-items: stretch;
                flex-shrink: 0;
                max-width: 100%;
            }
            .af-gs-trigger {
                position: relative;
                overflow: hidden;
                display: inline-flex;
                align-items: center;
                justify-content: space-between;
                gap: 12px;
                min-width: 158px;
                max-width: 100%;
                padding: 11px 16px 11px 18px;
                border-radius: 999px;
                background: rgba(16, 12, 28, 0.54);
                backdrop-filter: blur(20px) saturate(1.25);
                -webkit-backdrop-filter: blur(20px) saturate(1.25);
                border: 1px solid rgba(255, 255, 255, 0.11);
                box-shadow: 0 4px 16px rgba(0, 0, 0, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.09);
                color: rgba(248, 245, 255, 0.92);
                font-family: inherit;
                font-size: 0.92em;
                font-weight: 500;
                line-height: 1.3;
                cursor: pointer;
                outline: none;
                text-align: left;
                transition: background 0.22s ease, border-color 0.22s ease, box-shadow 0.22s ease, color 0.2s ease;
            }
            .af-gs-trigger:hover {
                background: rgba(24, 18, 42, 0.66);
                border-color: rgba(216, 180, 254, 0.24);
                color: #ffffff;
                box-shadow: 0 6px 20px rgba(0, 0, 0, 0.30), inset 0 1px 0 rgba(255, 255, 255, 0.13);
            }
            .af-gs-trigger:focus-visible {
                border-color: rgba(216, 180, 254, 0.38);
                box-shadow: 0 0 0 2px rgba(157, 92, 255, 0.16), 0 6px 20px rgba(0, 0, 0, 0.30);
            }
            .af-gs-wrap.has-value .af-gs-trigger {
                background: rgba(124, 58, 237, 0.14);
                border-color: rgba(192, 132, 252, 0.30);
                color: #ffffff;
            }
            .af-gs-wrap.open .af-gs-trigger {
                background: rgba(26, 18, 48, 0.74);
                border-color: rgba(216, 180, 254, 0.38);
                color: #ffffff;
                box-shadow: 0 0 0 2px rgba(157, 92, 255, 0.14), 0 10px 26px rgba(0, 0, 0, 0.36), inset 0 1px 0 rgba(255, 255, 255, 0.14);
            }
            .af-gs-wrap.af-gs-compact .af-gs-trigger {
                min-width: 144px;
                padding: 6px 12px 6px 14px;
                font-size: 0.84em;
            }
            .af-gs-label {
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
                min-width: 0;
            }
            .af-gs-chevron {
                width: 14px;
                height: 14px;
                flex-shrink: 0;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                color: rgba(216, 206, 238, 0.62);
                transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), color 0.2s ease;
            }
            .af-gs-wrap.open .af-gs-chevron {
                transform: rotate(180deg);
                color: rgba(233, 213, 255, 0.94);
            }
            .af-gs-menu {
                position: fixed;
                z-index: 100017;
                min-width: 184px;
                max-width: min(320px, calc(100vw - 24px));
                max-height: 290px;
                overflow-y: auto;
                overflow-x: hidden;
                padding: 5px;
                border-radius: 16px;
                background: rgba(14, 10, 26, 0.82);
                backdrop-filter: blur(26px) saturate(1.3);
                -webkit-backdrop-filter: blur(26px) saturate(1.3);
                border: 1px solid rgba(255, 255, 255, 0.12);
                box-shadow: 0 18px 46px rgba(0, 0, 0, 0.58), inset 0 1px 0 rgba(255, 255, 255, 0.11);
                opacity: 0;
                visibility: hidden;
                pointer-events: none;
                transform-origin: top center;
                transform: translateY(-6px) scale(0.97);
                transition: opacity 0.2s cubic-bezier(0.22, 1, 0.36, 1), transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), visibility 0.2s ease;
                scrollbar-width: thin;
                scrollbar-color: rgba(255, 255, 255, 0.18) transparent;
            }
            .af-gs-menu.flip-up {
                transform-origin: bottom center;
                transform: translateY(6px) scale(0.97);
            }
            .af-gs-menu.open {
                opacity: 1;
                visibility: visible;
                pointer-events: auto;
                transform: translateY(0) scale(1);
            }
            .af-gs-option {
                width: 100%;
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 12px;
                padding: 8px 12px;
                margin: 1px 0;
                border-radius: 11px;
                border: 1px solid transparent;
                background: transparent;
                color: rgba(236, 232, 248, 0.80);
                font-family: inherit;
                font-size: 0.90em;
                font-weight: 500;
                text-align: left;
                cursor: pointer;
                outline: none;
                transition: background 0.16s ease, border-color 0.16s ease, color 0.16s ease;
            }
            .af-gs-option:hover,
            .af-gs-option:focus-visible {
                background: rgba(255, 255, 255, 0.07);
                color: #ffffff;
            }
            .af-gs-option.selected {
                background: rgba(139, 92, 246, 0.20);
                border-color: rgba(192, 132, 252, 0.24);
                color: #ffffff;
                font-weight: 600;
            }
            .af-gs-option.disabled {
                opacity: 0.42;
                pointer-events: none;
            }
            .af-gs-opt-text {
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
                min-width: 0;
            }
            .af-gs-check {
                width: 14px;
                height: 14px;
                flex-shrink: 0;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                color: #d8b4fe;
                opacity: 0;
                transform: scale(0.75);
                transition: opacity 0.16s ease, transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
            }
            .af-gs-option.selected .af-gs-check {
                opacity: 1;
                transform: scale(1);
            }
            @media (max-width: 640px) {
                .filters .af-gs-wrap,
                .library-toolbar .af-gs-wrap {
                    flex: 1 1 150px;
                }
                .filters .af-gs-trigger,
                .library-toolbar .af-gs-trigger {
                    width: 100%;
                }
            }
        `;
        document.head.appendChild(style);
    }

    // Блокируем прокрутку страницы под открытым Focus Mode или глобальным поиском
    function updateBodyScrollLock() {
        const focusEl = document.getElementById('amethystFocusOverlay');
        const searchEl = document.getElementById('amethystSearchModal');
        const locked = Boolean((focusEl && focusEl.classList.contains('open')) || (searchEl && searchEl.classList.contains('open')));
        document.documentElement.style.overflow = locked ? 'hidden' : '';
        document.body.style.overflow = locked ? 'hidden' : '';
    }

    // Вставляем кнопку глобального поиска в верхнюю шапку .navbar (вместо мини-плеера)
    function mountNavbarSearchButton(openSearchFn) {
        const nav = document.querySelector('.navbar');
        if (!nav || nav.querySelector('.af-nav-search-btn')) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'af-nav-search-btn';
        btn.title = 'Глобальный поиск (Ctrl+K)';
        btn.setAttribute('aria-label', 'Глобальный поиск');
        btn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`;
        btn.addEventListener('click', openSearchFn);
        const navLinks = nav.querySelector('#navLinks') || nav.querySelector('.hamburger');
        if (navLinks) nav.insertBefore(btn, navLinks);
        else nav.appendChild(btn);
    }

    function mountOverlays() {
        if (!document.getElementById('amethystSearchModal')) {
            const el = document.createElement('div');
            el.id = 'amethystSearchModal';
            el.className = 'af-overlay';
            el.innerHTML = `
                <div class="af-search-box" role="dialog" aria-modal="true" aria-label="Глобальный поиск">
                    <div class="af-search-head">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#c084fc" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                        <input type="text" id="afSearchInput" class="af-search-input" placeholder="Поиск артистов, альбомов, треков и плейлистов..." autocomplete="off">
                        <span class="af-kbd">ESC</span>
                    </div>
                    <div id="afSearchResults" class="af-search-results">
                        <div class="af-search-empty">Начните вводить название трека, артиста, альбома или плейлиста</div>
                    </div>
                </div>
            `;
            document.body.appendChild(el);
        }

        if (!document.getElementById('amethystSleepPopover')) {
            const el = document.createElement('div');
            el.id = 'amethystSleepPopover';
            el.className = 'af-sleep-popover';
            el.setAttribute('role', 'dialog');
            el.setAttribute('aria-label', 'Таймер сна');
            el.innerHTML = `
                <div class="af-sleep-head">
                    <span>Таймер сна</span>
                    <span id="afSleepStatus" class="af-sleep-status">Выкл</span>
                </div>
                <div class="af-pills" id="afSleepPills">
                    <button type="button" class="af-pill af-sleep-pill" data-sleep="off">Выкл</button>
                    <button type="button" class="af-pill af-sleep-pill" data-sleep="15">15 мин</button>
                    <button type="button" class="af-pill af-sleep-pill" data-sleep="30">30 мин</button>
                    <button type="button" class="af-pill af-sleep-pill" data-sleep="60">60 мин</button>
                    <button type="button" class="af-pill af-sleep-pill" data-sleep="track">До конца трека</button>
                </div>
            `;
            document.body.appendChild(el);
        }

        if (!document.getElementById('amethystFocusOverlay')) {
            const el = document.createElement('div');
            el.id = 'amethystFocusOverlay';
            el.className = 'af-focus-overlay';
            el.innerHTML = `
                <div class="af-focus-bg" id="afFocusBg"></div>
                <div class="af-focus-top">
                    <button type="button" class="af-close-btn" id="afFocusClose" aria-label="Свернуть">×</button>
                </div>
                <div class="af-focus-main">
                    <div class="af-focus-left">
                        <div class="af-focus-cover" id="afFocusCover"></div>
                        <div class="af-focus-meta" id="afFocusMeta">
                            <div class="af-focus-title-row">
                                <div class="af-focus-title" id="afFocusTitle">Выберите трек</div>
                                <button type="button" class="af-focus-like" id="afFocusLike" aria-label="В избранное" title="В избранное"></button>
                            </div>
                            <div class="af-focus-artist" id="afFocusArtist">Amethyst Music</div>
                        </div>
                        <div class="af-focus-progress">
                            <div class="af-focus-bar-wrap" id="afFocusBarWrap">
                                <div class="af-focus-hover-time" id="afFocusHoverTime">0:00</div>
                                <div class="af-focus-bar" id="afFocusBar">
                                    <div class="af-focus-fill" id="afFocusFill">
                                        <span class="af-focus-thumb"></span>
                                    </div>
                                </div>
                            </div>
                            <div class="af-focus-times">
                                <span id="afFocusCur">0:00</span>
                                <span id="afFocusDur">0:00</span>
                            </div>
                        </div>
                        <div class="af-focus-controls">
                            <button type="button" class="af-focus-btn af-focus-btn-sm" id="afFocusShuffle" aria-label="Случайный порядок" title="Случайный порядок"></button>
                            <button type="button" class="af-focus-btn" id="afFocusPrev" aria-label="Предыдущий"></button>
                            <button type="button" class="af-focus-btn play" id="afFocusPlay" aria-label="Воспроизведение"></button>
                            <button type="button" class="af-focus-btn" id="afFocusNext" aria-label="Следующий"></button>
                            <button type="button" class="af-focus-btn af-focus-btn-sm" id="afFocusRepeat" aria-label="Повтор" title="Повтор"></button>
                        </div>
                    </div>
                    <div class="af-focus-lyrics-panel">
                        <button type="button" class="af-focus-right-toggle" id="afFocusRightToggle" aria-label="Очередь" title="Показать очередь"></button>
                        <div class="af-focus-lyrics-body" id="afFocusLyricsBody">Выберите трек, чтобы увидеть текст.</div>
                        <div class="af-focus-queue-body" id="afFocusQueueBody"></div>
                    </div>
                </div>
            `;
            document.body.appendChild(el);
        }
    }

    function initFeatures() {
        const player = window.AmethystPlayer;
        if (!player) return;

        injectStyles();
        mountOverlays();

        // ==================== 1. Глобальный поиск (Ctrl + K + шапка) ====================
        const searchModal = document.getElementById('amethystSearchModal');
        const searchInput = document.getElementById('afSearchInput');
        const searchResults = document.getElementById('afSearchResults');
        let searchTimer = null;
        let lastSearchData = null;

        function openSearch() {
            searchModal.classList.add('open');
            updateBodyScrollLock();
            setTimeout(() => { searchInput.focus(); searchInput.select(); }, 20);
        }
        function closeSearch() {
            searchModal.classList.remove('open');
            updateBodyScrollLock();
        }

        mountNavbarSearchButton(openSearch);

        // ==================== 1.5. Стеклянные выпадающие списки (<select>) ====================
        let glassSelectMenu = document.getElementById('afGlassSelectMenu');
        if (!glassSelectMenu) {
            glassSelectMenu = document.createElement('div');
            glassSelectMenu.id = 'afGlassSelectMenu';
            glassSelectMenu.className = 'af-gs-menu';
            glassSelectMenu.setAttribute('role', 'listbox');
            document.body.appendChild(glassSelectMenu);
        }

        let activeGlassSelect = null; // { select, wrap, trigger, sync }

        function isGlassSelectOpen() {
            return Boolean(activeGlassSelect && glassSelectMenu.classList.contains('open'));
        }

        function closeGlassSelect(restoreFocus = false) {
            if (!activeGlassSelect) {
                glassSelectMenu.classList.remove('open', 'flip-up');
                return;
            }
            const prevTrigger = activeGlassSelect.trigger;
            activeGlassSelect.wrap.classList.remove('open');
            activeGlassSelect.trigger.setAttribute('aria-expanded', 'false');
            activeGlassSelect = null;
            glassSelectMenu.classList.remove('open', 'flip-up');
            if (restoreFocus && prevTrigger && document.contains(prevTrigger)) {
                prevTrigger.focus({ preventScroll: true });
            }
        }

        function positionGlassSelectMenu(trigger) {
            const rect = trigger.getBoundingClientRect();
            const minWidth = Math.max(rect.width, 188);
            glassSelectMenu.style.minWidth = `${Math.round(minWidth)}px`;

            const menuHeight = Math.min(glassSelectMenu.scrollHeight || 220, 290);
            const menuWidth = Math.max(minWidth, glassSelectMenu.offsetWidth || minWidth);
            const spaceBelow = window.innerHeight - rect.bottom - 12;
            const spaceAbove = rect.top - 12;
            const flipUp = spaceBelow < menuHeight && spaceAbove > spaceBelow;

            let top = flipUp
                ? Math.max(10, rect.top - menuHeight - 8)
                : Math.min(window.innerHeight - menuHeight - 10, rect.bottom + 8);
            let left = rect.left;
            if (left + menuWidth > window.innerWidth - 12) {
                left = Math.max(12, window.innerWidth - menuWidth - 12);
            }
            if (left < 12) left = 12;

            glassSelectMenu.classList.toggle('flip-up', flipUp);
            glassSelectMenu.style.top = `${Math.round(top)}px`;
            glassSelectMenu.style.left = `${Math.round(left)}px`;
        }

        function renderGlassSelectOptions(entry) {
            const { select, sync } = entry;
            const options = Array.from(select.options || []);
            glassSelectMenu.innerHTML = '';

            options.forEach((opt, idx) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'af-gs-option';
                btn.setAttribute('role', 'option');
                const isSelected = idx === select.selectedIndex;
                if (isSelected) btn.classList.add('selected');
                if (opt.disabled) btn.classList.add('disabled');
                btn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
                btn.dataset.optIndex = String(idx);
                btn.innerHTML = `<span class="af-gs-opt-text">${esc(opt.textContent || '')}</span><span class="af-gs-check" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg></span>`;
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (opt.disabled) return;
                    const changed = select.selectedIndex !== idx || select.value !== opt.value;
                    closeGlassSelect(true);
                    select.selectedIndex = idx;
                    select.value = opt.value;
                    sync();
                    if (changed) {
                        select.dispatchEvent(new Event('change', { bubbles: true }));
                    }
                });
                glassSelectMenu.appendChild(btn);
            });
        }

        function openGlassSelect(entry) {
            if (activeGlassSelect && activeGlassSelect.select === entry.select && glassSelectMenu.classList.contains('open')) {
                closeGlassSelect(false);
                return;
            }
            closeGlassSelect(false);
            activeGlassSelect = entry;
            renderGlassSelectOptions(entry);
            entry.wrap.classList.add('open');
            entry.trigger.setAttribute('aria-expanded', 'true');
            positionGlassSelectMenu(entry.trigger);
            requestAnimationFrame(() => {
                if (activeGlassSelect !== entry) return;
                positionGlassSelectMenu(entry.trigger);
                glassSelectMenu.classList.add('open');
                const selBtn = glassSelectMenu.querySelector('.af-gs-option.selected');
                if (selBtn) selBtn.scrollIntoView({ block: 'nearest' });
            });
        }

        function enhanceSelect(select) {
            if (!select || select.dataset.afGlassBound === '1') return;
            select.dataset.afGlassBound = '1';
            select.classList.add('af-native-select-hidden');
            select.tabIndex = -1;

            const wrap = document.createElement('div');
            wrap.className = 'af-gs-wrap';
            if (select.classList.contains('bulk-playlist-select')) {
                wrap.classList.add('af-gs-compact');
            }

            const trigger = document.createElement('button');
            trigger.type = 'button';
            trigger.className = 'af-gs-trigger';
            trigger.setAttribute('aria-haspopup', 'listbox');
            trigger.setAttribute('aria-expanded', 'false');
            const ariaLabel = select.getAttribute('aria-label');
            if (ariaLabel) trigger.setAttribute('aria-label', ariaLabel);

            const labelSpan = document.createElement('span');
            labelSpan.className = 'af-gs-label';
            const chevronSpan = document.createElement('span');
            chevronSpan.className = 'af-gs-chevron';
            chevronSpan.setAttribute('aria-hidden', 'true');
            chevronSpan.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>`;

            trigger.appendChild(labelSpan);
            trigger.appendChild(chevronSpan);
            wrap.appendChild(trigger);
            select.insertAdjacentElement('afterend', wrap);

            function sync() {
                const opt = select.options[select.selectedIndex] || select.options[0];
                labelSpan.textContent = opt ? opt.textContent : '';
                const isFilterSelect = select.classList.contains('filter-select');
                wrap.classList.toggle('has-value', Boolean(isFilterSelect && select.value));
                wrap.style.display = select.style.display === 'none' ? 'none' : '';
                trigger.disabled = Boolean(select.disabled);
                if (activeGlassSelect && activeGlassSelect.select === select && glassSelectMenu.classList.contains('open')) {
                    renderGlassSelectOptions(entry);
                    positionGlassSelectMenu(trigger);
                }
            }

            const entry = { select, wrap, trigger, sync };

            // Синхронизация при программном select.value = '' (например, resetFilters())
            const valDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
            if (valDesc && valDesc.get && valDesc.set) {
                Object.defineProperty(select, 'value', {
                    configurable: true,
                    get() { return valDesc.get.call(this); },
                    set(v) {
                        valDesc.set.call(this, v);
                        sync();
                    }
                });
            }
            const idxDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'selectedIndex');
            if (idxDesc && idxDesc.get && idxDesc.set) {
                Object.defineProperty(select, 'selectedIndex', {
                    configurable: true,
                    get() { return idxDesc.get.call(this); },
                    set(v) {
                        idxDesc.set.call(this, v);
                        sync();
                    }
                });
            }

            select.addEventListener('change', sync);

            // Отслеживаем динамическое обновление <option> и style.display (loadArtists / updateBulkBarUI)
            const obs = new MutationObserver(() => sync());
            obs.observe(select, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'disabled'] });

            trigger.addEventListener('click', (e) => {
                e.stopPropagation();
                openGlassSelect(entry);
            });

            trigger.addEventListener('keydown', (e) => {
                if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (!isGlassSelectOpen() || activeGlassSelect.select !== select) {
                        openGlassSelect(entry);
                    }
                    const items = Array.from(glassSelectMenu.querySelectorAll('.af-gs-option:not(.disabled)'));
                    const current = glassSelectMenu.querySelector('.af-gs-option.selected') || items[0];
                    if (current) current.focus();
                }
            });

            sync();
        }

        function mountGlassSelects() {
            document.querySelectorAll('select.filter-select, select.library-sort, select.bulk-playlist-select').forEach(enhanceSelect);
        }

        glassSelectMenu.addEventListener('keydown', (e) => {
            const items = Array.from(glassSelectMenu.querySelectorAll('.af-gs-option:not(.disabled)'));
            if (!items.length) return;
            const curIdx = items.indexOf(document.activeElement);
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                items[(curIdx + 1) % items.length].focus();
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                items[(curIdx - 1 + items.length) % items.length].focus();
            } else if (e.key === 'Home') {
                e.preventDefault();
                items[0].focus();
            } else if (e.key === 'End') {
                e.preventDefault();
                items[items.length - 1].focus();
            } else if (e.key === 'Tab') {
                closeGlassSelect(false);
            }
        });

        document.addEventListener('click', (e) => {
            if (!isGlassSelectOpen()) return;
            if (glassSelectMenu.contains(e.target)) return;
            if (activeGlassSelect && activeGlassSelect.wrap.contains(e.target)) return;
            closeGlassSelect(false);
        });

        window.addEventListener('scroll', (e) => {
            if (!isGlassSelectOpen()) return;
            if (e.target && (e.target === glassSelectMenu || glassSelectMenu.contains(e.target))) return;
            closeGlassSelect(false);
        }, true);

        window.addEventListener('resize', () => {
            if (isGlassSelectOpen() && activeGlassSelect) {
                positionGlassSelectMenu(activeGlassSelect.trigger);
            }
        });

        mountGlassSelects();
        window.addEventListener('amethyst:pageload', () => {
            mountNavbarSearchButton(openSearch);
            closeGlassSelect(false);
            mountGlassSelects();
        });

        async function runGlobalSearch(q) {
            if (!q) {
                searchResults.innerHTML = '<div class="af-search-empty">Начните вводить название трека, артиста, альбома или плейлиста</div>';
                return;
            }
            searchResults.innerHTML = '<div class="af-search-empty">Поиск...</div>';
            try {
                const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
                if (!res.ok) throw new Error();
                const data = await res.json();
                lastSearchData = data;
                const chunks = [];

                if (data.userTracks && data.userTracks.length) {
                    chunks.push('<div class="af-search-group-title">Моя медиатека</div>');
                    data.userTracks.forEach((t, idx) => {
                        const cov = player.getCoverUrl(t.cover);
                        chunks.push(`
                            <div class="af-search-item" data-kind="userTrack" data-idx="${idx}">
                                <div class="af-search-thumb">${cov ? `<img src="${esc(cov)}" alt="">` : player.icons.note}</div>
                                <div class="af-search-meta">
                                    <div class="af-search-title">${esc(t.title || t.filename)}</div>
                                    <div class="af-search-sub">${esc(t.artist || '')}${t.album ? ' · ' + esc(t.album) : ''}</div>
                                </div>
                            </div>
                        `);
                    });
                }

                if (data.artists && data.artists.length) {
                    chunks.push('<div class="af-search-group-title">Исполнители</div>');
                    data.artists.forEach((a) => {
                        const cov = player.getCoverUrl(a.image);
                        chunks.push(`
                            <div class="af-search-item" data-kind="artist" data-id="${Number(a.id)}">
                                <div class="af-search-thumb">${cov ? `<img src="${esc(cov)}" alt="">` : player.icons.note}</div>
                                <div class="af-search-meta">
                                    <div class="af-search-title">${esc(a.name)}</div>
                                    <div class="af-search-sub">${esc([a.genre, a.country].filter(Boolean).join(' · '))}</div>
                                </div>
                            </div>
                        `);
                    });
                }

                if (data.albums && data.albums.length) {
                    chunks.push('<div class="af-search-group-title">Альбомы</div>');
                    data.albums.forEach((al) => {
                        const cov = player.getCoverUrl(al.cover);
                        chunks.push(`
                            <div class="af-search-item" data-kind="album" data-artist-id="${Number(al.artist_id)}">
                                <div class="af-search-thumb">${cov ? `<img src="${esc(cov)}" alt="">` : player.icons.note}</div>
                                <div class="af-search-meta">
                                    <div class="af-search-title">${esc(al.title)}</div>
                                    <div class="af-search-sub">${esc(al.artist_name || '')}${al.year ? ' · ' + al.year : ''}</div>
                                </div>
                            </div>
                        `);
                    });
                }

                if (data.catalogTracks && data.catalogTracks.length) {
                    chunks.push('<div class="af-search-group-title">Треки каталога</div>');
                    data.catalogTracks.forEach((ct, idx) => {
                        const cov = player.getCoverUrl(ct.album_cover);
                        chunks.push(`
                            <div class="af-search-item" data-kind="catalogTrack" data-idx="${idx}">
                                <div class="af-search-thumb">${cov ? `<img src="${esc(cov)}" alt="">` : player.icons.note}</div>
                                <div class="af-search-meta">
                                    <div class="af-search-title">${esc(ct.title)}</div>
                                    <div class="af-search-sub">${esc(ct.artist_name)} · ${esc(ct.album_title)}</div>
                                </div>
                            </div>
                        `);
                    });
                }

                if (data.playlists && data.playlists.length) {
                    chunks.push('<div class="af-search-group-title">Плейлисты</div>');
                    data.playlists.forEach((pl) => {
                        chunks.push(`
                            <div class="af-search-item" data-kind="playlist" data-id="${Number(pl.id)}">
                                <div class="af-search-thumb">${player.icons.queue}</div>
                                <div class="af-search-meta">
                                    <div class="af-search-title">${esc(pl.name)}</div>
                                    <div class="af-search-sub">${esc(pl.description || 'Пользовательский плейлист')}</div>
                                </div>
                            </div>
                        `);
                    });
                }

                searchResults.innerHTML = chunks.length
                    ? chunks.join('')
                    : '<div class="af-search-empty">Ничего не найдено</div>';
            } catch (e) {
                searchResults.innerHTML = '<div class="af-search-empty">Ошибка поиска</div>';
            }
        }

        searchInput.addEventListener('input', () => {
            clearTimeout(searchTimer);
            const q = searchInput.value.trim();
            searchTimer = setTimeout(() => runGlobalSearch(q), 180);
        });

        searchModal.addEventListener('click', (e) => {
            if (e.target === searchModal) closeSearch();
        });

        searchResults.addEventListener('click', (e) => {
            const item = e.target.closest('.af-search-item');
            if (!item || !lastSearchData) return;
            const kind = item.getAttribute('data-kind');
            if (kind === 'userTrack') {
                const tr = lastSearchData.userTracks[Number(item.getAttribute('data-idx'))];
                if (tr) player.playTrack(tr);
                closeSearch();
            } else if (kind === 'catalogTrack') {
                const ct = lastSearchData.catalogTracks[Number(item.getAttribute('data-idx'))];
                if (ct) {
                    player.playTrack({
                        id: `cat-${ct.id}`,
                        source: 'catalog',
                        title: ct.title,
                        artist: ct.artist_name,
                        album: ct.album_title,
                        cover: ct.album_cover,
                        previewEndpoint: `/api/tracks/${ct.id}/preview`
                    });
                }
                closeSearch();
            } else if (kind === 'artist') {
                closeSearch();
                player.navigate(`artists.html?artist=${item.getAttribute('data-id')}`);
            } else if (kind === 'album') {
                closeSearch();
                player.navigate(`artists.html?artist=${item.getAttribute('data-artist-id')}`);
            } else if (kind === 'playlist') {
                closeSearch();
                player.navigate('music.html');
            }
        });

        // ==================== 2. Компактный поповер «Таймер сна» ====================
        const sleepPopover = document.getElementById('amethystSleepPopover');
        const sleepStatusEl = document.getElementById('afSleepStatus');

        function syncSleepUI() {
            const sleep = player.getSleepTimer ? player.getSleepTimer() : { mode: 'off', remainingMs: 0 };
            if (sleep.mode === 'track') {
                sleepStatusEl.textContent = 'До конца трека';
            } else if (sleep.mode === 'minutes' && sleep.remainingMs > 0) {
                const sec = Math.ceil(sleep.remainingMs / 1000);
                const m = Math.floor(sec / 60);
                const s = sec % 60;
                sleepStatusEl.textContent = `${m}:${s < 10 ? '0' : ''}${s}`;
            } else {
                sleepStatusEl.textContent = 'Выкл';
            }
            document.querySelectorAll('.af-sleep-pill').forEach(b => {
                const v = b.getAttribute('data-sleep');
                b.classList.toggle('active', (sleep.mode === 'off' && v === 'off') || (sleep.mode === 'track' && v === 'track'));
            });
        }

        function toggleSleepPopover() {
            const willOpen = !sleepPopover.classList.contains('open');
            sleepPopover.classList.toggle('open', willOpen);
            if (willOpen) syncSleepUI();
        }
        function closeSleepPopover() {
            sleepPopover.classList.remove('open');
        }

        document.getElementById('afSleepPills').addEventListener('click', (e) => {
            const btn = e.target.closest('.af-sleep-pill[data-sleep]');
            if (btn && player.setSleepTimer) {
                const v = btn.getAttribute('data-sleep');
                player.setSleepTimer(v === 'off' ? 0 : (v === 'track' ? 'track' : Number(v)));
                syncSleepUI();
            }
        });

        document.addEventListener('click', (e) => {
            if (sleepPopover.classList.contains('open') &&
                !e.target.closest('#amethystSleepPopover') &&
                !e.target.closest('#bbpSleepBtn')) {
                closeSleepPopover();
            }
        });

        // ==================== 3. Полноэкранный режим Focus Mode + Синхр. тексты (LRC) ====================
        const focusOverlay = document.getElementById('amethystFocusOverlay');
        const focusBg = document.getElementById('afFocusBg');
        const focusCover = document.getElementById('afFocusCover');
        const focusMeta = document.getElementById('afFocusMeta');
        const focusTitle = document.getElementById('afFocusTitle');
        const focusArtist = document.getElementById('afFocusArtist');
        const focusLike = document.getElementById('afFocusLike');
        const focusBarWrap = document.getElementById('afFocusBarWrap');
        const focusHoverTime = document.getElementById('afFocusHoverTime');
        const focusFill = document.getElementById('afFocusFill');
        const focusCur = document.getElementById('afFocusCur');
        const focusDur = document.getElementById('afFocusDur');
        const focusShuffle = document.getElementById('afFocusShuffle');
        const focusPlay = document.getElementById('afFocusPlay');
        const focusPrev = document.getElementById('afFocusPrev');
        const focusNext = document.getElementById('afFocusNext');
        const focusRepeat = document.getElementById('afFocusRepeat');
        const focusRightToggle = document.getElementById('afFocusRightToggle');
        const focusLyricsBody = document.getElementById('afFocusLyricsBody');
        const focusQueueBody = document.getElementById('afFocusQueueBody');

        const HEART_OUTLINE_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';
        const HEART_FILLED_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';
        const LYRICS_ICON_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16"/><path d="M4 12h12"/><path d="M4 18h9"/></svg>';

        focusShuffle.innerHTML = player.icons.shuffle;
        focusPrev.innerHTML = player.icons.prev;
        focusNext.innerHTML = player.icons.next;
        focusPlay.innerHTML = player.icons.play;
        focusRepeat.innerHTML = player.icons.repeat;
        focusLike.innerHTML = HEART_OUTLINE_SVG;
        focusRightToggle.innerHTML = player.icons.queue;

        let focusRightMode = 'lyrics'; // 'lyrics' | 'queue'
        let focusQueueDragIdx = -1;

        let currentLrcLines = null;
        let lastActiveLrcIdx = -1;
        let lastLyricsTrackKey = '';
        let lastFocusCoverUrl = null;
        let coverSwapSeq = 0;
        let isFocusSeeking = false;
        let likeRequestInFlight = false;

        let lyricsScrollRaf = 0;
        let manualLyricsScrollUntil = 0;

        // Плавная кастомная прокрутка (easeOutQuart) без рывков нативного scrollTo
        function smoothScrollLyricsTo(targetTop, duration = 640) {
            cancelAnimationFrame(lyricsScrollRaf);
            const startTop = focusLyricsBody.scrollTop;
            const maxScroll = Math.max(0, focusLyricsBody.scrollHeight - focusLyricsBody.clientHeight);
            const clampedTarget = Math.max(0, Math.min(maxScroll, targetTop));
            const delta = clampedTarget - startTop;
            if (Math.abs(delta) < 1) return;
            const startTime = performance.now();
            function step(now) {
                const p = Math.min(1, (now - startTime) / duration);
                const eased = 1 - Math.pow(1 - p, 4);
                focusLyricsBody.scrollTop = startTop + delta * eased;
                if (p < 1) lyricsScrollRaf = requestAnimationFrame(step);
            }
            lyricsScrollRaf = requestAnimationFrame(step);
        }

        // Если пользователь крутит текст вручную — не мешаем ему 3.5 секунды
        focusLyricsBody.addEventListener('wheel', () => {
            cancelAnimationFrame(lyricsScrollRaf);
            manualLyricsScrollUntil = Date.now() + 3500;
        }, { passive: true });
        focusLyricsBody.addEventListener('touchstart', () => {
            cancelAnimationFrame(lyricsScrollRaf);
            manualLyricsScrollUntil = Date.now() + 3500;
        }, { passive: true });

        function triggerLyricsEnterAnimation() {
            focusLyricsBody.classList.remove('is-entering');
            void focusLyricsBody.offsetWidth;
            focusLyricsBody.classList.add('is-entering');
        }

        function setFocusCover(covUrl) {
            const nextUrl = covUrl || '';
            if (nextUrl === lastFocusCoverUrl) return;
            lastFocusCoverUrl = nextUrl;
            const seq = ++coverSwapSeq;

            const showLayer = (el) => {
                if (seq !== coverSwapSeq) return;
                const oldNodes = Array.from(focusCover.children);
                focusCover.appendChild(el);
                requestAnimationFrame(() => {
                    requestAnimationFrame(() => {
                        if (seq !== coverSwapSeq) return;
                        el.classList.add('is-visible');
                    });
                });
                setTimeout(() => {
                    oldNodes.forEach(node => {
                        if (node.parentNode === focusCover) node.remove();
                    });
                }, 480);
            };

            if (!nextUrl) {
                const fb = document.createElement('div');
                fb.className = 'af-focus-cover-fallback';
                fb.innerHTML = player.icons.note;
                showLayer(fb);
                return;
            }

            const img = document.createElement('img');
            img.className = 'af-focus-cover-img';
            img.alt = 'Обложка';
            img.onload = () => showLayer(img);
            img.onerror = () => {
                if (seq !== coverSwapSeq) return;
                const fb = document.createElement('div');
                fb.className = 'af-focus-cover-fallback';
                fb.innerHTML = player.icons.note;
                showLayer(fb);
            };
            img.src = nextUrl;
            if (img.complete && img.naturalWidth > 0) {
                img.onload = null;
                showLayer(img);
            }
        }

        function triggerMetaSwapAnimation() {
            focusMeta.classList.remove('is-swapping');
            void focusMeta.offsetWidth;
            focusMeta.classList.add('is-swapping');
        }

        function renderFocusLyrics(lyricsText) {
            lastActiveLrcIdx = -1;
            const parsed = parseLrc(lyricsText);
            currentLrcLines = parsed;
            focusLyricsBody.classList.toggle('is-synced', Boolean(parsed));
            if (parsed) {
                focusLyricsBody.innerHTML = parsed.map((line, i) =>
                    `<div class="af-lrc-line" data-lrc-idx="${i}" data-lrc-time="${line.time}">${esc(line.text)}</div>`
                ).join('');
            } else {
                if (lyricsText && lyricsText.trim()) {
                    focusLyricsBody.textContent = lyricsText;
                } else {
                    focusLyricsBody.innerHTML = '<div class="af-lyrics-status">Текст песни не найден.</div>';
                }
            }
            if (focusOverlay.classList.contains('open')) {
                triggerLyricsEnterAnimation();
            }
        }

        const autoLyricsTried = new Set();
        let lyricsFetchSeq = 0;
        let activeLyricsFetchKey = '';
        let lastFocusTrackIdKey = '';

        function isUserTrack(tr) {
            if (!tr || !tr.id || !(Number(tr.id) > 0)) return false;
            return tr.source !== 'catalog' && tr.source !== 'preview' && !tr.previewEndpoint;
        }

        function getLyricsTrackIdKey(tr) {
            if (!tr) return '';
            if (isUserTrack(tr)) return `user:${tr.id}`;
            return `other:${tr.id || ''}:${tr.artist || ''}::${tr.title || tr.filename || ''}`;
        }

        function cancelPendingLyricsFetch() {
            if (!activeLyricsFetchKey) return;
            lyricsFetchSeq++;
            activeLyricsFetchKey = '';
        }

        async function fetchLyricsForTrack(tr, { silent = false, force = false } = {}) {
            if (!tr) {
                if (!silent) player.showToast('Сначала выберите трек', 'info');
                return;
            }
            const trackIdKey = getLyricsTrackIdKey(tr);
            const title = (tr.title || '').trim();
            if (!title && !isUserTrack(tr)) {
                if (!silent) player.showToast('У трека не указано название', 'info');
                return;
            }

            const reqSeq = ++lyricsFetchSeq;
            activeLyricsFetchKey = trackIdKey;

            if (!tr.lyrics || !tr.lyrics.trim()) {
                currentLrcLines = null;
                lastActiveLrcIdx = -1;
                focusLyricsBody.classList.remove('is-synced');
                focusLyricsBody.innerHTML = `<div class="af-lyrics-status">${player.icons.spinner || ''}<span>Ищем текст песни...</span></div>`;
            }

            try {
                const dur = Math.round(player.getState().duration || Number(tr.duration) || 0);
                const params = new URLSearchParams({
                    artist: tr.artist || '',
                    title
                });
                if (dur > 0) params.set('duration', String(dur));
                if (isUserTrack(tr)) params.set('trackId', String(tr.id));
                if (force) params.set('force', '1');

                const res = await fetch(`/api/lyrics/search?${params.toString()}`);
                const data = await res.json().catch(() => ({}));
                if (reqSeq !== lyricsFetchSeq) return;

                const currentTr = player.getCurrentTrack();
                if (!currentTr || getLyricsTrackIdKey(currentTr) !== trackIdKey) return;

                if (!res.ok || !data.lyrics) throw new Error(data.error || 'Текст не найден');

                tr.lyrics = data.lyrics;
                currentTr.lyrics = data.lyrics;
                lastLyricsTrackKey = `${currentTr.id || ''}:${currentTr.title || ''}:${currentTr.lyrics || ''}`;
                renderFocusLyrics(data.lyrics);
                syncFocusTime();

                if (!data.fromDb && isUserTrack(currentTr)) {
                    await fetch(`/api/user-tracks/${currentTr.id}`, {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ lyrics: data.lyrics })
                    }).catch(() => {});
                }
                if (!silent) {
                    player.showToast(data.syncedLyrics ? 'Найден синхронизированный текст!' : 'Текст песни найден и сохранён', 'success');
                }
            } catch (err) {
                if (reqSeq !== lyricsFetchSeq) return;
                const currentTr = player.getCurrentTrack();
                if (currentTr && getLyricsTrackIdKey(currentTr) === trackIdKey && !(currentTr.lyrics && currentTr.lyrics.trim())) {
                    focusLyricsBody.classList.remove('is-synced');
                    focusLyricsBody.innerHTML = '<div class="af-lyrics-status">Текст песни не найден.</div>';
                }
                if (!silent) {
                    player.showToast(err.message || 'Текст не найден', 'info');
                }
            } finally {
                if (reqSeq === lyricsFetchSeq) {
                    activeLyricsFetchKey = '';
                }
            }
        }

        function maybeAutoFetchLyrics(tr) {
            if (!tr || !focusOverlay.classList.contains('open')) return;
            if (tr.lyrics && tr.lyrics.trim()) return;
            const trackIdKey = getLyricsTrackIdKey(tr);
            if (!trackIdKey || activeLyricsFetchKey === trackIdKey || autoLyricsTried.has(trackIdKey)) return;
            autoLyricsTried.add(trackIdKey);
            fetchLyricsForTrack(tr, { silent: true, force: false });
        }

        let lastTintedCover = '';
        function updateFocusGlassTint(coverUrl) {
            if (coverUrl === lastTintedCover) return;
            lastTintedCover = coverUrl || '';
            if (!coverUrl) {
                focusOverlay.style.removeProperty('--focus-c1');
                focusOverlay.style.removeProperty('--focus-c2');
                focusOverlay.style.removeProperty('--focus-c3');
                return;
            }
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => {
                try {
                    const c = document.createElement('canvas');
                    c.width = 12; c.height = 12;
                    const ctx = c.getContext('2d');
                    ctx.drawImage(img, 0, 0, 12, 12);
                    const d = ctx.getImageData(0, 0, 12, 12).data;
                    let r = 0, g = 0, b = 0, n = 0;
                    for (let i = 0; i < d.length; i += 4) {
                        const mx = Math.max(d[i], d[i + 1], d[i + 2]);
                        const mn = Math.min(d[i], d[i + 1], d[i + 2]);
                        if (mx > 45 && (mx - mn) > 18) {
                            r += d[i]; g += d[i + 1]; b += d[i + 2]; n++;
                        }
                    }
                    if (n >= 6) {
                        const rr = Math.min(255, Math.round(r / n * 1.15));
                        const gg = Math.min(255, Math.round(g / n * 1.15));
                        const bb = Math.min(255, Math.round(b / n * 1.15));
                        focusOverlay.style.setProperty('--focus-c1', `rgba(${rr}, ${gg}, ${bb}, 0.44)`);
                        focusOverlay.style.setProperty('--focus-c2', `rgba(236, 72, 153, 0.28)`);
                        focusOverlay.style.setProperty('--focus-c3', `rgba(124, 58, 237, 0.30)`);
                    } else {
                        focusOverlay.style.removeProperty('--focus-c1');
                        focusOverlay.style.removeProperty('--focus-c2');
                        focusOverlay.style.removeProperty('--focus-c3');
                    }
                } catch (e) {}
            };
            img.src = coverUrl;
        }

        function syncFocusLikeUI(tr) {
            if (!tr || !isUserTrack(tr)) {
                focusLike.style.display = 'none';
                return;
            }
            focusLike.style.display = 'inline-flex';
            const liked = Boolean(tr.is_favorite);
            focusLike.classList.toggle('liked', liked);
            focusLike.innerHTML = liked ? HEART_FILLED_SVG : HEART_OUTLINE_SVG;
            focusLike.title = liked ? 'Убрать из избранного' : 'В избранное';
            focusLike.setAttribute('aria-pressed', liked ? 'true' : 'false');
        }

        function syncFocusModesUI(st) {
            focusShuffle.classList.toggle('active', Boolean(st.isShuffle));
            focusShuffle.setAttribute('aria-pressed', st.isShuffle ? 'true' : 'false');

            const rep = st.repeatMode || 'none';
            focusRepeat.classList.toggle('active', rep !== 'none');
            if (rep === 'one') {
                focusRepeat.innerHTML = player.icons.repeatOne;
                focusRepeat.title = 'Повтор одного трека';
            } else if (rep === 'all') {
                focusRepeat.innerHTML = player.icons.repeat;
                focusRepeat.title = 'Повтор всей очереди';
            } else {
                focusRepeat.innerHTML = player.icons.repeat;
                focusRepeat.title = 'Повтор выключен';
            }
        }

        function renderFocusQueue(scrollToActive = false) {
            if (!focusQueueBody) return;
            const st = player.getState();
            const q = Array.isArray(st.queue) ? st.queue : [];
            if (!q.length) {
                focusQueueBody.innerHTML = '<div class="af-lyrics-status">Очередь пуста.</div>';
                return;
            }
            focusQueueBody.innerHTML = q.map((item, idx) => {
                const isAct = idx === st.index;
                const cov = player.getCoverUrl(item.cover);
                const dur = item.duration ? player.formatTime(Number(item.duration)) : '';
                const numHtml = isAct && st.isPlaying
                    ? '<span class="amethyst-eq"><span></span><span></span><span></span></span>'
                    : String(idx + 1);
                return `
                    <div class="af-fq-item${isAct ? ' active' : ''}" data-fq-idx="${idx}" draggable="true">
                        <span class="af-fq-num">${numHtml}</span>
                        <div class="af-fq-thumb">${cov ? `<img src="${esc(cov)}" alt="" loading="lazy">` : player.icons.note}</div>
                        <div class="af-fq-meta">
                            <div class="af-fq-title">${esc(item.title || item.filename || 'Без названия')}</div>
                            <div class="af-fq-artist">${esc(item.artist || 'Неизвестный исполнитель')}</div>
                        </div>
                        ${dur ? `<span class="af-fq-dur">${esc(dur)}</span>` : ''}
                        <button type="button" class="af-fq-remove" data-fq-remove="${idx}" title="Убрать из очереди" aria-label="Убрать из очереди">×</button>
                    </div>
                `;
            }).join('');

            if (scrollToActive) {
                const activeRow = focusQueueBody.querySelector('.af-fq-item.active');
                if (activeRow) {
                    focusQueueBody.scrollTop = Math.max(0, activeRow.offsetTop - focusQueueBody.clientHeight * 0.35);
                }
            }
        }

        function setFocusRightMode(mode) {
            focusRightMode = mode === 'queue' ? 'queue' : 'lyrics';
            const isQueue = focusRightMode === 'queue';
            focusRightToggle.classList.toggle('is-queue', isQueue);
            focusRightToggle.innerHTML = isQueue ? LYRICS_ICON_SVG : player.icons.queue;
            focusRightToggle.title = isQueue ? 'Показать текст песни' : 'Показать очередь';
            focusRightToggle.setAttribute('aria-label', isQueue ? 'Показать текст песни' : 'Показать очередь');
            focusLyricsBody.style.display = isQueue ? 'none' : '';
            focusQueueBody.classList.toggle('active', isQueue);
            if (isQueue) {
                renderFocusQueue(true);
            } else {
                triggerLyricsEnterAnimation();
                syncFocusTime();
            }
        }

        function syncFocusUI() {
            const st = player.getState();
            const tr = st.track;
            focusPlay.innerHTML = st.isPlaying ? player.icons.pause : player.icons.play;
            focusOverlay.classList.toggle('is-playing', Boolean(st.isPlaying));
            syncFocusModesUI(st);
            if (focusRightMode === 'queue' && focusOverlay.classList.contains('open')) {
                renderFocusQueue(false);
            }

            if (tr) {
                const trackIdKey = getLyricsTrackIdKey(tr);
                const isTrackSwitch = Boolean(lastFocusTrackIdKey && trackIdKey !== lastFocusTrackIdKey);
                if (trackIdKey !== lastFocusTrackIdKey) {
                    lastFocusTrackIdKey = trackIdKey;
                    if (activeLyricsFetchKey && activeLyricsFetchKey !== trackIdKey) {
                        cancelPendingLyricsFetch();
                    }
                    if (isTrackSwitch && focusOverlay.classList.contains('open')) {
                        triggerMetaSwapAnimation();
                    }
                }

                focusTitle.textContent = tr.title || tr.filename || 'Без названия';
                focusArtist.textContent = tr.artist || 'Неизвестный исполнитель';
                syncFocusLikeUI(tr);

                const cov = player.getCoverUrl(tr.cover);
                focusBg.style.backgroundImage = cov ? `url('${cov.replace(/'/g, "\\'")}')` : '';
                updateFocusGlassTint(cov);
                setFocusCover(cov);

                const hasLyrics = Boolean(tr.lyrics && tr.lyrics.trim());
                const key = `${tr.id || ''}:${tr.title || ''}:${tr.lyrics || ''}`;
                if (hasLyrics) {
                    if (activeLyricsFetchKey) cancelPendingLyricsFetch();
                    if (key !== lastLyricsTrackKey) {
                        lastLyricsTrackKey = key;
                        renderFocusLyrics(tr.lyrics);
                    }
                } else {
                    if (key !== lastLyricsTrackKey && activeLyricsFetchKey !== trackIdKey) {
                        lastLyricsTrackKey = key;
                        renderFocusLyrics('');
                    }
                    if (focusOverlay.classList.contains('open')) {
                        maybeAutoFetchLyrics(tr);
                    }
                }
            } else {
                cancelPendingLyricsFetch();
                lastFocusTrackIdKey = '';
                lastLyricsTrackKey = '';
                focusTitle.textContent = 'Выберите трек';
                focusArtist.textContent = 'Amethyst Music';
                syncFocusLikeUI(null);
                focusBg.style.backgroundImage = '';
                setFocusCover('');
                renderFocusLyrics('');
            }
            syncFocusTime();
        }

        function highlightLrcAtTime(t, immediateScroll = false) {
            if (!currentLrcLines || !currentLrcLines.length) return;
            let activeIdx = -1;
            for (let i = 0; i < currentLrcLines.length; i++) {
                if (t >= currentLrcLines[i].time - 0.15) activeIdx = i;
                else break;
            }
            if (activeIdx !== lastActiveLrcIdx) {
                lastActiveLrcIdx = activeIdx;
                focusLyricsBody.querySelectorAll('.af-lrc-line').forEach((el, i) => {
                    el.classList.toggle('active', i === activeIdx);
                    el.classList.toggle('past', activeIdx >= 0 && i < activeIdx);
                    el.classList.toggle('near', activeIdx >= 0 && (i === activeIdx - 1 || i === activeIdx + 1));
                });
                const activeEl = focusLyricsBody.querySelector(`.af-lrc-line[data-lrc-idx="${activeIdx}"]`);
                if (activeEl && (immediateScroll || Date.now() >= manualLyricsScrollUntil)) {
                    const targetTop = activeEl.offsetTop - (focusLyricsBody.clientHeight * 0.44) + (activeEl.clientHeight / 2);
                    smoothScrollLyricsTo(targetTop, immediateScroll ? 240 : 640);
                }
            }
        }

        function syncFocusTime() {
            if (!focusOverlay.classList.contains('open') || isFocusSeeking) return;
            const st = player.getState();
            focusCur.textContent = player.formatTime(st.currentTime);
            focusDur.textContent = player.formatTime(st.duration);
            const pct = st.duration > 0 ? Math.max(0, Math.min(100, (st.currentTime / st.duration) * 100)) : 0;
            focusFill.style.width = `${pct}%`;
            highlightLrcAtTime(st.currentTime, false);
        }

        function openFocus() {
            closeSleepPopover();
            focusOverlay.scrollTop = 0;
            focusOverlay.classList.add('open');
            updateBodyScrollLock();
            syncFocusUI();
        }
        function closeFocus() {
            focusOverlay.classList.remove('open');
            updateBodyScrollLock();
        }

        document.getElementById('afFocusClose').addEventListener('click', closeFocus);
        focusShuffle.addEventListener('click', () => player.toggleShuffle());
        focusPlay.addEventListener('click', () => player.togglePlay());
        focusPrev.addEventListener('click', () => player.prev());
        focusNext.addEventListener('click', () => player.next());
        focusRepeat.addEventListener('click', () => player.cycleRepeat());

        async function toggleCurrentTrackLike({ showHud = false } = {}) {
            const tr = player.getCurrentTrack();
            if (!tr || !isUserTrack(tr)) {
                if (showHud && player.showKeyHud) {
                    player.showKeyHud(HEART_OUTLINE_SVG, 'Лайк доступен для треков медиатеки');
                }
                return;
            }
            if (likeRequestInFlight) return;
            const nextVal = !Boolean(tr.is_favorite);
            likeRequestInFlight = true;
            tr.is_favorite = nextVal;
            syncFocusLikeUI(tr);
            focusLike.classList.remove('pop');
            void focusLike.offsetWidth;
            focusLike.classList.add('pop');
            if (showHud && player.showKeyHud) {
                player.showKeyHud(nextVal ? HEART_FILLED_SVG : HEART_OUTLINE_SVG, nextVal ? 'В избранном' : 'Убрано из избранного');
            }
            try {
                const res = await fetch(`/api/user-tracks/${tr.id}`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ is_favorite: nextVal })
                });
                if (!res.ok) throw new Error();
                window.dispatchEvent(new CustomEvent('amethyst:favoritechange', {
                    detail: { id: Number(tr.id), is_favorite: nextVal }
                }));
            } catch (err) {
                tr.is_favorite = !nextVal;
                syncFocusLikeUI(tr);
                player.showToast('Не удалось обновить избранное', 'error');
            } finally {
                likeRequestInFlight = false;
            }
        }

        focusLike.addEventListener('click', () => toggleCurrentTrackLike({ showHud: false }));

        window.addEventListener('amethyst:favoritechange', (e) => {
            const d = e.detail;
            const tr = player.getCurrentTrack();
            if (d && tr && isUserTrack(tr) && Number(tr.id) === Number(d.id)) {
                tr.is_favorite = Boolean(d.is_favorite);
                syncFocusLikeUI(tr);
            }
        });

        focusArtist.addEventListener('click', () => {
            const tr = player.getCurrentTrack();
            if (tr && tr.artist && player.openArtistByName) {
                closeFocus();
                player.openArtistByName(tr.artist);
            }
        });

        function calcFocusRatio(e) {
            const rect = focusBarWrap.getBoundingClientRect();
            if (!rect.width) return 0;
            return Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        }

        function updateFocusHoverTooltip(ratio) {
            const dur = player.getState().duration || 0;
            if (!(dur > 0)) {
                focusBarWrap.classList.remove('hovering');
                return;
            }
            const rect = focusBarWrap.getBoundingClientRect();
            const px = Math.max(22, Math.min(rect.width - 22, ratio * rect.width));
            focusHoverTime.style.left = `${px}px`;
            focusHoverTime.textContent = player.formatTime(ratio * dur);
            focusBarWrap.classList.add('hovering');
        }

        function previewFocusSeek(ratio) {
            const dur = player.getState().duration || 0;
            focusFill.style.width = `${ratio * 100}%`;
            if (dur > 0) {
                const targetTime = ratio * dur;
                focusCur.textContent = player.formatTime(targetTime);
                highlightLrcAtTime(targetTime, true);
            }
        }

        focusBarWrap.addEventListener('pointerdown', (e) => {
            const st = player.getState();
            if (!st.track && !(st.duration > 0)) return;
            isFocusSeeking = true;
            manualLyricsScrollUntil = 0;
            focusBarWrap.classList.add('dragging');
            try { focusBarWrap.setPointerCapture(e.pointerId); } catch (err) {}
            const ratio = calcFocusRatio(e);
            updateFocusHoverTooltip(ratio);
            previewFocusSeek(ratio);
        });

        focusBarWrap.addEventListener('pointermove', (e) => {
            const ratio = calcFocusRatio(e);
            updateFocusHoverTooltip(ratio);
            if (!isFocusSeeking) return;
            previewFocusSeek(ratio);
        });

        focusBarWrap.addEventListener('pointerleave', () => {
            if (!isFocusSeeking) focusBarWrap.classList.remove('hovering');
        });

        function finishFocusSeek(e, commit) {
            if (!isFocusSeeking) return;
            isFocusSeeking = false;
            focusBarWrap.classList.remove('dragging');
            focusBarWrap.classList.remove('hovering');
            try { focusBarWrap.releasePointerCapture(e.pointerId); } catch (err) {}
            if (commit) {
                player.seek(calcFocusRatio(e));
            } else {
                syncFocusTime();
            }
        }

        focusBarWrap.addEventListener('pointerup', (e) => finishFocusSeek(e, true));
        focusBarWrap.addEventListener('pointercancel', (e) => finishFocusSeek(e, false));
        focusRightToggle.addEventListener('click', () => {
            setFocusRightMode(focusRightMode === 'lyrics' ? 'queue' : 'lyrics');
        });
        focusQueueBody.addEventListener('click', (e) => {
            const rm = e.target.closest('.af-fq-remove[data-fq-remove]');
            if (rm) {
                e.stopPropagation();
                player.removeFromQueue(Number(rm.getAttribute('data-fq-remove')));
                return;
            }
            const row = e.target.closest('.af-fq-item[data-fq-idx]');
            if (!row) return;
            const idx = Number(row.getAttribute('data-fq-idx'));
            const q = player.getState().queue || [];
            if (q[idx]) player.playTrack(q[idx]);
        });
        focusQueueBody.addEventListener('dragstart', (e) => {
            const row = e.target.closest('.af-fq-item[data-fq-idx]');
            if (!row) return;
            focusQueueDragIdx = Number(row.getAttribute('data-fq-idx'));
            row.classList.add('dragging');
            if (e.dataTransfer) {
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', String(focusQueueDragIdx));
            }
        });
        focusQueueBody.addEventListener('dragover', (e) => {
            if (focusQueueDragIdx < 0) return;
            e.preventDefault();
            const row = e.target.closest('.af-fq-item[data-fq-idx]');
            focusQueueBody.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
            if (row && Number(row.getAttribute('data-fq-idx')) !== focusQueueDragIdx) {
                row.classList.add('drag-over');
            }
        });
        focusQueueBody.addEventListener('drop', (e) => {
            if (focusQueueDragIdx < 0) return;
            e.preventDefault();
            const row = e.target.closest('.af-fq-item[data-fq-idx]');
            focusQueueBody.querySelectorAll('.drag-over, .dragging').forEach(el => el.classList.remove('drag-over', 'dragging'));
            if (row) {
                player.reorderQueue(focusQueueDragIdx, Number(row.getAttribute('data-fq-idx')));
            }
            focusQueueDragIdx = -1;
        });
        focusQueueBody.addEventListener('dragend', () => {
            focusQueueDragIdx = -1;
            focusQueueBody.querySelectorAll('.drag-over, .dragging').forEach(el => el.classList.remove('drag-over', 'dragging'));
        });
        focusLyricsBody.addEventListener('click', (e) => {
            const line = e.target.closest('.af-lrc-line[data-lrc-time]');
            if (line) {
                manualLyricsScrollUntil = 0;
                player.seekToTime(Math.max(0, Number(line.getAttribute('data-lrc-time'))));
            }
        });

        // Глобальные события и Ctrl + K
        window.addEventListener('amethyst:opensearch', openSearch);
        window.addEventListener('amethyst:togglesleep', toggleSleepPopover);
        window.addEventListener('amethyst:openfocus', openFocus);
        window.addEventListener('amethyst:togglefocus', () => {
            if (focusOverlay.classList.contains('open')) closeFocus();
            else openFocus();
        });
        window.addEventListener('amethyst:togglelike', () => toggleCurrentTrackLike({ showHud: true }));
        window.addEventListener('amethyst:sleeptick', syncSleepUI);
        window.addEventListener('amethyst:timeupdate', syncFocusTime);
        window.addEventListener('amethyst:statechange', () => {
            if (sleepPopover.classList.contains('open')) syncSleepUI();
            if (focusOverlay.classList.contains('open')) syncFocusUI();
        });

        window.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'k' || e.key.toLowerCase() === 'л')) {
                e.preventDefault();
                if (searchModal.classList.contains('open')) closeSearch();
                else openSearch();
            } else if (e.key === 'Escape') {
                if (isGlassSelectOpen()) closeGlassSelect(true);
                else if (searchModal.classList.contains('open')) closeSearch();
                else if (sleepPopover.classList.contains('open')) closeSleepPopover();
                else if (focusOverlay.classList.contains('open')) closeFocus();
            }
        });

        window.AmethystFeatures = { openSearch, toggleSleepPopover, openFocus, parseLrc };
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initFeatures);
    } else {
        initFeatures();
    }
})();
