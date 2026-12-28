const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const mm = require('music-metadata');
const db = require('./db');
const { execFileAsync, resolveYtDlpRunner } = require('./ytdlp');

const app = express();
const PORT = parseInt(process.env.PORT, 10) || 3000;

const DEFAULT_ARTIST = 'Неизвестный исполнитель';
const DEFAULT_ALBUM = 'Локальный файл';
const PREVIEW_CACHE_TTL_MS = 10 * 60 * 1000; // 10 минут

// Пути к директориям проекта
const ROOT_DIR = path.join(__dirname, '..');
const FRONTEND_DIR = path.join(ROOT_DIR, 'frontend');
const IMAGES_DIR = path.join(FRONTEND_DIR, 'images');
const UPLOADS_DIR = path.resolve(ROOT_DIR, 'uploads');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// Белый список аудиоформатов и сопоставление MIME -> расширение
const ALLOWED_AUDIO_EXTS = new Set([
    '.mp3', '.wav', '.ogg', '.flac', '.aac', '.m4a', '.opus', '.webm', '.wma'
]);

const MIME_TO_EXT = {
    'audio/mpeg': '.mp3',
    'audio/mp3': '.mp3',
    'audio/wav': '.wav',
    'audio/x-wav': '.wav',
    'audio/wave': '.wav',
    'audio/ogg': '.ogg',
    'application/ogg': '.ogg',
    'audio/flac': '.flac',
    'audio/x-flac': '.flac',
    'audio/aac': '.aac',
    'audio/mp4': '.m4a',
    'audio/x-m4a': '.m4a',
    'audio/m4a': '.m4a',
    'audio/opus': '.opus',
    'audio/webm': '.webm',
    'audio/x-ms-wma': '.wma'
};

/**
 * Декодирует имя файла из latin1 в UTF-8, если multer передал байты UTF-8 как latin1.
 */
function decodeOriginalName(name) {
    if (typeof name !== 'string' || !name) return '';
    if (/[^\x00-\xff]/.test(name)) return name;
    try {
        const decoded = Buffer.from(name, 'latin1').toString('utf8');
        if (decoded && !decoded.includes('\uFFFD')) {
            return decoded;
        }
    } catch (e) {}
    return name;
}

/**
 * Безопасно разрешает путь к файлу строго внутри папки uploads/.
 */
function resolveUploadPath(filename) {
    if (typeof filename !== 'string' || !filename.trim()) return null;
    const base = path.basename(filename.trim());
    if (!base || base === '.' || base === '..') return null;
    const resolved = path.resolve(UPLOADS_DIR, base);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep)) return null;
    return resolved;
}

/**
 * Возвращает безопасный путь к аудиофайлу трека на диске.
 */
function getTrackDiskPath(track) {
    if (!track) return null;
    const byName = resolveUploadPath(track.filename);
    if (byName && fs.existsSync(byName)) return byName;
    if (typeof track.filepath === 'string' && track.filepath.trim()) {
        const resolved = path.resolve(track.filepath);
        if (resolved.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(resolved)) {
            return resolved;
        }
    }
    return byName;
}

function coverExistsOnDisk(cover) {
    if (typeof cover !== 'string' || !cover.trim()) return false;
    if (cover.startsWith('cover-')) {
        const p = resolveUploadPath(cover);
        return !!(p && fs.existsSync(p));
    }
    const imgPath = path.resolve(IMAGES_DIR, path.basename(cover));
    return imgPath.startsWith(path.resolve(IMAGES_DIR) + path.sep) && fs.existsSync(imgPath);
}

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
        lyrics: row.lyrics || '',
        last_played_at: row.last_played_at || null,
        play_count: Number(row.play_count) || 0,
        created_at: row.created_at
    };
}

function parsePositiveInt(val) {
    if (typeof val !== 'string' || !/^\d+$/.test(val)) return null;
    const num = Number(val);
    return Number.isSafeInteger(num) && num > 0 ? num : null;
}

function safeUnlink(filePath) {
    if (!filePath) return;
    try {
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    } catch (e) {}
}

// Настройка Multer для аудиофайлов
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOADS_DIR),
    filename: (req, file, cb) => {
        const rawExt = path.extname(file.originalname || '').toLowerCase();
        const mime = (file.mimetype || '').toLowerCase();
        const ext = ALLOWED_AUDIO_EXTS.has(rawExt) ? rawExt : (MIME_TO_EXT[mime] || '.mp3');
        const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1e9) + ext;
        cb(null, uniqueName);
    }
});

const upload = multer({
    storage,
    limits: {
        fileSize: 100 * 1024 * 1024, // 100 МБ на файл
        files: 50
    },
    fileFilter: (req, file, cb) => {
        const ext = path.extname(file.originalname || '').toLowerCase();
        const mime = (file.mimetype || '').toLowerCase();
        const extAllowed = ALLOWED_AUDIO_EXTS.has(ext);
        const mimeAllowed = mime.startsWith('audio/') || mime === 'application/ogg';

        if (extAllowed || (!ext && mimeAllowed)) {
            return cb(null, true);
        }

        const err = new Error('Неподдерживаемый формат файла. Разрешены только аудиофайлы (MP3, WAV, OGG, FLAC, AAC, M4A, OPUS, WEBM, WMA).');
        err.status = 400;
        return cb(err);
    }
});

// Настройка Multer для загрузки пользовательских обложек (JPG, PNG, WEBP, GIF)
const ALLOWED_IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);
const coverStorage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOADS_DIR),
    filename: (req, file, cb) => {
        const rawExt = path.extname(file.originalname || '').toLowerCase();
        const ext = ALLOWED_IMAGE_EXTS.has(rawExt) ? rawExt : '.jpg';
        cb(null, 'cover-' + Date.now() + '-' + Math.round(Math.random() * 1e6) + ext);
    }
});

const uploadCover = multer({
    storage: coverStorage,
    limits: { fileSize: 10 * 1024 * 1024, files: 1 },
    fileFilter: (req, file, cb) => {
        const ext = path.extname(file.originalname || '').toLowerCase();
        const mime = (file.mimetype || '').toLowerCase();
        if (ALLOWED_IMAGE_EXTS.has(ext) || mime.startsWith('image/')) {
            return cb(null, true);
        }
        const err = new Error('Разрешены только изображения (JPG, PNG, WEBP, GIF).');
        err.status = 400;
        return cb(err);
    }
});

// Базовые заголовки безопасности
app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    next();
});

// Статические файлы
app.use(express.static(FRONTEND_DIR));
app.use('/images', express.static(IMAGES_DIR));
app.use(express.static(IMAGES_DIR));
app.use('/uploads', express.static(UPLOADS_DIR, { dotfiles: 'ignore', index: false }));
app.use(express.json());

// ==================== Умное извлечение тегов ====================

/**
 * Нормализует строку для сопоставления названий треков/артистов с каталогом.
 */
function normalizeForMatch(str) {
    if (typeof str !== 'string') return '';
    return str
        .toLowerCase()
        .replace(/ё/g, 'е')
        .replace(/\[(official|lyric|lyrics|audio|video|visualizer|explicit|hd|hq)[^\]]*\]/gi, '')
        .replace(/\((official\s*(music\s*)?(video|audio)|lyric\s*video|lyrics|audio|visualizer|explicit|hd|hq|(feat|ft)\.?\s*[^)]*)\)/gi, '')
        .replace(/[^a-zа-я0-9]/gi, '');
}

function artistsMatch(normA, normB) {
    if (!normA || !normB) return false;
    if (normA === normB) return true;
    return normA.length >= 3 && normB.length >= 3 && (normA.includes(normB) || normB.includes(normA));
}

async function loadCatalogCache() {
    return db.allAsync(`
        SELECT t.title as track_title, a.title as album_title, a.cover as album_cover, ar.name as artist_name
        FROM tracks t
        JOIN albums a ON a.id = t.album_id
        JOIN artists ar ON ar.id = a.artist_id
    `);
}

