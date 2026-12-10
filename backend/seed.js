/**
 * Файл заполнения базы данных начальным каталогом (6 исполнителей, их альбомы и треклисты).
 * Запускается сам при первом старте пустого сайта или вручную командой `npm run seed`.
 */
const db = require('./db');

// Стартовый каталог. Каждый трек записан коротко: [номер, "Название", "длительность"]
const ARTISTS = [
    // ==================== 1. Lil Peep ====================
    {
        name: "Lil Peep", genre: "emo rap", era: "modern", image: "Peep.jpg",
        years_active: "2014-2017", country: "США",
        bio: "Lil Peep (настоящее имя — Густав Ар) — американский рэпер, певец и модель, ставший одним из основателей нового музыкального жанра «эмо-трэп». Его музыка сочетала элементы хип-хопа, эмо и постхардкора.",
        albums: [
            {
                title: "LIL PEEP; PART ONE", year: 2015, cover: "LIL PEEP; PART ONE.jpg", rating: "4.8",
                story: "Lil Peep; Part One — дебютный микстейп 2015 года, ознаменовавший начало карьеры артиста.",
                tracks: [
                    [1, "Praying to the Sky", "3:59"], [2, "The Way I See Things", "2:13"], [3, "High School", "2:48"],
                    [4, "Another Song", "2:09"], [5, "Five Degrees", "2:25"], [6, "Nothing to U", "2:27"],
                    [7, "It's Me", "2:07"], [8, "Ghost Boy", "2:11"], [9, "Veins", "3:28"],
                    [10, "Wanna Be", "2:13"], [11, "Shame on U", "1:51"]
                ]
            },
            {
                title: "Live Forever", year: 2015, cover: "Live Forever.jpg", rating: "4.7",
                story: "Live Forever — второй сольный микстейп американского рэпера Lil Peep, вышедший 2 декабря 2015 года.",
                tracks: [
                    [1, "Angeldust", "1:51"], [2, "Mirror, Mirror", "1:42"], [3, "Pick Me Up", "2:49"],
                    [4, "Nuts", "1:25"], [5, "Haunt U", "1:58"], [6, "Vibe", "1:53"],
                    [7, "Live Forever", "2:40"], [8, "Flannel", "1:57"], [9, "2008", "1:43"],
                    [10, "Give U the Moon", "2:19"]
                ]
            },
            {
                title: "Crybaby", year: 2016, cover: "Crybaby.jpg", rating: "4.9",
                story: "Crybaby — четвёртый микстейп Lil Peep, выпущенный 10 июня 2016 года. Одна из ключевых работ исполнителя.",
                tracks: [
                    [1, "Crybaby", "4:07"], [2, "Lil Jeep", "3:23"], [3, "Yesterday", "1:52"],
                    [4, "Absolute in Doubt", "3:47"], [5, "Ghost Girl", "2:53"], [6, "Big City Blues", "2:35"],
                    [7, "Skyscrapers", "2:01"], [8, "Nineteen", "2:57"], [9, "White Tee", "2:12"],
                    [10, "Driveway", "2:39"]
                ]
            },
            {
                title: "Come Over When You're Sober, Pt. 1", year: 2017, cover: "COWYS1.jpg", rating: "4.9",
                story: "Дебютный студийный альбом американского рэпера Lil Peep, выпущенный 15 августа 2017 года.",
                tracks: [
                    [1, "Benz Truck (Гелик)", "2:39"], [2, "Save That Shit", "3:51"], [3, "Awful Things", "3:34"],
                    [4, "U Said", "3:44"], [5, "Better Off (Dying)", "2:34"], [6, "The Brightside", "3:36"],
                    [7, "Problems", "3:29"]
                ]
            }
        ]
    },
    // ==================== 2. Nirvana ====================
    {
        name: "Nirvana", genre: "rock", era: "legend", image: "Nirvana.jpg",
        years_active: "1987-1994", country: "США",
        bio: "Культовая американская гранж-группа из Абердина во главе с Куртом Кобейном, изменившая мировую альтернативную рок-сцену 1990-х альбомами Nevermind и In Utero.",
        albums: [
            {
                title: "Bleach", year: 1989, cover: "Nirvana_Bleach.jpg", rating: "4.8",
                story: "Дебютный студийный альбом 1989 года на Sub Pop с сырым гранж-звучанием и хитом «About a Girl».",
                tracks: [
                    [1, "Blew", "2:54"], [2, "Floyd the Barber", "2:18"], [3, "About a Girl", "2:48"],
                    [4, "School", "2:42"], [5, "Love Buzz", "3:35"], [6, "Paper Cuts", "4:06"],
                    [7, "Negative Creep", "2:56"], [8, "Scoff", "4:10"], [9, "Swap Meet", "3:03"],
                    [10, "Mr. Moustache", "3:24"], [11, "Sifting", "5:23"], [12, "Big Cheese", "3:42"],
                    [13, "Downer", "1:44"]
                ]
            },
            {
                title: "Nevermind", year: 1991, cover: "Nirvana_Nevermind.jpg", rating: "5.0",
                story: "Эпохальный альбом 1991 года, перевернувший мировую рок-музыку треками «Smells Like Teen Spirit», «Come as You Are» и «Lithium».",
                tracks: [
                    [1, "Smells Like Teen Spirit", "5:01"], [2, "In Bloom", "4:15"], [3, "Come As You Are", "3:39"],
                    [4, "Breed", "3:04"], [5, "Lithium", "4:17"], [6, "Polly", "2:57"],
                    [7, "Territorial Pissings", "2:23"], [8, "Drain You", "3:44"], [9, "Lounge Act", "2:37"],
                    [10, "Stay Away", "3:32"], [11, "On A Plain", "3:16"], [12, "Something In The Way", "3:52"],
                    [13, "Endless, Nameless", "6:43"]
                ]
            },
            {
                title: "In Utero", year: 1993, cover: "Nirvana_InUtero.jpg", rating: "5.0",
                story: "Бескомпромиссный и пронзительный третий альбом 1993 года с «Heart-Shaped Box», «Rape Me» и «All Apologies».",
                tracks: [
                    [1, "Serve the Servants", "3:37"], [2, "Scentless Apprentice", "3:48"], [3, "Heart-Shaped Box", "4:41"],
                    [4, "Rape Me", "2:50"], [5, "Frances Farmer Will Have Her Revenge On Seattle", "4:10"], [6, "Dumb", "2:32"],
                    [7, "Very Ape", "1:56"], [8, "Milk It", "3:55"], [9, "Pennyroyal Tea", "3:39"],
                    [10, "Radio Friendly Unit Shifter", "4:52"], [11, "Tourette's", "1:35"], [12, "All Apologies", "3:56"]
                ]
            },
            {
                title: "MTV Unplugged in New York", year: 1994, cover: "Nirvana_Unplugged.jpg", rating: "5.0",
                story: "Легендарный акустический концерт 1993 года, ставший одним из величайших лайв-альбомов в истории музыки.",
                tracks: [
                    [1, "About a Girl (Live Acoustic)", "3:38"], [2, "Come As You Are (Live Acoustic)", "4:14"], [3, "Jesus Doesn't Want Me for a Sunbeam (Live Acoustic)", "4:37"],
                    [4, "The Man Who Sold the World (Live Acoustic)", "4:21"], [5, "Pennyroyal Tea (Live Acoustic)", "3:41"], [6, "Dumb (Live Acoustic)", "2:53"],
                    [7, "Polly (Live Acoustic)", "3:16"], [8, "On a Plain (Live Acoustic)", "3:45"], [9, "Something In the Way (Live Acoustic)", "4:02"],
                    [10, "Plateau (Live Acoustic)", "3:38"], [11, "Oh, Me (Live Acoustic)", "3:26"], [12, "Lake of Fire (Live Acoustic)", "2:56"],
                    [13, "All Apologies (Live Acoustic)", "4:23"], [14, "Where Did You Sleep Last Night (Live Acoustic)", "5:06"]
                ]
            }
        ]
    },
    // ==================== 3. MAYOT ====================
    {
        name: "MAYOT", genre: "rap", era: "modern", image: "MAYOT.jpg",
        years_active: "2018-настоящее время", country: "Россия",
        bio: "MAYOT (настоящее имя — Артём Никитин) — российский рэп-исполнитель и битмейкер из Тюмени, участник объединения MELON MUSIC. Известен мелодичным трэпом, серией релизов «ЗАПРАВКА КИД» и альбомом «GHETTO GARDEN».",
        albums: [
            {
                title: "GHETTO GARDEN", year: 2020, cover: "GHETTO GARDEN.jpg", rating: "4.9",
                story: "GHETTO GARDEN — дебютный большой сольный альбом MAYOT 2020 года, принёсший артисту широкую популярность.",
                tracks: [
                    [1, "Торчи (feat. OG Buda)", "0:54"], [2, "Ауди (feat. BUSHIDO ZHO & SEEMEE)", "2:35"], [3, "Дождь", "2:12"],
                    [4, "Тигр", "2:04"], [5, "Потратил (feat. YUNGWAY)", "3:41"], [6, "Море (feat. FEDUK) [Remix]", "3:20"],
                    [7, "Сон", "2:46"], [8, "Лилия", "1:43"], [9, "Забыл всё (feat. G-BAN & SEEMEE)", "3:01"],
                    [10, "Мото Мото", "2:16"], [11, "Я прав", "2:15"], [12, "Чипсы (feat. blago white, SEEMEE & THRILL PILL)", "3:06"],
                    [13, "Звезда упала", "3:23"], [14, "Джинсы (feat. OG Buda)", "3:17"], [15, "Нинтендо (feat. DooMee)", "2:16"],
                    [16, "Кен Блок", "2:08"], [17, "Снег", "3:06"], [18, "Без пальтишка", "1:55"],
                    [19, "Впадлу (feat. SEEMEE & 163ONMYNECK) [Slow]", "3:12"]
                ]
            },
            {
                title: "ЗАПРАВКА КИД", year: 2020, cover: "ZAPRAVKA KID.jpg", rating: "4.8",
                story: "ЗАПРАВКА КИД — первый релиз серии микстейпов с динамичным трэп-звучанием и короткими энергичными треками.",
                tracks: [
                    [1, "Ёлки", "1:42"], [2, "Фагаю", "1:30"], [3, "Д****о", "1:14"],
                    [4, "Не ЗОЖ", "1:35"], [5, "Колпак", "1:59"], [6, "Накипь", "2:10"],
                    [7, "21", "1:31"], [8, "Попкорн", "1:21"]
                ]
            },
            {
                title: "ОБА", year: 2023, cover: "OBA.jpg", rating: "4.9",
                story: "ОБА — концептуальный лиричный альбом 2023 года о развитии отношений от влюблённости до расставания.",
                tracks: [
                    [1, "на память", "1:18"], [2, "ночь", "3:03"], [3, "будешь моей", "2:20"],
                    [4, "4:30", "0:50"], [5, "внутри (feat. OG Buda)", "3:33"], [6, "мотылёк", "2:51"],
                    [7, "как во сне (feat. Yanix)", "2:20"], [8, "моя", "2:08"], [9, "сможем ли мы", "2:16"],
                    [10, "друг(ой)", "2:16"], [11, "измена (feat. ENIQUE)", "3:00"], [12, "19:46", "0:40"],
                    [13, "вихрь", "1:24"], [14, "осколки (feat. Krec)", "3:03"], [15, "ненавижу", "1:56"],
                    [16, "не надо", "2:14"], [17, "до сих пор", "3:11"], [18, "12:24", "1:04"],
                    [19, "прощай", "2:36"]
                ]
            }
        ]
    },
    // ==================== 4. Дора ====================
    {
        name: "Дора", genre: "pop", era: "modern", image: "Dora.jpg",
        years_active: "2019-настоящее время", country: "Россия",
        bio: "Российская поп-рок исполнительница (Дарья Шиханова), создательница жанра кьют-рок — сочетания нежного вокала, поп-мелодий и гитарного драйва.",
        albums: [
            {
                title: "Младшая сестра", year: 2019, cover: "Dora_MladshayaSestra.jpg", rating: "4.8",
                story: "Дебютный мини-альбом 2019 года с вирусным хитом «Дорадура», познакомивший страну с жанром кьют-рок.",
                tracks: [
                    [1, "Дорадура", "2:14"], [2, "Младшая сестра", "3:42"], [3, "Интернет-свидание", "2:52"],
                    [4, "Жулик", "3:52"], [5, "Подружки", "2:22"], [6, "Задолбал меня игнорить", "2:59"],
                    [7, "Дождик за окном", "2:49"]
                ]
            },
            {
                title: "Боже, храни кьют-рок", year: 2020, cover: "Dora_CuteRock.jpg", rating: "4.9",
                story: "Главный альбом кьют-рока 2020 года с хитами «Втюрилась», «Осень пьяная» и «Если хочешь».",
                tracks: [
                    [1, "втюрилась", "2:04"], [2, "быть с тобой", "2:58"], [3, "больше", "2:24"],
                    [4, "осень пьяная", "2:52"], [5, "на обратной стороне земли", "4:11"], [6, "кьют-рок", "2:43"],
                    [7, "где ты сейчас", "3:13"], [8, "если хочешь", "2:42"], [9, "капли", "3:19"]
                ]
            },
            {
                title: "MISS", year: 2022, cover: "Dora_MISS.jpg", rating: "4.9",
                story: "Более зрелый и мелодичный альбом 2022 года с «Loverboy», «Я боюсь людей» и «La Bohème».",
                tracks: [
                    [1, "Розовые волосы", "2:32"], [2, "Автопилот", "3:15"], [3, "Заставь", "3:21"],
                    [4, "La bohème", "2:52"], [5, "Loverboy", "2:37"], [6, "Я боюсь людей", "2:13"],
                    [7, "Нет тебя", "3:43"], [8, "Бриллианты", "2:24"], [9, "Мама", "3:11"],
                    [10, "Стоп-слово", "2:48"], [11, "Барбисайз", "3:04"], [12, "Маленькая леди", "2:36"],
                    [13, "Засыпать", "5:42"]
                ]
            }
        ]
    },
    // ==================== 5. Кино ====================
    {
        name: "Кино", genre: "rock", era: "legend", image: "Kino.jpg",
        years_active: "1981-1990", country: "СССР",
        bio: "Легендарная советская рок-группа во главе с Виктором Цоем, подарившая гимны «Группа крови», «Звезда по имени Солнце» и «Хочу перемен».",
        albums: [
            {
                title: "Группа крови", year: 1988, cover: "Kino_GruppaKrovi.jpg", rating: "5.0",
                story: "Легендарный альбом 1988 года, определивший звучание советского пост-панка и нью-вейва.",
                tracks: [
                    [1, "Группа крови", "4:44"], [2, "Закрой за мной дверь, я ухожу", "4:16"], [3, "Война", "4:05"],
                    [4, "Спокойная ночь", "6:04"], [5, "Мама, мы все сошли с ума", "4:07"], [6, "Бошетунмай", "4:08"],
                    [7, "В наших глазах", "3:34"], [8, "Попробуй спеть вместе со мной", "4:35"], [9, "Прохожий", "3:39"],
                    [10, "Дальше действовать будем мы", "3:57"], [11, "Легенда", "4:08"]
                ]
            },
            {
                title: "Звезда по имени Солнце", year: 1989, cover: "Kino_Zvezda.jpg", rating: "5.0",
                story: "Один из главных альбомов русского рока с хитами «Пачка сигарет», «Песня без слов» и «Звезда по имени Солнце».",
                tracks: [
                    [1, "Песня без слов", "5:03"], [2, "Звезда по имени Солнце", "3:46"], [3, "Невесёлая песня", "4:16"],
                    [4, "Сказка", "5:57"], [5, "Место для шага вперёд", "3:38"], [6, "Пачка сигарет", "4:26"],
                    [7, "Стук (Одно лишь слово)", "3:49"], [8, "Печаль", "5:31"], [9, "Апрель", "4:39"]
                ]
            },
            {
                title: "Чёрный альбом", year: 1990, cover: "Kino_CherniyAlbom.jpg", rating: "5.0",
                story: "Финальный посмертный альбом «Кино» 1990 года с песнями «Кукушка», «Кончится лето» и «Звезда».",
                tracks: [
                    [1, "Лето", "5:55"], [2, "Красно-жёлтые дни", "5:49"], [3, "Нам с тобой", "4:50"],
                    [4, "Звезда", "4:28"], [5, "Кукушка", "6:39"], [6, "Когда твоя девушка больна", "4:20"],
                    [7, "Муравейник", "5:16"], [8, "Следи за собой", "4:58"], [9, "Сосны на морском берегу", "5:15"],
                    [10, "Завтpа война", "0:34"]
                ]
            }
        ]
    },
    // ==================== 6. Billie Eilish ====================
    {
        name: "Billie Eilish", genre: "pop", era: "modern", image: "BillieEilish.jpg",
        years_active: "2015-настоящее время", country: "США",
        bio: "Американская певица и многократная обладательница «Грэмми» и «Оскара», переосмыслившая современную поп-музыку минималистичным тёмным звучанием.",
        albums: [
            {
                title: "WHEN WE ALL FALL ASLEEP, WHERE DO WE GO?", year: 2019, cover: "Billie_WWAFAWDWG.jpg", rating: "5.0",
                story: "Обладатель «Грэмми» за альбом года — мрачный минималистичный поп с «bad guy» и «bury a friend».",
                tracks: [
                    [1, "!!!!!!!", "0:14"], [2, "bad guy", "3:14"], [3, "xanny", "4:04"],
                    [4, "you should see me in a crown", "3:01"], [5, "all the good girls go to hell", "2:49"], [6, "wish you were gay", "3:42"],
                    [7, "when the party's over", "3:16"], [8, "8", "2:53"], [9, "my strange addiction", "3:00"],
                    [10, "bury a friend", "3:13"], [11, "ilomilo", "2:36"], [12, "listen before i go", "4:03"],
                    [13, "i love you", "4:52"], [14, "goodbye", "1:59"]
                ]
            },
            {
                title: "Happier Than Ever", year: 2021, cover: "Billie_HappierThanEver.jpg", rating: "4.9",
                story: "Второй студийный альбом 2021 года — от интимного джаз-попа до взрывного гитарного финала.",
                tracks: [
                    [1, "Getting Older", "4:04"], [2, "I Didn't Change My Number", "2:38"], [3, "Billie Bossa Nova", "3:17"],
                    [4, "my future", "3:30"], [5, "Oxytocin", "3:30"], [6, "GOLDWING", "2:32"],
                    [7, "Lost Cause", "3:32"], [8, "Halley's Comet", "3:55"], [9, "Not My Responsibility", "3:48"],
                    [10, "OverHeated", "3:34"], [11, "Everybody Dies", "3:27"], [12, "Your Power", "4:06"],
                    [13, "NDA", "3:16"], [14, "Therefore I Am", "2:54"], [15, "Happier Than Ever", "4:59"],
                    [16, "Male Fantasy", "3:15"]
                ]
            },
            {
                title: "HIT ME HARD AND SOFT", year: 2024, cover: "Billie_HMHAS.jpg", rating: "5.0",
                story: "Цельный кинематографичный альбом 2024 года с хитами «LUNCH», «BIRDS OF A FEATHER» и «CHIHIRO».",
                tracks: [
                    [1, "SKINNY", "3:40"], [2, "LUNCH", "3:00"], [3, "CHIHIRO", "5:03"],
                    [4, "BIRDS OF A FEATHER", "3:30"], [5, "WILDFLOWER", "4:21"], [6, "THE GREATEST", "4:54"],
                    [7, "L’AMOUR DE MA VIE", "5:34"], [8, "THE DINER", "3:06"], [9, "BITTERSUITE", "4:58"],
                    [10, "BLUE", "5:43"]
                ]
            }
        ]
    }
];

