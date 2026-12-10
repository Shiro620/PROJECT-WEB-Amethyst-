/**
 * Главный файл сервера Amethyst Music (Express + SQLite).
 * Раздаёт страницы фронтенда, картинки и загруженные песни,
 * а также обрабатывает API-запросы каталога и личной медиатеки.
 */
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const mm = require('music-metadata');
const db = require('./db');

const app = express();
const PORT = parseInt(process.env.PORT, 10) || 3000;

const DEFAULT_ARTIST = 'Неизвестный исполнитель';
const DEFAULT_ALBUM = 'Локальный файл';

// Основные папки проекта
const ROOT_DIR = path.join(__dirname, '..');
const FRONTEND_DIR = path.join(ROOT_DIR, 'frontend');
const IMAGES_DIR = path.join(FRONTEND_DIR, 'images');
const UPLOADS_DIR = path.resolve(ROOT_DIR, 'uploads');

// Создаём папку uploads/, если её ещё нет
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// Разрешённые аудиоформаты для загрузки
const ALLOWED_AUDIO_EXTS = new Set([
    '.mp3', '.wav', '.ogg', '.flac', '.aac', '.m4a', '.opus', '.webm', '.wma'
]);

const MIME_TO_EXT = {
    'audio/mpeg': '.mp3', 'audio/mp3': '.mp3',
    'audio/wav': '.wav', 'audio/x-wav': '.wav', 'audio/wave': '.wav',
    'audio/ogg': '.ogg', 'application/ogg': '.ogg',
    'audio/flac': '.flac', 'audio/x-flac': '.flac',
    'audio/aac': '.aac', 'audio/mp4': '.m4a', 'audio/x-m4a': '.m4a',
    'audio/opus': '.opus', 'audio/webm': '.webm', 'audio/x-ms-wma': '.wma'
};

// ==================== Вспомогательные функции ====================

// Чинит кодировку кириллицы в именах файлов (multer иногда присылает UTF-8 как Latin-1)
function decodeOriginalName(name) {
    if (typeof name !== 'string' || !name) return '';
    if (/[^\x00-\xff]/.test(name)) return name;
    try {
        const decoded = Buffer.from(name, 'latin1').toString('utf8');
        if (decoded && !decoded.includes('\uFFFD')) return decoded;
    } catch (e) {}
    return name;
}

// Возвращает безопасный путь строго внутри папки uploads/ (защита от путей вроде "../server.js")
function resolveUploadPath(filename) {
    if (typeof filename !== 'string' || !filename.trim()) return null;
    const base = path.basename(filename.trim());
    if (!base || base === '.' || base === '..') return null;
    const resolved = path.resolve(UPLOADS_DIR, base);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep)) return null;
    return resolved;
}

// Превращает строку из таблицы user_tracks в объект для ответа браузеру (без внутреннего пути filepath)
function serializeUserTrack(row) {
    if (!row) return null;
    return {
        id: row.id,
        title: row.title,
        artist: row.artist,
        album: row.album,
        filename: row.filename,
        original_name: row.original_name || null,
        size: row.size,
        type: row.type,
        duration: row.duration,
        cover: row.cover,
        is_favorite: Boolean(row.is_favorite),
        created_at: row.created_at
    };
}

// Проверяет, что ID из URL — это положительное целое число
function parsePositiveInt(val) {
    if (typeof val !== 'string' || !/^\d+$/.test(val)) return null;
    const num = Number(val);
    return Number.isSafeInteger(num) && num > 0 ? num : null;
}

// Удаляет файл с диска, не падая, если файла уже нет
function safeUnlink(filePath) {
    if (!filePath) return;
    try {
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    } catch (e) {}
}

// Очищает строку от регистра, буквы «ё» и знаков препинания для сравнения названий с каталогом
function normalizeForMatch(str) {
    if (typeof str !== 'string') return '';
    return str
        .toLowerCase()
        .replace(/ё/g, 'е')
        .replace(/\[[^\]]*\]|\([^)]*\)/g, '')
        .replace(/[^a-zа-я0-9]/gi, '');
}

