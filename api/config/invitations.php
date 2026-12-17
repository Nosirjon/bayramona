<?php

/*
 * Catalogue of invitation styles and occasions, mirrored from the frontend
 * (new/src/modules/workspace/invitation-templates.ts, invitation-events.ts).
 * The designs themselves live in code; this file seeds the editable rows in
 * `invitation_templates` (names, descriptions, occasions, order, visibility).
 * A style added here appears in the admin after the next request.
 */

return [
    'events' => [
        'wedding' => ['ru' => 'Свадьба', 'uz' => 'To‘y', 'en' => 'Wedding'],
        'engagement' => ['ru' => 'Помолвка · Фатиха', 'uz' => 'Fotiha to‘yi', 'en' => 'Engagement'],
        'anniversary' => ['ru' => 'Годовщина', 'uz' => 'Nikoh yilligi', 'en' => 'Anniversary'],
        'birthday' => ['ru' => 'День рождения', 'uz' => 'Tug‘ilgan kun', 'en' => 'Birthday'],
        'kids' => ['ru' => 'Детский праздник', 'uz' => 'Bolalar bayrami', 'en' => 'Kids’ party'],
        'graduation' => ['ru' => 'Выпускной', 'uz' => 'Bitiruv kechasi', 'en' => 'Graduation'],
        'corporate' => ['ru' => 'Корпоратив', 'uz' => 'Korporativ', 'en' => 'Corporate event'],
        'newyear' => ['ru' => 'Новый год', 'uz' => 'Yangi yil', 'en' => 'New Year'],
        'navruz' => ['ru' => 'Навруз', 'uz' => 'Navro‘z', 'en' => 'Navruz'],
        'other' => ['ru' => 'Другое событие', 'uz' => 'Boshqa tadbir', 'en' => 'Other event'],
    ],

    'templates' => [
        'botanica' => [
            'name' => ['ru' => 'Ботаника', 'uz' => 'Botanika', 'en' => 'Botanica'],
            'lead' => ['ru' => 'Слоновая кость, шалфей и ботаническая графика. Фото в арке.', 'uz' => 'Fil suyagi, shalfey va botanik grafika. Ark shaklidagi foto.', 'en' => 'Ivory, sage and botanical line art. An arched photo.'],
            'events' => 'all',
        ],
        'noir' => [
            'name' => ['ru' => 'Нуар', 'uz' => 'Nuar', 'en' => 'Noir'],
            'lead' => ['ru' => 'Чёрный бархат и золотая фольга. Фото во весь экран.', 'uz' => 'Qora baxmal va oltin zarhal. To‘liq ekran foto.', 'en' => 'Black velvet and gold foil. A full-screen photo.'],
            'events' => ['wedding', 'anniversary', 'corporate', 'newyear', 'birthday'],
        ],
        'marble' => [
            'name' => ['ru' => 'Мрамор', 'uz' => 'Marmar', 'en' => 'Marble'],
            'lead' => ['ru' => 'Белый минимализм: крупные заглавные имена и тонкие линии.', 'uz' => 'Oq minimalizm: yirik bosh harfli ismlar va ingichka chiziqlar.', 'en' => 'White minimalism: large capital names and hairlines.'],
            'events' => 'all',
        ],
        'blush' => [
            'name' => ['ru' => 'Румянец', 'uz' => 'Pushti', 'en' => 'Blush'],
            'lead' => ['ru' => 'Акварельные розово-персиковые пятна и рукописные имена.', 'uz' => 'Akvarel pushti-shaftoli dog‘lar va qo‘lyozma ismlar.', 'en' => 'Watercolour rose and peach washes with handwritten names.'],
            'events' => ['wedding', 'engagement', 'birthday', 'kids'],
        ],
        'emerald' => [
            'name' => ['ru' => 'Изумруд', 'uz' => 'Zumrad', 'en' => 'Emerald'],
            'lead' => ['ru' => 'Изумруд и золото с восточным узором гирих.', 'uz' => 'Zumrad va oltin, sharqona girih naqshi bilan.', 'en' => 'Emerald and gold with an Eastern girih pattern.'],
            'events' => ['wedding', 'engagement', 'anniversary', 'corporate', 'graduation'],
        ],
        'terracotta' => [
            'name' => ['ru' => 'Терракота', 'uz' => 'Terrakota', 'en' => 'Terracotta'],
            'lead' => ['ru' => 'Тёплая глина, песок и солнечные дуги — бохо-настроение.', 'uz' => 'Iliq loy, qum va quyosh yoylari — boho kayfiyat.', 'en' => 'Warm clay, sand and sun arcs — a boho mood.'],
            'events' => 'all',
        ],
        'navy' => [
            'name' => ['ru' => 'Нави', 'uz' => 'Navi', 'en' => 'Navy'],
            'lead' => ['ru' => 'Тёмно-синий и слоновая кость: карточка в двойной рамке.', 'uz' => 'To‘q ko‘k va fil suyagi: ikki qavat ramkali karta.', 'en' => 'Deep navy and ivory: a card in a double frame.'],
            'events' => ['wedding', 'anniversary', 'graduation', 'corporate'],
        ],
        'lavender' => [
            'name' => ['ru' => 'Лаванда', 'uz' => 'Lavanda', 'en' => 'Lavender'],
            'lead' => ['ru' => 'Лиловая дымка, мягкие формы и воздушный шрифт.', 'uz' => 'Binafsha tuman, yumshoq shakllar va havodor shrift.', 'en' => 'Lilac haze, soft shapes and an airy typeface.'],
            'events' => ['wedding', 'engagement', 'birthday', 'kids'],
        ],
        'pearl' => [
            'name' => ['ru' => 'Жемчуг', 'uz' => 'Marvarid', 'en' => 'Pearl'],
            'lead' => ['ru' => 'Перламутр, лавровый венок и имена золотой фольгой. Самый торжественный.', 'uz' => 'Sadaf, lavr gulchambari va oltin zarhal ismlar. Eng tantanali.', 'en' => 'Mother-of-pearl, a laurel wreath and gold-foil names. The most ceremonial.'],
            'events' => ['wedding', 'engagement', 'anniversary'],
        ],
        'vellum' => [
            'name' => ['ru' => 'Веллум', 'uz' => 'Vellum', 'en' => 'Vellum'],
            'lead' => ['ru' => 'Тихая роскошь: фото-камешек, матовая калька и крупная типографика.', 'uz' => 'Sokin hashamat: tosh shaklidagi foto, xira kalka va yirik tipografika.', 'en' => 'Quiet luxury: a pebble photo, frosted vellum and big typography.'],
            'events' => 'all',
        ],
        'deco' => [
            'name' => ['ru' => 'Арт-деко', 'uz' => 'Art-deko', 'en' => 'Art Deco'],
            'lead' => ['ru' => 'Шампань, чёрная графика и золотые лучи — Гэтсби.', 'uz' => 'Shampan, qora grafika va oltin nurlar — Getsbi.', 'en' => 'Champagne, black lines and golden rays — Gatsby.'],
            'events' => ['wedding', 'anniversary', 'corporate', 'newyear'],
        ],
        'ikat' => [
            'name' => ['ru' => 'Адрас', 'uz' => 'Adras', 'en' => 'Ikat'],
            'lead' => ['ru' => 'Узбекский икат: индиго, кирпич и горчица на хлопке.', 'uz' => 'O‘zbek ikati: indigo, g‘isht va xantal rang paxtada.', 'en' => 'Uzbek ikat: indigo, brick and mustard on cotton.'],
            'events' => ['wedding', 'engagement', 'navruz', 'anniversary', 'other'],
        ],
        'stars' => [
            'name' => ['ru' => 'Звёздная ночь', 'uz' => 'Yulduzli tun', 'en' => 'Starry Night'],
            'lead' => ['ru' => 'Полночная синева, созвездия и луна. Фото во весь экран.', 'uz' => 'Yarim tun ko‘ki, yulduz turkumlari va oy. To‘liq ekran foto.', 'en' => 'Midnight blue, constellations and a moon. A full-screen photo.'],
            'events' => ['wedding', 'birthday', 'newyear', 'graduation'],
        ],
        'velvet' => [
            'name' => ['ru' => 'Бордо', 'uz' => 'Bordo', 'en' => 'Bordeaux'],
            'lead' => ['ru' => 'Винный бархат и розовое золото, рукописные имена.', 'uz' => 'Sharob rang baxmal va pushti oltin, qo‘lyozma ismlar.', 'en' => 'Wine velvet and rose gold with handwritten names.'],
            'events' => ['wedding', 'anniversary', 'birthday', 'corporate'],
        ],
        'sky' => [
            'name' => ['ru' => 'Небо', 'uz' => 'Osmon', 'en' => 'Sky'],
            'lead' => ['ru' => 'Пыльно-голубой, облака и воздушный курсив. Овальное фото.', 'uz' => 'Changli ko‘k, bulutlar va havodor kursiv. Oval foto.', 'en' => 'Dusty blue, clouds and an airy italic. An oval photo.'],
            'events' => ['wedding', 'kids', 'birthday', 'graduation'],
        ],
        'sunset' => [
            'name' => ['ru' => 'Закат', 'uz' => 'Shom', 'en' => 'Sunset'],
            'lead' => ['ru' => 'Коралл, персик и золото — тёплый градиент для праздника.', 'uz' => 'Marjon, shaftoli va oltin — bayram uchun iliq gradient.', 'en' => 'Coral, peach and gold — a warm gradient for a celebration.'],
            'events' => ['wedding', 'engagement', 'birthday', 'other'],
        ],
        'graphite' => [
            'name' => ['ru' => 'Графит', 'uz' => 'Grafit', 'en' => 'Graphite'],
            'lead' => ['ru' => 'Угольный фон, белый гротеск и крупные заглавные — современно.', 'uz' => 'Ko‘mir fon, oq grotesk va yirik bosh harflar — zamonaviy.', 'en' => 'Charcoal, white sans-serif and big capitals — modern.'],
            'events' => ['corporate', 'graduation', 'newyear', 'birthday'],
        ],
        'frost' => [
            'name' => ['ru' => 'Зимняя сказка', 'uz' => 'Qish ertagi', 'en' => 'Winter Tale'],
            'lead' => ['ru' => 'Полночная хвоя, снег и шампанское золото. Для Нового года и зимних вечеров.', 'uz' => 'Yarim tun archasi, qor va shampan oltini. Yangi yil va qish kechalari uchun.', 'en' => 'Midnight pine, snow and champagne gold. For New Year and winter evenings.'],
            'events' => ['newyear', 'corporate', 'birthday'],
        ],
        'garland' => [
            'name' => ['ru' => 'Гирлянда', 'uz' => 'Girlyanda', 'en' => 'Garland'],
            'lead' => ['ru' => 'Тёмная хвоя и тёплые огоньки гирлянды, рукописные имена. Уютный Новый год.', 'uz' => 'Qoramtir archa va girlyandaning iliq chiroqlari, qo‘lyozma ismlar. Shinam Yangi yil.', 'en' => 'Deep pine and warm fairy lights with handwritten names. A cosy New Year.'],
            'events' => ['newyear', 'birthday', 'corporate'],
        ],
        'snowglobe' => [
            'name' => ['ru' => 'Снежный шар', 'uz' => 'Qor shari', 'en' => 'Snow Globe'],
            'lead' => ['ru' => 'Светлый, морозный: белая бумага, иней по углам, зимняя синь. Круглое фото.', 'uz' => 'Yorug‘ va ayozli: oq qog‘oz, burchaklarda qirov, qishki ko‘k. Dumaloq foto.', 'en' => 'Light and crisp: white paper, frost in the corners, winter blue. A round photo.'],
            'events' => ['newyear', 'kids', 'birthday', 'corporate'],
        ],
        'fireworks' => [
            'name' => ['ru' => 'Фейерверк', 'uz' => 'Mushakbozlik', 'en' => 'Fireworks'],
            'lead' => ['ru' => 'Полночный фиолет, золотые залпы и розовые искры. Фото во весь экран, имена капителью.', 'uz' => 'Yarim tun binafshasi, oltin otishmalar va pushti uchqunlar. To‘liq ekran foto, bosh harfli ismlar.', 'en' => 'Midnight violet, gold bursts and rose sparks. A full-screen photo with names in capitals.'],
            'events' => ['newyear', 'birthday', 'graduation', 'corporate'],
        ],
        'pine' => [
            'name' => ['ru' => 'Хвоя', 'uz' => 'Archa', 'en' => 'Pine'],
            'lead' => ['ru' => 'Сливочная бумага, еловые ветки и красные ягоды. Спокойный скандинавский Новый год.', 'uz' => 'Qaymoq rang qog‘oz, archa shoxlari va qizil mevalar. Sokin skandinav Yangi yili.', 'en' => 'Cream paper, fir branches and red berries. A calm Scandinavian New Year.'],
            'events' => ['newyear', 'corporate', 'birthday', 'other'],
        ],
        'bloom' => [
            'name' => ['ru' => 'Цветение', 'uz' => 'Gullash', 'en' => 'Bloom'],
            'lead' => ['ru' => 'Пудровая роза и розовое золото: лепестки медленно падают, имена переливаются. Фото в арке.', 'uz' => 'Upa rang atirgul va pushti oltin: gul barglari sekin tushadi, ismlar tovlanadi. Ark shaklidagi foto.', 'en' => 'Powder rose and rose gold: petals drift down, the names shimmer. An arched photo.'],
            'events' => ['wedding', 'engagement', 'anniversary', 'birthday'],
        ],
        'navruz' => [
            'name' => ['ru' => 'Навруз', 'uz' => 'Navro‘z', 'en' => 'Navruz'],
            'lead' => ['ru' => 'Весна, сюзане и гранатовый с зелёным. Для Навруза и семейных праздников.', 'uz' => 'Bahor, so‘zana va anor rangi bilan yashil. Navro‘z va oilaviy bayramlar uchun.', 'en' => 'Spring, suzani embroidery, pomegranate red with green. For Navruz and family celebrations.'],
            'events' => ['navruz', 'kids', 'other', 'engagement'],
        ],
        'nikoh' => [
            'name' => ['ru' => 'Никах', 'uz' => 'Nikoh', 'en' => 'Nikoh'],
            'lead' => ['ru' => 'Пергамент и золотой ковёр — бисмилла, аят и имена.', 'uz' => 'Qog‘oz va oltin gilam — bismillah, oyat va ismlar.', 'en' => 'Parchment and a gold carpet — bismillah, a verse, and the names.'],
            'events' => ['wedding'],
        ],
    ],
];
