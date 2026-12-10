/**
 * Amethyst Music — Общий аудиоплеер (парящая панель внизу экрана) и базовые утилиты.
 * Подключается на всех страницах: рисует нижний плеер с очередью, управляет <audio>,
 * сохраняет текущий трек и громкость в localStorage и даёт общий набор функций другим скриптам.
 */
(function () {
    const STORAGE_KEY = 'amethyst_player_state';

    // Общий набор SVG-иконок, чтобы не дублировать их в HTML и соседних скриптах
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
        note: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>'
    };

    // ==================== Общие утилиты ====================

    // Заменяет опасные символы (<, >, &, кавычки) на HTML-коды, чтобы названия из файлов не ломали разметку
    function escapeHtml(text) {
        if (text === null || text === undefined) return '';
        return String(text)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    // Переводит секунды в строку вида M:SS (например, 125 -> "2:05")
    function formatTime(sec) {
        if (typeof sec !== 'number' || !Number.isFinite(sec) || sec < 0) return '0:00';
        const m = Math.floor(sec / 60);
        const s = Math.floor(sec % 60);
        return `${m}:${s < 10 ? '0' : ''}${s}`;
    }

    // Преобразует имя обложки в рабочий URL (/uploads/ для вырезанных из MP3, /images/ для каталога)
    function getCoverUrl(cover) {
        if (!cover || typeof cover !== 'string') return '';
        const trimmed = cover.trim();
        if (!trimmed) return '';
        if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('/')) {
            return trimmed;
        }
        if (trimmed.startsWith('cover-')) {
            return `/uploads/${encodeURIComponent(trimmed)}`;
        }
        return `/images/${encodeURIComponent(trimmed)}`;
    }

    // Возвращает ссылку на аудиофайл трека в папке /uploads/
    function getTrackUrl(track) {
        if (!track) return '';
        if (track.url) return track.url;
        if (track.filename) return `/uploads/${encodeURIComponent(track.filename)}`;
        return '';
    }

    // Проверяет, один и тот же ли это трек (по id или по имени файла)
    function isSameTrack(a, b) {
        if (!a || !b) return false;
        if (a.id != null && b.id != null) return Number(a.id) === Number(b.id);
        if (a.filename && b.filename) return a.filename === b.filename;
        return false;
    }

    let toastHideTimer = null;
    let toastClearTimer = null;

    // Показывает всплывающее уведомление в правом нижнем углу на 3.2 секунды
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

    // Мобильное меню (кнопка-бургер в шапке)
    function initNavbar() {
        const btn = document.querySelector('.hamburger');
        const nav = document.getElementById('navLinks');
        if (!btn || !nav) return;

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
            if (nav.classList.contains('open') && !e.target.closest('.navbar')) setOpen(false);
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && nav.classList.contains('open')) setOpen(false);
        });
    }

    // ==================== Состояние аудио-движка ====================

    let audio = null;
    let queue = [];
    let currentIndex = -1;
    let currentTrack = null;
    let isPlayingState = false;
    let isShuffle = false;
    let repeatMode = 'none'; // 'none' | 'all' | 'one'
    let volumeState = 0.7;
    let prevVolume = 0.7;
    let isMuted = false;
    let pendingSeekTime = 0; // На какую секунду перемотать, когда <audio> загрузит метаданные
    let isDragging = false;
    let shufflePlayedIds = new Set();
    let dom = {};

    function getDurationSeconds() {
        if (audio && Number.isFinite(audio.duration) && audio.duration > 0) return audio.duration;
        if (currentTrack && Number(currentTrack.duration) > 0) return Number(currentTrack.duration);
        return 0;
    }

    function getCurrentSeconds() {
        if (audio && audio.src && Number.isFinite(audio.currentTime)) {
            return audio.currentTime > 0 ? audio.currentTime : (pendingSeekTime || 0);
        }
        return pendingSeekTime || 0;
    }

    // Сохраняет текущий трек, секунду, громкость и режимы в localStorage браузера
    function saveState() {
        const state = {
            track: currentTrack ? {
                id: currentTrack.id,
                title: currentTrack.title,
                artist: currentTrack.artist,
                album: currentTrack.album,
                cover: currentTrack.cover,
                filename: currentTrack.filename || null,
                duration: currentTrack.duration || 0
            } : null,
            time: getCurrentSeconds(),
            wasPlaying: isPlayingState,
            savedAt: Date.now(),
            volume: volumeState,
            prevVolume,
            isMuted,
            isShuffle,
            repeatMode
        };
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (e) {}
    }

    function restoreState() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch (e) {
            return null;
        }
    }

    function getPublicState() {
        return {
            track: currentTrack,
            index: currentIndex,
            queue,
            isPlaying: isPlayingState,
            isShuffle,
            repeatMode,
            volume: isMuted ? 0 : volumeState,
            rawVolume: volumeState,
            isMuted,
            currentTime: getCurrentSeconds(),
            duration: getDurationSeconds()
        };
    }

    // Сообщает другим скриптам (на index.html, artists.html, music.html), что состояние плеера изменилось
    function emit(name) {
        window.dispatchEvent(new CustomEvent(name, { detail: getPublicState() }));
    }

    // ==================== Обновление интерфейса мини-плеера ====================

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
        img.addEventListener('error', () => { el.innerHTML = ICONS.note; });
        el.appendChild(img);
    }

    function updatePlayButtonIcon() {
        if (dom.playBtn) dom.playBtn.innerHTML = isPlayingState ? ICONS.pause : ICONS.play;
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
            dom.repeatBtn.innerHTML = repeatMode === 'one' ? ICONS.repeatOne : ICONS.repeat;
            dom.repeatBtn.title = repeatMode === 'one'
                ? 'Повтор одного трека'
                : (repeatMode === 'all' ? 'Повтор всей очереди' : 'Повтор выключен');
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
        if (dom.queueCount) dom.queueCount.textContent = queue.length > 0 ? String(queue.length) : '';
        if (!dom.queueList) return;
        dom.queueList.textContent = '';

        if (!queue.length) {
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

            meta.append(title, artist);
            row.append(num, thumb, meta);
            dom.queueList.appendChild(row);
        });
    }

    function updateTrackUI(track) {
        if (!dom.titleEl || !dom.artistEl) return;
        if (!track) {
            dom.titleEl.textContent = 'Выберите трек';
            dom.artistEl.textContent = 'Amethyst Music';
            renderCover(dom.coverEl, '');
            if (dom.coverEl) dom.coverEl.classList.remove('playing');
        } else {
            dom.titleEl.textContent = track.title || track.filename || 'Без названия';
            dom.artistEl.textContent = track.artist || 'Неизвестный исполнитель';
            renderCover(dom.coverEl, track.cover);
        }
        updatePlayButtonIcon();
        updateProgressUI();
        renderQueueList();
    }

    function applyAudioVolume() {
        if (audio) audio.volume = isMuted ? 0 : Math.max(0, Math.min(1, volumeState));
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

    // ==================== HTML-разметка парящего плеера ====================

    const playerHtml = `
        <div id="amethystBottomPlayer" class="amethyst-bottom-player">
            <div class="bbp-container">
                <div class="bbp-track-box">
                    <div class="bbp-cover" id="bbpCover">${ICONS.note}</div>
                    <div class="bbp-meta">
                        <div class="bbp-title" id="bbpTitle">Выберите трек</div>
                        <div class="bbp-artist" id="bbpArtist">Amethyst Music</div>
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
                                <div class="bbp-progress-fill" id="bbpProgressFill"><div class="bbp-progress-handle"></div></div>
                            </div>
                        </div>
                        <span class="bbp-time bbp-time-right" id="bbpTotalTime">0:00</span>
                    </div>
                </div>
                <div class="bbp-right-box">
                    <div class="bbp-volume-wrap">
                        <button type="button" class="bbp-btn" id="bbpVolIcon" title="Звук (M)" aria-label="Громкость">${ICONS.volumeHigh}</button>
                        <input type="range" class="bbp-vol-slider" id="bbpVolSlider" min="0" max="1" step="0.01" value="0.7" aria-label="Громкость">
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
                <button type="button" class="bbp-queue-close" id="bbpQueueClose" aria-label="Закрыть очередь">×</button>
            </div>
            <div class="bbp-queue-list" id="bbpQueueList"></div>
        </div>
    `;

    // ==================== Инициализация плеера и событий ====================

    function initPlayerLogic() {
        audio = new Audio();
        audio.preload = 'metadata';

        dom = {
            progressWrap: document.getElementById('bbpProgressWrap'),
            progressFill: document.getElementById('bbpProgressFill'),
            coverEl: document.getElementById('bbpCover'),
            titleEl: document.getElementById('bbpTitle'),
            artistEl: document.getElementById('bbpArtist'),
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
            queueClose: document.getElementById('bbpQueueClose'),
            queueList: document.getElementById('bbpQueueList')
        };

        // Как только аудиофайл подгрузил длительность — применяем отложенную перемотку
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
            renderQueueList();
            emit('amethyst:statechange');
        });

        audio.addEventListener('pause', () => {
            isPlayingState = false;
            updatePlayButtonIcon();
            if (dom.coverEl) dom.coverEl.classList.remove('playing');
            saveState();
            renderQueueList();
            emit('amethyst:statechange');
        });

        audio.addEventListener('error', () => {
            isPlayingState = false;
            updatePlayButtonIcon();
            if (dom.coverEl) dom.coverEl.classList.remove('playing');
            showToast('Не удалось воспроизвести аудиофайл', 'error');
            emit('amethyst:statechange');
        });

        // Перемотка кликом или перетаскиванием по полосе прогресса
        function calcRatio(e) {
            const rect = dom.progressWrap.getBoundingClientRect();
            return rect.width ? Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)) : 0;
        }

        function previewSeek(ratio) {
            const dur = getDurationSeconds();
            dom.progressFill.style.width = `${ratio * 100}%`;
            if (dur > 0) dom.currentTimeEl.textContent = formatTime(ratio * dur);
        }

        dom.progressWrap.addEventListener('mousedown', (e) => {
            if (!currentTrack && (!audio || !audio.src)) return;
            isDragging = true;
            dom.progressWrap.classList.add('dragging');
            previewSeek(calcRatio(e));
        });

        window.addEventListener('mousemove', (e) => {
            if (isDragging) previewSeek(calcRatio(e));
        });

        window.addEventListener('mouseup', (e) => {
            if (!isDragging) return;
            isDragging = false;
            dom.progressWrap.classList.remove('dragging');
            playerAPI.seek(calcRatio(e));
        });

        // Снимаем фокус (.blur()) после клика, чтобы Пробел потом управлял паузой, а не нажимал кнопку повторно
        dom.playBtn.addEventListener('click', () => { dom.playBtn.blur(); playerAPI.togglePlay(); });
        dom.prevBtn.addEventListener('click', () => { dom.prevBtn.blur(); playerAPI.prev(); });
        dom.nextBtn.addEventListener('click', () => { dom.nextBtn.blur(); playerAPI.next(); });
        dom.shuffleBtn.addEventListener('click', () => { dom.shuffleBtn.blur(); playerAPI.toggleShuffle(); });
        dom.repeatBtn.addEventListener('click', () => { dom.repeatBtn.blur(); playerAPI.cycleRepeat(); });
        dom.volSlider.addEventListener('input', (e) => playerAPI.setVolume(parseFloat(e.target.value)));
        dom.volIcon.addEventListener('click', () => { dom.volIcon.blur(); playerAPI.toggleMute(); });

        // Открытие / закрытие всплывающего списка очереди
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
            if (queue[idx]) playerAPI.playTrack(queue[idx]);
        });
        document.addEventListener('click', (e) => {
            if (dom.queuePopover.classList.contains('open') &&
                !e.target.closest('#bbpQueuePopover') &&
                !e.target.closest('#bbpQueueBtn')) {
                setQueueOpen(false);
            }
        });

        // Горячие клавиши: Space (пауза), стрелки влево/вправо (±5 сек), M/ь (без звука), Esc (закрыть очередь)
        window.addEventListener('keydown', (e) => {
            const target = e.target;
            const tag = (target && target.tagName ? target.tagName : '').toLowerCase();
            if (tag === 'input' || tag === 'textarea' || tag === 'select' || (target && target.isContentEditable)) return;

            if (e.code === 'Space') {
                if (target && target.closest && target.closest('button, a, [role="button"]')) return;
                e.preventDefault();
                playerAPI.togglePlay();
            } else if (e.code === 'ArrowRight' && !e.altKey && !e.metaKey) {
                e.preventDefault();
                if (e.shiftKey || e.ctrlKey) playerAPI.next();
                else if (getDurationSeconds() > 0) playerAPI.seekToTime(Math.min(getDurationSeconds(), getCurrentSeconds() + 5));
            } else if (e.code === 'ArrowLeft' && !e.altKey && !e.metaKey) {
                e.preventDefault();
                if (e.shiftKey || e.ctrlKey) playerAPI.prev();
                else if (getDurationSeconds() > 0) playerAPI.seekToTime(Math.max(0, getCurrentSeconds() - 5));
            } else if ((e.key === 'm' || e.key === 'M' || e.key === 'ь' || e.key === 'Ь') && !e.ctrlKey && !e.altKey) {
                e.preventDefault();
                playerAPI.toggleMute();
            } else if (e.key === 'Escape' && dom.queuePopover.classList.contains('open')) {
                setQueueOpen(false);
            }
        });

        // Регулярно сохраняем позицию трека в localStorage и при уходе со страницы
        setInterval(() => { if (isPlayingState) saveState(); }, 2000);
        window.addEventListener('pagehide', saveState);
        window.addEventListener('beforeunload', saveState);

        // Восстанавливаем последний трек и громкость после перезагрузки или перехода между страницами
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
            if (saved.track && saved.track.filename) {
                currentTrack = saved.track;
                pendingSeekTime = typeof saved.time === 'number' && saved.time > 0 ? saved.time : 0;
                loadTrackAudio(currentTrack, pendingSeekTime);
                // Если пользователь только что перешёл на другую страницу (< 15 сек), пробуем продолжить игру
                if (saved.wasPlaying && saved.savedAt && (Date.now() - saved.savedAt) < 15000) {
                    applyAudioVolume();
                    audio.play().catch(() => {});
                }
            }
        }

        applyAudioVolume();
        updateVolumeUI();
        updateModeButtonsUI();
        updateTrackUI(currentTrack);
        emit('amethyst:statechange');

        // Подтягиваем список треков пользователя с сервера для очереди
        fetch('/api/user-tracks')
            .then(res => (res.ok ? res.json() : []))
            .then(data => { if (Array.isArray(data)) playerAPI.syncTracks(data); })
            .catch(() => {});
    }

    // Выбирает случайный индекс ещё не проигранного трека
    function pickShuffleIndex(allowRepeatAll) {
        if (!queue.length) return -1;
        if (queue.length === 1) return allowRepeatAll ? 0 : -1;

        const unplayed = [];
        for (let i = 0; i < queue.length; i++) {
            const id = queue[i].id ?? queue[i].filename ?? i;
            if (!shufflePlayedIds.has(id) && i !== currentIndex) unplayed.push(i);
        }
        if (unplayed.length > 0) return unplayed[Math.floor(Math.random() * unplayed.length)];
        if (!allowRepeatAll) return -1;

        shufflePlayedIds.clear();
        if (currentIndex >= 0 && queue[currentIndex]) {
            shufflePlayedIds.add(queue[currentIndex].id ?? queue[currentIndex].filename ?? currentIndex);
        }
        let nextIdx = Math.floor(Math.random() * queue.length);
        if (nextIdx === currentIndex) nextIdx = (nextIdx + 1) % queue.length;
        return nextIdx;
    }

    // ==================== Публичный API (window.AmethystPlayer) ====================

    const playerAPI = {
        playTrack: function (track, trackList = null) {
            if (!audio || !track) return;
            if (Array.isArray(trackList)) queue = trackList.slice();

            const idx = queue.length > 0 ? queue.findIndex(t => isSameTrack(t, track)) : -1;
            currentIndex = idx;
            currentTrack = idx !== -1 ? queue[idx] : track;
            shufflePlayedIds.add(currentTrack.id ?? currentTrack.filename ?? currentIndex);

            pendingSeekTime = 0;
            const fileUrl = getTrackUrl(currentTrack);
            if (!fileUrl) return;
            audio.setAttribute('data-src', fileUrl);
            audio.src = fileUrl;
            audio.currentTime = 0;
            applyAudioVolume();

            updateTrackUI(currentTrack);
            saveState();
            emit('amethyst:statechange');
            audio.play().catch(() => {});
        },

        togglePlay: function () {
            if (!audio) return;
            if (!currentTrack && !audio.src) {
                if (queue.length > 0) this.playTrack(queue[0], queue);
                else showToast('Библиотека пуста — загрузите треки', 'info');
                return;
            }
            if (!audio.getAttribute('data-src') && currentTrack) {
                loadTrackAudio(currentTrack, pendingSeekTime);
            }
            if (audio.paused) {
                applyAudioVolume();
                audio.play().catch(() => {});
            } else {
                audio.pause();
            }
        },

        pause: function () {
            if (audio && !audio.paused) audio.pause();
        },

        stop: function () {
            if (!audio) return;
            audio.pause();
            audio.removeAttribute('src');
            audio.removeAttribute('data-src');
            audio.load();
            currentTrack = null;
            currentIndex = -1;
            pendingSeekTime = 0;
            isPlayingState = false;
            shufflePlayedIds.clear();
            saveState();
            updateTrackUI(null);
            emit('amethyst:statechange');
        },

        next: function () {
            if (!queue.length) return;
            const nextIdx = isShuffle ? pickShuffleIndex(true) : (currentIndex + 1) % queue.length;
            if (nextIdx >= 0 && queue[nextIdx]) this.playTrack(queue[nextIdx]);
        },

        _advanceOnEnd: function () {
            if (!queue.length) {
                isPlayingState = false;
                updatePlayButtonIcon();
                emit('amethyst:statechange');
                return;
            }
            if (isShuffle) {
                const nextIdx = pickShuffleIndex(repeatMode === 'all');
                if (nextIdx !== -1 && queue[nextIdx]) return this.playTrack(queue[nextIdx]);
            } else {
                const nextIdx = currentIndex + 1;
                if (nextIdx < queue.length) return this.playTrack(queue[nextIdx]);
                if (repeatMode === 'all') return this.playTrack(queue[0]);
            }
            isPlayingState = false;
            if (audio) audio.currentTime = 0;
            pendingSeekTime = 0;
            updatePlayButtonIcon();
            if (dom.coverEl) dom.coverEl.classList.remove('playing');
            updateProgressUI();
            saveState();
            renderQueueList();
            emit('amethyst:statechange');
        },

        prev: function () {
            if (!queue.length) return;
            if (getCurrentSeconds() > 3) {
                this.seekToTime(0);
                return;
            }
            const prevIdx = currentIndex > 0 ? currentIndex - 1 : queue.length - 1;
            if (queue[prevIdx]) this.playTrack(queue[prevIdx]);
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
            if (num > 0) { prevVolume = num; isMuted = false; }
            else isMuted = true;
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
                if (volumeState <= 0.01) volumeState = prevVolume > 0.05 ? prevVolume : 0.7;
            }
            applyAudioVolume();
            updateVolumeUI();
            saveState();
            emit('amethyst:statechange');
        },

        setShuffle: function (enabled) {
            isShuffle = Boolean(enabled);
            shufflePlayedIds.clear();
            if (currentTrack) shufflePlayedIds.add(currentTrack.id ?? currentTrack.filename ?? currentIndex);
            updateModeButtonsUI();
            saveState();
            emit('amethyst:statechange');
            return isShuffle;
        },

        toggleShuffle: function () { return this.setShuffle(!isShuffle); },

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
            queue = Array.isArray(tracks) ? tracks.slice() : [];
            currentIndex = currentTrack ? queue.findIndex(t => isSameTrack(t, currentTrack)) : -1;
            renderQueueList();
            emit('amethyst:statechange');
        },

        syncTracks: function (tracks) {
            queue = Array.isArray(tracks) ? tracks.slice() : [];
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
            } else {
                this.stop();
            }
        },

        getState: getPublicState,
        getCurrentTrack: () => currentTrack,
        isPlaying: () => isPlayingState,
        getCoverUrl,
        formatTime,
        escapeHtml,
        showToast,
        icons: ICONS
    };

    window.AmethystPlayer = playerAPI;

    // Запуск при открытии страницы: настраиваем меню и встраиваем нижний плеер
    function bootstrap() {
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
