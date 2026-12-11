/**
 * Логика страницы «Моя музыка» (music.html):
 * синхронизация большого плеера, загрузка аудиофайлов,
 * вкладки «Все / Избранное», поиск, сортировка, редактирование тегов и удаление треков.
 */
(function () { // Замыкание, чтобы не загрязнять глобальную область видимости
    const player = window.AmethystPlayer; // Общий нижний плеер из player.js
    const ICONS = player.icons; // Готовые SVG-иконки из плеера
    const escapeHtml = player.escapeHtml; // Экранирование HTML-символов в названиях треков

    const CARD_SVGS = { // Иконки, нужные только на карточках треков этой страницы
        heartOutline: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>', // Пустое сердечко
        heartFilled: '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>', // Закрашенное сердечко
        edit: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>', // Карандаш редактирования
        trash: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>' // Корзина удаления
    }; // Конец набора иконок карточек

    let tracks = []; // Все загруженные треки пользователя с сервера
    let filteredTracks = []; // Отфильтрованный и отсортированный список для показа на экране
    let activeTab = 'all'; // Активная вкладка: 'all' (все) или 'favorites' (избранное)
    let isUploading = false; // Флаг, чтобы не запускать две загрузки файлов одновременно
    let isMainProgressDragging = false; // Флаг перетаскивания ползунка перемотки большого плеера
    let lastRenderedCover = ''; // Кэш URL последней обложки, чтобы фон не мигал при каждом событии

    const playerTitle = document.getElementById('playerTitle'); // Заголовок трека в большом плеере
    const playerArtist = document.getElementById('playerArtist'); // Артист в большом плеере
    const playerAlbum = document.getElementById('playerAlbum'); // Альбом в большом плеере
    const playerCover = document.getElementById('playerCover'); // Квадратная обложка большого плеера
    const playerAmbientBg = document.getElementById('playerAmbientBg'); // Размытый цветной фон большого плеера
    const playBtn = document.getElementById('playBtn'); // Кнопка Play/Pause
    const prevBtn = document.getElementById('prevBtn'); // Кнопка «Предыдущий»
    const nextBtn = document.getElementById('nextBtn'); // Кнопка «Следующий»
    const shuffleBtn = document.getElementById('shuffleBtn'); // Кнопка «Перемешать»
    const repeatBtn = document.getElementById('repeatBtn'); // Кнопка «Повтор»
    const progressBar = document.getElementById('progressBar'); // Полоса перемотки
    const progressFill = document.getElementById('progressFill'); // Заполненная часть полосы перемотки
    const currentTimeEl = document.getElementById('currentTime'); // Текущее время трека
    const totalTimeEl = document.getElementById('totalTime'); // Общая длительность трека
    const volumeSlider = document.getElementById('volumeSlider'); // Ползунок громкости
    const volumeIconBtn = document.getElementById('volumeIconBtn'); // Кнопка иконки громкости / mute
    const tracksContainer = document.getElementById('tracksContainer'); // Контейнер сетки карточек треков
    const dropZone = document.getElementById('dropZone'); // Зона для перетаскивания файлов

    prevBtn.innerHTML = ICONS.prev; // Ставим SVG-иконку кнопки «Назад»
    nextBtn.innerHTML = ICONS.next; // Ставим SVG-иконку кнопки «Вперёд»
    shuffleBtn.innerHTML = ICONS.shuffle; // Ставим SVG-иконку перемешивания
    repeatBtn.innerHTML = ICONS.repeat; // Ставим SVG-иконку повтора
    playBtn.innerHTML = ICONS.play; // Ставим SVG-иконку Play
    volumeIconBtn.innerHTML = ICONS.volumeHigh; // Ставим SVG-иконку громкости

    // Переводит размер файла из байт в понятные Б / КБ / МБ
    function formatSize(bytes) { // Используется, если у трека неизвестна длительность
        if (!bytes) return ''; // Если размер 0 — ничего не пишем
        if (bytes < 1024) return bytes + ' Б'; // Меньше килобайта — в байтах
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' КБ'; // Меньше мегабайта — в КБ
        return (bytes / (1024 * 1024)).toFixed(1) + ' МБ'; // Иначе — в мегабайтах
    } // Конец formatSize

    // Обновляет обложку и размытый фон большого плеера (кэшируем URL, чтобы фон не мигал)
    function renderMainCover(cover) { // Меняет картинку только при реальной смене обложки
        const url = player.getCoverUrl(cover); // Преобразуем имя обложки в URL
        if (url === lastRenderedCover) return; // Если обложка та же самая — выходим
        lastRenderedCover = url; // Запоминаем новый URL
        playerCover.innerHTML = ''; // Очищаем старое содержимое обложки

        if (!url) { // Если у трека нет обложки
            playerCover.innerHTML = '<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>'; // Ставим заглушку-ноту
            playerAmbientBg.classList.remove('active'); // Выключаем цветной размытый фон
            playerAmbientBg.style.backgroundImage = ''; // Сбрасываем фоновую картинку
            return; // Выходим
        } // Конец ветки без обложки

        playerAmbientBg.style.backgroundImage = `url('${url.replace(/'/g, "\\'")}')`; // Ставим обложку на размытый фон
        playerAmbientBg.classList.add('active'); // Плавно проявляем фон

        const img = document.createElement('img'); // Создаём тег <img> для обложки
        img.src = url; // Задаём адрес картинки
        img.alt = 'Обложка трека'; // Альтернативный текст
        img.addEventListener('error', () => { // Если файл обложки не загрузился
            playerCover.innerHTML = ICONS.note; // Ставим иконку ноты
            playerAmbientBg.classList.remove('active'); // Прячем размытый фон
        }); // Конец обработчика ошибки картинки
        playerCover.appendChild(img); // Вставляем картинку в рамку обложки
    } // Конец renderMainCover

    // Синхронизирует большой плеер с состоянием нижнего плеера
    function syncMainPlayerUI() { // Вызывается при каждом событии amethyst:statechange
        const state = player.getState(); // Берём актуальное состояние из общего плеера
        const track = state.track; // Текущий трек (или null)

        if (track) { // Если трек выбран
            playerTitle.textContent = track.title || track.filename || 'Без названия'; // Показываем название
            playerArtist.textContent = track.artist || 'Неизвестный исполнитель'; // Показываем артиста
            playerAlbum.textContent = track.album || ''; // Показываем альбом
            renderMainCover(track.cover); // Обновляем обложку и фон
        } else { // Если ничего не выбрано
            playerTitle.textContent = 'Выберите трек'; // Текст-заглушка
            playerArtist.textContent = '—'; // Прочерк вместо артиста
            playerAlbum.textContent = ''; // Пустой альбом
            renderMainCover(''); // Сбрасываем обложку
        } // Конец обновления текста и обложки

        playBtn.innerHTML = state.isPlaying ? ICONS.pause : ICONS.play; // Меняем иконку Play/Pause
        playerCover.classList.toggle('playing', state.isPlaying); // Включаем/выключаем пульсацию обложки

        shuffleBtn.classList.toggle('active', state.isShuffle); // Подсвечиваем кнопку перемешивания
        repeatBtn.classList.toggle('active', state.repeatMode !== 'none'); // Подсвечиваем кнопку повтора
        repeatBtn.innerHTML = state.repeatMode === 'one' ? ICONS.repeatOne : ICONS.repeat; // Иконка повтора 1 трека или всей очереди
        repeatBtn.title = state.repeatMode === 'one' // Подсказка при наведении на кнопку повтора
            ? 'Повтор одного трека' // Режим one
            : (state.repeatMode === 'all' ? 'Повтор всей очереди' : 'Повтор выключен'); // Режимы all и none

        volumeSlider.value = String(state.volume); // Синхронизируем позицию ползунка громкости
        const pct = Math.round(state.volume * 100); // Процент громкости для градиента полосы
        volumeSlider.style.background = `linear-gradient(to right, #a855f7 ${pct}%, rgba(255,255,255,0.14) ${pct}%)`; // Красим фиолетовую часть ползунка
        if (state.volume <= 0.01) volumeIconBtn.innerHTML = ICONS.volumeMute; // Иконка без звука
        else if (state.volume < 0.5) volumeIconBtn.innerHTML = ICONS.volumeLow; // Иконка тихого звука
        else volumeIconBtn.innerHTML = ICONS.volumeHigh; // Иконка громкого звука

        syncMainProgressUI(); // Обновляем таймеры и полосу прогресса
        updateActiveTrackCard(track ? track.id : null, state.isPlaying); // Подсвечиваем активную карточку в сетке
    } // Конец syncMainPlayerUI

    // Обновляет время (01:23 / 03:45) и заполнение большой полосы прогресса
    function syncMainProgressUI() { // Вызывается при amethyst:timeupdate
        if (isMainProgressDragging) return; // Пока пользователь тянет ползунок — не мешаем ему
        const state = player.getState(); // Берём текущее время и длительность
        currentTimeEl.textContent = player.formatTime(state.currentTime); // Форматируем текущую секунду
        totalTimeEl.textContent = player.formatTime(state.duration); // Форматируем общую длительность
        const pct = state.duration > 0 ? Math.max(0, Math.min(100, (state.currentTime / state.duration) * 100)) : 0; // Процент прогресса (0..100)
        progressFill.style.width = `${pct}%`; // Задаём ширину фиолетовой полоски
    } // Конец syncMainProgressUI

    // Подсвечивает играющий трек в сетке и включает на нём анимацию эквалайзера
    function updateActiveTrackCard(activeId, isPlaying) { // Перебирает карточки и отмечает активную
        document.querySelectorAll('#tracksContainer .track-card[data-track-id]').forEach(card => { // Ищем все карточки треков
            const isActive = Boolean(activeId && Number(card.getAttribute('data-track-id')) === Number(activeId)); // Сравниваем ID
            card.classList.toggle('active', isActive); // Ставим/снимаем класс active
            const overlay = card.querySelector('.track-cover-overlay'); // Значок поверх маленькой обложки
            if (overlay) { // Если элемент найден
                overlay.innerHTML = isActive && isPlaying // Если трек играет
                    ? '<span class="amethyst-eq"><span></span><span></span><span></span></span>' // Анимированный эквалайзер
                    : ICONS.play; // Иначе кнопка Play
            } // Конец обновления оверлея
        }); // Конец перебора карточек
    } // Конец updateActiveTrackCard

    // Рисует вкладки «Все треки» и «Избранное» с актуальным количеством
    function renderTabs() { // Обновляет счётчики на кнопках вкладок
        const favCount = tracks.filter(t => t.is_favorite).length; // Считаем количество избранных треков
        document.getElementById('libraryTabs').innerHTML = `
            <button type="button" class="tab-pill ${activeTab === 'all' ? 'active' : ''}" data-tab="all">Все треки (${tracks.length})</button>
            <button type="button" class="tab-pill ${activeTab === 'favorites' ? 'active' : ''}" data-tab="favorites">${CARD_SVGS.heartFilled} Избранное (${favCount})</button>
        `; // Вставляем кнопки вкладок
    } // Конец renderTabs

    // Загружает список пользовательских треков с сервера и передаёт их глобальному плееру
    async function loadLibrary() { // Запрашивает /api/user-tracks и обновляет всю страницу
        try { // Ловим ошибки сети
            const res = await fetch('/api/user-tracks'); // Запрос к API медиатеки
            if (!res.ok) throw new Error(`HTTP ${res.status}`); // Проверка HTTP-кода
            tracks = await res.json(); // Сохраняем массив треков
            renderTabs(); // Рисуем вкладки с новыми числами
            filterLibrary(); // Применяем поиск/сортировку и рисуем карточки
            player.syncTracks(filteredTracks.length ? filteredTracks : tracks); // Синхронизируем очередь нижнего плеера
        } catch (err) { // При ошибке загрузки
            console.error('Ошибка загрузки библиотеки:', err); // Логируем в консоль
            tracksContainer.innerHTML = '<div class="empty-library"><span class="empty-icon">!</span><p>Ошибка загрузки библиотеки</p></div>'; // Показываем ошибку
        } // Конец try-catch
    } // Конец loadLibrary

    // Фильтрует треки по вкладке, строке поиска и выбранной сортировке
    function filterLibrary() { // Пересчитывает filteredTracks и вызывает renderTracks()
        const search = (document.getElementById('trackSearchInput').value || '').toLowerCase().trim(); // Поисковый запрос
        const sortMode = document.getElementById('sortSelect').value; // Выбранный режим сортировки

        let baseList = activeTab === 'favorites' ? tracks.filter(t => Boolean(t.is_favorite)) : tracks.slice(); // Берём все или только избранные
        let list = baseList; // Копируем ссылку для фильтрации по поиску
        if (search) { // Если введён текст в поиск
            list = list.filter(t => // Ищем совпадение в названии, артисте или альбоме
                (t.title || '').toLowerCase().includes(search) || // По названию
                (t.artist || '').toLowerCase().includes(search) || // По артисту
                (t.album || '').toLowerCase().includes(search) // По альбому
            ); // Конец фильтра поиска
        } // Конец проверки search

        if (sortMode === 'title') list.sort((a, b) => (a.title || '').localeCompare(b.title || '', 'ru')); // Сортировка по названию А–Я
        else if (sortMode === 'artist') list.sort((a, b) => (a.artist || '').localeCompare(b.artist || '', 'ru')); // По исполнителю А–Я
        else if (sortMode === 'duration') list.sort((a, b) => (Number(b.duration) || 0) - (Number(a.duration) || 0)); // От самых длинных к коротким

        filteredTracks = list; // Сохраняем результат
        const countEl = document.getElementById('libraryCount'); // Счётчик рядом с заголовком «Моя медиатека»
        if (countEl) countEl.textContent = `(${filteredTracks.length} из ${baseList.length})`; // Показываем сколько найдено
        renderTracks(); // Отрисовываем карточки
    } // Конец filterLibrary

    // Рисует сетку карточек треков (или пустое состояние, если треков нет)
    function renderTracks() { // Генерирует HTML-карточки для filteredTracks
        if (!filteredTracks.length) { // Если список пустой
            let emptyMsg = 'Ваша библиотека пуста. Загрузите музыку с компьютера.'; // Сообщение по умолчанию
            if (activeTab === 'favorites') emptyMsg = 'В избранном пока нет треков. Нажмите сердечко на карточке.'; // Для вкладки избранного
            else if (tracks.length > 0) emptyMsg = 'Ничего не найдено по вашему запросу.'; // Если треки есть, но поиск ничего не нашёл

            tracksContainer.innerHTML = `
                <div class="empty-library">
                    <span class="empty-icon">${ICONS.note}</span>
                    <p>${emptyMsg}</p>
                </div>
            `; // Показываем заглушку
            return; // Выходим
        } // Конец ветки пустого списка

        const state = player.getState(); // Берём текущее состояние плеера
        const currentId = state.track ? Number(state.track.id) : null; // ID играющего трека

        tracksContainer.innerHTML = `<div class="tracks-grid">${filteredTracks.map(track => { // Строим сетку карточек
            const coverUrl = player.getCoverUrl(track.cover); // URL обложки
            const coverHtml = coverUrl ? `<img src="${escapeHtml(coverUrl)}" alt="Обложка" onerror="this.remove()">` : ICONS.note; // Картинка или нота
            const isCurrent = currentId !== null && currentId === Number(track.id); // Играет ли этот трек
            const overlay = isCurrent && state.isPlaying // Значок на обложке
                ? '<span class="amethyst-eq"><span></span><span></span><span></span></span>' // Эквалайзер, если играет
                : ICONS.play; // Кнопка Play, если на паузе
            const albumText = track.album && track.album !== 'Локальный файл' // Если альбом известен (не заглушка)
                ? `<span style="color: var(--text-soft)">${escapeHtml(track.album)}</span> · ` // Добавляем название альбома
                : ''; // Иначе пусто
            const durationOrSize = track.duration // Показываем длительность (или размер, если длительность 0)
                ? player.formatTime(Number(track.duration)) // Форматируем секунды в М:СС
                : (track.size ? formatSize(track.size) : ''); // Либо размер файла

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
            `; // Возвращаем HTML одной карточки
        }).join('')}</div>`; // Склеиваем все карточки и вставляем в контейнер
    } // Конец renderTracks

    // Проверяет по расширению или MIME-типу, что файл действительно является аудио
    function isAudioFile(file) { // Защита от загрузки картинок/документов вместо музыки
        const ext = (file.name || '').split('.').pop().toLowerCase(); // Расширение файла после точки
        if (['mp3', 'wav', 'ogg', 'flac', 'aac', 'm4a', 'wma', 'opus', 'webm'].includes(ext)) return true; // Разрешённые расширения
        return Boolean(file.type && (file.type.startsWith('audio/') || file.type === 'application/ogg')); // Либо аудио MIME-тип
    } // Конец isAudioFile

    // Отправляет выбранные аудиофайлы на сервер одним POST-запросом с FormData
    async function uploadFiles(files) { // Загрузка треков с компьютера
        if (isUploading) return player.showToast('Дождитесь окончания текущей загрузки', 'info'); // Не даём нажать дважды

        const audioFiles = Array.from(files || []).filter(isAudioFile); // Отбираем только аудиофайлы
        if (!audioFiles.length) { // Если ни один файл не подошёл
            return player.showToast('Не найдено аудиофайлов (MP3, WAV, OGG, FLAC, AAC, M4A, OPUS, WEBM, WMA)', 'error'); // Предупреждаем
        } // Конец проверки audioFiles

        isUploading = true; // Ставим блокировку загрузки
        document.getElementById('uploadFilesBtn').disabled = true; // Отключаем кнопку на время отправки
        document.getElementById('uploadProgress').classList.add('active'); // Показываем полосу прогресса
        document.getElementById('uploadProgressFill').style.width = '50%'; // Ставим индикатор на середину
        document.getElementById('uploadProgressText').textContent = `Загрузка ${audioFiles.length} файл(ов)...`; // Пишем статус

        try { // Отправляем файлы на сервер
            const formData = new FormData(); // Контейнер для передачи бинарных файлов
            for (const file of audioFiles) formData.append('audio', file); // Добавляем каждый файл в поле audio

            const res = await fetch('/api/user-tracks', { method: 'POST', body: formData }); // Отправляем POST-запрос
            const data = await res.json().catch(() => ({})); // Читаем JSON-ответ сервера
            if (!res.ok) throw new Error(data.error || `Ошибка сервера (${res.status})`); // Если ошибка — кидаем исключение

            document.getElementById('uploadProgressFill').style.width = '100%'; // Доводим полосу до 100%
            player.showToast(data.message || `Добавлено треков: ${audioFiles.length}`, 'success'); // Показываем зелёный тост
            await loadLibrary(); // Перезагружаем список треков с сервера
        } catch (err) { // Если загрузка не удалась
            player.showToast(err.message || 'Не удалось загрузить файлы', 'error'); // Показываем красный тост
        } finally { // Выполняется в любом случае (успех или ошибка)
            isUploading = false; // Снимаем блокировку
            document.getElementById('uploadFilesBtn').disabled = false; // Включаем кнопку обратно
            document.getElementById('uploadProgress').classList.remove('active'); // Прячем полосу прогресса
            document.getElementById('uploadProgressFill').style.width = '0%'; // Сбрасываем ширину в 0
        } // Конец try-catch-finally
    } // Конец uploadFiles

    // Включает или выключает флаг «Избранное» на сервере через PATCH-запрос
    async function toggleFavorite(id) { // Переключение сердечка на треке
        const track = tracks.find(t => Number(t.id) === Number(id)); // Находим трек в массиве
        if (!track) return; // Если не найден — выходим
        const nextVal = !track.is_favorite; // Новое состояние (инвертируем текущее)
        try { // Отправляем изменение на сервер
            const res = await fetch(`/api/user-tracks/${id}`, { // PATCH-запрос по ID трека
                method: 'PATCH', // Метод частичного обновления
                headers: { 'Content-Type': 'application/json' }, // Передаём JSON
                body: JSON.stringify({ is_favorite: nextVal }) // Новое значение is_favorite
            }); // Ждём ответа сервера
            const data = await res.json().catch(() => ({})); // Разбираем ответ
            if (!res.ok) throw new Error(data.error || 'Ошибка обновления'); // Проверяем статус

            track.is_favorite = nextVal; // Обновляем флаг в памяти
            renderTabs(); // Обновляем счётчик во вкладке «Избранное»
            filterLibrary(); // Перерисовываем карточки
            player.showToast(nextVal ? 'Добавлено в избранное' : 'Удалено из избранного', 'info'); // Уведомляем пользователя
        } catch (err) { // При ошибке
            player.showToast(err.message || 'Не удалось обновить избранное', 'error'); // Показываем ошибку
        } // Конец try-catch
    } // Конец toggleFavorite

    // Удаляет один трек с сервера (и из файла, и из базы) и обновляет сетку
    async function deleteTrack(id) { // Удаление одного трека по ID
        try { // Отправляем DELETE-запрос
            const res = await fetch(`/api/user-tracks/${id}`, { method: 'DELETE' }); // Запрос на удаление
            const data = await res.json().catch(() => ({})); // Читаем ответ
            if (!res.ok) throw new Error(data.error || 'Ошибка удаления'); // Проверяем ошибку

            tracks = tracks.filter(t => Number(t.id) !== Number(id)); // Убираем трек из локального массива
            renderTabs(); // Обновляем счётчики вкладок
            filterLibrary(); // Перерисовываем сетку
            player.syncTracks(filteredTracks.length ? filteredTracks : tracks); // Убираем трек из очереди плеера
            player.showToast('Трек удалён', 'success'); // Уведомляем об успехе
        } catch (err) { // При ошибке
            player.showToast(err.message || 'Ошибка удаления трека', 'error'); // Показываем сообщение
        } // Конец try-catch
    } // Конец deleteTrack

    // Модальные окна (редактирование тегов и подтверждение очистки)
    function openEditModal(id) { // Открывает форму редактирования тегов конкретного трека
        const track = tracks.find(t => Number(t.id) === Number(id)); // Ищем трек по ID
        if (!track) return; // Если не найден — выходим
        document.getElementById('editTrackId').value = String(track.id); // Записываем ID в скрытое поле
        document.getElementById('editTrackTitle').value = track.title || ''; // Подставляем текущее название
        document.getElementById('editTrackArtist').value = track.artist && track.artist !== 'Неизвестный исполнитель' ? track.artist : ''; // Подставляем артиста (если не заглушка)
        document.getElementById('editTrackAlbum').value = track.album && track.album !== 'Локальный файл' ? track.album : ''; // Подставляем альбом (если не заглушка)
        document.getElementById('editTrackModal').classList.add('active'); // Показываем модальное окно
        document.getElementById('editTrackTitle').focus(); // Ставим курсор в поле названия
    } // Конец openEditModal

    function closeEditModal() { // Закрывает модалку редактирования тегов
        document.getElementById('editTrackModal').classList.remove('active'); // Убираем класс active
    } // Конец closeEditModal

    function openClearModal() { // Открывает окно подтверждения полной очистки медиатеки
        if (!tracks.length) return player.showToast('Библиотека уже пуста', 'info'); // Нечего удалять
        document.getElementById('confirmClearModal').classList.add('active'); // Показываем модалку подтверждения
    } // Конец openClearModal

    function closeClearModal() { // Закрывает модалку очистки
        document.getElementById('confirmClearModal').classList.remove('active'); // Убираем класс active
    } // Конец closeClearModal

    async function confirmClearAllTracks() { // Удаляет ВСЕ треки после нажатия «Удалить всё»
        const confirmBtn = document.getElementById('confirmClearBtn'); // Кнопка подтверждения
        confirmBtn.disabled = true; // Блокируем кнопку от повторных нажатий
        try { // Отправляем DELETE на /api/user-tracks
            const res = await fetch('/api/user-tracks', { method: 'DELETE' }); // Запрос на полную очистку
            const data = await res.json().catch(() => ({})); // Читаем ответ
            if (!res.ok) throw new Error(data.error || 'Ошибка очистки'); // Проверяем ошибку

            tracks = []; // Очищаем массив треков
            renderTabs(); // Обнуляем счётчики на вкладках
            filterLibrary(); // Показываем пустую библиотеку
            player.syncTracks([]); // Останавливаем плеер и чистим очередь
            closeClearModal(); // Закрываем модалку
            player.showToast('Библиотека очищена', 'success'); // Уведомляем пользователя
        } catch (err) { // При ошибке
            player.showToast(err.message || 'Ошибка очистки библиотеки', 'error'); // Показываем ошибку
        } finally { // В любом случае
            confirmBtn.disabled = false; // Возвращаем активность кнопке
        } // Конец try-catch-finally
    } // Конец confirmClearAllTracks

    // Запускает один случайный трек из текущего списка
    function playRandomTrack() { // Кнопка «Случайный трек»
        const pool = filteredTracks.length ? filteredTracks : tracks; // Берём отфильтрованный список (или всю библиотеку)
        if (!pool.length) return player.showToast('Библиотека пуста', 'error'); // Если треков нет — сообщаем
        const current = player.getCurrentTrack(); // Узнаём текущий трек
        let idx = Math.floor(Math.random() * pool.length); // Выбираем случайный индекс
        if (pool.length > 1 && current && Number(pool[idx].id) === Number(current.id)) idx = (idx + 1) % pool.length; // Избегаем повтора того же трека
        player.playTrack(pool[idx], pool); // Запускаем выбранный трек
    } // Конец playRandomTrack

    // Включает режим перемешивания и запускает случайный микс
    function playRandomPlaylist() { // Кнопка «Случайный микс»
        const pool = filteredTracks.length ? filteredTracks : tracks; // Список треков для микса
        if (!pool.length) return player.showToast('Библиотека пуста', 'error'); // Проверка на пустоту
        player.setShuffle(true); // Включаем режим Shuffle в плеере
        player.playTrack(pool[Math.floor(Math.random() * pool.length)], pool); // Стартуем со случайного трека
        player.showToast('Случайный микс запущен!', 'success'); // Показываем тост
    } // Конец playRandomPlaylist

    // ==================== Обработчики событий ====================

    document.getElementById('uploadFilesBtn').addEventListener('click', () => document.getElementById('fileInput').click()); // Кнопка «Загрузить музыку» открывает выбор файлов
    document.getElementById('randomTrackBtn').addEventListener('click', playRandomTrack); // Клик «Случайный трек»
    document.getElementById('randomPlaylistBtn').addEventListener('click', playRandomPlaylist); // Клик «Случайный микс»
    document.getElementById('clearAllBtn').addEventListener('click', openClearModal); // Клик «Очистить всё»

    document.getElementById('libraryTabs').addEventListener('click', (e) => { // Переключение вкладок «Все / Избранное»
        const tabBtn = e.target.closest('.tab-pill[data-tab]'); // Ищем нажатую вкладку
        if (!tabBtn) return; // Если мимо — выходим
        activeTab = tabBtn.getAttribute('data-tab'); // Запоминаем выбранную вкладку
        renderTabs(); // Перерисовываем активный стиль вкладки
        filterLibrary(); // Фильтруем карточки под новую вкладку
    }); // Конец обработчика вкладок

    document.getElementById('trackSearchInput').addEventListener('input', filterLibrary); // Живой поиск по мере ввода текста
    document.getElementById('sortSelect').addEventListener('change', () => { // Смена порядка сортировки
        filterLibrary(); // Пересортируем карточки
        player.setQueue(filteredTracks); // Обновляем очередь плеера в том же порядке
    }); // Конец обработчика сортировки

    tracksContainer.addEventListener('click', (e) => { // Делегирование кликов по карточкам и их кнопкам
        const actionBtn = e.target.closest('.track-action-btn[data-action]'); // Проверяем, нажали ли на сердечко/карандаш/корзину
        if (actionBtn) { // Если нажали на кнопку действия
            e.stopPropagation(); // Не даём клику дойти до карточки (чтобы трек не включался)
            const action = actionBtn.getAttribute('data-action'); // Тип действия
            const id = Number(actionBtn.getAttribute('data-id')); // ID трека
            if (action === 'favorite') toggleFavorite(id); // Переключаем избранное
            else if (action === 'edit') openEditModal(id); // Открываем редактор тегов
            else if (action === 'delete') deleteTrack(id); // Удаляем трек
            return; // Выходим
        } // Конец обработки кнопок карточки
        const card = e.target.closest('.track-card[data-track-id]'); // Клик по самой карточке трека
        if (!card) return; // Если кликнули мимо — выходим
        const id = Number(card.getAttribute('data-track-id')); // ID выбранного трека
        const track = filteredTracks.find(t => Number(t.id) === id) || tracks.find(t => Number(t.id) === id); // Находим объект трека
        if (!track) return; // Если не найден — выходим

        const current = player.getCurrentTrack(); // Смотрим, что сейчас играет
        if (current && Number(current.id) === id) player.togglePlay(); // Клик по играющему треку ставит/снимает паузу
        else player.playTrack(track, filteredTracks.length ? filteredTracks : tracks); // Иначе запускаем выбранный трек
    }); // Конец обработчика сетки треков

    // Кнопки управления большим плеером
    playBtn.addEventListener('click', () => { playBtn.blur(); player.togglePlay(); }); // Play / Pause (blur убирает фокус для Space)
    prevBtn.addEventListener('click', () => { prevBtn.blur(); player.prev(); }); // Предыдущий трек
    nextBtn.addEventListener('click', () => { nextBtn.blur(); player.next(); }); // Следующий трек
    shuffleBtn.addEventListener('click', () => { // Кнопка «Перемешать»
        shuffleBtn.blur(); // Снимаем фокус
        const enabled = player.toggleShuffle(); // Переключаем режим в плеере
        player.showToast(enabled ? 'Режим перемешивания включён' : 'Режим перемешивания выключен', 'info'); // Показываем подсказку
    }); // Конец shuffleBtn
    repeatBtn.addEventListener('click', () => { // Кнопка «Повтор» (выкл -> все -> один)
        repeatBtn.blur(); // Снимаем фокус
        const mode = player.cycleRepeat(); // Переключаем режим по кругу
        const msg = mode === 'one' ? 'Повтор одного трека' : (mode === 'all' ? 'Повтор всей очереди' : 'Повтор выключен'); // Текст уведомления
        player.showToast(msg, 'info'); // Показываем тост
    }); // Конец repeatBtn
    volumeIconBtn.addEventListener('click', () => { volumeIconBtn.blur(); player.toggleMute(); }); // Вкл/выкл звука
    volumeSlider.addEventListener('input', (e) => player.setVolume(parseFloat(e.target.value))); // Изменение громкости ползунком

    // Перемотка кликом или перетаскиванием по большой полосе прогресса
    function calcMainRatio(e) { // Вычисляет долю (0..1), куда пользователь нажал на полосе
        const rect = progressBar.getBoundingClientRect(); // Координаты и ширина полосы на экране
        return rect.width ? Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)) : 0; // Ограничиваем от 0 до 1
    } // Конец calcMainRatio

    progressBar.addEventListener('mousedown', (e) => { // Начало перетаскивания ползунка
        const state = player.getState(); // Берём состояние плеера
        if (!state.track) return; // Если трек не выбран — не перематываем
        isMainProgressDragging = true; // Включаем режим перетаскивания
        progressBar.classList.add('dragging'); // Увеличиваем полосу стилем
        const ratio = calcMainRatio(e); // Позиция курсора
        progressFill.style.width = `${ratio * 100}%`; // Двигаем полоску визуально
        if (state.duration > 0) currentTimeEl.textContent = player.formatTime(ratio * state.duration); // Показываем целевое время
    }); // Конец mousedown

    window.addEventListener('mousemove', (e) => { // Движение мыши во время перетаскивания
        if (!isMainProgressDragging) return; // Если не тянем — выходим
        const state = player.getState(); // Состояние плеера
        const ratio = calcMainRatio(e); // Текущая доля
        progressFill.style.width = `${ratio * 100}%`; // Обновляем ширину полосы
        if (state.duration > 0) currentTimeEl.textContent = player.formatTime(ratio * state.duration); // Обновляем таймер
    }); // Конец mousemove

    window.addEventListener('mouseup', (e) => { // Отпускание кнопки мыши — применяем перемотку
        if (!isMainProgressDragging) return; // Если не было перетаскивания — выходим
        isMainProgressDragging = false; // Выключаем режим перетаскивания
        progressBar.classList.remove('dragging'); // Возвращаем обычный вид полосы
        player.seek(calcMainRatio(e)); // Перематываем <audio> на выбранную позицию
    }); // Конец mouseup

    // Форма редактирования тегов трека
    document.getElementById('closeEditModalBtn').addEventListener('click', closeEditModal); // Крестик закрытия
    document.getElementById('cancelEditBtn').addEventListener('click', closeEditModal); // Кнопка «Отмена»
    document.getElementById('editTrackModal').addEventListener('click', (e) => { // Клик по фону вокруг окна
        if (e.target === e.currentTarget) closeEditModal(); // Закрываем модалку
    }); // Конец клика по оверлею

    document.getElementById('editTrackForm').addEventListener('submit', async (e) => { // Отправка формы редактирования тегов
        e.preventDefault(); // Отменяем стандартную перезагрузку страницы
        const id = Number(document.getElementById('editTrackId').value); // ID трека
        const title = document.getElementById('editTrackTitle').value.trim(); // Новое название
        const artist = document.getElementById('editTrackArtist').value.trim(); // Новый артист
        const album = document.getElementById('editTrackAlbum').value.trim(); // Новый альбом
        if (!title) return player.showToast('Введите название трека', 'error'); // Название обязательно

        const saveBtn = document.getElementById('saveEditBtn'); // Кнопка «Сохранить»
        saveBtn.disabled = true; // Блокируем на время запроса
        try { // Отправляем PATCH-запрос на сервер
            const res = await fetch(`/api/user-tracks/${id}`, { // Адрес трека
                method: 'PATCH', // Метод обновления
                headers: { 'Content-Type': 'application/json' }, // Формат JSON
                body: JSON.stringify({ title, artist, album }) // Новые поля
            }); // Ждём ответ
            const data = await res.json().catch(() => ({})); // Разбираем JSON
            if (!res.ok) throw new Error(data.error || 'Ошибка сохранения'); // Проверка статуса

            const idx = tracks.findIndex(t => Number(t.id) === id); // Находим трек в массиве
            if (idx !== -1 && data.track) tracks[idx] = data.track; // Обновляем данные трека локально
            filterLibrary(); // Перерисовываем карточки
            player.syncTracks(filteredTracks.length ? filteredTracks : tracks); // Обновляем название в плеере, если он сейчас играет
            closeEditModal(); // Закрываем модалку
            player.showToast('Теги трека обновлены', 'success'); // Уведомляем пользователя
        } catch (err) { // При ошибке сохранения
            player.showToast(err.message || 'Не удалось сохранить изменения', 'error'); // Показываем ошибку
        } finally { // В любом случае
            saveBtn.disabled = false; // Разблокируем кнопку
        } // Конец try-catch-finally
    }); // Конец submit формы

    // Модальное окно очистки всей медиатеки
    document.getElementById('closeClearModalBtn').addEventListener('click', closeClearModal); // Крестик закрытия
    document.getElementById('cancelClearBtn').addEventListener('click', closeClearModal); // Кнопка «Отмена»
    document.getElementById('confirmClearBtn').addEventListener('click', confirmClearAllTracks); // Кнопка «Удалить всё»
    document.getElementById('confirmClearModal').addEventListener('click', (e) => { // Клик по тёмному фону
        if (e.target === e.currentTarget) closeClearModal(); // Закрываем окно
    }); // Конец клика по оверлею

    document.addEventListener('keydown', (e) => { // Закрытие любых открытых модалок по клавише Escape
        if (e.key === 'Escape') { // Если нажали Escape
            closeEditModal(); // Закрываем редактор тегов
            closeClearModal(); // Закрываем подтверждение очистки
        } // Конец проверки Escape
    }); // Конец keydown

    // Выбор файлов кнопкой и перетаскивание на страницу (Drag & Drop)
    document.getElementById('fileInput').addEventListener('change', (e) => { // Срабатывает после выбора файлов в окне ОС
        if (e.target.files.length > 0) { // Если выбрали хотя бы 1 файл
            uploadFiles(e.target.files); // Загружаем их на сервер
            e.target.value = ''; // Сбрасываем input, чтобы можно было выбрать тот же файл повторно
        } // Конец проверки files
    }); // Конец change

    dropZone.addEventListener('click', () => document.getElementById('fileInput').click()); // Клик по зоне перетаскивания открывает выбор файлов
    dropZone.addEventListener('keydown', (e) => { // Поддержка Enter и Пробела для зоны загрузки
        if (e.key === 'Enter' || e.key === ' ') { // Если нажали Enter или Space
            e.preventDefault(); // Отменяем прокрутку страницы от пробела
            document.getElementById('fileInput').click(); // Открываем выбор файлов
        } // Конец проверки клавиши
    }); // Конец keydown на dropZone

    document.body.addEventListener('dragover', (e) => { // Когда файлы перетаскивают над страницей
        e.preventDefault(); // Разрешаем сброс файлов (иначе браузер просто откроет файл)
        dropZone.classList.add('drag-over'); // Подсвечиваем зону пунктиром
    }); // Конец dragover
    document.body.addEventListener('dragleave', (e) => { // Когда курсор с файлами ушёл со страницы
        if (!e.relatedTarget || !document.body.contains(e.relatedTarget)) dropZone.classList.remove('drag-over'); // Снимаем подсветку
    }); // Конец dragleave
    document.body.addEventListener('drop', (e) => { // Когда пользователь отпустил файлы на страницу
        e.preventDefault(); // Отменяем открытие файла браузером
        dropZone.classList.remove('drag-over'); // Убираем подсветку
        if (e.dataTransfer && e.dataTransfer.files.length > 0) uploadFiles(e.dataTransfer.files); // Загружаем брошенные файлы
    }); // Конец drop

    // Подписываемся на события глобального плеера и загружаем медиатеку при открытии страницы
    window.addEventListener('amethyst:statechange', syncMainPlayerUI); // Обновляем большой плеер при смене трека/паузы
    window.addEventListener('amethyst:timeupdate', syncMainProgressUI); // Обновляем полосу прогресса каждую секунду

    syncMainPlayerUI(); // Сразу синхронизируем большой плеер с сохранённым состоянием
    loadLibrary(); // Загружаем треки с сервера
})(); // Конец замыкания
