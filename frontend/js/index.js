/**
 * Логика главной страницы (index.html):
 * загружает статистику, витрину артистов и 4 недавних трека с сервера,
 * а также позволяет включать недавние треки прямо с главной.
 */
(function () { // Замыкание, чтобы переменные не конфликтовали с другими скриптами
    const player = window.AmethystPlayer; // Берём глобальный объект плеера из player.js
    const escapeHtml = player.escapeHtml; // Функция защиты от HTML-инъекций в названиях

    // Словарь для перевода названий жанров с английского на русский (для красивых бейджей)
    const GENRE_LABELS = { // Соответствие ключа жанра из БД и русского текста
        'emo rap': 'Эмо-рэп', // Перевод emo rap
        rap: 'Рэп', // Перевод rap
        hiphop: 'Хип-хоп', // Перевод hiphop
        'hip-hop': 'Хип-хоп', // Перевод hip-hop с дефисом
        rock: 'Рок', // Перевод rock
        pop: 'Поп', // Перевод pop
        electronic: 'Электроника' // Перевод electronic
    }; // Конец словаря жанров

    let recentTracksList = []; // Сюда сохраним до 4 последних треков для запуска по клику

    // Плавно «накручивает» число статистики от 0 до целевого значения за 0.65 сек
    function animateNumber(elId, target) { // elId — id элемента на странице, target — итоговое число
        const el = document.getElementById(elId); // Находим нужный счётчик в DOM
        if (!el) return; // Если элемента нет — выходим
        const endVal = Math.max(0, Number(target) || 0); // Приводим к неотрицательному числу
        if (endVal === 0) { // Если число равно нулю, анимация не нужна
            el.textContent = '0'; // Сразу ставим «0»
            return; // Выходим из функции
        } // Конец проверки на ноль
        const duration = 650; // Длительность анимации в миллисекундах
        const start = performance.now(); // Запоминаем точное время старта
        function tick(now) { // Функция одного кадра анимации
            const progress = Math.min(1, (now - start) / duration); // Доля пройденного времени (от 0 до 1)
            const eased = 1 - Math.pow(1 - progress, 3); // Плавное замедление в конце (cubic ease-out)
            el.textContent = String(Math.round(endVal * eased)); // Записываем промежуточное округлённое число
            if (progress < 1) requestAnimationFrame(tick); // Если не дошли до конца — ждём следующий кадр
            else el.textContent = String(endVal); // В финале ставим точное целевое число
        } // Конец функции кадра
        requestAnimationFrame(tick); // Запускаем первый кадр анимации
    } // Конец animateNumber

    // Подсвечивает активный трек и меняет кнопку Play на анимацию эквалайзера
    function updateRecentActiveCard() { // Обновляет карточки недавних треков при смене состояния плеера
        const state = player.getState(); // Получаем текущее состояние плеера
        const curId = state.track ? Number(state.track.id) : null; // ID играющего трека (или null)
        const playSvg = player.icons.play; // SVG-иконка треугольника Play

        document.querySelectorAll('#recentTracksGrid .recent-track-card[data-track-id]').forEach(card => { // Перебираем все карточки недавних треков
            const isActive = curId !== null && Number(card.getAttribute('data-track-id')) === curId; // Проверяем, играет ли именно этот трек
            card.classList.toggle('active', isActive); // Добавляем или убираем класс active
            const overlay = card.querySelector('.recent-track-play-overlay'); // Находим значок поверх обложки
            if (overlay) { // Если оверлей найден
                overlay.innerHTML = isActive && state.isPlaying // Если трек активен и сейчас играет
                    ? '<span class="amethyst-eq"><span></span><span></span><span></span></span>' // Показываем 3 прыгающие полоски эквалайзера
                    : playSvg; // Иначе показываем обычную иконку Play
            } // Конец обновления оверлея
        }); // Конец перебора карточек
    } // Конец updateRecentActiveCard

    // Параллельно забирает статистику, артистов и недавние пользовательские треки
    async function loadHomeData() { // Главная асинхронная загрузка данных для index.html
        const noteSvg = player.icons.note; // Иконка ноты (заглушка, если нет обложки)
        const playSvg = player.icons.play; // Иконка Play
        const arrowSvg = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>'; // Стрелка в углу карточки артиста

        try { // Ловим возможные ошибки сети или сервера
            const [statsRes, artistsRes, tracksRes] = await Promise.all([ // Делаем 3 запроса к API одновременно
                fetch('/api/stats'), // Запрос общей статистики
                fetch('/api/artists'), // Запрос списка всех артистов
                fetch('/api/user-tracks') // Запрос загруженных пользователем треков
            ]); // Ждём завершения всех трёх запросов

            // 1. Заполняем счётчики статистики в шапке
            if (statsRes.ok) { // Если сервер ответил успешно
                const stats = await statsRes.json(); // Разбираем JSON статистики
                animateNumber('statArtists', stats.artists); // Анимируем число артистов
                animateNumber('statAlbums', stats.albums); // Анимируем число альбомов
                animateNumber('statTracks', stats.tracks); // Анимируем число треков в каталоге
                animateNumber('statUserTracks', stats.userTracks); // Анимируем число треков в библиотеке
            } // Конец блока статистики

            // 2. Показываем первые 6 артистов на витрине главной страницы
            if (artistsRes.ok) { // Если список артистов получен
                const artists = await artistsRes.json(); // Разбираем JSON с артистами
                if (Array.isArray(artists) && artists.length > 0) { // Проверяем, что массив не пустой
                    const sec = document.getElementById('featuredArtistsSection'); // Находим секцию витрины
                    const grid = document.getElementById('homeArtistsGrid'); // Находим сетку для карточек
                    sec.style.display = 'block'; // Делаем секцию видимой
                    grid.innerHTML = artists.slice(0, 6).map(a => { // Берём первых 6 артистов и превращаем в HTML-карточки
                        const coverUrl = player.getCoverUrl(a.image); // Получаем путь к фото артиста
                        const genreRaw = (a.genre || '').toLowerCase(); // Жанр в нижнем регистре
                        const genreText = GENRE_LABELS[genreRaw] || a.genre || 'Артист'; // Русское название жанра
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
                        `; // Возвращаем готовую разметку карточки-ссылки
                    }).join(''); // Склеиваем карточки в одну строку и вставляем в сетку
                } // Конец проверки непустого списка артистов
            } // Конец блока артистов

            // 3. Показываем до 4 последних загруженных пользователем треков
            if (tracksRes.ok) { // Если пользовательские треки получены
                const userTracks = await tracksRes.json(); // Разбираем JSON треков
                if (Array.isArray(userTracks) && userTracks.length > 0) { // Если в медиатеке есть хотя бы 1 трек
                    recentTracksList = userTracks.slice(0, 4); // Сохраняем первые 4 (самые новые)
                    const sec = document.getElementById('recentTracksSection'); // Находим секцию недавних треков
                    const grid = document.getElementById('recentTracksGrid'); // Находим сетку карточек
                    sec.style.display = 'block'; // Показываем секцию на странице
                    grid.innerHTML = recentTracksList.map(t => { // Рисуем карточку для каждого из 4 треков
                        const coverUrl = player.getCoverUrl(t.cover); // URL обложки трека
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
                        `; // Возвращаем HTML-разметку карточки трека
                    }).join(''); // Вставляем карточки в DOM
                    updateRecentActiveCard(); // Сразу подсвечиваем, если один из них уже играет
                } // Конец проверки наличия треков
            } // Конец блока недавних треков
        } catch (err) { // Если произошла ошибка сети или разбора JSON
            console.error('Ошибка загрузки главной страницы:', err); // Пишем ошибку в консоль разработчика
        } // Конец try-catch
    } // Конец loadHomeData

    // Запуск или пауза недавнего трека по клику или клавише Enter
    const recentGrid = document.getElementById('recentTracksGrid'); // Контейнер недавних треков
    recentGrid.addEventListener('click', (e) => { // Делегирование клика по всей сетке
        const card = e.target.closest('.recent-track-card[data-track-id]'); // Ищем карточку, по которой кликнули
        if (!card) return; // Если кликнули мимо карточки — ничего не делаем
        const id = Number(card.getAttribute('data-track-id')); // Читаем ID трека из data-атрибута
        const track = recentTracksList.find(t => Number(t.id) === id); // Находим объект трека в массиве
        if (!track) return; // Если не найден — выходим

        const cur = player.getCurrentTrack(); // Узнаём, какой трек сейчас загружен в плеере
        if (cur && Number(cur.id) === id) player.togglePlay(); // Если кликнули по текущему — ставим на паузу/продолжаем
        else player.playTrack(track, recentTracksList); // Иначе запускаем выбранный трек и передаём очередь из 4 треков
    }); // Конец обработчика клика

    // Поддержка клавиатуры: Enter на карточке срабатывает как клик
    recentGrid.addEventListener('keydown', (e) => { // Слушаем нажатие клавиш внутри сетки
        if (e.key === 'Enter') { // Если нажали Enter
            const card = e.target.closest('.recent-track-card[data-track-id]'); // Находим сфокусированную карточку
            if (card) card.click(); // Имитируем клик по ней
        } // Конец проверки Enter
    }); // Конец обработчика клавиатуры

    // При изменении состояния плеера (play/pause/смена трека) обновляем подсветку карточек
    window.addEventListener('amethyst:statechange', updateRecentActiveCard); // Подписка на событие плеера
    loadHomeData(); // Запускаем загрузку данных сразу при открытии страницы
})(); // Конец замыкания
