/**
 * Модуль работы с базой данных SQLite (файл amethyst.db в корне проекта).
 * Открывает базу, оборачивает методы sqlite3 в Promise (чтобы писать через async/await)
 * и создаёт 4 таблицы: artists, albums, tracks (каталог) и user_tracks (ваша медиатека).
 */
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Файл базы лежит в корне проекта; если его ещё нет — SQLite создаст его сам
const dbPath = path.join(__dirname, '..', 'amethyst.db');
const db = new sqlite3.Database(dbPath);

// Обёртки на Promise вместо старых колбэков sqlite3.
// runAsync — для INSERT/UPDATE/DELETE (возвращает this с lastID и changes)
db.runAsync = (sql, params = []) => new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
        if (err) reject(err);
        else resolve(this);
    });
});

// getAsync — возвращает одну (первую подходящую) строку или undefined
db.getAsync = (sql, params = []) => new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
        if (err) reject(err);
        else resolve(row);
    });
});

// allAsync — возвращает массив всех подходящих строк
db.allAsync = (sql, params = []) => new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
    });
});

// closeAsync — аккуратно закрывает файл базы при выключении сервера
db.closeAsync = () => new Promise((resolve, reject) => {
    db.close((err) => {
        if (err) reject(err);
        else resolve();
    });
});

// Создаёт таблицы при первом старте и дописывает недостающие колонки в старую базу
db.init = async () => {
    // Включаем проверку связей между таблицами и ожидание до 5 сек при одновременной записи
    await db.runAsync('PRAGMA foreign_keys = ON');
    await db.runAsync('PRAGMA busy_timeout = 5000');

    // 1. Исполнители из каталога
    await db.runAsync(`
        CREATE TABLE IF NOT EXISTS artists (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            genre TEXT,
            era TEXT,
            image TEXT,
            bio TEXT,
            years_active TEXT,
            country TEXT
        )
    `);

    // 2. Альбомы (при удалении артиста удаляются автоматически благодаря ON DELETE CASCADE)
    await db.runAsync(`
        CREATE TABLE IF NOT EXISTS albums (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            artist_id INTEGER,
            title TEXT NOT NULL,
            year INTEGER,
            cover TEXT,
            rating TEXT,
            story TEXT,
            FOREIGN KEY(artist_id) REFERENCES artists(id) ON DELETE CASCADE
        )
    `);

    // 3. Треки альбомов в каталоге
    await db.runAsync(`
        CREATE TABLE IF NOT EXISTS tracks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            album_id INTEGER,
            number INTEGER,
            title TEXT NOT NULL,
            duration TEXT,
            FOREIGN KEY(album_id) REFERENCES albums(id) ON DELETE CASCADE
        )
    `);

    // 4. Загруженные пользователем аудиофайлы (медиатека)
    await db.runAsync(`
        CREATE TABLE IF NOT EXISTS user_tracks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT,
            artist TEXT DEFAULT 'Неизвестный исполнитель',
            album TEXT DEFAULT 'Локальный файл',
            filename TEXT,
            filepath TEXT,
            original_name TEXT,
            size INTEGER,
            type TEXT,
            duration REAL,
            cover TEXT,
            is_favorite INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // Индексы ускоряют поиск альбомов артиста, треков альбома и сортировку медиатеки
    await db.runAsync('CREATE INDEX IF NOT EXISTS idx_albums_artist_id ON albums(artist_id)');
    await db.runAsync('CREATE INDEX IF NOT EXISTS idx_tracks_album_id ON tracks(album_id)');
    await db.runAsync('CREATE INDEX IF NOT EXISTS idx_user_tracks_created_at ON user_tracks(created_at DESC)');

    // На случай старой базы: добавляем недостающие колонки, не трогая ваши треки
    const cols = await db.allAsync('PRAGMA table_info(user_tracks)');
    if (!cols.some(c => c.name === 'cover')) {
        await db.runAsync('ALTER TABLE user_tracks ADD COLUMN cover TEXT');
    }
    if (!cols.some(c => c.name === 'original_name')) {
        await db.runAsync('ALTER TABLE user_tracks ADD COLUMN original_name TEXT');
    }
    if (!cols.some(c => c.name === 'is_favorite')) {
        await db.runAsync('ALTER TABLE user_tracks ADD COLUMN is_favorite INTEGER DEFAULT 0');
    }
};

module.exports = db;
