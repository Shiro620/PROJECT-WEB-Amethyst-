/**
 * Amethyst Music — Универсальный глобальный аудио-движок, мини-плеер и очередь
 * Автоматически встраивается внизу экрана на всех страницах.
 */
(function () {
    const STORAGE_KEY = 'amethyst_player_state';
    const LEGACY_STORAGE_KEY = 'burmalda_player_state';

    const playerStyles = `
        body {
            padding-bottom: 95px !important;
        }

        .amethyst-bottom-player {
            position: fixed;
            bottom: 0;
            left: 0;
            right: 0;
            height: 85px;
            background: rgba(18, 7, 26, 0.96);
            backdrop-filter: blur(20px);
            -webkit-backdrop-filter: blur(20px);
            border-top: 1px solid rgba(138, 43, 226, 0.35);
            box-shadow: 0 -8px 30px rgba(0, 0, 0, 0.7);
            z-index: 99999;
            display: flex;
            flex-direction: column;
            justify-content: center;
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            color: #e0e0e0;
            user-select: none;
            transition: transform 0.3s cubic-bezier(0.2, 0.9, 0.3, 1), opacity 0.3s ease;
        }

        .bbp-progress-wrap {
            position: absolute;
            top: -4px;
            left: 0;
            right: 0;
            height: 6px;
            background: rgba(106, 13, 173, 0.28);
            cursor: pointer;
            touch-action: none;
            transition: height 0.15s ease, top 0.15s ease;
        }

        .bbp-progress-wrap:hover,
        .bbp-progress-wrap.dragging {
            height: 9px;
            top: -8px;
        }

        .bbp-progress-fill {
            height: 100%;
            width: 0%;
            background: linear-gradient(90deg, #8a2be2, #da70d6);
            box-shadow: 0 0 10px rgba(218, 112, 214, 0.7);
            position: relative;
            transition: width 0.08s linear;
        }

        .bbp-progress-wrap.dragging .bbp-progress-fill {
            transition: none;
        }

        .bbp-progress-handle {
            position: absolute;
            right: -6px;
            top: 50%;
            transform: translateY(-50%) scale(0);
            width: 12px;
            height: 12px;
            border-radius: 50%;
            background: #fff;
            box-shadow: 0 0 8px rgba(218, 112, 214, 0.9);
            transition: transform 0.15s ease;
        }

        .bbp-progress-wrap:hover .bbp-progress-handle,
        .bbp-progress-wrap.dragging .bbp-progress-handle {
            transform: translateY(-50%) scale(1);
        }

        .bbp-container {
            max-width: 1350px;
            width: 100%;
            margin: 0 auto;
            padding: 0 25px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 20px;
        }

        .bbp-track-box {
            display: flex;
            align-items: center;
            gap: 15px;
            width: 28%;
            min-width: 180px;
        }

        .bbp-cover {
            width: 52px;
            height: 52px;
            border-radius: 10px;
            background: linear-gradient(135deg, rgba(106, 13, 173, 0.4), rgba(40, 10, 50, 0.8));
            border: 1px solid rgba(138, 43, 226, 0.4);
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 1.6em;
            color: #da70d6;
            flex-shrink: 0;
            overflow: hidden;
            box-shadow: 0 4px 15px rgba(0, 0, 0, 0.4);
            transition: transform 0.3s ease;
        }

        .bbp-cover.playing {
            animation: bbpPulseCover 3s ease-in-out infinite alternate;
        }

        @keyframes bbpPulseCover {
            0% { box-shadow: 0 0 10px rgba(138, 43, 226, 0.4); }
            100% { box-shadow: 0 0 20px rgba(218, 112, 214, 0.8); }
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
            font-size: 0.95em;
            font-weight: 600;
            color: #f0f0f0;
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
            font-size: 0.82em;
            color: #da70d6;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }

        .bbp-source-badge {
            font-size: 0.68em;
            padding: 1px 6px;
            border-radius: 8px;
            background: rgba(138, 43, 226, 0.25);
            border: 1px solid rgba(218, 112, 214, 0.4);
            color: #f2ccf0;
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
            gap: 6px;
            flex: 1;
            max-width: 480px;
        }

        .bbp-controls {
            display: flex;
            align-items: center;
            gap: 16px;
        }

        .bbp-btn {
            background: none;
            border: none;
            color: #b19cd9;
            cursor: pointer;
            padding: 6px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 1.15em;
            transition: all 0.2s ease;
        }

        .bbp-btn:hover {
            color: #fff;
            transform: scale(1.15);
        }

        .bbp-btn.active {
            color: #da70d6;
            text-shadow: 0 0 8px rgba(218, 112, 214, 0.6);
        }

        .bbp-btn-play {
            width: 42px;
            height: 42px;
            background: linear-gradient(135deg, #8a2be2, #da70d6);
            color: #fff;
            font-size: 1.2em;
            box-shadow: 0 4px 18px rgba(138, 43, 226, 0.5);
        }

        .bbp-btn-play:hover {
            transform: scale(1.12);
            box-shadow: 0 4px 24px rgba(218, 112, 214, 0.7);
        }

        .bbp-time-row {
            font-size: 0.76em;
            color: #8a7a9a;
            display: flex;
            gap: 6px;
            letter-spacing: 0.5px;
        }

        .bbp-right-box {
            display: flex;
            align-items: center;
            justify-content: flex-end;
            gap: 10px;
            width: 30%;
            min-width: 210px;
        }

        .bbp-volume-wrap {
            display: flex;
            align-items: center;
            gap: 8px;
        }

        .bbp-vol-slider {
            -webkit-appearance: none;
            appearance: none;
            width: 80px;
            height: 4px;
            background: rgba(106, 13, 173, 0.35);
            border-radius: 2px;
            outline: none;
            cursor: pointer;
            transition: background 0.2s ease;
        }

        .bbp-vol-slider:hover {
            background: rgba(138, 43, 226, 0.6);
        }

        .bbp-vol-slider::-webkit-slider-thumb {
            -webkit-appearance: none;
            width: 12px;
            height: 12px;
            border-radius: 50%;
            background: #da70d6;
            cursor: pointer;
            box-shadow: 0 0 6px rgba(218, 112, 214, 0.8);
            transition: transform 0.15s ease;
        }

        .bbp-vol-slider::-webkit-slider-thumb:hover {
            transform: scale(1.3);
        }

        .bbp-vol-slider::-moz-range-thumb {
            width: 12px;
            height: 12px;
            border-radius: 50%;
            background: #da70d6;
            border: none;
            cursor: pointer;
            box-shadow: 0 0 6px rgba(218, 112, 214, 0.8);
        }

        .bbp-link-btn,
        .bbp-queue-toggle {
            color: #b19cd9;
            text-decoration: none;
            padding: 6px 11px;
            border-radius: 15px;
            background: rgba(106, 13, 173, 0.2);
            border: 1px solid rgba(106, 13, 173, 0.35);
            font-size: 0.82em;
            font-family: inherit;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            gap: 5px;
            transition: all 0.2s ease;
            white-space: nowrap;
        }

        .bbp-link-btn:hover,
        .bbp-queue-toggle:hover,
        .bbp-queue-toggle.active {
            background: rgba(138, 43, 226, 0.4);
            color: #fff;
            transform: translateY(-1px);
        }

        /* Поповер очереди воспроизведения */
        .bbp-queue-popover {
            position: fixed;
            bottom: 98px;
            right: 24px;
            width: 340px;
            max-width: calc(100vw - 24px);
            max-height: 380px;
            background: rgba(20, 8, 28, 0.97);
            backdrop-filter: blur(18px);
            -webkit-backdrop-filter: blur(18px);
            border: 1px solid rgba(138, 43, 226, 0.45);
            border-radius: 16px;
            box-shadow: 0 18px 45px rgba(0, 0, 0, 0.75);
            z-index: 100000;
            display: none;
            flex-direction: column;
            overflow: hidden;
        }

        .bbp-queue-popover.open {
            display: flex;
        }

        .bbp-queue-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 12px 16px;
            border-bottom: 1px solid rgba(106, 13, 173, 0.25);
            font-size: 0.92em;
            font-weight: 600;
            color: #da70d6;
        }

        .bbp-queue-close {
            background: none;
            border: none;
            color: #b19cd9;
            font-size: 1.3em;
            cursor: pointer;
            line-height: 1;
            padding: 2px 6px;
        }

        .bbp-queue-list {
            overflow-y: auto;
            padding: 8px;
            max-height: 320px;
        }

        .bbp-queue-item {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 8px 10px;
            border-radius: 10px;
            cursor: pointer;
            transition: background 0.15s ease;
        }

        .bbp-queue-item:hover {
            background: rgba(138, 43, 226, 0.16);
        }

        .bbp-queue-item.active {
            background: rgba(138, 43, 226, 0.28);
            border: 1px solid rgba(218, 112, 214, 0.4);
        }

        .bbp-queue-num {
            width: 20px;
            text-align: center;
            font-size: 0.8em;
            color: #8a7a9a;
            flex-shrink: 0;
        }

        .bbp-queue-item.active .bbp-queue-num {
            color: #da70d6;
        }

        .bbp-queue-meta {
            flex: 1;
            min-width: 0;
        }

        .bbp-queue-title {
            font-size: 0.86em;
            color: #f0f0f0;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }

        .bbp-queue-artist {
            font-size: 0.75em;
            color: #9e8cb8;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }

        .bbp-queue-empty {
            padding: 26px 16px;
            text-align: center;
            font-size: 0.88em;
            color: #8a7a9a;
        }

        @media (max-width: 768px) {
            body {
                padding-bottom: 80px !important;
            }
            .amethyst-bottom-player {
                height: 72px;
            }
            .bbp-container {
                padding: 0 12px;
                gap: 10px;
            }
            .bbp-right-box {
                display: none;
            }
            .bbp-track-box {
                width: 50%;
                min-width: 120px;
            }
            .bbp-cover {
                width: 44px;
                height: 44px;
            }
            .bbp-center-box {
                max-width: none;
            }
            .bbp-controls {
                gap: 10px;
            }
            .bbp-btn {
                font-size: 1em;
            }
            .bbp-btn-play {
                width: 36px;
                height: 36px;
                font-size: 1.1em;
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

    // ==================== Вспомогательные утилиты ====================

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
            }, 280);
        }, 3200);
    }

    let navbarInitialized = false;
    function initNavbar() {
        if (navbarInitialized) return;
        const btn = document.querySelector('.hamburger');
        const nav = document.getElementById('navLinks');
        if (!btn || !nav) return;
        navbarInitialized = true;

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
    let queue = [];
    let currentIndex = -1;
    let currentTrack = null;
    let isPlayingState = false;
    let isLoadingPreview = false;
    let isShuffle = false;
    let repeatMode = 'none'; // 'none' | 'all' | 'one'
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
        el.textContent = '';
        const src = getCoverUrl(cover);
        if (!src) {
            el.textContent = '♪';
            return;
        }
        const img = document.createElement('img');
        img.src = src;
        img.alt = 'Обложка трека';
        img.addEventListener('error', () => {
            el.textContent = '♪';
        });
        el.appendChild(img);
    }

    function updateVolumeUI() {
        if (!dom.volSlider || !dom.volIcon) return;
        const effective = isMuted ? 0 : volumeState;
        dom.volSlider.value = String(effective);
        if (effective <= 0.01) dom.volIcon.textContent = '🔇';
        else if (effective < 0.5) dom.volIcon.textContent = '🔉';
        else dom.volIcon.textContent = '🔊';
    }

    function updateModeButtonsUI() {
        if (dom.shuffleBtn) {
            dom.shuffleBtn.classList.toggle('active', isShuffle);
            dom.shuffleBtn.setAttribute('aria-pressed', isShuffle ? 'true' : 'false');
        }
        if (dom.repeatBtn) {
            dom.repeatBtn.classList.toggle('active', repeatMode !== 'none');
            if (repeatMode === 'one') {
                dom.repeatBtn.textContent = '🔂';
                dom.repeatBtn.title = 'Повтор одного трека (🔂)';
            } else if (repeatMode === 'all') {
                dom.repeatBtn.textContent = '🔁';
                dom.repeatBtn.title = 'Повтор всей очереди (🔁)';
            } else {
                dom.repeatBtn.textContent = '🔁';
                dom.repeatBtn.title = 'Повтор выключен (🔁)';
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
            num.textContent = active && isPlayingState ? '▶' : String(idx + 1);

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
            row.appendChild(meta);
            dom.queueList.appendChild(row);
        });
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
            if (dom.playBtn) dom.playBtn.textContent = '▶';
            if (dom.coverEl) dom.coverEl.classList.remove('playing');
            updateProgressUI();
            renderQueueList();
            return;
        }
        dom.titleEl.textContent = track.title || track.filename || 'Без названия';
        dom.artistEl.textContent = track.artist || 'Неизвестный исполнитель';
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

    // ==================== Внедрение DOM мини-плеера и очереди ====================

    const playerHtml = `
        <div id="amethystBottomPlayer" class="amethyst-bottom-player">
            <div class="bbp-progress-wrap" id="bbpProgressWrap" title="Перемотка">
                <div class="bbp-progress-fill" id="bbpProgressFill">
                    <div class="bbp-progress-handle"></div>
                </div>
            </div>

            <div class="bbp-container">
                <div class="bbp-track-box">
                    <div class="bbp-cover" id="bbpCover">♪</div>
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
                        <button type="button" class="bbp-btn bbp-btn-extra" id="bbpShuffle" title="Случайный порядок">🔀</button>
                        <button type="button" class="bbp-btn" id="bbpPrev" title="Предыдущий (Shift+←)">⏮</button>
                        <button type="button" class="bbp-btn bbp-btn-play" id="bbpPlay" title="Воспроизведение (Space)">▶</button>
                        <button type="button" class="bbp-btn" id="bbpNext" title="Следующий (Shift+→)">⏭</button>
                        <button type="button" class="bbp-btn bbp-btn-extra" id="bbpRepeat" title="Повтор выключен">🔁</button>
                    </div>
                    <div class="bbp-time-row">
                        <span id="bbpCurrentTime">0:00</span>
                        <span>/</span>
                        <span id="bbpTotalTime">0:00</span>
                    </div>
                </div>

                <div class="bbp-right-box">
                    <div class="bbp-volume-wrap">
                        <button type="button" class="bbp-btn" id="bbpVolIcon" title="Звук (M)">🔊</button>
                        <input type="range" class="bbp-vol-slider" id="bbpVolSlider" min="0" max="1" step="0.01" value="0.7" title="Громкость" aria-label="Громкость">
                    </div>
                    <button type="button" class="bbp-queue-toggle" id="bbpQueueBtn" title="Очередь воспроизведения">
                        ☰ Очередь
                    </button>
                    <a href="music.html" class="bbp-link-btn" title="Перейти в библиотеку">
                        📚 Библиотека
                    </a>
                </div>
            </div>
        </div>
    `;

    const queuePopoverHtml = `
        <div id="bbpQueuePopover" class="bbp-queue-popover" role="dialog" aria-label="Очередь воспроизведения">
            <div class="bbp-queue-head">
                <span>Очередь воспроизведения</span>
                <button type="button" class="bbp-queue-close" id="bbpQueueClose" aria-label="Закрыть очередь">×</button>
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
            queuePopover: document.getElementById('bbpQueuePopover'),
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
            if (dom.playBtn) dom.playBtn.textContent = '❚❚';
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
            if (dom.playBtn) dom.playBtn.textContent = '▶';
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
            if (dom.playBtn) dom.playBtn.textContent = '▶';
            if (dom.coverEl) dom.coverEl.classList.remove('playing');
            showToast('Не удалось воспроизвести аудиофайл', 'error');
            emit('amethyst:error');
            emit('amethyst:statechange');
        });

        // Плавная перемотка перетаскиванием (Pointer Events)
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

        // Кнопки управления плеером
        dom.playBtn.addEventListener('click', () => { dom.playBtn.blur(); playerAPI.togglePlay(); });
        dom.prevBtn.addEventListener('click', () => { dom.prevBtn.blur(); playerAPI.prev(); });
        dom.nextBtn.addEventListener('click', () => { dom.nextBtn.blur(); playerAPI.next(); });
        dom.shuffleBtn.addEventListener('click', () => { dom.shuffleBtn.blur(); playerAPI.toggleShuffle(); });
        dom.repeatBtn.addEventListener('click', () => { dom.repeatBtn.blur(); playerAPI.cycleRepeat(); });
        dom.volSlider.addEventListener('input', (e) => playerAPI.setVolume(parseFloat(e.target.value)));
        dom.volIcon.addEventListener('click', () => { dom.volIcon.blur(); playerAPI.toggleMute(); });

        // Поповер очереди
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

        dom.queueList.addEventListener('click', (e) => {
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

        // Глобальные горячие клавиши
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

        // Восстановление состояния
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

    // ==================== Публичный API ====================

    const playerAPI = {
        playTrack: async function (track, trackList = null, _internal = {}) {
            if (!audio || !track) return;
            const mySeq = ++playRequestSeq;

            if (Array.isArray(trackList)) {
                queue = trackList.slice();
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

            // Ленивая загрузка превью каталога (или файла из библиотеки)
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
            if (audio && !audio.paused) {
                audio.pause();
            }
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
            let nextIdx;
            if (isShuffle) {
                nextIdx = pickShuffleIndex(true);
            } else {
                nextIdx = (currentIndex + 1) % queue.length;
            }
            if (nextIdx >= 0 && queue[nextIdx]) {
                this.playTrack(queue[nextIdx], null, { isAutoAdvance: true, skipCount: 0 });
            }
        },

        _advanceOnEnd: function (skipCount = 0) {
            if (!queue || queue.length === 0) {
                isPlayingState = false;
                if (dom.playBtn) dom.playBtn.textContent = '▶';
                if (dom.coverEl) dom.coverEl.classList.remove('playing');
                emit('amethyst:statechange');
                return;
            }

            if (isShuffle) {
                const nextIdx = pickShuffleIndex(repeatMode === 'all');
                if (nextIdx !== -1 && queue[nextIdx]) {
                    this.playTrack(queue[nextIdx], null, { isAutoAdvance: true, skipCount });
                    return;
                }
            } else {
                const nextIdx = currentIndex + 1;
                if (nextIdx < queue.length) {
                    this.playTrack(queue[nextIdx], null, { isAutoAdvance: true, skipCount });
                    return;
                }
                if (repeatMode === 'all') {
                    this.playTrack(queue[0], null, { isAutoAdvance: true, skipCount });
                    return;
                }
            }

            isPlayingState = false;
            if (audio) audio.currentTime = 0;
            pendingSeekTime = 0;
            if (dom.playBtn) dom.playBtn.textContent = '▶';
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
            if (dur > 0) {
                this.seekToTime(clamped * dur);
            }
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
            isShuffle = Boolean(enabled);
            shufflePlayedIds.clear();
            if (currentTrack) {
                shufflePlayedIds.add(getTrackKey(currentTrack, currentIndex));
            }
            updateModeButtonsUI();
            saveState();
            emit('amethyst:statechange');
            return isShuffle;
        },

        toggleShuffle: function () {
            return this.setShuffle(!isShuffle);
        },

        setRepeat: function (mode) {
            if (mode === 'none' || mode === 'all' || mode === 'one') {
                repeatMode = mode;
            }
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
            queue = Array.isArray(tracks) ? tracks.slice() : [];
            if (currentTrack) {
                currentIndex = queue.findIndex(t => isSameTrack(t, currentTrack));
            } else {
                currentIndex = -1;
            }
            renderQueueList();
            emit('amethyst:statechange');
        },

        syncTracks: function (tracks) {
            const list = Array.isArray(tracks) ? tracks.slice() : [];

            // Не сбрасываем активную каталожную очередь при фоновом обновлении /api/user-tracks
            if (isCatalogLikeTrack(currentTrack)) {
                if (!queue.length) queue = list;
                renderQueueList();
                emit('amethyst:statechange');
                return;
            }

            queue = list;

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

        getCurrentTrack: function () {
            return currentTrack;
        },

        isPlaying: function () {
            return isPlayingState;
        },

        getCoverUrl,
        formatTime,
        showToast,
        initNavbar
    };

    window.AmethystPlayer = playerAPI;
    window.BurmaldaPlayer = playerAPI;

    function bootstrap() {
        injectStyles();
        initNavbar();
        if (!document.getElementById('amethystBottomPlayer')) {
            const pWrap = document.createElement('div');
            pWrap.innerHTML = playerHtml;
            document.body.appendChild(pWrap.firstElementChild);

            const qWrap = document.createElement('div');
            qWrap.innerHTML = queuePopoverHtml;
            document.body.appendChild(qWrap.firstElementChild);

            initPlayerLogic();
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootstrap);
    } else {
        bootstrap();
    }
})();
