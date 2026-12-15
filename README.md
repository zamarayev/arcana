# ARCANA

**ARCANA** — mobile-first PWA-платформа Таро и эзотерических практик.

Проект создаётся поэтапно: бесплатный MVP без платежей и обязательных платных сервисов, с архитектурой, рассчитанной на последующее развитие и масштабирование.

## Принципы
- Сначала проектирование и проверка решений, затем реализация.
- MVP должен запускаться с нулевым обязательным бюджетом.
- Русский и украинский языки обязательны.
- Безопасность, приватность и минимизация данных — требования первого этапа.
- Каталог раскладов и контент должны расширяться без переписывания ядра.
- Локальное хранение и офлайн-режим — часть базовой архитектуры.
- Платежи, AI и коммерческие функции подключаются отдельными модулями и только после отдельного согласования.

## Документация
- [Концепция](docs/CONCEPT.md)
- [Исследование](docs/RESEARCH.md)
- [Архитектура](docs/ARCHITECTURE.md)
- [Техническое задание](docs/TECHNICAL_SPEC.md)
- [Безопасность](docs/SECURITY.md)
- [Расходы](docs/COSTS.md)
- [Дорожная карта](docs/ROADMAP.md)
- [Модель контента](docs/CONTENT_MODEL.md)
- [Методология Knowledge v4.2](docs/METHODOLOGY.md)
- [Источники и лицензии](docs/SOURCES_AND_LICENSES.md)
- [Словарь данных](docs/DATA_DICTIONARY.md)
- [Миграция данных](docs/MIGRATION_GUIDE.md)
- [Отчёт валидации](docs/VALIDATION_REPORT.md)
- [Журнал изменений](docs/CHANGELOG.md)
- [Решения проекта](docs/DECISIONS.md)
- [Пул подготовки традиций](docs/TRADITIONS_PREPARATION_POOL.md)

## Статус
Рабочий offline-first прототип (React 19, Vite, TypeScript, Tailwind CSS 4, локальные шрифты `@fontsource/cormorant-garamond` и `@fontsource/manrope`) с поддержкой трёх языков (`ru`, `uk`, `en`), локальным хранением данных в IndexedDB с резервом в `localStorage` и автоматической сверкой (`src/infrastructure/storage.ts`), offline-first PWA service worker на базе `vite-plugin-pwa` / Workbox, code-splitting вторичных экранов (`React.lazy`) и интегрированной асинхронно подгружаемой базой знаний **ARCANA Knowledge Package v4.2** (78 карт в 83 WebP-ассетах, 39 раскладов, 11 категорий ежедневной карты, 13-карточный Соляр ARCANA с локальной календарной границей, 3 424 тематических контекста, 416 символов, 156 психопрофилей, 501 соответствие, 94 правила AST-синтеза и клиентский шаблон синтез-промпта без платных AI-API). В пользовательском UI активны две базовые системы (`ARCANA` и `Classic RWS`); остальные `6` традиций из базы знаний временно скрыты в пул подготовки до завершения редакционной и источниковедческой проверки (см. [TRADITIONS_PREPARATION_POOL.md](docs/TRADITIONS_PREPARATION_POOL.md) и [D-006](docs/DECISIONS.md#d-006--пул-подготовки-дополнительных-традиций-batch-112)). Витрина магазина работает как некликабельная демо-витрина до подтверждения реальных URL продавцов; бэкенд и облачная синхронизация не подключены.

## Команды
Команды берутся из `package.json`:

```bash
npm install      # или npm ci (синхронизирован package-lock.json; bun.lock также сохранён в репозитории)
npm run dev      # запуск dev-сервера (vite --host 0.0.0.0 --port 3000)
npm run build    # production-сборка (vite build + генерация sw.js)
npm run preview  # предпросмотр сборки (vite preview --host 0.0.0.0 --port 3000)
npm run lint     # проверка типов TypeScript (tsc --noEmit)
npm run test     # запуск unit- и интеграционных тестов (vitest run)
```

## Лицензия
Лицензия проекта пока не определена. Не считать код, тексты и изображения распространяемыми под открытой лицензией до отдельного решения владельца.

> **Расхождение (`D-004`):** в данных библиотеки и реестра (`src/data/tarotLibrary.ts`, `src/data/knowledge/sourcesAndClaims.ts`, `public/assets/aistudio/sources_registry_a386a6da.json`) и в нижней сноске карты (`src/views/EncyclopediaView.tsx`) присутствуют неподтверждённые строки `'Public Domain ...'` и `'CC BY-SA 4.0 ...'`, требующие решения владельца. До утверждения `D-004` и проверки внешних URL в `src/components/ProvenanceFooter.tsx` вывод `license` и кликабельных ссылок на источники скрыт в UI (см. [D-004](docs/DECISIONS.md)).
