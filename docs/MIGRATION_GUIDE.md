# ARCANA — Руководство по миграции данных (Legacy → v4.2)

## 1. Принципы

Миграция выполняется неразрушающим способом на клиенте (`src/data/knowledge/legacyCardIdMap.ts` + `src/data/knowledge/cardsV4.ts` → `migrateLegacyReadings`, вызывается в `src/infrastructure/storage.ts` при `loadReadings()`, `loadReadingsFromFallback()`, `exportAllLocalData()` и `importLocalData()` только если в записи действительно есть устаревший `cardId`):

1. **Сохранение снимков (`interpretationSnapshot` / `interpretationSnapshots`)**: ранее сохранённые пользовательские расклады, заметки (`note`), теги (`tags`), избранное (`isFavorite`) и время создания не перезаписываются новыми трактовками.
2. **Облегчённый синхронный маппинг ID (`legacyCardIdMap.ts` + `LEGACY_ID_MAPPINGS`)**: таблица из 156 соответствий выделена из тяжёлого JSON-чанка `tarot-library-arcana`, чтобы старт `storage.ts` не подтягивал энциклопедию в основной бандл.
3. **Отказоустойчивость при чтении, экспорте и импорте**: сбой миграции не приводит к потере истории или пустому экспорту — `loadReadings`, `loadReadingsFromFallback` и `exportAllLocalData` логируют `console.warn` и возвращают исходные немигрированные записи, а `importLocalData` учитывает ошибку отдельной записи в `failedCount` без срыва остального батч-импорта.
4. **Обработка неизвестных ID**: если в импортированном бэкапе встречается нестандартный/неизвестный `cardId`, запись **не удаляется**; создаётся `MigrationIssue` уровня `warning`, а исходный снимок сохраняется.
5. **Традиция и локаль по умолчанию**: для записей без `traditionId` мягко проставляется `'arcana_editorial'`; в настройках `DEFAULT_SETTINGS.preferredTradition = 'arcana_editorial'`.
