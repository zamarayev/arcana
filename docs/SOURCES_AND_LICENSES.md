# ARCANA — Источники, утверждения и лицензии

Все источники и утверждения зафиксированы в `src/data/knowledge/sourcesAndClaims.ts` без вымышленных URL, DOI или номеров страниц.

## 1. Зарегистрированные источники (`SOURCES`)

| ID | Автор | Название | Год | Тип | Лицензия |
|---|---|---|---|---|---|
| `src-waite-1910` | Arthur Edward Waite | The Pictorial Key to the Tarot | 1910 | `historical_book` | Public Domain (historical text) |
| `src-golden-dawn-regardie` | Israel Regardie | The Golden Dawn | 1937 | `esoteric_treatise` | Reference citation only |
| `src-crowley-thoth-1944` | Aleister Crowley | The Book of Thoth | 1944 | `esoteric_treatise` | Reference citation only |
| `src-marseille-converse` | Conver / Camoin / Jodorowsky reference | Tarot de Marseille — classical woodcut and pip tradition | 1760 | `historical_book` | Public Domain (historical iconography) |
| `src-etteilla-1783` | Jean-Baptiste Alliette (Etteilla) | Manière de se récréer avec le jeu de cartes nommées Tarots | 1783 | `historical_book` | Public Domain (historical text) |
| `src-french-occult-levi-papus` | Éliphas Lévi & Papus | French Occult Tarot corpus | 1889 | `esoteric_treatise` | Public Domain (historical treatises) |
| `src-jung-archetypes` | C. G. Jung | The Archetypes and the Collective Unconscious (CW 9i) | 1959 | `psychological_work` | Conceptual reference only |
| `src-arcana-library-v1` | ARCANA Editorial | `tarot-library-arcana.json` (v1.0.0) | 2026 | `dataset_module` | CC BY-SA 4.0 (ARCANA editorial texts) |
| `src-arcana-expansion-v1` | ARCANA Editorial | `ARCANA_Module_Data` / `tarot-expansion-arcana.json` (v1.1.0) | 2026 | `dataset_module` | CC BY-SA 4.0 (ARCANA editorial texts) |
| `src-arcana-editorial-v4` | ARCANA Editorial | ARCANA Knowledge Package v4.0 Specification & Solar Model | 2026 | `editorial_document` | CC BY-SA 4.0 (ARCANA editorial texts) |

## 2. Прослеживаемость утверждений (`CLAIMS`)

Каждая содержательная сущность (трактовки, символы, психологические профили, соответствия, нумерология, матрица двора, правила синтеза и модель Соляра) ссылается на минимум один проверенный `Claim` через `claimRefs`. Каждый `Claim` обязан иметь непустой массив `sourceRefs`, явное происхождение (`origin`: `primary_source | secondary_source | traditional_attribution | editorial_interpretation | academic_research | unverified_hypothesis`) и уровень надёжности (`confidence`: `high | medium | low | unverified`).

## 3. Политика в отношении внешних ассетов

- Изображения колоды Rider–Waite–Smith в `public/assets/tarot/*` относятся к исторической колоде 1909–1910 гг.
- Итоговая юридическая финализация общей лицензии репозитория остаётся открытым пунктом для владельца (см. `docs/DECISIONS.md` D-004).