// Извлекает название, артиста, альбом, длительность и обложку из аудиофайла
async function extractMetadata(filePath, originalFilename, catalogCache) {
    let title = (originalFilename || '').replace(/\.[^/.]+$/, '').trim() || 'Без названия';
    let artist = DEFAULT_ARTIST;
    let album = DEFAULT_ALBUM;
    let duration = 0;
    let cover = null;

    // 1. Читаем ID3-теги и вшитую обложку из самого файла
    try {
        const meta = await mm.parseFile(filePath);
        if (meta.common) {
            if (meta.common.title && meta.common.title.trim()) title = meta.common.title.trim();
            if (meta.common.artist && meta.common.artist.trim()) artist = meta.common.artist.trim();
            if (meta.common.album && meta.common.album.trim()) album = meta.common.album.trim();

            if (meta.common.picture && meta.common.picture.length > 0) {
                const pic = meta.common.picture[0];
                const ext = pic.format && pic.format.includes('png') ? '.png' : '.jpg';
                const coverName = `cover-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
                const coverPath = resolveUploadPath(coverName);
                if (coverPath) {
                    await fs.promises.writeFile(coverPath, pic.data);
                    cover = coverName;
                }
            }
        }
        if (meta.format && meta.format.duration) {
            duration = Math.round(meta.format.duration);
        }
    } catch (e) {}

    // 2. Если артист не указан в тегах — пробуем разделить имя файла вида "Исполнитель - Название"
    if (artist === DEFAULT_ARTIST) {
        const dashMatch = title.match(/^(.+?)\s+[-—–]\s+(.+)$/);
        if (dashMatch && dashMatch[1].trim() && dashMatch[2].trim()) {
            artist = dashMatch[1].trim();
            title = dashMatch[2].trim();
        }
    }

    // 3. Ищем совпадение в каталоге БД, чтобы автоматически подставить альбом и обложку
    const cleanTitle = normalizeForMatch(title);
    if (cleanTitle.length >= 3 && Array.isArray(catalogCache)) {
        const normArtist = artist !== DEFAULT_ARTIST ? normalizeForMatch(artist) : '';
        for (const cat of catalogCache) {
            const catTitle = normalizeForMatch(cat.track_title);
            const catArtist = normalizeForMatch(cat.artist_name);
            if (!catTitle) continue;
            if (normArtist && catArtist && normArtist !== catArtist && !catArtist.includes(normArtist) && !normArtist.includes(catArtist)) {
                continue;
            }
            if (cleanTitle === catTitle) {
                if (artist === DEFAULT_ARTIST) artist = cat.artist_name;
                if (album === DEFAULT_ALBUM) album = cat.album_title;
                if (!cover && cat.album_cover) cover = cat.album_cover;
                break;
            }
        }
    }

    return { title, artist, album, duration, cover };
}

// ==================== Настройка Multer и Express ====================

// Сохраняем загружаемые треки в uploads/ под уникальными именами (время + случайное число)
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOADS_DIR),
    filename: (req, file, cb) => {
        const rawExt = path.extname(file.originalname || '').toLowerCase();
        const mime = (file.mimetype || '').toLowerCase();
        const ext = ALLOWED_AUDIO_EXTS.has(rawExt) ? rawExt : (MIME_TO_EXT[mime] || '.mp3');
        cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 100 * 1024 * 1024, files: 50 }, // до 100 МБ на файл, до 50 файлов за раз
    fileFilter: (req, file, cb) => {
        const ext = path.extname(file.originalname || '').toLowerCase();
        const mime = (file.mimetype || '').toLowerCase();
        if (ALLOWED_AUDIO_EXTS.has(ext) || (!ext && (mime.startsWith('audio/') || mime === 'application/ogg'))) {
            return cb(null, true);
        }
        const err = new Error('Разрешены только аудиофайлы (MP3, WAV, OGG, FLAC, AAC, M4A, OPUS, WEBM, WMA).');
        err.status = 400;
        return cb(err);
    }
});

// Раздача статических файлов (фронтенд, картинки каталога, загруженная музыка) и разбор JSON
app.use(express.static(FRONTEND_DIR));
app.use('/images', express.static(IMAGES_DIR));
app.use('/uploads', express.static(UPLOADS_DIR, { dotfiles: 'ignore', index: false }));
app.use(express.json());

// ==================== API: Статистика и каталог ====================

// Сводная статистика для главной страницы
app.get('/api/stats', async (req, res, next) => {
    try {
        const row = await db.getAsync(`
            SELECT
                (SELECT COUNT(*) FROM artists) AS artists,
                (SELECT COUNT(*) FROM albums) AS albums,
                (SELECT COUNT(*) FROM tracks) AS tracks,
                (SELECT COUNT(*) FROM user_tracks) AS userTracks,
                (SELECT COUNT(*) FROM user_tracks WHERE is_favorite = 1) AS favorites
        `);
        res.json({
            artists: row ? row.artists : 0,
            albums: row ? row.albums : 0,
            tracks: row ? row.tracks : 0,
            userTracks: row ? row.userTracks : 0,
            favorites: row ? row.favorites : 0
        });
    } catch (err) {
        next(err);
    }
});

// Список всех исполнителей каталога вместе с количеством их альбомов и треков
app.get('/api/artists', async (req, res, next) => {
    try {
        const artists = await db.allAsync(`
            SELECT a.*, COUNT(DISTINCT al.id) AS albumCount, COUNT(t.id) AS trackCount
            FROM artists a
            LEFT JOIN albums al ON al.artist_id = a.id
            LEFT JOIN tracks t ON t.album_id = al.id
            GROUP BY a.id
            ORDER BY a.id ASC
        `);
        res.json(artists.map(a => ({ ...a, yearsActive: a.years_active })));
    } catch (err) {
        next(err);
    }
});

// Карточка одного исполнителя и его дискография
app.get('/api/artists/:id', async (req, res, next) => {
    try {
        const artistId = parsePositiveInt(req.params.id);
        if (!artistId) return res.status(400).json({ error: 'Некорректный ID исполнителя' });

        const artist = await db.getAsync('SELECT * FROM artists WHERE id = ?', [artistId]);
        if (!artist) return res.status(404).json({ error: 'Артист не найден' });

        const albums = await db.allAsync(`
            SELECT al.*, COUNT(t.id) AS trackCount
            FROM albums al
            LEFT JOIN tracks t ON t.album_id = al.id
            WHERE al.artist_id = ?
            GROUP BY al.id
            ORDER BY al.year ASC, al.id ASC
        `, [artist.id]);

        res.json({ ...artist, yearsActive: artist.years_active, albums });
    } catch (err) {
        next(err);
    }
});

// Информация об альбоме и полный список его треков
app.get('/api/albums/:id', async (req, res, next) => {
    try {
        const albumId = parsePositiveInt(req.params.id);
        if (!albumId) return res.status(400).json({ error: 'Некорректный ID альбома' });

        const album = await db.getAsync(`
            SELECT al.*, ar.name AS artist_name
            FROM albums al
            LEFT JOIN artists ar ON ar.id = al.artist_id
            WHERE al.id = ?
        `, [albumId]);
        if (!album) return res.status(404).json({ error: 'Альбом не найден' });

        const tracks = await db.allAsync(
            'SELECT * FROM tracks WHERE album_id = ? ORDER BY number ASC, id ASC',
            [album.id]
        );
        res.json({ ...album, history: album.story, tracks });
    } catch (err) {
        next(err);
    }
});

// ==================== API: Моя музыка (пользовательские треки) ====================

// Получить все загруженные треки (новые сверху)
app.get('/api/user-tracks', async (req, res, next) => {
    try {
        const tracks = await db.allAsync('SELECT * FROM user_tracks ORDER BY created_at DESC, id DESC');
        res.json(tracks.map(serializeUserTrack));
    } catch (err) {
        next(err);
    }
});

// Загрузить аудиофайлы с компьютера
app.post('/api/user-tracks', upload.any(), async (req, res, next) => {
    const createdCovers = [];
    try {
        if (!req.files || !req.files.length) {
            return res.status(400).json({ error: 'Файлы не были загружены' });
        }

        // Один раз читаем каталог из БД, чтобы сопоставлять названия и обложки
        const catalogCache = await db.allAsync(`
            SELECT t.title AS track_title, a.title AS album_title, a.cover AS album_cover, ar.name AS artist_name
            FROM tracks t
            JOIN albums a ON a.id = t.album_id
            JOIN artists ar ON ar.id = a.artist_id
        `);

        const savedTracks = [];
        for (const file of req.files) {
            const originalName = decodeOriginalName(file.originalname);
            const meta = await extractMetadata(file.path, originalName, catalogCache);
            if (meta.cover && meta.cover.startsWith('cover-')) createdCovers.push(meta.cover);

            const result = await db.runAsync(
                `INSERT INTO user_tracks (title, artist, album, filename, filepath, original_name, size, type, duration, cover)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [meta.title, meta.artist, meta.album, file.filename, file.path, originalName, file.size, file.mimetype, meta.duration, meta.cover]
            );
            const inserted = await db.getAsync('SELECT * FROM user_tracks WHERE id = ?', [result.lastID]);
            savedTracks.push(serializeUserTrack(inserted));
        }

        res.status(201).json({ message: `Загружено ${savedTracks.length} трек(ов)`, tracks: savedTracks });
    } catch (err) {
        // Если загрузка упала — удаляем записанные файлы и обложки, чтобы не оставлять мусор на диске
        if (req.files) req.files.forEach(f => safeUnlink(f.path));
        createdCovers.forEach(c => safeUnlink(resolveUploadPath(c)));
        next(err);
    }
});

