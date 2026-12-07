# ARCANA — Руководство по миграции данных (Legacy → v4.0)

## 1. Принципы

Миграция выполняется неразрушающим способом на клиенте (`src/data/knowledge/cardsV4.ts` → `migrateLegacyReadings`, вызывается при `loadReadings()` и `importLocalData()` в `src/infrastructure/storage.ts`):

1. **Сохранение снимков (`interpretationSnapshot`)**: ранее сохранённые пользовательские расклады, заметки (`note`), теги (`tags`), избранное (`isFavorite`) и время создания не перезаписываются новыми трактовками.
2. **Неразрушающий маппинг ID (`LEGACY_ID_MAPPINGS`)**: таблица из 156 соответствий связывает старые ID формата `arcana_v1_ts` (`major-0` .. `major-21`, `pentacles-king` и т.д.) и `tarot-library-arcana.json` (`major-00-fool` .. `pentacles-14-king`) с каноническими ID Knowledge Package v4.0 (`major_00_fool` .. `minor_pentacles_14_king`) и обратно.
3. **Совместимость с UI**: в `ReadingRecord.cards[].cardId` старые форматы (`major-0`, `pentacles-king`) приводятся к каноническому JSON ID (`major-00-fool`, `pentacles-14-king`), а `resolveCardIdToV4` / `knowledgeAdapter` прозрачно принимают все три формата (`major-0`, `major-00-fool`, `major_00_fool`).
4. **Обработка неизвестных ID**: если в импортированном бэкапе встречается нестандартный/неизвестный `cardId`, запись **не удаляется**; создаётся `MigrationIssue` уровня `warning`, а исходный снимок сохраняется.
5. **Традиция и локаль по умолчанию**: для записей без `traditionId` мягко проставляется `'arcana_editorial'`; в настройках `DEFAULT_SETTINGS.preferredTradition = 'arcana_editorial'`.
