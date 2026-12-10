/**
 * Логика главной страницы (index.html):
 * загружает статистику, витрину артистов и 4 недавних трека с сервера,
 * а также позволяет включать недавние треки прямо с главной.
 */
(function () {
    const player = window.AmethystPlayer;
    const escapeHtml = player.escapeHtml;

    const GENRE_LABELS = {
        'emo rap': 'Эмо-рэп',
        rap: 'Рэп',
        hiphop: 'Хип-хоп',
        'hip-hop': 'Хип-хоп',
        rock: 'Рок',
        pop: 'Поп',
        electronic: 'Электроника'
    };

    let recentTracksList = [];

    // Плавно «накручивает» число статистики от 0 до целевого значения за 0.65 сек
    function animateNumber(elId, target) {
        const el = document.getElementById(elId);
        if (!el) return;
        const endVal = Math.max(0, Number(target) || 0);
        if (endVal === 0) {
            el.textContent = '0';
            return;
        }
        const duration = 650;
        const start = performance.now();
        function tick(now) {
            const progress = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - progress, 3);
            el.textContent = String(Math.round(endVal * eased));
            if (progress < 1) requestAnimationFrame(tick);
            else el.textContent = String(endVal);
        }
        requestAnimationFrame(tick);
    }

    // Подсвечивает активный трек и меняет кнопку Play на анимацию эквалайзера
    function updateRecentActiveCard() {
        const state = player.getState();
        const curId = state.track ? Number(state.track.id) : null;
        const playSvg = player.icons.play;

        document.querySelectorAll('#recentTracksGrid .recent-track-card[data-track-id]').forEach(card => {
            const isActive = curId !== null && Number(card.getAttribute('data-track-id')) === curId;
            card.classList.toggle('active', isActive);
            const overlay = card.querySelector('.recent-track-play-overlay');
            if (overlay) {
                overlay.innerHTML = isActive && state.isPlaying
                    ? '<span class="amethyst-eq"><span></span><span></span><span></span></span>'
                    : playSvg;
            }
        });
    }

    // Параллельно забирает статистику, артистов и недавние пользовательские треки
    async function loadHomeData() {
        const noteSvg = player.icons.note;
        const playSvg = player.icons.play;
        const arrowSvg = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>';

        try {
            const [statsRes, artistsRes, tracksRes] = await Promise.all([
                fetch('/api/stats'),
                fetch('/api/artists'),
                fetch('/api/user-tracks')
            ]);

            if (statsRes.ok) {
                const stats = await statsRes.json();
                animateNumber('statArtists', stats.artists);
                animateNumber('statAlbums', stats.albums);
                animateNumber('statTracks', stats.tracks);
                animateNumber('statUserTracks', stats.userTracks);
            }

            if (artistsRes.ok) {
                const artists = await artistsRes.json();
                if (Array.isArray(artists) && artists.length > 0) {
                    const sec = document.getElementById('featuredArtistsSection');
                    const grid = document.getElementById('homeArtistsGrid');
                    sec.style.display = 'block';
                    grid.innerHTML = artists.slice(0, 6).map(a => {
                        const coverUrl = player.getCoverUrl(a.image);
                        const genreRaw = (a.genre || '').toLowerCase();
                        const genreText = GENRE_LABELS[genreRaw] || a.genre || 'Артист';
                        return `
                            <a class="home-artist-card" href="artists.html?artist=${Number(a.id)}">
                                ${coverUrl ? `<img src="${escapeHtml(coverUrl)}" alt="${escapeHtml(a.name)}" loading="lazy">` : ''}
                                <span class="home-artist-arrow" aria-hidden="true">${arrowSvg}</span>
                                <div class="home-artist-overlay">
                                    <span class="home-artist-badge">${escapeHtml(genreText)}</span>
                                    <h3>${escapeHtml(a.name)}</h3>
                                    <div class="home-artist-meta">${Number(a.albumCount) || 0} альб. · ${Number(a.trackCount) || 0} треков</div>
                                </div>
                            </a>
                        `;
                    }).join('');
                }
            }

            if (tracksRes.ok) {
                const userTracks = await tracksRes.json();
                if (Array.isArray(userTracks) && userTracks.length > 0) {
                    recentTracksList = userTracks.slice(0, 4);
                    const sec = document.getElementById('recentTracksSection');
                    const grid = document.getElementById('recentTracksGrid');
                    sec.style.display = 'block';
                    grid.innerHTML = recentTracksList.map(t => {
                        const coverUrl = player.getCoverUrl(t.cover);
                        return `
                            <div class="recent-track-card" data-track-id="${Number(t.id)}" tabindex="0" role="button">
                                <div class="recent-track-cover">
                                    ${coverUrl ? `<img src="${escapeHtml(coverUrl)}" alt="Обложка" onerror="this.remove()">` : noteSvg}
                                    <span class="recent-track-play-overlay">${playSvg}</span>
                                </div>
                                <div class="recent-track-info">
                                    <div class="recent-track-title">${escapeHtml(t.title || t.filename)}</div>
                                    <div class="recent-track-artist">${escapeHtml(t.artist || 'Неизвестный исполнитель')}</div>
                                </div>
                            </div>
                        `;
                    }).join('');
                    updateRecentActiveCard();
                }
            }
        } catch (err) {
            console.error('Ошибка загрузки главной страницы:', err);
        }
    }

    // Запуск или пауза недавнего трека по клику или клавише Enter
    const recentGrid = document.getElementById('recentTracksGrid');
    recentGrid.addEventListener('click', (e) => {
        const card = e.target.closest('.recent-track-card[data-track-id]');
        if (!card) return;
        const id = Number(card.getAttribute('data-track-id'));
        const track = recentTracksList.find(t => Number(t.id) === id);
        if (!track) return;

        const cur = player.getCurrentTrack();
        if (cur && Number(cur.id) === id) player.togglePlay();
        else player.playTrack(track, recentTracksList);
    });

    recentGrid.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            const card = e.target.closest('.recent-track-card[data-track-id]');
            if (card) card.click();
        }
    });

    window.addEventListener('amethyst:statechange', updateRecentActiveCard);
    loadHomeData();
})();