// Отредактировать теги трека или переключить «Избранное»
app.patch('/api/user-tracks/:id', async (req, res, next) => {
    try {
        const trackId = parsePositiveInt(req.params.id);
        if (!trackId) return res.status(400).json({ error: 'Некорректный ID трека' });

        const existing = await db.getAsync('SELECT * FROM user_tracks WHERE id = ?', [trackId]);
        if (!existing) return res.status(404).json({ error: 'Трек не найден' });

        const body = req.body || {};
        let title = existing.title;
        let artist = existing.artist;
        let album = existing.album;
        let isFavorite = existing.is_favorite ? 1 : 0;

        if ('title' in body) {
            const raw = typeof body.title === 'string' ? body.title.trim() : '';
            if (!raw) return res.status(400).json({ error: 'Название трека не может быть пустым' });
            title = raw.slice(0, 200);
        }
        if ('artist' in body) {
            artist = (typeof body.artist === 'string' && body.artist.trim() ? body.artist.trim() : DEFAULT_ARTIST).slice(0, 200);
        }
        if ('album' in body) {
            album = (typeof body.album === 'string' && body.album.trim() ? body.album.trim() : DEFAULT_ALBUM).slice(0, 200);
        }
        if ('is_favorite' in body) {
            isFavorite = body.is_favorite ? 1 : 0;
        }

        await db.runAsync(
            'UPDATE user_tracks SET title = ?, artist = ?, album = ?, is_favorite = ? WHERE id = ?',
            [title, artist, album, isFavorite, trackId]
        );
        const updated = await db.getAsync('SELECT * FROM user_tracks WHERE id = ?', [trackId]);
        res.json({ message: 'Данные трека обновлены', track: serializeUserTrack(updated) });
    } catch (err) {
        next(err);
    }
});

