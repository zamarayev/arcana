# ARCANA — Источники, утверждения и лицензии

Все источники и утверждения зафиксированы в `src/data/knowledge/sourcesAndClaims.ts` и зеркалируются в `public/assets/aistudio/sources_registry_a386a6da.json` со строгой проверкой паритета (`validateSourcesRegistryParity` по `id`, `title`, `author`, `year`/`date`, `sourceType` и `url`). В пользовательском интерфейсе весь блок происхождения, утверждений и источников скрыт флагом `SHOW_PROVENANCE_UI = false` (`BATCH 10.1`), а ссылки `<a href={src.url}>` и строки `license` также замаскированы внутри `ProvenanceFooter.tsx` и `EncyclopediaView.tsx`.

## 1. Зарегистрированные источники (`SOURCES` — 17/17)

В `BATCH 10.2` из `SOURCES` и `sources_registry_a386a6da.json` (`20 → 17`) удалены три дубликата, а все ссылки в модулях перенаправлены на канонические записи без переноса метаданных из удалённых записей:
- `src-golden-dawn-regardie` → `src-regardie-gd-1940`
- `src-jung-archetypes` → `src-jung-1959`
- `src-french-occult-levi-papus` → `['src-levi-1854', 'src-papus-1892']`

| ID | Автор | Название | Год | Тип | Формулировка `license` в реестре (статус D-004) |
|---|---|---|---:|---|---|
| `src-waite-1910` | Arthur Edward Waite | The Pictorial Key to the Tarot | 1910 | `historical_book` | Public Domain (historical text) |
| `src-book-t-1912` | Hermetic Order of the Golden Dawn (S. L. MacGregor Mathers / R. W. Felkin; publ. A. Crowley) | Book T / A Description of the Cards of the Tarot (The Equinox I(8)) | 1912 | `esoteric_treatise` | Public Domain (1912 Equinox publication of order manuscript) |
| `src-regardie-gd-1940` | Israel Regardie | The Golden Dawn (1940 edition corroboration) | 1940 | `esoteric_treatise` | Reference citation only (historical attribution; URL требует проверки) |
| `src-crowley-thoth-1944` | Aleister Crowley; cards painted by Frieda Harris | The Book of Thoth | 1944 | `esoteric_treatise` | Reference citation only (original concise paraphrase) |
| `src-marseille-converse` | Historical Tarot de Marseille lineage (Conver / Camoin / Jodorowsky reference) | Tarot de Marseille — classical woodcut and pip tradition | 1760 | `historical_book` | Public Domain (historical deck iconography) · *оставлено без изменений: опечатка `converse`/`conver`, смешанное авторство, тип `historical_book` (`NEEDS_OWNER_DECISION` #7)* |
| `src-marseille-bnf-1639` | Philippe Vachier (Bibliothèque nationale de France collection) | Jeu de tarot de Philippe Vachier | 1639 | `historical_book` | Museum primary object record (BnF) |
| `src-marseille-bnf-1734` | Jean-François Tourcaty (Bibliothèque nationale de France catalogue) | Jeu de tarot à enseignes italiennes, dit de Marseille, avec mentions divinatoires manuscrites | 1734 | `historical_book` | Museum primary object record (BnF) |
| `src-dummett-1981` | Michael Dummett | Origins of Tarot | 1981 | `historical_book` | Scholarly secondary citation |
| `src-etteilla-1783` | Jean-Baptiste Alliette (Etteilla) | Manière de se récréer avec le jeu de cartes nommées Tarots | 1783 | `historical_book` | Public Domain (historical text) · *URL `gallica.bnf.fr` требует уточнения* |
| `src-pooley-2023` | William G. Pooley | Paper tools for broken hearts: fortune-telling with cards in France, c. 1803–1937 | 2023 | `historical_book` | Peer-reviewed secondary historiography citation |
| `src-levi-1854` | Éliphas Lévi (Alphonse-Louis Constant) | Dogme et rituel de la haute magie / Transcendental Magic | 1854 | `esoteric_treatise` | Public Domain (historical text) |
| `src-papus-1892` | Papus (Gérard Encausse); English translation A. P. Morton | The Tarot of the Bohemians / Le Tarot des Bohémiens | 1892 | `esoteric_treatise` | Public Domain (historical translation) |
| `src-jung-1959` | C. G. Jung | The Archetypes and the Collective Unconscious (Collected Works 9i) | 1959 | `psychological_work` | Conceptual reference only (modern reflective lens, not Tarot manual) · *поисковый URL требует проверки* |
| `src-neher-1996` | Andrew Neher | Jung's Theory of Archetypes: A Critique | 1996 | `psychological_work` | Peer-reviewed critical scholarship citation |
| `src-arcana-library-v1` | ARCANA Editorial | tarot-library-arcana.json (v1.0.0) | 2026 | `dataset_module` | CC BY-SA 4.0 (ARCANA editorial texts) · *не подтверждено по D-004* |
| `src-arcana-expansion-v1` | ARCANA Editorial | tarot-expansion-arcana.json / ARCANA_Module_Data (v1.1.0) | 2026 | `dataset_module` | CC BY-SA 4.0 (ARCANA editorial texts) · *не подтверждено по D-004* |
| `src-arcana-editorial-v4` | ARCANA Editorial | ARCANA Knowledge Package v4.0 Editorial Specification & Solar Model | 2026 | `editorial_document` | CC BY-SA 4.0 (ARCANA editorial texts) · *не подтверждено по D-004* |

## 2. Прослеживаемость утверждений (`CLAIMS` — 12/12)

Зарегистрировано 12 базовых утверждений (`claim-editorial-core`, `claim-rws-symbolism`, `claim-gd-correspondences`, `claim-gd-book-t-supplement`, `claim-thoth-tzaddi-swap`, `claim-marseille-pip`, `claim-etteilla-lineage`, `claim-french-occult-lineage`, `claim-jungian-lens-disclaimer`, `claim-solar-arcana-methodology`, `claim-numerology-editorial`, `claim-arcana-expansion-rules`), а также детализированные `provenance` и `contextProvenance` на записях v4.1/v4.2 (`origin`, `confidence`: `high | medium | low | unverified`, `editorialStatus` и `sourceRefs`).

## 3. Политика в отношении внешних медиа-ассетов (`D-004`)

- **Иллюстрации карт и обложки:** хранятся в `src/assets/images/` (`89` исходных JPG) и оптимизированных копиях `src/assets/images-webp/` (`83` WebP-файла, подключённых в `src/data/media.ts`); происхождение — генерация в Google AI Studio, юридическая финализация открыта по `D-004`. `15` неиспользуемых `.jpg` файлов в `public/assets/aistudio/` удалены в `BATCH 10.1`.
- **Фоновое аудио:** используется `public/audio/reiki.mp3`; файл `public/audio/app_music3.mp3` отключён в `vite.config.ts` и ожидает решения владельца об удалении или архивировании.
- **Общая лицензия репозитория и текстов:** правовой статус проекта и формулировка `CC BY-SA 4.0` (присутствующая в `src/data/tarotLibrary.ts`, `sourcesAndClaims.ts`, `EncyclopediaView.tsx`) не подтверждены до явного решения владельца по `docs/DECISIONS.md` (`D-004`).
