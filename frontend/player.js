/**
 * Amethyst Music — Общий аудиоплеер (парящая панель внизу экрана) и базовые утилиты.
 * Подключается на всех страницах: рисует нижний плеер с очередью, управляет <audio>,
 * сохраняет текущий трек и громкость в localStorage и даёт общий набор функций другим скриптам.
 */
(function () { // Замыкание, чтобы внутренние переменные плеера не были видны снаружи
    const STORAGE_KEY = 'amethyst_player_state'; // Ключ в localStorage, где хранится состояние плеера

    // Общий набор SVG-иконок, чтобы не дублировать их в HTML и соседних скриптах
    const ICONS = { // Словарь векторных иконок
        shuffle: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>', // Иконка перемешивания
        prev: '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/></svg>', // Иконка «Предыдущий»
        next: '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg>', // Иконка «Следующий»
        play: '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.14v14l11-7-11-7z"/></svg>', // Иконка Play
        pause: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>', // Иконка Pause
        repeat: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>', // Иконка повтора очереди
        repeatOne: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/><path d="M11 10h1v4"/></svg>', // Иконка повтора 1 трека (с единичкой)
        volumeHigh: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>', // Громкий звук
        volumeLow: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>', // Тихий звук
        volumeMute: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>', // Звук выключен
        queue: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>', // Иконка списка очереди
        library: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>', // Иконка медиатеки
        note: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>' // Иконка ноты (заглушка обложки)
    }; // Конец набора иконок

    // ==================== Общие утилиты ====================

    // Заменяет опасные символы (<, >, &, кавычки) на HTML-коды, чтобы названия из файлов не ломали разметку
    function escapeHtml(text) { // Защита от XSS при вставке строк в innerHTML
        if (text === null || text === undefined) return ''; // Пустые значения превращаем в пустую строку
        return String(text) // Приводим к строке
            .replace(/&/g, '&amp;') // Экранируем амперсанд
            .replace(/</g, '&lt;') // Экранируем открывающую скобку тега
            .replace(/>/g, '&gt;') // Экранируем закрывающую скобку тега
            .replace(/"/g, '&quot;') // Экранируем двойные кавычки
            .replace(/'/g, '&#39;'); // Экранируем одинарные кавычки
    } // Конец escapeHtml

    // Переводит секунды в строку вида M:SS (например, 125 -> "2:05")
    function formatTime(sec) { // Форматирование времени трека
        if (typeof sec !== 'number' || !Number.isFinite(sec) || sec < 0) return '0:00'; // Защита от NaN и отрицательных чисел
        const m = Math.floor(sec / 60); // Целые минуты
        const s = Math.floor(sec % 60); // Оставшиеся секунды
        return `${m}:${s < 10 ? '0' : ''}${s}`; // Дописываем ведущий ноль, если секунд меньше 10
    } // Конец formatTime

    // Преобразует имя обложки в рабочий URL (/uploads/ для вырезанных из MP3, /images/ для каталога)
    function getCoverUrl(cover) { // Определяет правильную папку для картинки
        if (!cover || typeof cover !== 'string') return ''; // Если обложки нет — возвращаем пустоту
        const trimmed = cover.trim(); // Убираем случайные пробелы
        if (!trimmed) return ''; // Если строка пустая — выходим
        if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('/')) { // Если уже готовый URL или путь
            return trimmed; // Возвращаем как есть
        } // Конец проверки готового URL
        if (trimmed.startsWith('cover-')) { // Картинки, вырезанные из загруженных треков, лежат в uploads/
            return `/uploads/${encodeURIComponent(trimmed)}`; // Ссылка на /uploads/
        } // Конец проверки cover-
        return `/images/${encodeURIComponent(trimmed)}`; // Стандартные обложки альбомов и фото артистов лежат в /images/
    } // Конец getCoverUrl

    // Возвращает ссылку на аудиофайл трека в папке /uploads/
    function getTrackUrl(track) { // Строит URL для тега <audio>
        if (!track) return ''; // Если трек не передан
        if (track.url) return track.url; // Если задан прямой URL
        if (track.filename) return `/uploads/${encodeURIComponent(track.filename)}`; // Обычный путь к загруженному файлу
        return ''; // Если данных нет
    } // Конец getTrackUrl

    // Проверяет, один и тот же ли это трек (по id или по имени файла)
    function isSameTrack(a, b) { // Удобное сравнение двух объектов треков
        if (!a || !b) return false; // Если хотя бы одного нет — разные
        if (a.id != null && b.id != null) return Number(a.id) === Number(b.id); // Сравниваем по ID из базы
        if (a.filename && b.filename) return a.filename === b.filename; // Либо по имени файла
        return false; // Иначе разные
    } // Конец isSameTrack

    let toastHideTimer = null; // Таймер начала скрытия всплывающего уведомления
    let toastClearTimer = null; // Таймер полной очистки классов уведомления

    // Показывает всплывающее уведомление в правом нижнем углу на 3.2 секунды
    function showToast(message, type = 'success') { // type: 'success' | 'error' | 'info'
        if (!document.body) return; // Если DOM ещё не готов — выходим
        let toast = document.getElementById('amethystToast'); // Ищем существующий элемент тоста
        if (!toast) { // Если его ещё нет на странице — создаём
            toast = document.createElement('div'); // Создаём div
            toast.id = 'amethystToast'; // Задаём ID
            toast.className = 'amethyst-toast'; // Базовый CSS-класс
            toast.setAttribute('role', 'status'); // Для доступности (скринридеры)
            toast.setAttribute('aria-live', 'polite'); // Не прерывает чтение экрана
            document.body.appendChild(toast); // Добавляем в конец body
        } // Конец создания тоста

        clearTimeout(toastHideTimer); // Отменяем предыдущий таймер скрытия
        clearTimeout(toastClearTimer); // Отменяем предыдущий таймер сброса
        toast.textContent = message; // Записываем текст уведомления
        toast.className = `amethyst-toast show ${type}`; // Показываем тост с нужным цветом рамки

        toastHideTimer = setTimeout(() => { // Через 3.2 сек запускаем анимацию исчезновения
            toast.classList.add('hiding'); // Добавляем класс плавного ухода
            toastClearTimer = setTimeout(() => { // Ещё через 0.25 сек полностью прячем элемент
                toast.className = 'amethyst-toast'; // Сбрасываем классы
            }, 250); // Длительность анимации ухода
        }, 3200); // Время показа уведомления
    } // Конец showToast

    // Мобильное меню (кнопка-бургер в шапке)
    function initNavbar() { // Настраивает открытие/закрытие меню на узких экранах
        const btn = document.querySelector('.hamburger'); // Кнопка с тремя полосками
        const nav = document.getElementById('navLinks'); // Список ссылок навигации
        if (!btn || !nav) return; // Если на странице нет шапки — выходим

        function setOpen(open) { // Переключает состояние меню (открыто/закрыто)
            btn.classList.toggle('active', open); // Анимируем бургер в крестик
            nav.classList.toggle('open', open); // Выдвигаем/прячем панель ссылок
            btn.setAttribute('aria-expanded', open ? 'true' : 'false'); // Обновляем атрибут доступности
        } // Конец setOpen

        btn.addEventListener('click', (e) => { // Клик по бургеру
            e.stopPropagation(); // Не передаём клик на document
            setOpen(!nav.classList.contains('open')); // Инвертируем текущее состояние
        }); // Конец клика по кнопке
        nav.addEventListener('click', (e) => { // Клик по ссылке внутри меню
            if (e.target.closest('a')) setOpen(false); // Закрываем меню после перехода
        }); // Конец клика по меню
        document.addEventListener('click', (e) => { // Клик в любом месте мимо шапки
            if (nav.classList.contains('open') && !e.target.closest('.navbar')) setOpen(false); // Закрываем меню
        }); // Конец клика по документу
        document.addEventListener('keydown', (e) => { // Нажатие Escape
            if (e.key === 'Escape' && nav.classList.contains('open')) setOpen(false); // Закрываем меню
        }); // Конец keydown
    } // Конец initNavbar

    // ==================== Состояние аудио-движка ====================

    let audio = null; // Объект HTMLAudioElement, который реально играет звук
    let queue = []; // Текущая очередь воспроизведения (массив треков)
    let currentIndex = -1; // Индекс текущего трека в очереди (-1, если не в очереди)
    let currentTrack = null; // Объект играющего (или стоящего на паузе) трека
    let isPlayingState = false; // Играет ли музыка прямо сейчас
    let isShuffle = false; // Включён ли режим случайного порядка
    let repeatMode = 'none'; // Режим повтора: 'none' (выкл) | 'all' (вся очередь) | 'one' (один трек)
    let volumeState = 0.7; // Текущая громкость (от 0 до 1)
    let prevVolume = 0.7; // Громкость до нажатия Mute, чтобы вернуться к ней
    let isMuted = false; // Выключен ли звук кнопкой Mute
    let pendingSeekTime = 0; // На какую секунду перемотать, когда <audio> загрузит метаданные
    let isDragging = false; // Тянет ли пользователь полосу перемотки мини-плеера
    let shufflePlayedIds = new Set(); // Уже проигранные ID в режиме shuffle, чтобы не повторялись
    let dom = {}; // Кэш DOM-элементов нижнего плеера

    // Возвращает длительность трека в секундах (сначала из самого <audio>, а если ещё не загрузилось — из БД)
    function getDurationSeconds() { // Общая длительность текущего трека
        if (audio && Number.isFinite(audio.duration) && audio.duration > 0) return audio.duration; // Берём точную длительность из файла
        if (currentTrack && Number(currentTrack.duration) > 0) return Number(currentTrack.duration); // Запасной вариант из базы данных
        return 0; // Если неизвестно — 0
    } // Конец getDurationSeconds

    // Возвращает текущую секунду воспроизведения (учитывая отложенную перемотку до загрузки файла)
    function getCurrentSeconds() { // Текущая позиция трека
        if (audio && audio.src && Number.isFinite(audio.currentTime)) { // Если аудио загружено
            return audio.currentTime > 0 ? audio.currentTime : (pendingSeekTime || 0); // Берём currentTime или отложенную секунду
        } // Конец проверки audio.src
        return pendingSeekTime || 0; // Иначе возвращаем отложенную секунду
    } // Конец getCurrentSeconds

    // Сохраняет текущий трек, секунду, громкость и режимы в localStorage браузера
    function saveState() { // Нужно, чтобы при переходе между страницами музыка продолжала с того же места
        const state = { // Собираем объект состояния
            track: currentTrack ? { // Сохраняем основные поля текущего трека
                id: currentTrack.id, // ID трека
                title: currentTrack.title, // Название
                artist: currentTrack.artist, // Исполнитель
                album: currentTrack.album, // Альбом
                cover: currentTrack.cover, // Обложка
                filename: currentTrack.filename || null, // Имя аудиофайла
                duration: currentTrack.duration || 0 // Длительность
            } : null, // Или null, если трек не выбран
            time: getCurrentSeconds(), // Текущая секунда
            wasPlaying: isPlayingState, // Играл ли трек в момент сохранения
            savedAt: Date.now(), // Время сохранения (чтобы не автозапускать через час)
            volume: volumeState, // Громкость
            prevVolume, // Предыдущая громкость до mute
            isMuted, // Флаг mute
            isShuffle, // Флаг перемешивания
            repeatMode // Режим повтора
        }; // Конец объекта состояния
        try { // Пишем в localStorage (try-catch на случай режима инкогнито/переполнения)
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); // Сериализуем в JSON
        } catch (e) {} // Игнорируем ошибку доступа к хранилищу
    } // Конец saveState

    // Читает сохранённое состояние плеера из localStorage (или null, если его нет/повреждено)
    function restoreState() { // Вызывается при открытии любой страницы
        try { // Безопасное чтение и парсинг JSON
            const raw = localStorage.getItem(STORAGE_KEY); // Достаём строку из localStorage
            return raw ? JSON.parse(raw) : null; // Парсим JSON, если строка есть
        } catch (e) { // Если JSON битый
            return null; // Возвращаем null
        } // Конец try-catch
    } // Конец restoreState

    // Собирает снимок текущего состояния плеера для других скриптов (index.js, music.js, artists.js)
    function getPublicState() { // Публичный объект состояния без прямого доступа к внутренним переменным
        return { // Возвращаем актуальные поля
            track: currentTrack, // Текущий трек
            index: currentIndex, // Индекс в очереди
            queue, // Очередь треков
            isPlaying: isPlayingState, // Играет ли сейчас
            isShuffle, // Перемешивание
            repeatMode, // Режим повтора
            volume: isMuted ? 0 : volumeState, // Эффективная громкость (0 при mute)
            rawVolume: volumeState, // Исходная громкость
            isMuted, // Выключен ли звук
            currentTime: getCurrentSeconds(), // Текущая секунда
            duration: getDurationSeconds() // Длительность
        }; // Конец объекта снимка
    } // Конец getPublicState

    // Сообщает другим скриптам (на index.html, artists.html, music.html), что состояние плеера изменилось
    function emit(name) { // Отправляет пользовательское событие на window
        window.dispatchEvent(new CustomEvent(name, { detail: getPublicState() })); // События amethyst:statechange и amethyst:timeupdate
    } // Конец emit

    // ==================== Обновление интерфейса мини-плеера ====================

    // Отрисовывает обложку трека в элементе, а если картинки нет — ставит иконку ноты
    function renderCover(el, cover) { // Используется и для плеера, и для строк очереди
        if (!el) return; // Если элемента нет — выходим
        el.innerHTML = ''; // Очищаем старую картинку/иконку
        const src = getCoverUrl(cover); // Получаем URL обложки
        if (!src) { // Если обложки нет
            el.innerHTML = ICONS.note; // Вставляем иконку ноты
            return; // Выходим
        } // Конец проверки src
        const img = document.createElement('img'); // Создаём <img>
        img.src = src; // Задаём адрес картинки
        img.alt = 'Обложка трека'; // Alt-текст
        img.addEventListener('error', () => { el.innerHTML = ICONS.note; }); // Если картинка не загрузилась — меняем на ноту
        el.appendChild(img); // Добавляем картинку в контейнер
    } // Конец renderCover

    function updatePlayButtonIcon() { // Меняет иконку главной кнопки Play/Pause в мини-плеере
        if (dom.playBtn) dom.playBtn.innerHTML = isPlayingState ? ICONS.pause : ICONS.play; // Пауза если играет, Play если стоит
    } // Конец updatePlayButtonIcon

    // Синхронизирует ползунок громкости, фиолетовую полоску заполнения и иконку динамика
    function updateVolumeUI() { // Обновляет визуал громкости в мини-плеере
        if (!dom.volSlider || !dom.volIcon) return; // Если элементы не найдены — выходим
        const effective = isMuted ? 0 : volumeState; // Реальная громкость с учётом mute
        dom.volSlider.value = String(effective); // Двигаем ползунок
        const pct = Math.round(effective * 100); // Процент заполнения
        dom.volSlider.style.background = `linear-gradient(to right, #a855f7 ${pct}%, rgba(255,255,255,0.14) ${pct}%)`; // Красим трек ползунка

        if (effective <= 0.01) dom.volIcon.innerHTML = ICONS.volumeMute; // Иконка перечёркнутого динамика
        else if (effective < 0.5) dom.volIcon.innerHTML = ICONS.volumeLow; // Одна волна
        else dom.volIcon.innerHTML = ICONS.volumeHigh; // Две волны
    } // Конец updateVolumeUI

    // Обновляет подсветку и подсказки кнопок «Перемешать» и «Повтор»
    function updateModeButtonsUI() { // Синхронизирует кнопки shuffle и repeat
        if (dom.shuffleBtn) { // Если кнопка перемешивания есть
            dom.shuffleBtn.classList.toggle('active', isShuffle); // Подсвечиваем, если включено
            dom.shuffleBtn.setAttribute('aria-pressed', isShuffle ? 'true' : 'false'); // Для доступности
        } // Конец shuffleBtn
        if (dom.repeatBtn) { // Если кнопка повтора есть
            dom.repeatBtn.classList.toggle('active', repeatMode !== 'none'); // Подсвечиваем при 'all' или 'one'
            dom.repeatBtn.innerHTML = repeatMode === 'one' ? ICONS.repeatOne : ICONS.repeat; // Меняем иконку для режима 'one'
            dom.repeatBtn.title = repeatMode === 'one' // Подсказка при наведении
                ? 'Повтор одного трека' // Для 'one'
                : (repeatMode === 'all' ? 'Повтор всей очереди' : 'Повтор выключен'); // Для 'all' и 'none'
        } // Конец repeatBtn
    } // Конец updateModeButtonsUI

    // Обновляет таймеры (0:00) и ширину полосы прогресса в мини-плеере
    function updateProgressUI() { // Вызывается каждую долю секунды при воспроизведении
        if (!dom.progressFill || !dom.currentTimeEl || !dom.totalTimeEl) return; // Проверка элементов
        const dur = getDurationSeconds(); // Общая длительность
        const cur = getCurrentSeconds(); // Текущая позиция
        dom.totalTimeEl.textContent = formatTime(dur); // Пишем общую длительность справа
        dom.currentTimeEl.textContent = formatTime(cur); // Пишем текущее время слева
        if (!isDragging) { // Если пользователь сейчас не тянет ползунок мышкой
            const pct = dur > 0 ? Math.max(0, Math.min(100, (cur / dur) * 100)) : 0; // Вычисляем процент
            dom.progressFill.style.width = `${pct}%`; // Двигаем полоску
        } // Конец проверки isDragging
    } // Конец updateProgressUI

    // Перерисовывает выпадающий список очереди воспроизведения
    function renderQueueList() { // Заполняет всплывающее окно #bbpQueueList
        if (dom.queueCount) dom.queueCount.textContent = queue.length > 0 ? String(queue.length) : ''; // Пишем число треков на кнопке «Очередь»
        if (!dom.queueList) return; // Если списка нет — выходим
        dom.queueList.textContent = ''; // Очищаем старый список

        if (!queue.length) { // Если очередь пуста
            const empty = document.createElement('div'); // Создаём заглушку
            empty.className = 'bbp-queue-empty'; // Класс пустой очереди
            empty.textContent = 'Очередь пуста'; // Текст
            dom.queueList.appendChild(empty); // Вставляем в список
            return; // Выходим
        } // Конец ветки пустой очереди

        queue.forEach((item, idx) => { // Создаём строку для каждого трека в очереди
            const row = document.createElement('div'); // Контейнер строки
            const active = currentTrack && isSameTrack(item, currentTrack); // Проверяем, играет ли этот трек
            row.className = `bbp-queue-item${active ? ' active' : ''}`; // Подсвечиваем активную строку
            row.setAttribute('data-q-index', String(idx)); // Индекс трека для запуска по клику

            const num = document.createElement('span'); // Колонка номера / эквалайзера
            num.className = 'bbp-queue-num'; // Класс номера
            if (active && isPlayingState) { // Если трек активен и играет
                num.innerHTML = '<span class="amethyst-eq"><span></span><span></span><span></span></span>'; // Показываем анимацию эквалайзера
            } else { // Иначе
                num.textContent = String(idx + 1); // Пишем порядковый номер
            } // Конец колонки номера

            const thumb = document.createElement('div'); // Мини-обложка в строке очереди
            thumb.className = 'bbp-queue-thumb'; // Класс мини-обложки
            renderCover(thumb, item.cover); // Рисуем картинку или ноту

            const meta = document.createElement('div'); // Блок названия и исполнителя
            meta.className = 'bbp-queue-meta'; // Класс метаданных
            const title = document.createElement('div'); // Название трека
            title.className = 'bbp-queue-title'; // Класс названия
            title.textContent = item.title || item.filename || 'Без названия'; // Безопасная вставка через textContent
            const artist = document.createElement('div'); // Исполнитель
            artist.className = 'bbp-queue-artist'; // Класс артиста
            artist.textContent = item.artist || 'Неизвестный исполнитель'; // Текст артиста

            meta.append(title, artist); // Собираем название и артиста
            row.append(num, thumb, meta); // Собираем всю строку
            dom.queueList.appendChild(row); // Добавляем строку в список очереди
        }); // Конец перебора очереди
    } // Конец renderQueueList

    function updateTrackUI(track) { // Обновляет левую часть мини-плеера и кнопки при смене трека
        if (!dom.titleEl || !dom.artistEl) return; // Проверка элементов
        if (!track) { // Если трек сброшен
            dom.titleEl.textContent = 'Выберите трек'; // Текст по умолчанию
            dom.artistEl.textContent = 'Amethyst Music'; // Подзаголовок по умолчанию
            renderCover(dom.coverEl, ''); // Иконка ноты
            if (dom.coverEl) dom.coverEl.classList.remove('playing'); // Убираем свечение обложки
        } else { // Если трек выбран
            dom.titleEl.textContent = track.title || track.filename || 'Без названия'; // Показываем название
            dom.artistEl.textContent = track.artist || 'Неизвестный исполнитель'; // Показываем артиста
            renderCover(dom.coverEl, track.cover); // Показываем обложку
        } // Конец ветки трека
        updatePlayButtonIcon(); // Обновляем Play/Pause
        updateProgressUI(); // Обновляем таймеры
        renderQueueList(); // Подсвечиваем трек в очереди
    } // Конец updateTrackUI

    function applyAudioVolume() { // Применяет текущую громкость к элементу <audio>
        if (audio) audio.volume = isMuted ? 0 : Math.max(0, Math.min(1, volumeState)); // Значение от 0 до 1
    } // Конец applyAudioVolume

    // Подставляет ссылку на аудиофайл в <audio> без лишней перезагрузки, если тот же трек уже загружен
    function loadTrackAudio(track, seekSec = 0) { // Подготавливает <audio> к воспроизведению трека
        if (!audio || !track) return; // Если нет плеера или трека — выходим
        const url = getTrackUrl(track); // Ссылка на файл в /uploads/
        if (!url) return; // Если ссылки нет — выходим
        pendingSeekTime = seekSec > 0 ? seekSec : 0; // Запоминаем секунду для отложенной перемотки
        if (audio.getAttribute('data-src') !== url) { // Если это новый файл
            audio.setAttribute('data-src', url); // Сохраняем URL в data-src
            audio.src = url; // Загружаем новый аудиофайл
        } else if (pendingSeekTime > 0 && Number.isFinite(audio.duration) && audio.duration > 0) { // Если файл уже загружен
            audio.currentTime = Math.min(pendingSeekTime, audio.duration); // Перематываем сразу
            pendingSeekTime = 0; // Сбрасываем отложенную перемотку
        } // Конец проверки data-src
    } // Конец loadTrackAudio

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
    `; // Шаблон нижней парящей панели

    const queuePopoverHtml = `
        <div id="bbpQueuePopover" class="bbp-queue-popover" role="dialog" aria-label="Очередь воспроизведения">
            <div class="bbp-queue-head">
                <span>Очередь воспроизведения</span>
                <button type="button" class="bbp-queue-close" id="bbpQueueClose" aria-label="Закрыть очередь">×</button>
            </div>
            <div class="bbp-queue-list" id="bbpQueueList"></div>
        </div>
    `; // Шаблон выпадающего окна очереди

    // ==================== Инициализация плеера и событий ====================

    function initPlayerLogic() { // Создаёт Audio-объект, привязывает все кнопки и восстанавливает состояние
        audio = new Audio(); // Создаём невидимый HTML5 аудиоплеер
        audio.preload = 'metadata'; // Подгружаем только метаданные (длительность), пока пользователь не нажал Play

        dom = { // Сохраняем ссылки на все элементы мини-плеера
            progressWrap: document.getElementById('bbpProgressWrap'), // Область полосы прогресса
            progressFill: document.getElementById('bbpProgressFill'), // Заполненная часть прогресса
            coverEl: document.getElementById('bbpCover'), // Обложка слева
            titleEl: document.getElementById('bbpTitle'), // Название трека
            artistEl: document.getElementById('bbpArtist'), // Имя артиста
            currentTimeEl: document.getElementById('bbpCurrentTime'), // Таймер текущего времени
            totalTimeEl: document.getElementById('bbpTotalTime'), // Таймер общей длительности
            playBtn: document.getElementById('bbpPlay'), // Кнопка Play/Pause
            prevBtn: document.getElementById('bbpPrev'), // Кнопка «Назад»
            nextBtn: document.getElementById('bbpNext'), // Кнопка «Вперёд»
            shuffleBtn: document.getElementById('bbpShuffle'), // Кнопка перемешивания
            repeatBtn: document.getElementById('bbpRepeat'), // Кнопка повтора
            volSlider: document.getElementById('bbpVolSlider'), // Ползунок громкости
            volIcon: document.getElementById('bbpVolIcon'), // Иконка динамика
            queueBtn: document.getElementById('bbpQueueBtn'), // Кнопка открытия очереди
            queueCount: document.getElementById('bbpQueueCount'), // Счётчик треков в очереди
            queuePopover: document.getElementById('bbpQueuePopover'), // Всплывающее окно очереди
            queueClose: document.getElementById('bbpQueueClose'), // Крестик закрытия очереди
            queueList: document.getElementById('bbpQueueList') // Список треков в очереди
        }; // Конец кэша DOM

        // Как только аудиофайл подгрузил длительность — применяем отложенную перемотку
        audio.addEventListener('loadedmetadata', () => { // Срабатывает, когда браузер узнал длительность файла
            if (pendingSeekTime > 0 && Number.isFinite(audio.duration) && audio.duration > 0) { // Если была отложенная секунда
                audio.currentTime = Math.min(pendingSeekTime, Math.max(0, audio.duration - 0.25)); // Перематываем к ней
                pendingSeekTime = 0; // Сбрасываем отложенную перемотку
            } // Конец проверки pendingSeekTime
            updateProgressUI(); // Обновляем цифры длительности
            emit('amethyst:timeupdate'); // Уведомляем большой плеер
            emit('amethyst:statechange'); // Уведомляем интерфейс
        }); // Конец loadedmetadata

        audio.addEventListener('timeupdate', () => { // Срабатывает ~4 раза в секунду во время игры
            if (!isDragging) { // Если пользователь не тянет ползунок
                updateProgressUI(); // Обновляем полосу и таймер
                emit('amethyst:timeupdate'); // Синхронизируем большой плеер на music.html
            } // Конец проверки isDragging
        }); // Конец timeupdate

        audio.addEventListener('ended', () => { // Когда трек доиграл до конца
            if (repeatMode === 'one') { // Если включён повтор одного трека
                audio.currentTime = 0; // Перематываем в начало
                audio.play().catch(() => {}); // Запускаем заново
                return; // Выходим
            } // Конец проверки repeatMode
            playerAPI._advanceOnEnd(); // Иначе переходим к следующему треку по правилам очереди
        }); // Конец ended

        audio.addEventListener('play', () => { // Когда началось воспроизведение
            isPlayingState = true; // Ставим флаг «играет»
            updatePlayButtonIcon(); // Меняем кнопку на Pause
            if (dom.coverEl) dom.coverEl.classList.add('playing'); // Включаем свечение обложки
            renderQueueList(); // Показываем эквалайзер в очереди
            emit('amethyst:statechange'); // Уведомляем все страницы
        }); // Конец play

        audio.addEventListener('pause', () => { // Когда поставили на паузу
            isPlayingState = false; // Снимаем флаг «играет»
            updatePlayButtonIcon(); // Меняем кнопку на Play
            if (dom.coverEl) dom.coverEl.classList.remove('playing'); // Убираем свечение обложки
            saveState(); // Сохраняем текущую секунду в localStorage
            renderQueueList(); // Убираем эквалайзер в очереди
            emit('amethyst:statechange'); // Уведомляем интерфейс
        }); // Конец pause

        audio.addEventListener('error', () => { // Если файл не найден или повреждён
            isPlayingState = false; // Останавливаем статус игры
            updatePlayButtonIcon(); // Ставим иконку Play
            if (dom.coverEl) dom.coverEl.classList.remove('playing'); // Выключаем свечение
            showToast('Не удалось воспроизвести аудиофайл', 'error'); // Показываем ошибку
            emit('amethyst:statechange'); // Обновляем UI
        }); // Конец error

        // Перемотка кликом или перетаскиванием по полосе прогресса
        function calcRatio(e) { // Вычисляет долю от 0 до 1 по координате X мыши
            const rect = dom.progressWrap.getBoundingClientRect(); // Размеры и положение полосы
            return rect.width ? Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)) : 0; // Доля в пределах 0..1
        } // Конец calcRatio

        function previewSeek(ratio) { // Показывает предпросмотр перемотки во время движения мышкой
            const dur = getDurationSeconds(); // Длительность трека
            dom.progressFill.style.width = `${ratio * 100}%`; // Двигаем полоску
            if (dur > 0) dom.currentTimeEl.textContent = formatTime(ratio * dur); // Обновляем цифры времени
        } // Конец previewSeek

        dom.progressWrap.addEventListener('mousedown', (e) => { // Нажали кнопку мыши на полосе прогресса
            if (!currentTrack && (!audio || !audio.src)) return; // Нечего перематывать
            isDragging = true; // Включаем режим перетаскивания
            dom.progressWrap.classList.add('dragging'); // Увеличиваем ручку ползунка
            previewSeek(calcRatio(e)); // Сразу двигаем полоску под курсор
        }); // Конец mousedown

        window.addEventListener('mousemove', (e) => { // Двигаем мышь по экрану при зажатой кнопке
            if (isDragging) previewSeek(calcRatio(e)); // Обновляем предпросмотр
        }); // Конец mousemove

        window.addEventListener('mouseup', (e) => { // Отпустили кнопку мыши — применяем перемотку
            if (!isDragging) return; // Если не тянули — выходим
            isDragging = false; // Выключаем перетаскивание
            dom.progressWrap.classList.remove('dragging'); // Возвращаем обычный вид
            playerAPI.seek(calcRatio(e)); // Перематываем аудио
        }); // Конец mouseup

        // Снимаем фокус (.blur()) после клика, чтобы Пробел потом управлял паузой, а не нажимал кнопку повторно
        dom.playBtn.addEventListener('click', () => { dom.playBtn.blur(); playerAPI.togglePlay(); }); // Клик Play/Pause
        dom.prevBtn.addEventListener('click', () => { dom.prevBtn.blur(); playerAPI.prev(); }); // Клик «Предыдущий»
        dom.nextBtn.addEventListener('click', () => { dom.nextBtn.blur(); playerAPI.next(); }); // Клик «Следующий»
        dom.shuffleBtn.addEventListener('click', () => { dom.shuffleBtn.blur(); playerAPI.toggleShuffle(); }); // Клик «Перемешать»
        dom.repeatBtn.addEventListener('click', () => { dom.repeatBtn.blur(); playerAPI.cycleRepeat(); }); // Клик «Повтор»
        dom.volSlider.addEventListener('input', (e) => playerAPI.setVolume(parseFloat(e.target.value))); // Ползунок громкости
        dom.volIcon.addEventListener('click', () => { dom.volIcon.blur(); playerAPI.toggleMute(); }); // Клик по иконке звука

        // Открытие / закрытие всплывающего списка очереди
        function setQueueOpen(open) { // Управляет видимостью окна очереди
            dom.queuePopover.classList.toggle('open', open); // Показываем/прячем поповер
            dom.queueBtn.classList.toggle('active', open); // Подсвечиваем кнопку «Очередь»
            if (open) renderQueueList(); // При открытии обновляем список
        } // Конец setQueueOpen

        dom.queueBtn.addEventListener('click', (e) => { // Клик по кнопке «Очередь»
            e.stopPropagation(); // Не закрываем сразу через document click
            dom.queueBtn.blur(); // Снимаем фокус
            setQueueOpen(!dom.queuePopover.classList.contains('open')); // Переключаем окно
        }); // Конец клика по кнопке очереди
        dom.queueClose.addEventListener('click', () => setQueueOpen(false)); // Крестик закрытия очереди
        dom.queueList.addEventListener('click', (e) => { // Клик по треку внутри очереди
            const item = e.target.closest('.bbp-queue-item[data-q-index]'); // Ищем строку трека
            if (!item) return; // Если мимо — выходим
            const idx = Number(item.getAttribute('data-q-index')); // Индекс трека в очереди
            if (queue[idx]) playerAPI.playTrack(queue[idx]); // Включаем выбранный трек
        }); // Конец клика по списку очереди
        document.addEventListener('click', (e) => { // Клик вне окна очереди закрывает его
            if (dom.queuePopover.classList.contains('open') && // Если очередь открыта
                !e.target.closest('#bbpQueuePopover') && // И клик не внутри окна очереди
                !e.target.closest('#bbpQueueBtn')) { // И не по кнопке «Очередь»
                setQueueOpen(false); // Закрываем окно
            } // Конец проверки клика вне очереди
        }); // Конец document click

        // Горячие клавиши: Space (пауза), стрелки влево/вправо (±5 сек), M/ь (без звука), Esc (закрыть очередь)
        window.addEventListener('keydown', (e) => { // Глобальные шорткаты клавиатуры
            const target = e.target; // Элемент, в котором сейчас фокус
            const tag = (target && target.tagName ? target.tagName : '').toLowerCase(); // Имя тега
            if (tag === 'input' || tag === 'textarea' || tag === 'select' || (target && target.isContentEditable)) return; // Не мешаем, если пользователь печатает в поиске

            if (e.code === 'Space') { // Пробел — пауза / воспроизведение
                if (target && target.closest && target.closest('button, a, [role="button"]')) return; // Если фокус на кнопке — оставляем стандартный клик
                e.preventDefault(); // Отменяем прокрутку страницы вниз
                playerAPI.togglePlay(); // Переключаем паузу
            } else if (e.code === 'ArrowRight' && !e.altKey && !e.metaKey) { // Стрелка вправо
                e.preventDefault(); // Отменяем горизонтальную прокрутку
                if (e.shiftKey || e.ctrlKey) playerAPI.next(); // С Shift/Ctrl — следующий трек
                else if (getDurationSeconds() > 0) playerAPI.seekToTime(Math.min(getDurationSeconds(), getCurrentSeconds() + 5)); // Без модификаторов — +5 секунд
            } else if (e.code === 'ArrowLeft' && !e.altKey && !e.metaKey) { // Стрелка влево
                e.preventDefault(); // Отменяем прокрутку
                if (e.shiftKey || e.ctrlKey) playerAPI.prev(); // С Shift/Ctrl — предыдущий трек
                else if (getDurationSeconds() > 0) playerAPI.seekToTime(Math.max(0, getCurrentSeconds() - 5)); // Без модификаторов — -5 секунд
            } else if ((e.key === 'm' || e.key === 'M' || e.key === 'ь' || e.key === 'Ь') && !e.ctrlKey && !e.altKey) { // Клавиша M (и русская «ь»)
                e.preventDefault(); // Отменяем стандартное действие
                playerAPI.toggleMute(); // Выключаем/включаем звук
            } else if (e.key === 'Escape' && dom.queuePopover.classList.contains('open')) { // Escape
                setQueueOpen(false); // Закрываем окно очереди
            } // Конец разбора клавиш
        }); // Конец обработчика клавиатуры

        // Регулярно сохраняем позицию трека в localStorage и при уходе со страницы
        setInterval(() => { if (isPlayingState) saveState(); }, 2000); // Каждые 2 секунды, пока играет музыка
        window.addEventListener('pagehide', saveState); // При скрытии/смене страницы
        window.addEventListener('beforeunload', saveState); // Перед закрытием или переходом по ссылке

        // Восстанавливаем последний трек и громкость после перезагрузки или перехода между страницами
        const saved = restoreState(); // Читаем сохранённое состояние
        if (saved) { // Если состояние найдено
            if (typeof saved.volume === 'number' && Number.isFinite(saved.volume)) { // Восстанавливаем громкость
                volumeState = Math.max(0, Math.min(1, saved.volume)); // Ограничиваем 0..1
            } // Конец проверки volume
            if (typeof saved.prevVolume === 'number' && Number.isFinite(saved.prevVolume)) { // Восстанавливаем предыдущую громкость
                prevVolume = Math.max(0.05, Math.min(1, saved.prevVolume)); // Не меньше 0.05
            } // Конец проверки prevVolume
            isMuted = Boolean(saved.isMuted); // Флаг mute
            isShuffle = Boolean(saved.isShuffle); // Флаг shuffle
            if (saved.repeatMode === 'all' || saved.repeatMode === 'one' || saved.repeatMode === 'none') { // Режим повтора
                repeatMode = saved.repeatMode; // Применяем сохранённый режим
            } // Конец проверки repeatMode
            if (saved.track && saved.track.filename) { // Если был выбран трек
                currentTrack = saved.track; // Восстанавливаем объект трека
                pendingSeekTime = typeof saved.time === 'number' && saved.time > 0 ? saved.time : 0; // Восстанавливаем секунду
                loadTrackAudio(currentTrack, pendingSeekTime); // Подгружаем файл
                // Если пользователь только что перешёл на другую страницу (< 15 сек), пробуем продолжить игру
                if (saved.wasPlaying && saved.savedAt && (Date.now() - saved.savedAt) < 15000) { // Проверка свежести сохранения
                    applyAudioVolume(); // Ставим громкость
                    audio.play().catch(() => {}); // Пробуем продолжить воспроизведение
                } // Конец автопродолжения
            } // Конец проверки saved.track
        } // Конец блока восстановления

        applyAudioVolume(); // Применяем громкость к <audio>
        updateVolumeUI(); // Рисуем ползунок громкости
        updateModeButtonsUI(); // Рисуем состояние кнопок shuffle/repeat
        updateTrackUI(currentTrack); // Рисуем текущий трек (или заглушку)
        emit('amethyst:statechange'); // Сообщаем другим скриптам, что плеер готов

        // Подтягиваем список треков пользователя с сервера для очереди
        fetch('/api/user-tracks') // Запрос к API медиатеки
            .then(res => (res.ok ? res.json() : [])) // Если ответ успешный — парсим JSON
            .then(data => { if (Array.isArray(data)) playerAPI.syncTracks(data); }) // Заполняем очередь
            .catch(() => {}); // Ошибку сети тихо игнорируем
    } // Конец initPlayerLogic

    // Выбирает случайный индекс ещё не проигранного трека
    function pickShuffleIndex(allowRepeatAll) { // Помощник для режима перемешивания
        if (!queue.length) return -1; // Если очередь пуста
        if (queue.length === 1) return allowRepeatAll ? 0 : -1; // Если в очереди 1 трек

        const unplayed = []; // Индексы ещё не игравших треков
        for (let i = 0; i < queue.length; i++) { // Перебираем всю очередь
            const id = queue[i].id ?? queue[i].filename ?? i; // Уникальный ключ трека
            if (!shufflePlayedIds.has(id) && i !== currentIndex) unplayed.push(i); // Добавляем непроигранный
        } // Конец цикла
        if (unplayed.length > 0) return unplayed[Math.floor(Math.random() * unplayed.length)]; // Берём случайный из непроигранных
        if (!allowRepeatAll) return -1; // Если все проиграны и повтор очереди выключен — стоп

        shufflePlayedIds.clear(); // Сбрасываем историю перемешивания для нового круга
        if (currentIndex >= 0 && queue[currentIndex]) { // Запоминаем текущий трек, чтобы не выпал сразу же дважды
            shufflePlayedIds.add(queue[currentIndex].id ?? queue[currentIndex].filename ?? currentIndex); // Добавляем его ID
        } // Конец проверки currentIndex
        let nextIdx = Math.floor(Math.random() * queue.length); // Случайный индекс
        if (nextIdx === currentIndex) nextIdx = (nextIdx + 1) % queue.length; // Сдвигаем, если совпал с текущим
        return nextIdx; // Возвращаем выбранный индекс
    } // Конец pickShuffleIndex

    // ==================== Публичный API (window.AmethystPlayer) ====================

    const playerAPI = { // Методы, доступные всем скриптам через window.AmethystPlayer
        // Включает выбранный трек и при необходимости обновляет текущую очередь воспроизведения
        playTrack: function (track, trackList = null) { // Главная функция запуска трека
            if (!audio || !track) return; // Если плеер не готов или трек пустой — выходим
            if (Array.isArray(trackList)) queue = trackList.slice(); // Если передали новый список — обновляем очередь

            const idx = queue.length > 0 ? queue.findIndex(t => isSameTrack(t, track)) : -1; // Ищем трек в очереди
            currentIndex = idx; // Запоминаем индекс
            currentTrack = idx !== -1 ? queue[idx] : track; // Берём объект трека
            shufflePlayedIds.add(currentTrack.id ?? currentTrack.filename ?? currentIndex); // Отмечаем как проигранный

            pendingSeekTime = 0; // Начинаем с 0-й секунды
            const fileUrl = getTrackUrl(currentTrack); // Получаем URL файла
            if (!fileUrl) return; // Если файла нет — выходим
            audio.setAttribute('data-src', fileUrl); // Запоминаем источник
            audio.src = fileUrl; // Загружаем файл в <audio>
            audio.currentTime = 0; // Сбрасываем время в начало
            applyAudioVolume(); // Выставляем громкость

            updateTrackUI(currentTrack); // Обновляем интерфейс плеера
            saveState(); // Сохраняем в localStorage
            emit('amethyst:statechange'); // Уведомляем все страницы
            audio.play().catch(() => {}); // Запускаем воспроизведение
        }, // Конец playTrack

        // Переключает паузу и воспроизведение (если ничего не выбрано — запускает первый трек из очереди)
        togglePlay: function () { // Кнопка Play/Pause
            if (!audio) return; // Если плеер ещё не инициализирован
            if (!currentTrack && !audio.src) { // Если трек ещё не выбран
                if (queue.length > 0) this.playTrack(queue[0], queue); // Включаем первый трек из очереди
                else showToast('Библиотека пуста — загрузите треки', 'info'); // Или подсказываем загрузить музыку
                return; // Выходим
            } // Конец проверки пустого трека
            if (!audio.getAttribute('data-src') && currentTrack) { // Если трек восстановлен, но src ещё не задан
                loadTrackAudio(currentTrack, pendingSeekTime); // Подгружаем файл
            } // Конец проверки data-src
            if (audio.paused) { // Если сейчас на паузе
                applyAudioVolume(); // Проверяем громкость
                audio.play().catch(() => {}); // Запускаем
            } else { // Если сейчас играет
                audio.pause(); // Ставим на паузу
            } // Конец переключения
        }, // Конец togglePlay

        pause: function () { // Принудительная пауза
            if (audio && !audio.paused) audio.pause(); // Ставим на паузу, если играет
        }, // Конец pause

        // Полностью останавливает плеер и сбрасывает текущий трек
        stop: function () { // Используется, например, при полной очистке медиатеки
            if (!audio) return; // Проверка audio
            audio.pause(); // Останавливаем звук
            audio.removeAttribute('src'); // Убираем источник
            audio.removeAttribute('data-src'); // Убираем data-src
            audio.load(); // Сбрасываем элемент <audio>
            currentTrack = null; // Очищаем текущий трек
            currentIndex = -1; // Сбрасываем индекс
            pendingSeekTime = 0; // Сбрасываем перемотку
            isPlayingState = false; // Сбрасываем флаг игры
            shufflePlayedIds.clear(); // Чистим историю shuffle
            saveState(); // Сохраняем пустое состояние
            updateTrackUI(null); // Возвращаем заглушку «Выберите трек»
            emit('amethyst:statechange'); // Уведомляем интерфейс
        }, // Конец stop

        // Включает следующий трек (случайный при shuffle или следующий по списку)
        next: function () { // Кнопка «Следующий трек»
            if (!queue.length) return; // Если очередь пуста — выходим
            const nextIdx = isShuffle ? pickShuffleIndex(true) : (currentIndex + 1) % queue.length; // Индекс следующего по кругу или случайно
            if (nextIdx >= 0 && queue[nextIdx]) this.playTrack(queue[nextIdx]); // Запускаем
        }, // Конец next

        // Вызывается, когда трек доиграл до конца: решает, что включить дальше с учётом repeat/shuffle
        _advanceOnEnd: function () { // Автопереход в конце трека
            if (!queue.length) { // Если очередь пуста
                isPlayingState = false; // Останавливаемся
                updatePlayButtonIcon(); // Ставим Play
                emit('amethyst:statechange'); // Обновляем UI
                return; // Выходим
            } // Конец проверки пустой очереди
            if (isShuffle) { // Если включено перемешивание
                const nextIdx = pickShuffleIndex(repeatMode === 'all'); // Выбираем случайный трек
                if (nextIdx !== -1 && queue[nextIdx]) return this.playTrack(queue[nextIdx]); // Запускаем, если есть
            } else { // Обычный порядок по списку
                const nextIdx = currentIndex + 1; // Следующий по порядку
                if (nextIdx < queue.length) return this.playTrack(queue[nextIdx]); // Если не конец списка — играем
                if (repeatMode === 'all') return this.playTrack(queue[0]); // Если конец списка и повтор всех — с начала
            } // Конец выбора следующего трека
            isPlayingState = false; // Если дошли до конца очереди без повтора — останавливаемся
            if (audio) audio.currentTime = 0; // Возвращаем ползунок в начало
            pendingSeekTime = 0; // Сбрасываем отложенную перемотку
            updatePlayButtonIcon(); // Ставим иконку Play
            if (dom.coverEl) dom.coverEl.classList.remove('playing'); // Убираем свечение обложки
            updateProgressUI(); // Обновляем полосу прогресса
            saveState(); // Сохраняем состояние
            renderQueueList(); // Обновляем очередь
            emit('amethyst:statechange'); // Уведомляем интерфейс
        }, // Конец _advanceOnEnd

        // Если прошло больше 3 секунд — перематывает трек в начало, иначе включает предыдущий
        prev: function () { // Кнопка «Предыдущий трек»
            if (!queue.length) return; // Если очередь пуста — выходим
            if (getCurrentSeconds() > 3) { // Стандартное поведение плееров: после 3 сек начинаем трек заново
                this.seekToTime(0); // Перематываем на 0:00
                return; // Выходим
            } // Конец проверки 3 секунд
            const prevIdx = currentIndex > 0 ? currentIndex - 1 : queue.length - 1; // Индекс предыдущего (с зацикливанием)
            if (queue[prevIdx]) this.playTrack(queue[prevIdx]); // Запускаем
        }, // Конец prev

        // Перематывает трек по доле от 0 до 1 (удобно при клике по полосе прогресса)
        seek: function (ratio) { // Принимает число от 0 до 1
            const clamped = Math.max(0, Math.min(1, Number(ratio) || 0)); // Зажимаем в 0..1
            const dur = getDurationSeconds(); // Общая длительность
            if (dur > 0) this.seekToTime(clamped * dur); // Переводим в секунды и перематываем
        }, // Конец seek

        seekToTime: function (sec) { // Перемотка на конкретную секунду
            const dur = getDurationSeconds(); // Длительность трека
            const target = Math.max(0, dur > 0 ? Math.min(sec, dur) : sec); // Ограничиваем 0..duration
            if (audio && Number.isFinite(audio.duration) && audio.duration > 0) { // Если аудио готово
                audio.currentTime = target; // Меняем текущую секунду
                pendingSeekTime = 0; // Отложенная перемотка не нужна
            } else { // Если файл ещё грузится
                pendingSeekTime = target; // Отложим перемотку до события loadedmetadata
            } // Конец проверки готовности audio
            updateProgressUI(); // Обновляем полосу и таймер
            saveState(); // Сохраняем позицию
            emit('amethyst:timeupdate'); // Уведомляем большой плеер
        }, // Конец seekToTime

        setVolume: function (val) { // Устанавливает громкость (0..1)
            const num = Math.max(0, Math.min(1, Number(val))); // Ограничиваем 0..1
            if (!Number.isFinite(num)) return; // Игнорируем некорректные числа
            volumeState = num; // Запоминаем уровень громкости
            if (num > 0) { prevVolume = num; isMuted = false; } // Если больше нуля — снимаем mute
            else isMuted = true; // Если 0 — включаем mute
            applyAudioVolume(); // Применяем к <audio>
            updateVolumeUI(); // Обновляем ползунок и иконку
            saveState(); // Сохраняем в localStorage
            emit('amethyst:statechange'); // Уведомляем большой плеер
        }, // Конец setVolume

        toggleMute: function () { // Включает или выключает беззвучный режим
            if (!isMuted && volumeState > 0) { // Если звук включён
                prevVolume = volumeState; // Запоминаем текущую громкость
                isMuted = true; // Выключаем звук
            } else { // Если звук был выключен
                isMuted = false; // Включаем обратно
                if (volumeState <= 0.01) volumeState = prevVolume > 0.05 ? prevVolume : 0.7; // Восстанавливаем прошлую громкость
            } // Конец переключения mute
            applyAudioVolume(); // Применяем к <audio>
            updateVolumeUI(); // Обновляем UI
            saveState(); // Сохраняем
            emit('amethyst:statechange'); // Уведомляем интерфейс
        }, // Конец toggleMute

        setShuffle: function (enabled) { // Включает или выключает перемешивание
            isShuffle = Boolean(enabled); // Приводим к boolean
            shufflePlayedIds.clear(); // Сбрасываем список уже проигранных
            if (currentTrack) shufflePlayedIds.add(currentTrack.id ?? currentTrack.filename ?? currentIndex); // Отмечаем текущий трек
            updateModeButtonsUI(); // Подсвечиваем кнопку
            saveState(); // Сохраняем
            emit('amethyst:statechange'); // Уведомляем большой плеер
            return isShuffle; // Возвращаем новое состояние
        }, // Конец setShuffle

        toggleShuffle: function () { return this.setShuffle(!isShuffle); }, // Инвертирует режим перемешивания

        setRepeat: function (mode) { // Задаёт режим повтора ('none' | 'all' | 'one')
            if (mode === 'none' || mode === 'all' || mode === 'one') repeatMode = mode; // Проверяем допустимое значение
            updateModeButtonsUI(); // Обновляем иконку и подсказку
            saveState(); // Сохраняем
            emit('amethyst:statechange'); // Уведомляем большой плеер
            return repeatMode; // Возвращаем текущий режим
        }, // Конец setRepeat

        cycleRepeat: function () { // Переключает повтор по кругу: выкл -> все -> один -> выкл
            const nextMode = repeatMode === 'none' ? 'all' : (repeatMode === 'all' ? 'one' : 'none'); // Выбираем следующий режим
            return this.setRepeat(nextMode); // Применяем
        }, // Конец cycleRepeat

        setQueue: function (tracks) { // Заменяет очередь новым списком (например, после смены сортировки)
            queue = Array.isArray(tracks) ? tracks.slice() : []; // Копируем массив
            currentIndex = currentTrack ? queue.findIndex(t => isSameTrack(t, currentTrack)) : -1; // Ищем текущий трек в новой очереди
            renderQueueList(); // Перерисовываем окно очереди
            emit('amethyst:statechange'); // Уведомляем интерфейс
        }, // Конец setQueue

        // Обновляет очередь после загрузки/удаления/редактирования треков в библиотеке
        syncTracks: function (tracks) { // Синхронизирует очередь с актуальными данными сервера
            queue = Array.isArray(tracks) ? tracks.slice() : []; // Обновляем очередь
            if (!currentTrack) { // Если ничего не играет
                currentIndex = -1; // Сбрасываем индекс
                renderQueueList(); // Обновляем список очереди
                emit('amethyst:statechange'); // Уведомляем UI
                return; // Выходим
            } // Конец проверки пустого currentTrack
            const idx = queue.findIndex(t => isSameTrack(t, currentTrack)); // Ищем текущий трек в обновлённом списке
            if (idx !== -1) { // Если трек всё ещё есть
                currentIndex = idx; // Обновляем индекс
                currentTrack = queue[idx]; // Обновляем его метаданные (например, после редактирования тегов)
                updateTrackUI(currentTrack); // Обновляем название в мини-плеере
                saveState(); // Сохраняем обновлённый трек
                emit('amethyst:statechange'); // Уведомляем большой плеер
            } else { // Если текущий трек был удалён
                this.stop(); // Останавливаем воспроизведение
            } // Конец проверки idx
        }, // Конец syncTracks

        getState: getPublicState, // Метод получения снимка состояния
        getCurrentTrack: () => currentTrack, // Возвращает текущий трек
        isPlaying: () => isPlayingState, // Возвращает true/false (играет ли сейчас)
        getCoverUrl, // Утилита получения URL обложки
        formatTime, // Утилита форматирования секунд в М:СС
        escapeHtml, // Утилита экранирования HTML
        showToast, // Утилита показа всплывающих уведомлений
        icons: ICONS // Экспортируем словарь SVG-иконок
    }; // Конец объекта playerAPI

    window.AmethystPlayer = playerAPI; // Делаем плеер доступным глобально для всех страниц

    // Запуск при открытии страницы: настраиваем меню и встраиваем нижний плеер
    function bootstrap() { // Главная точка входа скрипта
        initNavbar(); // Настраиваем мобильное меню в шапке
        if (!document.getElementById('amethystBottomPlayer')) { // Встраиваем нижний плеер только один раз
            const pWrap = document.createElement('div'); // Временный контейнер для парсинга HTML плеера
            pWrap.innerHTML = playerHtml; // Вставляем разметку мини-плеера
            document.body.appendChild(pWrap.firstElementChild); // Переносим панель плеера в конец body

            const qWrap = document.createElement('div'); // Временный контейнер для окна очереди
            qWrap.innerHTML = queuePopoverHtml; // Вставляем разметку очереди
            document.body.appendChild(qWrap.firstElementChild); // Переносим окно очереди в body

            initPlayerLogic(); // Инициализируем аудио-движок и вешаем обработчики
        } // Конец проверки существования плеера
    } // Конец bootstrap

    if (document.readyState === 'loading') { // Если HTML ещё догружается
        document.addEventListener('DOMContentLoaded', bootstrap); // Ждём готовности DOM и запускаем bootstrap
    } else { // Если DOM уже готов
        bootstrap(); // Запускаем сразу
    } // Конец проверки readyState
})(); // Конец замыкания