// Удалить один трек (с диска и из базы данных)
app.delete('/api/user-tracks/:id', async (req, res, next) => {
    try {
        const trackId = parsePositiveInt(req.params.id);
        if (!trackId) return res.status(400).json({ error: 'Некорректный ID трека' });

        const tr = await db.getAsync('SELECT * FROM user_tracks WHERE id = ?', [trackId]);
        if (!tr) return res.status(404).json({ error: 'Трек не найден' });

        safeUnlink(resolveUploadPath(tr.filename));
        if (tr.cover && tr.cover.startsWith('cover-')) safeUnlink(resolveUploadPath(tr.cover));

        await db.runAsync('DELETE FROM user_tracks WHERE id = ?', [trackId]);
        res.json({ message: 'Трек удалён' });
    } catch (err) {
        next(err);
    }
});

// Полностью очистить медиатеку (удалить все файлы и записи)
app.delete('/api/user-tracks', async (req, res, next) => {
    try {
        const tracks = await db.allAsync('SELECT * FROM user_tracks');
        for (const tr of tracks) {
            safeUnlink(resolveUploadPath(tr.filename));
            if (tr.cover && tr.cover.startsWith('cover-')) safeUnlink(resolveUploadPath(tr.cover));
        }
        await db.runAsync('DELETE FROM user_tracks');
        res.json({ message: 'Все треки удалены', deleted: tracks.length });
    } catch (err) {
        next(err);
    }
});

// 404 для неизвестных API-адресов
app.use('/api', (req, res) => {
    res.status(404).json({ error: 'API маршрут не найден' });
});

// Единый обработчик ошибок сервера и загрузки файлов
app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'Файл слишком большой (максимум 100 МБ)' });
        if (err.code === 'LIMIT_FILE_COUNT') return res.status(400).json({ error: 'Максимум 50 файлов за один запрос' });
        return res.status(400).json({ error: `Ошибка загрузки файла: ${err.message}` });
    }
    if (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400)) {
        return res.status(400).json({ error: 'Некорректный JSON в теле запроса' });
    }
    const status = err.status || 500;
    if (status >= 500) console.error('Ошибка сервера:', err);
    res.status(status).json({ error: status >= 500 ? 'Внутренняя ошибка сервера' : (err.message || 'Ошибка запроса') });
});

// ==================== Запуск и остановка сервера ====================

let serverInstance = null;

async function start(port = PORT) {
    await db.init();
    // Если таблица artists пустая (первый запуск) — автоматически наполняем каталог из seed.js
    const row = await db.getAsync('SELECT count(*) AS count FROM artists');
    if (!row || row.count === 0) {
        console.log('⚡ База пуста. Заполняем начальный каталог...');
        const seed = require('./seed');
        await seed();
    }

    return new Promise((resolve, reject) => {
        const srv = app.listen(port, () => {
            serverInstance = srv;
            console.log(`✅ Сервер Amethyst Music запущен на http://localhost:${port}`);
            resolve(srv);
        });
        srv.on('error', reject);
    });
}

// Корректное завершение при Ctrl+C: закрываем сервер и файл базы
function setupShutdown() {
    const shutdown = async () => {
        if (serverInstance) await new Promise(resolve => serverInstance.close(resolve));
        await db.closeAsync().catch(() => {});
        process.exit(0);
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
}

if (require.main === module) {
    setupShutdown();
    start().catch(err => {
        console.error('Ошибка запуска сервера:', err);
        process.exit(1);
    });
}

module.exports = { app, start, extractMetadata, normalizeForMatch, decodeOriginalName };
