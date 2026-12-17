<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Service;
use App\Models\Vendor;
use Illuminate\Database\Seeder;

class CatalogSeeder extends Seeder
{
    public function run(): void
    {
        $img = [
            'venue' => 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1600&q=80',
            'venue2' => 'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=1600&q=80',
            'photo' => 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1600&q=80',
            'photo2' => 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=1600&q=80',
            'video' => 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1600&q=80',
            'host' => 'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1600&q=80',
            'flowers' => 'https://images.unsplash.com/photo-1478146896981-b80fe463b330?auto=format&fit=crop&w=1600&q=80',
            'cake' => 'https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?auto=format&fit=crop&w=1600&q=80',
            'catering' => 'https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=1600&q=80',
            'table' => 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1600&q=80',
            'dress' => 'https://images.unsplash.com/photo-1594552072238-b8a33785b261?auto=format&fit=crop&w=1600&q=80',
            'car' => 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1600&q=80',
            'dj' => 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=1600&q=80',
            'decor' => 'https://images.unsplash.com/photo-1478146896981-b80fe463b330?auto=format&fit=crop&w=1600&q=80',
            'beauty' => 'https://images.unsplash.com/photo-1487412947147-5cebf100ffc2?auto=format&fit=crop&w=1600&q=80',
            'dance' => 'https://images.unsplash.com/photo-1508700929628-666bc8bd84ea?auto=format&fit=crop&w=1600&q=80',
            'jewelry' => 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1600&q=80',
        ];

        $vendors = [
            ['v1', 'royal-rose', 'Royal Rose Hall', 'Банкетный зал в центре Ташкента на 80–350 гостей.', 'Toshkent markazida 80–350 mehmonlik zal.', 'Banquet hall in central Tashkent for 80–350 guests.', '+998 71 200 11 11', 'hall@royalrose.uz', 'royalrose.hall', 'royalrose_hall', 'Ташкент', $img['venue'], 4.9, 128],
            ['v2', 'osiyo-grand', 'Osiyo Grand', 'Площадка для свадеб, юбилеев и корпоративов.', 'To‘y va korporativlar uchun joy.', 'Venue for weddings and corporate events.', '+998 71 241 07 68', 'vendor@bayramona.uz', 'osiyo.grand', null, 'Ташкент', $img['venue2'], 4.7, 86],
            ['v3', 'nilufar-photo', 'Nilufar Studio', 'Свадебная фотография в мягком естественном свете.', 'Yumshoq yorug‘likda to‘y fotosi.', 'Wedding photography in soft natural light.', '+998 90 111 22 33', 'hello@nilufar.uz', 'nilufar.studio', 'nilufar_photo', 'Ташкент', $img['photo'], 5.0, 64],
            ['v4', 'sadriddin-film', 'Sadriddin Film', 'Свадебное видео в кинематографичном стиле.', 'Kinematografik to‘y videosi.', 'Cinematic wedding films.', '+998 93 444 55 66', 'film@sadriddin.uz', 'sadriddin.film', null, 'Самарканд', $img['video'], 4.8, 41],
            ['v5', 'aziz-mc', 'Aziz Host', 'Ведущий с уважением к традициям и живым залом.', 'An’analarni hurmat qiladigan boshlovchi.', 'Host who honours tradition and keeps the hall alive.', '+998 97 700 80 90', 'aziz@host.uz', null, 'aziz_host', 'Ташкент', $img['host'], 4.9, 112],
            ['v6', 'guliston', 'Guliston Florals', 'Букеты, арки и президиум из сезонных цветов.', 'Mavsumiy gullardan buket va arka.', 'Seasonal bouquets, arches and head table.', '+998 95 200 30 40', 'flow@guliston.uz', 'guliston.florals', 'guliston_flowers', 'Ташкент', $img['flowers'], 4.6, 53],
            ['v7', 'navruz-show', 'Navro‘z Show', 'DJ, танцевальные группы и бармен-шоу.', 'DJ, raqs guruhi va barmen shou.', 'DJ, dance troupes and bartender show.', '+998 99 123 45 67', 'show@navruz.uz', 'navruz.show', 'navruz_show', 'Ташкент', $img['dj'], 4.7, 77],
            ['v8', 'atelier-laylo', 'Atelier Laylo', 'Платья невесты и костюмы жениха.', 'Kelin libosi va kuyov kostyumi.', 'Bridal gowns and groom tailoring.', '+998 91 888 77 66', 'atelier@laylo.uz', 'atelier.laylo', null, 'Бухара', $img['dress'], 4.8, 39],
            ['v9', 'bayramona-plan', 'Bayramona Plan', 'Соберём зал, ведущего и декор под ваш бюджет.', 'Byudjetingizga mos zal, boshlovchi va dekor yig‘amiz.', 'We assemble venue, host and décor within your budget.', '+998 71 200 00 20', 'plan@bayramona.uz', 'bayramona.uz', 'bayramona_plan', 'Ташкент', $img['table'], 4.8, 22],
        ];

        foreach ($vendors as $row) {
            Vendor::query()->updateOrCreate(
                ['code' => $row[0]],
                [
                    'slug' => $row[1],
                    'name' => $row[2],
                    'description' => ['ru' => $row[3], 'uz' => $row[4], 'en' => $row[5]],
                    'phone' => $row[6],
                    'email' => $row[7],
                    'instagram' => $row[8],
                    'telegram' => $row[9],
                    'city' => $row[10],
                    'cover_image' => $row[11],
                    'rating' => $row[12],
                    'reviews_count' => $row[13],
                    'is_active' => true,
                ],
            );
        }

        $cat = fn (string $code) => Category::query()->where('code', $code)->firstOrFail()->id;
        $ven = fn (string $code) => Vendor::query()->where('code', $code)->firstOrFail()->id;

        $services = [
            ['s1', 'royal-rose-banquet', 'v1', 'c1', 'Банкет Royal Rose', 'Royal Rose banketi', 'Royal Rose banquet', 'Зал с живым светом, отдельный президиум и кухня на 150–300 гостей.', '150–300 mehmonlik zal, alohida prezidium va oshxona.', 'Hall with a private head table and kitchen for 150–300 guests.', 180000000, true, 'per_guest', 'both', 'Ташкент', [$img['venue'], $img['venue2'], $img['decor']], [], 4.9, 1840],
            ['s2', 'osiyo-grand-hall', 'v2', 'c1', 'Зал Osiyo Grand', 'Osiyo Grand zali', 'Osiyo Grand hall', 'Универсальная площадка для свадеб и корпоративов, сцена и парковка.', 'To‘y va korporativlar uchun zal, sahna va parking.', 'Flexible hall with stage and parking.', 95000000, true, 'daily', 'form', 'Ташкент', [$img['venue2'], $img['venue']], [], 4.7, 920],
            ['s3', 'nilufar-wedding-day', 'v3', 'c2', 'Съёмка полного дня', 'To‘liq kun suratga olish', 'Full-day coverage', 'Сборы, никах, банкет. 600+ кадров, онлайн-галерея через 10 дней.', 'Tayyorgarlik, nikoh, banket. 600+ kadr.', 'Getting ready, nikoh and banquet. 600+ photos.', 8500000, false, 'daily', 'form', 'Ташкент', [$img['photo'], $img['photo2']], [], 5.0, 2104],
            ['s4', 'sadriddin-film-day', 'v4', 'c7', 'Свадебный фильм', 'To‘y filmi', 'Wedding film', 'Оператор и дрон, фильм 8–12 минут и тизер на следующий день.', 'Operator va dron, 8–12 daqiqalik film.', 'Camera and drone, 8–12 minute film plus a next-day teaser.', 12000000, false, 'daily', 'both', 'Самарканд', [$img['video'], $img['photo']], ['https://videos.pexels.com/video-files/3209298/3209298-hd_1920_1080_25fps.mp4'], 4.8, 640],
            ['s5', 'aziz-host-wedding', 'v5', 'c8', 'Ведение свадьбы', 'To‘y olib borish', 'Wedding hosting', 'Сценарий под семью, уважение к аксакалам, живой юмор без пошлости.', 'Oilaga mos ssenariy, oqsoqollarga hurmat.', 'A family-aware script, respect for elders.', 7000000, false, 'daily', 'both', 'Ташкент', [$img['host'], $img['dj']], [], 4.9, 1560],
            ['s6', 'guliston-bridal', 'v6', 'c24', 'Букет и флористика зала', 'Buket va zal floristika', 'Bouquet and hall florals', 'Букет невесты, бутоньерка, президиум и дорожка.', 'Kelin guli, prezidium va yo‘lak.', 'Bridal bouquet, head table and aisle.', 4500000, true, 'piece', 'form', 'Ташкент', [$img['flowers'], $img['decor']], [], 4.6, 430],
            ['s7', 'navruz-dj', 'v7', 'c15', 'DJ и свет', 'DJ va yorug‘lik', 'DJ and lighting', 'Плейлист национальной и современной музыки, световой рисунок зала.', 'Milliy va zamonaviy musiqa, yorug‘lik.', 'National and contemporary playlist with hall lighting.', 3500000, false, 'hourly', 'form', 'Ташкент', [$img['dj'], $img['dance']], [], 4.7, 780],
            ['s8', 'laylo-gown', 'v8', 'c17', 'Платье невесты', 'Kelin libosi', 'Bridal gown', 'Примерка, подгонка и сопровождение в день события.', 'Kiyib ko‘rish va tadbir kuni yordam.', 'Fitting and day-of styling support.', 15000000, true, 'piece', 'phone', 'Бухара', [$img['dress'], $img['beauty']], [], 4.8, 510],
            ['s9', 'osiyo-catering', 'v2', 'c4', 'Кейтеринг на 100 гостей', '100 mehmonlik keytering', 'Catering for 100 guests', 'Плов, закуски, чайный стол. Повара и официанты входят в пакет.', 'Palov, gazaklar, choy.', 'Palov, starters and tea service.', 28000000, true, 'per_guest', 'form', 'Ташкент', [$img['cake'], $img['catering'], $img['table'], $img['venue2']], ['https://videos.pexels.com/video-files/3195394/3195394-hd_1920_1080_25fps.mp4'], 4.5, 390],
            ['s10', 'guliston-decor', 'v6', 'c27', 'Декор президиума', 'Prezidium dekor', 'Head-table decor', 'Ткани, свет, цветы и фотозона в одной композиции.', 'Mato, yorug‘lik, gul va fotozona.', 'Drapery, light, flowers and a photo wall.', 9000000, true, 'piece', 'form', 'Ташкент', [$img['decor'], $img['flowers']], [], 4.6, 610],
            ['s11', 'nilufar-love-story', 'v3', 'c2', 'Love story', 'Love story', 'Love story', 'Прогулка в городе, 80 кадров, стилизация.', 'Shaharda sayr, 80 kadr.', 'A city walk, 80 images, gentle styling.', 2500000, false, 'hourly', 'form', 'Ташкент', [$img['photo2'], $img['photo']], [], 4.9, 1320],
            ['s12', 'navruz-dance', 'v7', 'c10', 'Танцевальный выход', 'Raqs chiqishi', 'Dance performance', 'Национальный танец на 6–8 минут, костюмы включены.', '6–8 daqiqalik milliy raqs.', '6–8 minute national dance, costumes included.', 4000000, false, 'piece', 'phone', 'Ташкент', [$img['dance'], $img['dj']], [], 4.7, 288],
            ['s13', 'royal-transfer', 'v1', 'c11', 'Кортеж на 4 авто', '4 ta avto kortej', 'Four-car cortège', 'Украшение, водитель, маршрут дом — ЗАГС — зал.', 'Bezash, haydovchi, uy — FHDYO — zal.', 'Styling, driver, home to registry to hall.', 6000000, false, 'daily', 'form', 'Ташкент', [$img['car'], $img['venue']], [], 4.4, 205],
            ['s14', 'laylo-suit', 'v8', 'c18', 'Костюм жениха', 'Kuyov kostyumi', 'Groom suit', 'Ткань на выбор, две примерки, готово за 10 дней.', 'Mato tanlash, ikki marta kiyib ko‘rish.', 'Choice of cloth, two fittings, ready in 10 days.', 5500000, true, 'piece', 'phone', 'Бухара', [$img['dress'], $img['jewelry']], [], 4.8, 176],
            ['s15', 'aziz-kelin-salom', 'v5', 'c8', 'Ведение келин салом', 'Kelin salom olib borish', 'Kelin salom hosting', 'Камерный формат, тёплый тон, работа с обеими семьями.', 'Iliq ohang, ikkala oila bilan ishlash.', 'Intimate tone, working with both families.', 3500000, false, 'daily', 'form', 'Ташкент', [$img['host'], $img['flowers']], [], 4.9, 412],
            ['s16', 'guliston-print', 'v6', 'c32', 'Карточки и меню', 'Kartochkalar va menyu', 'Place cards and menus', 'Комплект полиграфии в тон флористике.', 'Floristika bilan mos poligrafiya.', 'Stationery matched to the florals.', 1800000, false, 'piece', 'form', 'Ташкент', [$img['jewelry'], $img['flowers']], [], 4.5, 154],
            ['s17', 'podbor-paketa', 'v9', 'c28', 'Подбор пакета под бюджет', 'Byudjetga mos paket', 'Package within budget', 'Вы называете дату, город, число гостей и сумму — мы предлагаем зал и команду.', 'Sana, shahar, mehmon va summani ayting — paket yig‘amiz.', 'Give us the date, city, guest count and budget.', 0, true, 'custom', 'form', 'Ташкент', [$img['table'], $img['venue2'], $img['host']], [], 4.8, 310],
        ];

        foreach ($services as $row) {
            Service::query()->updateOrCreate(
                ['code' => $row[0]],
                [
                    'slug' => $row[1],
                    'vendor_id' => $ven($row[2]),
                    'category_id' => $cat($row[3]),
                    'title' => ['ru' => $row[4], 'uz' => $row[5], 'en' => $row[6]],
                    'description' => ['ru' => $row[7], 'uz' => $row[8], 'en' => $row[9]],
                    'price' => $row[10],
                    'price_negotiable' => $row[11],
                    'service_type' => $row[12],
                    'booking_method' => $row[13],
                    'city' => $row[14],
                    'images' => $row[15],
                    'videos' => $row[16],
                    'rating' => $row[17],
                    'view_count' => $row[18],
                    'is_active' => true,
                    'moderation_status' => Service::MODERATION_APPROVED,
                ],
            );
        }
    }
}
