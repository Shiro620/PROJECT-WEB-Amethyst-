/**
 * Логика страницы каталога исполнителей (artists.html):
 * загрузка списка артистов, поиск и фильтры, карточка артиста (?artist=ID)
 * и модальное окно альбома (воспроизведение треков, загруженных в личную медиатеку).
 */
(function () {
    const player = window.AmethystPlayer;
    const escapeHtml = player.escapeHtml;

    const genreNames = {
        'emo rap': 'Эмо-рэп',
        rap: 'Рэп',
        jazz: 'Джаз',
        hiphop: 'Хип-хоп',
        'hip-hop': 'Хип-хоп',
        classical: 'Классика',
        rock: 'Рок',
        pop: 'Поп',
        electronic: 'Электроника'
    };

    const eraNames = {
        modern: 'Современные',
        '90s': '90-е',
        '80s': '80-е',
        legend: 'Легенды'
    };

    const MIC_ICON = '<svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/></svg>';
    const DISC_ICON = '<svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/></svg>';
    const PLAY_SM_ICON = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style="margin-left:1px"><path d="M8 5.14v14l11-7-11-7z"/></svg>';

    // Если картинка не загрузилась, меняем её на аккуратную заглушку (микрофон или пластинка)
    window.handleImgFallback = function (img, cls, kind) {
        const el = document.createElement('div');
        el.className = cls;
        el.innerHTML = kind === 'mic' ? MIC_ICON : DISC_ICON;
        img.replaceWith(el);
    };

    let allArtists = [];
    let currentAlbumTracks = []; // Массив соответствий для треков в открытой модалке (null, если трек не загружен)
    let currentPlayableQueue = [];
    let activeModalToken = 0;    // Счётчик открытий окна: отбрасывает запоздавшие ответы сервера

    function normalizeForMatch(str) {
        if (typeof str !== 'string') return '';
        return str
            .toLowerCase()
            .replace(/ё/g, 'е')
            .replace(/\[[^\]]*\]|\([^)]*\)/g, '')
            .replace(/[^a-zа-я0-9]/gi, '');
    }

    function pluralRu(n, one, few, many) {
        const abs = Math.abs(Number(n) || 0) % 100;
        const mod10 = abs % 10;
        if (abs > 10 && abs < 20) return many;
        if (mod10 > 1 && mod10 < 5) return few;
        if (mod10 === 1) return one;
        return many;
    }

    function populateFilterOptions(artists) {
        const genreSelect = document.getElementById('genreFilter');
        const eraSelect = document.getElementById('eraFilter');

        const genres = Array.from(new Set(artists.map(a => (a.genre || '').toLowerCase().trim()).filter(Boolean)));
        genreSelect.innerHTML = '<option value="">Все жанры</option>' +
            genres.map(g => `<option value="${escapeHtml(g)}">${escapeHtml(genreNames[g] || g)}</option>`).join('');

        const eras = Array.from(new Set(artists.map(a => (a.era || '').toLowerCase().trim()).filter(Boolean)));
        eraSelect.innerHTML = '<option value="">Все эпохи</option>' +
            eras.map(e => `<option value="${escapeHtml(e)}">${escapeHtml(eraNames[e] || e)}</option>`).join('');
    }

    async function loadArtists() {
        const grid = document.getElementById('artistsGrid');
        try {
            const response = await fetch('/api/artists');
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            allArtists = await response.json();
            populateFilterOptions(allArtists);
            renderArtists(allArtists);

            // Если в адресе есть ?artist=ID (например, переход с главной) — сразу открываем карточку
            const artistParam = Number(new URLSearchParams(window.location.search).get('artist'));
            if (Number.isInteger(artistParam) && artistParam > 0) {
                showArtistDetail(artistParam, false);
            }
        } catch (err) {
            console.error('Ошибка загрузки исполнителей:', err);
            grid.innerHTML = '<div class="empty-state" style="grid-column: 1 / -1;"><span class="empty-icon">!</span><p>Ошибка загрузки исполнителей</p></div>';
        }
    }

    function resetFilters() {
        document.getElementById('searchInput').value = '';
        document.getElementById('genreFilter').value = '';
        document.getElementById('eraFilter').value = '';
        filterArtists();
    }

    function renderArtists(artists) {
        const grid = document.getElementById('artistsGrid');
        const summaryPill = document.getElementById('catalogSummaryPill');
        if (summaryPill && allArtists.length > 0) {
            const totalAlbums = allArtists.reduce((s, a) => s + (Number(a.albumCount) || 0), 0);
            const totalTracks = allArtists.reduce((s, a) => s + (Number(a.trackCount) || 0), 0);
            summaryPill.textContent = `${allArtists.length} ${pluralRu(allArtists.length, 'артист', 'артиста', 'артистов')} · ${totalAlbums} альб. · ${totalTracks} ${pluralRu(totalTracks, 'трек', 'трека', 'треков')}`;
            summaryPill.style.display = 'inline-flex';
        }

        if (!artists || artists.length === 0) {
            const hasFilter = Boolean(
                document.getElementById('searchInput').value.trim() ||
                document.getElementById('genreFilter').value ||
                document.getElementById('eraFilter').value
            );
            grid.innerHTML = `
                <div class="empty-state" style="grid-column: 1 / -1;">
                    <span class="empty-icon">${MIC_ICON}</span>
                    <p>Исполнители не найдены</p>
                    ${hasFilter ? '<button type="button" class="btn btn-secondary" id="resetFiltersBtn">Сбросить фильтры</button>' : ''}
                </div>
            `;
            return;
        }

        grid.innerHTML = artists.map(artist => {
            const genreKey = (artist.genre || '').toLowerCase();
            const genreDisplay = genreNames[genreKey] || artist.genre || '';
            const imageUrl = player.getCoverUrl(artist.image);
            const albumCount = Number(artist.albumCount) || 0;
            const trackCount = Number(artist.trackCount) || 0;
            const metaParts = [artist.country, `${albumCount} альб.`, trackCount ? `${trackCount} треков` : ''].filter(Boolean);

            return `
                <div class="artist-card" data-artist-id="${Number(artist.id)}" tabindex="0" role="button">
                    <div class="artist-card-media">
                        ${imageUrl
                            ? `<img class="artist-card-image" src="${escapeHtml(imageUrl)}" alt="${escapeHtml(artist.name)}" onerror="handleImgFallback(this, 'artist-card-image-placeholder', 'mic')">`
                            : `<div class="artist-card-image-placeholder">${MIC_ICON}</div>`
                        }
                        ${genreDisplay ? `<span class="artist-genre-chip">${escapeHtml(genreDisplay)}</span>` : ''}
                    </div>
                    <div class="artist-card-body">
                        <h3>${escapeHtml(artist.name)}</h3>
                        <div class="artist-meta">${escapeHtml(metaParts.join(' · '))}</div>
                    </div>
                </div>
            `;
        }).join('');
    }

    function filterArtists() {
        const search = document.getElementById('searchInput').value.toLowerCase().trim();
        const genre = document.getElementById('genreFilter').value.toLowerCase();
        const era = document.getElementById('eraFilter').value.toLowerCase();

        let filtered = allArtists.slice();
        if (search) {
            filtered = filtered.filter(a => {
                const genreText = (genreNames[(a.genre || '').toLowerCase()] || a.genre || '').toLowerCase();
                return (a.name || '').toLowerCase().includes(search) ||
                    (a.country || '').toLowerCase().includes(search) ||
                    (a.bio || '').toLowerCase().includes(search) ||
                    genreText.includes(search);
            });
        }
        if (genre) filtered = filtered.filter(a => (a.genre || '').toLowerCase() === genre);
        if (era) filtered = filtered.filter(a => (a.era || '').toLowerCase() === era);

        renderArtists(filtered);
    }

    // Открывает детальную карточку артиста и дописывает ?artist=ID в URL (для кнопки «Назад»)
    async function showArtistDetail(id, pushHistory = true) {
        const listView = document.getElementById('artistsListView');
        const detailView = document.getElementById('artistDetailView');
        const detailContent = document.getElementById('artistDetailContent');
        const filtersEl = document.querySelector('.filters');

        if (pushHistory) {
            const url = new URL(window.location.href);
            url.searchParams.set('artist', String(id));
            history.pushState({ artistId: id }, '', url.toString());
        }

        detailContent.innerHTML = '<div class="loading-text">Загрузка...</div>';
        listView.style.display = 'none';
        filtersEl.style.display = 'none';
        detailView.classList.add('active');
        window.scrollTo({ top: 0, behavior: 'smooth' });

        try {
            const response = await fetch(`/api/artists/${id}`);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const artist = await response.json();

            const genreKey = (artist.genre || '').toLowerCase();
            const genreDisplay = genreNames[genreKey] || artist.genre || '';
            const imageUrl = player.getCoverUrl(artist.image);

            detailContent.innerHTML = `
                <div class="artist-hero">
                    ${imageUrl ? `<div class="artist-hero-bg" style="background-image: url('${escapeHtml(imageUrl)}')"></div>` : ''}
                    <div class="artist-detail-header">
                        ${imageUrl
                            ? `<img class="artist-detail-photo" src="${escapeHtml(imageUrl)}" alt="${escapeHtml(artist.name)}" onerror="handleImgFallback(this, 'artist-detail-photo-placeholder', 'mic')">`
                            : `<div class="artist-detail-photo-placeholder">${MIC_ICON}</div>`
                        }
                        <div class="artist-detail-info">
                            <h2>${escapeHtml(artist.name)}</h2>
                            <div class="artist-detail-meta">
                                ${genreDisplay ? `<span class="meta-tag">${escapeHtml(genreDisplay)}</span>` : ''}
                                ${artist.country ? `<span class="meta-tag">${escapeHtml(artist.country)}</span>` : ''}
                                ${artist.yearsActive ? `<span class="meta-tag">${escapeHtml(artist.yearsActive)}</span>` : ''}
                            </div>
                            <p class="artist-detail-bio">${escapeHtml(artist.bio || 'Биография отсутствует.')}</p>
                        </div>
                    </div>
                </div>

                ${artist.albums && artist.albums.length > 0 ? `
                    <h3 class="discography-title">Дискография</h3>
                    <div class="albums-grid">
                        ${artist.albums.map(album => {
                            const albumImage = player.getCoverUrl(album.cover);
                            return `
                                <div class="album-card" data-album-id="${Number(album.id)}" tabindex="0" role="button">
                                    <div class="album-cover-wrap">
                                        ${albumImage
                                            ? `<img class="album-card-image" src="${escapeHtml(albumImage)}" alt="${escapeHtml(album.title)}" onerror="handleImgFallback(this, 'album-card-image-placeholder', 'disc')">`
                                            : `<div class="album-card-image-placeholder">${DISC_ICON}</div>`
                                        }
                                        <span class="album-play-fab" aria-hidden="true">${PLAY_SM_ICON}</span>
                                    </div>
                                    <div class="album-card-body">
                                        <h4>${escapeHtml(album.title)}</h4>
                                        <div class="album-meta-row">
                                            <span>${album.year || ''}</span>
                                            ${album.trackCount ? `<span>${album.trackCount} треков</span>` : ''}
                                        </div>
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                ` : '<p style="color: var(--text-muted); text-align: center; padding: 20px;">Альбомы не найдены</p>'}
            `;
        } catch (err) {
            console.error('Ошибка загрузки деталей:', err);
            detailContent.innerHTML = '<div class="empty-state"><span class="empty-icon">!</span><p>Не удалось загрузить данные исполнителя</p></div>';
        }
    }

    function showArtistsList(pushHistory = true) {
        if (pushHistory) {
            const url = new URL(window.location.href);
            url.searchParams.delete('artist');
            history.pushState({}, '', url.toString());
        }
        document.getElementById('artistsListView').style.display = 'block';
        document.querySelector('.filters').style.display = 'flex';
        document.getElementById('artistDetailView').classList.remove('active');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Ищет среди загруженных треков пользователя песню из этого альбома
    function findMatchingUserTrack(albumTrackTitle, artistName, userTracks) {
        const cleanTarget = normalizeForMatch(albumTrackTitle);
        if (!cleanTarget || !Array.isArray(userTracks)) return null;
        const normTargetArtist = normalizeForMatch(artistName || '');

        for (const t of userTracks) {
            const cleanT = normalizeForMatch(t.title || t.original_name || '');
            if (!cleanT) continue;

            const normUserArtist = normalizeForMatch(t.artist || '');
            const hasKnownArtist = normUserArtist && normUserArtist !== normalizeForMatch('Неизвестный исполнитель');
            if (hasKnownArtist && normTargetArtist) {
                const sameArtist = normUserArtist === normTargetArtist ||
                    (normUserArtist.length >= 3 && normTargetArtist.length >= 3 &&
                        (normUserArtist.includes(normTargetArtist) || normTargetArtist.includes(normUserArtist)));
                if (!sameArtist) continue;
            }
            if (cleanT === cleanTarget) return t;
        }
        return null;
    }

    // Подсвечивает играющий трек в открытом модальном окне альбома
    function highlightModalPlayingTrack() {
        const state = player.getState();
        const curId = state.track ? Number(state.track.id) : null;

        document.querySelectorAll('#albumModalContent .tracklist li[data-track-idx]').forEach(li => {
            const idx = Number(li.getAttribute('data-track-idx'));
            const userTrack = currentAlbumTracks[idx];
            const rawNum = li.getAttribute('data-track-num') || String(idx + 1);
            const isCurrent = Boolean(userTrack && curId !== null && Number(userTrack.id) === curId);

            li.classList.toggle('playing', isCurrent);
            const numEl = li.querySelector('.track-num-text');
            if (numEl) {
                numEl.innerHTML = isCurrent && state.isPlaying
                    ? '<span class="amethyst-eq"><span></span><span></span><span></span></span>'
                    : escapeHtml(rawNum);
            }
        });
    }

    // Открывает модальное окно альбома и показывает, какие треки уже есть в медиатеке
    async function showAlbumModal(albumId) {
        const modal = document.getElementById('albumModal');
        const content = document.getElementById('albumModalContent');
        const myToken = ++activeModalToken;

        content.innerHTML = '<div class="loading-text">Загрузка альбома...</div>';
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';

        try {
            const [albumRes, tracksRes] = await Promise.all([
                fetch(`/api/albums/${albumId}`),
                fetch('/api/user-tracks').catch(() => null)
            ]);
            if (myToken !== activeModalToken) return;
            if (!albumRes.ok) throw new Error(`HTTP ${albumRes.status}`);

            const album = await albumRes.json();
            const userTracks = tracksRes && tracksRes.ok ? await tracksRes.json() : [];
            const albumImage = player.getCoverUrl(album.cover);

            currentAlbumTracks = (album.tracks || []).map(tr =>
                findMatchingUserTrack(tr.title, album.artist_name, userTracks)
            );
            currentPlayableQueue = currentAlbumTracks.filter(Boolean);

            content.innerHTML = `
                <div class="modal-header-wrap">
                    ${albumImage ? `<div class="modal-header-bg" style="background-image: url('${escapeHtml(albumImage)}')"></div>` : ''}
                    <div class="modal-header">
                        ${albumImage
                            ? `<img class="modal-cover" src="${escapeHtml(albumImage)}" alt="${escapeHtml(album.title)}" onerror="handleImgFallback(this, 'modal-cover-placeholder', 'disc')">`
                            : `<div class="modal-cover-placeholder">${DISC_ICON}</div>`
                        }
                        <div class="modal-info">
                            ${album.artist_name ? `<div class="album-modal-artist">${escapeHtml(album.artist_name)}</div>` : ''}
                            <h2 id="albumModalTitle">${escapeHtml(album.title)}</h2>
                            <div class="album-modal-meta-line">
                                ${album.year ? `<span>${album.year}</span>` : ''}
                                ${album.tracks ? `<span>${album.tracks.length} треков</span>` : ''}
                                ${album.rating ? `<span class="album-rating-pill">★ ${escapeHtml(album.rating)}</span>` : ''}
                            </div>
                            ${currentPlayableQueue.length > 0
                                ? `<div class="album-modal-actions"><button type="button" class="btn btn-primary" id="playAlbumBtn">${PLAY_SM_ICON} Слушать доступные (${currentPlayableQueue.length})</button></div>`
                                : ''
                            }
                        </div>
                    </div>
                </div>
                <div class="modal-body">
                    ${album.history ? `<h3>О релизе</h3><p class="album-history">${escapeHtml(album.history)}</p>` : ''}
                    ${album.tracks && album.tracks.length > 0 ? `
                        <h3>Треклист</h3>
                        <ul class="tracklist">
                            ${album.tracks.map((track, idx) => {
                                const isLocal = Boolean(currentAlbumTracks[idx]);
                                const num = Number(track.number) || (idx + 1);
                                return `
                                    <li data-track-idx="${idx}" data-track-num="${num}">
                                        <span class="track-num-col">
                                            <span class="track-num-text">${num}</span>
                                            <span class="track-hover-play">${PLAY_SM_ICON}</span>
                                        </span>
                                        <span class="track-title">${escapeHtml(track.title)}</span>
                                        <span class="track-badge ${isLocal ? 'in-lib' : 'missing'}">${isLocal ? 'В медиатеке' : 'Не загружен'}</span>
                                        <span class="track-duration">${escapeHtml(track.duration || '')}</span>
                                    </li>
                                `;
                            }).join('')}
                        </ul>
                    ` : '<p style="color: var(--text-muted);">Треклист недоступен</p>'}
                </div>
            `;

            highlightModalPlayingTrack();
        } catch (err) {
            console.error('Ошибка загрузки альбома:', err);
            content.innerHTML = '<div class="empty-state" style="padding: 40px;"><span class="empty-icon">!</span><p>Ошибка загрузки данных альбома</p></div>';
        }
    }

    function closeAlbumModal() {
        const modal = document.getElementById('albumModal');
        if (!modal.classList.contains('active')) return;
        activeModalToken++;
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }

    // ==================== Обработчики событий ====================

    document.getElementById('searchInput').addEventListener('input', filterArtists);
    document.getElementById('genreFilter').addEventListener('change', filterArtists);
    document.getElementById('eraFilter').addEventListener('change', filterArtists);
    document.getElementById('backToListBtn').addEventListener('click', () => showArtistsList(true));
    document.getElementById('closeModalBtn').addEventListener('click', closeAlbumModal);

    document.getElementById('albumModal').addEventListener('click', (e) => {
        if (e.target === e.currentTarget) closeAlbumModal();
    });

    const artistsGrid = document.getElementById('artistsGrid');
    artistsGrid.addEventListener('click', (e) => {
        if (e.target.closest('#resetFiltersBtn')) return resetFilters();
        const card = e.target.closest('.artist-card[data-artist-id]');
        if (card) showArtistDetail(Number(card.getAttribute('data-artist-id')));
    });
    artistsGrid.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            const card = e.target.closest('.artist-card[data-artist-id]');
            if (card) showArtistDetail(Number(card.getAttribute('data-artist-id')));
        }
    });

    const detailEl = document.getElementById('artistDetailContent');
    detailEl.addEventListener('click', (e) => {
        const card = e.target.closest('.album-card[data-album-id]');
        if (card) showAlbumModal(Number(card.getAttribute('data-album-id')));
    });
    detailEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            const card = e.target.closest('.album-card[data-album-id]');
            if (card) showAlbumModal(Number(card.getAttribute('data-album-id')));
        }
    });

    document.getElementById('albumModalContent').addEventListener('click', (e) => {
        if (e.target.closest('#playAlbumBtn') && currentPlayableQueue.length > 0) {
            player.playTrack(currentPlayableQueue[0], currentPlayableQueue);
            return;
        }
        const trackLi = e.target.closest('.tracklist li[data-track-idx]');
        if (!trackLi) return;
        const userTrack = currentAlbumTracks[Number(trackLi.getAttribute('data-track-idx'))];
        if (!userTrack) {
            player.showToast('Трек не загружен — добавьте файл в разделе «Моя музыка»', 'info');
            return;
        }
        const current = player.getCurrentTrack();
        if (current && Number(current.id) === Number(userTrack.id)) player.togglePlay();
        else player.playTrack(userTrack, currentPlayableQueue);
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeAlbumModal();
    });

    window.addEventListener('popstate', () => {
        const artistParam = Number(new URLSearchParams(window.location.search).get('artist'));
        if (Number.isInteger(artistParam) && artistParam > 0) showArtistDetail(artistParam, false);
        else showArtistsList(false);
    });

    window.addEventListener('amethyst:statechange', highlightModalPlayingTrack);
    loadArtists();
})();
