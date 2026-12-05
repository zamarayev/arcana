import type { ProductCategorySlug, ShopProduct } from '../domain/types';
import { MEDIA_ASSETS } from './media';

export const PRODUCT_CATEGORIES: { slug: ProductCategorySlug; label: { ru: string; uk: string } }[] = [
  { slug: 'decks', label: { ru: 'Колоды Таро', uk: 'Колоди Таро' } },
  { slug: 'cloths', label: { ru: 'Алтарные ткани', uk: 'Вівтарні тканини' } },
  { slug: 'candles', label: { ru: 'Свечи и ритуал', uk: 'Свічки та ритуал' } },
  { slug: 'journals', label: { ru: 'Дневники', uk: 'Щоденники' } },
];

export const SHOP_PRODUCTS: ShopProduct[] = [
  {
    id: 'prod-obsidian-deck',
    slug: 'obsidian-gold-tarot',
    category: 'decks',
    priceAmount: 1450,
    currency: 'UAH',
    imageUrl: MEDIA_ASSETS.shopTarotDeck,
    name: {
      ru: 'Колода «Ночной Аркан» (78 карт, золотой срез)',
      uk: 'Колода «Нічний Аркан» (78 карт, золотий зріз)',
    },
    description: {
      ru: 'Классическая структура 78 карт в матовом тёмно-синем оформлении с тонким золотым тиснением. Плотный картон 350 г/м², буклет на RU/UK.',
      uk: 'Класична структура 78 карт у матовому темно-синьому оформленні з тонким золотим тисненням. Щільний картон 350 г/м², буклет RU/UK.',
    },
    sellerName: { ru: 'Мастерская «Лунный Шрифт»', uk: 'Майстерня «Місячний Шрифт»' },
    sellerLocation: { ru: 'Киев · Отправка по Европе', uk: 'Київ · Відправлення Європою' },
    externalUrl: 'https://example.org/arcana-catalog/obsidian-deck',
    contactLabel: { ru: 'Перейти к продавцу', uk: 'Перейти до продавця' },
  },
  {
    id: 'prod-velvet-cloth',
    slug: 'indigo-velvet-altar-cloth',
    category: 'cloths',
    priceAmount: 890,
    currency: 'UAH',
    imageUrl: MEDIA_ASSETS.shopAltarCloth,
    name: {
      ru: 'Бархатная скатерть для раскладов «Полночь»',
      uk: 'Оксамитова скатертина для розкладів «Північ»',
    },
    description: {
      ru: 'Плотный хлопковый бархат глубокого индиго с вышитой золотой геометрией 65×65 см. Защищает карты и создаёт спокойное рабочее поле.',
      uk: 'Щільний бавовняний оксамит глибокого індиго з вишитою золотою геометрією 65×65 см. Захищає карти та створює спокійне робоче поле.',
    },
    sellerName: { ru: 'Ателье «Тихий Свод»', uk: 'Ательє «Тихе Склепіння»' },
    sellerLocation: { ru: 'Львов', uk: 'Львів' },
    externalUrl: 'https://example.org/arcana-catalog/velvet-cloth',
    contactLabel: { ru: 'Связаться с мастерской', uk: 'Зв’язатися з майстернею' },
  },
  {
    id: 'prod-solar-astrolabe-journal',
    slug: 'solar-year-linen-journal',
    category: 'journals',
    priceAmount: 620,
    currency: 'UAH',
    imageUrl: MEDIA_ASSETS.solarWheelEmblem,
    name: {
      ru: 'Дневник раскладов и солярного цикла (192 стр.)',
      uk: 'Щоденник розкладів і солярного циклу (192 стор.)',
    },
    description: {
      ru: 'Бумажный дневник с разметкой для 12 персональных месяцев, заметок по раскладам и плотной кремовой бумагой 120 г/м².',
      uk: 'Паперовий щоденник із розміткою для 12 персональних місяців, нотаток до розкладів і щільним кремовим папером 120 г/м².',
    },
    sellerName: { ru: 'Издательство «Тихий Лист»', uk: 'Видавництво «Тихий Аркуш»' },
    sellerLocation: { ru: 'Одесса', uk: 'Одеса' },
    externalUrl: 'https://example.org/arcana-catalog/solar-journal',
    contactLabel: { ru: 'Открыть страницу товара', uk: 'Відкрити сторінку товару' },
  },
  {
    id: 'prod-beeswax-candles',
    slug: 'beeswax-ritual-tapers',
    category: 'candles',
    priceAmount: 380,
    currency: 'UAH',
    imageUrl: MEDIA_ASSETS.heroArcanaAltar,
    name: {
      ru: 'Набор тонких свечей из пасечного воска (12 шт.)',
      uk: 'Набір тонких свічок із пасічного воску (12 шт.)',
    },
    description: {
      ru: 'Натуральный неокрашенный пчелиный воск с мягким медовым ароматом без синтетических отдушек. Время горения — до 90 минут.',
      uk: 'Натуральний нефарбований бджолиний віск із м’яким медовим ароматом без синтетичних ароматизаторів. Час горіння — до 90 хвилин.',
    },
    sellerName: { ru: 'Пасека «Светлый Воск»', uk: 'Пасіка «Світлий Віск»' },
    sellerLocation: { ru: 'Карпаты', uk: 'Карпати' },
    externalUrl: 'https://example.org/arcana-catalog/beeswax-candles',
    contactLabel: { ru: 'Заказать у пасеки', uk: 'Замовити у пасіки' },
  },
];
