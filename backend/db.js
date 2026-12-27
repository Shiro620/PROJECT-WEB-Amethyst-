const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, '..', 'amethyst.db');
const db = new sqlite3.Database(dbPath);

// Промисифицированные обёртки для SQLite
db.runAsync = (sql, params = []) => new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
        if (err) reject(err);
        else resolve(this);
    });
});

db.getAsync = (sql, params = []) => new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
        if (err) reject(err);
        else resolve(row);
    });
});

db.allAsync = (sql, params = []) => new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
    });
});

db.closeAsync = () => new Promise((resolve, reject) => {
    db.close((err) => {
        if (err) reject(err);
        else resolve();
    });
});

// Инициализация структуры базы данных и автомиграций
db.init = async () => {
    await db.runAsync('PRAGMA foreign_keys = ON');
    await db.runAsync('PRAGMA busy_timeout = 5000');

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
            lyrics TEXT,
            last_played_at DATETIME,
            play_count INTEGER DEFAULT 0,
            position INTEGER,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    await db.runAsync(`
        CREATE TABLE IF NOT EXISTS playlists (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            description TEXT DEFAULT '',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    await db.runAsync(`
        CREATE TABLE IF NOT EXISTS playlist_tracks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            playlist_id INTEGER NOT NULL,
            track_id INTEGER NOT NULL,
            position INTEGER DEFAULT 0,
            added_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(playlist_id, track_id),
            FOREIGN KEY(playlist_id) REFERENCES playlists(id) ON DELETE CASCADE,
            FOREIGN KEY(track_id) REFERENCES user_tracks(id) ON DELETE CASCADE
        )
    `);

    await db.runAsync('CREATE INDEX IF NOT EXISTS idx_albums_artist_id ON albums(artist_id)');
    await db.runAsync('CREATE INDEX IF NOT EXISTS idx_tracks_album_id ON tracks(album_id)');
    await db.runAsync('CREATE INDEX IF NOT EXISTS idx_user_tracks_created_at ON user_tracks(created_at DESC)');
    await db.runAsync('CREATE INDEX IF NOT EXISTS idx_playlist_tracks_playlist_id ON playlist_tracks(playlist_id)');

    // Автомиграции недостающих колонок для существующих БД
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
    if (!cols.some(c => c.name === 'lyrics')) {
        await db.runAsync('ALTER TABLE user_tracks ADD COLUMN lyrics TEXT');
    }
    if (!cols.some(c => c.name === 'last_played_at')) {
        await db.runAsync('ALTER TABLE user_tracks ADD COLUMN last_played_at DATETIME');
    }
    if (!cols.some(c => c.name === 'play_count')) {
        await db.runAsync('ALTER TABLE user_tracks ADD COLUMN play_count INTEGER DEFAULT 0');
    }
    if (!cols.some(c => c.name === 'position')) {
        await db.runAsync('ALTER TABLE user_tracks ADD COLUMN position INTEGER');
    }
    await db.runAsync('CREATE INDEX IF NOT EXISTS idx_user_tracks_last_played ON user_tracks(last_played_at DESC)');
};

module.exports = db;
