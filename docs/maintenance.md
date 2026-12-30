# Maintaining the archive

Start in the archive root with a clean baseline. Install the locked tools with `npm ci` and run `npm run verify`. Work on one review at a time. Use `npm.cmd` for PowerShell commands with flags. The [developer guide](../developer.md) lists the commands and reusable functions.

Follow the [print contract](printing.md) before marking a position verified. Run `npm run print:report -- --overlay .work/<run>/staged` on the proposed records. Inspect new crops, mixed audiences, shared readings, prerequisites and public grading notes against the originals.

## 1. Research the source

Read the [survey](../research/survey.md), [competition brief](../research/competitions/), [coverage](../research/COVERAGE.md), [follow-up list](../research/OUTSTANDING.md) and [paper register](../sources/papers/). Compare any new URL with [scouting decisions](../sources/scouting.json) and the [original inventory](../sources/documents.json).

The [discovery skill](../.agents/skills/scan-contest-sources/SKILL.md) hands off a watch list and a decision log. It stops before the commands below. Human contributors can make the same two edits. Keep one decision per competition and normalized URL. Check the actual paper before recording its year and round. A new host needs approval for that series. List an additional file host only in `documentHosts` and queue each selected document individually. Retain the original discovery date. Advance `queuedOn` only for evidence of a possible revision.

## 2. Run a focused check

```sh
npm run check -- --series LYUB --year 2026 --round MAIN
```

Omit a filter to widen the scope. A check visits the configured pages and records candidate links without fetching the linked papers. Check the output against the organizer’s own labels. Year and round detection can miss information available only inside the file. The command creates `.work/YYYY-MM-DD-NN/findings.json` using the Sofia date. Replace `2027-03-10-01` in every example with the ID it prints.

A `checked` page yielded recognizable links. Record a `manualReview` with `date` and `note` on a `manual` result after reading the page. A failed request leaves the previous successful check intact. Retry outstanding pages with `npm run check -- --run 2027-03-10-01`. Start a new session to change filters, pick up a new watch list or refresh successful pages. A source-only review can record a new notice or an unsuccessful search without adding questions.

### Shared examination catalogue