async function extractMetadata(filePath, originalFilename, existing = null, catalogCache = null) {
    const cleanFilenameBase = (originalFilename || '').replace(/\.[^/.]+$/, '').trim();
    let title = cleanFilenameBase || 'Без названия';
    let artist = DEFAULT_ARTIST;
    let album = DEFAULT_ALBUM;
    let duration = existing && existing.duration ? existing.duration : 0;
    let cover = existing && existing.cover && coverExistsOnDisk(existing.cover) ? existing.cover : null;
    let lyrics = existing && typeof existing.lyrics === 'string' ? existing.lyrics : '';

    let hasId3Title = false;
    let hasId3Artist = false;
    let hasId3Album = false;

    // 1. Чтение тегов ID3 / Vorbis / MP4
    try {
        const meta = await mm.parseFile(filePath);
        if (meta.common) {
            if (meta.common.title && meta.common.title.trim()) {
                title = meta.common.title.trim();
                hasId3Title = true;
            }
            if (meta.common.artist && meta.common.artist.trim()) {
                artist = meta.common.artist.trim();
                hasId3Artist = true;
            }
            if (meta.common.album && meta.common.album.trim()) {
                album = meta.common.album.trim();
                hasId3Album = true;
            }

            if (!lyrics && Array.isArray(meta.common.lyrics) && meta.common.lyrics.length > 0) {
                const rawLyrics = meta.common.lyrics
                    .map(item => (typeof item === 'string' ? item : (item && item.text ? item.text : '')))
                    .filter(Boolean)
                    .join('\n')
                    .trim();
                if (rawLyrics) lyrics = rawLyrics.slice(0, 20000);
            }

            if (!cover && meta.common.picture && meta.common.picture.length > 0) {
                const pic = meta.common.picture[0];
                const ext = pic.format && pic.format.includes('png') ? '.png' : '.jpg';
                const coverName = 'cover-' + Date.now() + '-' + Math.round(Math.random() * 1e6) + ext;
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

    // 2. Сохранение пользовательских/существующих метаданных при пересканировании, если в ID3 пусто
    const existingHasArtist = existing && existing.artist && existing.artist !== DEFAULT_ARTIST;
    const existingHasAlbum = existing && existing.album && existing.album !== DEFAULT_ALBUM;
    const existingHasTitle = existing && existing.title && existing.title.trim();

    if (!hasId3Title && existingHasTitle) {
        title = existing.title.trim();
    }
    if (!hasId3Artist && existingHasArtist) {
        artist = existing.artist.trim();
    }
    if (!hasId3Album && existingHasAlbum) {
        album = existing.album.trim();
    }

    // 3. Определение из имени файла "Исполнитель - Название" (только если артист ещё неизвестен)
    if (artist === DEFAULT_ARTIST) {
        const dashMatch = title.match(/^(.+?)\s+[-—–]\s+(.+)$/) || title.match(/^([^—–]+)[—–](.+)$/);
        if (dashMatch && dashMatch[1].trim() && dashMatch[2].trim()) {
            artist = dashMatch[1].trim();
            title = dashMatch[2].trim();
        }
    }

    // 4. Точное сопоставление с каталогом базы данных
    try {
        const cleanTitle = normalizeForMatch(title);
        if (cleanTitle.length >= 3) {
            const catalog = Array.isArray(catalogCache) ? catalogCache : await loadCatalogCache();
            const normArtist = artist !== DEFAULT_ARTIST ? normalizeForMatch(artist) : '';

            for (const cat of catalog) {
                const catClean = normalizeForMatch(cat.track_title);
                if (!catClean) continue;

                const catArtist = normalizeForMatch(cat.artist_name);
                if (normArtist && !artistsMatch(normArtist, catArtist)) {
                    continue;
                }

                const exactTitleMatch = cleanTitle === catClean;
                const partialArtistScopedMatch = normArtist &&
                    cleanTitle.length >= 4 &&
                    catClean.length >= 4 &&
                    (cleanTitle.includes(catClean) || catClean.includes(cleanTitle));

                if (exactTitleMatch || partialArtistScopedMatch) {
                    if (artist === DEFAULT_ARTIST) artist = cat.artist_name;
                    if (album === DEFAULT_ALBUM) album = cat.album_title;
                    if (!cover && cat.album_cover) cover = cat.album_cover;
                    break;
                }
            }
        }
    } catch (e) {}

    return { title, artist, album, duration, cover, lyrics };
}

// Автообогащение треков с пропущенными тегами при запуске
async function enrichExistingTracks() {
    try {
        const tracks = await db.allAsync(
            "SELECT * FROM user_tracks WHERE artist = ? OR duration IS NULL OR duration = 0",
            [DEFAULT_ARTIST]
        );
        if (!tracks.length) return;
        const catalogCache = await loadCatalogCache();
        for (const t of tracks) {
            const diskPath = getTrackDiskPath(t);
            if (diskPath && fs.existsSync(diskPath)) {
                const meta = await extractMetadata(
                    diskPath,
                    t.original_name || t.title || t.filename,
                    t,
                    catalogCache
                );
                await db.runAsync(
                    "UPDATE user_tracks SET title = ?, artist = ?, album = ?, duration = ?, cover = COALESCE(?, cover) WHERE id = ?",
                    [meta.title, meta.artist, meta.album, meta.duration, meta.cover, t.id]
                );
            }
        }
    } catch (e) {}
}

// ==================== Официальные 30-сек превью для треков каталога ====================

const previewCache = new Map();

async function fetchJsonWithTimeout(url, timeoutMs = 5000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const res = await fetch(url, {
            signal: controller.signal,
            headers: { 'User-Agent': 'AmethystMusic/1.0' }
        });
        if (!res.ok) return null;
        return await res.json();
    } catch (e) {
        return null;
    } finally {
        clearTimeout(timer);
    }
}

function pickBestPreviewCandidate(items, targetTitle, targetArtist) {
    if (!Array.isArray(items) || !items.length) return null;
    const normTargetTitle = normalizeForMatch(targetTitle);
    const normTargetArtist = normalizeForMatch(targetArtist);
    if (!normTargetTitle) return null;

    let bestItem = null;
    let bestScore = 0;

    for (const item of items) {
        if (!item || !item.previewUrl) continue;
        const candTitle = normalizeForMatch(item.title || '');
        const candArtist = normalizeForMatch(item.artist || '');
        if (!candTitle) continue;

        const artistMatches = normTargetArtist
            ? (artistsMatch(candArtist, normTargetArtist) || candTitle.includes(normTargetArtist))
            : true;
        if (!artistMatches) continue;

        let score = 0;
        if (candTitle === normTargetTitle) {
            score = 100;
        } else if (candTitle.length >= 4 && normTargetTitle.length >= 4 &&
            (candTitle.includes(normTargetTitle) || normTargetTitle.includes(candTitle))) {
            score = 60;
        }

        if (score > bestScore) {
            bestScore = score;
            bestItem = item;
        }
    }

    return bestItem;
}

async function searchOfficialPreview(artistName, trackTitle) {
    const cleanSearchTitle = (trackTitle || '').replace(/\([^)]*\)|\[[^\]]*\]/g, '').trim() || trackTitle;
    const queries = Array.from(new Set([
        `${artistName} ${trackTitle}`.trim(),
        `${artistName} ${cleanSearchTitle}`.trim()
    ]));

    // 1. Deezer Search API
    for (const q of queries) {
        const data = await fetchJsonWithTimeout(
            `https://api.deezer.com/search?limit=8&q=${encodeURIComponent(q)}`
        );
        const candidates = (data && Array.isArray(data.data) ? data.data : []).map(x => ({
            title: x.title || x.title_short || '',
            artist: x.artist && x.artist.name ? x.artist.name : '',
            previewUrl: x.preview || ''
        }));
        const best = pickBestPreviewCandidate(candidates, trackTitle, artistName);
        if (best) return best.previewUrl;
    }

    // 2. iTunes Search API (US, затем RU)
    for (const country of ['US', 'RU']) {
        for (const q of queries) {
            const data = await fetchJsonWithTimeout(
                `https://itunes.apple.com/search?media=music&entity=song&country=${country}&limit=8&term=${encodeURIComponent(q)}`
            );
            const candidates = (data && Array.isArray(data.results) ? data.results : []).map(x => ({
                title: x.trackName || '',
                artist: x.artistName || '',
                previewUrl: x.previewUrl || ''
            }));
            const best = pickBestPreviewCandidate(candidates, trackTitle, artistName);
            if (best) return best.previewUrl;
        }
    }

    return null;
}

async function findMatchingLibraryTrack(trackTitle, artistName) {
    const userTracks = await db.allAsync('SELECT * FROM user_tracks ORDER BY created_at DESC, id DESC');
    const cleanTarget = normalizeForMatch(trackTitle);
    const normTargetArtist = normalizeForMatch(artistName);
    if (!cleanTarget) return null;

    for (const t of userTracks) {
        const diskPath = getTrackDiskPath(t);
        if (!diskPath || !fs.existsSync(diskPath)) continue;

        const cleanT = normalizeForMatch(t.title || t.original_name || '');
        if (!cleanT) continue;

        const normUserArtist = normalizeForMatch(t.artist || '');
        const hasKnownArtist = normUserArtist && normUserArtist !== normalizeForMatch(DEFAULT_ARTIST);
        if (hasKnownArtist && normTargetArtist && !artistsMatch(normUserArtist, normTargetArtist)) {
            continue;
        }

        if (cleanT === cleanTarget || (hasKnownArtist && cleanT.length >= 4 && cleanTarget.length >= 4 &&
            (cleanT.includes(cleanTarget) || cleanTarget.includes(cleanT)))) {
            return t;
        }
    }
    return null;
}