// Добавляет одного артиста, все его альбомы и треки. Знаки ? защищают SQL от кавычек и инъекций.
async function insertArtist(a) {
    const res = await db.runAsync(
        "INSERT INTO artists (name, genre, era, image, bio, years_active, country) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [a.name, a.genre, a.era, a.image, a.bio, a.years_active, a.country]
    );
    const artistId = res.lastID; // ID только что созданного артиста

    for (const alb of a.albums) {
        const aRes = await db.runAsync(
            "INSERT INTO albums (artist_id, title, year, cover, rating, story) VALUES (?, ?, ?, ?, ?, ?)",
            [artistId, alb.title, alb.year, alb.cover, alb.rating, alb.story]
        );
        for (const tr of alb.tracks) {
            await db.runAsync(
                "INSERT INTO tracks (album_id, number, title, duration) VALUES (?, ?, ?, ?)",
                [aRes.lastID, tr[0], tr[1], tr[2]]
            );
        }
    }
    console.log(`  ✔ ${a.name} добавлен (${a.albums.length} альб.)`);
}

// Полная перезапись каталога в одной транзакции (быстро и безопасно: при ошибке ROLLBACK всё откатит)
async function seed() {
    console.log("⚡ Наполнение каталога Amethyst Music...");
    await db.init();

    await db.runAsync("BEGIN TRANSACTION");
    try {
        // Удаляем старый каталог от дочерних таблиц к родительской
        await db.runAsync("DELETE FROM tracks");
        await db.runAsync("DELETE FROM albums");
        await db.runAsync("DELETE FROM artists");

        // Сбрасываем счётчики ID, чтобы артисты снова начинались с id = 1
        const seqTable = await db.getAsync(
            "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'sqlite_sequence'"
        );
        if (seqTable) {
            await db.runAsync("DELETE FROM sqlite_sequence WHERE name IN ('artists', 'albums', 'tracks')");
        }

        for (const a of ARTISTS) {
            await insertArtist(a);
        }

        await db.runAsync("COMMIT");
        console.log("\n✅ Каталог успешно заполнен!");
    } catch (err) {
        await db.runAsync("ROLLBACK").catch(() => {});
        throw err;
    }
}

module.exports = seed;

// Если файл запустили напрямую (`npm run seed`), запускаем наполнение и закрываем базу
if (require.main === module) {
    seed()
        .then(async () => {
            await db.closeAsync().catch(() => {});
            process.exit(0);
        })
        .catch(async (err) => {
            console.error("Ошибка заполнения базы:", err);
            await db.closeAsync().catch(() => {});
            process.exit(1);
        });
}
