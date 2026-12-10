const path = require('path');
const fs = require('fs');
const { execFile } = require('child_process');
const { Readable } = require('stream');
const { pipeline } = require('stream/promises');

const BIN_DIR = path.join(__dirname, 'bin');
const LOCAL_BIN_NAME = process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp';
const LOCAL_BIN_PATH = path.join(BIN_DIR, LOCAL_BIN_NAME);

let ytDlpRunnerCache = null; // { cmd, prefixArgs, version }
let installPromise = null;

function execFileAsync(cmd, args, options = {}) {
    return new Promise((resolve, reject) => {
        execFile(cmd, args, {
            windowsHide: true,
            maxBuffer: 10 * 1024 * 1024,
            ...options
        }, (err, stdout, stderr) => {
            if (err) {
                err.stdout = stdout;
                err.stderr = stderr;
                reject(err);
            } else {
                resolve({ stdout: String(stdout || ''), stderr: String(stderr || '') });
            }
        });
    });
}

function getDownloadUrl() {
    if (process.platform === 'win32') {
        return 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe';
    }
    if (process.platform === 'darwin') {
        return 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_macos';
    }
    if (process.arch === 'arm64') {
        return 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux_aarch64';
    }
    return 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux';
}

async function probeRunner(cmd, prefixArgs = []) {
    try {
        const { stdout } = await execFileAsync(cmd, [...prefixArgs, '--version'], { timeout: 8000 });
        const ver = stdout.trim().split(/\r?\n/)[0];
        if (ver) {
            return { cmd, prefixArgs, version: ver };
        }
    } catch (e) {}
    return null;
}

async function findExistingRunner() {
    const candidates = [];
    if (fs.existsSync(LOCAL_BIN_PATH)) {
        candidates.push({ cmd: LOCAL_BIN_PATH, prefixArgs: [] });
    }
    candidates.push(
        { cmd: 'yt-dlp', prefixArgs: [] },
        { cmd: 'python', prefixArgs: ['-m', 'yt_dlp'] },
        { cmd: 'python3', prefixArgs: ['-m', 'yt_dlp'] }
    );

    for (const c of candidates) {
        const found = await probeRunner(c.cmd, c.prefixArgs);
        if (found) {
            ytDlpRunnerCache = found;
            return found;
        }
    }
    return null;
}

async function downloadStandaloneBinary() {
    await fs.promises.mkdir(BIN_DIR, { recursive: true });
    const url = getDownloadUrl();
    const tmpPath = `${LOCAL_BIN_PATH}.tmp-${Date.now()}`;

    console.log(`⬇️  yt-dlp не найден. Автоматическая загрузка (${LOCAL_BIN_NAME})...`);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 120000);
    try {
        const res = await fetch(url, {
            signal: controller.signal,
            redirect: 'follow',
            headers: { 'User-Agent': 'AmethystMusic/1.0' }
        });
        if (!res.ok || !res.body) {
            throw new Error(`HTTP ${res.status} при загрузке yt-dlp`);
        }

        await pipeline(Readable.fromWeb(res.body), fs.createWriteStream(tmpPath));
        if (process.platform !== 'win32') {
            await fs.promises.chmod(tmpPath, 0o755);
        }
        await fs.promises.rename(tmpPath, LOCAL_BIN_PATH);

        const runner = await probeRunner(LOCAL_BIN_PATH, []);
        if (!runner) {
            throw new Error('Скачанный бинарный файл yt-dlp не запускается');
        }
        ytDlpRunnerCache = runner;
        console.log(`✅ yt-dlp автоматически установлен (версия ${runner.version})`);
        return runner;
    } catch (err) {
        await fs.promises.unlink(tmpPath).catch(() => {});
        throw err;
    } finally {
        clearTimeout(timer);
    }
}

async function resolveYtDlpRunner({ autoInstall = false } = {}) {
    if (ytDlpRunnerCache) return ytDlpRunnerCache;

    const existing = await findExistingRunner();
    if (existing) return existing;

    if (!autoInstall) return null;

    if (!installPromise) {
        installPromise = downloadStandaloneBinary()
            .catch((err) => {
                console.warn(`⚠️  Не удалось автоматически установить yt-dlp: ${err.message}`);
                return null;
            })
            .finally(() => {
                installPromise = null;
            });
    }
    return installPromise;
}

module.exports = {
    execFileAsync,
    resolveYtDlpRunner,
    LOCAL_BIN_PATH,
    getDownloadUrl
};
