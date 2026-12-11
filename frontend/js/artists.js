/**
 * Логика страницы каталога исполнителей (artists.html):
 * загрузка списка артистов, поиск и фильтры, карточка артиста (?artist=ID)
 * и модальное окно альбома (воспроизведение треков, загруженных в личную медиатеку).
 */
(function () { // Замыкание, чтобы не засорять глобальную область видимости
    const player = window.AmethystPlayer; // Ссылка на общий нижний плеер
    const escapeHtml = player.escapeHtml; // Экранирование спецсимволов для безопасного HTML

    const genreNames = { // Словарь перевода жанров на русский для фильтров и бейджей
        'emo rap': 'Эмо-рэп', // Эмо-рэп
        rap: 'Рэп', // Рэп
        jazz: 'Джаз', // Джаз
        hiphop: 'Хип-хоп', // Хип-хоп
        'hip-hop': 'Хип-хоп', // Хип-хоп с дефисом
        classical: 'Классика', // Классика
        rock: 'Рок', // Рок
        pop: 'Поп', // Поп
        electronic: 'Электроника' // Электроника
    }; // Конец словаря жанров

    const eraNames = { // Словарь перевода эпох на русский
        modern: 'Современные', // Современные артисты
        '90s': '90-е', // Девяностые
        '80s': '80-е', // Восьмидесятые
        legend: 'Легенды' // Классики / легенды
    }; // Конец словаря эпох

    const MIC_ICON = '<svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/></svg>'; // Заглушка-микрофон для фото артиста
    const DISC_ICON = '<svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/></svg>'; // Заглушка-пластинка для обложки альбома
    const PLAY_SM_ICON = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style="margin-left:1px"><path d="M8 5.14v14l11-7-11-7z"/></svg>'; // Маленькая иконка Play

    // Если картинка не загрузилась, меняем её на аккуратную заглушку (микрофон или пластинка)
    window.handleImgFallback = function (img, cls, kind) { // Вызывается из атрибута onerror у <img>
        const el = document.createElement('div'); // Создаём div-заглушку
        el.className = cls; // Задаём нужный CSS-класс размера
        el.innerHTML = kind === 'mic' ? MIC_ICON : DISC_ICON; // Вставляем иконку микрофона или диска
        img.replaceWith(el); // Заменяем битую картинку на заглушку
    }; // Конец handleImgFallback

    let allArtists = []; // Полный список исполнителей, полученный с сервера
    let currentAlbumTracks = []; // Массив соответствий для треков в открытой модалке (null, если трек не загружен)
    let currentPlayableQueue = []; // Только те треки альбома, которые реально есть в медиатеке (для очереди плеера)
    let activeModalToken = 0; // Счётчик открытий окна: отбрасывает запоздавшие ответы сервера

    // Приводит название к единому виду (без регистра, скобок и знаков препинания) для точного сравнения треков
    function normalizeForMatch(str) { // Очищает строку перед сопоставлением названий
        if (typeof str !== 'string') return ''; // Если не строка — возвращаем пустоту
        return str // Берём исходную строку
            .toLowerCase() // Переводим в нижний регистр
            .replace(/ё/g, 'е') // Заменяем «ё» на «е»
            .replace(/\[[^\]]*\]|\([^)]*\)/g, '') // Убираем приписки в скобках вроде (feat. ...) или [Remaster]
            .replace(/[^a-zа-я0-9]/gi, ''); // Оставляем только буквы и цифры
    } // Конец normalizeForMatch

    // Подбирает правильное окончание русского слова после числа (1 трек, 2 трека, 5 треков)
    function pluralRu(n, one, few, many) { // Склонение числительных
        const abs = Math.abs(Number(n) || 0) % 100; // Берём последние две цифры числа
        const mod10 = abs % 10; // Берём последнюю цифру
        if (abs > 10 && abs < 20) return many; // 11–19 всегда во множественном числе («треков»)
        if (mod10 > 1 && mod10 < 5) return few; // 2–4 («трека»)
        if (mod10 === 1) return one; // 1 («трек»)
        return many; // Остальные случаи («треков»)
    } // Конец pluralRu

    // Наполняет выпадающие списки «Жанр» и «Эпоха» уникальными значениями из каталога
    function populateFilterOptions(artists) { // Заполняет <select> жанров и эпох
        const genreSelect = document.getElementById('genreFilter'); // Селект жанров
        const eraSelect = document.getElementById('eraFilter'); // Селект эпох

        const genres = Array.from(new Set(artists.map(a => (a.genre || '').toLowerCase().trim()).filter(Boolean))); // Уникальные непустые жанры
        genreSelect.innerHTML = '<option value="">Все жанры</option>' + // Базовый пункт
            genres.map(g => `<option value="${escapeHtml(g)}">${escapeHtml(genreNames[g] || g)}</option>`).join(''); // Остальные пункты с русским переводом

        const eras = Array.from(new Set(artists.map(a => (a.era || '').toLowerCase().trim()).filter(Boolean))); // Уникальные непустые эпохи
        eraSelect.innerHTML = '<option value="">Все эпохи</option>' + // Базовый пункт
            eras.map(e => `<option value="${escapeHtml(e)}">${escapeHtml(eraNames[e] || e)}</option>`).join(''); // Остальные пункты эпох
    } // Конец populateFilterOptions

    // Загружает список всех исполнителей с сервера и сразу рисует сетку карточек
    async function loadArtists() { // Первичная загрузка каталога
        const grid = document.getElementById('artistsGrid'); // Контейнер сетки артистов
        try { // Ловим ошибки сети
            const response = await fetch('/api/artists'); // Запрашиваем /api/artists у сервера
            if (!response.ok) throw new Error(`HTTP ${response.status}`); // Если ошибка HTTP — бросаем исключение
            allArtists = await response.json(); // Сохраняем массив артистов
            populateFilterOptions(allArtists); // Наполняем фильтры жанров и эпох
            renderArtists(allArtists); // Отрисовываем все карточки

            // Если в адресе есть ?artist=ID (например, переход с главной) — сразу открываем карточку
            const artistParam = Number(new URLSearchParams(window.location.search).get('artist')); // Читаем ?artist=... из URL
            if (Number.isInteger(artistParam) && artistParam > 0) { // Если ID корректный
                showArtistDetail(artistParam, false); // Открываем страницу артиста без дублирования в history
            } // Конец проверки URL-параметра
        } catch (err) { // При сбое загрузки
            console.error('Ошибка загрузки исполнителей:', err); // Логируем ошибку в консоль
            grid.innerHTML = '<div class="empty-state" style="grid-column: 1 / -1;"><span class="empty-icon">!</span><p>Ошибка загрузки исполнителей</p></div>'; // Показываем сообщение пользователю
        } // Конец try-catch
    } // Конец loadArtists

    // Очищает строку поиска и оба фильтра
    function resetFilters() { // Сброс фильтров одной кнопкой
        document.getElementById('searchInput').value = ''; // Очищаем поле поиска
        document.getElementById('genreFilter').value = ''; // Сбрасываем жанр на «Все»
        document.getElementById('eraFilter').value = ''; // Сбрасываем эпоху на «Все»
        filterArtists(); // Перерисовываем весь список
    } // Конец resetFilters

    // Отрисовывает сетку карточек исполнителей и обновляет счётчик вверху страницы
    function renderArtists(artists) { // Принимает уже отфильтрованный массив артистов
        const grid = document.getElementById('artistsGrid'); // Сетка карточек
        const summaryPill = document.getElementById('catalogSummaryPill'); // Плашка сводки в шапке
        if (summaryPill && allArtists.length > 0) { // Если каталог загружен
            const totalAlbums = allArtists.reduce((s, a) => s + (Number(a.albumCount) || 0), 0); // Суммируем альбомы всех артистов
            const totalTracks = allArtists.reduce((s, a) => s + (Number(a.trackCount) || 0), 0); // Суммируем треки всех артистов
            summaryPill.textContent = `${allArtists.length} ${pluralRu(allArtists.length, 'артист', 'артиста', 'артистов')} · ${totalAlbums} альб. · ${totalTracks} ${pluralRu(totalTracks, 'трек', 'трека', 'треков')}`; // Формируем текст плашки
            summaryPill.style.display = 'inline-flex'; // Делаем плашку видимой
        } // Конец обновления плашки

        if (!artists || artists.length === 0) { // Если по фильтру ничего не нашлось
            const hasFilter = Boolean( // Проверяем, включён ли хоть один фильтр
                document.getElementById('searchInput').value.trim() || // Есть текст поиска
                document.getElementById('genreFilter').value || // Выбран жанр
                document.getElementById('eraFilter').value // Выбрана эпоха
            ); // Конец проверки фильтров
            grid.innerHTML = `
                <div class="empty-state" style="grid-column: 1 / -1;">
                    <span class="empty-icon">${MIC_ICON}</span>
                    <p>Исполнители не найдены</p>
                    ${hasFilter ? '<button type="button" class="btn btn-secondary" id="resetFiltersBtn">Сбросить фильтры</button>' : ''}
                </div>
            `; // Показываем пустое состояние и кнопку сброса (если есть фильтры)
            return; // Выходим
        } // Конец ветки пустого результата

        grid.innerHTML = artists.map(artist => { // Генерируем HTML для каждого артиста
            const genreKey = (artist.genre || '').toLowerCase(); // Ключ жанра
            const genreDisplay = genreNames[genreKey] || artist.genre || ''; // Русское название жанра
            const imageUrl = player.getCoverUrl(artist.image); // Путь к фото артиста
            const albumCount = Number(artist.albumCount) || 0; // Число альбомов
            const trackCount = Number(artist.trackCount) || 0; // Число треков
            const metaParts = [artist.country, `${albumCount} альб.`, trackCount ? `${trackCount} треков` : ''].filter(Boolean); // Строка под именем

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
            `; // Возвращаем карточку артиста
        }).join(''); // Вставляем все карточки в сетку
    } // Конец renderArtists

    // Фильтрует массив allArtists на стороне браузера по поиску, жанру и эпохе
    function filterArtists() { // Вызывается при вводе текста или смене выпадающих списков
        const search = document.getElementById('searchInput').value.toLowerCase().trim(); // Строка поиска
        const genre = document.getElementById('genreFilter').value.toLowerCase(); // Выбранный жанр
        const era = document.getElementById('eraFilter').value.toLowerCase(); // Выбранная эпоха

        let filtered = allArtists.slice(); // Начинаем с копии полного списка
        if (search) { // Если введён поисковый запрос
            filtered = filtered.filter(a => { // Оставляем только подходящих артистов
                const genreText = (genreNames[(a.genre || '').toLowerCase()] || a.genre || '').toLowerCase(); // Переведённый жанр тоже участвует в поиске
                return (a.name || '').toLowerCase().includes(search) || // Ищем в имени
                    (a.country || '').toLowerCase().includes(search) || // Ищем в стране
                    (a.bio || '').toLowerCase().includes(search) || // Ищем в биографии
                    genreText.includes(search); // Ищем в жанре
            }); // Конец фильтра поиска
        } // Конец проверки search
        if (genre) filtered = filtered.filter(a => (a.genre || '').toLowerCase() === genre); // Фильтр по жанру
        if (era) filtered = filtered.filter(a => (a.era || '').toLowerCase() === era); // Фильтр по эпохе

        renderArtists(filtered); // Перерисовываем сетку
    } // Конец filterArtists

    // Открывает детальную карточку артиста и дописывает ?artist=ID в URL (для кнопки «Назад»)
    async function showArtistDetail(id, pushHistory = true) { // id — артист, pushHistory — писать ли в историю браузера
        const listView = document.getElementById('artistsListView'); // Экран общего списка
        const detailView = document.getElementById('artistDetailView'); // Экран детальной карточки
        const detailContent = document.getElementById('artistDetailContent'); // Контейнер внутри детальной карточки
        const filtersEl = document.querySelector('.filters'); // Панель фильтров

        if (pushHistory) { // Если это обычный клик по карточке (а не переход назад)
            const url = new URL(window.location.href); // Берём текущий URL
            url.searchParams.set('artist', String(id)); // Добавляем параметр ?artist=ID
            history.pushState({ artistId: id }, '', url.toString()); // Обновляем адресную строку без перезагрузки страницы
        } // Конец обновления history

        detailContent.innerHTML = '<div class="loading-text">Загрузка...</div>'; // Показываем индикатор загрузки
        listView.style.display = 'none'; // Прячем общий список
        filtersEl.style.display = 'none'; // Прячем фильтры
        detailView.classList.add('active'); // Показываем детальный вид
        window.scrollTo({ top: 0, behavior: 'smooth' }); // Плавно прокручиваем страницу наверх

        try { // Загружаем подробности артиста и список альбомов
            const response = await fetch(`/api/artists/${id}`); // Запрос к API
            if (!response.ok) throw new Error(`HTTP ${response.status}`); // Проверка статуса
            const artist = await response.json(); // Получаем данные артиста и массив albums

            const genreKey = (artist.genre || '').toLowerCase(); // Ключ жанра
            const genreDisplay = genreNames[genreKey] || artist.genre || ''; // Русское название жанра
            const imageUrl = player.getCoverUrl(artist.image); // URL фото артиста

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
            `; // Отрисовали шапку артиста, биографию и сетку альбомов
        } catch (err) { // При ошибке загрузки
            console.error('Ошибка загрузки деталей:', err); // Логируем в консоль
            detailContent.innerHTML = '<div class="empty-state"><span class="empty-icon">!</span><p>Не удалось загрузить данные исполнителя</p></div>'; // Показываем ошибку
        } // Конец try-catch
    } // Конец showArtistDetail

    // Возвращает пользователя из карточки артиста обратно к общему списку и убирает ?artist из URL
    function showArtistsList(pushHistory = true) { // Закрытие детальной страницы артиста
        if (pushHistory) { // Если нажали кнопку «Назад к исполнителям»
            const url = new URL(window.location.href); // Текущий URL
            url.searchParams.delete('artist'); // Удаляем ?artist=...
            history.pushState({}, '', url.toString()); // Обновляем адресную строку
        } // Конец обновления URL
        document.getElementById('artistsListView').style.display = 'block'; // Показываем сетку артистов
        document.querySelector('.filters').style.display = 'flex'; // Показываем панель фильтров
        document.getElementById('artistDetailView').classList.remove('active'); // Скрываем детальную карточку
        window.scrollTo({ top: 0, behavior: 'smooth' }); // Прокручиваем вверх
    } // Конец showArtistsList

    // Ищет среди загруженных треков пользователя песню из этого альбома
    function findMatchingUserTrack(albumTrackTitle, artistName, userTracks) { // Сопоставляет трек каталога с личной библиотекой
        const cleanTarget = normalizeForMatch(albumTrackTitle); // Нормализуем название трека из альбома
        if (!cleanTarget || !Array.isArray(userTracks)) return null; // Если пусто — нечего искать
        const normTargetArtist = normalizeForMatch(artistName || ''); // Нормализуем имя артиста альбома

        for (const t of userTracks) { // Перебираем все загруженные пользователем треки
            const cleanT = normalizeForMatch(t.title || t.original_name || ''); // Нормализуем название пользовательского трека
            if (!cleanT) continue; // Пропускаем, если пусто

            const normUserArtist = normalizeForMatch(t.artist || ''); // Нормализуем артиста у файла
            const hasKnownArtist = normUserArtist && normUserArtist !== normalizeForMatch('Неизвестный исполнитель'); // Проверяем, задан ли артист
            if (hasKnownArtist && normTargetArtist) { // Если артист известен у обоих — проверяем совпадение артиста
                const sameArtist = normUserArtist === normTargetArtist || // Точное совпадение
                    (normUserArtist.length >= 3 && normTargetArtist.length >= 3 && // Или одно имя содержит другое
                        (normUserArtist.includes(normTargetArtist) || normTargetArtist.includes(normUserArtist))); // Например, «Lil Peep» и «Lil Peep feat...»
                if (!sameArtist) continue; // Артист другой — идём дальше
            } // Конец проверки артиста
            if (cleanT === cleanTarget) return t; // Названия совпали — возвращаем найденный объект трека
        } // Конец цикла по userTracks
        return null; // Совпадений нет (трек не загружен)
    } // Конец findMatchingUserTrack

    // Подсвечивает играющий трек в открытом модальном окне альбома
    function highlightModalPlayingTrack() { // Вызывается при открытии модалки и при событиях плеера
        const state = player.getState(); // Берём состояние плеера
        const curId = state.track ? Number(state.track.id) : null; // ID играющего трека

        document.querySelectorAll('#albumModalContent .tracklist li[data-track-idx]').forEach(li => { // Перебираем строки треклиста
            const idx = Number(li.getAttribute('data-track-idx')); // Индекс трека в модалке
            const userTrack = currentAlbumTracks[idx]; // Привязанный файл пользователя (или null)
            const rawNum = li.getAttribute('data-track-num') || String(idx + 1); // Номер трека
            const isCurrent = Boolean(userTrack && curId !== null && Number(userTrack.id) === curId); // Играет ли именно эта строка

            li.classList.toggle('playing', isCurrent); // Подсвечиваем строку фиолетовым
            const numEl = li.querySelector('.track-num-text'); // Колонка с номером трека
            if (numEl) { // Если элемент найден
                numEl.innerHTML = isCurrent && state.isPlaying // Если трек сейчас играет
                    ? '<span class="amethyst-eq"><span></span><span></span><span></span></span>' // Показываем анимацию эквалайзера
                    : escapeHtml(rawNum); // Иначе возвращаем цифру номера
            } // Конец обновления номера
        }); // Конец перебора строк треклиста
    } // Конец highlightModalPlayingTrack

    // Открывает модальное окно альбома и показывает, какие треки уже есть в медиатеке
    async function showAlbumModal(albumId) { // Загружает альбом и проверяет доступные аудиофайлы
        const modal = document.getElementById('albumModal'); // Оверлей модального окна
        const content = document.getElementById('albumModalContent'); // Контейнер контента внутри модалки
        const myToken = ++activeModalToken; // Генерируем уникальный токен этого открытия

        content.innerHTML = '<div class="loading-text">Загрузка альбома...</div>'; // Показываем загрузку
        modal.classList.add('active'); // Открываем модалку
        document.body.style.overflow = 'hidden'; // Блокируем прокрутку фона под модалкой

        try { // Параллельно загружаем альбом и список пользовательских треков
            const [albumRes, tracksRes] = await Promise.all([ // Два запроса одновременно
                fetch(`/api/albums/${albumId}`), // Данные альбома и его треклист
                fetch('/api/user-tracks').catch(() => null) // Треки пользователя (ошибка не критична)
            ]); // Ждём оба ответа
            if (myToken !== activeModalToken) return; // Если окно уже закрыли или открыли другое — выходим
            if (!albumRes.ok) throw new Error(`HTTP ${albumRes.status}`); // Проверяем статус альбома

            const album = await albumRes.json(); // Разбираем JSON альбома
            const userTracks = tracksRes && tracksRes.ok ? await tracksRes.json() : []; // Массив треков пользователя
            const albumImage = player.getCoverUrl(album.cover); // Ссылка на обложку альбома

            currentAlbumTracks = (album.tracks || []).map(tr => // Для каждого трека альбома ищем файл в медиатеке
                findMatchingUserTrack(tr.title, album.artist_name, userTracks) // Возвращает объект трека или null
            ); // Сохраняем карту соответствий
            currentPlayableQueue = currentAlbumTracks.filter(Boolean); // Собираем очередь только из загруженных треков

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
            `; // Отрисовали шапку альбома, историю релиза и весь треклист

            highlightModalPlayingTrack(); // Подсвечиваем, если какой-то из этих треков уже играет
        } catch (err) { // При ошибке загрузки альбома
            console.error('Ошибка загрузки альбома:', err); // Пишем в консоль
            content.innerHTML = '<div class="empty-state" style="padding: 40px;"><span class="empty-icon">!</span><p>Ошибка загрузки данных альбома</p></div>'; // Сообщение об ошибке
        } // Конец try-catch
    } // Конец showAlbumModal

    // Закрывает модальное окно альбома и возвращает прокрутку страницы
    function closeAlbumModal() { // Закрытие модалки
        const modal = document.getElementById('albumModal'); // Элемент модалки
        if (!modal.classList.contains('active')) return; // Если уже закрыта — выходим
        activeModalToken++; // Инвалидируем возможные незавершённые запросы
        modal.classList.remove('active'); // Скрываем модалку
        document.body.style.overflow = ''; // Возвращаем прокрутку страницы
    } // Конец closeAlbumModal

    // ==================== Обработчики событий ====================

    document.getElementById('searchInput').addEventListener('input', filterArtists); // Живой поиск при вводе текста
    document.getElementById('genreFilter').addEventListener('change', filterArtists); // Фильтр при смене жанра
    document.getElementById('eraFilter').addEventListener('change', filterArtists); // Фильтр при смене эпохи
    document.getElementById('backToListBtn').addEventListener('click', () => showArtistsList(true)); // Кнопка «Назад к исполнителям»
    document.getElementById('closeModalBtn').addEventListener('click', closeAlbumModal); // Крестик закрытия модалки альбома

    document.getElementById('albumModal').addEventListener('click', (e) => { // Закрытие модалки при клике на тёмный фон вокруг окна
        if (e.target === e.currentTarget) closeAlbumModal(); // Проверяем, что кликнули именно по оверлею
    }); // Конец обработчика клика по оверлею

    const artistsGrid = document.getElementById('artistsGrid'); // Сетка карточек артистов
    artistsGrid.addEventListener('click', (e) => { // Делегирование кликов по сетке артистов
        if (e.target.closest('#resetFiltersBtn')) return resetFilters(); // Если нажали «Сбросить фильтры» — сбрасываем
        const card = e.target.closest('.artist-card[data-artist-id]'); // Ищем карточку артиста
        if (card) showArtistDetail(Number(card.getAttribute('data-artist-id'))); // Открываем карточку артиста
    }); // Конец клика по сетке артистов
    artistsGrid.addEventListener('keydown', (e) => { // Поддержка Enter на карточке артиста
        if (e.key === 'Enter') { // Если нажат Enter
            const card = e.target.closest('.artist-card[data-artist-id]'); // Находим карточку в фокусе
            if (card) showArtistDetail(Number(card.getAttribute('data-artist-id'))); // Открываем её
        } // Конец проверки Enter
    }); // Конец keydown на сетке

    const detailEl = document.getElementById('artistDetailContent'); // Контейнер с альбомами на странице артиста
    detailEl.addEventListener('click', (e) => { // Клик по карточке альбома
        const card = e.target.closest('.album-card[data-album-id]'); // Находим карточку альбома
        if (card) showAlbumModal(Number(card.getAttribute('data-album-id'))); // Открываем модалку этого альбома
    }); // Конец клика по альбому
    detailEl.addEventListener('keydown', (e) => { // Поддержка Enter на карточке альбома
        if (e.key === 'Enter') { // Если нажат Enter
            const card = e.target.closest('.album-card[data-album-id]'); // Находим альбом в фокусе
            if (card) showAlbumModal(Number(card.getAttribute('data-album-id'))); // Открываем модалку
        } // Конец проверки Enter
    }); // Конец keydown на альбомах

    document.getElementById('albumModalContent').addEventListener('click', (e) => { // Клики внутри модалки альбома
        if (e.target.closest('#playAlbumBtn') && currentPlayableQueue.length > 0) { // Кнопка «Слушать доступные»
            player.playTrack(currentPlayableQueue[0], currentPlayableQueue); // Запускаем первый доступный трек альбома
            return; // Выходим
        } // Конец проверки кнопки альбома
        const trackLi = e.target.closest('.tracklist li[data-track-idx]'); // Клик по строке конкретного трека
        if (!trackLi) return; // Если мимо трека — выходим
        const userTrack = currentAlbumTracks[Number(trackLi.getAttribute('data-track-idx'))]; // Проверяем, загружен ли этот трек
        if (!userTrack) { // Если трека нет в медиатеке
            player.showToast('Трек не загружен — добавьте файл в разделе «Моя музыка»', 'info'); // Подсказываем пользователю
            return; // Выходим
        } // Конец проверки наличия файла
        const current = player.getCurrentTrack(); // Смотрим, что сейчас играет
        if (current && Number(current.id) === Number(userTrack.id)) player.togglePlay(); // Если кликнули по текущему — пауза/продолжение
        else player.playTrack(userTrack, currentPlayableQueue); // Иначе включаем этот трек
    }); // Конец обработчика модалки

    // Закрытие модалки по клавише Escape и поддержка кнопок «Назад/Вперёд» в браузере
    document.addEventListener('keydown', (e) => { // Слушаем нажатие клавиш на странице
        if (e.key === 'Escape') closeAlbumModal(); // Escape закрывает модалку альбома
    }); // Конец keydown

    window.addEventListener('popstate', () => { // Срабатывает при нажатии «Назад» или «Вперёд» в браузере
        const artistParam = Number(new URLSearchParams(window.location.search).get('artist')); // Смотрим, остался ли ?artist=ID в URL
        if (Number.isInteger(artistParam) && artistParam > 0) showArtistDetail(artistParam, false); // Открываем нужного артиста
        else showArtistsList(false); // Либо возвращаемся к общему списку
    }); // Конец popstate

    // Подсвечиваем играющий трек в открытой модалке и запускаем первую загрузку каталога
    window.addEventListener('amethyst:statechange', highlightModalPlayingTrack); // Подписка на события плеера
    loadArtists(); // Загружаем исполнителей при старте страницы
})(); // Конец замыкания
