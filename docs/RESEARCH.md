# Исследование ARCANA

Сводка по исследованию: 4 декабря 2026 года. Тарифы, версии и лицензии перепроверять перед реализацией.

## Продуктовые аналоги
- **Labyrinthos** — каталог раскладов, кастомизация, дневник, обучение и работа с колодами. https://app.labyrinthos.co/ и https://labyrinthos.co/
- **Biddy Tarot** — структурированная энциклопедия 78 карт, прямые/перевёрнутые значения, символика и обучение. https://www.biddytarot.com/
- **Golden Thread Tarot** — самоанализ, дневник и рефлексия. https://goldenthreadtarot.com/
- **Tarot.com** — широкий каталог чтений и эзотерического контента. https://www.tarot.com/

Вывод: объединить практику и гибкость Labyrinthos, энциклопедию Biddy Tarot, рефлексию Golden Thread и широкий контентный подход Tarot.com; не копировать их материалы.

## Соляр
Единой общепринятой методики солярного Таро не установлено. Встречаются расклады на день рождения/новый личный цикл, 12 месяцев и схемы 12 домов. 12 домов и 12 месяцев — разные модели. Рабочая модель ARCANA: 13 карт — центральная тема года и 12 персональных месяцев от дня рождения до следующего дня рождения. Это конфигурируемая продуктовая модель, не утверждение о единственной школе. Астрологический соляр — отдельный модуль.

Материалы для дальнейшей проверки: https://lunarcana.com/ ; https://www.tarot.com/ ; https://www.marykgreer.com/ .

## Технологии и официальная документация
- Vite: https://vite.dev/
- vite-plugin-pwa: https://vite-pwa-org.netlify.app/
- PWA / Service Workers: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps
- i18next: https://www.i18next.com/ ; https://react.i18next.com/
- Supabase pricing/docs: https://supabase.com/pricing ; https://supabase.com/docs
- Supabase RLS: https://supabase.com/docs/guides/database/postgres/row-level-security
- Cloudflare Pages: https://pages.cloudflare.com/ ; https://developers.cloudflare.com/pages/
- IndexedDB: https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API
- Dexie.js: https://dexie.org/
- Storage API: https://developer.mozilla.org/en-US/docs/Web/API/Storage_API
- Background Sync: https://developer.mozilla.org/en-US/docs/Web/API/Background_Synchronization_API
- Vitest: https://vitest.dev/ ; Playwright: https://playwright.dev/
- Directus: https://directus.io/ ; Strapi: https://strapi.io/
- PostHog pricing: https://posthog.com/pricing
- Resend pricing: https://resend.com/pricing

## Технологические выводы
React + TypeScript + Vite и PWA plugin подходят как исходный frontend-кандидат; i18next — для RU/UK. Supabase/PostgreSQL — предварительный backend-кандидат благодаря реляционной модели, Auth, Storage и RLS. Cloudflare Pages — кандидат для статического frontend. IndexedDB/Dexie — локальная БД, Cache Storage — восстановимый кеш. Vitest и Playwright — тестирование. PostgreSQL FTS — поиск на старте. Supabase Studio достаточно для раннего управления; отдельную CMS не добавлять без необходимости.

## Авторские права
Открытый набор данных может быть полезен для изучения структуры, но не импортировать его автоматически. Проверять лицензию каждого текста и изображения, требования атрибуции и территориальное действие. Статус оригинального произведения public domain не означает автоматически свободные права на любую позднюю перекраску, фотографию или скан.

## Безопасность
RLS на клиентски доступных таблицах; минимальные GRANT; service-role только на сервере; приватные записи отдельно от публичного контента; резервирование БД и Storage раздельно; минимизация данных; никакого приватного содержимого в аналитике и логах.

## Ограничения исследования
Аналоги показывают UX-паттерны, но не доказывают коммерческую эффективность. Тарифы меняются. Юридический статус изображения зависит от файла, автора, страны и срока охраны. Перед реализацией повторно проверить официальные тарифы, лицензии и версии.
