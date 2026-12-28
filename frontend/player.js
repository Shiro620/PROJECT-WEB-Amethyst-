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
        :root {
            --amethyst-dock-c1: rgba(139, 92, 246, 0.26);
            --amethyst-dock-c2: rgba(192, 132, 252, 0.20);
            --amethyst-dock-border: rgba(216, 180, 254, 0.30);
            --amethyst-dock-sheen: rgba(192, 132, 252, 0.72);
            --amethyst-dock-glow: rgba(168, 85, 247, 0.30);
        }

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
            background: linear-gradient(125deg, var(--amethyst-dock-c1) 0%, rgba(15, 11, 26, 0.80) 48%, var(--amethyst-dock-c2) 100%);
            backdrop-filter: blur(32px) saturate(1.85);
            -webkit-backdrop-filter: blur(32px) saturate(1.85);
            border: 1px solid var(--amethyst-dock-border);
            border-radius: 22px;
            box-shadow: 0 22px 56px rgba(0, 0, 0, 0.72), 0 0 38px var(--amethyst-dock-glow), inset 0 1px 0 rgba(255, 255, 255, 0.22);
            z-index: 99999;
            display: flex;
            align-items: center;
            font-family: 'Inter', 'Segoe UI', system-ui, sans-serif;
            color: #f8f7ff;
            user-select: none;
            transition: transform 0.3s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.3s ease, border-color 0.55s ease, box-shadow 0.55s ease;
        }

        .amethyst-bottom-player::before {
            content: '';
            position: absolute;
            top: -1px;
            left: 14%;
            right: 14%;
            height: 1px;
            background: linear-gradient(90deg, transparent, var(--amethyst-dock-sheen), rgba(243, 232, 255, 0.65), var(--amethyst-dock-sheen), transparent);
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
            position: relative;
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
            cursor: pointer;
            box-shadow: 0 6px 18px rgba(0, 0, 0, 0.45);
            transition: box-shadow 0.3s ease, transform 0.2s ease;
        }

        .bbp-cover:hover {
            transform: scale(1.04);
        }

        .bbp-cover::after {
            content: '⤢';
            position: absolute;
            inset: 0;
            display: flex;
            align-items: center;
            justify-content: center;
            background: rgba(9, 7, 18, 0.58);
            color: #fff;
            font-size: 1.05em;
            opacity: 0;
            transition: opacity 0.18s ease;
            pointer-events: none;
        }

        .bbp-cover:hover::after {
            opacity: 1;
        }

        .bbp-title {
            font-size: 0.92em;
            font-weight: 600;
            color: #f5f3ff;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            line-height: 1.3;
            cursor: pointer;
            transition: color 0.16s ease;
        }

        .bbp-title:hover {
            color: #d8b4fe;
        }

        .bbp-sleep-btn {
            position: relative;
        }

        .bbp-sleep-btn.active {
            color: #c084fc;
            background: rgba(157, 92, 255, 0.18);
        }

        .bbp-sleep-dot {
            position: absolute;
            top: 4px;
            right: 4px;
            width: 6px;
            height: 6px;
            border-radius: 50%;
            background: #c084fc;
            display: none;
        }

        .bbp-sleep-btn.active .bbp-sleep-dot {
            display: block;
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
            position: relative;
            background: transparent;
            border: 1px solid transparent;
            color: rgba(255, 255, 255, 0.88);
            cursor: pointer;
            padding: 0;
            border-radius: 50%;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1), color 0.2s ease, background 0.2s ease, border-color 0.2s ease, box-shadow 0.24s ease;
            width: 34px;
            height: 34px;
        }

        .bbp-btn:hover {
            color: #ffffff;
            background: rgba(192, 132, 252, 0.18);
            border-color: rgba(216, 180, 254, 0.34);
            box-shadow: 0 6px 18px rgba(10, 4, 28, 0.24), 0 0 18px rgba(168, 85, 247, 0.42), inset 0 1px 1px rgba(255, 255, 255, 0.38);
            transform: scale(1.08);
        }

        .bbp-btn:active {
            transform: scale(0.92);
        }

        .bbp-btn-extra {
            color: rgba(255, 255, 255, 0.78);
        }

        .bbp-btn.active {
            color: #f3e8ff;
            background: linear-gradient(135deg, rgba(192, 132, 252, 0.32), rgba(139, 92, 246, 0.16));
            border-color: rgba(216, 180, 254, 0.42);
            box-shadow: 0 4px 16px rgba(10, 4, 28, 0.18), 0 0 16px rgba(168, 85, 247, 0.45), inset 0 1px 1px rgba(255, 255, 255, 0.45);
        }

        .bbp-btn-extra.active::after {
            content: '';
            position: absolute;
            bottom: -5px;
            left: 50%;
            width: 3.5px;
            height: 3.5px;
            border-radius: 50%;
            background: #e9d5ff;
            transform: translateX(-50%);
            box-shadow: 0 0 8px rgba(192, 132, 252, 0.95);
        }

        .bbp-btn-play {
            width: 40px;
            height: 40px;
            color: #ffffff;
            background: linear-gradient(145deg, rgba(216, 180, 254, 0.42) 0%, rgba(139, 92, 246, 0.30) 50%, rgba(192, 132, 252, 0.40) 100%);
            backdrop-filter: blur(20px) saturate(2);
            -webkit-backdrop-filter: blur(20px) saturate(2);
            border: 1px solid rgba(233, 213, 255, 0.55);
            box-shadow: 0 8px 24px rgba(10, 4, 28, 0.34), 0 0 22px rgba(168, 85, 247, 0.55), 0 0 42px rgba(139, 92, 246, 0.25), inset 0 1.5px 1px rgba(255, 255, 255, 0.65), inset 0 -2px 5px rgba(192, 132, 252, 0.25);
        }

        .bbp-btn-play svg {
            filter: drop-shadow(0 0 5px rgba(233, 213, 255, 0.8));
        }

        .bbp-btn-play:hover {
            transform: scale(1.07);
            color: #fff;
            background: linear-gradient(145deg, rgba(216, 180, 254, 0.55) 0%, rgba(139, 92, 246, 0.40) 50%, rgba(192, 132, 252, 0.52) 100%);
            border-color: rgba(243, 232, 255, 0.72);
            box-shadow: 0 10px 28px rgba(10, 4, 28, 0.38), 0 0 28px rgba(168, 85, 247, 0.72), 0 0 54px rgba(139, 92, 246, 0.36), inset 0 1.5px 1px rgba(255, 255, 255, 0.78);
        }

        .bbp-btn-play:active {
            transform: scale(0.94);
        }

        .bbp-btn-play.is-playing {
            animation: bbpAmethystPulse 2.8s ease-in-out infinite;
        }

        .bbp-btn-play.is-playing:hover {
            animation: none;
        }

        @keyframes bbpAmethystPulse {
            0%, 100% { box-shadow: 0 8px 24px rgba(10, 4, 28, 0.34), 0 0 18px rgba(168, 85, 247, 0.45), 0 0 36px rgba(139, 92, 246, 0.22), inset 0 1.5px 1px rgba(255, 255, 255, 0.65), inset 0 -2px 5px rgba(192, 132, 252, 0.25); }
            50% { box-shadow: 0 8px 24px rgba(10, 4, 28, 0.34), 0 0 30px rgba(192, 132, 252, 0.75), 0 0 56px rgba(139, 92, 246, 0.42), inset 0 1.5px 1px rgba(255, 255, 255, 0.7), inset 0 -2px 5px rgba(192, 132, 252, 0.35); }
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

        .bbp-hover-time {
            position: absolute;
            bottom: calc(100% + 9px);
            left: 0;
            transform: translateX(-50%) translateY(4px) scale(0.94);
            padding: 3px 8px;
            border-radius: 8px;
            background: rgba(18, 12, 34, 0.9);
            backdrop-filter: blur(14px);
            -webkit-backdrop-filter: blur(14px);
            border: 1px solid rgba(216, 180, 254, 0.3);
            box-shadow: 0 8px 22px rgba(0, 0, 0, 0.5);
            color: #f8f7ff;
            font-size: 0.72em;
            font-weight: 600;
            font-variant-numeric: tabular-nums;
            line-height: 1.2;
            white-space: nowrap;
            pointer-events: none;
            opacity: 0;
            transition: opacity 0.16s ease, transform 0.16s cubic-bezier(0.22, 1, 0.36, 1);
            z-index: 5;
        }

        .bbp-progress-wrap.hovering .bbp-hover-time,
        .bbp-progress-wrap.dragging .bbp-hover-time {
            opacity: 1;
            transform: translateX(-50%) translateY(0) scale(1);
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
            gap: 8px;
            min-width: 0;
            margin-left: auto;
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
            color: #f5f3ff;
            text-decoration: none;
            width: 36px;
            height: 36px;
            padding: 0;
            border-radius: 50%;
            background: linear-gradient(145deg, rgba(216, 180, 254, 0.20), rgba(139, 92, 246, 0.14));
            border: 1px solid rgba(233, 213, 255, 0.30);
            box-shadow: 0 4px 14px rgba(168, 85, 247, 0.20), inset 0 1px 1px rgba(255, 255, 255, 0.32);
            font-size: 0.8em;
            font-weight: 500;
            font-family: inherit;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            transition: all 0.2s ease;
            flex-shrink: 0;
        }

        .bbp-link-btn:hover,
        .bbp-queue-toggle:hover,
        .bbp-queue-toggle.active {
            background: linear-gradient(145deg, rgba(216, 180, 254, 0.38), rgba(139, 92, 246, 0.28));
            border-color: rgba(243, 232, 255, 0.58);
            box-shadow: 0 6px 20px rgba(168, 85, 247, 0.45), inset 0 1px 1px rgba(255, 255, 255, 0.5);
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
            background: linear-gradient(155deg, var(--amethyst-dock-c1) 0%, rgba(16, 12, 28, 0.86) 46%, var(--amethyst-dock-c2) 100%);
            backdrop-filter: blur(30px) saturate(1.8);
            -webkit-backdrop-filter: blur(30px) saturate(1.8);
            border: 1px solid var(--amethyst-dock-border);
            border-radius: 20px;
            box-shadow: 0 26px 64px rgba(0, 0, 0, 0.78), 0 0 36px var(--amethyst-dock-glow), inset 0 1px 0 rgba(255, 255, 255, 0.2);
            z-index: 100000;
            display: none;
            flex-direction: column;
            overflow: hidden;
            transition: border-color 0.55s ease, box-shadow 0.55s ease;
        }

        .bbp-queue-popover::before {
            content: '';
            position: absolute;
            top: 0;
            left: 14%;
            right: 14%;
            height: 1px;
            background: linear-gradient(90deg, transparent, var(--amethyst-dock-sheen), rgba(255, 255, 255, 0.42), var(--amethyst-dock-sheen), transparent);
            pointer-events: none;
            z-index: 2;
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
            gap: 6px;
        }

        .bbp-queue-xfade {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            background: rgba(255, 255, 255, 0.05);
            backdrop-filter: blur(14px);
            -webkit-backdrop-filter: blur(14px);
            border: 1px solid rgba(255, 255, 255, 0.12);
            box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.09);
            color: rgba(226, 218, 245, 0.76);
            font-size: 0.76em;
            font-weight: 500;
            padding: 4px 10px;
            border-radius: 999px;
            cursor: pointer;
            font-family: inherit;
            font-variant-numeric: tabular-nums;
            transition: background 0.18s ease, border-color 0.18s ease, color 0.18s ease;
        }

        .bbp-queue-xfade:hover {
            background: rgba(168, 85, 247, 0.16);
            border-color: rgba(216, 180, 254, 0.30);
            color: #fff;
        }

        .bbp-queue-xfade.active {
            background: rgba(139, 92, 246, 0.22);
            border-color: rgba(216, 180, 254, 0.34);
            color: #f3e8ff;
        }

        .bbp-queue-clear {
            background: linear-gradient(145deg, rgba(251, 113, 133, 0.22), rgba(225, 29, 72, 0.14));
            backdrop-filter: blur(14px);
            -webkit-backdrop-filter: blur(14px);
            border: 1px solid rgba(253, 164, 175, 0.34);
            box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.28);
            color: #fecdd3;
            font-size: 0.78em;
            font-weight: 500;
            padding: 4px 11px;
            border-radius: 999px;
            cursor: pointer;
            font-family: inherit;
            transition: all 0.18s ease;
        }

        .bbp-queue-clear:hover {
            background: linear-gradient(145deg, rgba(251, 113, 133, 0.36), rgba(225, 29, 72, 0.24));
            border-color: rgba(254, 205, 211, 0.56);
            box-shadow: 0 0 16px rgba(244, 63, 94, 0.38), inset 0 1px 1px rgba(255, 255, 255, 0.42);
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
            background: linear-gradient(145deg, rgba(216, 180, 254, 0.24), rgba(139, 92, 246, 0.16));
            backdrop-filter: blur(14px);
            -webkit-backdrop-filter: blur(14px);
            border: 1px solid rgba(233, 213, 255, 0.32);
            box-shadow: inset 0 1px 1px rgba(255, 255, 255, 0.36);
            color: #fff;
            font-size: 1.15em;
            cursor: pointer;
            width: 28px;
            height: 28px;
            border-radius: 50%;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            line-height: 1;
            transition: all 0.18s ease;
        }

        .bbp-queue-close:hover {
            color: #fff;
            background: linear-gradient(145deg, rgba(216, 180, 254, 0.40), rgba(139, 92, 246, 0.28));
            border-color: rgba(243, 232, 255, 0.56);
            box-shadow: 0 0 16px rgba(168, 85, 247, 0.42), inset 0 1px 1px rgba(255, 255, 255, 0.52);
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

        .bbp-queue-item.dragging {
            opacity: 0.45;
        }

        .bbp-queue-item.drag-over-top {
            border-top-color: #c084fc;
            box-shadow: inset 0 2px 0 #c084fc;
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

        .amethyst-key-hud {
            position: fixed;
            top: 22px;
            left: 50%;
            transform: translateX(-50%) translateY(-10px) scale(0.94);
            z-index: 100020;
            display: inline-flex;
            align-items: center;
            gap: 9px;
            padding: 9px 16px;
            border-radius: 999px;
            background: linear-gradient(135deg, var(--amethyst-dock-c1), rgba(20, 12, 38, 0.86), var(--amethyst-dock-c2));
            backdrop-filter: blur(22px) saturate(1.7);
            -webkit-backdrop-filter: blur(22px) saturate(1.7);
            border: 1px solid var(--amethyst-dock-border);
            box-shadow: 0 14px 36px rgba(8, 3, 22, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.25);
            color: #ffffff;
            font-family: 'Inter', 'Segoe UI', system-ui, sans-serif;
            font-size: 0.86em;
            font-weight: 600;
            font-variant-numeric: tabular-nums;
            line-height: 1.2;
            white-space: nowrap;
            pointer-events: none;
            opacity: 0;
            transition: opacity 0.2s ease, transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .amethyst-key-hud.show {
            opacity: 1;
            transform: translateX(-50%) translateY(0) scale(1);
        }

        .amethyst-key-hud-icon {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            color: #e9d5ff;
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

    function positionNavPill(nav, pill, targetLink, animate = true) {
        if (!nav || !pill) return;
        if (!targetLink || window.innerWidth <= 768) {
            pill.style.opacity = '0';
            return;
        }
        const navRect = nav.getBoundingClientRect();
        const linkRect = targetLink.getBoundingClientRect();
        if (!linkRect.width) return;
        const x = linkRect.left - navRect.left;
        const w = linkRect.width;
        if (!animate) pill.classList.add('no-anim');
        pill.style.width = `${w}px`;
        pill.style.transform = `translate3d(${x}px, 0, 0)`;
        pill.style.opacity = '1';
        if (!animate) {
            void pill.offsetWidth;
            pill.classList.remove('no-anim');
        }
    }

    function syncNavbarActivePill(targetPathname, animate = true) {
        const nav = document.getElementById('navLinks');
        if (!nav) return;
        const normTarget = normalizeSoftPath(targetPathname || window.location.pathname);
        let activeLink = null;
        nav.querySelectorAll('a[href]').forEach(a => {
            let linkPath = '';
            try {
                linkPath = normalizeSoftPath(new URL(a.getAttribute('href'), window.location.href).pathname);
            } catch (e) {}
            const isMatch = linkPath === normTarget;
            a.classList.toggle('active', isMatch);
            if (isMatch) activeLink = a;
        });
        const activePill = nav.querySelector('.nav-active-pill');
        if (activePill) {
            positionNavPill(nav, activePill, activeLink, animate);
        }
        const hoverPill = nav.querySelector('.nav-hover-pill');
        if (hoverPill) {
            hoverPill.style.opacity = '0';
        }
    }

    function initNavbar() {
        const btn = document.querySelector('.hamburger');
        const nav = document.getElementById('navLinks');
        if (!nav) return;

        // Плавно скользящие стеклянные пилюли для активной вкладки и ховера
        if (!nav.dataset.pillsBound) {
            nav.dataset.pillsBound = '1';
            nav.classList.add('has-sliding-pills');

            const hoverPill = document.createElement('span');
            hoverPill.className = 'nav-hover-pill';
            hoverPill.setAttribute('aria-hidden', 'true');

            const activePill = document.createElement('span');
            activePill.className = 'nav-active-pill';
            activePill.setAttribute('aria-hidden', 'true');

            nav.prepend(activePill);
            nav.prepend(hoverPill);

            let hoverVisible = false;
            nav.addEventListener('pointerover', (e) => {
                const a = e.target && e.target.closest ? e.target.closest('a') : null;
                if (!a || window.innerWidth <= 768) return;
                if (a.classList.contains('active')) {
                    hoverPill.style.opacity = '0';
                    hoverVisible = false;
                    return;
                }
                positionNavPill(nav, hoverPill, a, hoverVisible);
                hoverVisible = true;
            });

            nav.addEventListener('pointerleave', () => {
                hoverPill.style.opacity = '0';
                hoverVisible = false;
            });

            window.addEventListener('resize', () => {
                const curActive = nav.querySelector('a.active');
                positionNavPill(nav, activePill, curActive, false);
                hoverPill.style.opacity = '0';
                hoverVisible = false;
            });

            const initialActive = nav.querySelector('a.active');
            positionNavPill(nav, activePill, initialActive, false);
            if (document.fonts && document.fonts.ready) {
                document.fonts.ready.then(() => {
                    const a = nav.querySelector('a.active');
                    positionNavPill(nav, activePill, a, false);
                }).catch(() => {});
            }
        }

        if (!btn || btn.dataset.navBound) return;
        btn.dataset.navBound = '1';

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
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && nav.classList.contains('open')) {
                setOpen(false);
            }
        });
    }

    // ==================== Состояние аудио-движка ====================

    let audio = null;
    let standbyAudio = null;
    const CROSSFADE_STEPS = [0, 3, 5, 8];
    let crossfadeSec = 3;
    let isCrossfading = false;
    let crossfadeTimerId = null;
    let crossfadeOutAudio = null;
    let crossfadeTriggeredKey = '';
    let preloadedKey = '';
    let lastManualSeekAt = 0;
    const previewPrefetchInFlight = new Set();
    const silenceBoundsCache = new Map(); // url -> { startSec, endSec, duration }
    const silenceAnalyzeInFlight = new Set();
    let silenceAudioCtx = null;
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
            duration: t.duration || 0,
            is_favorite: Boolean(t.is_favorite)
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
            crossfadeSec,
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
            crossfadeSec,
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
        dom.playBtn.classList.toggle('is-playing', Boolean(isPlayingState));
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
            row.setAttribute('draggable', 'true');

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

    let keyHudTimer = null;
    function showKeyHud(iconHtml, label) {
        let hud = document.getElementById('amethystKeyHud');
        if (!hud) {
            hud = document.createElement('div');
            hud.id = 'amethystKeyHud';
            hud.className = 'amethyst-key-hud';
            document.body.appendChild(hud);
        }
        hud.innerHTML = `${iconHtml ? `<span class="amethyst-key-hud-icon">${iconHtml}</span>` : ''}<span></span>`;
        hud.lastElementChild.textContent = label;
        hud.classList.add('show');
        if (keyHudTimer) clearTimeout(keyHudTimer);
        keyHudTimer = setTimeout(() => {
            hud.classList.remove('show');
        }, 1100);
    }

    let volumeFadeRaf = 0;
    let volumeFadeTimer = 0;
    let volumeFadeSeq = 0;
    let isFadingOutToPause = false;

    function getTargetVolume() {
        return isMuted ? 0 : Math.max(0, Math.min(1, volumeState));
    }

    function stopFadeTimers() {
        volumeFadeSeq++;
        if (volumeFadeRaf) {
            cancelAnimationFrame(volumeFadeRaf);
            volumeFadeRaf = 0;
        }
        if (volumeFadeTimer) {
            clearTimeout(volumeFadeTimer);
            volumeFadeTimer = 0;
        }
    }

    function cancelVolumeFade() {
        stopFadeTimers();
        isFadingOutToPause = false;
    }

    function applyAudioVolume() {
        const wasFadingOut = isFadingOutToPause;
        cancelVolumeFade();
        if (!audio) return;
        if (wasFadingOut && !audio.paused) audio.pause();
        if (isCrossfading) {
            const target = getTargetVolume();
            if (audio.volume > target) audio.volume = target;
            if (crossfadeOutAudio && crossfadeOutAudio.volume > target) crossfadeOutAudio.volume = target;
            return;
        }
        audio.volume = getTargetVolume();
    }

    // Мягкое изменение громкости (fade in / fade out без щелчков)
    function fadeAudioVolume(toVol, durationMs, onDone) {
        stopFadeTimers();
        const seq = volumeFadeSeq;
        if (!audio) {
            if (onDone) onDone();
            return;
        }
        const end = Math.max(0, Math.min(1, Number(toVol) || 0));
        const start = Number.isFinite(audio.volume) ? audio.volume : getTargetVolume();
        if (durationMs <= 0 || document.hidden || Math.abs(end - start) < 0.005) {
            audio.volume = end;
            if (onDone) onDone();
            return;
        }
        const startTime = performance.now();
        const finish = () => {
            if (seq !== volumeFadeSeq) return;
            if (volumeFadeRaf) { cancelAnimationFrame(volumeFadeRaf); volumeFadeRaf = 0; }
            if (volumeFadeTimer) { clearTimeout(volumeFadeTimer); volumeFadeTimer = 0; }
            if (audio) audio.volume = end;
            if (onDone) onDone();
        };
        function tick(now) {
            if (seq !== volumeFadeSeq) return;
            const p = Math.min(1, (now - startTime) / durationMs);
            // Логарифмически естественная кривая для слуха: плавный спад при затухании и мягкая атака при появлении
            const eased = end < start ? (1 - Math.pow(1 - p, 2)) : (p * p);
            if (audio) audio.volume = Math.max(0, Math.min(1, start + (end - start) * eased));
            if (p < 1) {
                volumeFadeRaf = requestAnimationFrame(tick);
            } else {
                finish();
            }
        }
        volumeFadeRaf = requestAnimationFrame(tick);
        volumeFadeTimer = setTimeout(finish, durationMs + 70);
    }

    function fadeOutAndPause(durationMs = 175) {
        stopCrossfade(true);
        if (!audio || audio.paused) {
            cancelVolumeFade();
            return;
        }
        if (isFadingOutToPause) return;
        isFadingOutToPause = true;
        isPlayingState = false;
        updatePlayButtonIcon();
        if (dom.coverEl) dom.coverEl.classList.remove('playing');
        renderQueueList();
        emit('amethyst:statechange');

        fadeAudioVolume(0, durationMs, () => {
            isFadingOutToPause = false;
            if (audio && !audio.paused) audio.pause();
            if (audio) audio.volume = getTargetVolume();
        });
    }

    function fadeOutAsync(durationMs = 110) {
        return new Promise((resolve) => {
            if (!audio || audio.paused || document.hidden || audio.volume <= 0.015) {
                resolve();
                return;
            }
            fadeAudioVolume(0, durationMs, resolve);
        });
    }

    function updateCrossfadeBtnUI() {
        if (!dom.queueXfade) return;
        const enabled = crossfadeSec > 0;
        dom.queueXfade.classList.toggle('active', enabled);
        const lbl = dom.queueXfade.querySelector('.bbp-xfade-val');
        if (lbl) lbl.textContent = enabled ? `${crossfadeSec}с` : 'Выкл';
        dom.queueXfade.title = enabled
            ? `Кроссфейд между треками: ${crossfadeSec} сек (нажмите для смены)`
            : 'Кроссфейд выключен (нажмите, чтобы включить)';
    }

    function getUpcomingTrackInfo() {
        if (sleepMode === 'track' || repeatMode === 'one' || !queue || queue.length === 0) return null;
        if (currentIndex >= 0 && currentIndex + 1 < queue.length) {
            return { index: currentIndex + 1, track: queue[currentIndex + 1] };
        }
        if (repeatMode === 'all' && queue.length > 0 && !isShuffle) {
            return { index: 0, track: queue[0] };
        }
        return null;
    }

    function clearPreloadedStandby() {
        if (isCrossfading || !standbyAudio) return;
        preloadedKey = '';
        if (standbyAudio.getAttribute('data-src')) {
            try { standbyAudio.pause(); } catch (e) {}
            standbyAudio.volume = 0;
            standbyAudio.removeAttribute('src');
            standbyAudio.removeAttribute('data-src');
            try { standbyAudio.load(); } catch (e) {}
        }
    }

    function stopCrossfade(stopOutgoing = true) {
        if (crossfadeTimerId) {
            clearInterval(crossfadeTimerId);
            crossfadeTimerId = null;
        }
        if (crossfadeOutAudio) {
            if (stopOutgoing) {
                try { crossfadeOutAudio.pause(); } catch (e) {}
                crossfadeOutAudio.volume = 0;
                crossfadeOutAudio.removeAttribute('src');
                crossfadeOutAudio.removeAttribute('data-src');
                try { crossfadeOutAudio.load(); } catch (e) {}
            }
            crossfadeOutAudio = null;
        }
        isCrossfading = false;
    }

    function getSilenceBounds(url) {
        return url ? (silenceBoundsCache.get(url) || null) : null;
    }

    // Определяем реальное начало и конец звучания для локальных треков (/uploads/),
    // чтобы не ждать 3–6 секунд пустой тишины в аутро/интро перед переходом
    function analyzeTrackSilence(url) {
        if (!url || !url.startsWith('/uploads/')) return;
        if (silenceBoundsCache.has(url) || silenceAnalyzeInFlight.has(url)) return;
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;

        silenceAnalyzeInFlight.add(url);
        fetch(url)
            .then(res => {
                if (!res.ok) throw new Error('fetch failed');
                const len = Number(res.headers.get('content-length') || 0);
                if (len > 22 * 1024 * 1024) throw new Error('too large');
                return res.arrayBuffer();
            })
            .then(buf => {
                if (!silenceAudioCtx) silenceAudioCtx = new AudioCtx();
                return silenceAudioCtx.decodeAudioData(buf);
            })
            .then(audioBuf => {
                const dur = audioBuf.duration;
                if (!Number.isFinite(dur) || dur < 15) return;
                const sr = audioBuf.sampleRate;
                const data = audioBuf.getChannelData(0);
                const win = Math.max(256, Math.floor(sr * 0.05)); // 50ms окно

                const windowRms = (offset) => {
                    const end = Math.min(data.length, offset + win);
                    let sum = 0;
                    const step = 4;
                    let count = 0;
                    for (let i = offset; i < end; i += step) {
                        const s = data[i];
                        sum += s * s;
                        count++;
                    }
                    return count > 0 ? Math.sqrt(sum / count) : 0;
                };

                // 1. Обрезаем только полную цифровую тишину в самом начале (< -46 dB, максимум 4.5с)
                const maxStartSamples = Math.min(data.length, Math.floor(sr * 4.5));
                let startSec = 0;
                for (let pos = 0; pos < maxStartSamples; pos += win) {
                    if (windowRms(pos) > 0.005) {
                        startSec = Math.max(0, (pos / sr) - 0.08);
                        break;
                    }
                }

                // 2. Ищем, где реально заканчивается слышимый звук в конце трека (< -35 dB, до 14с от конца)
                const minEndSamples = Math.max(0, data.length - Math.floor(sr * 14));
                let endSec = dur;
                for (let pos = Math.max(0, data.length - win); pos >= minEndSamples; pos -= win) {
                    if (windowRms(pos) > 0.018) {
                        endSec = Math.min(dur, ((pos + win) / sr) + 0.15);
                        break;
                    }
                }
                if (endSec <= startSec + 10) endSec = dur;

                if (silenceBoundsCache.size >= 60) {
                    const firstKey = silenceBoundsCache.keys().next().value;
                    if (firstKey) silenceBoundsCache.delete(firstKey);
                }
                silenceBoundsCache.set(url, { startSec, endSec, duration: dur });
            })
            .catch(() => {})
            .finally(() => {
                silenceAnalyzeInFlight.delete(url);
            });
    }

    function preloadNextTrack(force = false) {
        if (isCrossfading || !standbyAudio || !currentTrack) return;
        const upcoming = getUpcomingTrackInfo();
        if (!upcoming || !upcoming.track) return;

        const nextTrack = upcoming.track;
        const upKey = getTrackKey(nextTrack, upcoming.index);

        // Если следующий трек — превью из каталога, заранее резолвим его URL
        if (!nextTrack.url && !nextTrack.filename && nextTrack.previewEndpoint) {
            const ep = nextTrack.previewEndpoint;
            if (previewPrefetchInFlight.has(ep)) return;
            previewPrefetchInFlight.add(ep);
            fetch(ep)
                .then(r => (r.ok ? r.json() : null))
                .then(data => {
                    if (data && data.url) {
                        nextTrack.url = data.url;
                        nextTrack.source = data.source || 'preview';
                        if (data.duration && !nextTrack.duration) nextTrack.duration = data.duration;
                        preloadNextTrack(true);
                    }
                })
                .catch(() => {})
                .finally(() => previewPrefetchInFlight.delete(ep));
            return;
        }

        const url = getTrackUrl(nextTrack);
        if (!url) return;
        analyzeTrackSilence(url);
        if (!force && preloadedKey === upKey && standbyAudio.getAttribute('data-src') === url) return;

        preloadedKey = upKey;
        try { standbyAudio.pause(); } catch (e) {}
        standbyAudio.preload = 'auto';
        standbyAudio.volume = 0;
        standbyAudio.setAttribute('data-src', url);
        standbyAudio.src = url;
        try { standbyAudio.load(); } catch (e) {}
    }

    function recordTrackPlay(track) {
        if (!track || !track.id || isCatalogLikeTrack(track)) return;
        const playedId = track.id;
        fetch(`/api/user-tracks/${playedId}/play`, { method: 'POST' })
            .then(r => (r.ok ? r.json() : null))
            .then(d => {
                if (d && typeof d.play_count === 'number') {
                    if (currentTrack && Number(currentTrack.id) === Number(playedId)) {
                        currentTrack.play_count = d.play_count;
                        currentTrack.last_played_at = d.last_played_at;
                    }
                    window.dispatchEvent(new CustomEvent('amethyst:trackplay', {
                        detail: { id: playedId, play_count: d.play_count, last_played_at: d.last_played_at }
                    }));
                }
            })
            .catch(() => {});
    }

    function startCrossfadeToUpcoming(upcoming) {
        if (!upcoming || !upcoming.track || isCrossfading || !audio || !standbyAudio) return false;
        const fileUrl = getTrackUrl(upcoming.track);
        if (!fileUrl) return false;

        const mySeq = ++playRequestSeq;
        cancelVolumeFade();
        isCrossfading = true;

        const outAudio = audio;
        const inAudio = standbyAudio;

        if (inAudio.getAttribute('data-src') !== fileUrl) {
            inAudio.preload = 'auto';
            inAudio.setAttribute('data-src', fileUrl);
            inAudio.src = fileUrl;
        }
        const nextBounds = getSilenceBounds(fileUrl);
        const startOffset = (nextBounds && nextBounds.startSec > 0.08) ? nextBounds.startSec : 0;
        try { inAudio.currentTime = startOffset; } catch (e) {}
        const initTarget = getTargetVolume();
        inAudio.volume = Math.max(0, Math.min(1, initTarget * 0.16));

        // Переключаем активную деку на новый трек
        audio = inAudio;
        standbyAudio = outAudio;
        crossfadeOutAudio = outAudio;
        preloadedKey = '';

        currentIndex = upcoming.index;
        currentTrack = upcoming.track;
        shufflePlayedIds.add(getTrackKey(currentTrack, currentIndex));
        isLoadingPreview = false;
        pendingSeekTime = 0;
        crossfadeTriggeredKey = '';

        updateTrackUI(currentTrack);
        saveState();
        emit('amethyst:trackchange');
        emit('amethyst:statechange');
        recordTrackPlay(currentTrack);
        analyzeTrackSilence(fileUrl);

        const outUrl = outAudio.getAttribute('data-src') || '';
        const outBounds = getSilenceBounds(outUrl);
        const outEffectiveEnd = (outBounds && outBounds.endSec > 10 && Number.isFinite(outAudio.duration) && outBounds.endSec < outAudio.duration)
            ? outBounds.endSec
            : (Number.isFinite(outAudio.duration) && outAudio.duration > 0 ? outAudio.duration : crossfadeSec);
        const outRem = Math.max(0.45, outEffectiveEnd - outAudio.currentTime);
        const fadeMs = Math.max(600, Math.min(crossfadeSec * 1000, outRem * 1000));
        const startOutVol = Number.isFinite(outAudio.volume) ? outAudio.volume : getTargetVolume();

        inAudio.play().then(() => {
            if (mySeq !== playRequestSeq || !isCrossfading) return;
            if (startOffset > 0.08 && inAudio.currentTime < startOffset - 0.1) {
                try { inAudio.currentTime = startOffset; } catch (e) {}
            }
            const startTime = performance.now();
            crossfadeTimerId = setInterval(() => {
                if (mySeq !== playRequestSeq || !isCrossfading) {
                    if (crossfadeTimerId) { clearInterval(crossfadeTimerId); crossfadeTimerId = null; }
                    return;
                }
                const p = Math.min(1, (performance.now() - startTime) / fadeMs);
                const target = getTargetVolume();
                // Входящий трек быстро набирает полную громкость в первые 42% перехода (без «ямы» тишины),
                // а уходящий мягко растворяется под ним по косинусной кривой
                const inProgress = Math.min(1, p / 0.42);
                const inScale = 0.16 + 0.84 * Math.sin(inProgress * Math.PI * 0.5);
                const outScale = Math.cos(p * Math.PI * 0.5);
                outAudio.volume = Math.max(0, Math.min(1, Math.min(startOutVol, target) * outScale));
                inAudio.volume = Math.max(0, Math.min(1, target * inScale));

                if (p >= 1 || outAudio.ended || outAudio.paused) {
                    clearInterval(crossfadeTimerId);
                    crossfadeTimerId = null;
                    try { outAudio.pause(); } catch (e) {}
                    outAudio.volume = 0;
                    outAudio.removeAttribute('src');
                    outAudio.removeAttribute('data-src');
                    try { outAudio.load(); } catch (e) {}
                    inAudio.volume = getTargetVolume();
                    crossfadeOutAudio = null;
                    isCrossfading = false;
                }
            }, 35);
        }).catch(() => {
            stopCrossfade(true);
            if (audio) audio.volume = getTargetVolume();
        });

        return true;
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
        analyzeTrackSilence(url);
    }

    // ==================== DOM парящего мини-плеера и очереди ====================

    const playerHtml = `
        <div id="amethystBottomPlayer" class="amethyst-bottom-player">
            <div class="bbp-container">
                <div class="bbp-track-box">
                    <div class="bbp-cover" id="bbpCover" title="Развернуть трек">${ICONS.note}</div>
                    <div class="bbp-meta">
                        <div class="bbp-title" id="bbpTitle" title="Развернуть трек">Выберите трек</div>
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
                        <div class="bbp-progress-wrap" id="bbpProgressWrap">
                            <div class="bbp-hover-time" id="bbpHoverTime">0:00</div>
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
                    <button type="button" class="bbp-btn bbp-sleep-btn" id="bbpSleepBtn" title="Таймер сна" aria-label="Таймер сна">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
                        <span class="bbp-sleep-dot"></span>
                    </button>
                    <button type="button" class="bbp-queue-toggle" id="bbpQueueBtn" title="Очередь воспроизведения" aria-label="Очередь воспроизведения">
                        ${ICONS.queue}
                    </button>
                    <a href="music.html" class="bbp-link-btn" title="Перейти в медиатеку" aria-label="Медиатека">
                        ${ICONS.library}
                    </a>
                </div>
            </div>
        </div>
    `;

    const queuePopoverHtml = `
        <div id="bbpQueuePopover" class="bbp-queue-popover" role="dialog" aria-label="Очередь воспроизведения">
            <div class="bbp-queue-head">
                <span>Очередь <span class="bbp-queue-count" id="bbpQueueCount"></span></span>
                <div class="bbp-queue-head-actions">
                    <button type="button" class="bbp-queue-xfade" id="bbpCrossfadeBtn" title="Кроссфейд между треками" aria-label="Кроссфейд">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 7h4c3 0 5 10 8 10h8"/><path d="M2 17h4c3 0 5-10 8-10h8"/></svg>
                        <span class="bbp-xfade-val">3с</span>
                    </button>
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
        standbyAudio = new Audio();
        standbyAudio.preload = 'auto';

        dom = {
            progressWrap: document.getElementById('bbpProgressWrap'),
            progressFill: document.getElementById('bbpProgressFill'),
            hoverTimeEl: document.getElementById('bbpHoverTime'),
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
            queueXfade: document.getElementById('bbpCrossfadeBtn'),
            queueClear: document.getElementById('bbpQueueClear'),
            queueClose: document.getElementById('bbpQueueClose'),
            queueList: document.getElementById('bbpQueueList')
        };

        function attachDeckListeners(deck) {
            deck.addEventListener('loadedmetadata', () => {
                if (deck !== audio) return;
                if (pendingSeekTime > 0 && Number.isFinite(deck.duration) && deck.duration > 0) {
                    deck.currentTime = Math.min(pendingSeekTime, Math.max(0, deck.duration - 0.25));
                    pendingSeekTime = 0;
                }
                updateProgressUI();
                emit('amethyst:timeupdate');
                emit('amethyst:statechange');
            });

            deck.addEventListener('timeupdate', () => {
                if (deck !== audio) return;
                if (!isDragging) {
                    updateProgressUI();
                    emit('amethyst:timeupdate');
                }
                const dur = deck.duration;
                if (Number.isFinite(dur) && dur > 0 && isPlayingState && !deck.paused && !isDragging && !isFadingOutToPause) {
                    const curUrl = deck.getAttribute('data-src') || '';
                    const bounds = getSilenceBounds(curUrl);
                    const effectiveEnd = (bounds && bounds.endSec > 10 && bounds.endSec < dur) ? bounds.endSec : dur;
                    const effectiveRemaining = effectiveEnd - deck.currentTime;
                    const sinceSeek = Date.now() - lastManualSeekAt;

                    // Предзагружаем и анализируем следующий трек за ~18 секунд до реального конца звучания
                    if (effectiveRemaining <= Math.max(18, crossfadeSec + 12)) {
                        preloadNextTrack(false);
                    }

                    const runKey = `${getTrackKey(currentTrack, currentIndex)}:${playRequestSeq}`;
                    if (
                        crossfadeSec > 0 &&
                        !isCrossfading &&
                        dur >= Math.max(20, crossfadeSec * 2 + 4) &&
                        effectiveRemaining <= crossfadeSec &&
                        effectiveRemaining > -3 &&
                        sinceSeek > 700
                    ) {
                        if (crossfadeTriggeredKey !== runKey) {
                            const upcoming = getUpcomingTrackInfo();
                            if (upcoming && upcoming.track && getTrackUrl(upcoming.track)) {
                                crossfadeTriggeredKey = runKey;
                                startCrossfadeToUpcoming(upcoming);
                            }
                        }
                    } else if (
                        crossfadeSec === 0 &&
                        !isCrossfading &&
                        sleepMode !== 'track' &&
                        repeatMode !== 'one' &&
                        (dur - effectiveEnd) >= 0.7 &&
                        effectiveRemaining <= 0.15 &&
                        sinceSeek > 1200
                    ) {
                        // Даже без кроссфейда не ждём 4–8 секунд пустой тишины в конце файла
                        if (crossfadeTriggeredKey !== runKey) {
                            const upcoming = getUpcomingTrackInfo();
                            if (upcoming && upcoming.track) {
                                crossfadeTriggeredKey = runKey;
                                playerAPI._advanceOnEnd();
                            }
                        }
                    }
                }
            });

            deck.addEventListener('ended', () => {
                if (deck !== audio) return;
                if (sleepMode === 'track') {
                    clearSleepTimer(false);
                    isPlayingState = false;
                    updatePlayButtonIcon();
                    if (dom.coverEl) dom.coverEl.classList.remove('playing');
                    showToast('Таймер сна: воспроизведение остановлено', 'info');
                    emit('amethyst:statechange');
                    return;
                }
                if (repeatMode === 'one') {
                    deck.currentTime = 0;
                    deck.play().catch(() => {});
                    return;
                }
                playerAPI._advanceOnEnd();
            });

            deck.addEventListener('play', () => {
                if (deck !== audio) return;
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

            deck.addEventListener('pause', () => {
                if (deck !== audio) return;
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

            deck.addEventListener('error', () => {
                if (deck !== audio) return;
                isPlayingState = false;
                isLoadingPreview = false;
                updatePlayButtonIcon();
                if (dom.coverEl) dom.coverEl.classList.remove('playing');
                showToast('Не удалось воспроизвести аудиофайл', 'error');
                emit('amethyst:error');
                emit('amethyst:statechange');
            });
        }

        attachDeckListeners(audio);
        attachDeckListeners(standbyAudio);

        function calcRatioFromEvent(e) {
            const rect = dom.progressWrap.getBoundingClientRect();
            if (!rect.width) return 0;
            return Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        }

        function updateHoverTooltip(e, ratio) {
            if (!dom.hoverTimeEl) return;
            const dur = getDurationSeconds();
            if (!(dur > 0)) {
                dom.progressWrap.classList.remove('hovering');
                return;
            }
            const rect = dom.progressWrap.getBoundingClientRect();
            const px = Math.max(20, Math.min(rect.width - 20, ratio * rect.width));
            dom.hoverTimeEl.style.left = `${px}px`;
            dom.hoverTimeEl.textContent = formatTime(ratio * dur);
            dom.progressWrap.classList.add('hovering');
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
            const ratio = calcRatioFromEvent(e);
            updateHoverTooltip(e, ratio);
            previewSeek(ratio);
        });

        dom.progressWrap.addEventListener('pointermove', (e) => {
            const ratio = calcRatioFromEvent(e);
            updateHoverTooltip(e, ratio);
            if (!isDragging) return;
            previewSeek(ratio);
        });

        dom.progressWrap.addEventListener('pointerleave', () => {
            if (!isDragging) dom.progressWrap.classList.remove('hovering');
        });

        function finishSeek(e, shouldCommit) {
            if (!isDragging) return;
            isDragging = false;
            dom.progressWrap.classList.remove('dragging');
            dom.progressWrap.classList.remove('hovering');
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
        if (dom.queueXfade) {
            dom.queueXfade.addEventListener('click', (e) => {
                e.stopPropagation();
                dom.queueXfade.blur();
                playerAPI.cycleCrossfade();
            });
        }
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

        // Перетаскивание треков в очереди (Drag & Drop)
        let draggedQueueIdx = -1;
        dom.queueList.addEventListener('dragstart', (e) => {
            const row = e.target.closest('.bbp-queue-item[data-q-index]');
            if (!row) return;
            draggedQueueIdx = Number(row.getAttribute('data-q-index'));
            row.classList.add('dragging');
            if (e.dataTransfer) {
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', String(draggedQueueIdx));
            }
        });
        dom.queueList.addEventListener('dragover', (e) => {
            if (draggedQueueIdx < 0) return;
            e.preventDefault();
            const row = e.target.closest('.bbp-queue-item[data-q-index]');
            dom.queueList.querySelectorAll('.drag-over-top').forEach(el => el.classList.remove('drag-over-top'));
            if (row && Number(row.getAttribute('data-q-index')) !== draggedQueueIdx) {
                row.classList.add('drag-over-top');
            }
        });
        dom.queueList.addEventListener('drop', (e) => {
            if (draggedQueueIdx < 0) return;
            e.preventDefault();
            const row = e.target.closest('.bbp-queue-item[data-q-index]');
            dom.queueList.querySelectorAll('.drag-over-top, .dragging').forEach(el => el.classList.remove('drag-over-top', 'dragging'));
            if (row) {
                const targetIdx = Number(row.getAttribute('data-q-index'));
                playerAPI.reorderQueue(draggedQueueIdx, targetIdx);
            }
            draggedQueueIdx = -1;
        });
        dom.queueList.addEventListener('dragend', () => {
            draggedQueueIdx = -1;
            dom.queueList.querySelectorAll('.drag-over-top, .dragging').forEach(el => el.classList.remove('drag-over-top', 'dragging'));
        });

        const sleepBtn = document.getElementById('bbpSleepBtn');
        if (sleepBtn) sleepBtn.addEventListener('click', (e) => { e.stopPropagation(); sleepBtn.blur(); window.dispatchEvent(new CustomEvent('amethyst:togglesleep')); });
        if (dom.coverEl) dom.coverEl.addEventListener('click', () => window.dispatchEvent(new CustomEvent('amethyst:openfocus')));
        if (dom.titleEl) dom.titleEl.addEventListener('click', () => window.dispatchEvent(new CustomEvent('amethyst:openfocus')));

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
            const searchModal = document.getElementById('amethystSearchModal');
            if (searchModal && searchModal.classList.contains('open')) {
                return;
            }

            if (e.code === 'Space') {
                if (target && target.closest && target.closest('button, a, [role="button"]')) return;
                e.preventDefault();
                playerAPI.togglePlay();
            } else if (e.code === 'KeyF' && !e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey) {
                e.preventDefault();
                window.dispatchEvent(new CustomEvent('amethyst:togglefocus'));
            } else if (e.code === 'KeyL' && !e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey) {
                e.preventDefault();
                window.dispatchEvent(new CustomEvent('amethyst:togglelike'));
            } else if (e.code === 'ArrowRight' && (e.shiftKey || e.ctrlKey) && !e.altKey) {
                e.preventDefault();
                playerAPI.next();
            } else if (e.code === 'ArrowLeft' && (e.shiftKey || e.ctrlKey) && !e.altKey) {
                e.preventDefault();
                playerAPI.prev();
            } else if (e.code === 'ArrowRight' && !e.altKey && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
                e.preventDefault();
                const dur = getDurationSeconds();
                if (dur > 0) {
                    const nextSec = Math.min(dur, getCurrentSeconds() + 5);
                    playerAPI.seekToTime(nextSec);
                    showKeyHud(ICONS.next, `+5 сек · ${formatTime(nextSec)}`);
                }
            } else if (e.code === 'ArrowLeft' && !e.altKey && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
                e.preventDefault();
                const dur = getDurationSeconds();
                if (dur > 0) {
                    const prevSec = Math.max(0, getCurrentSeconds() - 5);
                    playerAPI.seekToTime(prevSec);
                    showKeyHud(ICONS.prev, `−5 сек · ${formatTime(prevSec)}`);
                }
            } else if (e.code === 'ArrowUp' && !e.altKey && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
                e.preventDefault();
                const base = isMuted ? 0 : volumeState;
                const nextVol = Math.min(1, Math.round((base + 0.05) * 100) / 100);
                playerAPI.setVolume(nextVol);
                showKeyHud(nextVol > 0.5 ? ICONS.volumeHigh : ICONS.volumeLow, `Громкость ${Math.round(nextVol * 100)}%`);
            } else if (e.code === 'ArrowDown' && !e.altKey && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
                e.preventDefault();
                const base = isMuted ? 0 : volumeState;
                const nextVol = Math.max(0, Math.round((base - 0.05) * 100) / 100);
                playerAPI.setVolume(nextVol);
                showKeyHud(nextVol <= 0.001 ? ICONS.volumeMute : (nextVol > 0.5 ? ICONS.volumeHigh : ICONS.volumeLow), nextVol <= 0.001 ? 'Без звука' : `Громкость ${Math.round(nextVol * 100)}%`);
            } else if (e.code === 'KeyM' && !e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey) {
                e.preventDefault();
                playerAPI.toggleMute();
                const pct = Math.round(volumeState * 100);
                showKeyHud(isMuted ? ICONS.volumeMute : (volumeState > 0.5 ? ICONS.volumeHigh : ICONS.volumeLow), isMuted ? 'Без звука' : `Громкость ${pct}%`);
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
            if (typeof saved.crossfadeSec === 'number' && Number.isFinite(saved.crossfadeSec)) {
                crossfadeSec = Math.max(0, Math.min(12, Math.round(saved.crossfadeSec)));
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
        updateCrossfadeBtnUI();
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

    // ==================== Таймер сна ====================
    let sleepMode = 'off'; // 'off' | 'track' | 'minutes'
    let sleepEndAt = 0;
    let sleepTimerId = null;

    function updateSleepBtnUI() {
        const btn = document.getElementById('bbpSleepBtn');
        if (btn) btn.classList.toggle('active', sleepMode !== 'off');
    }

    function clearSleepTimer(notify = false) {
        if (sleepTimerId) {
            clearInterval(sleepTimerId);
            sleepTimerId = null;
        }
        sleepMode = 'off';
        sleepEndAt = 0;
        updateSleepBtnUI();
        if (notify) showToast('Таймер сна отключён', 'info');
        emit('amethyst:statechange');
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
            stopCrossfade(true);
            crossfadeTriggeredKey = '';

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
                fadeOutAndPause(120);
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
            const wasPlayingPrev = Boolean(audio && !audio.paused && audio.src);

            updateTrackUI(currentTrack);
            saveState();
            emit('amethyst:trackchange');
            emit('amethyst:statechange');

            // Фиксируем время прослушивания и play_count
            recordTrackPlay(currentTrack);

            if (wasPlayingPrev) {
                await fadeOutAsync(110);
                if (mySeq !== playRequestSeq) return;
            }

            cancelVolumeFade();
            analyzeTrackSilence(fileUrl);
            const trackBounds = getSilenceBounds(fileUrl);
            const autoStartOffset = (_internal.isAutoAdvance && trackBounds && trackBounds.startSec > 0.08)
                ? trackBounds.startSec
                : 0;

            // Если следующий трек уже предзагружен в standbyAudio — мгновенно переключаем деки без задержки на буферизацию
            if (standbyAudio && standbyAudio.getAttribute('data-src') === fileUrl && standbyAudio.readyState >= 2) {
                const oldAudio = audio;
                audio = standbyAudio;
                standbyAudio = oldAudio;
                preloadedKey = '';
                try { oldAudio.pause(); } catch (e) {}
                oldAudio.volume = 0;
                oldAudio.removeAttribute('src');
                oldAudio.removeAttribute('data-src');
                try { oldAudio.load(); } catch (e) {}
                try { audio.currentTime = autoStartOffset; } catch (e) {}
            } else {
                clearPreloadedStandby();
                audio.setAttribute('data-src', fileUrl);
                audio.src = fileUrl;
                pendingSeekTime = autoStartOffset;
                audio.currentTime = autoStartOffset;
            }
            const targetVol = getTargetVolume();
            const fadeInMs = _internal.isAutoAdvance ? 55 : 160;
            audio.volume = (!document.hidden && targetVol > 0) ? (targetVol * 0.2) : targetVol;

            audio.play().then(() => {
                if (mySeq !== playRequestSeq) return;
                fadeAudioVolume(getTargetVolume(), fadeInMs);
            }).catch(err => {
                if (audio) audio.volume = getTargetVolume();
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
            if (isFadingOutToPause) {
                cancelVolumeFade();
                isPlayingState = true;
                updatePlayButtonIcon();
                if (dom.coverEl) dom.coverEl.classList.add('playing');
                renderQueueList();
                emit('amethyst:play');
                emit('amethyst:statechange');
                fadeAudioVolume(getTargetVolume(), 160);
                return;
            }
            if (audio.paused) {
                cancelVolumeFade();
                const targetVol = getTargetVolume();
                audio.volume = (!document.hidden && targetVol > 0) ? 0 : targetVol;
                audio.play().then(() => {
                    fadeAudioVolume(getTargetVolume(), 180);
                }).catch(err => {
                    if (audio) audio.volume = getTargetVolume();
                    console.warn('Не удалось запустить воспроизведение:', err);
                });
            } else {
                fadeOutAndPause(175);
            }
        },

        pause: function () {
            if (audio && !audio.paused) fadeOutAndPause(180);
        },

        stop: function () {
            if (!audio) return;
            playRequestSeq++;
            stopCrossfade(true);
            clearPreloadedStandby();
            crossfadeTriggeredKey = '';
            cancelVolumeFade();
            isLoadingPreview = false;
            audio.pause();
            audio.volume = getTargetVolume();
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
            lastManualSeekAt = Date.now();
            const dur = getDurationSeconds();
            const target = Math.max(0, dur > 0 ? Math.min(sec, dur) : sec);
            if (audio && Number.isFinite(audio.duration) && audio.duration > 0) {
                audio.currentTime = target;
                pendingSeekTime = 0;
                const curUrl = audio.getAttribute('data-src') || '';
                const bounds = getSilenceBounds(curUrl);
                const effEnd = (bounds && bounds.endSec > 10 && bounds.endSec < audio.duration) ? bounds.endSec : audio.duration;
                if (effEnd - target > crossfadeSec + 1.0) {
                    crossfadeTriggeredKey = '';
                }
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
            clearPreloadedStandby();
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

        getCrossfade: () => crossfadeSec,

        setCrossfade: function (sec) {
            const val = Math.max(0, Math.min(12, Math.round(Number(sec) || 0)));
            crossfadeSec = val;
            updateCrossfadeBtnUI();
            saveState();
            emit('amethyst:statechange');
            return crossfadeSec;
        },

        cycleCrossfade: function () {
            const idx = CROSSFADE_STEPS.indexOf(crossfadeSec);
            const nextVal = CROSSFADE_STEPS[(idx + 1) % CROSSFADE_STEPS.length];
            this.setCrossfade(nextVal);
            showToast(nextVal > 0 ? `Кроссфейд между треками: ${nextVal} сек` : 'Кроссфейд выключен', 'info');
            return nextVal;
        },

        setQueue: function (tracks) {
            const list = Array.isArray(tracks) ? tracks.slice() : [];
            originalQueue = list.slice();
            queue = isShuffle ? shuffleList(originalQueue, currentTrack) : list;
            if (currentTrack) currentIndex = queue.findIndex(t => isSameTrack(t, currentTrack));
            else currentIndex = -1;
            clearPreloadedStandby();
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
            clearPreloadedStandby();
            renderQueueList();
            saveState();
            emit('amethyst:statechange');
        },

        clearQueue: function () {
            queue = [];
            originalQueue = [];
            currentIndex = -1;
            clearPreloadedStandby();
            renderQueueList();
            saveState();
            emit('amethyst:statechange');
            showToast('Очередь очищена', 'info');
        },

        playNext: function (track) {
            if (!track) return;
            const existingIdx = queue.findIndex(t => isSameTrack(t, track));
            if (existingIdx !== -1 && existingIdx !== currentIndex) {
                queue.splice(existingIdx, 1);
                if (existingIdx < currentIndex) currentIndex--;
            }
            const insertAt = currentIndex >= 0 ? Math.min(queue.length, currentIndex + 1) : 0;
            if (existingIdx !== currentIndex || existingIdx === -1) {
                queue.splice(insertAt, 0, track);
            }
            if (originalQueue.length > 0 && !originalQueue.some(t => isSameTrack(t, track))) {
                originalQueue.push(track);
            }
            clearPreloadedStandby();
            renderQueueList();
            saveState();
            emit('amethyst:statechange');
            showToast(`Следующим: ${track.title || 'Трек'}`, 'success');
        },

        reorderQueue: function (fromIdx, toIdx) {
            if (!Number.isInteger(fromIdx) || !Number.isInteger(toIdx)) return;
            if (fromIdx < 0 || fromIdx >= queue.length || toIdx < 0 || toIdx >= queue.length || fromIdx === toIdx) return;
            const [moved] = queue.splice(fromIdx, 1);
            queue.splice(toIdx, 0, moved);
            if (currentTrack) {
                currentIndex = queue.findIndex(t => isSameTrack(t, currentTrack));
            }
            if (!isShuffle) originalQueue = queue.slice();
            clearPreloadedStandby();
            renderQueueList();
            saveState();
            emit('amethyst:statechange');
        },

        getSleepTimer: () => ({
            mode: sleepMode,
            remainingMs: sleepMode === 'minutes' ? Math.max(0, sleepEndAt - Date.now()) : 0
        }),
        setSleepTimer: function (modeOrMinutes) {
            clearSleepTimer(false);
            if (!modeOrMinutes || modeOrMinutes === 'off' || modeOrMinutes === 0) {
                showToast('Таймер сна выключен', 'info');
                emit('amethyst:statechange');
                return;
            }
            if (modeOrMinutes === 'track') {
                sleepMode = 'track';
                updateSleepBtnUI();
                showToast('Остановится в конце текущего трека', 'info');
                emit('amethyst:statechange');
                return;
            }
            const mins = Math.max(1, Math.min(240, Number(modeOrMinutes) || 0));
            sleepMode = 'minutes';
            sleepEndAt = Date.now() + mins * 60 * 1000;
            updateSleepBtnUI();
            sleepTimerId = setInterval(() => {
                if (Date.now() >= sleepEndAt) {
                    clearSleepTimer(false);
                    if (audio && !audio.paused) audio.pause();
                    showToast('Таймер сна: воспроизведение остановлено', 'info');
                } else {
                    emit('amethyst:sleeptick');
                }
            }, 1000);
            showToast(`Таймер сна: ${mins} мин.`, 'info');
            emit('amethyst:statechange');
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
        showKeyHud,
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
            if (st.id !== 'amethystPlayerStyles' && st.id !== 'amethystFeaturesStyles') {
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
        // Сразу плавно переводим аметистовую пилюлю на новую вкладку (без задержки сети)
        syncNavbarActivePill(dest.pathname, true);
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

            // Сохраняем постоянные узлы (шапку, плеер, глобальные модалки и тосты), заменяем только контент страницы
            const keepIds = new Set([
                'amethystBottomPlayer',
                'bbpQueuePopover',
                'amethystToast',
                'amethystSearchModal',
                'amethystFocusOverlay',
                'amethystSleepPopover',
                'amethystKeyHud',
                'afGlassSelectMenu'
            ]);
            const existingNav = document.querySelector('body > nav.navbar');
            const anchor = document.getElementById('amethystBottomPlayer');
            Array.from(document.body.children).forEach(child => {
                if (child === existingNav || keepIds.has(child.id)) return;
                child.remove();
            });

            const inlineScripts = [];
            const insertedBlocks = [];
            Array.from(parsed.body.childNodes).forEach(node => {
                if (node.nodeType === 1 && node.tagName === 'SCRIPT') {
                    if (!node.getAttribute('src') && node.textContent.trim()) {
                        inlineScripts.push(node.textContent);
                    }
                    return;
                }
                if (existingNav && node.nodeType === 1 && node.tagName === 'NAV' && node.classList.contains('navbar')) {
                    return;
                }
                const imported = document.importNode(node, true);
                if (imported.nodeType === 1) {
                    imported.classList.add('amethyst-page-enter');
                    insertedBlocks.push(imported);
                }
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
            syncNavbarActivePill(dest.pathname, true);
            observeReveals(document);
            window.dispatchEvent(new CustomEvent('amethyst:pageload'));

            setTimeout(() => {
                insertedBlocks.forEach(el => el.classList.remove('amethyst-page-enter'));
            }, 380);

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
