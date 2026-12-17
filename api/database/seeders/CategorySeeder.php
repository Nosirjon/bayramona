<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;

class CategorySeeder extends Seeder
{
    public function run(): void
    {
        $items = [
            ['c28', 'organizatory-meropriyatiy', 'Организаторы', 'Tashkilotchilar', 'Event organizers', 'Полное сопровождение свадьбы', 'To‘yni to‘liq tashkil etish', 'Full wedding production', 'ClipboardList', 1],
            ['c8', 'veduschiy', 'Ведущий', 'Boshlovchi', 'Host / MC', 'Сценарий и атмосфера зала', 'Zal atmosferasi', 'Hall atmosphere and script', 'Mic', 2],
            ['c10', 'artisty-i-pevtsy', 'Артисты и певцы', 'San’atkorlar', 'Artists & singers', 'Живой вокал для свадьбы', 'Jonli vokal', 'Live vocals', 'Music', 3],
            ['c2', 'fotograf', 'Фотограф', 'Fotosuratchi', 'Photographer', 'Репортаж и семейные портреты', 'Reportaj va portret', 'Reportage and portraits', 'Camera', 4],
            ['c7', 'videograf', 'Видеограф', 'Videograf', 'Videographer', 'Фильм о дне события', 'Tadbir filmi', 'Event film', 'Video', 5],
            ['c1', 'restorany-i-ploschadki', 'Рестораны и площадки', 'Restoranlar va joylar', 'Restaurants & venues', 'Банкетные залы', 'Banket zallari', 'Banquet halls', 'Building2', 6],
            ['c4', 'keytering', 'Кейтеринг', 'Keytering', 'Catering', 'Кухня и сервис', 'Oshxona va servis', 'Kitchen and service', 'Utensils', 7],
            ['c24', 'tsvety-i-floristika', 'Цветы и флористика', 'Gullar', 'Flowers', 'Букет невесты и оформление', 'Kelin guli', 'Bridal bouquet', 'Flower2', 8],
            ['c27', 'dekor-i-oformlenie', 'Декор', 'Dekor', 'Decor', 'Президиум, фотозона, свет', 'Prezidium va fotozona', 'Backdrop and lights', 'Sparkles', 9],
            ['c17', 'svadebnye-platya', 'Свадебные платья', 'Kelin liboslari', 'Wedding dresses', 'Салон и прокат', 'Salon va ijara', 'Salon and rental', 'Gem', 10],
            ['c18', 'svadebnyy-kostyum', 'Костюм жениха', 'Kuyov kostyumi', 'Groom suit', 'Пошив и подгонка', 'Tikish', 'Tailoring', 'Shirt', 11],
            ['c23', 'salon-krasoty', 'Салон красоты', 'Go‘zallik saloni', 'Beauty salon', 'Образ невесты', 'Kelin obrazi', 'Bridal look', 'Sparkle', 12],
            ['c14', 'torty-i-deserty', 'Торты и десерты', 'Tortlar', 'Cakes', 'Свадебный торт', 'To‘y torti', 'Wedding cake', 'CakeSlice', 16],
            ['c11', 'avtomobili-i-transfer', 'Авто и трансфер', 'Avtomobillar', 'Cars & transfer', 'Кортеж', 'Kortej', 'Cortège', 'Car', 17],
            ['c15', 'dj', 'DJ', 'DJ', 'DJ', 'Танцпол и плейлист', 'Raqs maydoni', 'Dance floor', 'Disc3', 18],
            ['c32', 'priglasheniya-i-poligrafiya', 'Полиграфия', 'Poligrafiya', 'Print', 'Карточки и меню', 'Kartochkalar', 'Stationery', 'Mail', 20],
        ];

        foreach ($items as [$code, $slug, $ru, $uz, $en, $dru, $duz, $den, $icon, $order]) {
            Category::query()->updateOrCreate(
                ['code' => $code],
                [
                    'slug' => $slug,
                    'name' => ['ru' => $ru, 'uz' => $uz, 'en' => $en],
                    'description' => ['ru' => $dru, 'uz' => $duz, 'en' => $den],
                    'icon' => $icon,
                    'color' => '#b08a4a',
                    'sort_order' => $order,
                    'is_active' => true,
                ],
            );
        }
    }
}
