# Archive data model

Each question has a stable ID. A reader can follow a position on a particular paper to its question, supporting texts and images, then check the organizer’s evidence for that appearance. One story can support many questions. A recurring question can have a different key in a later edition.

## Where each record lives

Format 1 requires the [WEB-21.1 print fields](printing.md) on problems, presentation overrides, pictured choices, materials and assessments. The legacy image lists retain evidence. Only a use's `print.images` approves individual assets for display.

| Record | Canonical location | Identity |
| --- | --- | --- |
| Competition | [catalog/competitions.json](../catalog/competitions.json) | Uppercase code with the supported rounds and audiences |
| Collection | [catalog/collections.json](../catalog/collections.json) | Positive integer ID, Bulgarian name and optional `schoolGrade` |
| Skills and response types | [classifications](../catalog/classifications.json) and [response types](../catalog/response-types.json) | Stable text IDs from the [classification guide](classification.md) |
| Paper | [`sources/papers/<code>.json`](../sources/papers/) | Unique paper ID covering the event, round, group and variant |
| Edition | `compiled/<code>/<year>.json` | One file per competition and event year, including all its reviewed rounds and variants |
| Original file | [sources/documents.json](../sources/documents.json) and `raw/` | SHA-256 of the original bytes, all known URLs and provenance |
| Illustration | [assets/manifest.json](../assets/manifest.json) and `assets/<code>/<year>/` | Logical asset ID linked to the file, dimensions, checksum and Bulgarian description |
| Research | [events](../research/events.json), [tracking](../research/tracking.json), [monitored pages](../sources/websites.json) and [decisions](../sources/scouting.json) | Current follow-ups by series, event, URL, paper or position |

Store UTF-8 JSON with two-space indentation and forward slashes in relative paths. The current format version is 1. The [JSON Schemas](../schemas/) define allowed fields. Keep source text, personal names of credited authors and printed labels in their original language.

## Paper and position

Every catalog entry has a [paper register](../schemas/paper.schema.json), possibly empty. Each paper records its `year`, `roundCode`, `collectionIds` and ordered `positions`. A combined file can contain several papers, and one paper can have several originals. Assign all verified audiences once on the paper. Use `schoolGrade` for a school grade lookup. Do not derive it by parsing an ID.

Record the event day in `date` or a documented `period` with `year` and either `month`, `season` or both `start` and `end`. Retain the source’s human-readable `dateLabel`. Use the event year for the edition, even if the PDF was uploaded later. A paper lacking a verified date or period can stay in research.

A position is a string, so labels such as `13а` survive sorting and export. Use the paper’s sequence. Preserve the printed number in `appearance.number`. A published position links to a `problemId`. Its register status is `published` on the primary appearance and `duplicate` on every repeat. Record question and grading locators for reconciliation. Keep unresolved positions under their actual numbers with reasons and next steps. An empty positions array represents unconfirmed numbering, never a guess at the length of a paper.

## Edition and appearance

Read the [edition schema](../schemas/edition.schema.json) together with the [problem](../schemas/problem.schema.json) and [appearance](../schemas/appearance.schema.json) schemas.

1. `materials` holds reusable passages and instructions. Each record has an edition-local `id`, `text`, one `documentId` and one-based file `pages`. Retain `credit` and image IDs when applicable.
2. `problems` holds the canonical records introduced by the edition. Each has a globally unique `id`, a descriptive `title`, `skills`, `statement` and `responseType`. Include ordered `choices`, `materialIds` and `images` when required. A choice can reference its own image.
3. `appearances` links each published pair of `paperId` and `position` to a problem. Exactly one appearance per problem has `primary: true`. Keep the assessment and citations on each appearance, including repeats.

To read a position, resolve its problem across **all** editions. Use the appearance’s complete `presentation` if present, otherwise the canonical problem. Resolve the resulting `materialIds` in the edition of the appearance. When a repeat uses a new local passage ID or new options, supply the whole presentation, including its response type and relevant images. A change of question meaning requires a separate ID. Compare the passage and task together before deciding.

`dependsOn` names earlier published positions on the same paper in reading order. For Любословие 2026 grade 2, position 16 uses the pupil’s work at position 15. Record `["15"]` on appearance 16. A passage shared by two independent questions belongs in `materials`. Displaying an earlier official answer as part of the prompt would reveal it.

The [source rules](sources-and-attribution.md) specify citation roles, URLs, local document matching and attribution. The [editorial guide](editorial-guidelines.md) explains how `assessment.basis`, `assessment.mode` and explanations differ, with a [worked example](editorial-guidelines.md#worked-example).

## Combined export

`npm run export` validates the archive and writes `dist/archive.json`. The [export schema](../schemas/export.schema.json) covers the four catalogs, original and asset inventories, paper registers, editions, counts and a payload digest. Source-file schema links are omitted. Relative paths still refer to the archive root. The research queue, session files and binary contents remain separate.

The exporter computes `sha256` over the UTF-8 bytes of `JSON.stringify(payload)` before inserting that field. Preserve object key order when checking it. The digest of the formatted file differs from the payload digest. Run `npm run export -- --check` to test the entire file against a new in-memory export.

Counts distinguish canonical problems, appearances, repeats, alternate presentations and unique problem–collection memberships. `pendingPositions` counts numbered register positions without appearances. The [ledger](../research/LEDGER.md) also considers queue-only gaps and records papers of unknown length separately. See the [developer guide](../developer.md#use-the-functions) for executable examples.