For NVO and DZI use the same local clone of [ivandavidov/nvo](https://github.com/ivandavidov/nvo). Keep it beside this repository as `../nvo` or pass its directory with `--nvo-repo`. Refresh the clone before checking for updates. The check reads committed files at its current HEAD and leaves the clone unchanged.

```sh
npm run check -- --series NVO --round MODEL
npm run check -- --series DZI --nvo-repo ../nvo
```

The reader compares the БЕЛ rows in `data/mon/exam-tests.csv` with `docs/api/v1/tests.json`. Findings record the revision, CSV checksum and individual test metadata. Missing clones, unrecognized origins and mismatched indexes produce a failed check. An offline review skips the reader.

Review new links and those marked `revised` against the corresponding ministry original. Save the reviewed row's `catalogue.fingerprint` as `catalogueFingerprint` in its scouting decision. Update `queuedOn` when a replacement needs capture. A changed catalogue entry alone cannot establish that the original bytes have changed. The catalogue's answer flag is a hint. Inspect the grading for each position.

## 3. Capture selected originals

Confirm the file belongs to this competition and session. Substitute the exact eligible public URL from the check in this example.

```sh
npm run archive -- --run 2027-03-10-01 --series LYUB --url "PUBLIC_DOCUMENT_URL"
```

For supplied originals, `npm run check -- --offline --series OBEL` snapshots the current watch list and queued documents without recording a new page check. Use the resulting session ID. Add `--file "local-file.pdf"` to the archive command to import bytes for an eligible direct URL without fetching it. The receipt stores the basename and omits the private path.

When only the public index is known, use `--referrer "PUBLIC_INDEX_URL" --file "local-file.pdf"` in place of `--url`. This requires a monitored index for the series and a session without year or round filters. Keep `urls` empty on the original, record the index in `referrers` and preserve the original filename. Cite the index without a page fragment. Include the filename in the label, the exact `documentId`, and the pages for a paginated file. Use `questionDocumentId` and `keyDocumentId` on review rows to distinguish files sharing a URL.

The command writes a checksum-named download in the session and records the URL, digest and byte count. It rejects unsafe redirects, mismatched formats and oversized files. For changed content at an old URL, keep both versions. For identical bytes, reuse the existing document and add the source alias. Check document type, page count, publisher, reuse terms and attribution by hand. Keep the original unchanged. Follow [sources and attribution](sources-and-attribution.md) for image crops, attachments and page references.

## 4. Fill in the findings

Preserve the check’s scope, page snapshots, candidates and download receipts. Use `notes` for a series follow-up with `series`, `url`, `note` and `nextCheck`. In `events` also supply `year`, `round`, `period`, `status` and `expectedPapers`. Use `null` for an unknown count. Recording an event as published closes the whole event, so keep a partially reviewed edition open.

Add each reviewed paper to `papers` with `paperId`, `series`, `collectionIds`, `round`, `period`, `url`, `status`, `numbers` and `positions`. The period is the displayed date or period from the register. Use `numbers: null` and `positions: []` with `reason` and `next` if the numbering is unknown. Otherwise list all printed positions in order as strings, including earlier published or pending numbers.

The following row illustrates the first review of [ASB grade 3, question 3](editorial-guidelines.md#worked-example). For a later review use the status appropriate to that change.

```json
{
  "position": "3",
  "status": "verified",
  "action": "add",
  "id": "ASB-2026-3-03",
  "question": "Аз съм българче, 3. клас, №3, с. 2",
  "questionUrl": "https://smb-pleven.com/wp-content/uploads/2026/03/Tema_3klas_2026_Az_sam_balgarche.pdf#page=2",
  "key": "Аз съм българче, 3. клас, №3, с. 5",
  "keyUrl": "https://smb-pleven.com/wp-content/uploads/2026/03/Tema_3klas_2026_Az_sam_balgarche.pdf#page=5",
  "basis": "official-key",
  "mode": "direct",
  "duplicateCheck": "Compared the story, prompt and choices with the other reviewed papers.",
  "visuallyChecked": true
}
```

| Outcome | What to record |
| --- | --- |
| New problem or repeat | `verified` with `add` for a new ID or `repeat` with an existing ID. Match citation labels, URLs, basis and mode exactly. The paper must be `reviewed`. |
| Correction | `verified` with `correct`, `previous` and `reason`. Keep the ID and paper position. Include every appearance affected by a shared text, inherited presentation or earlier answer. |
| Existing position unchanged | `published` or `duplicate` with the existing `id`. |
| Unresolved | Use `missing-paper`, `missing-key`, `missing-passage`, `missing-image`, `missing-criteria`, `missing-date`, `ambiguous` or `excluded` with `reason` and `next`. These stay visible in research. |
| Still being reviewed | `pending` with `reason` and `next`. Complete the review or separate it before preparing a batch. |

For a complete question with unavailable guidance use `basis: "unavailable"`, `mode: "human-assessment"` and a review `reason`. If an independent answer is appropriate, record `missingEvidence` and `checkedUrls` instead of an official key link. Follow the [grading rules](editorial-guidelines.md#record-grading-evidence).

Count a published question as complete even when grading guidance is unavailable. Keep source discrepancies and grading notes on the appearance. The [ledger](../research/LEDGER.md#optional-grading-notes) summarizes them separately. Close an event once all its known papers are complete. Keep it open if a paper or essential material such as a retelling passage is missing.

## 5. Prepare and inspect the proposed files

Use `.work/<run>/staged/` as a mirror of the paths being changed. For an updated JSON file include its complete contents. Add only the originals and PNGs required for this change. The tools read unchanged files from the live archive. Keep scratch work outside `staged`.

Update the affected inventories, register and [edition](data-model.md). Review compares the proposed positions against the findings. Preparation generates updated tracking, events and reports in the session. It freezes the file list and hashes in `batch.json`.

```sh
npm run review -- --run 2027-03-10-01
npm run review -- --run 2027-03-10-01 --prepare
npm run publish -- --run 2027-03-10-01 --dry-run
npm run report -- --overlay .work/2027-03-10-01/staged --check
```

Inspect the file list, changed positions, passage and image references, grading evidence and outstanding discrepancies. The dry run validates the proposed archive and prints the approval digest. Show these results to the maintainer. If a batch needs revision, keep the old manifest for comparison outside `staged`, remove it from the active `batch.json` location only in an unpublished session, and repeat review, preparation and approval. Use a fresh run for a changed discovery scope.

## 6. Apply the approved digest

Only after explicit approval of the dry-run digest, replace the placeholder below with that exact value. Changes to the findings, proposed files or structured baseline invalidate approval.

```sh
npm run publish -- --run 2027-03-10-01 --approval "APPROVED_SHA256"
npm run verify
npm run export
npm run export -- --check
```

Publication installs the local files, runs verification and records `publication.json` in the session. Compare installed totals and the [ledger](../research/LEDGER.md) with the proposal. Leave `.work/` and `dist/` out of contributions. Git operations are separate.

## Recovery

If installation stops, inspect `.work/.publication/journal.json`. Keep the backups intact and stop other writers. Run `npm run publish -- --run 2027-03-10-01 --recover` using the journal’s session ID. Without a receipt the tool restores the earlier files. With a matching receipt it checks the installed hashes and finishes cleanup. A conflicting external edit requires investigation before recovery can proceed. If the journal is missing, inspect the lock and session with the maintainer before changing either. Repeat the [validation checks](validation.md).
