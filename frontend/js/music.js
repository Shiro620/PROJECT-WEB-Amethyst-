/**
 * Логика страницы «Моя музыка» (music.html):
 * синхронизация большого плеера, загрузка аудиофайлов,
 * вкладки «Все / Избранное», поиск, сортировка, редактирование тегов и удаление треков.
 */
(function () {
    const player = window.AmethystPlayer;
    const ICONS = player.icons;
    const escapeHtml = player.escapeHtml;

    const CARD_SVGS = {
        heartOutline: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>',
        heartFilled: '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>',
        edit: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
        trash: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>'
    };

    let tracks = [];
    let filteredTracks = [];
    let activeTab = 'all'; // 'all' | 'favorites'
    let isUploading = false;
    let isMainProgressDragging = false;
    let lastRenderedCover = '';

    const playerTitle = document.getElementById('playerTitle');
    const playerArtist = document.getElementById('playerArtist');
    const playerAlbum = document.getElementById('playerAlbum');
    const playerCover = document.getElementById('playerCover');
    const playerAmbientBg = document.getElementById('playerAmbientBg');
    const playBtn = document.getElementById('playBtn');
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    const shuffleBtn = document.getElementById('shuffleBtn');
    const repeatBtn = document.getElementById('repeatBtn');
    const progressBar = document.getElementById('progressBar');
    const progressFill = document.getElementById('progressFill');
    const currentTimeEl = document.getElementById('currentTime');
    const totalTimeEl = document.getElementById('totalTime');
    const volumeSlider = document.getElementById('volumeSlider');
    const volumeIconBtn = document.getElementById('volumeIconBtn');
    const tracksContainer = document.getElementById('tracksContainer');
    const dropZone = document.getElementById('dropZone');

    prevBtn.innerHTML = ICONS.prev;
    nextBtn.innerHTML = ICONS.next;
    shuffleBtn.innerHTML = ICONS.shuffle;
    repeatBtn.innerHTML = ICONS.repeat;
    playBtn.innerHTML = ICONS.play;
    volumeIconBtn.innerHTML = ICONS.volumeHigh;

    function formatSize(bytes) {
        if (!bytes) return '';
        if (bytes < 1024) return bytes + ' Б';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' КБ';
        return (bytes / (1024 * 1024)).toFixed(1) + ' МБ';
    }

    // Обновляет обложку и размытый фон большого плеера (кэшируем URL, чтобы фон не мигал)
    function renderMainCover(cover) {
        const url = player.getCoverUrl(cover);
        if (url === lastRenderedCover) return;
        lastRenderedCover = url;
        playerCover.innerHTML = '';

        if (!url) {
            playerCover.innerHTML = '<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>';
            playerAmbientBg.classList.remove('active');
            playerAmbientBg.style.backgroundImage = '';
            return;
        }

        playerAmbientBg.style.backgroundImage = `url('${url.replace(/'/g, "\\'")}')`;
        playerAmbientBg.classList.add('active');

        const img = document.createElement('img');
        img.src = url;
        img.alt = 'Обложка трека';
        img.addEventListener('error', () => {
            playerCover.innerHTML = ICONS.note;
            playerAmbientBg.classList.remove('active');
        });
        playerCover.appendChild(img);
    }

    // Синхронизирует большой плеер с состоянием нижнего плеера
    function syncMainPlayerUI() {
        const state = player.getState();
        const track = state.track;

        if (track) {
            playerTitle.textContent = track.title || track.filename || 'Без названия';
            playerArtist.textContent = track.artist || 'Неизвестный исполнитель';
            playerAlbum.textContent = track.album || '';
            renderMainCover(track.cover);
        } else {
            playerTitle.textContent = 'Выберите трек';
            playerArtist.textContent = '—';
            playerAlbum.textContent = '';
            renderMainCover('');
        }

        playBtn.innerHTML = state.isPlaying ? ICONS.pause : ICONS.play;
        playerCover.classList.toggle('playing', state.isPlaying);

        shuffleBtn.classList.toggle('active', state.isShuffle);
        repeatBtn.classList.toggle('active', state.repeatMode !== 'none');
        repeatBtn.innerHTML = state.repeatMode === 'one' ? ICONS.repeatOne : ICONS.repeat;
        repeatBtn.title = state.repeatMode === 'one'
            ? 'Повтор одного трека'
            : (state.repeatMode === 'all' ? 'Повтор всей очереди' : 'Повтор выключен');

        volumeSlider.value = String(state.volume);
        const pct = Math.round(state.volume * 100);
        volumeSlider.style.background = `linear-gradient(to right, #a855f7 ${pct}%, rgba(255,255,255,0.14) ${pct}%)`;
        if (state.volume <= 0.01) volumeIconBtn.innerHTML = ICONS.volumeMute;
        else if (state.volume < 0.5) volumeIconBtn.innerHTML = ICONS.volumeLow;
        else volumeIconBtn.innerHTML = ICONS.volumeHigh;

        syncMainProgressUI();
        updateActiveTrackCard(track ? track.id : null, state.isPlaying);
    }

    function syncMainProgressUI() {
        if (isMainProgressDragging) return;
        const state = player.getState();
        currentTimeEl.textContent = player.formatTime(state.currentTime);
        totalTimeEl.textContent = player.formatTime(state.duration);
        const pct = state.duration > 0 ? Math.max(0, Math.min(100, (state.currentTime / state.duration) * 100)) : 0;
        progressFill.style.width = `${pct}%`;
    }

    function updateActiveTrackCard(activeId, isPlaying) {
        document.querySelectorAll('#tracksContainer .track-card[data-track-id]').forEach(card => {
            const isActive = Boolean(activeId && Number(card.getAttribute('data-track-id')) === Number(activeId));
            card.classList.toggle('active', isActive);
            const overlay = card.querySelector('.track-cover-overlay');
            if (overlay) {
                overlay.innerHTML = isActive && isPlaying
                    ? '<span class="amethyst-eq"><span></span><span></span><span></span></span>'
                    : ICONS.play;
            }
        });
    }

    function renderTabs() {
        const favCount = tracks.filter(t => t.is_favorite).length;
        document.getElementById('libraryTabs').innerHTML = `
            <button type="button" class="tab-pill ${activeTab === 'all' ? 'active' : ''}" data-tab="all">Все треки (${tracks.length})</button>
            <button type="button" class="tab-pill ${activeTab === 'favorites' ? 'active' : ''}" data-tab="favorites">${CARD_SVGS.heartFilled} Избранное (${favCount})</button>
        `;
    }

    async function loadLibrary() {
        try {
            const res = await fetch('/api/user-tracks');
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            tracks = await res.json();
            renderTabs();
            filterLibrary();
            player.syncTracks(filteredTracks.length ? filteredTracks : tracks);
        } catch (err) {
            console.error('Ошибка загрузки библиотеки:', err);
            tracksContainer.innerHTML = '<div class="empty-library"><span class="empty-icon">!</span><p>Ошибка загрузки библиотеки</p></div>';
        }
    }

    function filterLibrary() {
        const search = (document.getElementById('trackSearchInput').value || '').toLowerCase().trim();
        const sortMode = document.getElementById('sortSelect').value;

        let baseList = activeTab === 'favorites' ? tracks.filter(t => Boolean(t.is_favorite)) : tracks.slice();
        let list = baseList;
        if (search) {
            list = list.filter(t =>
                (t.title || '').toLowerCase().includes(search) ||
                (t.artist || '').toLowerCase().includes(search) ||
                (t.album || '').toLowerCase().includes(search)
            );
        }

        if (sortMode === 'title') list.sort((a, b) => (a.title || '').localeCompare(b.title || '', 'ru'));
        else if (sortMode === 'artist') list.sort((a, b) => (a.artist || '').localeCompare(b.artist || '', 'ru'));
        else if (sortMode === 'duration') list.sort((a, b) => (Number(b.duration) || 0) - (Number(a.duration) || 0));

        filteredTracks = list;
        const countEl = document.getElementById('libraryCount');
        if (countEl) countEl.textContent = `(${filteredTracks.length} из ${baseList.length})`;
        renderTracks();
    }

    function renderTracks() {
        if (!filteredTracks.length) {
            let emptyMsg = 'Ваша библиотека пуста. Загрузите музыку с компьютера.';
            if (activeTab === 'favorites') emptyMsg = 'В избранном пока нет треков. Нажмите сердечко на карточке.';
            else if (tracks.length > 0) emptyMsg = 'Ничего не найдено по вашему запросу.';

            tracksContainer.innerHTML = `
                <div class="empty-library">
                    <span class="empty-icon">${ICONS.note}</span>
                    <p>${emptyMsg}</p>
                </div>
            `;
            return;
        }

        const state = player.getState();
        const currentId = state.track ? Number(state.track.id) : null;

        tracksContainer.innerHTML = `<div class="tracks-grid">${filteredTracks.map(track => {
            const coverUrl = player.getCoverUrl(track.cover);
            const coverHtml = coverUrl ? `<img src="${escapeHtml(coverUrl)}" alt="Обложка" onerror="this.remove()">` : ICONS.note;
            const isCurrent = currentId !== null && currentId === Number(track.id);
            const overlay = isCurrent && state.isPlaying
                ? '<span class="amethyst-eq"><span></span><span></span><span></span></span>'
                : ICONS.play;
            const albumText = track.album && track.album !== 'Локальный файл'
                ? `<span style="color: var(--text-soft)">${escapeHtml(track.album)}</span> · `
                : '';
            const durationOrSize = track.duration
                ? player.formatTime(Number(track.duration))
                : (track.size ? formatSize(track.size) : '');

            return `
                <div class="track-card ${isCurrent ? 'active' : ''}" data-track-id="${Number(track.id)}">
                    <div class="track-cover">${coverHtml}<span class="track-cover-overlay">${overlay}</span></div>
                    <div class="track-info">
                        <div class="track-name">${escapeHtml(track.title || track.filename || 'Неизвестный трек')}</div>
                        <div class="track-artist">${escapeHtml(track.artist || 'Неизвестный исполнитель')}</div>
                        <div class="track-meta">${albumText}${escapeHtml(durationOrSize)}</div>
                    </div>
                    <div class="track-card-actions">
                        <button type="button" class="track-action-btn ${track.is_favorite ? 'fav-active' : ''}" data-action="favorite" data-id="${Number(track.id)}" title="${track.is_favorite ? 'Убрать из избранного' : 'В избранное'}" aria-label="Избранное">${track.is_favorite ? CARD_SVGS.heartFilled : CARD_SVGS.heartOutline}</button>
                        <button type="button" class="track-action-btn edit" data-action="edit" data-id="${Number(track.id)}" title="Редактировать теги" aria-label="Редактировать теги">${CARD_SVGS.edit}</button>
                        <button type="button" class="track-action-btn delete" data-action="delete" data-id="${Number(track.id)}" title="Удалить трек" aria-label="Удалить трек">${CARD_SVGS.trash}</button>
                    </div>
                </div>
            `;
        }).join('')}</div>`;
    }

    function isAudioFile(file) {
        const ext = (file.name || '').split('.').pop().toLowerCase();
        if (['mp3', 'wav', 'ogg', 'flac', 'aac', 'm4a', 'wma', 'opus', 'webm'].includes(ext)) return true;
        return Boolean(file.type && (file.type.startsWith('audio/') || file.type === 'application/ogg'));
    }

    // Отправляет выбранные аудиофайлы на сервер одним POST-запросом с FormData
    async function uploadFiles(files) {
        if (isUploading) return player.showToast('Дождитесь окончания текущей загрузки', 'info');

        const audioFiles = Array.from(files || []).filter(isAudioFile);
        if (!audioFiles.length) {
            return player.showToast('Не найдено аудиофайлов (MP3, WAV, OGG, FLAC, AAC, M4A, OPUS, WEBM, WMA)', 'error');
        }

        isUploading = true;
        document.getElementById('uploadFilesBtn').disabled = true;
        document.getElementById('uploadProgress').classList.add('active');
        document.getElementById('uploadProgressFill').style.width = '50%';
        document.getElementById('uploadProgressText').textContent = `Загрузка ${audioFiles.length} файл(ов)...`;

        try {
            const formData = new FormData();
            for (const file of audioFiles) formData.append('audio', file);

            const res = await fetch('/api/user-tracks', { method: 'POST', body: formData });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || `Ошибка сервера (${res.status})`);

            document.getElementById('uploadProgressFill').style.width = '100%';
            player.showToast(data.message || `Добавлено треков: ${audioFiles.length}`, 'success');
            await loadLibrary();
        } catch (err) {
            player.showToast(err.message || 'Не удалось загрузить файлы', 'error');
        } finally {
            isUploading = false;
            document.getElementById('uploadFilesBtn').disabled = false;
            document.getElementById('uploadProgress').classList.remove('active');
            document.getElementById('uploadProgressFill').style.width = '0%';
        }
    }

    async function toggleFavorite(id) {
        const track = tracks.find(t => Number(t.id) === Number(id));
        if (!track) return;
        const nextVal = !track.is_favorite;
        try {
            const res = await fetch(`/api/user-tracks/${id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ is_favorite: nextVal })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || 'Ошибка обновления');

            track.is_favorite = nextVal;
            renderTabs();
            filterLibrary();
            player.showToast(nextVal ? 'Добавлено в избранное' : 'Удалено из избранного', 'info');
        } catch (err) {
            player.showToast(err.message || 'Не удалось обновить избранное', 'error');
        }
    }

    async function deleteTrack(id) {
        try {
            const res = await fetch(`/api/user-tracks/${id}`, { method: 'DELETE' });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || 'Ошибка удаления');

            tracks = tracks.filter(t => Number(t.id) !== Number(id));
            renderTabs();
            filterLibrary();
            player.syncTracks(filteredTracks.length ? filteredTracks : tracks);
            player.showToast('Трек удалён', 'success');
        } catch (err) {
            player.showToast(err.message || 'Ошибка удаления трека', 'error');
        }
    }

    // Модальные окна (редактирование тегов и подтверждение очистки)
    function openEditModal(id) {
        const track = tracks.find(t => Number(t.id) === Number(id));
        if (!track) return;
        document.getElementById('editTrackId').value = String(track.id);
        document.getElementById('editTrackTitle').value = track.title || '';
        document.getElementById('editTrackArtist').value = track.artist && track.artist !== 'Неизвестный исполнитель' ? track.artist : '';
        document.getElementById('editTrackAlbum').value = track.album && track.album !== 'Локальный файл' ? track.album : '';
        document.getElementById('editTrackModal').classList.add('active');
        document.getElementById('editTrackTitle').focus();
    }

    function closeEditModal() {
        document.getElementById('editTrackModal').classList.remove('active');
    }

    function openClearModal() {
        if (!tracks.length) return player.showToast('Библиотека уже пуста', 'info');
        document.getElementById('confirmClearModal').classList.add('active');
    }

    function closeClearModal() {
        document.getElementById('confirmClearModal').classList.remove('active');
    }

    async function confirmClearAllTracks() {
        const confirmBtn = document.getElementById('confirmClearBtn');
        confirmBtn.disabled = true;
        try {
            const res = await fetch('/api/user-tracks', { method: 'DELETE' });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || 'Ошибка очистки');

            tracks = [];
            renderTabs();
            filterLibrary();
            player.syncTracks([]);
            closeClearModal();
            player.showToast('Библиотека очищена', 'success');
        } catch (err) {
            player.showToast(err.message || 'Ошибка очистки библиотеки', 'error');
        } finally {
            confirmBtn.disabled = false;
        }
    }

    function playRandomTrack() {
        const pool = filteredTracks.length ? filteredTracks : tracks;
        if (!pool.length) return player.showToast('Библиотека пуста', 'error');
        const current = player.getCurrentTrack();
        let idx = Math.floor(Math.random() * pool.length);
        if (pool.length > 1 && current && Number(pool[idx].id) === Number(current.id)) idx = (idx + 1) % pool.length;
        player.playTrack(pool[idx], pool);
    }

    function playRandomPlaylist() {
        const pool = filteredTracks.length ? filteredTracks : tracks;
        if (!pool.length) return player.showToast('Библиотека пуста', 'error');
        player.setShuffle(true);
        player.playTrack(pool[Math.floor(Math.random() * pool.length)], pool);
        player.showToast('Случайный микс запущен!', 'success');
    }

    // ==================== Обработчики событий ====================

    document.getElementById('uploadFilesBtn').addEventListener('click', () => document.getElementById('fileInput').click());
    document.getElementById('randomTrackBtn').addEventListener('click', playRandomTrack);
    document.getElementById('randomPlaylistBtn').addEventListener('click', playRandomPlaylist);
    document.getElementById('clearAllBtn').addEventListener('click', openClearModal);

    document.getElementById('libraryTabs').addEventListener('click', (e) => {
        const tabBtn = e.target.closest('.tab-pill[data-tab]');
        if (!tabBtn) return;
        activeTab = tabBtn.getAttribute('data-tab');
        renderTabs();
        filterLibrary();
    });

    document.getElementById('trackSearchInput').addEventListener('input', filterLibrary);
    document.getElementById('sortSelect').addEventListener('change', () => {
        filterLibrary();
        player.setQueue(filteredTracks);
    });

    tracksContainer.addEventListener('click', (e) => {
        const actionBtn = e.target.closest('.track-action-btn[data-action]');
        if (actionBtn) {
            e.stopPropagation();
            const action = actionBtn.getAttribute('data-action');
            const id = Number(actionBtn.getAttribute('data-id'));
            if (action === 'favorite') toggleFavorite(id);
            else if (action === 'edit') openEditModal(id);
            else if (action === 'delete') deleteTrack(id);
            return;
        }
        const card = e.target.closest('.track-card[data-track-id]');
        if (!card) return;
        const id = Number(card.getAttribute('data-track-id'));
        const track = filteredTracks.find(t => Number(t.id) === id) || tracks.find(t => Number(t.id) === id);
        if (!track) return;

        const current = player.getCurrentTrack();
        if (current && Number(current.id) === id) player.togglePlay();
        else player.playTrack(track, filteredTracks.length ? filteredTracks : tracks);
    });

    // Кнопки управления большим плеером
    playBtn.addEventListener('click', () => { playBtn.blur(); player.togglePlay(); });
    prevBtn.addEventListener('click', () => { prevBtn.blur(); player.prev(); });
    nextBtn.addEventListener('click', () => { nextBtn.blur(); player.next(); });
    shuffleBtn.addEventListener('click', () => {
        shuffleBtn.blur();
        const enabled = player.toggleShuffle();
        player.showToast(enabled ? 'Режим перемешивания включён' : 'Режим перемешивания выключен', 'info');
    });
    repeatBtn.addEventListener('click', () => {
        repeatBtn.blur();
        const mode = player.cycleRepeat();
        const msg = mode === 'one' ? 'Повтор одного трека' : (mode === 'all' ? 'Повтор всей очереди' : 'Повтор выключен');
        player.showToast(msg, 'info');
    });
    volumeIconBtn.addEventListener('click', () => { volumeIconBtn.blur(); player.toggleMute(); });
    volumeSlider.addEventListener('input', (e) => player.setVolume(parseFloat(e.target.value)));

    // Перемотка кликом или перетаскиванием по большой полосе прогресса
    function calcMainRatio(e) {
        const rect = progressBar.getBoundingClientRect();
        return rect.width ? Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)) : 0;
    }

    progressBar.addEventListener('mousedown', (e) => {
        const state = player.getState();
        if (!state.track) return;
        isMainProgressDragging = true;
        progressBar.classList.add('dragging');
        const ratio = calcMainRatio(e);
        progressFill.style.width = `${ratio * 100}%`;
        if (state.duration > 0) currentTimeEl.textContent = player.formatTime(ratio * state.duration);
    });

    window.addEventListener('mousemove', (e) => {
        if (!isMainProgressDragging) return;
        const state = player.getState();
        const ratio = calcMainRatio(e);
        progressFill.style.width = `${ratio * 100}%`;
        if (state.duration > 0) currentTimeEl.textContent = player.formatTime(ratio * state.duration);
    });

    window.addEventListener('mouseup', (e) => {
        if (!isMainProgressDragging) return;
        isMainProgressDragging = false;
        progressBar.classList.remove('dragging');
        player.seek(calcMainRatio(e));
    });

    // Форма редактирования тегов трека
    document.getElementById('closeEditModalBtn').addEventListener('click', closeEditModal);
    document.getElementById('cancelEditBtn').addEventListener('click', closeEditModal);
    document.getElementById('editTrackModal').addEventListener('click', (e) => {
        if (e.target === e.currentTarget) closeEditModal();
    });

    document.getElementById('editTrackForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = Number(document.getElementById('editTrackId').value);
        const title = document.getElementById('editTrackTitle').value.trim();
        const artist = document.getElementById('editTrackArtist').value.trim();
        const album = document.getElementById('editTrackAlbum').value.trim();
        if (!title) return player.showToast('Введите название трека', 'error');

        const saveBtn = document.getElementById('saveEditBtn');
        saveBtn.disabled = true;
        try {
            const res = await fetch(`/api/user-tracks/${id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title, artist, album })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || 'Ошибка сохранения');

            const idx = tracks.findIndex(t => Number(t.id) === id);
            if (idx !== -1 && data.track) tracks[idx] = data.track;
            filterLibrary();
            player.syncTracks(filteredTracks.length ? filteredTracks : tracks);
            closeEditModal();
            player.showToast('Теги трека обновлены', 'success');
        } catch (err) {
            player.showToast(err.message || 'Не удалось сохранить изменения', 'error');
        } finally {
            saveBtn.disabled = false;
        }
    });

    // Модальное окно очистки всей медиатеки
    document.getElementById('closeClearModalBtn').addEventListener('click', closeClearModal);
    document.getElementById('cancelClearBtn').addEventListener('click', closeClearModal);
    document.getElementById('confirmClearBtn').addEventListener('click', confirmClearAllTracks);
    document.getElementById('confirmClearModal').addEventListener('click', (e) => {
        if (e.target === e.currentTarget) closeClearModal();
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeEditModal();
            closeClearModal();
        }
    });

    // Выбор файлов кнопкой и перетаскивание на страницу (Drag & Drop)
    document.getElementById('fileInput').addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            uploadFiles(e.target.files);
            e.target.value = '';
        }
    });

    dropZone.addEventListener('click', () => document.getElementById('fileInput').click());
    dropZone.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            document.getElementById('fileInput').click();
        }
    });

    document.body.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('drag-over');
    });
    document.body.addEventListener('dragleave', (e) => {
        if (!e.relatedTarget || !document.body.contains(e.relatedTarget)) dropZone.classList.remove('drag-over');
    });
    document.body.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('drag-over');
        if (e.dataTransfer && e.dataTransfer.files.length > 0) uploadFiles(e.dataTransfer.files);
    });

    window.addEventListener('amethyst:statechange', syncMainPlayerUI);
    window.addEventListener('amethyst:timeupdate', syncMainProgressUI);

    syncMainPlayerUI();
    loadLibrary();
})();
