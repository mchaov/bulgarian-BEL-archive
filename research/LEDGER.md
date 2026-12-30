# Contribution ledger

One answer key can help verify an entire paper. Start with an example below or [choose a competition](COVERAGE.md) you know. You can [share a lead](#share-a-lead) without installing any tools.

## Where you can help

More evidence is needed for **6 papers** covering **4 numbered questions or subparts**.

| What you can help with | Papers | Questions or subparts | Competition brief and example paper ID |
| --- | ---: | ---: | --- |
| Find the original wording and choices | 0 | 0 | — |
| Find the passage or poem used in the paper | 0 | 0 | — |
| Find the original image, diagram or answer layout | 0 | 0 | — |
| Confirm the event date or period from an organizer’s notice | 0 | 0 | — |
| Find an official answer key for the exact paper | 1 | 2 | [Аз и буквите](competitions/AB.md) · `AB-2024-MAIN-3` |
| Find the organizer’s marking criteria | 0 | 0 | — |
| Supply a clearer copy or an official correction | 1 | 2 | [Обичам те, българска реч!](competitions/OBR.md) · `OBR-2019-MAIN-1` |
| Find a complete paper to confirm its question numbers | 4 | Unknown | [Аз и буквите](competitions/AB.md) · `AB-2025-MAIN-1` |

A paper can appear in several rows. Each question or subpart counts once per paper, even if both the register and the review queue list it. The totals exclude closed investigations and make no estimate for unknown numbering.

## Published questions needing review

Please check **5 published positions** for a correction or official grading evidence. These positions are separate from unpublished gaps. Select the paper ID to inspect its edition.

| Paper | Position | Evidence needed |
| --- | --- | --- |
| [LYUB-2026-MAIN-2](../compiled/LYUB/2026.json) | 13 | Conflict — The prompt requests 12 words. The official key lists 14 and does not specify which 12 are required. |
| [LYUB-2026-MAIN-2](../compiled/LYUB/2026.json) | 15 | Conflict — The key lists the words in a different order and gives singular „грЪмотевица“ for the plural „гр.....мотевици“. The key to question 16 uses the plural. |
| [LYUB-2026-MAIN-7](../compiled/LYUB/2026.json) | 21 | Unavailable — The official key gives only the label “Задача за създаване на текст” without an answer or grading criteria. |
| [LYUB-2026-MAIN-11](../compiled/LYUB/2026.json) | 11 | Conflict — The instruction asks for the character and the author, but the table has columns for the quotation, character and title. The key supplies speakers for rows 1 and 4 and titles for rows 2 and 3. It gives no authors. The first title is printed as „Железниият светилник“. Review manually. |
| [LYUB-2026-MAIN-11](../compiled/LYUB/2026.json) | 21 | Unavailable — The official key only says „Задача за създаване на текст“. It supplies no answer, example or scoring criteria. |

## Where open work lives

- **Missing or unclear questions.** Look up the paper ID in the [paper registers](../sources/papers/) or the `queue` in [tracking.json](tracking.json). The `reason` and `next` fields explain the gap and what would resolve it. Browse [pending numbers](OUTSTANDING.md#pending-paper-numbers) by competition.
- **Upcoming work.** The [event calendar](events.json) tracks 0 announcements and 7 other follow-ups. Check the [next review dates](COVERAGE.md) and share a new paper, key or correction from the organizer.
- **Source leads.** The [tracking file](tracking.json) holds 72 leads under `unreviewed`. Check [past decisions](../sources/scouting.json) before suggesting a link. The follow-up report lists [1 pages to inspect](OUTSTANDING.md#sources-to-inspect) and [0 queued documents](OUTSTANDING.md#queued-documents).
- **Published questions.** The [evidence summary](OVERVIEW.md#grading-evidence) covers keys, examples and marking criteria. The [external citations](OUTSTANDING.md#external-citations) list covers 0 URLs without a confirmed local copy.

## Share a lead

[Open an issue](https://github.com/mchaov/bulgarian-BEL-archive/issues/new) with the paper ID or competition, year, round, grade and variant. Include the question number, a public link, page number and what the evidence confirms. Leave out personal data and private links.

For changes to the archive, follow the [contribution guide](../CONTRIBUTING.md). The ledger is generated from the records above. Run `npm run report` after review and `npm run verify` to check it.