// ==================== API: Статистика, Артисты, Альбомы и Превью ====================

app.get('/api/stats', async (req, res, next) => {
    try {
        const row = await db.getAsync(`
            SELECT
                (SELECT COUNT(*) FROM artists) AS artists,
                (SELECT COUNT(*) FROM albums) AS albums,
                (SELECT COUNT(*) FROM tracks) AS tracks,
                (SELECT COUNT(*) FROM user_tracks) AS userTracks,
                (SELECT COUNT(*) FROM user_tracks WHERE is_favorite = 1) AS favorites,
                (SELECT COUNT(*) FROM playlists) AS playlists
        `);
        res.json({
            artists: row ? row.artists : 0,
            albums: row ? row.albums : 0,
            tracks: row ? row.tracks : 0,
            userTracks: row ? row.userTracks : 0,
            favorites: row ? row.favorites : 0,
            playlists: row ? row.playlists : 0
        });
    } catch (err) {
        next(err);
    }
});

app.get('/api/artists', async (req, res, next) => {
    try {
        const artists = await db.allAsync(`
            SELECT
                a.*,
                COUNT(DISTINCT al.id) AS albumCount,
                COUNT(t.id) AS trackCount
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

app.get('/api/albums/:id', async (req, res, next) => {
    try {
        const albumId = parsePositiveInt(req.params.id);
        if (!albumId) return res.status(400).json({ error: 'Некорректный ID альбома' });

        const album = await db.getAsync(`
            SELECT al.*, ar.name AS artist_name, ar.image AS artist_image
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

app.get('/api/tracks/:id/preview', async (req, res, next) => {
    try {
        const trackId = parsePositiveInt(req.params.id);
        if (!trackId) return res.status(400).json({ error: 'Некорректный ID трека' });

        const track = await db.getAsync(`
            SELECT t.*, al.title AS album_title, al.cover AS album_cover, ar.name AS artist_name
            FROM tracks t
            JOIN albums al ON al.id = t.album_id
            JOIN artists ar ON ar.id = al.artist_id
            WHERE t.id = ?
        `, [trackId]);

        if (!track) return res.status(404).json({ error: 'Трек не найден в каталоге' });

        // Приоритет 1: полный файл из личной библиотеки пользователя
        const libMatch = await findMatchingLibraryTrack(track.title, track.artist_name);
        if (libMatch) {
            return res.json({
                source: 'library',
                url: `/uploads/${encodeURIComponent(libMatch.filename)}`,
                duration: libMatch.duration || 0,
                track: serializeUserTrack(libMatch)
            });
        }

        // Приоритет 2: кэшированное официальное 30-сек превью
        const cached = previewCache.get(trackId);
        if (cached && cached.expiresAt > Date.now()) {
            if (!cached.url) {
                return res.status(404).json({ error: 'Превью для этого трека не найдено. Загрузите файл в «Мою музыку».' });
            }
            return res.json({
                source: 'preview',
                url: cached.url,
                duration: 30,
                title: track.title,
                artist: track.artist_name,
                album: track.album_title,
                cover: track.album_cover
            });
        }

        const previewUrl = await searchOfficialPreview(track.artist_name, track.title);
        previewCache.set(trackId, {
            url: previewUrl,
            expiresAt: Date.now() + PREVIEW_CACHE_TTL_MS
        });

        if (!previewUrl) {
            return res.status(404).json({ error: 'Превью для этого трека не найдено. Загрузите файл в «Мою музыку».' });
        }

        res.json({
            source: 'preview',
            url: previewUrl,
            duration: 30,
            title: track.title,
            artist: track.artist_name,
            album: track.album_title,
            cover: track.album_cover
        });
    } catch (err) {
        next(err);
    }
});

// ==================== Автономный загрузчик аудио (yt-dlp) ====================

const activeCatalogDownloads = new Map(); // trackId -> Promise

function isSupportedMediaUrl(raw) {
    try {
        const u = new URL(raw);
        return u.protocol === 'http:' || u.protocol === 'https:';
    } catch (e) {
        return false;
    }
}

function cleanYtTitle(rawTitle) {
    if (typeof rawTitle !== 'string') return '';
    return rawTitle
        .replace(/\[(official|lyric|lyrics|audio|video|visualizer|explicit|hd|hq|4k)[^\]]*\]/gi, '')
        .replace(/\((official\s*(music\s*)?(video|audio)|lyric\s*video|lyrics|audio|visualizer|explicit|hd|hq|4k)\)/gi, '')
        .replace(/\s+/g, ' ')
        .trim();
}

function cleanYtUploader(raw) {
    if (typeof raw !== 'string') return '';
    return raw.replace(/\s*-\s*Topic$/i, '').trim();
}

async function downloadCoverFromUrl(thumbUrl) {
    if (!thumbUrl || !isSupportedMediaUrl(thumbUrl)) return null;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    try {
        const res = await fetch(thumbUrl, {
            signal: controller.signal,
            headers: { 'User-Agent': 'AmethystMusic/1.0' }
        });
        if (!res.ok) return null;
        const ctype = (res.headers.get('content-type') || '').toLowerCase();
        if (!ctype.startsWith('image/')) return null;
        const arrBuf = await res.arrayBuffer();
        const buf = Buffer.from(arrBuf);
        if (!buf.length || buf.length > 5 * 1024 * 1024) return null;
        const ext = ctype.includes('png') ? '.png' : (ctype.includes('webp') ? '.webp' : '.jpg');
        const coverName = `cover-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
        const coverPath = resolveUploadPath(coverName);
        if (!coverPath) return null;
        await fs.promises.writeFile(coverPath, buf);
        return coverName;
    } catch (e) {
        return null;
    } finally {
        clearTimeout(timer);
    }
}

function parseCatalogDurationSec(raw) {
    if (typeof raw === 'number' && Number.isFinite(raw)) return Math.round(raw);
    if (typeof raw !== 'string') return 0;
    const parts = raw.trim().split(':').map(Number);
    if (parts.some(n => !Number.isFinite(n) || n < 0)) return 0;
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    return 0;
}

function isTruncatedPreviewDownload(dl, expectedDurationSec = 0) {
    const info = (dl && dl.info) || {};
    const extractor = String(info.extractor || info.extractor_key || '').toLowerCase();
    const formatId = String(info.format_id || '').toLowerCase();
    const duration = Math.round(Number(dl.actualDuration || info.duration || 0));
    const size = Number(dl.size || 0);

    // SoundCloud Go+ отдаёт 30-сек MP3 превью (~476 КБ) с format_id *preview*
    if (extractor.includes('soundcloud')) {
        if (formatId.includes('preview')) return true;
        if (duration >= 28 && duration <= 32 && size > 0 && size < 540000) return true;
    }

    // Если в каталоге трек длиннее минуты, а скачался 30-секундный фрагмент — это превью/обрывок
    if (expectedDurationSec >= 60 && duration > 0 && duration <= 35 && duration < expectedDurationSec * 0.45) {
        return true;
    }

    return false;
}

async function downloadAudioWithYtDlp(targetSpec, isDirectUrl = false, options = {}) {
    const runner = await resolveYtDlpRunner({ autoInstall: true });
    if (!runner) {
        const err = new Error('Утилита yt-dlp не найдена и не удалось установить её автоматически. Установите вручную: pip install yt-dlp');
        err.status = 503;
        throw err;
    }

    const expectedDurationSec = Math.max(0, Number(options.expectedDurationSec) || 0);
    const minDurationSec = !isDirectUrl && expectedDurationSec >= 60
        ? Math.min(45, Math.max(36, Math.floor(expectedDurationSec * 0.35)))
        : 0;

    const filePrefix = `yt-${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const outTemplate = path.join(UPLOADS_DIR, `${filePrefix}.%(ext)s`);
    const args = [
        ...runner.prefixArgs,
        '--no-playlist',
        '--no-warnings',
        '--no-progress',
        '--print-json',
        '-f', 'bestaudio[ext=m4a]/bestaudio[ext=mp3]/bestaudio[ext=opus]/bestaudio[ext=webm]/bestaudio',
        '--max-filesize', '60M',
        '-o', outTemplate
    ];
    if (!isDirectUrl) {
        const filterExpr = minDurationSec > 0
            ? `duration >= ${minDurationSec} & duration < 1200`
            : 'duration < 1200';
        args.push('--match-filter', filterExpr);
    }
    args.push(targetSpec);

    try {
        const { stdout } = await execFileAsync(runner.cmd, args, { timeout: 95000 });
        const jsonLine = stdout.trim().split(/\r?\n/).reverse().find(l => l.trim().startsWith('{'));
        const info = jsonLine ? JSON.parse(jsonLine) : {};

        // Находим реально сохранённый файл строго внутри UPLOADS_DIR
        let savedPath = null;
        const candPaths = [];
        if (Array.isArray(info.requested_downloads) && info.requested_downloads[0] && info.requested_downloads[0].filepath) {
            candPaths.push(info.requested_downloads[0].filepath);
        }
        if (info._filename) candPaths.push(info._filename);

        for (const cp of candPaths) {
            const safeP = resolveUploadPath(path.basename(cp));
            if (safeP && fs.existsSync(safeP)) {
                savedPath = safeP;
                break;
            }
        }
        if (!savedPath) {
            const entries = await fs.promises.readdir(UPLOADS_DIR);
            const matched = entries.find(f => f.startsWith(`${filePrefix}.`) && !f.endsWith('.part') && !f.endsWith('.ytdl'));
            if (matched) savedPath = resolveUploadPath(matched);
        }
        if (!savedPath || !fs.existsSync(savedPath)) {
            throw new Error('yt-dlp завершил работу, но аудиофайл не был сохранён (возможно, трек недоступен или превышает лимит 60 МБ).');
        }

        const ext = path.extname(savedPath).toLowerCase();
        if (!ALLOWED_AUDIO_EXTS.has(ext)) {
            safeUnlink(savedPath);
            throw new Error(`Неподдерживаемый формат аудио (${ext || 'unknown'}).`);
        }

        const stat = await fs.promises.stat(savedPath);
        let actualDuration = Math.round(Number(info.duration) || 0);
        try {
            const parsed = await mm.parseFile(savedPath);
            if (parsed.format && parsed.format.duration) {
                actualDuration = Math.round(parsed.format.duration);
            }
        } catch (e) {}

        const extMimeMap = {
            '.m4a': 'audio/mp4',
            '.mp3': 'audio/mpeg',
            '.webm': 'audio/webm',
            '.opus': 'audio/opus',
            '.ogg': 'audio/ogg',
            '.aac': 'audio/aac',
            '.flac': 'audio/flac',
            '.wav': 'audio/wav'
        };

        const result = {
            filepath: savedPath,
            filename: path.basename(savedPath),
            size: stat.size,
            mimetype: extMimeMap[ext] || 'audio/mp4',
            actualDuration,
            info
        };

        if (!isDirectUrl && isTruncatedPreviewDownload(result, expectedDurationSec)) {
            safeUnlink(savedPath);
            throw new Error('Источник вернул только 30-секундное превью вместо полной версии трека.');
        }

        return result;
    } catch (err) {
        // Чистим временные/недокачанные файлы при ошибке
        try {
            const entries = await fs.promises.readdir(UPLOADS_DIR);
            for (const f of entries) {
                if (f.startsWith(`${filePrefix}.`)) {
                    safeUnlink(resolveUploadPath(f));
                }
            }
        } catch (e) {}

        const rawMsg = String(err.stderr || err.message || 'Ошибка скачивания');
        const cleanErr = new Error(
            rawMsg.includes('timed out') || err.killed
                ? 'Превышено время ожидания скачивания (95 сек).'
                : `Не удалось скачать трек: ${rawMsg.split(/\r?\n/).filter(Boolean).slice(-2).join(' ').slice(0, 260)}`
        );
        cleanErr.status = err.status || 502;
        cleanErr.expose = true;
        throw cleanErr;
    }
}

async function downloadAudioWithFallback(candidates, options = {}) {
    let lastErr = null;
    for (const spec of candidates) {
        if (!spec || !spec.target) continue;
        try {
            return await downloadAudioWithYtDlp(spec.target, Boolean(spec.isDirectUrl), options);
        } catch (err) {
            lastErr = err;
            // Если утилита вообще не установлена — дальше пробовать бессмысленно
            if (err.status === 503) throw err;
        }
    }
    if (lastErr) throw lastErr;
    const err = new Error('Трек не найден на YouTube и SoundCloud.');
    err.status = 404;
    err.expose = true;
    throw err;
}

app.get('/api/downloader/status', async (req, res) => {
    const runner = await resolveYtDlpRunner();
    res.json({
        available: Boolean(runner),
        version: runner ? runner.version : null
    });
});

app.post('/api/tracks/:id/download', async (req, res, next) => {
    try {
        const trackId = parsePositiveInt(req.params.id);
        if (!trackId) return res.status(400).json({ error: 'Некорректный ID трека' });

        const track = await db.getAsync(`
            SELECT t.*, al.title AS album_title, al.cover AS album_cover, ar.name AS artist_name
            FROM tracks t
            JOIN albums al ON al.id = t.album_id
            JOIN artists ar ON ar.id = al.artist_id
            WHERE t.id = ?
        `, [trackId]);

        if (!track) return res.status(404).json({ error: 'Трек не найден в каталоге' });

        // Уже есть в библиотеке — не качаем повторно
        const existing = await findMatchingLibraryTrack(track.title, track.artist_name);
        if (existing) {
            previewCache.delete(trackId);
            return res.json({
                alreadyExists: true,
                message: 'Трек уже есть в вашей медиатеке',
                track: serializeUserTrack(existing)
            });
        }

        // Защита от двойного клика по одному и тому же треку
        if (activeCatalogDownloads.has(trackId)) {
            const result = await activeCatalogDownloads.get(trackId);
            return res.json(result);
        }

        const jobPromise = (async () => {
            const cleanTitle = (track.title || '').replace(/\([^)]*\)|\[[^\]]*\]/g, '').trim() || track.title;
            const baseQ = `${track.artist_name} - ${cleanTitle}`.trim();
            const plainQ = `${track.artist_name} ${cleanTitle}`.trim();
            const expectedDurationSec = parseCatalogDurationSec(track.duration);
            // Каскад источников: сначала полные версии YouTube (audio / обычный / Topic), и только потом SoundCloud (с отсевом 30-сек Go+ превью)
            const dl = await downloadAudioWithFallback([
                { target: `ytsearch1:${baseQ} audio`, isDirectUrl: false },
                { target: `ytsearch1:${plainQ}`, isDirectUrl: false },
                { target: `ytsearch1:${baseQ} topic`, isDirectUrl: false },
                { target: `scsearch1:${plainQ}`, isDirectUrl: false }
            ], { expectedDurationSec });

            let duration = dl.actualDuration || Math.round(Number(dl.info.duration) || 0);
            try {
                const parsed = await mm.parseFile(dl.filepath);
                if (parsed.format && parsed.format.duration) {
                    duration = Math.round(parsed.format.duration);
                }
            } catch (e) {}

            let cover = (track.album_cover && coverExistsOnDisk(track.album_cover)) ? track.album_cover : null;
            if (!cover && dl.info.thumbnail) {
                cover = await downloadCoverFromUrl(dl.info.thumbnail);
            }

            const originalName = `${track.artist_name} - ${track.title}${path.extname(dl.filename)}`;
            const ins = await db.runAsync(
                `INSERT INTO user_tracks (title, artist, album, filename, filepath, original_name, size, type, duration, cover)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    track.title,
                    track.artist_name || DEFAULT_ARTIST,
                    track.album_title || DEFAULT_ALBUM,
                    dl.filename,
                    dl.filepath,
                    originalName,
                    dl.size,
                    dl.mimetype,
                    duration,
                    cover
                ]
            );

            previewCache.delete(trackId);
            const inserted = await db.getAsync('SELECT * FROM user_tracks WHERE id = ?', [ins.lastID]);
            return {
                alreadyExists: false,
                message: `Трек «${track.title}» скачан и добавлен в медиатеку`,
                track: serializeUserTrack(inserted)
            };
        })();

        activeCatalogDownloads.set(trackId, jobPromise);
        try {
            const payload = await jobPromise;
            res.status(payload.alreadyExists ? 200 : 201).json(payload);
        } finally {
            activeCatalogDownloads.delete(trackId);
        }
    } catch (err) {
        next(err);
    }
});

app.post('/api/user-tracks/import-yt', async (req, res, next) => {
    try {
        const rawQuery = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
        if (!rawQuery) {
            return res.status(400).json({ error: 'Введите название трека или ссылку YouTube / SoundCloud' });
        }
        if (rawQuery.length > 320) {
            return res.status(400).json({ error: 'Слишком длинный запрос (максимум 320 символов)' });
        }

        const isUrl = /^https?:\/\//i.test(rawQuery);
        if (isUrl && !isSupportedMediaUrl(rawQuery)) {
            return res.status(400).json({ error: 'Некорректная ссылка' });
        }

        const dl = isUrl
            ? await downloadAudioWithYtDlp(rawQuery, true)
            : await downloadAudioWithFallback([
                { target: `ytsearch1:${rawQuery} audio`, isDirectUrl: false },
                { target: `ytsearch1:${rawQuery}`, isDirectUrl: false },
                { target: `scsearch1:${rawQuery}`, isDirectUrl: false }
            ]);

        let ytTitle = cleanYtTitle(dl.info.track || dl.info.title || rawQuery);
        let ytArtist = cleanYtUploader(dl.info.artist || dl.info.creator || dl.info.uploader || '');
        const ytAlbum = typeof dl.info.album === 'string' ? dl.info.album.trim() : '';

        // Если заголовок YouTube формата "Artist - Track", аккуратно разделяем на исполнителя и название
        const dashSplit = ytTitle.match(/^(.+?)\s+[-—–]\s+(.+)$/);
        if (dashSplit && dashSplit[1].trim() && dashSplit[2].trim()) {
            const left = dashSplit[1].trim();
            const right = dashSplit[2].trim();
            if (!ytArtist || artistsMatch(normalizeForMatch(left), normalizeForMatch(ytArtist))) {
                ytArtist = left;
                ytTitle = right;
            }
        }
        const syntheticOrig = `${ytArtist ? `${ytArtist} - ` : ''}${ytTitle}${path.extname(dl.filename)}`;

        const catalogCache = await loadCatalogCache();
        const meta = await extractMetadata(dl.filepath, syntheticOrig, {
            title: ytTitle || undefined,
            artist: ytArtist || undefined,
            album: ytAlbum || undefined,
            duration: Math.round(Number(dl.info.duration) || 0)
        }, catalogCache);

        if (!meta.duration && dl.info.duration) {
            meta.duration = Math.round(Number(dl.info.duration) || 0);
        }
        if (!meta.cover && dl.info.thumbnail) {
            meta.cover = await downloadCoverFromUrl(dl.info.thumbnail);
        }

        const ins = await db.runAsync(
            `INSERT INTO user_tracks (title, artist, album, filename, filepath, original_name, size, type, duration, cover)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                meta.title,
                meta.artist,
                meta.album,
                dl.filename,
                dl.filepath,
                syntheticOrig,
                dl.size,
                dl.mimetype,
                meta.duration,
                meta.cover
            ]
        );

        const inserted = await db.getAsync('SELECT * FROM user_tracks WHERE id = ?', [ins.lastID]);
        res.status(201).json({
            message: `Добавлено: ${meta.artist} — ${meta.title}`,
            track: serializeUserTrack(inserted),
            sourceUrl: dl.info.webpage_url || null
        });
    } catch (err) {
        next(err);
    }
});

// ==================== API: Пользовательские треки ====================

app.get('/api/user-tracks', async (req, res, next) => {
    try {
        const tracks = await db.allAsync(`
            SELECT * FROM user_tracks
            ORDER BY CASE WHEN position IS NULL THEN 0 ELSE 1 END, position ASC, created_at DESC, id DESC
        `);
        res.json(tracks.map(serializeUserTrack));
    } catch (err) {
        next(err);
    }
});

app.put('/api/user-tracks/reorder', async (req, res, next) => {
    try {
        const rawIds = Array.isArray(req.body?.trackIds) ? req.body.trackIds : [];
        const ids = Array.from(new Set(rawIds.map(v => parsePositiveInt(String(v))).filter(Boolean)));
        if (!ids.length) return res.status(400).json({ error: 'Список треков пуст' });

        await db.runAsync('BEGIN TRANSACTION');
        try {
            for (let i = 0; i < ids.length; i++) {
                await db.runAsync('UPDATE user_tracks SET position = ? WHERE id = ?', [i, ids[i]]);
            }
            await db.runAsync('COMMIT');
        } catch (txErr) {
            await db.runAsync('ROLLBACK').catch(() => {});
            throw txErr;
        }
        res.json({ message: 'Порядок треков сохранён', count: ids.length });
    } catch (err) {
        next(err);
    }
});

app.post('/api/user-tracks', upload.any(), async (req, res, next) => {
    const createdCovers = [];
    try {
        if (!req.files || !req.files.length) {
            return res.status(400).json({ error: 'Файлы не были загружены' });
        }

        const catalogCache = await loadCatalogCache();
        const savedTracks = [];
        let skippedDuplicates = 0;

        for (const file of req.files) {
            const originalName = decodeOriginalName(file.originalname);

            // Защита от дубликатов: пропускаем файл, если в библиотеке уже есть трек с таким же именем и размером
            if (originalName && file.size > 0) {
                const dup = await db.getAsync(
                    'SELECT id FROM user_tracks WHERE original_name = ? AND size = ? LIMIT 1',
                    [originalName, file.size]
                );
                if (dup) {
                    safeUnlink(file.path);
                    skippedDuplicates++;
                    continue;
                }
            }

            const meta = await extractMetadata(file.path, originalName, null, catalogCache);
            if (meta.cover && meta.cover.startsWith('cover-')) {
                createdCovers.push(meta.cover);
            }

            const result = await db.runAsync(
                `INSERT INTO user_tracks (title, artist, album, filename, filepath, original_name, size, type, duration, cover, lyrics)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    meta.title,
                    meta.artist,
                    meta.album,
                    file.filename,
                    file.path,
                    originalName,
                    file.size,
                    file.mimetype,
                    meta.duration,
                    meta.cover,
                    meta.lyrics || null
                ]
            );

            const inserted = await db.getAsync('SELECT * FROM user_tracks WHERE id = ?', [result.lastID]);
            savedTracks.push(serializeUserTrack(inserted));
        }

        let message = `Загружено ${savedTracks.length} трек(ов)`;
        if (skippedDuplicates > 0 && savedTracks.length === 0) {
            message = `Дубликаты пропущены (${skippedDuplicates}): эти файлы уже есть в библиотеке`;
        } else if (skippedDuplicates > 0) {
            message = `Загружено ${savedTracks.length} трек(ов), пропущено дубликатов: ${skippedDuplicates}`;
        }

        res.status(savedTracks.length > 0 ? 201 : 200).json({
            message,
            tracks: savedTracks,
            skippedDuplicates
        });
    } catch (err) {
        if (req.files && req.files.length) {
            for (const file of req.files) {
                safeUnlink(file.path);
            }
        }
        for (const c of createdCovers) {
            safeUnlink(resolveUploadPath(c));
        }
        next(err);
    }
});

app.patch('/api/user-tracks/:id', async (req, res, next) => {
    try {
        const trackId = parsePositiveInt(req.params.id);
        if (!trackId) return res.status(400).json({ error: 'Некорректный ID трека' });

        const existing = await db.getAsync('SELECT * FROM user_tracks WHERE id = ?', [trackId]);
        if (!existing) return res.status(404).json({ error: 'Трек не найден' });

        const body = req.body || {};
        const hasTitle = Object.prototype.hasOwnProperty.call(body, 'title');
        const hasArtist = Object.prototype.hasOwnProperty.call(body, 'artist');
        const hasAlbum = Object.prototype.hasOwnProperty.call(body, 'album');
        const hasFavorite = Object.prototype.hasOwnProperty.call(body, 'is_favorite');
        const hasLyrics = Object.prototype.hasOwnProperty.call(body, 'lyrics');

        let title = existing.title;
        let artist = existing.artist;
        let album = existing.album;
        let isFavorite = existing.is_favorite ? 1 : 0;
        let lyrics = existing.lyrics || '';

        if (hasTitle) {
            const rawTitle = typeof body.title === 'string' ? body.title.trim() : '';
            if (!rawTitle) {
                return res.status(400).json({ error: 'Название трека не может быть пустым' });
            }
            title = rawTitle.slice(0, 200);
        }
        if (hasArtist) {
            const rawArtist = typeof body.artist === 'string' ? body.artist.trim() : '';
            artist = (rawArtist || DEFAULT_ARTIST).slice(0, 200);
        }
        if (hasAlbum) {
            const rawAlbum = typeof body.album === 'string' ? body.album.trim() : '';
            album = (rawAlbum || DEFAULT_ALBUM).slice(0, 200);
        }
        if (hasFavorite) {
            isFavorite = body.is_favorite ? 1 : 0;
        }
        if (hasLyrics) {
            lyrics = typeof body.lyrics === 'string' ? body.lyrics.trim().slice(0, 20000) : '';
        }

        await db.runAsync(
            'UPDATE user_tracks SET title = ?, artist = ?, album = ?, is_favorite = ?, lyrics = ? WHERE id = ?',
            [title, artist, album, isFavorite, lyrics || null, trackId]
        );

        const updated = await db.getAsync('SELECT * FROM user_tracks WHERE id = ?', [trackId]);
        res.json({ message: 'Данные трека обновлены', track: serializeUserTrack(updated) });
    } catch (err) {
        next(err);
    }
});

// Загрузка пользовательской обложки для трека
app.post('/api/user-tracks/:id/cover', uploadCover.single('cover'), async (req, res, next) => {
    try {
        const trackId = parsePositiveInt(req.params.id);
        if (!trackId) {
            if (req.file) safeUnlink(req.file.path);
            return res.status(400).json({ error: 'Некорректный ID трека' });
        }
        if (!req.file) {
            return res.status(400).json({ error: 'Файл обложки не выбран' });
        }

        const existing = await db.getAsync('SELECT * FROM user_tracks WHERE id = ?', [trackId]);
        if (!existing) {
            safeUnlink(req.file.path);
            return res.status(404).json({ error: 'Трек не найден' });
        }

        if (existing.cover && existing.cover.startsWith('cover-')) {
            safeUnlink(resolveUploadPath(existing.cover));
        }

        await db.runAsync('UPDATE user_tracks SET cover = ? WHERE id = ?', [req.file.filename, trackId]);
        const updated = await db.getAsync('SELECT * FROM user_tracks WHERE id = ?', [trackId]);
        res.json({ message: 'Обложка обновлена', track: serializeUserTrack(updated) });
    } catch (err) {
        if (req.file) safeUnlink(req.file.path);
        next(err);
    }
});

// Отметка времени последнего прослушивания и счётчика play_count
app.post('/api/user-tracks/:id/play', async (req, res, next) => {
    try {
        const trackId = parsePositiveInt(req.params.id);
        if (!trackId) return res.status(400).json({ error: 'Некорректный ID трека' });

        await db.runAsync(
            'UPDATE user_tracks SET last_played_at = CURRENT_TIMESTAMP, play_count = COALESCE(play_count, 0) + 1 WHERE id = ?',
            [trackId]
        );
        const row = await db.getAsync('SELECT play_count, last_played_at FROM user_tracks WHERE id = ?', [trackId]);
        res.json({ ok: true, play_count: row ? Number(row.play_count) || 0 : 0, last_played_at: row ? row.last_played_at : null });
    } catch (err) {
        next(err);
    }
});

// Глобальный поиск по всему порталу (Ctrl+K): артисты, альбомы, треки каталога, личные треки, плейлисты
app.get('/api/search', async (req, res, next) => {
    try {
        const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
        if (!q) {
            return res.json({ artists: [], albums: [], catalogTracks: [], userTracks: [], playlists: [] });
        }
        const like = `%${q.toLowerCase()}%`;

        const [artists, albums, catalogTracks, userTracks, playlists] = await Promise.all([
            db.allAsync(
                `SELECT id, name, genre, image, country FROM artists
                 WHERE LOWER(name) LIKE ? OR LOWER(COALESCE(genre, '')) LIKE ? OR LOWER(COALESCE(country, '')) LIKE ?
                 ORDER BY name ASC LIMIT 6`,
                [like, like, like]
            ),
            db.allAsync(
                `SELECT al.id, al.title, al.year, al.cover, al.artist_id, ar.name AS artist_name
                 FROM albums al
                 LEFT JOIN artists ar ON ar.id = al.artist_id
                 WHERE LOWER(al.title) LIKE ? OR LOWER(COALESCE(ar.name, '')) LIKE ?
                 ORDER BY al.year DESC LIMIT 6`,
                [like, like]
            ),
            db.allAsync(
                `SELECT t.id, t.title, t.duration, al.id AS album_id, al.title AS album_title, al.cover AS album_cover, ar.id AS artist_id, ar.name AS artist_name
                 FROM tracks t
                 JOIN albums al ON al.id = t.album_id
                 JOIN artists ar ON ar.id = al.artist_id
                 WHERE LOWER(t.title) LIKE ? OR LOWER(ar.name) LIKE ?
                 LIMIT 8`,
                [like, like]
            ),
            db.allAsync(
                `SELECT * FROM user_tracks
                 WHERE LOWER(COALESCE(title, '')) LIKE ? OR LOWER(COALESCE(artist, '')) LIKE ? OR LOWER(COALESCE(album, '')) LIKE ?
                 ORDER BY COALESCE(play_count, 0) DESC, created_at DESC LIMIT 8`,
                [like, like, like]
            ),
            db.allAsync(
                `SELECT id, name, description FROM playlists
                 WHERE LOWER(name) LIKE ? OR LOWER(COALESCE(description, '')) LIKE ?
                 ORDER BY created_at DESC LIMIT 5`,
                [like, like]
            )
        ]);

        res.json({
            artists,
            albums,
            catalogTracks,
            userTracks: userTracks.map(serializeUserTrack),
            playlists
        });
    } catch (err) {
        next(err);
    }
});

// Автопоиск текста песни (приоритет — синхронизированные .lrc с ближайшей длительностью)
app.get('/api/lyrics/search', async (req, res, next) => {
    try {
        const artist = typeof req.query.artist === 'string' ? req.query.artist.trim() : '';
        const title = typeof req.query.title === 'string' ? req.query.title.trim() : '';
        const targetDur = Number(req.query.duration) > 0 ? Math.round(Number(req.query.duration)) : 0;
        const trackId = req.query.trackId ? parsePositiveInt(String(req.query.trackId)) : null;
        const force = req.query.force === '1' || req.query.force === 'true';

        // Если это трек из медиатеки и поиск не принудительный — сначала проверяем сохранённый текст в БД
        if (trackId && !force) {
            const row = await db.getAsync('SELECT title, artist, duration, lyrics FROM user_tracks WHERE id = ?', [trackId]);
            if (row && typeof row.lyrics === 'string' && row.lyrics.trim()) {
                const savedLyrics = row.lyrics.trim();
                const isSynced = /\[\d{1,2}:\d{2}/.test(savedLyrics);
                return res.json({
                    syncedLyrics: isSynced ? savedLyrics : '',
                    plainLyrics: isSynced ? '' : savedLyrics,
                    lyrics: savedLyrics,
                    trackName: row.title || title,
                    artistName: row.artist || artist,
                    duration: Number(row.duration) || targetDur,
                    fromDb: true
                });
            }
        }

        if (!title) return res.status(400).json({ error: 'Укажите название трека' });

        const cleanTitle = title.replace(/\([^)]*\)|\[[^\]]*\]/g, '').trim() || title;
        const cleanArtist = artist && artist !== DEFAULT_ARTIST ? artist : '';

        const getMaxLrcTimestamp = (lrc) => {
            if (!lrc || typeof lrc !== 'string') return 0;
            let maxT = 0;
            const re = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;
            let m;
            while ((m = re.exec(lrc)) !== null) {
                const sec = parseInt(m[1], 10) * 60 + parseInt(m[2], 10) + (m[3] ? parseInt(m[3].padEnd(3, '0').slice(0, 3), 10) / 1000 : 0);
                if (sec > maxT) maxT = sec;
            }
            return maxT;
        };
        const lrcFitsDuration = (lrc, dur) => {
            if (!(dur > 0) || !lrc) return true;
            const maxT = getMaxLrcTimestamp(lrc);
            return maxT <= dur + 8;
        };

        let match = null;
        if (cleanArtist) {
            let directUrl = `https://lrclib.net/api/get?artist_name=${encodeURIComponent(cleanArtist)}&track_name=${encodeURIComponent(cleanTitle)}`;
            if (targetDur > 0) directUrl += `&duration=${targetDur}`;
            const direct = await fetchJsonWithTimeout(directUrl, 6000);
            if (direct && direct.syncedLyrics && lrcFitsDuration(direct.syncedLyrics, targetDur)) {
                match = direct;
            } else if (direct && direct.plainLyrics) {
                match = direct;
            }
        }

        // Если прямой запрос не дал подходящего синхронизированного текста — ищем через /api/search и проверяем реальные таймкоды
        if (!match || !match.syncedLyrics || !lrcFitsDuration(match.syncedLyrics, targetDur)) {
            const q = cleanArtist ? `${cleanArtist} ${cleanTitle}` : cleanTitle;
            const list = await fetchJsonWithTimeout(`https://lrclib.net/api/search?q=${encodeURIComponent(q)}`, 6000);
            if (Array.isArray(list) && list.length > 0) {
                const normTitle = normalizeForMatch(cleanTitle);
                const normArtist = normalizeForMatch(cleanArtist);

                const scoreItem = (item) => {
                    if (!item || (!item.syncedLyrics && !item.plainLyrics)) return -1;
                    let score = item.syncedLyrics ? 1000 : 100;
                    const itTitle = normalizeForMatch(item.trackName || '');
                    const itArtist = normalizeForMatch(item.artistName || '');
                    if (itTitle === normTitle) score += 200;
                    else if (itTitle && normTitle && (itTitle.includes(normTitle) || normTitle.includes(itTitle))) score += 80;
                    if (normArtist && artistsMatch(itArtist, normArtist)) score += 150;
                    if (targetDur > 0 && Number(item.duration) > 0) {
                        const diff = Math.abs(Number(item.duration) - targetDur);
                        score += Math.max(0, 120 - diff * 4);
                    }
                    if (targetDur > 0 && item.syncedLyrics) {
                        const maxT = getMaxLrcTimestamp(item.syncedLyrics);
                        if (maxT > targetDur + 8) {
                            score -= 600;
                        } else if (maxT > 0 && maxT >= targetDur * 0.55) {
                            score += 90;
                        }
                    }
                    return score;
                };

                const sorted = list
                    .map(item => ({ item, score: scoreItem(item) }))
                    .filter(x => x.score >= 0)
                    .sort((a, b) => b.score - a.score);

                if (sorted.length > 0) {
                    const best = sorted[0].item;
                    if (
                        !match ||
                        (!match.syncedLyrics && best.syncedLyrics) ||
                        (match.syncedLyrics && !lrcFitsDuration(match.syncedLyrics, targetDur)) ||
                        (targetDur > 0 && best.syncedLyrics && lrcFitsDuration(best.syncedLyrics, targetDur))
                    ) {
                        match = best;
                    }
                }
            }
        }

        if (!match) {
            return res.status(404).json({ error: 'Текст песни не найден' });
        }

        res.json({
            syncedLyrics: match.syncedLyrics || '',
            plainLyrics: match.plainLyrics || '',
            lyrics: match.syncedLyrics || match.plainLyrics || '',
            trackName: match.trackName || title,
            artistName: match.artistName || artist,
            duration: Number(match.duration) || 0
        });
    } catch (err) {
        next(err);
    }
});

// Массовые действия с выбранными треками (удалить, в избранное, в плейлист)
app.post('/api/user-tracks/bulk', async (req, res, next) => {
    try {
        const action = typeof req.body?.action === 'string' ? req.body.action : '';
        const rawIds = Array.isArray(req.body?.ids) ? req.body.ids : [];
        const ids = Array.from(new Set(rawIds.map(v => parsePositiveInt(String(v))).filter(Boolean)));
        if (!ids.length) return res.status(400).json({ error: 'Не выбраны треки' });

        const placeholders = ids.map(() => '?').join(',');

        if (action === 'favorite' || action === 'unfavorite') {
            const val = action === 'favorite' ? 1 : 0;
            await db.runAsync(`UPDATE user_tracks SET is_favorite = ? WHERE id IN (${placeholders})`, [val, ...ids]);
            return res.json({
                message: val ? `Добавлено в избранное: ${ids.length}` : `Убрано из избранного: ${ids.length}`,
                count: ids.length
            });
        }

        if (action === 'delete') {
            const rows = await db.allAsync(`SELECT * FROM user_tracks WHERE id IN (${placeholders})`, ids);
            for (const tr of rows) {
                safeUnlink(getTrackDiskPath(tr));
                if (tr.cover && tr.cover.startsWith('cover-')) {
                    safeUnlink(resolveUploadPath(tr.cover));
                }
            }
            await db.runAsync(`DELETE FROM user_tracks WHERE id IN (${placeholders})`, ids);
            return res.json({ message: `Удалено треков: ${rows.length}`, deleted: rows.length });
        }

        if (action === 'add_to_playlist') {
            const playlistId = parsePositiveInt(String(req.body?.playlistId || ''));
            if (!playlistId) return res.status(400).json({ error: 'Выберите плейлист' });
            const pl = await db.getAsync('SELECT id FROM playlists WHERE id = ?', [playlistId]);
            if (!pl) return res.status(404).json({ error: 'Плейлист не найден' });

            const maxPosRow = await db.getAsync(
                'SELECT COALESCE(MAX(position), -1) AS maxPos FROM playlist_tracks WHERE playlist_id = ?',
                [playlistId]
            );
            let pos = (maxPosRow ? Number(maxPosRow.maxPos) : -1) + 1;
            for (const trackId of ids) {
                await db.runAsync(
                    'INSERT OR IGNORE INTO playlist_tracks (playlist_id, track_id, position) VALUES (?, ?, ?)',
                    [playlistId, trackId, pos++]
                );
            }
            const hydrated = await getHydratedPlaylist(playlistId);
            return res.json({ message: `Добавлено в плейлист: ${ids.length}`, playlist: hydrated });
        }

        return res.status(400).json({ error: 'Неизвестное массовое действие' });
    } catch (err) {
        next(err);
    }
});

app.post('/api/user-tracks/rescan', async (req, res, next) => {
    try {
        const allTracks = await db.allAsync('SELECT * FROM user_tracks');
        const catalogCache = await loadCatalogCache();
        let updated = 0;

        for (const t of allTracks) {
            const diskPath = getTrackDiskPath(t);
            if (diskPath && fs.existsSync(diskPath)) {
                const meta = await extractMetadata(
                    diskPath,
                    t.original_name || t.title || t.filename,
                    t,
                    catalogCache
                );
                await db.runAsync(
                    'UPDATE user_tracks SET title = ?, artist = ?, album = ?, duration = ?, cover = COALESCE(?, cover) WHERE id = ?',
                    [meta.title, meta.artist, meta.album, meta.duration, meta.cover, t.id]
                );
                updated++;
            }
        }

        res.json({
            message: `Успешно пересканировано ${updated} треков`,
            updated,
            total: allTracks.length
        });
    } catch (err) {
        next(err);
    }
});

app.delete('/api/user-tracks/:id', async (req, res, next) => {
    try {
        const trackId = parsePositiveInt(req.params.id);
        if (!trackId) return res.status(400).json({ error: 'Некорректный ID трека' });

        const tr = await db.getAsync('SELECT * FROM user_tracks WHERE id = ?', [trackId]);
        if (!tr) return res.status(404).json({ error: 'Трек не найден' });

        safeUnlink(getTrackDiskPath(tr));
        if (tr.cover && tr.cover.startsWith('cover-')) {
            safeUnlink(resolveUploadPath(tr.cover));
        }

        await db.runAsync('DELETE FROM user_tracks WHERE id = ?', [trackId]);
        res.json({ message: 'Трек удалён' });
    } catch (err) {
        next(err);
    }
});

app.delete('/api/user-tracks', async (req, res, next) => {
    try {
        const tracks = await db.allAsync('SELECT * FROM user_tracks');
        for (const tr of tracks) {
            safeUnlink(getTrackDiskPath(tr));
            if (tr.cover && tr.cover.startsWith('cover-')) {
                safeUnlink(resolveUploadPath(tr.cover));
            }
        }
        await db.runAsync('DELETE FROM user_tracks');
        res.json({ message: 'Все треки удалены', deleted: tracks.length });
    } catch (err) {
        next(err);
    }
});

// ==================== API: Плейлисты ====================

async function getHydratedPlaylist(playlistId) {
    const playlist = await db.getAsync('SELECT * FROM playlists WHERE id = ?', [playlistId]);
    if (!playlist) return null;
    const rows = await db.allAsync(`
        SELECT pt.track_id, ut.cover
        FROM playlist_tracks pt
        JOIN user_tracks ut ON ut.id = pt.track_id
        WHERE pt.playlist_id = ?
        ORDER BY pt.position ASC, pt.added_at ASC, pt.id ASC
    `, [playlistId]);

    const firstWithCover = rows.find(r => r.cover);
    return {
        id: playlist.id,
        name: playlist.name,
        description: playlist.description || '',
        created_at: playlist.created_at,
        trackCount: rows.length,
        trackIds: rows.map(r => r.track_id),
        cover: firstWithCover ? firstWithCover.cover : null
    };
}

app.get('/api/playlists', async (req, res, next) => {
    try {
        const playlists = await db.allAsync('SELECT * FROM playlists ORDER BY created_at DESC, id DESC');
        const hydrated = [];
        for (const p of playlists) {
            hydrated.push(await getHydratedPlaylist(p.id));
        }
        res.json(hydrated);
    } catch (err) {
        next(err);
    }
});

app.post('/api/playlists', async (req, res, next) => {
    try {
        const rawName = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
        if (!rawName) {
            return res.status(400).json({ error: 'Название плейлиста не может быть пустым' });
        }
        const name = rawName.slice(0, 120);
        const description = typeof req.body?.description === 'string'
            ? req.body.description.trim().slice(0, 400)
            : '';

        const result = await db.runAsync(
            'INSERT INTO playlists (name, description) VALUES (?, ?)',
            [name, description]
        );
        const playlist = await getHydratedPlaylist(result.lastID);
        res.status(201).json({ message: 'Плейлист создан', playlist });
    } catch (err) {
        next(err);
    }
});

app.patch('/api/playlists/:id', async (req, res, next) => {
    try {
        const playlistId = parsePositiveInt(req.params.id);
        if (!playlistId) return res.status(400).json({ error: 'Некорректный ID плейлиста' });

        const existing = await db.getAsync('SELECT * FROM playlists WHERE id = ?', [playlistId]);
        if (!existing) return res.status(404).json({ error: 'Плейлист не найден' });

        const body = req.body || {};
        let name = existing.name;
        let description = existing.description || '';

        if (Object.prototype.hasOwnProperty.call(body, 'name')) {
            const rawName = typeof body.name === 'string' ? body.name.trim() : '';
            if (!rawName) {
                return res.status(400).json({ error: 'Название плейлиста не может быть пустым' });
            }
            name = rawName.slice(0, 120);
        }
        if (Object.prototype.hasOwnProperty.call(body, 'description')) {
            description = typeof body.description === 'string' ? body.description.trim().slice(0, 400) : '';
        }

        await db.runAsync('UPDATE playlists SET name = ?, description = ? WHERE id = ?', [name, description, playlistId]);
        const playlist = await getHydratedPlaylist(playlistId);
        res.json({ message: 'Плейлист обновлён', playlist });
    } catch (err) {
        next(err);
    }
});

app.delete('/api/playlists/:id', async (req, res, next) => {
    try {
        const playlistId = parsePositiveInt(req.params.id);
        if (!playlistId) return res.status(400).json({ error: 'Некорректный ID плейлиста' });

        const resDel = await db.runAsync('DELETE FROM playlists WHERE id = ?', [playlistId]);
        if (!resDel.changes) return res.status(404).json({ error: 'Плейлист не найден' });
        res.json({ message: 'Плейлист удалён' });
    } catch (err) {
        next(err);
    }
});

app.post('/api/playlists/:id/tracks', async (req, res, next) => {
    try {
        const playlistId = parsePositiveInt(req.params.id);
        const trackId = parsePositiveInt(String(req.body?.trackId || ''));
        if (!playlistId || !trackId) {
            return res.status(400).json({ error: 'Некорректный ID плейлиста или трека' });
        }

        const playlist = await db.getAsync('SELECT id FROM playlists WHERE id = ?', [playlistId]);
        if (!playlist) return res.status(404).json({ error: 'Плейлист не найден' });

        const track = await db.getAsync('SELECT id FROM user_tracks WHERE id = ?', [trackId]);
        if (!track) return res.status(404).json({ error: 'Трек не найден' });

        const maxPos = await db.getAsync(
            'SELECT COALESCE(MAX(position), -1) + 1 AS nextPos FROM playlist_tracks WHERE playlist_id = ?',
            [playlistId]
        );
        await db.runAsync(
            'INSERT OR IGNORE INTO playlist_tracks (playlist_id, track_id, position) VALUES (?, ?, ?)',
            [playlistId, trackId, maxPos ? maxPos.nextPos : 0]
        );

        const hydrated = await getHydratedPlaylist(playlistId);
        res.status(201).json({ message: 'Трек добавлен в плейлист', playlist: hydrated });
    } catch (err) {
        next(err);
    }
});

app.delete('/api/playlists/:id/tracks/:trackId', async (req, res, next) => {
    try {
        const playlistId = parsePositiveInt(req.params.id);
        const trackId = parsePositiveInt(req.params.trackId);
        if (!playlistId || !trackId) {
            return res.status(400).json({ error: 'Некорректный ID плейлиста или трека' });
        }

        const resDel = await db.runAsync(
            'DELETE FROM playlist_tracks WHERE playlist_id = ? AND track_id = ?',
            [playlistId, trackId]
        );
        if (!resDel.changes) return res.status(404).json({ error: 'Трек в плейлисте не найден' });

        const hydrated = await getHydratedPlaylist(playlistId);
        res.json({ message: 'Трек удалён из плейлиста', playlist: hydrated });
    } catch (err) {
        next(err);
    }
});

app.put('/api/playlists/:id/reorder', async (req, res, next) => {
    try {
        const playlistId = parsePositiveInt(req.params.id);
        if (!playlistId) return res.status(400).json({ error: 'Некорректный ID плейлиста' });

        const existing = await db.getAsync('SELECT id FROM playlists WHERE id = ?', [playlistId]);
        if (!existing) return res.status(404).json({ error: 'Плейлист не найден' });

        const rawIds = Array.isArray(req.body?.trackIds) ? req.body.trackIds : [];
        const ids = Array.from(new Set(rawIds.map(v => parsePositiveInt(String(v))).filter(Boolean)));
        if (!ids.length) return res.status(400).json({ error: 'Список треков пуст' });

        for (let i = 0; i < ids.length; i++) {
            await db.runAsync(
                'UPDATE playlist_tracks SET position = ? WHERE playlist_id = ? AND track_id = ?',
                [i, playlistId, ids[i]]
            );
        }

        const hydrated = await getHydratedPlaylist(playlistId);
        res.json({ message: 'Порядок треков обновлён', playlist: hydrated });
    } catch (err) {
        next(err);
    }
});

// 404 для неизвестных API-маршрутов
app.use('/api', (req, res) => {
    res.status(404).json({ error: 'API маршрут не найден' });
});

// Единый обработчик ошибок Express
app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);

    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(413).json({ error: 'Файл слишком большой (максимум 100 МБ)' });
        }
        if (err.code === 'LIMIT_FILE_COUNT') {
            return res.status(400).json({ error: 'Превышен лимит файлов за один запрос (максимум 50)' });
        }
        return res.status(400).json({ error: `Ошибка загрузки файла: ${err.message}` });
    }

    if (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400)) {
        return res.status(400).json({ error: 'Некорректный JSON в теле запроса' });
    }

    const status = err.status || 500;
    const message = err.expose
        ? (err.message || 'Ошибка запроса')
        : (status >= 500 ? 'Внутренняя ошибка сервера' : (err.message || 'Ошибка запроса'));
    if (status >= 500) {
        console.error('Ошибка сервера:', err);
    }
    res.status(status).json({ error: message });
});

