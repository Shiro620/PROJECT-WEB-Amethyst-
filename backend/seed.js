const db = require('./db');

async function seed() {
    console.log("⚡ Инициализация и наполнение базы данных Amethyst Music...");
    await db.init();

    await db.runAsync("BEGIN TRANSACTION");
    try {
        await db.runAsync("DELETE FROM tracks");
        await db.runAsync("DELETE FROM albums");
        await db.runAsync("DELETE FROM artists");

        const seqTable = await db.getAsync(
            "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'sqlite_sequence'"
        );
        if (seqTable) {
            await db.runAsync(
                "DELETE FROM sqlite_sequence WHERE name IN ('artists', 'albums', 'tracks')"
            );
        }

        // ==================== 1. Lil Peep ====================
        const lilPeep = await db.runAsync(
            "INSERT INTO artists (name, genre, era, image, bio, years_active, country) VALUES (?, ?, ?, ?, ?, ?, ?)",
            ["Lil Peep", "emo rap", "modern", "Peep.jpg",
             "Lil Peep (настоящее имя — Густав Ар) — американский рэпер, певец и модель, ставший одним из основателей нового музыкального жанра «эмо-трэп». Его музыка сочетала элементы хип-хопа, эмо и постхардкора.",
             "2014-2017", "США"]
        );
        const peepId = lilPeep.lastID;

        const peepAlbums = [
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
                title: "Hellboy", year: 2016, cover: "Hellboyjpg.jpg", rating: "4.9",
                story: "Hellboy — знаковый микстейп американского хип-хоп-исполнителя Lil Peep, выпущенный 25 сентября 2016 года.",
                tracks: [
                    [1, "Hellboy", "2:57"], [2, "Drive-By", "2:55"], [3, "OMFG", "3:17"],
                    [4, "The Song They Played", "2:15"], [5, "Fucked Up", "2:36"], [6, "Cobain", "2:30"],
                    [7, "Gucci Mane", "2:18"], [8, "Interlude", "3:19"], [9, "Worlds Away", "2:06"],
                    [10, "Red Drop Shawty", "2:45"], [11, "Girls", "4:00"], [12, "Nose Ring", "2:49"],
                    [13, "We Think Too Much", "3:18"], [14, "The Last Thing I Wanna Do", "2:27"],
                    [15, "Walk Away As the Door Slams", "2:40"], [16, "Move On, Be Strong", "2:01"]
                ]
            },
            {
                title: "CASTLES II", year: 2017, cover: "Castles2.jpg", rating: "4.9",
                story: "Castles 2 — совместный мини-альбом (EP) американских рэперов Lil Peep и Lil Tracy, вышедший 6 февраля 2017 года.",
                tracks: [
                    [1, "Never Eat, Never Sleep", "2:18"], [2, "Dying Out West", "2:32"],
                    [3, "Witchblades", "3:29"], [4, "Past the Castle Walls", "2:49"],
                    [5, "Your Favorite Dress", "2:57"]
                ]
            },
            {
                title: "Come Over When You're Sober, Pt. 1", year: 2017, cover: "COWYS1.jpg", rating: "4.9",
                story: "Дебютный студийный альбом американского рэпера Lil Peep, выпущенный 15 августа 2017 года.",
                tracks: [
                    [1, "Benz Truck (Гелик)", "2:39"], [2, "Save That Shit", "3:51"],
                    [3, "Awful Things", "3:34"], [4, "U Said", "3:44"],
                    [5, "Better Off (Dying)", "2:34"], [6, "The Brightside", "3:36"],
                    [7, "Problems", "3:29"]
                ]
            },
            {
                title: "Come Over When You're Sober, Pt. 2", year: 2018, cover: "COWYS2.jpg", rating: "4.9",
                story: "Посмертный студийный альбом Lil Peep, выпущенный 9 ноября 2018 года.",
                tracks: [
                    [1, "Broken Smile (My All)", "4:40"], [2, "Runaway", "3:12"],
                    [3, "Sex With My Ex", "3:33"], [4, "Cry Alone", "2:48"],
                    [5, "Leanin'", "3:26"], [6, "16 Lines", "4:04"],
                    [7, "Life Is Beautiful", "3:27"], [8, "Hate Me", "3:00"],
                    [9, "IDGAF", "3:34"], [10, "White Girl", "3:21"],
                    [11, "Fingers", "3:02"], [12, "Falling Down", "3:16"],
                    [13, "Sunlight On Your Skin", "3:20"]
                ]
            }
        ];

        for (const alb of peepAlbums) {
            const aRes = await db.runAsync(
                "INSERT INTO albums (artist_id, title, year, cover, rating, story) VALUES (?, ?, ?, ?, ?, ?)",
                [peepId, alb.title, alb.year, alb.cover, alb.rating, alb.story]
            );
            for (const tr of alb.tracks) {
                await db.runAsync("INSERT INTO tracks (album_id, number, title, duration) VALUES (?, ?, ?, ?)", [aRes.lastID, tr[0], tr[1], tr[2]]);
            }
        }
        console.log("  ✔ Lil Peep добавлен (7 альбомов)");

        // ==================== 2. Nirvana ====================
        const nirvanaRes = await db.runAsync(
            "INSERT INTO artists (name, genre, era, image, bio, years_active, country) VALUES (?, ?, ?, ?, ?, ?, ?)",
            [
                "Nirvana",
                "rock",
                "legend",
                "Nirvana.jpg",
                "Культовая американская гранж-группа из Абердина во главе с Куртом Кобейном, изменившая мировую альтернативную рок-сцену 1990-х альбомами Nevermind и In Utero.",
                "1987-1994",
                "США"
            ]
        );
        const nirvanaId = nirvanaRes.lastID;

        const nirvanaAlbums = [
                  {
                            "title": "Bleach",
                            "year": 1989,
                            "cover": "Nirvana_Bleach.jpg",
                            "rating": "4.8",
                            "story": "Дебютный студийный альбом 1989 года на Sub Pop с сырым гранж-звучанием и хитом «About a Girl».",
                            "tracks": [
                                      [
                                                1,
                                                "Blew",
                                                "2:54"
                                      ],
                                      [
                                                2,
                                                "Floyd the Barber",
                                                "2:18"
                                      ],
                                      [
                                                3,
                                                "About a Girl",
                                                "2:48"
                                      ],
                                      [
                                                4,
                                                "School",
                                                "2:42"
                                      ],
                                      [
                                                5,
                                                "Love Buzz",
                                                "3:35"
                                      ],
                                      [
                                                6,
                                                "Paper Cuts",
                                                "4:06"
                                      ],
                                      [
                                                7,
                                                "Negative Creep",
                                                "2:56"
                                      ],
                                      [
                                                8,
                                                "Scoff",
                                                "4:10"
                                      ],
                                      [
                                                9,
                                                "Swap Meet",
                                                "3:03"
                                      ],
                                      [
                                                10,
                                                "Mr. Moustache",
                                                "3:24"
                                      ],
                                      [
                                                11,
                                                "Sifting",
                                                "5:23"
                                      ],
                                      [
                                                12,
                                                "Big Cheese",
                                                "3:42"
                                      ],
                                      [
                                                13,
                                                "Downer",
                                                "1:44"
                                      ]
                            ]
                  },
                  {
                            "title": "Nevermind",
                            "year": 1991,
                            "cover": "Nirvana_Nevermind.jpg",
                            "rating": "5.0",
                            "story": "Эпохальный альбом 1991 года, перевернувший мировую рок-музыку треками «Smells Like Teen Spirit», «Come as You Are» и «Lithium».",
                            "tracks": [
                                      [
                                                1,
                                                "Smells Like Teen Spirit",
                                                "5:01"
                                      ],
                                      [
                                                2,
                                                "In Bloom",
                                                "4:15"
                                      ],
                                      [
                                                3,
                                                "Come As You Are",
                                                "3:39"
                                      ],
                                      [
                                                4,
                                                "Breed",
                                                "3:04"
                                      ],
                                      [
                                                5,
                                                "Lithium",
                                                "4:17"
                                      ],
                                      [
                                                6,
                                                "Polly",
                                                "2:57"
                                      ],
                                      [
                                                7,
                                                "Territorial Pissings",
                                                "2:23"
                                      ],
                                      [
                                                8,
                                                "Drain You",
                                                "3:44"
                                      ],
                                      [
                                                9,
                                                "Lounge Act",
                                                "2:37"
                                      ],
                                      [
                                                10,
                                                "Stay Away",
                                                "3:32"
                                      ],
                                      [
                                                11,
                                                "On A Plain",
                                                "3:16"
                                      ],
                                      [
                                                12,
                                                "Something In The Way",
                                                "3:52"
                                      ],
                                      [
                                                13,
                                                "Endless, Nameless",
                                                "6:43"
                                      ]
                            ]
                  },
                  {
                            "title": "Incesticide",
                            "year": 1992,
                            "cover": "Nirvana_Incesticide.jpg",
                            "rating": "4.8",
                            "story": "Сборник редких записей, би-сайдов и радио-сессий 1992 года, включая «Sliver» и «Dive».",
                            "tracks": [
                                      [
                                                1,
                                                "Dive",
                                                "3:55"
                                      ],
                                      [
                                                2,
                                                "Sliver",
                                                "2:16"
                                      ],
                                      [
                                                3,
                                                "Stain",
                                                "2:41"
                                      ],
                                      [
                                                4,
                                                "Been a Son (BBC Mark Goodier Session)",
                                                "1:56"
                                      ],
                                      [
                                                5,
                                                "Turnaround (BBC John Peel Session 1990)",
                                                "2:19"
                                      ],
                                      [
                                                6,
                                                "Molly's Lips (BBC John Peel Session 1990)",
                                                "1:54"
                                      ],
                                      [
                                                7,
                                                "Son of a Gun (BBC John Peel Session 1990)",
                                                "2:48"
                                      ],
                                      [
                                                8,
                                                "(New Wave) Polly (BBC Mark Goodier Session)",
                                                "1:48"
                                      ],
                                      [
                                                9,
                                                "Beeswax",
                                                "2:50"
                                      ],
                                      [
                                                10,
                                                "Downer",
                                                "1:44"
                                      ],
                                      [
                                                11,
                                                "Mexican Seafood",
                                                "1:55"
                                      ],
                                      [
                                                12,
                                                "Hairspray Queen",
                                                "4:14"
                                      ],
                                      [
                                                13,
                                                "Aero Zeppelin",
                                                "4:41"
                                      ],
                                      [
                                                14,
                                                "Big Long Now",
                                                "5:04"
                                      ],
                                      [
                                                15,
                                                "Aneurysm",
                                                "4:36"
                                      ]
                            ]
                  },
                  {
                            "title": "In Utero",
                            "year": 1993,
                            "cover": "Nirvana_InUtero.jpg",
                            "rating": "5.0",
                            "story": "Бескомпромиссный и пронзительный третий альбом 1993 года с «Heart-Shaped Box», «Rape Me» и «All Apologies».",
                            "tracks": [
                                      [
                                                1,
                                                "Serve the Servants",
                                                "3:37"
                                      ],
                                      [
                                                2,
                                                "Scentless Apprentice",
                                                "3:48"
                                      ],
                                      [
                                                3,
                                                "Heart-Shaped Box",
                                                "4:41"
                                      ],
                                      [
                                                4,
                                                "Rape Me",
                                                "2:50"
                                      ],
                                      [
                                                5,
                                                "Frances Farmer Will Have Her Revenge On Seattle",
                                                "4:10"
                                      ],
                                      [
                                                6,
                                                "Dumb",
                                                "2:32"
                                      ],
                                      [
                                                7,
                                                "Very Ape",
                                                "1:56"
                                      ],
                                      [
                                                8,
                                                "Milk It",
                                                "3:55"
                                      ],
                                      [
                                                9,
                                                "Pennyroyal Tea",
                                                "3:39"
                                      ],
                                      [
                                                10,
                                                "Radio Friendly Unit Shifter",
                                                "4:52"
                                      ],
                                      [
                                                11,
                                                "Tourette's",
                                                "1:35"
                                      ],
                                      [
                                                12,
                                                "All Apologies",
                                                "3:56"
                                      ]
                            ]
                  },
                  {
                            "title": "MTV Unplugged in New York",
                            "year": 1994,
                            "cover": "Nirvana_Unplugged.jpg",
                            "rating": "5.0",
                            "story": "Легендарный акустический концерт 1993 года, ставший одним из величайших лайв-альбомов в истории музыки.",
                            "tracks": [
                                      [
                                                1,
                                                "About a Girl (Live Acoustic)",
                                                "3:38"
                                      ],
                                      [
                                                2,
                                                "Come As You Are (Live Acoustic)",
                                                "4:14"
                                      ],
                                      [
                                                3,
                                                "Jesus Doesn't Want Me for a Sunbeam (Live Acoustic)",
                                                "4:37"
                                      ],
                                      [
                                                4,
                                                "The Man Who Sold the World (Live Acoustic)",
                                                "4:21"
                                      ],
                                      [
                                                5,
                                                "Pennyroyal Tea (Live Acoustic)",
                                                "3:41"
                                      ],
                                      [
                                                6,
                                                "Dumb (Live Acoustic)",
                                                "2:53"
                                      ],
                                      [
                                                7,
                                                "Polly (Live Acoustic)",
                                                "3:16"
                                      ],
                                      [
                                                8,
                                                "On a Plain (Live Acoustic)",
                                                "3:45"
                                      ],
                                      [
                                                9,
                                                "Something In the Way (Live Acoustic)",
                                                "4:02"
                                      ],
                                      [
                                                10,
                                                "Plateau (Live Acoustic)",
                                                "3:38"
                                      ],
                                      [
                                                11,
                                                "Oh, Me (Live Acoustic)",
                                                "3:26"
                                      ],
                                      [
                                                12,
                                                "Lake of Fire (Live Acoustic)",
                                                "2:56"
                                      ],
                                      [
                                                13,
                                                "All Apologies (Live Acoustic)",
                                                "4:23"
                                      ],
                                      [
                                                14,
                                                "Where Did You Sleep Last Night (Live Acoustic)",
                                                "5:06"
                                      ]
                            ]
                  }
        ];

        for (const alb of nirvanaAlbums) {
            const aRes = await db.runAsync(
                "INSERT INTO albums (artist_id, title, year, cover, rating, story) VALUES (?, ?, ?, ?, ?, ?)",
                [nirvanaId, alb.title, alb.year, alb.cover, alb.rating, alb.story]
            );
            for (const tr of alb.tracks) {
                await db.runAsync("INSERT INTO tracks (album_id, number, title, duration) VALUES (?, ?, ?, ?)", [aRes.lastID, tr[0], tr[1], tr[2]]);
            }
        }
        console.log("  ✔ Nirvana добавлен (5 альбомов)");

        // ==================== 3. MAYOT ====================
        const mayot = await db.runAsync(
            "INSERT INTO artists (name, genre, era, image, bio, years_active, country) VALUES (?, ?, ?, ?, ?, ?, ?)",
            ["MAYOT", "rap", "modern", "MAYOT.jpg",
             "MAYOT (настоящее имя — Артём Никитин) — российский рэп-исполнитель и битмейкер из Тюмени, участник объединения MELON MUSIC. Известен мелодичным трэпом, фирменной серией релизов «ЗАПРАВКА КИД» и прорывным альбомом «GHETTO GARDEN».",
             "2018-настоящее время", "Россия"]
        );
        const mayotId = mayot.lastID;

        const mayotAlbums = [
            {
                title: "GHETTO GARDEN", year: 2020, cover: "GHETTO GARDEN.jpg", rating: "4.9",
                story: "GHETTO GARDEN — дебютный большой сольный альбом MAYOT 2020 года, принёсший артисту широкую популярность и ставший классикой новой школы.",
                tracks: [
                    [1, "Торчи (feat. OG Buda)", "0:54"],
                    [2, "Ауди (feat. BUSHIDO ZHO & SEEMEE)", "2:35"],
                    [3, "Дождь", "2:12"],
                    [4, "Тигр", "2:04"],
                    [5, "Потратил (feat. YUNGWAY)", "3:41"],
                    [6, "Море (feat. FEDUK) [Remix]", "3:20"],
                    [7, "Сон", "2:46"],
                    [8, "Лилия", "1:43"],
                    [9, "Забыл всё (feat. G-BAN & SEEMEE)", "3:01"],
                    [10, "Мото Мото", "2:16"],
                    [11, "Я прав", "2:15"],
                    [12, "Чипсы (feat. blago white, SEEMEE & THRILL PILL)", "3:06"],
                    [13, "Звезда упала", "3:23"],
                    [14, "Джинсы (feat. OG Buda)", "3:17"],
                    [15, "Нинтендо (feat. DooMee)", "2:16"],
                    [16, "Кен Блок", "2:08"],
                    [17, "Снег", "3:06"],
                    [18, "Без пальтишка", "1:55"],
                    [19, "Впадлу (feat. SEEMEE & 163ONMYNECK) [Slow]", "3:12"]
                ]
            },
            {
                title: "ЗАПРАВКА КИД", year: 2020, cover: "ZAPRAVKA KID.jpg", rating: "4.8",
                story: "ЗАПРАВКА КИД — первый релиз культовой серии микстейпов с динамичным трэп-звучанием и короткими энергичными треками.",
                tracks: [
                    [1, "Ёлки", "1:42"],
                    [2, "Фагаю", "1:30"],
                    [3, "Д****о", "1:14"],
                    [4, "Не ЗОЖ", "1:35"],
                    [5, "Колпак", "1:59"],
                    [6, "Накипь", "2:10"],
                    [7, "21", "1:31"],
                    [8, "Попкорн", "1:21"]
                ]
            },
            {
                title: "ЗАПРАВКА КИД 2", year: 2021, cover: "ZAPRAVKA KID 2.jpg", rating: "4.8",
                story: "ЗАПРАВКА КИД 2 — продолжение фирменной серии 2021 года с плотным качовым продакшном и разнообразием флоу.",
                tracks: [
                    [1, "Абонент", "1:19"],
                    [2, "Калека", "2:16"],
                    [3, "Форсаж", "1:21"],
                    [4, "Двойники", "1:02"],
                    [5, "Приятного аппетита", "1:56"],
                    [6, "Лондон", "2:34"],
                    [7, "MJ", "2:10"],
                    [8, "Киллер", "1:07"],
                    [9, "May Wave$", "1:31"],
                    [10, "Шрамы", "1:29"],
                    [11, "Dope", "1:43"]
                ]
            },
            {
                title: "ЗАПРАВКА КИД 3", year: 2022, cover: "ZAPRAVKA KID 3.jpg", rating: "4.9",
                story: "ЗАПРАВКА КИД 3 — третья часть серии 2022 года с более зрелым звучанием, быстрыми куплетами и бонус-треком при участии FENDIGLOCK.",
                tracks: [
                    [1, "INTRO", "0:23"],
                    [2, "FLOWMASTER", "1:40"],
                    [3, "На моём месте", "1:18"],
                    [4, "Вандализм", "1:45"],
                    [5, "Дел нету", "1:53"],
                    [6, "Насморк", "1:22"],
                    [7, "ИЗО", "1:26"],
                    [8, "4", "1:23"],
                    [9, "PUSH", "1:28"],
                    [10, "JAKE PAUL", "1:08"],
                    [11, "Оппонент не вывез", "1:26"],
                    [12, "Hakuna Matata", "1:33"],
                    [13, "Воскресенье", "1:54"],
                    [14, "Ножевое", "1:45"],
                    [15, "У нас", "1:43"],
                    [16, "OXYCODONE (BONUSTRACK) [feat. FENDIGLOCK]", "2:50"]
                ]
            },
            {
                title: "ОБА", year: 2023, cover: "OBA.jpg", rating: "4.9",
                story: "ОБА — концептуальный лиричный альбом 2023 года о развитии отношений от влюблённости до расставания, записанный с акцентом на вокал и живую мелодику.",
                tracks: [
                    [1, "на память", "1:18"],
                    [2, "ночь", "3:03"],
                    [3, "будешь моей", "2:20"],
                    [4, "4:30", "0:50"],
                    [5, "внутри (feat. OG Buda)", "3:33"],
                    [6, "мотылёк", "2:51"],
                    [7, "как во сне (feat. Yanix)", "2:20"],
                    [8, "моя", "2:08"],
                    [9, "сможем ли мы", "2:16"],
                    [10, "друг(ой)", "2:16"],
                    [11, "измена (feat. ENIQUE)", "3:00"],
                    [12, "19:46", "0:40"],
                    [13, "вихрь", "1:24"],
                    [14, "осколки (feat. Krec)", "3:03"],
                    [15, "ненавижу", "1:56"],
                    [16, "не надо", "2:14"],
                    [17, "до сих пор", "3:11"],
                    [18, "12:24", "1:04"],
                    [19, "прощай", "2:36"]
                ]
            },
            {
                title: "З4ПРАВК4 КИД", year: 2024, cover: "Z4PRAVK4 KID.jpg", rating: "4.9",
                story: "З4ПРАВК4 КИД — масштабная четвёртая глава серии 2024 года из 20 треков с гостевыми куплетами OG Buda, 4n Way, unki, Slatt Savage и ARUSTAMOV.",
                tracks: [
                    [1, "Дую дую", "1:52"],
                    [2, "Падение", "1:59"],
                    [3, "Пох", "1:46"],
                    [4, "Логика", "2:23"],
                    [5, "Сироп (WOK)", "1:34"],
                    [6, "Дал Угла", "1:24"],
                    [7, "Negev", "1:09"],
                    [8, "Клуб", "1:44"],
                    [9, "Повезло (feat. OG Buda)", "2:08"],
                    [10, "Пафос (feat. 4n Way)", "2:37"],
                    [11, "High", "2:25"],
                    [12, "Динамика (feat. unki)", "2:07"],
                    [13, "З4N", "1:43"],
                    [14, "Сальто", "2:21"],
                    [15, "Влияние", "1:55"],
                    [16, "Дрочка (feat. Slatt Savage)", "2:22"],
                    [17, "Starwars", "2:04"],
                    [18, "Толпа", "1:26"],
                    [19, "Почему?", "1:51"],
                    [20, "Выдыхай (feat. ARUSTAMOV)", "2:57"]
                ]
            }
        ];

        for (const alb of mayotAlbums) {
            const aRes = await db.runAsync(
                "INSERT INTO albums (artist_id, title, year, cover, rating, story) VALUES (?, ?, ?, ?, ?, ?)",
                [mayotId, alb.title, alb.year, alb.cover, alb.rating, alb.story]
            );
            for (const tr of alb.tracks) {
                await db.runAsync("INSERT INTO tracks (album_id, number, title, duration) VALUES (?, ?, ?, ?)", [aRes.lastID, tr[0], tr[1], tr[2]]);
            }
        }
        console.log("  ✔ MAYOT добавлен (6 альбомов)");

        // ==================== 4. Дора ====================
        const doraRes = await db.runAsync(
            "INSERT INTO artists (name, genre, era, image, bio, years_active, country) VALUES (?, ?, ?, ?, ?, ?, ?)",
            [
                "Дора",
                "pop",
                "modern",
                "Dora.jpg",
                "Российская поп-рок исполнительница (Дарья Шиханова), создательница жанра кьют-рок — сочетания нежного вокала, поп-мелодий и гитарного драйва («Дорадура», «Втюрилась», «Loverboy»).",
                "2019-настоящее время",
                "Россия"
            ]
        );
        const doraId = doraRes.lastID;

        const doraAlbums = [
                  {
                            "title": "Младшая сестра",
                            "year": 2019,
                            "cover": "Dora_MladshayaSestra.jpg",
                            "rating": "4.8",
                            "story": "Дебютный мини-альбом 2019 года с вирусным хитом «Дорадура», познакомивший страну с жанром кьют-рок.",
                            "tracks": [
                                      [
                                                1,
                                                "Дорадура",
                                                "2:14"
                                      ],
                                      [
                                                2,
                                                "Младшая сестра",
                                                "3:42"
                                      ],
                                      [
                                                3,
                                                "Интернет-свидание",
                                                "2:52"
                                      ],
                                      [
                                                4,
                                                "Жулик",
                                                "3:52"
                                      ],
                                      [
                                                5,
                                                "Подружки",
                                                "2:22"
                                      ],
                                      [
                                                6,
                                                "Задолбал меня игнорить",
                                                "2:59"
                                      ],
                                      [
                                                7,
                                                "Дождик за окном",
                                                "2:49"
                                      ]
                            ]
                  },
                  {
                            "title": "Боже, храни кьют-рок",
                            "year": 2020,
                            "cover": "Dora_CuteRock.jpg",
                            "rating": "4.9",
                            "story": "Главный альбом кьют-рока 2020 года с хитами «Втюрилась», «Осень пьяная» и «Если хочешь».",
                            "tracks": [
                                      [
                                                1,
                                                "втюрилась",
                                                "2:04"
                                      ],
                                      [
                                                2,
                                                "быть с тобой",
                                                "2:58"
                                      ],
                                      [
                                                3,
                                                "больше",
                                                "2:24"
                                      ],
                                      [
                                                4,
                                                "осень пьяная",
                                                "2:52"
                                      ],
                                      [
                                                5,
                                                "на обратной стороне земли",
                                                "4:11"
                                      ],
                                      [
                                                6,
                                                "кьют-рок",
                                                "2:43"
                                      ],
                                      [
                                                7,
                                                "где ты сейчас",
                                                "3:13"
                                      ],
                                      [
                                                8,
                                                "если хочешь",
                                                "2:42"
                                      ],
                                      [
                                                9,
                                                "капли",
                                                "3:19"
                                      ]
                            ]
                  },
                  {
                            "title": "MISS",
                            "year": 2022,
                            "cover": "Dora_MISS.jpg",
                            "rating": "4.9",
                            "story": "Более зрелый и мелодичный альбом 2022 года с «Loverboy», «Я боюсь людей» и «La Bohème».",
                            "tracks": [
                                      [
                                                1,
                                                "Розовые волосы",
                                                "2:32"
                                      ],
                                      [
                                                2,
                                                "Автопилот",
                                                "3:15"
                                      ],
                                      [
                                                3,
                                                "Заставь",
                                                "3:21"
                                      ],
                                      [
                                                4,
                                                "La bohème",
                                                "2:52"
                                      ],
                                      [
                                                5,
                                                "Loverboy",
                                                "2:37"
                                      ],
                                      [
                                                6,
                                                "Я боюсь людей",
                                                "2:13"
                                      ],
                                      [
                                                7,
                                                "Нет тебя",
                                                "3:43"
                                      ],
                                      [
                                                8,
                                                "Бриллианты",
                                                "2:24"
                                      ],
                                      [
                                                9,
                                                "Мама",
                                                "3:11"
                                      ],
                                      [
                                                10,
                                                "Стоп-слово",
                                                "2:48"
                                      ],
                                      [
                                                11,
                                                "Барбисайз",
                                                "3:04"
                                      ],
                                      [
                                                12,
                                                "Маленькая леди",
                                                "2:36"
                                      ],
                                      [
                                                13,
                                                "Засыпать",
                                                "5:42"
                                      ]
                            ]
                  },
                  {
                            "title": "LOVESONGS",
                            "year": 2024,
                            "cover": "Dora_LOVESONGS.jpg",
                            "rating": "4.8",
                            "story": "Масштабный поп-рок альбом 2024 года, объединяющий нежную лирику и драйвовые гитары.",
                            "tracks": [
                                      [
                                                1,
                                                "Кошки на сердце",
                                                "3:18"
                                      ],
                                      [
                                                2,
                                                "Зависима",
                                                "2:33"
                                      ],
                                      [
                                                3,
                                                "Дежавю",
                                                "2:22"
                                      ],
                                      [
                                                4,
                                                "Hot Girls Club",
                                                "2:59"
                                      ],
                                      [
                                                5,
                                                "Танго в Париже",
                                                "2:21"
                                      ],
                                      [
                                                6,
                                                "Лучше тебя",
                                                "2:05"
                                      ],
                                      [
                                                7,
                                                "Реки на щеках",
                                                "2:18"
                                      ],
                                      [
                                                8,
                                                "Прощай",
                                                "2:11"
                                      ],
                                      [
                                                9,
                                                "NIGHTLIFE",
                                                "1:55"
                                      ],
                                      [
                                                10,
                                                "Самолёты-поезда",
                                                "2:38"
                                      ],
                                      [
                                                11,
                                                "Luv u",
                                                "2:08"
                                      ],
                                      [
                                                12,
                                                "Высоко",
                                                "2:54"
                                      ],
                                      [
                                                13,
                                                "Caprice",
                                                "2:18"
                                      ],
                                      [
                                                14,
                                                "Пустые слова",
                                                "2:28"
                                      ],
                                      [
                                                15,
                                                "ASTI",
                                                "3:35"
                                      ],
                                      [
                                                16,
                                                "Моя одежда ещё пахнет тобой",
                                                "4:04"
                                      ],
                                      [
                                                17,
                                                "Останься",
                                                "3:12"
                                      ],
                                      [
                                                18,
                                                "Простить себя",
                                                "2:51"
                                      ]
                            ]
                  }
        ];

        for (const alb of doraAlbums) {
            const aRes = await db.runAsync(
                "INSERT INTO albums (artist_id, title, year, cover, rating, story) VALUES (?, ?, ?, ?, ?, ?)",
                [doraId, alb.title, alb.year, alb.cover, alb.rating, alb.story]
            );
            for (const tr of alb.tracks) {
                await db.runAsync("INSERT INTO tracks (album_id, number, title, duration) VALUES (?, ?, ?, ?)", [aRes.lastID, tr[0], tr[1], tr[2]]);
            }
        }
        console.log("  ✔ Дора добавлен (4 альбомов)");

        // ==================== 5. Кино ====================
        const kinoRes = await db.runAsync(
            "INSERT INTO artists (name, genre, era, image, bio, years_active, country) VALUES (?, ?, ?, ?, ?, ?, ?)",
            [
                "Кино",
                "rock",
                "legend",
                "Kino.jpg",
                "Легендарная советская рок-группа во главе с Виктором Цоем, ставшая символом поколения перемен и подарившая гимны «Группа крови», «Звезда по имени Солнце» и «Хочу перемен».",
                "1981-1990",
                "СССР"
            ]
        );
        const kinoId = kinoRes.lastID;

        const kinoAlbums = [
                  {
                            "title": "Ночь",
                            "year": 1986,
                            "cover": "Kino_Noch.jpg",
                            "rating": "4.9",
                            "story": "Культовый альбом 1986 года с песнями «Видели ночь», «Мама-анархия» и «Фильмы», закрепивший статус «Кино».",
                            "tracks": [
                                      [
                                                1,
                                                "Видели ночь",
                                                "3:07"
                                      ],
                                      [
                                                2,
                                                "Фильмы",
                                                "4:53"
                                      ],
                                      [
                                                3,
                                                "Твой номер",
                                                "3:27"
                                      ],
                                      [
                                                4,
                                                "Танец",
                                                "4:32"
                                      ],
                                      [
                                                5,
                                                "Ночь",
                                                "5:28"
                                      ],
                                      [
                                                6,
                                                "Последний герой",
                                                "2:14"
                                      ],
                                      [
                                                7,
                                                "Жизнь в стёклах",
                                                "3:21"
                                      ],
                                      [
                                                8,
                                                "Мама-анархия",
                                                "2:43"
                                      ],
                                      [
                                                9,
                                                "Звёзды останутся здесь",
                                                "3:36"
                                      ],
                                      [
                                                10,
                                                "Игра",
                                                "4:59"
                                      ],
                                      [
                                                11,
                                                "Мы хотим танцевать",
                                                "3:58"
                                      ],
                                      [
                                                12,
                                                "Попробуй спеть вместе со мной",
                                                "5:16"
                                      ],
                                      [
                                                13,
                                                "Закрой за мной дверь, я ухожу",
                                                "3:58"
                                      ],
                                      [
                                                14,
                                                "Дальше действовать будем мы",
                                                "3:54"
                                      ],
                                      [
                                                15,
                                                "Спокойная ночь",
                                                "2:47"
                                      ]
                            ]
                  },
                  {
                            "title": "Группа крови",
                            "year": 1988,
                            "cover": "Kino_GruppaKrovi.jpg",
                            "rating": "5.0",
                            "story": "Легендарный альбом 1988 года, определивший звучание советского пост-панка и нью-вейва.",
                            "tracks": [
                                      [
                                                1,
                                                "Группа крови",
                                                "4:44"
                                      ],
                                      [
                                                2,
                                                "Закрой за мной дверь, я ухожу",
                                                "4:16"
                                      ],
                                      [
                                                3,
                                                "Война",
                                                "4:05"
                                      ],
                                      [
                                                4,
                                                "Спокойная ночь",
                                                "6:04"
                                      ],
                                      [
                                                5,
                                                "Мама, мы все сошли с ума",
                                                "4:07"
                                      ],
                                      [
                                                6,
                                                "Бошетунмай",
                                                "4:08"
                                      ],
                                      [
                                                7,
                                                "В наших глазах",
                                                "3:34"
                                      ],
                                      [
                                                8,
                                                "Попробуй спеть вместе со мной",
                                                "4:35"
                                      ],
                                      [
                                                9,
                                                "Прохожий",
                                                "3:39"
                                      ],
                                      [
                                                10,
                                                "Дальше действовать будем мы",
                                                "3:57"
                                      ],
                                      [
                                                11,
                                                "Легенда",
                                                "4:08"
                                      ]
                            ]
                  },
                  {
                            "title": "Звезда по имени Солнце",
                            "year": 1989,
                            "cover": "Kino_Zvezda.jpg",
                            "rating": "5.0",
                            "story": "Один из главных альбомов в истории русского рока с хитами «Пачка сигарет», «Песня без слов» и «Звезда по имени Солнце».",
                            "tracks": [
                                      [
                                                1,
                                                "Песня без слов",
                                                "5:03"
                                      ],
                                      [
                                                2,
                                                "Звезда по имени Солнце",
                                                "3:46"
                                      ],
                                      [
                                                3,
                                                "Невесёлая песня",
                                                "4:16"
                                      ],
                                      [
                                                4,
                                                "Сказка",
                                                "5:57"
                                      ],
                                      [
                                                5,
                                                "Место для шага вперёд",
                                                "3:38"
                                      ],
                                      [
                                                6,
                                                "Пачка сигарет",
                                                "4:26"
                                      ],
                                      [
                                                7,
                                                "Стук (Одно лишь слово)",
                                                "3:49"
                                      ],
                                      [
                                                8,
                                                "Печаль",
                                                "5:31"
                                      ],
                                      [
                                                9,
                                                "Апрель",
                                                "4:39"
                                      ]
                            ]
                  },
                  {
                            "title": "Последний герой",
                            "year": 1989,
                            "cover": "Kino_PosledniyGeroy.jpg",
                            "rating": "5.0",
                            "story": "Записанный во Франции сборник перезаписанных хитов группы — от «Хочу перемен» до «Электрички».",
                            "tracks": [
                                      [
                                                1,
                                                "Хочу перемен",
                                                "4:53"
                                      ],
                                      [
                                                2,
                                                "Электричка",
                                                "4:45"
                                      ],
                                      [
                                                3,
                                                "Война",
                                                "4:00"
                                      ],
                                      [
                                                4,
                                                "Троллейбус",
                                                "2:54"
                                      ],
                                      [
                                                5,
                                                "Печаль",
                                                "5:06"
                                      ],
                                      [
                                                6,
                                                "Последний герой",
                                                "3:04"
                                      ],
                                      [
                                                7,
                                                "Группа крови",
                                                "3:55"
                                      ],
                                      [
                                                8,
                                                "Мама, мы все тяжело больны",
                                                "3:46"
                                      ],
                                      [
                                                9,
                                                "В наших глазах",
                                                "3:44"
                                      ],
                                      [
                                                10,
                                                "Спокойная ночь",
                                                "6:23"
                                      ]
                            ]
                  },
                  {
                            "title": "Чёрный альбом",
                            "year": 1990,
                            "cover": "Kino_CherniyAlbom.jpg",
                            "rating": "5.0",
                            "story": "Финальный посмертный альбом «Кино» 1990 года с песнями «Кукушка», «Кончится лето» и «Звезда».",
                            "tracks": [
                                      [
                                                1,
                                                "Лето",
                                                "5:55"
                                      ],
                                      [
                                                2,
                                                "Красно-жёлтые дни",
                                                "5:49"
                                      ],
                                      [
                                                3,
                                                "Нам с тобой",
                                                "4:50"
                                      ],
                                      [
                                                4,
                                                "Звезда",
                                                "4:28"
                                      ],
                                      [
                                                5,
                                                "Кукушка",
                                                "6:39"
                                      ],
                                      [
                                                6,
                                                "Когда твоя девушка больна",
                                                "4:20"
                                      ],
                                      [
                                                7,
                                                "Муравейник",
                                                "5:16"
                                      ],
                                      [
                                                8,
                                                "Следи за собой",
                                                "4:58"
                                      ],
                                      [
                                                9,
                                                "Сосны на морском берегу",
                                                "5:15"
                                      ],
                                      [
                                                10,
                                                "Завтpа война",
                                                "0:34"
                                      ]
                            ]
                  }
        ];

        for (const alb of kinoAlbums) {
            const aRes = await db.runAsync(
                "INSERT INTO albums (artist_id, title, year, cover, rating, story) VALUES (?, ?, ?, ?, ?, ?)",
                [kinoId, alb.title, alb.year, alb.cover, alb.rating, alb.story]
            );
            for (const tr of alb.tracks) {
                await db.runAsync("INSERT INTO tracks (album_id, number, title, duration) VALUES (?, ?, ?, ?)", [aRes.lastID, tr[0], tr[1], tr[2]]);
            }
        }
        console.log("  ✔ Кино добавлен (5 альбомов)");

        // ==================== 6. Billie Eilish ====================
        const billieRes = await db.runAsync(
            "INSERT INTO artists (name, genre, era, image, bio, years_active, country) VALUES (?, ?, ?, ?, ?, ?, ?)",
            [
                "Billie Eilish",
                "pop",
                "modern",
                "BillieEilish.jpg",
                "Американская певица и многократная обладательница «Грэмми» и «Оскара», переосмыслившая современную поп-музыку минималистичным тёмным звучанием и проникновенным вокалом.",
                "2015-настоящее время",
                "США"
            ]
        );
        const billieId = billieRes.lastID;

        const billieAlbums = [
                  {
                            "title": "dont smile at me",
                            "year": 2017,
                            "cover": "Billie_DontSmileAtMe.jpg",
                            "rating": "4.9",
                            "story": "Прорывной дебютный мини-альбом 2017 года с «ocean eyes», «bellyache» и «idontwannabeyouanymore».",
                            "tracks": [
                                      [
                                                1,
                                                "COPYCAT",
                                                "3:13"
                                      ],
                                      [
                                                2,
                                                "idontwannabeyouanymore",
                                                "3:24"
                                      ],
                                      [
                                                3,
                                                "my boy",
                                                "2:51"
                                      ],
                                      [
                                                4,
                                                "watch",
                                                "2:58"
                                      ],
                                      [
                                                5,
                                                "party favor",
                                                "3:25"
                                      ],
                                      [
                                                6,
                                                "bellyache",
                                                "2:59"
                                      ],
                                      [
                                                7,
                                                "ocean eyes",
                                                "3:20"
                                      ],
                                      [
                                                8,
                                                "hostage",
                                                "3:49"
                                      ],
                                      [
                                                9,
                                                "&burn",
                                                "2:59"
                                      ]
                            ]
                  },
                  {
                            "title": "WHEN WE ALL FALL ASLEEP, WHERE DO WE GO?",
                            "year": 2019,
                            "cover": "Billie_WWAFAWDWG.jpg",
                            "rating": "5.0",
                            "story": "Обладатель «Грэмми» за альбом года — мрачный минималистичный поп с «bad guy» и «bury a friend».",
                            "tracks": [
                                      [
                                                1,
                                                "!!!!!!!",
                                                "0:14"
                                      ],
                                      [
                                                2,
                                                "bad guy",
                                                "3:14"
                                      ],
                                      [
                                                3,
                                                "xanny",
                                                "4:04"
                                      ],
                                      [
                                                4,
                                                "you should see me in a crown",
                                                "3:01"
                                      ],
                                      [
                                                5,
                                                "all the good girls go to hell",
                                                "2:49"
                                      ],
                                      [
                                                6,
                                                "wish you were gay",
                                                "3:42"
                                      ],
                                      [
                                                7,
                                                "when the party's over",
                                                "3:16"
                                      ],
                                      [
                                                8,
                                                "8",
                                                "2:53"
                                      ],
                                      [
                                                9,
                                                "my strange addiction",
                                                "3:00"
                                      ],
                                      [
                                                10,
                                                "bury a friend",
                                                "3:13"
                                      ],
                                      [
                                                11,
                                                "ilomilo",
                                                "2:36"
                                      ],
                                      [
                                                12,
                                                "listen before i go",
                                                "4:03"
                                      ],
                                      [
                                                13,
                                                "i love you",
                                                "4:52"
                                      ],
                                      [
                                                14,
                                                "goodbye",
                                                "1:59"
                                      ]
                            ]
                  },
                  {
                            "title": "Happier Than Ever",
                            "year": 2021,
                            "cover": "Billie_HappierThanEver.jpg",
                            "rating": "4.9",
                            "story": "Второй студийный альбом 2021 года — от интимного джаз-попа до взрывного гитарного финала.",
                            "tracks": [
                                      [
                                                1,
                                                "Getting Older",
                                                "4:04"
                                      ],
                                      [
                                                2,
                                                "I Didn't Change My Number",
                                                "2:38"
                                      ],
                                      [
                                                3,
                                                "Billie Bossa Nova",
                                                "3:17"
                                      ],
                                      [
                                                4,
                                                "my future",
                                                "3:30"
                                      ],
                                      [
                                                5,
                                                "Oxytocin",
                                                "3:30"
                                      ],
                                      [
                                                6,
                                                "GOLDWING",
                                                "2:32"
                                      ],
                                      [
                                                7,
                                                "Lost Cause",
                                                "3:32"
                                      ],
                                      [
                                                8,
                                                "Halley's Comet",
                                                "3:55"
                                      ],
                                      [
                                                9,
                                                "Not My Responsibility",
                                                "3:48"
                                      ],
                                      [
                                                10,
                                                "OverHeated",
                                                "3:34"
                                      ],
                                      [
                                                11,
                                                "Everybody Dies",
                                                "3:27"
                                      ],
                                      [
                                                12,
                                                "Your Power",
                                                "4:06"
                                      ],
                                      [
                                                13,
                                                "NDA",
                                                "3:16"
                                      ],
                                      [
                                                14,
                                                "Therefore I Am",
                                                "2:54"
                                      ],
                                      [
                                                15,
                                                "Happier Than Ever",
                                                "4:59"
                                      ],
                                      [
                                                16,
                                                "Male Fantasy",
                                                "3:15"
                                      ]
                            ]
                  },
                  {
                            "title": "HIT ME HARD AND SOFT",
                            "year": 2024,
                            "cover": "Billie_HMHAS.jpg",
                            "rating": "5.0",
                            "story": "Цельный кинематографичный альбом 2024 года с хитами «LUNCH», «BIRDS OF A FEATHER» и «CHIHIRO».",
                            "tracks": [
                                      [
                                                1,
                                                "SKINNY",
                                                "3:40"
                                      ],
                                      [
                                                2,
                                                "LUNCH",
                                                "3:00"
                                      ],
                                      [
                                                3,
                                                "CHIHIRO",
                                                "5:03"
                                      ],
                                      [
                                                4,
                                                "BIRDS OF A FEATHER",
                                                "3:30"
                                      ],
                                      [
                                                5,
                                                "WILDFLOWER",
                                                "4:21"
                                      ],
                                      [
                                                6,
                                                "THE GREATEST",
                                                "4:54"
                                      ],
                                      [
                                                7,
                                                "L’AMOUR DE MA VIE",
                                                "5:34"
                                      ],
                                      [
                                                8,
                                                "THE DINER",
                                                "3:06"
                                      ],
                                      [
                                                9,
                                                "BITTERSUITE",
                                                "4:58"
                                      ],
                                      [
                                                10,
                                                "BLUE",
                                                "5:43"
                                      ]
                            ]
                  }
        ];

        for (const alb of billieAlbums) {
            const aRes = await db.runAsync(
                "INSERT INTO albums (artist_id, title, year, cover, rating, story) VALUES (?, ?, ?, ?, ?, ?)",
                [billieId, alb.title, alb.year, alb.cover, alb.rating, alb.story]
            );
            for (const tr of alb.tracks) {
                await db.runAsync("INSERT INTO tracks (album_id, number, title, duration) VALUES (?, ?, ?, ?)", [aRes.lastID, tr[0], tr[1], tr[2]]);
            }
        }
        console.log("  ✔ Billie Eilish добавлен (4 альбомов)");

        // ==================== 7. GONE.Fludd ====================
        const goneFludd = await db.runAsync(
            "INSERT INTO artists (name, genre, era, image, bio, years_active, country) VALUES (?, ?, ?, ?, ?, ?, ?)",
            ["GONE.Fludd", "rap", "modern", "Gone Fludd.jpg",
             "GONE.Fludd — российский рэп-исполнитель (Александр Смирнов), известный уникальным стилем, энергичными ритмами и яркой подачей.",
             "2012-настоящее время", "Россия"]
        );
        const fluddId = goneFludd.lastID;

        const fluddAlbums = [
            {
                title: "BOYS DON'T CRY", year: 2018, cover: "BOYS DONT CRY.jpg", rating: "4.9",
                story: "Boys Don't Cry — прорывной альбом российского рэп-исполнителя GONE.Fludd 2018 года.",
                tracks: [
                    [1, "BOYS DON'T CRY", "2:28"], [2, "КАК ДЕЛИШКИ", "3:24"], [3, "КУБИК ЛЬДА", "2:21"],
                    [4, "FUGLY", "3:30"], [5, "СЕТИ", "2:21"], [6, "ЗНАЕШЬ МЕНЯ", "2:26"],
                    [7, "В ЧЕМ ДЕЛО, ДОК", "1:30"], [8, "МАМБЛ", "2:37"], [9, "ONE LOVE", "2:34"],
                    [10, "МУЛАБАР", "3:14"], [11, "SERIAL CHILLER", "3:54"], [12, "СЛАДОСТИ", "2:49"],
                    [13, "СКВАД", "2:54"], [14, "LAME SHIT", "3:30"], [15, "ГОЛОС УЛИЦ", "2:35"],
                    [16, "НА**Й ТО ДЕРЬМО", "2:58"]
                ]
            },
            {
                title: "СУПЕРЧУИТС", year: 2018, cover: "Chuits.png", rating: "4.9",
                story: "СУПЕРЧУИТС — продолжение альбома Boys Don't Cry с суперхитами «Сахарный человек» и «Дрипсэт».",
                tracks: [
                    [1, "СУПЕРЧУИТС", "1:23"], [2, "БАНАНОВЫЙ СОК", "3:40"], [3, "ДАЙ ПЯТЬ!", "2:58"],
                    [4, "ФРЕЙМДАТА", "2:03"], [5, "ДРИПСЭТ", "2:48"], [6, "САХАРНЫЙ ЧЕЛОВЕК", "2:46"],
                    [7, "ПУСТОТА", "4:12"]
                ]
            },
            {
                title: "LIL CHILL", year: 2021, cover: "Lil.png", rating: "4.9",
                story: "Lil Chill — расслабляющий мини-альбом 2021 года.",
                tracks: [
                    [1, "Радио «Шипучка»", "1:00"], [2, "СОК", "2:13"], [3, "Алло! (Скит)", "0:44"],
                    [4, "UFO LUV", "3:34"], [5, "CHILL", "2:07"], [6, "XXX (Скит)", "0:24"],
                    [7, "Делай Как Хочется", "2:25"], [8, "DREAM GARDEN", "2:05"],
                    [9, "Доброго Времени Суток", "0:52"], [10, "Пацаны II", "3:38"]
                ]
            },
            {
                title: "DIGITAL FANTAZY", year: 2021, cover: "fantazy.png", rating: "4.9",
                story: "Digital Fantazy — EP с гиперпопом, олдскул-рэпом и трэпом.",
                tracks: [
                    [1, "Атомы", "1:45"], [2, "Слеза Бандита", "2:19"], [3, "TRAXXXMANIA", "1:57"],
                    [4, "Баланс", "2:06"], [5, "Большая Мама", "2:17"], [6, "Тени Хиросимы", "2:15"]
                ]
            },
            {
                title: "FLUDDALITY", year: 2024, cover: "FLUDDALITY.jpeg", rating: "4.9",
                story: "Fluddality — масштабный альбом 2024 года с экспериментальным звучанием.",
                tracks: [
                    [1, "DODONPA", "2:00"], [2, "Лунный лик", "2:56"], [3, "Ути-Пути", "3:09"],
                    [4, "Не Одиноко", "2:36"], [5, "Удлиненный магазин", "3:38"], [6, "Пепел запятых", "2:31"],
                    [7, "Рэпую", "2:28"], [8, "Секвойя", "2:00"], [9, "Приятно познакомиться", "2:25"],
                    [10, "Хороша Сейчас", "2:48"], [11, "ХУДРИЧ", "2:19"], [12, "Лого Бэквудс (Зонтик)", "2:09"],
                    [13, "Передай L", "1:57"], [14, "Доспех Мертвеца", "2:10"], [15, "Шива", "1:35"]
                ]
            },
            {
                title: "VK Акустика", year: 2025, cover: "VK.jpg", rating: "4.9",
                story: "Акустический сборник лучших треков артиста с живым бэндом.",
                tracks: [
                    [1, "Рапсодия Конца Света", "2:25"], [2, "Проснулся В Темноте", "2:53"],
                    [3, "Вкус Яда", "3:20"], [4, "Сети", "2:15"], [5, "Boys Don't Cry", "1:48"],
                    [6, "Не Одиноко", "2:34"], [7, "Пустота", "3:51"], [8, "Рядом С Тобой", "2:37"]
                ]
            }
        ];

        for (const alb of fluddAlbums) {
            const aRes = await db.runAsync(
                "INSERT INTO albums (artist_id, title, year, cover, rating, story) VALUES (?, ?, ?, ?, ?, ?)",
                [fluddId, alb.title, alb.year, alb.cover, alb.rating, alb.story]
            );
            for (const tr of alb.tracks) {
                await db.runAsync("INSERT INTO tracks (album_id, number, title, duration) VALUES (?, ?, ?, ?)", [aRes.lastID, tr[0], tr[1], tr[2]]);
            }
        }
        console.log("  ✔ GONE.Fludd добавлен (6 альбомов)");

        // ==================== 8. Michael Jackson ====================
        const mjRes = await db.runAsync(
            "INSERT INTO artists (name, genre, era, image, bio, years_active, country) VALUES (?, ?, ?, ?, ?, ?, ?)",
            [
                "Michael Jackson",
                "pop",
                "legend",
                "MichaelJackson.jpg",
                "Король поп-музыки и одна из величайших культурных икон XX века, автор эпохальных альбомов Off the Wall, Thriller, Bad и Dangerous.",
                "1964-2009",
                "США"
            ]
        );
        const mjId = mjRes.lastID;

        const mjAlbums = [
                  {
                            "title": "Off the Wall",
                            "year": 1979,
                            "cover": "MJ_OffTheWall.jpg",
                            "rating": "5.0",
                            "story": "Сольный прорыв 1979 года с Куинси Джонсом — «Don't Stop 'Til You Get Enough» и «Rock with You».",
                            "tracks": [
                                      [
                                                1,
                                                "Don't Stop 'Til You Get Enough",
                                                "6:04"
                                      ],
                                      [
                                                2,
                                                "Rock with You (Single Version)",
                                                "3:40"
                                      ],
                                      [
                                                3,
                                                "Workin' Day and Night",
                                                "5:13"
                                      ],
                                      [
                                                4,
                                                "Get on the Floor",
                                                "4:38"
                                      ],
                                      [
                                                5,
                                                "Off the Wall",
                                                "4:06"
                                      ],
                                      [
                                                6,
                                                "Girlfriend",
                                                "3:05"
                                      ],
                                      [
                                                7,
                                                "She's Out of My Life",
                                                "3:38"
                                      ],
                                      [
                                                8,
                                                "I Can't Help It",
                                                "4:29"
                                      ],
                                      [
                                                9,
                                                "It's the Falling in Love",
                                                "3:48"
                                      ],
                                      [
                                                10,
                                                "Burn This Disco Out",
                                                "3:41"
                                      ]
                            ]
                  },
                  {
                            "title": "Thriller",
                            "year": 1982,
                            "cover": "MJ_Thriller.jpg",
                            "rating": "5.0",
                            "story": "Самый продаваемый альбом в истории музыки с легендарными «Billie Jean», «Beat It» и «Thriller».",
                            "tracks": [
                                      [
                                                1,
                                                "Wanna Be Startin' Somethin'",
                                                "6:03"
                                      ],
                                      [
                                                2,
                                                "Baby Be Mine",
                                                "4:20"
                                      ],
                                      [
                                                3,
                                                "The Girl Is Mine (with Paul McCartney)",
                                                "3:42"
                                      ],
                                      [
                                                4,
                                                "Thriller",
                                                "5:59"
                                      ],
                                      [
                                                5,
                                                "Beat It",
                                                "4:18"
                                      ],
                                      [
                                                6,
                                                "Billie Jean",
                                                "4:54"
                                      ],
                                      [
                                                7,
                                                "Human Nature",
                                                "4:06"
                                      ],
                                      [
                                                8,
                                                "P.Y.T. (Pretty Young Thing)",
                                                "3:58"
                                      ],
                                      [
                                                9,
                                                "The Lady in My Life",
                                                "4:58"
                                      ]
                            ]
                  },
                  {
                            "title": "Bad",
                            "year": 1987,
                            "cover": "MJ_Bad.jpg",
                            "rating": "5.0",
                            "story": "Культовый альбом 1987 года с пятью синглами #1, включая «Smooth Criminal», «Bad» и «Man in the Mirror».",
                            "tracks": [
                                      [
                                                1,
                                                "Bad (2012 Remaster)",
                                                "4:07"
                                      ],
                                      [
                                                2,
                                                "The Way You Make Me Feel (2012 Remaster)",
                                                "4:58"
                                      ],
                                      [
                                                3,
                                                "Speed Demon (2012 Remaster)",
                                                "4:02"
                                      ],
                                      [
                                                4,
                                                "Liberian Girl (2012 Remastered Version)",
                                                "3:53"
                                      ],
                                      [
                                                5,
                                                "Just Good Friends (2012 Remaster)",
                                                "4:07"
                                      ],
                                      [
                                                6,
                                                "Another Part of Me (2012 Remaster)",
                                                "3:55"
                                      ],
                                      [
                                                7,
                                                "Man in the Mirror (2012 Remaster)",
                                                "5:19"
                                      ],
                                      [
                                                8,
                                                "I Just Can't Stop Loving You (feat. Siedah Garrett) [2012 Remaster]",
                                                "4:14"
                                      ],
                                      [
                                                9,
                                                "Dirty Diana (2012 Remaster)",
                                                "4:41"
                                      ],
                                      [
                                                10,
                                                "Smooth Criminal (2012 Remaster)",
                                                "4:18"
                                      ],
                                      [
                                                11,
                                                "Leave Me Alone (2012 Remaster)",
                                                "4:40"
                                      ]
                            ]
                  },
                  {
                            "title": "Dangerous",
                            "year": 1991,
                            "cover": "MJ_Dangerous.jpg",
                            "rating": "4.9",
                            "story": "Новаторский альбом 1991 года в стиле нью-джек-свинг с хитами «Black or White» и «Remember the Time».",
                            "tracks": [
                                      [
                                                1,
                                                "Jam",
                                                "5:39"
                                      ],
                                      [
                                                2,
                                                "Why You Wanna Trip on Me",
                                                "5:25"
                                      ],
                                      [
                                                3,
                                                "In the Closet",
                                                "6:32"
                                      ],
                                      [
                                                4,
                                                "She Drives Me Wild",
                                                "3:41"
                                      ],
                                      [
                                                5,
                                                "Remember the Time",
                                                "4:00"
                                      ],
                                      [
                                                6,
                                                "Can't Let Her Get Away",
                                                "5:01"
                                      ],
                                      [
                                                7,
                                                "Heal the World",
                                                "6:24"
                                      ],
                                      [
                                                8,
                                                "Black or White",
                                                "4:16"
                                      ],
                                      [
                                                9,
                                                "Who Is It",
                                                "6:35"
                                      ],
                                      [
                                                10,
                                                "Give In to Me",
                                                "5:29"
                                      ],
                                      [
                                                11,
                                                "Will You Be There",
                                                "7:39"
                                      ],
                                      [
                                                12,
                                                "Keep the Faith",
                                                "5:58"
                                      ],
                                      [
                                                13,
                                                "Gone Too Soon",
                                                "3:22"
                                      ],
                                      [
                                                14,
                                                "Dangerous",
                                                "6:59"
                                      ]
                            ]
                  },
                  {
                            "title": "Invincible",
                            "year": 2001,
                            "cover": "MJ_Invincible.jpg",
                            "rating": "4.8",
                            "story": "Финальный прижизненный студийный альбом 2001 года с современным R&B звучанием и «You Rock My World».",
                            "tracks": [
                                      [
                                                1,
                                                "Unbreakable",
                                                "6:26"
                                      ],
                                      [
                                                2,
                                                "Heartbreaker",
                                                "5:11"
                                      ],
                                      [
                                                3,
                                                "Invincible",
                                                "4:46"
                                      ],
                                      [
                                                4,
                                                "Break of Dawn",
                                                "5:33"
                                      ],
                                      [
                                                5,
                                                "Heaven Can Wait",
                                                "4:50"
                                      ],
                                      [
                                                6,
                                                "You Rock My World",
                                                "5:39"
                                      ],
                                      [
                                                7,
                                                "Butterflies",
                                                "4:41"
                                      ],
                                      [
                                                8,
                                                "Speechless",
                                                "3:19"
                                      ],
                                      [
                                                9,
                                                "2000 Watts",
                                                "4:25"
                                      ],
                                      [
                                                10,
                                                "You Are My Life",
                                                "4:34"
                                      ],
                                      [
                                                11,
                                                "Privacy",
                                                "5:05"
                                      ],
                                      [
                                                12,
                                                "Don't Walk Away",
                                                "4:25"
                                      ],
                                      [
                                                13,
                                                "Cry",
                                                "5:01"
                                      ],
                                      [
                                                14,
                                                "The Lost Children",
                                                "4:01"
                                      ],
                                      [
                                                15,
                                                "Whatever Happens",
                                                "4:57"
                                      ],
                                      [
                                                16,
                                                "Threatened",
                                                "4:21"
                                      ]
                            ]
                  }
        ];

        for (const alb of mjAlbums) {
            const aRes = await db.runAsync(
                "INSERT INTO albums (artist_id, title, year, cover, rating, story) VALUES (?, ?, ?, ?, ?, ?)",
                [mjId, alb.title, alb.year, alb.cover, alb.rating, alb.story]
            );
            for (const tr of alb.tracks) {
                await db.runAsync("INSERT INTO tracks (album_id, number, title, duration) VALUES (?, ?, ?, ?)", [aRes.lastID, tr[0], tr[1], tr[2]]);
            }
        }
        console.log("  ✔ Michael Jackson добавлен (5 альбомов)");

        // ==================== 9. Juice WRLD ====================
        const juiceRes = await db.runAsync(
            "INSERT INTO artists (name, genre, era, image, bio, years_active, country) VALUES (?, ?, ?, ?, ?, ?, ?)",
            [
                "Juice WRLD",
                "emo rap",
                "modern",
                "JuiceWRLD.jpg",
                "Американский эмо-рэпер и фристайлер из Чикаго (Джаред Хиггинс), прославившийся хитами «Lucid Dreams», «All Girls Are the Same» и «Robbery».",
                "2015-2019",
                "США"
            ]
        );
        const juiceId = juiceRes.lastID;

        const juiceAlbums = [
                  {
                            "title": "Goodbye & Good Riddance",
                            "year": 2018,
                            "cover": "JuiceWRLD_GBGR.jpg",
                            "rating": "5.0",
                            "story": "Прорывной дебютный альбом 2018 года, определивший эмо-рэп конца 2010-х («Lucid Dreams», «All Girls Are the Same»).",
                            "tracks": [
                                      [
                                                1,
                                                "Intro",
                                                "1:15"
                                      ],
                                      [
                                                2,
                                                "All Girls Are the Same",
                                                "2:46"
                                      ],
                                      [
                                                3,
                                                "Lucid Dreams",
                                                "4:00"
                                      ],
                                      [
                                                4,
                                                "Wasted (feat. Lil Uzi Vert)",
                                                "4:18"
                                      ],
                                      [
                                                5,
                                                "Armed and Dangerous",
                                                "2:50"
                                      ],
                                      [
                                                6,
                                                "Black & White",
                                                "3:07"
                                      ],
                                      [
                                                7,
                                                "Lean Wit Me",
                                                "2:56"
                                      ],
                                      [
                                                8,
                                                "I'll Be Fine",
                                                "4:04"
                                      ],
                                      [
                                                9,
                                                "Used To",
                                                "2:56"
                                      ],
                                      [
                                                10,
                                                "Candles",
                                                "3:04"
                                      ],
                                      [
                                                11,
                                                "Scared Of Love",
                                                "2:51"
                                      ],
                                      [
                                                12,
                                                "Hurt Me",
                                                "2:02"
                                      ],
                                      [
                                                13,
                                                "I'm Still",
                                                "3:13"
                                      ],
                                      [
                                                14,
                                                "End of the Road",
                                                "2:43"
                                      ],
                                      [
                                                15,
                                                "Long Gone",
                                                "3:07"
                                      ],
                                      [
                                                16,
                                                "Betrayal (Skit)",
                                                "1:04"
                                      ],
                                      [
                                                17,
                                                "Karma (Skit)",
                                                "1:15"
                                      ]
                            ]
                  },
                  {
                            "title": "Death Race for Love",
                            "year": 2019,
                            "cover": "JuiceWRLD_DRFL.jpg",
                            "rating": "4.9",
                            "story": "Масштабный второй альбом 2019 года, дебютировавший на #1 Billboard 200 с «Robbery», «Empty» и «Fast».",
                            "tracks": [
                                      [
                                                1,
                                                "Empty",
                                                "4:08"
                                      ],
                                      [
                                                2,
                                                "Maze",
                                                "2:24"
                                      ],
                                      [
                                                3,
                                                "HeMotions",
                                                "3:07"
                                      ],
                                      [
                                                4,
                                                "Demonz (feat. Brent Faiyaz) [Interlude]",
                                                "1:35"
                                      ],
                                      [
                                                5,
                                                "Fast",
                                                "3:29"
                                      ],
                                      [
                                                6,
                                                "Hear Me Calling",
                                                "3:10"
                                      ],
                                      [
                                                7,
                                                "Big",
                                                "3:44"
                                      ],
                                      [
                                                8,
                                                "Robbery",
                                                "4:01"
                                      ],
                                      [
                                                9,
                                                "Flaws And Sins",
                                                "3:38"
                                      ],
                                      [
                                                10,
                                                "Feeling",
                                                "3:22"
                                      ],
                                      [
                                                11,
                                                "Bandit",
                                                "3:09"
                                      ],
                                      [
                                                12,
                                                "Syphilis",
                                                "2:12"
                                      ],
                                      [
                                                13,
                                                "Who Shot Cupid?",
                                                "3:34"
                                      ],
                                      [
                                                14,
                                                "Ring Ring (feat. Clever)",
                                                "2:52"
                                      ],
                                      [
                                                15,
                                                "Desire",
                                                "3:10"
                                      ],
                                      [
                                                16,
                                                "Out My Way",
                                                "2:37"
                                      ],
                                      [
                                                17,
                                                "The Bees Knees",
                                                "5:26"
                                      ],
                                      [
                                                18,
                                                "ON GOD (feat. Young Thug)",
                                                "4:10"
                                      ],
                                      [
                                                19,
                                                "10 Feet",
                                                "3:32"
                                      ],
                                      [
                                                20,
                                                "Won’t Let Go",
                                                "3:20"
                                      ],
                                      [
                                                21,
                                                "She’s The One",
                                                "3:09"
                                      ],
                                      [
                                                22,
                                                "Rider",
                                                "3:12"
                                      ],
                                      [
                                                23,
                                                "Make Believe",
                                                "2:22"
                                      ]
                            ]
                  },
                  {
                            "title": "Legends Never Die",
                            "year": 2020,
                            "cover": "JuiceWRLD_LND.jpg",
                            "rating": "5.0",
                            "story": "Первый посмертный альбом 2020 года с «Wishing Well», «Righteous» и «Come & Go».",
                            "tracks": [
                                      [
                                                1,
                                                "Anxiety (Intro)",
                                                "1:10"
                                      ],
                                      [
                                                2,
                                                "Conversations",
                                                "3:02"
                                      ],
                                      [
                                                3,
                                                "Titanic",
                                                "2:57"
                                      ],
                                      [
                                                4,
                                                "Bad Energy",
                                                "3:07"
                                      ],
                                      [
                                                5,
                                                "Righteous",
                                                "4:02"
                                      ],
                                      [
                                                6,
                                                "Blood on My Jeans",
                                                "2:35"
                                      ],
                                      [
                                                7,
                                                "Smile",
                                                "3:16"
                                      ],
                                      [
                                                8,
                                                "Tell Me U Luv Me",
                                                "3:00"
                                      ],
                                      [
                                                9,
                                                "Hate the Other Side",
                                                "2:40"
                                      ],
                                      [
                                                10,
                                                "Get Through It (Interlude)",
                                                "0:21"
                                      ],
                                      [
                                                11,
                                                "Life's a Mess",
                                                "3:22"
                                      ],
                                      [
                                                12,
                                                "Come & Go",
                                                "3:25"
                                      ],
                                      [
                                                13,
                                                "I Want It",
                                                "2:53"
                                      ],
                                      [
                                                14,
                                                "Fighting Demons",
                                                "3:21"
                                      ],
                                      [
                                                15,
                                                "Wishing Well",
                                                "3:15"
                                      ],
                                      [
                                                16,
                                                "Screw Juice",
                                                "2:59"
                                      ],
                                      [
                                                17,
                                                "Up Up and Away",
                                                "2:28"
                                      ],
                                      [
                                                18,
                                                "The Man, The Myth, The Legend (Interlude)",
                                                "2:17"
                                      ],
                                      [
                                                19,
                                                "Stay High",
                                                "2:49"
                                      ],
                                      [
                                                20,
                                                "Can't Die",
                                                "3:03"
                                      ],
                                      [
                                                21,
                                                "Man of the Year",
                                                "2:16"
                                      ],
                                      [
                                                22,
                                                "Juice WRLD Speaks from Heaven (Outro)",
                                                "0:31"
                                      ]
                            ]
                  },
                  {
                            "title": "Fighting Demons",
                            "year": 2021,
                            "cover": "JuiceWRLD_FD.jpg",
                            "rating": "4.8",
                            "story": "Откровенный посмертный альбом 2021 года, вышедший вместе с документальным фильмом HBO («Burn», «Already Dead»).",
                            "tracks": [
                                      [
                                                1,
                                                "Burn",
                                                "3:37"
                                      ],
                                      [
                                                2,
                                                "Already Dead",
                                                "3:51"
                                      ],
                                      [
                                                3,
                                                "Cigarettes",
                                                "3:48"
                                      ],
                                      [
                                                4,
                                                "You Wouldn't Understand",
                                                "2:51"
                                      ],
                                      [
                                                5,
                                                "Sometimes",
                                                "4:20"
                                      ],
                                      [
                                                6,
                                                "Wandered To LA",
                                                "3:09"
                                      ],
                                      [
                                                7,
                                                "Eminem Speaks",
                                                "2:13"
                                      ],
                                      [
                                                8,
                                                "Rockstar In His Prime",
                                                "3:01"
                                      ],
                                      [
                                                9,
                                                "Doom",
                                                "3:37"
                                      ],
                                      [
                                                10,
                                                "Go Hard 2.0",
                                                "3:35"
                                      ],
                                      [
                                                11,
                                                "Juice WRLD Speaks",
                                                "1:29"
                                      ],
                                      [
                                                12,
                                                "Not Enough",
                                                "2:52"
                                      ],
                                      [
                                                13,
                                                "Feline",
                                                "3:32"
                                      ],
                                      [
                                                14,
                                                "Relocate",
                                                "3:28"
                                      ],
                                      [
                                                15,
                                                "Juice WRLD Speaks 2",
                                                "3:11"
                                      ],
                                      [
                                                16,
                                                "Until The Plug Comes Back Around",
                                                "2:54"
                                      ],
                                      [
                                                17,
                                                "From My Window",
                                                "3:07"
                                      ],
                                      [
                                                18,
                                                "Girl Of My Dreams",
                                                "3:46"
                                      ],
                                      [
                                                19,
                                                "Feel Alone",
                                                "3:50"
                                      ],
                                      [
                                                20,
                                                "Go Hard",
                                                "2:15"
                                      ],
                                      [
                                                21,
                                                "My Life In A Nutshell",
                                                "3:10"
                                      ],
                                      [
                                                22,
                                                "Rich And Blind",
                                                "3:48"
                                      ],
                                      [
                                                23,
                                                "Legends",
                                                "3:12"
                                      ]
                            ]
                  },
                  {
                            "title": "The Party Never Ends",
                            "year": 2024,
                            "cover": "JuiceWRLD_TPNE.jpg",
                            "rating": "4.8",
                            "story": "Финальный посмертный студийный альбом 2024 года, объединивший любимые фанатами неизданные треки и новые коллаборации.",
                            "tracks": [
                                      [
                                                1,
                                                "The Party Never Ends",
                                                "2:20"
                                      ],
                                      [
                                                2,
                                                "Misfit",
                                                "2:39"
                                      ],
                                      [
                                                3,
                                                "AGATS2 (Insecure)",
                                                "3:19"
                                      ],
                                      [
                                                4,
                                                "Lace It",
                                                "3:38"
                                      ],
                                      [
                                                5,
                                                "Cuffed",
                                                "4:04"
                                      ],
                                      [
                                                6,
                                                "KTM Drip",
                                                "4:00"
                                      ],
                                      [
                                                7,
                                                "Love Letter",
                                                "2:40"
                                      ],
                                      [
                                                8,
                                                "Condone It",
                                                "3:00"
                                      ],
                                      [
                                                9,
                                                "Goodbye",
                                                "2:42"
                                      ],
                                      [
                                                10,
                                                "Party By Myself",
                                                "3:19"
                                      ],
                                      [
                                                11,
                                                "Adore You",
                                                "2:47"
                                      ],
                                      [
                                                12,
                                                "Celebrate",
                                                "3:00"
                                      ],
                                      [
                                                13,
                                                "Jeffrey",
                                                "2:55"
                                      ],
                                      [
                                                14,
                                                "Barbarian",
                                                "2:31"
                                      ],
                                      [
                                                15,
                                                "Best Friend",
                                                "2:36"
                                      ],
                                      [
                                                16,
                                                "Floor It",
                                                "3:12"
                                      ],
                                      [
                                                17,
                                                "Oxycodone",
                                                "2:41"
                                      ],
                                      [
                                                18,
                                                "Spend It",
                                                "3:00"
                                      ]
                            ]
                  }
        ];

        for (const alb of juiceAlbums) {
            const aRes = await db.runAsync(
                "INSERT INTO albums (artist_id, title, year, cover, rating, story) VALUES (?, ?, ?, ?, ?, ?)",
                [juiceId, alb.title, alb.year, alb.cover, alb.rating, alb.story]
            );
            for (const tr of alb.tracks) {
                await db.runAsync("INSERT INTO tracks (album_id, number, title, duration) VALUES (?, ?, ?, ?)", [aRes.lastID, tr[0], tr[1], tr[2]]);
            }
        }
        console.log("  ✔ Juice WRLD добавлен (5 альбомов)");

        // ==================== 10. Король и Шут ====================
        const kish = await db.runAsync(
            "INSERT INTO artists (name, genre, era, image, bio, years_active, country) VALUES (?, ?, ?, ?, ?, ?, ?)",
            ["Король и Шут", "rock", "legend", "KiSh.jpg",
             "«Король и Шут» — легендарная советская и российская хоррор-панк-группа из Санкт-Петербурга, основанная Михаилом Горшенёвым (Горшком) и Андреем Князевым (Князем). Прославилась сказочно-мистическими сюжетами и культовыми хитами «Лесник», «Кукла колдуна» и «Проклятый старый дом».",
             "1988-2014", "Россия"]
        );
        const kishId = kish.lastID;

        const kishAlbums = [
                  {
                            "title": "Камнем по голове",
                            "year": 1996,
                            "cover": "KiSh_KamnemPoGolove.jpg",
                            "rating": "4.9",
                            "story": "Первый официальный номерной альбом 1996 года с хитами «Дурак и молния», «Камнем по голове» и «Смельчак и ветер».",
                            "tracks": [
                                      [
                                                1,
                                                "Смельчак и ветер",
                                                "3:01"
                                      ],
                                      [
                                                2,
                                                "Проказник скоморох",
                                                "1:52"
                                      ],
                                      [
                                                3,
                                                "Верная жена",
                                                "2:37"
                                      ],
                                      [
                                                4,
                                                "Садовник",
                                                "3:42"
                                      ],
                                      [
                                                5,
                                                "Блуждают тени",
                                                "2:12"
                                      ],
                                      [
                                                6,
                                                "Внезапная голова",
                                                "2:25"
                                      ],
                                      [
                                                7,
                                                "Шар голубой",
                                                "1:15"
                                      ],
                                      [
                                                8,
                                                "Злодей и шапка",
                                                "2:16"
                                      ],
                                      [
                                                9,
                                                "От женщин кругом голова",
                                                "1:31"
                                      ],
                                      [
                                                10,
                                                "Рыбак",
                                                "1:17"
                                      ],
                                      [
                                                11,
                                                "Мотоцикл",
                                                "2:37"
                                      ],
                                      [
                                                12,
                                                "Холодное тело",
                                                "2:41"
                                      ],
                                      [
                                                13,
                                                "Дурак и молния",
                                                "1:54"
                                      ],
                                      [
                                                14,
                                                "Леший обиделся",
                                                "2:52"
                                      ],
                                      [
                                                15,
                                                "Два вора и монета",
                                                "2:16"
                                      ],
                                      [
                                                16,
                                                "Любовь и пропеллер",
                                                "2:55"
                                      ],
                                      [
                                                17,
                                                "Камнем по голове",
                                                "2:38"
                                      ],
                                      [
                                                18,
                                                "С тех пор как он ушел",
                                                "2:17"
                                      ],
                                      [
                                                19,
                                                "В доме суета",
                                                "2:30"
                                      ],
                                      [
                                                20,
                                                "Лесные разбойники",
                                                "3:55"
                                      ],
                                      [
                                                21,
                                                "Мария",
                                                "4:03"
                                      ]
                            ]
                  },
                  {
                            "title": "Будь как дома, Путник...",
                            "year": 1997,
                            "cover": "KiSh_BudKakDoma.jpg",
                            "rating": "5.0",
                            "story": "Культовый альбом 1997 года с визитной карточкой группы — песней «Лесник» и мрачными панк-сказками.",
                            "tracks": [
                                      [
                                                1,
                                                "Король и Шут",
                                                "2:41"
                                      ],
                                      [
                                                2,
                                                "Два друга и разбойники",
                                                "2:15"
                                      ],
                                      [
                                                3,
                                                "Сапоги мертвеца",
                                                "2:30"
                                      ],
                                      [
                                                4,
                                                "Охотник",
                                                "2:36"
                                      ],
                                      [
                                                5,
                                                "Паника в селе",
                                                "3:17"
                                      ],
                                      [
                                                6,
                                                "Истинный убийца",
                                                "2:02"
                                      ],
                                      [
                                                7,
                                                "Лесник",
                                                "3:12"
                                      ],
                                      [
                                                8,
                                                "Помоги мне!",
                                                "2:26"
                                      ],
                                      [
                                                9,
                                                "История о мертвой женщине",
                                                "3:43"
                                      ],
                                      [
                                                10,
                                                "Кукольный театр",
                                                "2:52"
                                      ],
                                      [
                                                11,
                                                "Валет и дама",
                                                "3:32"
                                      ],
                                      [
                                                12,
                                                "Веселые тролли",
                                                "3:32"
                                      ],
                                      [
                                                13,
                                                "Он не знает, что такое жить!",
                                                "2:17"
                                      ],
                                      [
                                                14,
                                                "Отец и маски",
                                                "3:04"
                                      ],
                                      [
                                                15,
                                                "Сказка про дракона",
                                                "2:54"
                                      ],
                                      [
                                                16,
                                                "Инструмент",
                                                "2:05"
                                      ],
                                      [
                                                17,
                                                "Собрание",
                                                "4:03"
                                      ]
                            ]
                  },
                  {
                            "title": "Акустический альбом",
                            "year": 1998,
                            "cover": "KiSh_Akusticheskiy.jpg",
                            "rating": "5.0",
                            "story": "Знаменитый «Акустический альбом» 1998 года с балладами «Кукла колдуна», «Прыгну со скалы» и «Наблюдатель».",
                            "tracks": [
                                      [
                                                1,
                                                "Кукла колдуна",
                                                "3:24"
                                      ],
                                      [
                                                2,
                                                "Наблюдатель",
                                                "4:44"
                                      ],
                                      [
                                                3,
                                                "Бедняжка",
                                                "4:10"
                                      ],
                                      [
                                                4,
                                                "Прыгну со скалы",
                                                "3:13"
                                      ],
                                      [
                                                5,
                                                "Девушка и Граф",
                                                "4:33"
                                      ],
                                      [
                                                6,
                                                "Песня мушкетеров",
                                                "3:48"
                                      ],
                                      [
                                                7,
                                                "Тяни!",
                                                "2:56"
                                      ],
                                      [
                                                8,
                                                "Утренний рассвет",
                                                "2:29"
                                      ],
                                      [
                                                9,
                                                "Сосиска",
                                                "2:13"
                                      ],
                                      [
                                                10,
                                                "Карапуз",
                                                "2:35"
                                      ],
                                      [
                                                11,
                                                "Спятил отец",
                                                "3:30"
                                      ],
                                      [
                                                12,
                                                "Ведьма и Осёл",
                                                "2:58"
                                      ],
                                      [
                                                13,
                                                "Екатирина",
                                                "2:13"
                                      ],
                                      [
                                                14,
                                                "Прерванная любовь, или Арбузная корка",
                                                "2:58"
                                      ],
                                      [
                                                15,
                                                "Мотоцикл",
                                                "2:10"
                                      ],
                                      [
                                                16,
                                                "Голые коки",
                                                "2:40"
                                      ],
                                      [
                                                17,
                                                "Забытые ботинки",
                                                "2:47"
                                      ],
                                      [
                                                18,
                                                "Ели мясо мужики (Bonus)",
                                                "2:14"
                                      ]
                            ]
                  },
                  {
                            "title": "Как в старой сказке",
                            "year": 2001,
                            "cover": "KiSh_KakVStaroySkazke.jpg",
                            "rating": "5.0",
                            "story": "Один из самых популярных альбомов группы (2001) с хитами «Проклятый старый дом», «Гимн Шута» и «Воспоминания о былой любви».",
                            "tracks": [
                                      [
                                                1,
                                                "Гимн шута",
                                                "5:00"
                                      ],
                                      [
                                                2,
                                                "Проклятый старый дом",
                                                "4:17"
                                      ],
                                      [
                                                3,
                                                "Тайна хозяйки старинных часов",
                                                "3:31"
                                      ],
                                      [
                                                4,
                                                "Кузьма и барин",
                                                "3:08"
                                      ],
                                      [
                                                5,
                                                "Пират",
                                                "3:55"
                                      ],
                                      [
                                                6,
                                                "Скотный двор",
                                                "2:22"
                                      ],
                                      [
                                                7,
                                                "Возвращение колдуна",
                                                "3:15"
                                      ],
                                      [
                                                8,
                                                "Зловещий кузен",
                                                "3:11"
                                      ],
                                      [
                                                9,
                                                "Ответ - Лютая месть!",
                                                "3:47"
                                      ],
                                      [
                                                10,
                                                "Рогатый",
                                                "3:15"
                                      ],
                                      [
                                                11,
                                                "Двухголовый отпрыск",
                                                "1:52"
                                      ],
                                      [
                                                12,
                                                "Два монаха в одну ночь",
                                                "2:01"
                                      ],
                                      [
                                                13,
                                                "Кто это все придумал",
                                                "2:57"
                                      ],
                                      [
                                                14,
                                                "Пивной череп",
                                                "3:00"
                                      ],
                                      [
                                                15,
                                                "Парень и леший",
                                                "4:10"
                                      ],
                                      [
                                                16,
                                                "Похороны панка",
                                                "2:19"
                                      ],
                                      [
                                                17,
                                                "Воспоминания о былой любви",
                                                "4:56"
                                      ]
                            ]
                  },
                  {
                            "title": "Жаль, нет ружья",
                            "year": 2002,
                            "cover": "KiSh_ZhalNetRuzhya.jpg",
                            "rating": "4.9",
                            "story": "Мощный альбом 2002 года с композициями «Мёртвый анархист», «Медведь» и «Волосокрад».",
                            "tracks": [
                                      [
                                                1,
                                                "Волосокрад",
                                                "4:27"
                                      ],
                                      [
                                                2,
                                                "Мёртвый Анархист",
                                                "4:08"
                                      ],
                                      [
                                                3,
                                                "Смешной Совет",
                                                "4:06"
                                      ],
                                      [
                                                4,
                                                "Некромант",
                                                "2:44"
                                      ],
                                      [
                                                5,
                                                "Защитник Свиней",
                                                "2:45"
                                      ],
                                      [
                                                6,
                                                "Генрих и Смерть",
                                                "2:25"
                                      ],
                                      [
                                                7,
                                                "Жаль, нет Ружья!",
                                                "3:40"
                                      ],
                                      [
                                                8,
                                                "Представляю Я",
                                                "2:10"
                                      ],
                                      [
                                                9,
                                                "Мой Характер",
                                                "3:51"
                                      ],
                                      [
                                                10,
                                                "Песенка пьяного деда",
                                                "2:05"
                                      ],
                                      [
                                                11,
                                                "Водяной",
                                                "2:10"
                                      ],
                                      [
                                                12,
                                                "Вдова и Горбун",
                                                "3:11"
                                      ],
                                      [
                                                13,
                                                "Вино хоббитов",
                                                "4:33"
                                      ],
                                      [
                                                14,
                                                "Разборки из-за Баб",
                                                "3:44"
                                      ],
                                      [
                                                15,
                                                "Утопленник",
                                                "4:04"
                                      ],
                                      [
                                                16,
                                                "Медведь",
                                                "3:31"
                                      ],
                                      [
                                                17,
                                                "Пьянка",
                                                "2:13"
                                      ]
                            ]
                  },
                  {
                            "title": "Продавец кошмаров",
                            "year": 2006,
                            "cover": "KiSh_ProdavecKoshmarov.jpg",
                            "rating": "4.9",
                            "story": "Атмосферный готический панк-альбом 2006 года с хитами «Марионетки», «Ром» и «Отражение».",
                            "tracks": [
                                      [
                                                1,
                                                "Марионетки",
                                                "3:36"
                                      ],
                                      [
                                                2,
                                                "Маска",
                                                "4:44"
                                      ],
                                      [
                                                3,
                                                "Ром",
                                                "2:41"
                                      ],
                                      [
                                                4,
                                                "Гробовщик",
                                                "3:55"
                                      ],
                                      [
                                                5,
                                                "Дочка вурдалака",
                                                "4:08"
                                      ],
                                      [
                                                6,
                                                "Свой среди чужих",
                                                "4:09"
                                      ],
                                      [
                                                7,
                                                "Отражение",
                                                "5:33"
                                      ],
                                      [
                                                8,
                                                "Та, что смотрит из пруда",
                                                "3:11"
                                      ],
                                      [
                                                9,
                                                "В гостях у соседа",
                                                "3:47"
                                      ],
                                      [
                                                10,
                                                "Хозяин таверны",
                                                "2:58"
                                      ],
                                      [
                                                11,
                                                "Писатель Гудвин",
                                                "3:05"
                                      ],
                                      [
                                                12,
                                                "Джокер",
                                                "3:16"
                                      ],
                                      [
                                                13,
                                                "Пляски на могиле",
                                                "3:32"
                                      ],
                                      [
                                                14,
                                                "Матёрый волк",
                                                "2:15"
                                      ],
                                      [
                                                15,
                                                "Продавец кошмаров",
                                                "3:36"
                                      ],
                                      [
                                                16,
                                                "Город мертвецов / Красавец-мерзавец",
                                                "6:34"
                                      ]
                            ]
                  }
        ];

        for (const alb of kishAlbums) {
            const aRes = await db.runAsync(
                "INSERT INTO albums (artist_id, title, year, cover, rating, story) VALUES (?, ?, ?, ?, ?, ?)",
                [kishId, alb.title, alb.year, alb.cover, alb.rating, alb.story]
            );
            for (const tr of alb.tracks) {
                await db.runAsync("INSERT INTO tracks (album_id, number, title, duration) VALUES (?, ?, ?, ?)", [aRes.lastID, tr[0], tr[1], tr[2]]);
            }
        }
        console.log("  ✔ Король и Шут добавлен (6 альбомов)");

        // ==================== 11. PHARAOH ====================
        const pharaohRes = await db.runAsync(
            "INSERT INTO artists (name, genre, era, image, bio, years_active, country) VALUES (?, ?, ?, ?, ?, ?, ?)",
            [
                "PHARAOH",
                "rap",
                "modern",
                "Pharaoh.jpg",
                "Российский рэпер и основатель объединения Dead Dynasty (Глеб Голубин), один из главных архитекторов русскоязычного клауд-рэпа и тёмного альтернативного хип-хопа.",
                "2014-настоящее время",
                "Россия"
            ]
        );
        const pharaohId = pharaohRes.lastID;

        const pharaohAlbums = [
                  {
                            "title": "PHOSPHOR",
                            "year": 2016,
                            "cover": "Pharaoh_Phosphor.jpg",
                            "rating": "4.9",
                            "story": "Культовый мрачный микстейп 2016 года, ставший визитной карточкой русского клауд-рэпа.",
                            "tracks": [
                                      [
                                                1,
                                                "Сфагнум",
                                                "1:19"
                                      ],
                                      [
                                                2,
                                                "Надеюсь у тебя нет аллергии на клубнику",
                                                "2:15"
                                      ],
                                      [
                                                3,
                                                "Разложение",
                                                "2:25"
                                      ],
                                      [
                                                4,
                                                "Выродок",
                                                "2:33"
                                      ],
                                      [
                                                5,
                                                "Я помню, как мы сожгли письма у канала",
                                                "2:17"
                                      ],
                                      [
                                                6,
                                                "Мой мрак",
                                                "3:55"
                                      ],
                                      [
                                                7,
                                                "Псы всегда попадают в рай",
                                                "3:03"
                                      ],
                                      [
                                                8,
                                                "Фосфор",
                                                "2:38"
                                      ],
                                      [
                                                9,
                                                "Конечно оригинал, заказывал из штатов",
                                                "2:29"
                                      ],
                                      [
                                                10,
                                                "Вальс",
                                                "3:27"
                                      ],
                                      [
                                                11,
                                                "Мотая на кисть",
                                                "2:58"
                                      ],
                                      [
                                                12,
                                                "Вспоминая о светлом",
                                                "2:39"
                                      ],
                                      [
                                                13,
                                                "Морион",
                                                "2:26"
                                      ],
                                      [
                                                14,
                                                "Давай останемся дома",
                                                "2:39"
                                      ],
                                      [
                                                15,
                                                "Ты, на луне, забери меня нах_й отсюда",
                                                "2:13"
                                      ],
                                      [
                                                16,
                                                "Позволив молодости жить",
                                                "2:44"
                                      ],
                                      [
                                                17,
                                                "Клюква",
                                                "3:37"
                                      ],
                                      [
                                                18,
                                                "Зачем ты это слушаешь, выключи",
                                                "2:02"
                                      ],
                                      [
                                                19,
                                                "ММ (Bonus Track)",
                                                "2:11"
                                      ]
                            ]
                  },
                  {
                            "title": "Pink Phloyd",
                            "year": 2017,
                            "cover": "Pharaoh_PinkPhloyd.jpg",
                            "rating": "5.0",
                            "story": "Знаковый релиз 2017 года с главными хитами «Дико, например», «Порнозвезда» и «Школа».",
                            "tracks": [
                                      [
                                                1,
                                                "Pink Phloyd",
                                                "3:13"
                                      ],
                                      [
                                                2,
                                                "Проблемы",
                                                "4:14"
                                      ],
                                      [
                                                3,
                                                "Дико, например",
                                                "2:48"
                                      ],
                                      [
                                                4,
                                                "Школа",
                                                "3:17"
                                      ],
                                      [
                                                5,
                                                "Твоё место",
                                                "2:42"
                                      ],
                                      [
                                                6,
                                                "Реквием по эго (Interlude)",
                                                "2:07"
                                      ],
                                      [
                                                7,
                                                "Лаллипап",
                                                "2:42"
                                      ],
                                      [
                                                8,
                                                "Louis Vuitton Kiss",
                                                "4:18"
                                      ],
                                      [
                                                9,
                                                "Одним целым",
                                                "2:45"
                                      ],
                                      [
                                                10,
                                                "Много дел",
                                                "2:44"
                                      ],
                                      [
                                                11,
                                                "Спроси моих друзей",
                                                "2:46"
                                      ],
                                      [
                                                12,
                                                "Мелисса / Моя сука",
                                                "3:04"
                                      ],
                                      [
                                                13,
                                                "Без меня",
                                                "4:03"
                                      ],
                                      [
                                                14,
                                                "Одинокая звезда",
                                                "3:14"
                                      ],
                                      [
                                                15,
                                                "Порнозвезда (Remix) (Bonus Track)",
                                                "4:24"
                                      ]
                            ]
                  },
                  {
                            "title": "PHUNERAL",
                            "year": 2018,
                            "cover": "Pharaoh_Phuneral.jpg",
                            "rating": "4.8",
                            "story": "Тёмный атмосферный релиз 2018 года с «Одним» и «Лаллипап», развивший фирменную эстетику Dead Dynasty.",
                            "tracks": [
                                      [
                                                1,
                                                "Дефект",
                                                "2:32"
                                      ],
                                      [
                                                2,
                                                "Смарт",
                                                "2:27"
                                      ],
                                      [
                                                3,
                                                "10:0 фристайл",
                                                "2:43"
                                      ],
                                      [
                                                4,
                                                "Флешгроб",
                                                "1:30"
                                      ],
                                      [
                                                5,
                                                "Откровение успешного человека",
                                                "2:36"
                                      ],
                                      [
                                                6,
                                                "Омертвение",
                                                "2:25"
                                      ],
                                      [
                                                7,
                                                "Солярис",
                                                "3:02"
                                      ],
                                      [
                                                8,
                                                "Мой кайф",
                                                "2:41"
                                      ],
                                      [
                                                9,
                                                "Последний трек на стене",
                                                "2:51"
                                      ],
                                      [
                                                10,
                                                "Шипучка",
                                                "3:00"
                                      ],
                                      [
                                                11,
                                                "1996",
                                                "2:40"
                                      ],
                                      [
                                                12,
                                                "RAW 2",
                                                "3:07"
                                      ],
                                      [
                                                13,
                                                "Пэрис Хилтон хоум видео",
                                                "2:55"
                                      ],
                                      [
                                                14,
                                                "Лантана",
                                                "1:58"
                                      ],
                                      [
                                                15,
                                                "Пломбир (Bonus)",
                                                "2:43"
                                      ]
                            ]
                  },
                  {
                            "title": "Правило",
                            "year": 2020,
                            "cover": "Pharaoh_Pravilo.jpg",
                            "rating": "4.8",
                            "story": "Экспериментальный альбом 2020 года с электроникой, пост-панком и более личными текстами.",
                            "tracks": [
                                      [
                                                1,
                                                "Ночь пятницы",
                                                "3:14"
                                      ],
                                      [
                                                2,
                                                "Без ключа",
                                                "2:39"
                                      ],
                                      [
                                                3,
                                                "Не хочу",
                                                "3:08"
                                      ],
                                      [
                                                4,
                                                "Тост",
                                                "2:29"
                                      ],
                                      [
                                                5,
                                                "AMG",
                                                "2:51"
                                      ],
                                      [
                                                6,
                                                "То, чего нет",
                                                "3:24"
                                      ],
                                      [
                                                7,
                                                "Баллада",
                                                "2:29"
                                      ],
                                      [
                                                8,
                                                "За решёткой",
                                                "2:41"
                                      ],
                                      [
                                                9,
                                                "Лоулайф",
                                                "2:42"
                                      ],
                                      [
                                                10,
                                                "Призрак",
                                                "2:49"
                                      ],
                                      [
                                                11,
                                                "Чувствую",
                                                "2:48"
                                      ],
                                      [
                                                12,
                                                "Семейные узы",
                                                "2:13"
                                      ],
                                      [
                                                13,
                                                "Из-за тебя",
                                                "3:18"
                                      ]
                            ]
                  },
                  {
                            "title": "Million Dollar Depression",
                            "year": 2021,
                            "cover": "Pharaoh_MDD.jpg",
                            "rating": "4.9",
                            "story": "Гитарно-гранжевый альбом 2021 года с мощной рок-энергетикой и хитом «Эми».",
                            "tracks": [
                                      [
                                                1,
                                                "Перед Смертью Все Равны",
                                                "2:04"
                                      ],
                                      [
                                                2,
                                                "Печаль Cо Знаком 8",
                                                "2:52"
                                      ],
                                      [
                                                3,
                                                "Всему Свое Время",
                                                "2:44"
                                      ],
                                      [
                                                4,
                                                "Нет Сердца",
                                                "3:06"
                                      ],
                                      [
                                                5,
                                                "Никогда Опять",
                                                "3:14"
                                      ],
                                      [
                                                6,
                                                "Эми",
                                                "3:25"
                                      ],
                                      [
                                                7,
                                                "Route 333 OST",
                                                "2:30"
                                      ],
                                      [
                                                8,
                                                "Судный День",
                                                "2:43"
                                      ],
                                      [
                                                9,
                                                "1 из Легенд",
                                                "2:47"
                                      ],
                                      [
                                                10,
                                                "The Real Unplugged (Acceptance of Darkness)",
                                                "1:39"
                                      ],
                                      [
                                                11,
                                                "Silence !",
                                                "2:42"
                                      ],
                                      [
                                                12,
                                                "ДНМП",
                                                "2:42"
                                      ],
                                      [
                                                13,
                                                "Рискк",
                                                "3:03"
                                      ],
                                      [
                                                14,
                                                "Ода Сочиненная Изнанкой",
                                                "1:16"
                                      ],
                                      [
                                                15,
                                                "Во Имя Тьмы",
                                                "2:57"
                                      ]
                            ]
                  },
                  {
                            "title": "PHILARMONIA",
                            "year": 2022,
                            "cover": "Pharaoh_Philarmonia.jpg",
                            "rating": "4.9",
                            "story": "Атмосферный альбом 2022 года с «Сонатой ей», объединивший классический стиль PHARAOH и зрелый продакшн.",
                            "tracks": [
                                      [
                                                1,
                                                "Может Расскажешь, Что Ты Чувствуешь (Главные Ворота)",
                                                "2:26"
                                      ],
                                      [
                                                2,
                                                "Соната Ей",
                                                "2:16"
                                      ],
                                      [
                                                3,
                                                "Идиот",
                                                "3:10"
                                      ],
                                      [
                                                4,
                                                "Драгоценный Металл",
                                                "3:50"
                                      ],
                                      [
                                                5,
                                                "Белые Нити (Незабываема)",
                                                "3:09"
                                      ],
                                      [
                                                6,
                                                "Колыбель На Судный День",
                                                "2:49"
                                      ],
                                      [
                                                7,
                                                "Океан Бассейн Вид",
                                                "2:19"
                                      ],
                                      [
                                                8,
                                                "Я Смотрел Как Ты Танцуешь",
                                                "3:35"
                                      ],
                                      [
                                                9,
                                                "Я Потратил Ночь На Поиск",
                                                "2:39"
                                      ],
                                      [
                                                10,
                                                "Кто-Нибудь Знает, О Чем Эта Песня?",
                                                "2:30"
                                      ],
                                      [
                                                11,
                                                "Вечеринка В Холмах",
                                                "2:09"
                                      ],
                                      [
                                                12,
                                                "Такими, Как Сейчас (Время Гасить Свечи)",
                                                "2:26"
                                      ],
                                      [
                                                13,
                                                "Незабываема (Hamovniki House Mafia Remix)",
                                                "3:12"
                                      ]
                            ]
                  }
        ];

        for (const alb of pharaohAlbums) {
            const aRes = await db.runAsync(
                "INSERT INTO albums (artist_id, title, year, cover, rating, story) VALUES (?, ?, ?, ?, ?, ?)",
                [pharaohId, alb.title, alb.year, alb.cover, alb.rating, alb.story]
            );
            for (const tr of alb.tracks) {
                await db.runAsync("INSERT INTO tracks (album_id, number, title, duration) VALUES (?, ?, ?, ?)", [aRes.lastID, tr[0], tr[1], tr[2]]);
            }
        }
        console.log("  ✔ PHARAOH добавлен (6 альбомов)");

        // ==================== 12. Нервы ====================
        const nervy = await db.runAsync(
            "INSERT INTO artists (name, genre, era, image, bio, years_active, country) VALUES (?, ?, ?, ?, ?, ?, ?)",
            ["Нервы", "rock", "modern", "Nervy.jpg",
             "«Нервы» — популярная рок-группа, основанная Евгением Мильковским в 2010 году. Известна искренней лирикой, живым гитарным звучанием и хитами «Кофе — мой друг», «Батареи», «Слишком влюблён».",
             "2010-настоящее время", "Украина"]
        );
        const nervyId = nervy.lastID;

        const nervyAlbums = [
                  {
                            "title": "Всё Что Вокруг",
                            "year": 2012,
                            "cover": "Nervy_VseChtoVokrug.jpg",
                            "rating": "4.9",
                            "story": "Дебютный студийный альбом группы «Нервы» 2012 года с главными хитами «Кофе — мой друг», «Вороны», «Глупая» и «Батареи».",
                            "tracks": [
                                      [
                                                1,
                                                "Нервы",
                                                "2:39"
                                      ],
                                      [
                                                2,
                                                "Бей моё сердце",
                                                "2:57"
                                      ],
                                      [
                                                3,
                                                "А А А",
                                                "3:44"
                                      ],
                                      [
                                                4,
                                                "Батареи",
                                                "3:13"
                                      ],
                                      [
                                                5,
                                                "Слишком влюблён",
                                                "3:21"
                                      ],
                                      [
                                                6,
                                                "Курим",
                                                "3:54"
                                      ],
                                      [
                                                7,
                                                "Волшебная",
                                                "3:27"
                                      ],
                                      [
                                                8,
                                                "Будем друзьями",
                                                "3:26"
                                      ],
                                      [
                                                9,
                                                "Глупая",
                                                "3:33"
                                      ],
                                      [
                                                10,
                                                "Аватар",
                                                "4:52"
                                      ],
                                      [
                                                11,
                                                "Будет легче",
                                                "4:22"
                                      ],
                                      [
                                                12,
                                                "Вклочья",
                                                "3:02"
                                      ],
                                      [
                                                13,
                                                "Я её люблю",
                                                "3:19"
                                      ],
                                      [
                                                14,
                                                "Кофе мой друг",
                                                "3:08"
                                      ],
                                      [
                                                15,
                                                "Муза",
                                                "2:53"
                                      ],
                                      [
                                                16,
                                                "Её имя",
                                                "4:01"
                                      ],
                                      [
                                                17,
                                                "My Lady",
                                                "3:39"
                                      ],
                                      [
                                                18,
                                                "Нечего терять",
                                                "4:01"
                                      ]
                            ]
                  },
                  {
                            "title": "Я живой",
                            "year": 2013,
                            "cover": "Nervy_YaZhivoy.jpg",
                            "rating": "4.8",
                            "story": "Второй студийный альбом 2013 года, закрепивший успех группы на альтернативной рок-сцене.",
                            "tracks": [
                                      [
                                                1,
                                                "Критика",
                                                "4:08"
                                      ],
                                      [
                                                2,
                                                "Безысходность",
                                                "2:59"
                                      ],
                                      [
                                                3,
                                                "Турники",
                                                "3:30"
                                      ],
                                      [
                                                4,
                                                "Sk8",
                                                "3:44"
                                      ],
                                      [
                                                5,
                                                "Нарушим",
                                                "4:30"
                                      ],
                                      [
                                                6,
                                                "Качай",
                                                "3:33"
                                      ],
                                      [
                                                7,
                                                "Понт",
                                                "1:56"
                                      ],
                                      [
                                                8,
                                                "Самая обычная",
                                                "3:30"
                                      ],
                                      [
                                                9,
                                                "Не интересно",
                                                "2:22"
                                      ],
                                      [
                                                10,
                                                "Не доводи меня",
                                                "3:47"
                                      ],
                                      [
                                                11,
                                                "Перегорели",
                                                "5:45"
                                      ],
                                      [
                                                12,
                                                "Зая",
                                                "3:40"
                                      ],
                                      [
                                                13,
                                                "Люди и центы",
                                                "4:01"
                                      ],
                                      [
                                                14,
                                                "Мне нужно верить",
                                                "4:39"
                                      ],
                                      [
                                                15,
                                                "Знай свою правду",
                                                "3:11"
                                      ],
                                      [
                                                16,
                                                "Потеряны навсегда",
                                                "3:45"
                                      ],
                                      [
                                                17,
                                                "Я живой",
                                                "2:55"
                                      ],
                                      [
                                                18,
                                                "Пирс",
                                                "5:06"
                                      ],
                                      [
                                                19,
                                                "Если в тебе нет обид",
                                                "3:45"
                                      ],
                                      [
                                                20,
                                                "Вороны",
                                                "4:00"
                                      ],
                                      [
                                                21,
                                                "Ангелы",
                                                "4:52"
                                      ]
                            ]
                  },
                  {
                            "title": "Третье дыхание",
                            "year": 2015,
                            "cover": "Nervy_TretieDyhanie.jpg",
                            "rating": "4.8",
                            "story": "Третий альбом 2015 года с более плотным гитарным звучанием и обновлённым составом.",
                            "tracks": [
                                      [
                                                1,
                                                "Я здесь!",
                                                "2:34"
                                      ],
                                      [
                                                2,
                                                "ЗТНБ",
                                                "2:41"
                                      ],
                                      [
                                                3,
                                                "На Луну",
                                                "3:21"
                                      ],
                                      [
                                                4,
                                                "Мы – Мир!",
                                                "3:30"
                                      ],
                                      [
                                                5,
                                                "Не каждый",
                                                "2:59"
                                      ],
                                      [
                                                6,
                                                "Друзья",
                                                "3:46"
                                      ],
                                      [
                                                7,
                                                "Счастье",
                                                "3:16"
                                      ],
                                      [
                                                8,
                                                "Трамвай",
                                                "3:32"
                                      ],
                                      [
                                                9,
                                                "Тем, кто не умеет любить (feat. Птица)",
                                                "3:17"
                                      ],
                                      [
                                                10,
                                                "Нет Святых",
                                                "3:54"
                                      ],
                                      [
                                                11,
                                                "Ты права",
                                                "4:07"
                                      ],
                                      [
                                                12,
                                                "В темноте",
                                                "4:25"
                                      ],
                                      [
                                                13,
                                                "Не враги",
                                                "5:36"
                                      ]
                            ]
                  },
                  {
                            "title": "Слэм и депрессия",
                            "year": 2019,
                            "cover": "Nervy_SlamIDepressiya.jpg",
                            "rating": "4.9",
                            "story": "Шестой студийный альбом 2019 года — один из самых энергичных и популярных релизов группы.",
                            "tracks": [
                                      [
                                                1,
                                                "Зажигалки",
                                                "2:59"
                                      ],
                                      [
                                                2,
                                                "Будь осторожен",
                                                "4:02"
                                      ],
                                      [
                                                3,
                                                "Еле бьется",
                                                "3:09"
                                      ],
                                      [
                                                4,
                                                "Укачу",
                                                "2:19"
                                      ],
                                      [
                                                5,
                                                "Не смотри назад",
                                                "3:27"
                                      ],
                                      [
                                                6,
                                                "Так как надо",
                                                "3:50"
                                      ],
                                      [
                                                7,
                                                "Магнитные бури",
                                                "4:28"
                                      ],
                                      [
                                                8,
                                                "Спи спокойно",
                                                "3:26"
                                      ],
                                      [
                                                9,
                                                "Слушать сердце",
                                                "2:18"
                                      ],
                                      [
                                                10,
                                                "Кому ты звонишь",
                                                "3:22"
                                      ],
                                      [
                                                11,
                                                "Боль осталась",
                                                "3:35"
                                      ]
                            ]
                  },
                  {
                            "title": "7",
                            "year": 2021,
                            "cover": "Nervy_7.jpg",
                            "rating": "4.9",
                            "story": "Масштабный седьмой альбом 2021 года из 21 трека, объединивший лирику и драйвовый альтернативный рок.",
                            "tracks": [
                                      [
                                                1,
                                                "На вынос",
                                                "3:34"
                                      ],
                                      [
                                                2,
                                                "Камень",
                                                "2:05"
                                      ],
                                      [
                                                3,
                                                "Твоим морем",
                                                "3:22"
                                      ],
                                      [
                                                4,
                                                "Сбитые кулаки",
                                                "2:23"
                                      ],
                                      [
                                                5,
                                                "Мои демоны",
                                                "3:02"
                                      ],
                                      [
                                                6,
                                                "Потери",
                                                "2:57"
                                      ],
                                      [
                                                7,
                                                "Мой друг",
                                                "3:27"
                                      ],
                                      [
                                                8,
                                                "Никого не ищу",
                                                "2:03"
                                      ],
                                      [
                                                9,
                                                "Не стреляй",
                                                "3:31"
                                      ],
                                      [
                                                10,
                                                "Бедность",
                                                "3:46"
                                      ],
                                      [
                                                11,
                                                "Свадьба",
                                                "2:50"
                                      ],
                                      [
                                                12,
                                                "Зацепило",
                                                "3:57"
                                      ],
                                      [
                                                13,
                                                "Очень грустно",
                                                "3:21"
                                      ],
                                      [
                                                14,
                                                "Я собираюсь в путь",
                                                "2:35"
                                      ],
                                      [
                                                15,
                                                "Вспоминаю",
                                                "2:25"
                                      ],
                                      [
                                                16,
                                                "Красная карточка",
                                                "2:39"
                                      ],
                                      [
                                                17,
                                                "Грань",
                                                "3:33"
                                      ],
                                      [
                                                18,
                                                "Отрицательный герой",
                                                "3:00"
                                      ],
                                      [
                                                19,
                                                "Н***я тебе я",
                                                "3:57"
                                      ],
                                      [
                                                20,
                                                "Игры больших",
                                                "4:12"
                                      ],
                                      [
                                                21,
                                                "Так как раньше",
                                                "4:33"
                                      ]
                            ]
                  }
        ];

        for (const alb of nervyAlbums) {
            const aRes = await db.runAsync(
                "INSERT INTO albums (artist_id, title, year, cover, rating, story) VALUES (?, ?, ?, ?, ?, ?)",
                [nervyId, alb.title, alb.year, alb.cover, alb.rating, alb.story]
            );
            for (const tr of alb.tracks) {
                await db.runAsync("INSERT INTO tracks (album_id, number, title, duration) VALUES (?, ?, ?, ?)", [aRes.lastID, tr[0], tr[1], tr[2]]);
            }
        }
        console.log("  ✔ Нервы добавлен (5 альбомов)");

        // ==================== 13. FRIENDLY THUG 52 NGG ====================
        const thug = await db.runAsync(
            "INSERT INTO artists (name, genre, era, image, bio, years_active, country) VALUES (?, ?, ?, ?, ?, ?, ?)",
            ["FRIENDLY THUG 52 NGG", "rap", "modern", "THUG.jpeg",
             "Friendly Thug 52 (настоящее имя — Александр Романов) — петербургский рэп-исполнитель, известный своим андеграундным стилем, сочетающим джи-фанк и трэп.",
             "2017-настоящее время", "Россия"]
        );
        const thugId = thug.lastID;

        const thugAlbums = [
            {
                title: "Cruiser Aurora", year: 2022, cover: "Aurora.jpg", rating: "5.0",
                story: "Cruiser Aurora — культовый микстейп 2022 года.",
                tracks: [
                    [1, "Two Thousand Nineteen", "1:46"], [2, "Heart On The Corner", "2:23"],
                    [3, "Calmer", "1:56"], [4, "Total Control", "2:41"],
                    [5, "Local Club Star", "1:48"], [6, "Loyalty Above Money", "1:27"],
                    [7, "Victor", "2:11"], [8, "Cruiser Aurora", "3:21"],
                    [9, "Earth Walker 100", "3:02"]
                ]
            },
            {
                title: "Cristoforo Colombo", year: 2023, cover: "Colombo.jpg", rating: "5.0",
                story: "Cristoforo Colombo — релиз 2023 года, открывший новые горизонты в творчестве артиста.",
                tracks: [
                    [1, "Intro", "1:27"], [2, "No Gletcher Gang", "2:19"], [3, "No Rats This Time", "2:40"],
                    [4, "Legit Check", "2:38"], [5, "Corner Close Day", "2:34"],
                    [6, "All My Members Are CEO", "1:39"], [7, "na Circus", "3:11"],
                    [8, "Lost Angeles", "1:55"], [9, "Back To Back", "2:52"],
                    [10, "Sold Out", "2:34"], [11, "Sladki Snov Rapper 2", "2:15"],
                    [12, "October", "1:48"], [13, "After Paper Flow", "2:08"],
                    [14, "Cristoforo Colombo", "1:35"]
                ]
            },
            {
                title: "Graf Monte-Cristo / Most Valuable Pirate", year: 2025, cover: "GMCMVP.png", rating: "5.0",
                story: "GMC / MVP — масштабный релиз 2025 года с мрачной атмосферой.",
                tracks: [
                    [1, "Maestro", "2:30"], [2, "No Gletcher Gang 2", "1:57"], [3, "AIST", "2:13"],
                    [4, "OCG", "2:21"], [5, "After Kilian Flow", "1:52"], [6, "Graf Monte-Cristo", "2:31"],
                    [7, "Sorry Mama Ama Still Sniper", "1:59"], [8, "Not My Type", "2:18"],
                    [9, "Most Valuable Pirate", "1:49"], [10, "No Coco Senior Please", "1:44"],
                    [11, "Non Grata", "2:10"], [12, "Record Me / 4 Humble", "2:28"],
                    [13, "Berliner", "1:51"], [14, "Skyscraper", "2:40"], [15, "2021", "2:08"],
                    [16, "Eclipse", "1:49"], [17, "Junkie Kis2 3", "2:35"],
                    [18, "From Day One / Miss You Again", "2:02"], [19, "Tom Sorry", "1:35"],
                    [20, "Arrivederci 2", "2:02"]
                ]
            }
        ];

        for (const alb of thugAlbums) {
            const aRes = await db.runAsync(
                "INSERT INTO albums (artist_id, title, year, cover, rating, story) VALUES (?, ?, ?, ?, ?, ?)",
                [thugId, alb.title, alb.year, alb.cover, alb.rating, alb.story]
            );
            for (const tr of alb.tracks) {
                await db.runAsync("INSERT INTO tracks (album_id, number, title, duration) VALUES (?, ?, ?, ?)", [aRes.lastID, tr[0], tr[1], tr[2]]);
            }
        }
        console.log("  ✔ FRIENDLY THUG 52 NGG добавлен (3 альбома)");

        // ==================== 14. Наутилус Помпилиус ====================
        const nautilus = await db.runAsync(
            "INSERT INTO artists (name, genre, era, image, bio, years_active, country) VALUES (?, ?, ?, ?, ?, ?, ?)",
            ["Наутилус Помпилиус", "rock", "legend", "Nautilus.jpg",
             "«Наутилус Помпилиус» (Nautilus Pompilius) — легендарная советская и российская рок-группа из Свердловска во главе с Вячеславом Бутусовым. Авторы культовых альбомов «Разлука», «Князь тишины», «Титаник» и «Крылья».",
             "1982-1997", "Россия"]
        );
        const nautilusId = nautilus.lastID;

        const nautilusAlbums = [
                  {
                            "title": "Разлука",
                            "year": 1986,
                            "cover": "Nautilus_Razluka.jpg",
                            "rating": "5.0",
                            "story": "Культовый альбом 1986 года, принёсший «Наутилусу» всесоюзную славу благодаря песням «Скованные одной цепью» и «Шар цвета хаки».",
                            "tracks": [
                                      [
                                                1,
                                                "Эта музыка будет вечной",
                                                "4:39"
                                      ],
                                      [
                                                2,
                                                "Казанова",
                                                "4:21"
                                      ],
                                      [
                                                3,
                                                "Праздник общей беды",
                                                "2:47"
                                      ],
                                      [
                                                4,
                                                "Взгляд с экрана (Ален Делон)",
                                                "4:31"
                                      ],
                                      [
                                                5,
                                                "Хлоп-хлоп",
                                                "4:04"
                                      ],
                                      [
                                                6,
                                                "Шар цвета хаки",
                                                "2:58"
                                      ],
                                      [
                                                7,
                                                "Наша семья",
                                                "3:18"
                                      ],
                                      [
                                                8,
                                                "Рвать ткань",
                                                "3:25"
                                      ],
                                      [
                                                9,
                                                "Всего лишь быть",
                                                "4:41"
                                      ],
                                      [
                                                10,
                                                "Скованные одной цепью",
                                                "3:52"
                                      ]
                            ]
                  },
                  {
                            "title": "Князь тишины",
                            "year": 1989,
                            "cover": "Nautilus_KnyazTishiny.jpg",
                            "rating": "5.0",
                            "story": "Знаковый студийный альбом 1989 года с песнями «Я хочу быть с тобой», «Казанова» и «Последнее письмо».",
                            "tracks": [
                                      [
                                                1,
                                                "Скованные одной цепью",
                                                "4:18"
                                      ],
                                      [
                                                2,
                                                "Князь тишины",
                                                "3:34"
                                      ],
                                      [
                                                3,
                                                "Взгляд с экрана (Ален Делон)",
                                                "4:27"
                                      ],
                                      [
                                                4,
                                                "Стриптиз",
                                                "4:48"
                                      ],
                                      [
                                                5,
                                                "Доктор твоего тела",
                                                "4:35"
                                      ],
                                      [
                                                6,
                                                "Я хочу быть с тобой",
                                                "4:20"
                                      ],
                                      [
                                                7,
                                                "Казанова",
                                                "4:04"
                                      ],
                                      [
                                                8,
                                                "Шар цвета хаки",
                                                "2:40"
                                      ],
                                      [
                                                9,
                                                "Последнее письмо (Гудбай Америка)",
                                                "3:39"
                                      ]
                            ]
                  },
                  {
                            "title": "Чужая земля",
                            "year": 1992,
                            "cover": "Nautilus_ChuzhayaZemlya.jpg",
                            "rating": "4.9",
                            "story": "Альбом 1992 года с глубоким гитарным звучанием и хитами «Прогулки по воде» и «На берегу безымянной реки».",
                            "tracks": [
                                      [
                                                1,
                                                "Монгольская степь",
                                                "5:08"
                                      ],
                                      [
                                                2,
                                                "Эти реки",
                                                "3:03"
                                      ],
                                      [
                                                3,
                                                "Иван Человеков",
                                                "4:31"
                                      ],
                                      [
                                                4,
                                                "Чистый бес",
                                                "4:44"
                                      ],
                                      [
                                                5,
                                                "Чужая земля",
                                                "4:08"
                                      ],
                                      [
                                                6,
                                                "Прогулки по воде",
                                                "3:45"
                                      ],
                                      [
                                                7,
                                                "Бесы",
                                                "4:56"
                                      ],
                                      [
                                                8,
                                                "Морской змей",
                                                "4:20"
                                      ],
                                      [
                                                9,
                                                "На берегу безымянной реки",
                                                "4:14"
                                      ],
                                      [
                                                10,
                                                "Летучая мышь",
                                                "5:06"
                                      ]
                            ]
                  },
                  {
                            "title": "Титаник",
                            "year": 1994,
                            "cover": "Nautilus_Titanic.jpg",
                            "rating": "5.0",
                            "story": "Один из самых известных альбомов 1994 года с песнями «Титаник», «Тутанхамон» и «Зверь».",
                            "tracks": [
                                      [
                                                1,
                                                "Тутанхамон",
                                                "4:51"
                                      ],
                                      [
                                                2,
                                                "Титаник",
                                                "5:04"
                                      ],
                                      [
                                                3,
                                                "Утро Полины",
                                                "5:03"
                                      ],
                                      [
                                                4,
                                                "Негодяй и ангел",
                                                "3:45"
                                      ],
                                      [
                                                5,
                                                "К Элоизе",
                                                "5:05"
                                      ],
                                      [
                                                6,
                                                "Воздух",
                                                "5:17"
                                      ],
                                      [
                                                7,
                                                "Колёса любви",
                                                "2:50"
                                      ],
                                      [
                                                8,
                                                "20000",
                                                "5:09"
                                      ],
                                      [
                                                9,
                                                "Зверь",
                                                "6:25"
                                      ]
                            ]
                  },
                  {
                            "title": "Крылья",
                            "year": 1996,
                            "cover": "Nautilus_Krylya.jpg",
                            "rating": "5.0",
                            "story": "Альбом 1996 года, многие композиции из которого вошли в легендарный саундтрек фильма «Брат».",
                            "tracks": [
                                      [
                                                1,
                                                "Крылья",
                                                "3:46"
                                      ],
                                      [
                                                2,
                                                "Железнодорожник",
                                                "5:09"
                                      ],
                                      [
                                                3,
                                                "Дыхание",
                                                "3:39"
                                      ],
                                      [
                                                4,
                                                "Золотое пятно",
                                                "4:25"
                                      ],
                                      [
                                                5,
                                                "Живая вода",
                                                "3:05"
                                      ],
                                      [
                                                6,
                                                "Кто ещё",
                                                "4:19"
                                      ],
                                      [
                                                7,
                                                "Небо и трава",
                                                "4:44"
                                      ],
                                      [
                                                8,
                                                "Русский рок",
                                                "4:25"
                                      ],
                                      [
                                                9,
                                                "Клетка",
                                                "3:53"
                                      ],
                                      [
                                                10,
                                                "Христос (Мне снилось что)",
                                                "4:05"
                                      ],
                                      [
                                                11,
                                                "Жажда",
                                                "3:07"
                                      ],
                                      [
                                                12,
                                                "Человек на луне",
                                                "4:56"
                                      ],
                                      [
                                                13,
                                                "Чугада",
                                                "4:24"
                                      ],
                                      [
                                                14,
                                                "Одинокая птица",
                                                "4:49"
                                      ]
                            ]
                  },
                  {
                            "title": "Яблокитай",
                            "year": 1997,
                            "cover": "Nautilus_Yablokitay.jpg",
                            "rating": "4.9",
                            "story": "Финальный студийный альбом классического состава 1997 года, записанный при участии Билла Нельсона.",
                            "tracks": [
                                      [
                                                1,
                                                "Люди на холме",
                                                "5:46"
                                      ],
                                      [
                                                2,
                                                "Во время дождя",
                                                "3:34"
                                      ],
                                      [
                                                3,
                                                "Странники в ночи",
                                                "2:47"
                                      ],
                                      [
                                                4,
                                                "Сёстры печали",
                                                "4:49"
                                      ],
                                      [
                                                5,
                                                "9-ый скотч",
                                                "4:06"
                                      ],
                                      [
                                                6,
                                                "Три царя",
                                                "4:16"
                                      ],
                                      [
                                                7,
                                                "Нежный вампир",
                                                "3:57"
                                      ],
                                      [
                                                8,
                                                "Большое сердце",
                                                "5:01"
                                      ],
                                      [
                                                9,
                                                "Атлантида",
                                                "4:05"
                                      ],
                                      [
                                                10,
                                                "Апельсиновый день",
                                                "4:33"
                                      ]
                            ]
                  }
        ];

        for (const alb of nautilusAlbums) {
            const aRes = await db.runAsync(
                "INSERT INTO albums (artist_id, title, year, cover, rating, story) VALUES (?, ?, ?, ?, ?, ?)",
                [nautilusId, alb.title, alb.year, alb.cover, alb.rating, alb.story]
            );
            for (const tr of alb.tracks) {
                await db.runAsync("INSERT INTO tracks (album_id, number, title, duration) VALUES (?, ?, ?, ?)", [aRes.lastID, tr[0], tr[1], tr[2]]);
            }
        }
        console.log("  ✔ Наутилус Помпилиус добавлен (6 альбомов)");

        // ==================== 15. FACE ====================
        const faceRes = await db.runAsync(
            "INSERT INTO artists (name, genre, era, image, bio, years_active, country) VALUES (?, ?, ?, ?, ?, ?, ?)",
            [
                "FACE",
                "rap",
                "modern",
                "FACE.jpg",
                "Российский рэпер из Уфы (Иван Дрёмин), прошедший путь от вирусного трэпа и эпатажа к остросоциальному хип-хопу и искренней гитарной лирике.",
                "2015-настоящее время",
                "Россия"
            ]
        );
        const faceId = faceRes.lastID;

        const faceAlbums = [
                  {
                            "title": "NO LOVE",
                            "year": 2017,
                            "cover": "FACE_NoLove.jpg",
                            "rating": "4.9",
                            "story": "Прорывной альбом 2017 года с «Красной помадой», «Восемнадцать» и «Ты и сигареты», сделавший FACE одним из главных голосов новой школы.",
                            "tracks": [
                                      [
                                                1,
                                                "Где тебя нет",
                                                "1:51"
                                      ],
                                      [
                                                2,
                                                "Я ебал твою тёлку",
                                                "2:46"
                                      ],
                                      [
                                                3,
                                                "Номер три",
                                                "2:31"
                                      ],
                                      [
                                                4,
                                                "Красной помадой",
                                                "4:07"
                                      ],
                                      [
                                                5,
                                                "Pull Up",
                                                "2:30"
                                      ],
                                      [
                                                6,
                                                "Восемнадцать",
                                                "2:10"
                                      ],
                                      [
                                                7,
                                                "Ты и сигареты",
                                                "2:26"
                                      ],
                                      [
                                                8,
                                                "Клетка",
                                                "1:37"
                                      ],
                                      [
                                                9,
                                                "Enter the Void (Skit)",
                                                "0:24"
                                      ],
                                      [
                                                10,
                                                "Плётка (Bonus Track)",
                                                "2:50"
                                      ]
                            ]
                  },
                  {
                            "title": "ПУТИ НЕИСПОВЕДИМЫ",
                            "year": 2018,
                            "cover": "FACE_Puti.jpg",
                            "rating": "4.8",
                            "story": "Резкий поворот к остросоциальному хип-хопу с жёсткими текстами и минималистичными битами.",
                            "tracks": [
                                      [
                                                1,
                                                "ВОРОВАННЫЙ ВОЗДУХ",
                                                "1:45"
                                      ],
                                      [
                                                2,
                                                "ЗАТОЧКА",
                                                "3:15"
                                      ],
                                      [
                                                3,
                                                "ИЗ ОКНА",
                                                "3:21"
                                      ],
                                      [
                                                4,
                                                "САЛАМ",
                                                "3:39"
                                      ],
                                      [
                                                5,
                                                "НИКАКОЙ ЛЮБВИ",
                                                "3:02"
                                      ],
                                      [
                                                6,
                                                "НАШ МЕНТАЛИТЕТ",
                                                "2:51"
                                      ],
                                      [
                                                7,
                                                "ЧЕТВЁРТЫЙ ВСАДНИК",
                                                "2:38"
                                      ],
                                      [
                                                8,
                                                "МОЛИТВА",
                                                "2:38"
                                      ]
                            ]
                  },
                  {
                            "title": "SLIME",
                            "year": 2019,
                            "cover": "FACE_Slime.jpg",
                            "rating": "4.9",
                            "story": "Мрачный мелодичный микстейп 2019 года с хитами «Мой калашников», «Подруга подруг» и «Спасательный круг».",
                            "tracks": [
                                      [
                                                1,
                                                "ПОДРУГА ПОДРУГ",
                                                "2:45"
                                      ],
                                      [
                                                2,
                                                "РЫТЬ",
                                                "2:22"
                                      ],
                                      [
                                                3,
                                                "PAWS",
                                                "2:21"
                                      ],
                                      [
                                                4,
                                                "СПАСАТЕЛЬНЫЙ КРУГ",
                                                "2:33"
                                      ],
                                      [
                                                5,
                                                "МОЙ КАЛАШНИКОВ",
                                                "2:28"
                                      ],
                                      [
                                                6,
                                                "ОНА ХОЧЕТ МЕНЯ",
                                                "3:03"
                                      ],
                                      [
                                                7,
                                                "ЭТО FACE",
                                                "3:23"
                                      ],
                                      [
                                                8,
                                                "WOOF",
                                                "2:34"
                                      ],
                                      [
                                                9,
                                                "SLIME",
                                                "3:33"
                                      ]
                            ]
                  },
                  {
                            "title": "12",
                            "year": 2019,
                            "cover": "FACE_12.jpg",
                            "rating": "4.9",
                            "story": "Концептуальный альбом 2019 года, сочетающий трэп, пост-панк и личную лирику («Лабиринт», «Ритм сердца»).",
                            "tracks": [
                                      [
                                                1,
                                                "ВЫХОДИ",
                                                "2:41"
                                      ],
                                      [
                                                2,
                                                "ЛАБИРИНТ",
                                                "2:49"
                                      ],
                                      [
                                                3,
                                                "МИСТЕР",
                                                "2:07"
                                      ],
                                      [
                                                4,
                                                "ДРУЗЬЯ",
                                                "2:34"
                                      ],
                                      [
                                                5,
                                                "ПРОВОД",
                                                "4:06"
                                      ],
                                      [
                                                6,
                                                "БЕДНОМУ",
                                                "2:51"
                                      ],
                                      [
                                                7,
                                                "СНЕГОХОД",
                                                "2:57"
                                      ],
                                      [
                                                8,
                                                "КРЕПОСТНАЯ",
                                                "2:31"
                                      ],
                                      [
                                                9,
                                                "ВОСХИТИТЕЛЬНО",
                                                "3:13"
                                      ],
                                      [
                                                10,
                                                "СКРИЖАЛЬ",
                                                "2:49"
                                      ]
                            ]
                  },
                  {
                            "title": "Искренний",
                            "year": 2021,
                            "cover": "FACE_Iskrenniy.jpg",
                            "rating": "4.9",
                            "story": "Откровенный поп-рэп и гитарный альбом 2021 года с «Рэйманом», «Расстоянием» и «Беднотой».",
                            "tracks": [
                                      [
                                                1,
                                                "Расстояние",
                                                "3:05"
                                      ],
                                      [
                                                2,
                                                "ДНК",
                                                "2:53"
                                      ],
                                      [
                                                3,
                                                "Домино",
                                                "3:18"
                                      ],
                                      [
                                                4,
                                                "Истерика",
                                                "3:11"
                                      ],
                                      [
                                                5,
                                                "Пей",
                                                "3:20"
                                      ],
                                      [
                                                6,
                                                "Невзаимное Падение",
                                                "2:54"
                                      ],
                                      [
                                                7,
                                                "Коттон",
                                                "2:40"
                                      ],
                                      [
                                                8,
                                                "Через Шторм",
                                                "3:31"
                                      ],
                                      [
                                                9,
                                                "Статус",
                                                "3:07"
                                      ]
                            ]
                  },
                  {
                            "title": "БОГ РЭПА",
                            "year": 2024,
                            "cover": "FACE_BogRepa.jpg",
                            "rating": "4.8",
                            "story": "Поздний релиз 2024 года с возвращением к дерзкому хип-хоп звучанию и самоиронии.",
                            "tracks": [
                                      [
                                                1,
                                                "ПЕСНЯ ДУРАКА",
                                                "1:19"
                                      ],
                                      [
                                                2,
                                                "КОНЕЦ ПЛАНЕТЫ",
                                                "2:41"
                                      ],
                                      [
                                                3,
                                                "ТЯЖЁЛЫЙ МЕТАЛЛ / ТЫ НЕ ГАНГСТЕР",
                                                "3:22"
                                      ],
                                      [
                                                4,
                                                "ДА, ЭТО Я",
                                                "1:35"
                                      ],
                                      [
                                                5,
                                                "ОСА",
                                                "2:30"
                                      ],
                                      [
                                                6,
                                                "ЕСЛИ МОЯ",
                                                "2:44"
                                      ],
                                      [
                                                7,
                                                "ВИКТОР БАРИНОВ",
                                                "2:11"
                                      ],
                                      [
                                                8,
                                                "ДДТ",
                                                "2:04"
                                      ],
                                      [
                                                9,
                                                "ЛЮБИ",
                                                "2:59"
                                      ],
                                      [
                                                10,
                                                "ПРОДОЛЖАЕМ",
                                                "2:28"
                                      ],
                                      [
                                                11,
                                                "БОГ РЭПА",
                                                "2:16"
                                      ]
                            ]
                  }
        ];

        for (const alb of faceAlbums) {
            const aRes = await db.runAsync(
                "INSERT INTO albums (artist_id, title, year, cover, rating, story) VALUES (?, ?, ?, ?, ?, ?)",
                [faceId, alb.title, alb.year, alb.cover, alb.rating, alb.story]
            );
            for (const tr of alb.tracks) {
                await db.runAsync("INSERT INTO tracks (album_id, number, title, duration) VALUES (?, ?, ?, ?)", [aRes.lastID, tr[0], tr[1], tr[2]]);
            }
        }
        console.log("  ✔ FACE добавлен (6 альбомов)");

        // ==================== 16. Папин Олимпос ====================
        const papin = await db.runAsync(
            "INSERT INTO artists (name, genre, era, image, bio, years_active, country) VALUES (?, ?, ?, ?, ?, ?, ?)",
            ["Папин Олимпос", "rock", "modern", "PapinOlimpos.jpg",
             "«Папин Олимпос» — российская инди-рок и поп-панк группа из Волгограда, основанная Давидом Сайфулловым в 2018 году. Получила широкую известность благодаря хитам «Тёмно-оранжевый закат», «Динозаврики» и «Снежинка».",
             "2018-настоящее время", "Россия"]
        );
        const papinId = papin.lastID;

        const papinAlbums = [
                  {
                            "title": "Никакого андеграунда! - EP",
                            "year": 2019,
                            "cover": "PapinOlimpos_EP_1812485533.jpg",
                            "rating": "4.9",
                            "story": "Прорывной мини-альбом 2019 года с главными хитами «Тёмно-оранжевый закат» и «Динозаврики».",
                            "tracks": [
                                      [
                                                1,
                                                "Школа",
                                                "2:42"
                                      ],
                                      [
                                                2,
                                                "Я удалю тебя из друзей",
                                                "3:34"
                                      ],
                                      [
                                                3,
                                                "Пьяная",
                                                "2:39"
                                      ],
                                      [
                                                4,
                                                "Искренность",
                                                "2:33"
                                      ],
                                      [
                                                5,
                                                "Динозаврики",
                                                "3:45"
                                      ]
                            ]
                  },
                  {
                            "title": "Survival with Me Come On - EP",
                            "year": 2019,
                            "cover": "PapinOlimpos_EP_1812486200.jpg",
                            "rating": "4.8",
                            "story": "Мини-альбом 2019 года с ярким инди-рок и поп-панк звучанием.",
                            "tracks": [
                                      [
                                                1,
                                                "Зомби по имени Билли",
                                                "4:18"
                                      ],
                                      [
                                                2,
                                                "Таксолет",
                                                "3:11"
                                      ],
                                      [
                                                3,
                                                "Официантка",
                                                "3:45"
                                      ],
                                      [
                                                4,
                                                "Ненавижу вас всех",
                                                "3:09"
                                      ],
                                      [
                                                5,
                                                "День, когда мы встретились с тобой",
                                                "2:46"
                                      ]
                            ]
                  },
                  {
                            "title": "Соединенные Штаты Истерики",
                            "year": 2020,
                            "cover": "PapinOlimpos_SShI.jpg",
                            "rating": "4.9",
                            "story": "Полноформатный альбом 2020 года с эмоциональными гитарными треками и фирменной подачей группы.",
                            "tracks": [
                                      [
                                                1,
                                                "Мама говорила нельзя",
                                                "2:59"
                                      ],
                                      [
                                                2,
                                                "Кристен Стюарт",
                                                "2:48"
                                      ],
                                      [
                                                3,
                                                "Аллилуйя",
                                                "3:26"
                                      ],
                                      [
                                                4,
                                                "Тоннель, что под холмом",
                                                "2:27"
                                      ],
                                      [
                                                5,
                                                "Olivia",
                                                "3:29"
                                      ],
                                      [
                                                6,
                                                "Айсберг",
                                                "3:15"
                                      ],
                                      [
                                                7,
                                                "На сломанных каблуках",
                                                "3:05"
                                      ],
                                      [
                                                8,
                                                "2001",
                                                "4:04"
                                      ]
                            ]
                  },
                  {
                            "title": "Девочка и Мальчик",
                            "year": 2023,
                            "cover": "PapinOlimpos_DevochkaIMalchik.jpg",
                            "rating": "4.8",
                            "story": "Студийный альбом 2023 года с обновлённым звучанием и мелодичными припевами.",
                            "tracks": [
                                      [
                                                1,
                                                "СХИ",
                                                "2:23"
                                      ],
                                      [
                                                2,
                                                "Бандерлог",
                                                "2:39"
                                      ],
                                      [
                                                3,
                                                "На всю ночь",
                                                "2:38"
                                      ],
                                      [
                                                4,
                                                "Переспим как друзья",
                                                "2:25"
                                      ],
                                      [
                                                5,
                                                "Дочь генерала полиции",
                                                "2:23"
                                      ],
                                      [
                                                6,
                                                "Девочка и мальчик",
                                                "3:52"
                                      ],
                                      [
                                                7,
                                                "Самолет",
                                                "2:46"
                                      ],
                                      [
                                                8,
                                                "Свет",
                                                "2:52"
                                      ],
                                      [
                                                9,
                                                "Авиарежим",
                                                "2:38"
                                      ]
                            ]
                  },
                  {
                            "title": "Я больше не твой Давид - EP",
                            "year": 2023,
                            "cover": "PapinOlimpos_EP_1889199530.jpg",
                            "rating": "4.8",
                            "story": "Лиричный мини-альбом 2023 года о чувствах и взрослении.",
                            "tracks": [
                                      [
                                                1,
                                                "Отпускаю",
                                                "1:48"
                                      ],
                                      [
                                                2,
                                                "Худший из людей",
                                                "1:56"
                                      ],
                                      [
                                                3,
                                                "Олень (feat. saypink!)",
                                                "1:57"
                                      ],
                                      [
                                                4,
                                                "Если ты не любишь (feat. ладим)",
                                                "2:05"
                                      ]
                            ]
                  },
                  {
                            "title": "Интоксикация",
                            "year": 2026,
                            "cover": "PapinOlimpos_Intoksikaciya.jpg",
                            "rating": "4.8",
                            "story": "Свежий релиз 2026 года, продолжающий развитие фирменного стиля группы.",
                            "tracks": [
                                      [
                                                1,
                                                "Тараканьи бега",
                                                "2:59"
                                      ],
                                      [
                                                2,
                                                "Просто пусто",
                                                "3:02"
                                      ],
                                      [
                                                3,
                                                "videlazemlya.wav",
                                                "4:05"
                                      ],
                                      [
                                                4,
                                                "Недосказанные слова",
                                                "4:31"
                                      ],
                                      [
                                                5,
                                                "Трещины на асфальте",
                                                "3:23"
                                      ],
                                      [
                                                6,
                                                "Шнурки",
                                                "3:35"
                                      ],
                                      [
                                                7,
                                                "Когда злишься",
                                                "3:29"
                                      ],
                                      [
                                                8,
                                                "Милая",
                                                "2:59"
                                      ],
                                      [
                                                9,
                                                "Скорая помощь",
                                                "2:40"
                                      ]
                            ]
                  }
        ];

        for (const alb of papinAlbums) {
            const aRes = await db.runAsync(
                "INSERT INTO albums (artist_id, title, year, cover, rating, story) VALUES (?, ?, ?, ?, ?, ?)",
                [papinId, alb.title, alb.year, alb.cover, alb.rating, alb.story]
            );
            for (const tr of alb.tracks) {
                await db.runAsync("INSERT INTO tracks (album_id, number, title, duration) VALUES (?, ?, ?, ?)", [aRes.lastID, tr[0], tr[1], tr[2]]);
            }
        }
        console.log("  ✔ Папин Олимпос добавлен (6 альбомов)");

        await db.runAsync("COMMIT");
        console.log("\n✅ База данных Amethyst Music успешно заполнена!");
    } catch (err) {
        await db.runAsync("ROLLBACK").catch(() => {});
        throw err;
    }
}

module.exports = seed;

if (require.main === module) {
    seed()
        .then(async () => {
            await db.closeAsync().catch(() => {});
            process.exit(0);
        })
        .catch(async (err) => {
            console.error("Ошибка сидирования:", err);
            await db.closeAsync().catch(() => {});
            process.exit(1);
        });
}
