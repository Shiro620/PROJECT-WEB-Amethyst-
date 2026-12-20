/**
 * Amethyst Music — Универсальный глобальный аудио-движок, парящий Liquid-Glass док и очередь
 * Автоматически встраивается внизу экрана на всех страницах.
 */
(function () {
    const STORAGE_KEY = 'amethyst_player_state';
    const LEGACY_STORAGE_KEY = 'burmalda_player_state';

    // Единый набор чётких SVG-иконок (в стиле Lucide)
    const ICONS = {
        shuffle: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>',
        prev: '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/></svg>',
        next: '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg>',
        play: '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.14v14l11-7-11-7z"/></svg>',
        pause: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>',
        repeat: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>',
        repeatOne: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/><path d="M11 10h1v4"/></svg>',
        volumeHigh: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>',
        volumeLow: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>',
        volumeMute: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>',
        queue: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>',
        library: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
        note: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
        spinner: '<span class="amethyst-spinner"></span>'
    };

    const playerStyles = `
        body {
            padding-bottom: 116px !important;
        }

        .amethyst-bottom-player {
            position: fixed;
            bottom: 14px;
            left: 16px;
            right: 16px;
            max-width: 1240px;
            margin: 0 auto;
            height: 82px;
            background: rgba(14, 11, 24, 0.86);
            backdrop-filter: blur(30px) saturate(1.5);
            -webkit-backdrop-filter: blur(30px) saturate(1.5);
            border: 1px solid rgba(255, 255, 255, 0.11);
            border-radius: 22px;
            box-shadow: 0 22px 56px rgba(0, 0, 0, 0.75), inset 0 1px 0 rgba(255, 255, 255, 0.13);
            z-index: 99999;
            display: flex;
            align-items: center;
            font-family: 'Inter', 'Segoe UI', system-ui, sans-serif;
            color: #f8f7ff;
            user-select: none;
            transition: transform 0.3s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.3s ease;
        }

        .amethyst-bottom-player::before {
            content: '';
            position: absolute;
            top: -1px;
            left: 18%;
            right: 18%;
            height: 1px;
            background: linear-gradient(90deg, transparent, rgba(216, 180, 254, 0.42), transparent);
            pointer-events: none;
        }

        .bbp-container {
            width: 100%;
            padding: 0 20px;
            display: grid;
            grid-template-columns: minmax(0, 1fr) minmax(300px, 480px) minmax(0, 1fr);
            align-items: center;
            gap: 16px;
        }

        .bbp-track-box {
            display: flex;
            align-items: center;
            gap: 13px;
            min-width: 0;
        }

        .bbp-cover {
            width: 50px;
            height: 50px;
            border-radius: 11px;
            background: linear-gradient(135deg, rgba(124, 58, 237, 0.32), rgba(26, 20, 42, 0.9));
            border: 1px solid rgba(255, 255, 255, 0.1);
            display: flex;
            align-items: center;
            justify-content: center;
            color: #c084fc;
            flex-shrink: 0;
            overflow: hidden;
            box-shadow: 0 6px 18px rgba(0, 0, 0, 0.45);
            transition: box-shadow 0.3s ease;
        }

        .bbp-cover.playing {
            animation: bbpPulseCover 3s ease-in-out infinite alternate;
        }

        @keyframes bbpPulseCover {
            0% { box-shadow: 0 6px 18px rgba(124, 58, 237, 0.35); }
            100% { box-shadow: 0 6px 24px rgba(192, 132, 252, 0.65); }
        }

        .bbp-cover img {
            width: 100%;
            height: 100%;
            object-fit: cover;
        }

        .bbp-meta {
            min-width: 0;
            flex: 1;
        }

        .bbp-title {
            font-size: 0.92em;
            font-weight: 600;
            color: #f5f3ff;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            line-height: 1.3;
        }

        .bbp-artist-row {
            display: flex;
            align-items: center;
            gap: 6px;
            margin-top: 2px;
            min-width: 0;
        }

        .bbp-artist {
            font-size: 0.8em;
            color: #b6aec9;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            transition: color 0.18s ease;
        }

        .bbp-artist.clickable {
            cursor: pointer;
        }

        .bbp-artist.clickable:hover {
            color: #d8b4fe;
            text-decoration: underline;
        }

        .bbp-source-badge {
            font-size: 0.67em;
            font-weight: 500;
            padding: 1px 7px;
            border-radius: 999px;
            background: rgba(157, 92, 255, 0.22);
            border: 1px solid rgba(192, 132, 252, 0.35);
            color: #ddd6fe;
            flex-shrink: 0;
            display: none;
        }

        .bbp-source-badge.show {
            display: inline-block;
        }

        .bbp-center-box {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 6px;
            width: 100%;
            min-width: 0;
        }

        .bbp-controls {
            display: flex;
            align-items: center;
            gap: 10px;
        }

        .bbp-btn {
            background: none;
            border: none;
            color: #b6aec9;
            cursor: pointer;
            padding: 6px;
            border-radius: 50%;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            transition: transform 0.28s cubic-bezier(0.16, 1, 0.3, 1), color 0.24s ease, background 0.24s ease, box-shadow 0.28s ease;
            width: 32px;
            height: 32px;
        }

        .bbp-btn:hover {
            color: #fff;
            background: rgba(255, 255, 255, 0.08);
            transform: scale(1.06);
        }

        .bbp-btn.active {
            color: #c084fc;
            background: rgba(157, 92, 255, 0.16);
        }

        .bbp-btn-play {
            width: 38px;
            height: 38px;
            background: linear-gradient(135deg, #7c3aed 0%, #c084fc 100%);
            color: #fff;
            box-shadow: 0 4px 16px rgba(124, 58, 237, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.28);
        }

        .bbp-btn-play:hover {
            transform: scale(1.07);
            color: #fff;
            background: linear-gradient(135deg, #8b5cf6 0%, #d8b4fe 100%);
            box-shadow: 0 6px 22px rgba(192, 132, 252, 0.6);
        }

        .bbp-progress-row {
            width: 100%;
            display: flex;
            align-items: center;
            gap: 10px;
        }

        .bbp-time {
            font-size: 0.72em;
            color: #8c82a8;
            font-variant-numeric: tabular-nums;
            min-width: 32px;
            line-height: 1;
            text-align: right;
            flex-shrink: 0;
        }

        .bbp-time-right {
            text-align: left;
        }

        .bbp-progress-wrap {
            position: relative;
            flex: 1;
            height: 14px;
            display: flex;
            align-items: center;
            cursor: pointer;
            touch-action: none;
        }

        .bbp-progress-track {
            width: 100%;
            height: 4px;
            background: rgba(255, 255, 255, 0.12);
            border-radius: 999px;
            position: relative;
            transition: height 0.24s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .bbp-progress-wrap:hover .bbp-progress-track,
        .bbp-progress-wrap.dragging .bbp-progress-track {
            height: 5px;
        }

        .bbp-progress-fill {
            height: 100%;
            width: 0%;
            background: linear-gradient(90deg, #8b5cf6, #c084fc);
            border-radius: 999px;
            box-shadow: 0 0 8px rgba(192, 132, 252, 0.45);
            position: relative;
            transition: width 0.14s linear;
        }

        .bbp-progress-wrap.dragging .bbp-progress-fill {
            transition: none;
        }

        .bbp-progress-handle {
            position: absolute;
            right: -5.5px;
            top: 50%;
            transform: translateY(-50%) scale(0);
            width: 11px;
            height: 11px;
            border-radius: 50%;
            background: #fff;
            box-shadow: 0 0 8px rgba(192, 132, 252, 0.85);
            transition: transform 0.24s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .bbp-progress-wrap:hover .bbp-progress-handle,
        .bbp-progress-wrap.dragging .bbp-progress-handle {
            transform: translateY(-50%) scale(1);
        }

        .bbp-right-box {
            display: flex;
            align-items: center;
            justify-content: flex-end;
            gap: 10px;
            min-width: 0;
        }

        .bbp-volume-wrap {
            display: flex;
            align-items: center;
            gap: 6px;
        }

        .bbp-vol-slider {
            -webkit-appearance: none;
            appearance: none;
            width: 80px;
            height: 4px;
            background: rgba(255, 255, 255, 0.14);
            border-radius: 999px;
            outline: none;
            cursor: pointer;
        }

        .bbp-vol-slider::-webkit-slider-thumb {
            -webkit-appearance: none;
            width: 11px;
            height: 11px;
            border-radius: 50%;
            background: #fff;
            cursor: pointer;
            box-shadow: 0 0 6px rgba(192, 132, 252, 0.7);
            transition: transform 0.15s ease;
        }

        .bbp-vol-slider::-webkit-slider-thumb:hover {
            transform: scale(1.2);
        }

        .bbp-vol-slider::-moz-range-thumb {
            width: 11px;
            height: 11px;
            border-radius: 50%;
            background: #fff;
            border: none;
            cursor: pointer;
            box-shadow: 0 0 6px rgba(192, 132, 252, 0.7);
        }

        .bbp-link-btn,
        .bbp-queue-toggle {
            color: #ddd6fe;
            text-decoration: none;
            padding: 7px 12px;
            border-radius: 999px;
            background: rgba(255, 255, 255, 0.06);
            border: 1px solid rgba(255, 255, 255, 0.09);
            font-size: 0.8em;
            font-weight: 500;
            font-family: inherit;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            gap: 6px;
            transition: all 0.2s ease;
            white-space: nowrap;
        }

        .bbp-link-btn:hover,
        .bbp-queue-toggle:hover,
        .bbp-queue-toggle.active {
            background: rgba(157, 92, 255, 0.22);
            border-color: rgba(192, 132, 252, 0.45);
            color: #fff;
        }

        .bbp-queue-count {
            font-size: 0.85em;
            color: #c084fc;
            font-variant-numeric: tabular-nums;
        }

        /* Поповер очереди */
        .bbp-queue-popover {
            position: fixed;
            bottom: 108px;
            right: 24px;
            width: 360px;
            max-width: calc(100vw - 24px);
            max-height: 400px;
            background: rgba(17, 13, 27, 0.94);
            backdrop-filter: blur(26px) saturate(1.4);
            -webkit-backdrop-filter: blur(26px) saturate(1.4);
            border: 1px solid rgba(255, 255, 255, 0.12);
            border-radius: 18px;
            box-shadow: 0 24px 60px rgba(0, 0, 0, 0.8), inset 0 1px 0 rgba(255, 255, 255, 0.1);
            z-index: 100000;
            display: none;
            flex-direction: column;
            overflow: hidden;
        }

        .bbp-queue-popover.open {
            display: flex;
            animation: fadeInScale 0.32s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .bbp-queue-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 14px 16px;
            border-bottom: 1px solid rgba(255, 255, 255, 0.07);
            font-size: 0.9em;
            font-weight: 600;
            color: #f5f3ff;
        }

        .bbp-queue-head-actions {
            display: inline-flex;
            align-items: center;
            gap: 8px;
        }

        .bbp-queue-clear {
            background: rgba(251, 113, 133, 0.1);
            border: 1px solid rgba(251, 113, 133, 0.25);
            color: #fda4af;
            font-size: 0.78em;
            font-weight: 500;
            padding: 4px 10px;
            border-radius: 999px;
            cursor: pointer;
            font-family: inherit;
            transition: all 0.18s ease;
        }

        .bbp-queue-clear:hover {
            background: rgba(251, 113, 133, 0.22);
            color: #fff;
        }

        .bbp-queue-remove {
            background: transparent;
            border: none;
            color: #7a7191;
            width: 24px;
            height: 24px;
            border-radius: 50%;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            flex-shrink: 0;
            font-size: 1.05em;
            line-height: 1;
            opacity: 0;
            transition: all 0.15s ease;
        }

        .bbp-queue-item:hover .bbp-queue-remove,
        .bbp-queue-remove:focus-visible {
            opacity: 1;
        }

        .bbp-queue-remove:hover {
            color: #fb7185;
            background: rgba(251, 113, 133, 0.16);
        }

        .bbp-queue-close {
            background: rgba(255, 255, 255, 0.06);
            border: 1px solid rgba(255, 255, 255, 0.08);
            color: #b6aec9;
            font-size: 1.15em;
            cursor: pointer;
            width: 26px;
            height: 26px;
            border-radius: 50%;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            line-height: 1;
        }

        .bbp-queue-close:hover {
            color: #fff;
            background: rgba(157, 92, 255, 0.25);
        }

        .bbp-queue-list {
            overflow-y: auto;
            padding: 8px;
            max-height: 330px;
        }

        .bbp-queue-item {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 8px 10px;
            border-radius: 11px;
            cursor: pointer;
            transition: background 0.15s ease;
            border: 1px solid transparent;
        }

        .bbp-queue-item:hover {
            background: rgba(255, 255, 255, 0.06);
        }

        .bbp-queue-item.active {
            background: rgba(157, 92, 255, 0.18);
            border-color: rgba(192, 132, 252, 0.38);
        }

        .bbp-queue-num {
            width: 22px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            font-size: 0.78em;
            color: #7a7191;
            flex-shrink: 0;
            font-variant-numeric: tabular-nums;
        }

        .bbp-queue-thumb {
            width: 34px;
            height: 34px;
            border-radius: 7px;
            background: rgba(124, 58, 237, 0.2);
            display: flex;
            align-items: center;
            justify-content: center;
            color: #c084fc;
            flex-shrink: 0;
            overflow: hidden;
        }

        .bbp-queue-thumb img {
            width: 100%;
            height: 100%;
            object-fit: cover;
        }

        .bbp-queue-meta {
            flex: 1;
            min-width: 0;
        }

        .bbp-queue-title {
            font-size: 0.86em;
            font-weight: 500;
            color: #f5f3ff;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }

        .bbp-queue-artist {
            font-size: 0.75em;
            color: #9e94b8;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }

        .bbp-queue-empty {
            padding: 28px 16px;
            text-align: center;
            font-size: 0.88em;
            color: #7a7191;
        }

        @media (max-width: 1024px) {
            .bbp-container {
                grid-template-columns: minmax(0, 1fr) minmax(240px, 380px) auto;
            }
            .bbp-link-btn span,
            .bbp-queue-toggle > span:first-of-type {
                display: none;
            }
            .bbp-vol-slider {
                width: 64px;
            }
        }

        @media (max-width: 768px) {
            body {
                padding-bottom: 108px !important;
            }
            .amethyst-bottom-player {
                bottom: 8px;
                left: 8px;
                right: 8px;
                height: auto;
                padding: 10px 0 8px;
                border-radius: 16px;
            }
            .bbp-container {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                justify-content: space-between;
                padding: 0 12px;
                gap: 6px 10px;
            }
            .bbp-right-box {
                display: none;
            }
            .bbp-track-box {
                flex: 1;
                min-width: 0;
                order: 1;
            }
            .bbp-cover {
                width: 40px;
                height: 40px;
                border-radius: 9px;
            }
            .bbp-center-box {
                display: contents;
            }
            .bbp-controls {
                order: 2;
                gap: 6px;
            }
            .bbp-progress-row {
                order: 3;
                flex-basis: 100%;
                width: 100%;
                gap: 8px;
            }
            .bbp-btn-play {
                width: 36px;
                height: 36px;
            }
            .bbp-btn-extra,
            .bbp-source-badge {
                display: none !important;
            }
        }
    `;

    function injectStyles() {
        if (document.getElementById('amethystPlayerStyles')) return;
        const styleEl = document.createElement('style');
        styleEl.id = 'amethystPlayerStyles';
        styleEl.textContent = playerStyles;
        document.head.appendChild(styleEl);
    }

    // ==================== Утилиты ====================

    function formatTime(sec) {
        if (typeof sec !== 'number' || !Number.isFinite(sec) || sec < 0) return '0:00';
        const m = Math.floor(sec / 60);
        const s = Math.floor(sec % 60);
        return `${m}:${s < 10 ? '0' : ''}${s}`;
    }

    function getCoverUrl(cover) {
        if (!cover || typeof cover !== 'string') return '';
        const trimmed = cover.trim();
        if (!trimmed) return '';
        if (
            trimmed.startsWith('http://') ||
            trimmed.startsWith('https://') ||
            trimmed.startsWith('data:') ||
            trimmed.startsWith('/uploads/') ||
            trimmed.startsWith('/images/')
        ) {
            return trimmed;
        }
        if (trimmed.startsWith('cover-')) {
            return `/uploads/${encodeURIComponent(trimmed)}`;
        }
        const clean = trimmed.replace(/^\/+/, '');
        return `/images/${encodeURIComponent(clean)}`;
    }

    function getTrackUrl(track) {
        if (!track) return '';
        if (track.url) return track.url;
        if (track.filename) return `/uploads/${encodeURIComponent(track.filename)}`;
        return '';
    }

    function isSameTrack(a, b) {
        if (!a || !b) return false;
        if (a.id !== undefined && a.id !== null && b.id !== undefined && b.id !== null) {
            return (a.source || 'user') === (b.source || 'user') && String(a.id) === String(b.id);
        }
        if (a.previewEndpoint && b.previewEndpoint) return a.previewEndpoint === b.previewEndpoint;
        if (a.url && b.url) return a.url === b.url;
        if (a.filename && b.filename) return a.filename === b.filename;
        return false;
    }

    function isCatalogLikeTrack(track) {
        if (!track) return false;
        return track.source === 'catalog' || track.source === 'preview' || Boolean(track.previewEndpoint);
    }

    let toastHideTimer = null;
    let toastClearTimer = null;

    function showToast(message, type = 'success') {
        if (!document.body) return;
        let toast = document.getElementById('amethystToast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'amethystToast';
            toast.className = 'amethyst-toast';
            toast.setAttribute('role', 'status');
            toast.setAttribute('aria-live', 'polite');
            document.body.appendChild(toast);
        }

        clearTimeout(toastHideTimer);
        clearTimeout(toastClearTimer);

        toast.textContent = message;
        toast.className = `amethyst-toast show ${type}`;

        toastHideTimer = setTimeout(() => {
            toast.classList.add('hiding');
            toastClearTimer = setTimeout(() => {
                toast.className = 'amethyst-toast';
            }, 250);
        }, 3200);
    }

    function initNavbar() {
        const btn = document.querySelector('.hamburger');
        const nav = document.getElementById('navLinks');
        if (!btn || !nav || btn.dataset.navBound) return;
        btn.dataset.navBound = '1';

        const sig = pageAbortController ? pageAbortController.signal : undefined;
        const opt = sig ? { signal: sig } : undefined;

        function setOpen(open) {
            btn.classList.toggle('active', open);
            nav.classList.toggle('open', open);
            btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        }

        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            setOpen(!nav.classList.contains('open'));
        });

        nav.addEventListener('click', (e) => {
            if (e.target.closest('a')) setOpen(false);
        });

        document.addEventListener('click', (e) => {
            if (nav.classList.contains('open') && !e.target.closest('.navbar')) {
                setOpen(false);
            }
        }, opt);

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && nav.classList.contains('open')) {
                setOpen(false);
            }
        }, opt);
    }

    // ==================== Состояние аудио-движка ====================

    let audio = null;
    let queue = [];
    let currentIndex = -1;
    let currentTrack = null;
    let isPlayingState = false;
    let isLoadingPreview = false;
    let isShuffle = false;
    let repeatMode = 'none';
    let volumeState = 0.7;
    let prevVolume = 0.7;
    let isMuted = false;
    let pendingSeekTime = 0;
    let isDragging = false;
    let shufflePlayedIds = new Set();
    let playRequestSeq = 0;
    let dom = {};

    function getTrackKey(track, index) {
        if (track && track.id !== undefined && track.id !== null) {
            return `${track.source || 'user'}:${track.id}`;
        }
        if (track && track.filename) return `file:${track.filename}`;
        return `idx:${index}`;
    }

    function getDurationSeconds() {
        if (audio && Number.isFinite(audio.duration) && audio.duration > 0) {
            return audio.duration;
        }
        if (currentTrack && Number.isFinite(Number(currentTrack.duration)) && Number(currentTrack.duration) > 0) {
            return Number(currentTrack.duration);
        }
        return 0;
    }

    function getCurrentSeconds() {
        if (audio && audio.src && Number.isFinite(audio.currentTime)) {
            return audio.currentTime > 0 ? audio.currentTime : (pendingSeekTime || 0);
        }
        return pendingSeekTime || 0;
    }

    function serializeTrackForStorage(t) {
        if (!t) return null;
        return {
            id: t.id,
            source: t.source || (t.previewEndpoint ? 'catalog' : 'user'),
            catalogTrackId: t.catalogTrackId || null,
            previewEndpoint: t.previewEndpoint || null,
            title: t.title,
            artist: t.artist,
            album: t.album,
            cover: t.cover,
            url: t.url || null,
            filename: t.filename || null,
            duration: t.duration || 0
        };
    }

    function saveState() {
        const isCatalogQueue = isCatalogLikeTrack(currentTrack) ||
            (queue.length > 0 && isCatalogLikeTrack(queue[0]));

        const state = {
            track: serializeTrackForStorage(currentTrack),
            index: currentIndex,
            time: getCurrentSeconds(),
            wasPlaying: isPlayingState,
            savedAt: Date.now(),
            volume: volumeState,
            prevVolume,
            isMuted,
            isShuffle,
            repeatMode,
            queueSource: isCatalogQueue ? 'catalog' : 'user',
            queue: isCatalogQueue ? queue.slice(0, 100).map(serializeTrackForStorage) : undefined
        };
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (e) {}
    }

    function restoreState() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
            if (!raw) return null;
            return JSON.parse(raw);
        } catch (e) {
            return null;
        }
    }

    function clearSavedTrackState() {
        try {
            const saved = restoreState() || {};
            saved.track = null;
            saved.index = -1;
            saved.time = 0;
            delete saved.queue;
            delete saved.queueSource;
            localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
        } catch (e) {}
    }

    function getPublicState() {
        return {
            track: currentTrack,
            index: currentIndex,
            queue,
            isPlaying: isPlayingState,
            isLoading: isLoadingPreview,
            isShuffle,
            repeatMode,
            volume: isMuted ? 0 : volumeState,
            rawVolume: volumeState,
            isMuted,
            currentTime: getCurrentSeconds(),
            duration: getDurationSeconds()
        };
    }

    function emit(name, extra = {}) {
        window.dispatchEvent(new CustomEvent(name, {
            detail: {
                ...getPublicState(),
                ...extra
            }
        }));
    }

    function renderCover(el, cover) {
        if (!el) return;
        el.innerHTML = '';
        const src = getCoverUrl(cover);
        if (!src) {
            el.innerHTML = ICONS.note;
            return;
        }
        const img = document.createElement('img');
        img.src = src;
        img.alt = 'Обложка трека';
        img.addEventListener('error', () => {
            el.innerHTML = ICONS.note;
        });
        el.appendChild(img);
    }

    function updatePlayButtonIcon() {
        if (!dom.playBtn) return;
        if (isLoadingPreview) {
            dom.playBtn.innerHTML = ICONS.spinner;
        } else {
            dom.playBtn.innerHTML = isPlayingState ? ICONS.pause : ICONS.play;
        }
    }

    function updateVolumeUI() {
        if (!dom.volSlider || !dom.volIcon) return;
        const effective = isMuted ? 0 : volumeState;
        dom.volSlider.value = String(effective);
        const pct = Math.round(effective * 100);
        dom.volSlider.style.background = `linear-gradient(to right, #a855f7 ${pct}%, rgba(255,255,255,0.14) ${pct}%)`;

        if (effective <= 0.01) dom.volIcon.innerHTML = ICONS.volumeMute;
        else if (effective < 0.5) dom.volIcon.innerHTML = ICONS.volumeLow;
        else dom.volIcon.innerHTML = ICONS.volumeHigh;
    }

    function updateModeButtonsUI() {
        if (dom.shuffleBtn) {
            dom.shuffleBtn.classList.toggle('active', isShuffle);
            dom.shuffleBtn.setAttribute('aria-pressed', isShuffle ? 'true' : 'false');
        }
        if (dom.repeatBtn) {
            dom.repeatBtn.classList.toggle('active', repeatMode !== 'none');
            if (repeatMode === 'one') {
                dom.repeatBtn.innerHTML = ICONS.repeatOne;
                dom.repeatBtn.title = 'Повтор одного трека';
            } else if (repeatMode === 'all') {
                dom.repeatBtn.innerHTML = ICONS.repeat;
                dom.repeatBtn.title = 'Повтор всей очереди';
            } else {
                dom.repeatBtn.innerHTML = ICONS.repeat;
                dom.repeatBtn.title = 'Повтор выключен';
            }
        }
    }

    function updateProgressUI() {
        if (!dom.progressFill || !dom.currentTimeEl || !dom.totalTimeEl) return;
        const dur = getDurationSeconds();
        const cur = getCurrentSeconds();
        dom.totalTimeEl.textContent = formatTime(dur);
        dom.currentTimeEl.textContent = formatTime(cur);
        if (!isDragging) {
            const pct = dur > 0 ? Math.max(0, Math.min(100, (cur / dur) * 100)) : 0;
            dom.progressFill.style.width = `${pct}%`;
        }
    }

    function renderQueueList() {
        if (dom.queueCount) {
            dom.queueCount.textContent = queue.length > 0 ? String(queue.length) : '';
        }
        if (!dom.queueList) return;
        dom.queueList.textContent = '';

        if (!queue || queue.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'bbp-queue-empty';
            empty.textContent = 'Очередь пуста';
            dom.queueList.appendChild(empty);
            return;
        }

        queue.forEach((item, idx) => {
            const row = document.createElement('div');
            const active = currentTrack && isSameTrack(item, currentTrack);
            row.className = `bbp-queue-item${active ? ' active' : ''}`;
            row.setAttribute('data-q-index', String(idx));

            const num = document.createElement('span');
            num.className = 'bbp-queue-num';
            if (active && isPlayingState) {
                num.innerHTML = '<span class="amethyst-eq"><span></span><span></span><span></span></span>';
            } else {
                num.textContent = String(idx + 1);
            }

            const thumb = document.createElement('div');
            thumb.className = 'bbp-queue-thumb';
            renderCover(thumb, item.cover);

            const meta = document.createElement('div');
            meta.className = 'bbp-queue-meta';

            const title = document.createElement('div');
            title.className = 'bbp-queue-title';
            title.textContent = item.title || item.filename || 'Без названия';

            const artist = document.createElement('div');
            artist.className = 'bbp-queue-artist';
            artist.textContent = item.artist || 'Неизвестный исполнитель';

            meta.appendChild(title);
            meta.appendChild(artist);
            row.appendChild(num);
            row.appendChild(thumb);
            row.appendChild(meta);

            const removeBtn = document.createElement('button');
            removeBtn.type = 'button';
            removeBtn.className = 'bbp-queue-remove';
            removeBtn.setAttribute('data-q-remove', String(idx));
            removeBtn.title = 'Убрать из очереди';
            removeBtn.setAttribute('aria-label', 'Убрать из очереди');
            removeBtn.textContent = '×';
            row.appendChild(removeBtn);

            dom.queueList.appendChild(row);
        });
    }

    // Кэш артистов каталога для перехода к странице артиста по клику в плеере
    let cachedArtistsList = null;
    let artistsFetchPromise = null;

    function normArtistName(s) {
        return String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]/gi, '');
    }

    async function ensureArtistsCache() {
        if (Array.isArray(cachedArtistsList)) return cachedArtistsList;
        if (!artistsFetchPromise) {
            artistsFetchPromise = fetch('/api/artists')
                .then(r => (r.ok ? r.json() : []))
                .then(list => {
                    cachedArtistsList = Array.isArray(list) ? list : [];
                    return cachedArtistsList;
                })
                .catch(() => []);
        }
        return artistsFetchPromise;
    }

    function findArtistIdSync(artistName) {
        if (!Array.isArray(cachedArtistsList) || !artistName) return null;
        const target = normArtistName(artistName);
        if (!target || target === normArtistName('Неизвестный исполнитель')) return null;
        const hit = cachedArtistsList.find(a => {
            const an = normArtistName(a.name);
            return an && (an === target || (an.length >= 3 && target.length >= 3 && (an.includes(target) || target.includes(an))));
        });
        return hit ? Number(hit.id) : null;
    }

    async function openArtistByName(artistName) {
        if (!artistName) return false;
        await ensureArtistsCache();
        const id = findArtistIdSync(artistName);
        if (!id) return false;
        navigateSoft(`artists.html?artist=${id}`, true);
        return true;
    }

    function updateTrackUI(track) {
        if (!dom.titleEl || !dom.artistEl) return;
        if (!track) {
            dom.titleEl.textContent = 'Выберите трек';
            dom.artistEl.textContent = 'Amethyst Music';
            if (dom.sourceBadge) {
                dom.sourceBadge.textContent = '';
                dom.sourceBadge.classList.remove('show');
            }
            renderCover(dom.coverEl, '');
            updatePlayButtonIcon();
            if (dom.coverEl) dom.coverEl.classList.remove('playing');
            updateProgressUI();
            renderQueueList();
            return;
        }
        dom.titleEl.textContent = track.title || track.filename || 'Без названия';
        dom.artistEl.textContent = track.artist || 'Неизвестный исполнитель';
        const hasCatalogArtist = Boolean(findArtistIdSync(track.artist));
        dom.artistEl.classList.toggle('clickable', hasCatalogArtist);
        dom.artistEl.title = hasCatalogArtist ? `Открыть страницу артиста: ${track.artist}` : '';
        if (dom.sourceBadge) {
            if (isLoadingPreview) {
                dom.sourceBadge.textContent = 'Поиск…';
                dom.sourceBadge.classList.add('show');
            } else if (track.source === 'preview') {
                dom.sourceBadge.textContent = 'Превью 30с';
                dom.sourceBadge.classList.add('show');
            } else {
                dom.sourceBadge.textContent = '';
                dom.sourceBadge.classList.remove('show');
            }
        }
        renderCover(dom.coverEl, track.cover);
        updatePlayButtonIcon();
        updateProgressUI();
        updateMediaSession(track);
        renderQueueList();
    }

    function updateMediaSession(track) {
        if (!('mediaSession' in navigator) || !track) return;
        try {
            const coverUrl = getCoverUrl(track.cover);
            const artwork = coverUrl
                ? [{ src: new URL(coverUrl, window.location.origin).href }]
                : [];
            navigator.mediaSession.metadata = new MediaMetadata({
                title: track.title || 'Без названия',
                artist: track.artist || 'Amethyst Music',
                album: track.album || '',
                artwork
            });
        } catch (e) {}
    }

    function setupMediaSessionHandlers() {
        if (!('mediaSession' in navigator)) return;
        const handlers = [
            ['play', () => playerAPI.togglePlay()],
            ['pause', () => playerAPI.pause()],
            ['previoustrack', () => playerAPI.prev()],
            ['nexttrack', () => playerAPI.next()],
            ['seekbackward', (d) => playerAPI.seekToTime(Math.max(0, getCurrentSeconds() - (d?.seekOffset || 5)))],
            ['seekforward', (d) => playerAPI.seekToTime(Math.min(getDurationSeconds(), getCurrentSeconds() + (d?.seekOffset || 5)))],
            ['seekto', (d) => {
                if (typeof d?.seekTime === 'number') playerAPI.seekToTime(d.seekTime);
            }]
        ];
        for (const [action, fn] of handlers) {
            try {
                navigator.mediaSession.setActionHandler(action, fn);
            } catch (e) {}
        }
    }

    function applyAudioVolume() {
        if (!audio) return;
        audio.volume = isMuted ? 0 : Math.max(0, Math.min(1, volumeState));
    }

    function loadTrackAudio(track, seekSec = 0) {
        if (!audio || !track) return;
        const url = getTrackUrl(track);
        if (!url) return;
        pendingSeekTime = seekSec > 0 ? seekSec : 0;
        if (audio.getAttribute('data-src') !== url) {
            audio.setAttribute('data-src', url);
            audio.src = url;
        } else if (pendingSeekTime > 0 && Number.isFinite(audio.duration) && audio.duration > 0) {
            audio.currentTime = Math.min(pendingSeekTime, audio.duration);
            pendingSeekTime = 0;
        }
    }

    // ==================== DOM парящего мини-плеера и очереди ====================

    const playerHtml = `
        <div id="amethystBottomPlayer" class="amethyst-bottom-player">
            <div class="bbp-container">
                <div class="bbp-track-box">
                    <div class="bbp-cover" id="bbpCover">${ICONS.note}</div>
                    <div class="bbp-meta">
                        <div class="bbp-title" id="bbpTitle">Выберите трек</div>
                        <div class="bbp-artist-row">
                            <div class="bbp-artist" id="bbpArtist">Amethyst Music</div>
                            <span class="bbp-source-badge" id="bbpSourceBadge"></span>
                        </div>
                    </div>
                </div>

                <div class="bbp-center-box">
                    <div class="bbp-controls">
                        <button type="button" class="bbp-btn bbp-btn-extra" id="bbpShuffle" title="Случайный порядок" aria-label="Перемешивание">${ICONS.shuffle}</button>
                        <button type="button" class="bbp-btn" id="bbpPrev" title="Предыдущий (Shift+←)" aria-label="Предыдущий трек">${ICONS.prev}</button>
                        <button type="button" class="bbp-btn bbp-btn-play" id="bbpPlay" title="Воспроизведение (Space)" aria-label="Воспроизведение">${ICONS.play}</button>
                        <button type="button" class="bbp-btn" id="bbpNext" title="Следующий (Shift+→)" aria-label="Следующий трек">${ICONS.next}</button>
                        <button type="button" class="bbp-btn bbp-btn-extra" id="bbpRepeat" title="Повтор выключен" aria-label="Повтор">${ICONS.repeat}</button>
                    </div>
                    <div class="bbp-progress-row">
                        <span class="bbp-time" id="bbpCurrentTime">0:00</span>
                        <div class="bbp-progress-wrap" id="bbpProgressWrap" title="Перемотка">
                            <div class="bbp-progress-track">
                                <div class="bbp-progress-fill" id="bbpProgressFill">
                                    <div class="bbp-progress-handle"></div>
                                </div>
                            </div>
                        </div>
                        <span class="bbp-time bbp-time-right" id="bbpTotalTime">0:00</span>
                    </div>
                </div>

                <div class="bbp-right-box">
                    <div class="bbp-volume-wrap">
                        <button type="button" class="bbp-btn" id="bbpVolIcon" title="Звук (M)" aria-label="Громкость">${ICONS.volumeHigh}</button>
                        <input type="range" class="bbp-vol-slider" id="bbpVolSlider" min="0" max="1" step="0.01" value="0.7" title="Громкость" aria-label="Громкость">
                    </div>
                    <button type="button" class="bbp-queue-toggle" id="bbpQueueBtn" title="Очередь воспроизведения">
                        ${ICONS.queue} <span>Очередь</span> <span class="bbp-queue-count" id="bbpQueueCount"></span>
                    </button>
                    <a href="music.html" class="bbp-link-btn" title="Перейти в библиотеку">
                        ${ICONS.library} <span>Медиатека</span>
                    </a>
                </div>
            </div>
        </div>
    `;

    const queuePopoverHtml = `
        <div id="bbpQueuePopover" class="bbp-queue-popover" role="dialog" aria-label="Очередь воспроизведения">
            <div class="bbp-queue-head">
                <span>Очередь воспроизведения</span>
                <div class="bbp-queue-head-actions">
                    <button type="button" class="bbp-queue-clear" id="bbpQueueClear" title="Очистить очередь">Очистить</button>
                    <button type="button" class="bbp-queue-close" id="bbpQueueClose" aria-label="Закрыть очередь">×</button>
                </div>
            </div>
            <div class="bbp-queue-list" id="bbpQueueList"></div>
        </div>
    `;

    function initPlayerLogic() {
        audio = new Audio();
        audio.preload = 'metadata';

        dom = {
            progressWrap: document.getElementById('bbpProgressWrap'),
            progressFill: document.getElementById('bbpProgressFill'),
            coverEl: document.getElementById('bbpCover'),
            titleEl: document.getElementById('bbpTitle'),
            artistEl: document.getElementById('bbpArtist'),
            sourceBadge: document.getElementById('bbpSourceBadge'),
            currentTimeEl: document.getElementById('bbpCurrentTime'),
            totalTimeEl: document.getElementById('bbpTotalTime'),
            playBtn: document.getElementById('bbpPlay'),
            prevBtn: document.getElementById('bbpPrev'),
            nextBtn: document.getElementById('bbpNext'),
            shuffleBtn: document.getElementById('bbpShuffle'),
            repeatBtn: document.getElementById('bbpRepeat'),
            volSlider: document.getElementById('bbpVolSlider'),
            volIcon: document.getElementById('bbpVolIcon'),
            queueBtn: document.getElementById('bbpQueueBtn'),
            queueCount: document.getElementById('bbpQueueCount'),
            queuePopover: document.getElementById('bbpQueuePopover'),
            queueClear: document.getElementById('bbpQueueClear'),
            queueClose: document.getElementById('bbpQueueClose'),
            queueList: document.getElementById('bbpQueueList')
        };

        audio.addEventListener('loadedmetadata', () => {
            if (pendingSeekTime > 0 && Number.isFinite(audio.duration) && audio.duration > 0) {
                audio.currentTime = Math.min(pendingSeekTime, Math.max(0, audio.duration - 0.25));
                pendingSeekTime = 0;
            }
            updateProgressUI();
            emit('amethyst:timeupdate');
            emit('amethyst:statechange');
        });

        audio.addEventListener('timeupdate', () => {
            if (!isDragging) {
                updateProgressUI();
                emit('amethyst:timeupdate');
            }
        });

        audio.addEventListener('ended', () => {
            if (repeatMode === 'one') {
                audio.currentTime = 0;
                audio.play().catch(() => {});
                return;
            }
            playerAPI._advanceOnEnd();
        });

        audio.addEventListener('play', () => {
            isPlayingState = true;
            updatePlayButtonIcon();
            if (dom.coverEl) dom.coverEl.classList.add('playing');
            if ('mediaSession' in navigator) {
                try { navigator.mediaSession.playbackState = 'playing'; } catch (e) {}
            }
            renderQueueList();
            emit('amethyst:play');
            emit('amethyst:statechange');
            window.dispatchEvent(new CustomEvent('burmalda:play', { detail: { track: currentTrack } }));
        });

        audio.addEventListener('pause', () => {
            isPlayingState = false;
            updatePlayButtonIcon();
            if (dom.coverEl) dom.coverEl.classList.remove('playing');
            if ('mediaSession' in navigator) {
                try { navigator.mediaSession.playbackState = 'paused'; } catch (e) {}
            }
            saveState();
            renderQueueList();
            emit('amethyst:pause');
            emit('amethyst:statechange');
            window.dispatchEvent(new CustomEvent('burmalda:pause', { detail: { track: currentTrack } }));
        });

        audio.addEventListener('error', () => {
            isPlayingState = false;
            isLoadingPreview = false;
            updatePlayButtonIcon();
            if (dom.coverEl) dom.coverEl.classList.remove('playing');
            showToast('Не удалось воспроизвести аудиофайл', 'error');
            emit('amethyst:error');
            emit('amethyst:statechange');
        });

        function calcRatioFromEvent(e) {
            const rect = dom.progressWrap.getBoundingClientRect();
            if (!rect.width) return 0;
            return Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        }

        function previewSeek(ratio) {
            const dur = getDurationSeconds();
            dom.progressFill.style.width = `${ratio * 100}%`;
            if (dur > 0) {
                dom.currentTimeEl.textContent = formatTime(ratio * dur);
            }
        }

        dom.progressWrap.addEventListener('pointerdown', (e) => {
            if (!currentTrack && (!audio || !audio.src)) return;
            isDragging = true;
            dom.progressWrap.classList.add('dragging');
            try { dom.progressWrap.setPointerCapture(e.pointerId); } catch (err) {}
            previewSeek(calcRatioFromEvent(e));
        });

        dom.progressWrap.addEventListener('pointermove', (e) => {
            if (!isDragging) return;
            previewSeek(calcRatioFromEvent(e));
        });

        function finishSeek(e, shouldCommit) {
            if (!isDragging) return;
            isDragging = false;
            dom.progressWrap.classList.remove('dragging');
            try { dom.progressWrap.releasePointerCapture(e.pointerId); } catch (err) {}
            if (shouldCommit) {
                playerAPI.seek(calcRatioFromEvent(e));
            } else {
                updateProgressUI();
            }
        }

        dom.progressWrap.addEventListener('pointerup', (e) => finishSeek(e, true));
        dom.progressWrap.addEventListener('pointercancel', (e) => finishSeek(e, false));

        dom.playBtn.addEventListener('click', () => { dom.playBtn.blur(); playerAPI.togglePlay(); });
        dom.prevBtn.addEventListener('click', () => { dom.prevBtn.blur(); playerAPI.prev(); });
        dom.nextBtn.addEventListener('click', () => { dom.nextBtn.blur(); playerAPI.next(); });
        dom.shuffleBtn.addEventListener('click', () => { dom.shuffleBtn.blur(); playerAPI.toggleShuffle(); });
        dom.repeatBtn.addEventListener('click', () => { dom.repeatBtn.blur(); playerAPI.cycleRepeat(); });
        dom.volSlider.addEventListener('input', (e) => playerAPI.setVolume(parseFloat(e.target.value)));
        dom.volIcon.addEventListener('click', () => { dom.volIcon.blur(); playerAPI.toggleMute(); });

        function setQueueOpen(open) {
            dom.queuePopover.classList.toggle('open', open);
            dom.queueBtn.classList.toggle('active', open);
            if (open) renderQueueList();
        }

        dom.queueBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            dom.queueBtn.blur();
            setQueueOpen(!dom.queuePopover.classList.contains('open'));
        });

        dom.queueClose.addEventListener('click', () => setQueueOpen(false));
        if (dom.queueClear) {
            dom.queueClear.addEventListener('click', (e) => {
                e.stopPropagation();
                playerAPI.clearQueue();
            });
        }

        if (dom.artistEl) {
            dom.artistEl.addEventListener('click', () => {
                if (currentTrack && currentTrack.artist) {
                    openArtistByName(currentTrack.artist);
                }
            });
        }

        ensureArtistsCache().then(() => {
            if (currentTrack) updateTrackUI(currentTrack);
        });

        dom.queueList.addEventListener('click', (e) => {
            const removeBtn = e.target.closest('.bbp-queue-remove[data-q-remove]');
            if (removeBtn) {
                e.stopPropagation();
                const idx = Number(removeBtn.getAttribute('data-q-remove'));
                playerAPI.removeFromQueue(idx);
                return;
            }
            const item = e.target.closest('.bbp-queue-item[data-q-index]');
            if (!item) return;
            const idx = Number(item.getAttribute('data-q-index'));
            if (queue[idx]) {
                playerAPI.playTrack(queue[idx]);
            }
        });

        document.addEventListener('click', (e) => {
            if (dom.queuePopover.classList.contains('open') &&
                !e.target.closest('#bbpQueuePopover') &&
                !e.target.closest('#bbpQueueBtn')) {
                setQueueOpen(false);
            }
        });

        window.addEventListener('keydown', (e) => {
            const target = e.target;
            const tag = (target && target.tagName ? target.tagName : '').toLowerCase();
            if (tag === 'input' || tag === 'textarea' || tag === 'select' || (target && target.isContentEditable)) {
                return;
            }

            if (e.code === 'Space') {
                if (target && target.closest && target.closest('button, a, [role="button"]')) return;
                e.preventDefault();
                playerAPI.togglePlay();
            } else if (e.code === 'ArrowRight' && (e.shiftKey || e.ctrlKey) && !e.altKey) {
                e.preventDefault();
                playerAPI.next();
            } else if (e.code === 'ArrowLeft' && (e.shiftKey || e.ctrlKey) && !e.altKey) {
                e.preventDefault();
                playerAPI.prev();
            } else if (e.code === 'ArrowRight' && !e.altKey && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
                e.preventDefault();
                const dur = getDurationSeconds();
                if (dur > 0) playerAPI.seekToTime(Math.min(dur, getCurrentSeconds() + 5));
            } else if (e.code === 'ArrowLeft' && !e.altKey && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
                e.preventDefault();
                const dur = getDurationSeconds();
                if (dur > 0) playerAPI.seekToTime(Math.max(0, getCurrentSeconds() - 5));
            } else if (e.code === 'ArrowUp' && !e.altKey && !e.metaKey) {
                e.preventDefault();
                const base = isMuted ? 0 : volumeState;
                playerAPI.setVolume(Math.min(1, base + 0.05));
            } else if (e.code === 'ArrowDown' && !e.altKey && !e.metaKey) {
                e.preventDefault();
                const base = isMuted ? 0 : volumeState;
                playerAPI.setVolume(Math.max(0, base - 0.05));
            } else if ((e.key === 'm' || e.key === 'M' || e.key === 'ь' || e.key === 'Ь') && !e.ctrlKey && !e.altKey && !e.metaKey) {
                e.preventDefault();
                playerAPI.toggleMute();
            } else if (e.key === 'Escape' && dom.queuePopover.classList.contains('open')) {
                setQueueOpen(false);
            }
        });

        setupMediaSessionHandlers();

        setInterval(() => {
            if (isPlayingState) saveState();
        }, 2000);
        window.addEventListener('pagehide', saveState);
        window.addEventListener('beforeunload', saveState);

        const saved = restoreState();
        if (saved) {
            if (typeof saved.volume === 'number' && Number.isFinite(saved.volume)) {
                volumeState = Math.max(0, Math.min(1, saved.volume));
            }
            if (typeof saved.prevVolume === 'number' && Number.isFinite(saved.prevVolume)) {
                prevVolume = Math.max(0.05, Math.min(1, saved.prevVolume));
            }
            isMuted = Boolean(saved.isMuted);
            isShuffle = Boolean(saved.isShuffle);
            if (saved.repeatMode === 'all' || saved.repeatMode === 'one' || saved.repeatMode === 'none') {
                repeatMode = saved.repeatMode;
            }
            if (saved.track && (saved.track.url || saved.track.filename || saved.track.previewEndpoint)) {
                currentTrack = saved.track;
                pendingSeekTime = typeof saved.time === 'number' && saved.time > 0 ? saved.time : 0;
                if (saved.queueSource === 'catalog' && Array.isArray(saved.queue) && saved.queue.length > 0) {
                    queue = saved.queue;
                    currentIndex = queue.findIndex(t => isSameTrack(t, currentTrack));
                }
                if (currentTrack.url || currentTrack.filename) {
                    loadTrackAudio(currentTrack, pendingSeekTime);
                    const isFreshNav = !saved.savedAt || (Date.now() - saved.savedAt) < 15000;
                    if (saved.wasPlaying && isFreshNav) {
                        applyAudioVolume();
                        audio.play().catch((err) => {
                            if (err && err.name === 'NotAllowedError') {
                                const resumeOnce = () => {
                                    document.removeEventListener('pointerdown', resumeOnce, true);
                                    document.removeEventListener('keydown', resumeOnce, true);
                                    if (audio && audio.paused && currentTrack) {
                                        applyAudioVolume();
                                        audio.play().catch(() => {});
                                    }
                                };
                                document.addEventListener('pointerdown', resumeOnce, true);
                                document.addEventListener('keydown', resumeOnce, true);
                            }
                        });
                    }
                }
            }
        }

        applyAudioVolume();
        updateVolumeUI();
        updateModeButtonsUI();
        updateTrackUI(currentTrack);
        emit('amethyst:statechange');

        fetch('/api/user-tracks')
            .then(res => (res.ok ? res.json() : []))
            .then(data => {
                if (Array.isArray(data)) {
                    playerAPI.syncTracks(data);
                }
            })
            .catch(() => {});
    }

    function pickShuffleIndex(allowRepeatAll) {
        if (!queue.length) return -1;
        if (queue.length === 1) return allowRepeatAll ? 0 : -1;

        const unplayed = [];
        for (let i = 0; i < queue.length; i++) {
            const key = getTrackKey(queue[i], i);
            if (!shufflePlayedIds.has(key) && i !== currentIndex) {
                unplayed.push(i);
            }
        }

        if (unplayed.length > 0) {
            return unplayed[Math.floor(Math.random() * unplayed.length)];
        }

        if (!allowRepeatAll) return -1;

        shufflePlayedIds.clear();
        if (currentIndex >= 0 && queue[currentIndex]) {
            shufflePlayedIds.add(getTrackKey(queue[currentIndex], currentIndex));
        }
        let nextIdx = Math.floor(Math.random() * queue.length);
        if (nextIdx === currentIndex) {
            nextIdx = (nextIdx + 1) % queue.length;
        }
        return nextIdx;
    }

    let originalQueue = [];

    function shuffleList(items, pinTrack = null) {
        const list = Array.isArray(items) ? items.slice() : [];
        if (list.length <= 1) return list;
        let pinned = null;
        const rest = [];
        for (const item of list) {
            if (!pinned && pinTrack && isSameTrack(item, pinTrack)) {
                pinned = item;
            } else {
                rest.push(item);
            }
        }
        for (let i = rest.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = rest[i];
            rest[i] = rest[j];
            rest[j] = tmp;
        }
        return pinned ? [pinned, ...rest] : rest;
    }

    const playerAPI = {
        playTrack: async function (track, trackList = null, _internal = {}) {
            if (!audio || !track) return;
            const mySeq = ++playRequestSeq;

            if (Array.isArray(trackList)) {
                originalQueue = trackList.slice();
                queue = isShuffle ? shuffleList(originalQueue, track) : trackList.slice();
            }

            if (queue.length > 0) {
                const idx = queue.findIndex(t => isSameTrack(t, track));
                if (idx !== -1) {
                    currentIndex = idx;
                    currentTrack = queue[idx];
                } else {
                    currentIndex = -1;
                    currentTrack = track;
                }
            } else {
                currentIndex = -1;
                currentTrack = track;
            }

            if (currentTrack) {
                shufflePlayedIds.add(getTrackKey(currentTrack, currentIndex));
            }

            if (!currentTrack.url && !currentTrack.filename && currentTrack.previewEndpoint) {
                audio.pause();
                isPlayingState = false;
                isLoadingPreview = true;
                pendingSeekTime = 0;
                updateTrackUI(currentTrack);
                emit('amethyst:trackchange');
                emit('amethyst:statechange');

                try {
                    const res = await fetch(currentTrack.previewEndpoint);
                    if (mySeq !== playRequestSeq) return;
                    const data = await res.json().catch(() => ({}));
                    if (!res.ok || !data.url) {
                        throw new Error(data.error || 'Превью для этого трека не найдено');
                    }
                    currentTrack.url = data.url;
                    currentTrack.source = data.source || 'preview';
                    if (data.duration && !currentTrack.duration) {
                        currentTrack.duration = data.duration;
                    }
                    isLoadingPreview = false;
                } catch (err) {
                    if (mySeq !== playRequestSeq) return;
                    isLoadingPreview = false;
                    updateTrackUI(currentTrack);
                    emit('amethyst:statechange');

                    const skipCount = _internal.skipCount || 0;
                    if (_internal.isAutoAdvance && queue.length > 1 && skipCount < 5) {
                        this._advanceOnEnd(skipCount + 1);
                    } else {
                        showToast(err.message || 'Превью для этого трека не найдено', 'info');
                    }
                    return;
                }
            }

            if (mySeq !== playRequestSeq) return;

            isLoadingPreview = false;
            pendingSeekTime = 0;
            const fileUrl = getTrackUrl(currentTrack);
            audio.setAttribute('data-src', fileUrl);
            audio.src = fileUrl;
            audio.currentTime = 0;
            applyAudioVolume();

            updateTrackUI(currentTrack);
            saveState();
            emit('amethyst:trackchange');
            emit('amethyst:statechange');

            // Фиксируем время прослушивания трека для блока «Недавно прослушанные»
            if (currentTrack && currentTrack.id && !isCatalogLikeTrack(currentTrack)) {
                fetch(`/api/user-tracks/${currentTrack.id}/play`, { method: 'POST' }).catch(() => {});
            }

            audio.play().catch(err => {
                if (err && err.name === 'NotAllowedError') {
                    console.warn('Автовоспроизведение заблокировано браузером до клика:', err);
                }
            });
        },

        togglePlay: function () {
            if (!audio) return;
            if (!currentTrack && (!audio.src || audio.src === '')) {
                if (queue.length > 0) {
                    this.playTrack(queue[0], queue);
                } else {
                    showToast('Библиотека пуста — загрузите треки', 'info');
                }
                return;
            }
            if (currentTrack && !currentTrack.url && !currentTrack.filename && currentTrack.previewEndpoint) {
                this.playTrack(currentTrack);
                return;
            }
            if (!audio.getAttribute('data-src') && currentTrack) {
                loadTrackAudio(currentTrack, pendingSeekTime);
            }
            if (audio.paused) {
                applyAudioVolume();
                audio.play().catch(err => {
                    console.warn('Не удалось запустить воспроизведение:', err);
                });
            } else {
                audio.pause();
            }
        },

        pause: function () {
            if (audio && !audio.paused) audio.pause();
        },

        stop: function () {
            if (!audio) return;
            playRequestSeq++;
            isLoadingPreview = false;
            audio.pause();
            audio.removeAttribute('src');
            audio.removeAttribute('data-src');
            audio.load();
            currentTrack = null;
            currentIndex = -1;
            pendingSeekTime = 0;
            isPlayingState = false;
            shufflePlayedIds.clear();
            clearSavedTrackState();
            updateTrackUI(null);
            emit('amethyst:trackchange');
            emit('amethyst:statechange');
        },

        next: function () {
            if (!queue || queue.length === 0) return;
            const nextIdx = (currentIndex + 1) % queue.length;
            if (nextIdx >= 0 && queue[nextIdx]) {
                this.playTrack(queue[nextIdx], null, { isAutoAdvance: true, skipCount: 0 });
            }
        },

        _advanceOnEnd: function (skipCount = 0) {
            if (!queue || queue.length === 0) {
                isPlayingState = false;
                updatePlayButtonIcon();
                if (dom.coverEl) dom.coverEl.classList.remove('playing');
                emit('amethyst:statechange');
                return;
            }

            const nextIdx = currentIndex + 1;
            if (nextIdx < queue.length) {
                this.playTrack(queue[nextIdx], null, { isAutoAdvance: true, skipCount });
                return;
            }
            if (repeatMode === 'all') {
                if (isShuffle && queue.length > 1) {
                    queue = shuffleList(originalQueue.length ? originalQueue : queue, null);
                    if (currentTrack && isSameTrack(queue[0], currentTrack)) {
                        queue.push(queue.shift());
                    }
                    renderQueueList();
                }
                this.playTrack(queue[0], null, { isAutoAdvance: true, skipCount });
                return;
            }

            isPlayingState = false;
            if (audio) audio.currentTime = 0;
            pendingSeekTime = 0;
            updatePlayButtonIcon();
            if (dom.coverEl) dom.coverEl.classList.remove('playing');
            updateProgressUI();
            saveState();
            renderQueueList();
            emit('amethyst:pause');
            emit('amethyst:statechange');
        },

        prev: function () {
            if (!queue || queue.length === 0) return;
            if (getCurrentSeconds() > 3) {
                this.seekToTime(0);
                return;
            }
            const prevIdx = currentIndex > 0 ? currentIndex - 1 : queue.length - 1;
            if (queue[prevIdx]) {
                this.playTrack(queue[prevIdx], null, { isAutoAdvance: true, skipCount: 0 });
            }
        },

        seek: function (ratio) {
            const clamped = Math.max(0, Math.min(1, Number(ratio) || 0));
            const dur = getDurationSeconds();
            if (dur > 0) this.seekToTime(clamped * dur);
        },

        seekToTime: function (sec) {
            const dur = getDurationSeconds();
            const target = Math.max(0, dur > 0 ? Math.min(sec, dur) : sec);
            if (audio && Number.isFinite(audio.duration) && audio.duration > 0) {
                audio.currentTime = target;
                pendingSeekTime = 0;
            } else {
                pendingSeekTime = target;
            }
            updateProgressUI();
            saveState();
            emit('amethyst:timeupdate');
        },

        setVolume: function (val) {
            const num = Math.max(0, Math.min(1, Number(val)));
            if (!Number.isFinite(num)) return;
            volumeState = num;
            if (num > 0) {
                prevVolume = num;
                isMuted = false;
            } else {
                isMuted = true;
            }
            applyAudioVolume();
            updateVolumeUI();
            saveState();
            emit('amethyst:statechange');
        },

        toggleMute: function () {
            if (!isMuted && volumeState > 0) {
                prevVolume = volumeState;
                isMuted = true;
            } else {
                isMuted = false;
                if (volumeState <= 0.01) {
                    volumeState = prevVolume > 0.05 ? prevVolume : 0.7;
                }
            }
            applyAudioVolume();
            updateVolumeUI();
            saveState();
            emit('amethyst:statechange');
        },

        setShuffle: function (enabled) {
            const nextVal = Boolean(enabled);
            const changed = nextVal !== isShuffle;
            isShuffle = nextVal;
            shufflePlayedIds.clear();

            if (isShuffle) {
                if (changed || originalQueue.length === 0) {
                    originalQueue = queue.slice();
                }
                queue = shuffleList(originalQueue.length ? originalQueue : queue, currentTrack);
            } else if (originalQueue.length > 0) {
                queue = originalQueue.slice();
                originalQueue = [];
            }

            currentIndex = currentTrack ? queue.findIndex(t => isSameTrack(t, currentTrack)) : -1;
            if (currentTrack) shufflePlayedIds.add(getTrackKey(currentTrack, currentIndex));
            updateModeButtonsUI();
            renderQueueList();
            saveState();
            emit('amethyst:statechange');
            return isShuffle;
        },

        toggleShuffle: function () {
            return this.setShuffle(!isShuffle);
        },

        setRepeat: function (mode) {
            if (mode === 'none' || mode === 'all' || mode === 'one') repeatMode = mode;
            updateModeButtonsUI();
            saveState();
            emit('amethyst:statechange');
            return repeatMode;
        },

        cycleRepeat: function () {
            const nextMode = repeatMode === 'none' ? 'all' : (repeatMode === 'all' ? 'one' : 'none');
            return this.setRepeat(nextMode);
        },

        setQueue: function (tracks) {
            const list = Array.isArray(tracks) ? tracks.slice() : [];
            originalQueue = list.slice();
            queue = isShuffle ? shuffleList(originalQueue, currentTrack) : list;
            if (currentTrack) currentIndex = queue.findIndex(t => isSameTrack(t, currentTrack));
            else currentIndex = -1;
            renderQueueList();
            emit('amethyst:statechange');
        },

        removeFromQueue: function (idx) {
            if (!Number.isInteger(idx) || idx < 0 || idx >= queue.length) return;
            const removed = queue[idx];
            queue.splice(idx, 1);
            if (originalQueue.length > 0) {
                const origIdx = originalQueue.findIndex(t => isSameTrack(t, removed));
                if (origIdx !== -1) originalQueue.splice(origIdx, 1);
            }
            if (currentTrack && isSameTrack(removed, currentTrack)) {
                currentIndex = -1;
            } else if (currentTrack) {
                currentIndex = queue.findIndex(t => isSameTrack(t, currentTrack));
            }
            renderQueueList();
            saveState();
            emit('amethyst:statechange');
        },

        clearQueue: function () {
            queue = [];
            originalQueue = [];
            currentIndex = -1;
            renderQueueList();
            saveState();
            emit('amethyst:statechange');
            showToast('Очередь очищена', 'info');
        },

        syncTracks: function (tracks) {
            const list = Array.isArray(tracks) ? tracks.slice() : [];

            if (isCatalogLikeTrack(currentTrack)) {
                if (!queue.length) {
                    originalQueue = list.slice();
                    queue = isShuffle ? shuffleList(originalQueue, currentTrack) : list;
                }
                renderQueueList();
                emit('amethyst:statechange');
                return;
            }

            originalQueue = list.slice();
            queue = isShuffle ? shuffleList(originalQueue, currentTrack) : list;

            if (!currentTrack) {
                currentIndex = -1;
                renderQueueList();
                emit('amethyst:statechange');
                return;
            }

            const idx = queue.findIndex(t => isSameTrack(t, currentTrack));
            if (idx !== -1) {
                currentIndex = idx;
                currentTrack = queue[idx];
                updateTrackUI(currentTrack);
                saveState();
                emit('amethyst:statechange');
            } else if (currentTrack.id && Number(currentTrack.id) > 0) {
                this.stop();
            } else {
                currentIndex = -1;
                renderQueueList();
                emit('amethyst:statechange');
            }
        },

        getState: getPublicState,
        getCurrentTrack: () => currentTrack,
        isPlaying: () => isPlayingState,
        openArtistByName,
        findArtistIdSync,
        ensureArtistsCache,
        getCoverUrl,
        formatTime,
        showToast,
        initNavbar,
        observeReveals,
        getPageSignal: () => pageAbortController.signal,
        navigate: (url) => navigateSoft(url, true),
        icons: ICONS
    };

    let pageAbortController = new AbortController();
    let currentSoftPath = normalizeSoftPath(window.location.pathname);
    let isSoftNavigating = false;

    function normalizeSoftPath(pathname) {
        if (!pathname || pathname === '/') return '/index.html';
        return pathname;
    }

    function isSoftNavEligible(href) {
        if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return false;
        try {
            const dest = new URL(href, window.location.href);
            if (dest.origin !== window.location.origin) return false;
            const norm = normalizeSoftPath(dest.pathname);
            return norm === '/index.html' || norm === '/music.html' || norm === '/artists.html';
        } catch (e) {
            return false;
        }
    }

    function markInitialPageStyles() {
        document.head.querySelectorAll('style').forEach(st => {
            if (st.id !== 'amethystPlayerStyles') {
                st.setAttribute('data-amethyst-page-style', '1');
            }
        });
    }

    async function navigateSoft(targetUrl, pushHistory = true) {
        if (isSoftNavigating) return;
        let dest;
        try {
            dest = new URL(targetUrl, window.location.href);
        } catch (e) {
            window.location.href = targetUrl;
            return;
        }

        if (dest.href === window.location.href && pushHistory) return;

        isSoftNavigating = true;
        try {
            const res = await fetch(dest.href, { credentials: 'same-origin' });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const htmlText = await res.text();
            const parsed = new DOMParser().parseFromString(htmlText, 'text/html');

            // Отключаем глобальные обработчики предыдущей страницы
            pageAbortController.abort();
            pageAbortController = new AbortController();
            document.body.style.overflow = '';

            if (parsed.title) {
                document.title = parsed.title;
            }

            // Меняем страничные <style>, не трогая styles.css и #amethystPlayerStyles
            document.head.querySelectorAll('style[data-amethyst-page-style]').forEach(el => el.remove());
            parsed.head.querySelectorAll('style').forEach(st => {
                const clone = document.createElement('style');
                clone.setAttribute('data-amethyst-page-style', '1');
                clone.textContent = st.textContent;
                document.head.appendChild(clone);
            });

            // Сохраняем постоянные узлы плеера и тостов, заменяем только контент страницы
            const keepIds = new Set(['amethystBottomPlayer', 'bbpQueuePopover', 'amethystToast']);
            const anchor = document.getElementById('amethystBottomPlayer');
            Array.from(document.body.children).forEach(child => {
                if (!keepIds.has(child.id)) {
                    child.remove();
                }
            });

            const inlineScripts = [];
            Array.from(parsed.body.childNodes).forEach(node => {
                if (node.nodeType === 1 && node.tagName === 'SCRIPT') {
                    if (!node.getAttribute('src') && node.textContent.trim()) {
                        inlineScripts.push(node.textContent);
                    }
                    return;
                }
                const imported = document.importNode(node, true);
                if (anchor && anchor.parentNode === document.body) {
                    document.body.insertBefore(imported, anchor);
                } else {
                    document.body.appendChild(imported);
                }
            });

            currentSoftPath = normalizeSoftPath(dest.pathname);
            if (pushHistory) {
                history.pushState({ amethystSoft: true }, '', dest.href);
            }

            window.scrollTo(0, 0);
            initNavbar();
            observeReveals(document);

            for (const code of inlineScripts) {
                try {
                    const runner = new Function(code);
                    runner();
                } catch (scriptErr) {
                    console.error('Ошибка инициализации страницы:', scriptErr);
                }
            }
        } catch (err) {
            console.warn('Мягкий переход не удался, выполняется обычная навигация:', err);
            window.location.href = dest.href;
        } finally {
            isSoftNavigating = false;
        }
    }

    function initSoftRouter() {
        if (window.__amethystRouterBound) return;
        window.__amethystRouterBound = true;
        markInitialPageStyles();

        document.addEventListener('click', (e) => {
            if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            const link = e.target && e.target.closest ? e.target.closest('a[href]') : null;
            if (!link || link.target === '_blank' || link.hasAttribute('download')) return;
            const href = link.getAttribute('href');
            if (!isSoftNavEligible(href)) return;
            e.preventDefault();
            navigateSoft(link.href, true);
        });

        window.addEventListener('popstate', () => {
            const nextPath = normalizeSoftPath(window.location.pathname);
            if (nextPath !== currentSoftPath) {
                navigateSoft(window.location.href, false);
            }
        });
    }

    let smoothRevealObserver = null;

    function observeReveals(root) {
        const els = (root || document).querySelectorAll('.smooth-reveal');
        if (!els.length) return;
        const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reduced || !('IntersectionObserver' in window)) {
            els.forEach(el => el.classList.add('in-view'));
            return;
        }
        if (!smoothRevealObserver) {
            smoothRevealObserver = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('in-view');
                        smoothRevealObserver.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.05, rootMargin: '0px 0px -18px 0px' });
        }
        els.forEach(el => {
            if (el.classList.contains('in-view')) return;
            const r = el.getBoundingClientRect();
            if (r.height > 0 && r.top < window.innerHeight * 0.96 && r.bottom > 0) {
                requestAnimationFrame(() => el.classList.add('in-view'));
                return;
            }
            smoothRevealObserver.unobserve(el);
            smoothRevealObserver.observe(el);
        });
    }

    window.AmethystPlayer = playerAPI;
    window.BurmaldaPlayer = playerAPI;

    function bootstrap() {
        injectStyles();
        initNavbar();
        initSoftRouter();
        observeReveals(document);
        if (!document.getElementById('amethystBottomPlayer')) {
            const pWrap = document.createElement('div');
            pWrap.innerHTML = playerHtml;
            document.body.appendChild(pWrap.firstElementChild);

            const qWrap = document.createElement('div');
            qWrap.innerHTML = queuePopoverHtml;
            document.body.appendChild(qWrap.firstElementChild);

            initPlayerLogic();
        }
        // Регистрация Service Worker для поддержки PWA
        if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
            navigator.serviceWorker.register('/sw.js').catch(() => {});
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootstrap);
    } else {
        bootstrap();
    }
})();