// ==================== Запуск и завершение сервера ====================

let serverInstance = null;

async function start(port = PORT) {
    await db.init();
    const row = await db.getAsync('SELECT count(*) AS count FROM artists');
    if (!row || row.count === 0) {
        console.log("⚡ База данных пуста. Автоматическое наполнение каталога исполнителей...");
        const seed = require('./seed');
        await seed();
    }
    await enrichExistingTracks();

    return new Promise((resolve, reject) => {
        const srv = app.listen(port, () => {
            serverInstance = srv;
            console.log(`✅ Сервер Amethyst Music запущен на http://localhost:${port}`);
            resolveYtDlpRunner({ autoInstall: true }).catch(() => {});
            resolve(srv);
        });
        srv.on('error', (err) => {
            if (err.code === 'EADDRINUSE') {
                console.error(`❌ Порт ${port} уже занят. Укажите другой порт через переменную PORT.`);
            }
            reject(err);
        });
    });
}

function setupShutdown() {
    const shutdown = async () => {
        if (serverInstance) {
            await new Promise((resolve) => serverInstance.close(resolve));
        }
        await db.closeAsync().catch(() => {});
        process.exit(0);
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
}

if (require.main === module) {
    setupShutdown();
    start().catch((err) => {
        console.error('Ошибка запуска сервера:', err);
        process.exit(1);
    });
}

module.exports = {
    app,
    start,
    extractMetadata,
    normalizeForMatch,
    decodeOriginalName
};
