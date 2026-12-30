# Developer guide

Use this guide to install the tools, inspect the Bulgarian Language and Literature Archive, preserve a source or review a change. The [survey](research/survey.md), [catalog](catalog/) and [original grade 3 example](https://smb-pleven.com/wp-content/uploads/2026/03/Tema_3klas_2026_Az_sam_balgarche.pdf) can be read without installing anything. For orientation, see the [worked example](docs/editorial-guidelines.md#worked-example) and [backlog](docs/backlog.md).

[Install](#install-and-verify) · [Commands](#command-reference) · [Maintain the archive](#maintain-the-archive) · [Examples](#use-the-functions) · [Function index](#function-index) · [Troubleshooting](#troubleshooting)

## Install and verify

Use Git, Node.js 22 or later, and npm. Clone the repository once. If you already have a checkout, start at `node --version` in its root.

```sh
git clone https://github.com/mchaov/bulgarian-BEL-archive.git
cd bulgarian-BEL-archive
node --version
npm --version
npm ci
npm run verify
```

A successful run passes the tests, prints `Archive verified` with counts, and ends with `Reports verified`. Verification checks any archived originals and images. Keep [compiled/](compiled/), [raw/](raw/) and [assets/](assets/) with the checkout. No server, database, API key or build step is required.

For an existing clean checkout, use `git pull --ff-only` before starting a new review. Rerun `npm ci` when the lockfile changes. Keep development dependencies installed. On Windows PowerShell, use `npm.cmd` in place of `npm`, especially when passing flags. For example, `npm.cmd run report -- --check` checks the reports without rewriting them.

### What the tools use

[package.json](package.json) declares the scripts and three direct development dependencies. [package-lock.json](package-lock.json) pins the installation. Use `npm ls --depth=0` to see the versions installed locally.

| Dependency | Use in this repository |
| --- | --- |
| Node.js | ES modules, command-line arguments, file access, SHA-256, HTTP requests through `fetch`, and the built-in test runner |
| `jsdom` | Parse monitored HTML and extract links without executing page scripts or loading linked resources |
| `ajv` and `ajv-formats` | Validate records against the [JSON Schemas](schemas/) and check calendar dates |

## Command reference

Run commands from the repository root. The first `--` passes subsequent flags to the script. Only **check** and **archive** contact source websites. The other scripts run offline after installation.

| Command | Entry point | What it reads or changes |
| --- | --- | --- |
| `npm run check` | [discovery/check.mjs](tools/discovery/check.mjs) | Checks all active series unless filtered. Writes page checks and candidate links to `.work/<run>/findings.json`. |
| `npm run archive` | [archive/index.mjs](tools/archive/index.mjs) | Uses `--run`, `--series` and `--url` to download one document and record its checksum. A single-series run can supply the series automatically. |
| `npm run review` | [review/index.mjs](tools/review/index.mjs) | Checks findings for `--run`. With `--prepare`, matches staged files to evidence, generates research updates and writes `batch.json`. |
| `npm run publish` | [publication/index.mjs](tools/publication/index.mjs) | Previews the batch for `--run` by default. `--approval` installs it locally. `--recover` handles interrupted installs. |
| `npm run report` | [reporting/index.mjs](tools/reporting/index.mjs) | Rebuilds [LEDGER](research/LEDGER.md), [OVERVIEW](research/OVERVIEW.md), [COVERAGE](research/COVERAGE.md) and [OUTSTANDING](research/OUTSTANDING.md). Use `--check` to compare only. |
| `npm run validate` | [validation/index.mjs](tools/validation/index.mjs) | Checks schemas, relationships, evidence, research state, original bytes and PNG dimensions. Prints totals. |
| `npm run export` | [export/index.mjs](tools/export/index.mjs) | Validates and writes `dist/archive.json`. Use `--check` to compare an existing export without replacing it. |
| `npm test` | [tests](tests/) | Runs `node --test` for unit and integration tests. |
| `npm run verify` | [package.json](package.json) | Runs tests, validation and the read-only report check in order. Stops at the first failure. |

### Routine maintenance

Run a focused test while changing one tool. Run the full checks before submitting changes.

```sh
node --test tests/unit/maintenance-discovery.test.mjs
node --test tests/integration/maintenance-workflow.test.mjs
npm run verify
```

After an intentional change to the underlying data, refresh stale reports with `npm run report`, inspect `git diff -- research/`, then rerun `npm run verify`. The review workflow below generates its own staged reports.

For a combined dataset, run `npm run export` followed by `npm run export -- --check`. The JSON contains records, inventories, counts and a [payload digest](docs/data-model.md). Keep `raw/` and `assets/` alongside the archive when consumers need the referenced files. Leave `dist/`, `.work/` and `node_modules/` untracked.

## Maintain the archive

The example follows the grade 3 paper for Аз съм българче (`ASB`), held on 7 March 2026. Start with the [competition brief](research/competitions/ASB.md), [paper register](sources/papers/ASB.json), [open questions](research/OUTSTANDING.md) and [scouting decisions](sources/scouting.json). The original PDF is public. Compare the [local original](raw/ASB/2026/grade-3-paper-and-key.pdf) with the [compiled edition](compiled/ASB/2026.json).

### 1. Check monitored pages

For a new source, follow the [discovery procedure](docs/maintenance.md). Agents use [scan-contest-sources](.agents/skills/scan-contest-sources/SKILL.md) separately. Discovery can update only the watch list and scouting decisions. Get maintainer approval for a new host for that competition before using it. The series' `pages` are monitored index pages. The optional `documentHosts` list approves additional hosts for files only. A link on one of those additional hosts must have an eligible `document` decision in both the current scouting log and the session snapshot.

```sh
npm run check -- --series ASB --year 2026 --round MAIN
```

Choose the series and round from [websites.json](sources/websites.json). The command prints a session ID based on the date in Sofia and the path to `findings.json`. **Replace every occurrence of `2027-03-10-01` below with the ID it prints.**

Inspect `checks[].links` and `candidates`. A `checked` page yielded leads. For `manual`, inspect it and record a dated `manualReview` note. Retry failed or unreviewed pages with `npm run check -- --run 2027-03-10-01`. Start a fresh run to change filters, refresh the watch list or revisit a successful page.

### 2. Archive one original

Confirm the publisher, paper, variant, grade group and role. Use the **exact public URL** of a selected document from this session. The command below assumes the grade 3 paper is eligible. If it is already archived, check [the inventory](sources/documents.json) for its recorded URL and checksum before considering another download. Skip participant lists, results, private links and credentials.

```sh
npm run archive -- --run 2027-03-10-01 --series ASB --url "https://smb-pleven.com/wp-content/uploads/2026/03/Tema_3klas_2026_Az_sam_balgarche.pdf"
```

The command saves `.work/<run>/downloads/<sha256>.<ext>` and records the download in `findings.json`. It leaves the live archive unchanged. Compare the digest with [sources/documents.json](sources/documents.json) using the [local file example](#check-whether-a-file-is-already-archived).

- For known bytes, reuse the document ID and record the additional source URL.
- For new bytes, copy the file unchanged into `.work/<run>/staged/raw/ASB/2026/`. Stage the complete updated `sources/documents.json` under the same `staged/` root. Keep the public URL, referrer, original name, credit and reuse terms.
- Give revised documents and new illustrations new paths. Preserve existing originals and images. Follow [sources and attribution](docs/sources-and-attribution.md) for shared files, HTML attachments and ZIP members.

### 3. Review and prepare changes

Complete `findings.json` following the [maintenance guide](docs/maintenance.md). Keep every printed position in order. Use `add` for a new problem, `repeat` for another appearance of an existing ID and `correct` for a documented correction. Check the original visually and record [grading evidence](docs/editorial-guidelines.md#record-grading-evidence) on each appearance. Put the prompt locator in `question`, the grading locator in `key` when available, and the corresponding public URLs in `questionUrl` and `keyUrl`. The review row's `basis` and `mode` must match `assessment.basis` and `assessment.mode`.

For example, position `3` on `ASB-2026-MAIN-3` cites the question on page 2 and the key on page 5 of one PDF. The problem `ASB-2026-3-03` uses `materialIds` to reference the story on page 1 in the edition's `materials`. Its appearance records the answer Б and two points. If a task requires a pupil's answer to an earlier question, put that earlier published position in `dependsOn` as a string. Changing a shared passage or prerequisite can affect several positions. Review every affected appearance.

```sh
npm run review -- --run 2027-03-10-01
```

Review the counts and citations. Resolve or separate pending reviews. Put complete replacement files under `.work/<run>/staged/`, mirroring repository paths. For example, a new paper may need `compiled/ASB/2026.json`, `sources/papers/ASB.json`, new PNGs and `assets/manifest.json`. Include unchanged records in each edited file. The tools read all other files from the live archive.

```sh
npm run review -- --run 2027-03-10-01 --prepare
npm run validate -- --overlay .work/2027-03-10-01/staged
npm run report -- --overlay .work/2027-03-10-01/staged --check
npm run publish -- --run 2027-03-10-01 --dry-run
```

Preparation writes the staged tracking data, events and reports, then records the proposed files and checksums in `batch.json`. The dry run validates the proposal and prints the file list, change count and approval digest.

### 4. Apply an approved batch locally

**Stop for explicit human approval of the exact SHA-256 digest.** Show the files, affected positions, evidence, previous decisions, unresolved gaps and check results. If inputs change, prepare and review a fresh batch.

Only after approval, replace `APPROVED_DIGEST` with the approved value.

```sh
npm run publish -- --run 2027-03-10-01 --approval APPROVED_DIGEST
npm run verify
git status --short
```

A successful installation writes `.work/<run>/publication.json`. Git commits and pushes are separate. Use `npm run publish` for this repository script. The registry command `npm publish` has a different purpose.

## Use the functions

Paste each complete block into PowerShell or a POSIX shell at the repository root. Each command runs one ES module offline and exits without writing files.

### Trace a question to its passage and key

The example works with both empty and populated registers. It reads all editions so that a repeat can resolve a problem first published elsewhere. For each appearance the effective presentation is the alternate text when present, otherwise the canonical problem. Resolve material IDs in the selected edition.

```sh
node --input-type=module -e "
import { archive, view } from './tools/archive-data.mjs'
const data = archive(view())
const paper = 'ASB-2026-MAIN-3'
const edition = data.editions.find(e => e.competitionId === 'ASB' && e.year === 2026)
const item = edition?.appearances.find(a => a.paperId === paper && a.position === '3')
if (item) {
  const problem = data.editions.flatMap(e => e.problems).find(p => p.id === item.problemId)
  const content = item.presentation ?? problem
  const mark = item.assessment
  console.log(problem.id, problem.title, mark.basis, mark.correctChoice, mark.maxPoints)
  for (const id of content.materialIds ?? []) {
    const passage = edition.materials.find(m => m.id === id)
    console.log(passage.pages, passage.text)
  }
  for (const citation of item.citations) {
    const ids = citation.documentIds ?? [citation.documentId]
    for (const id of ids) {
      const doc = data.documents.documents.find(d => d.id === id)
      console.log(citation.roles, citation.label, doc?.path ?? citation.url)
    }
  }
} else {
  console.log('No published appearance for this position', paper)
}
"
```

Expect `ASB-2026-3-03`, `official-key`, `Б` and `2`, along with the title, passage and citations. Compare them with the [public original](https://smb-pleven.com/wp-content/uploads/2026/03/Tema_3klas_2026_Az_sam_balgarche.pdf). To inspect a prepared batch, pass `.work/<run>/staged` as a quoted string to `view` with your own run ID. See the [data model](docs/data-model.md).

### Check whether a file is already archived

The example checks the first inventoried original if one exists. To check a new download, replace `inventory[0]?.path` with the quoted path printed by `npm run archive`.

```sh
node --input-type=module -e "
import { readFileSync } from 'node:fs'
import { sha, view } from './tools/archive-data.mjs'
const inventory = view().load('sources/documents.json').documents
const path = inventory[0]?.path
if (path) {
  const digest = sha(readFileSync(path))
  console.log(inventory.find(doc => doc.id === digest)?.path ?? 'No matching bytes')
} else {
  console.log('No archived originals yet')
}
"
```

This lookup compares bytes, so it also finds an identical copy saved under another name. A new digest still requires a visual review of the document.

### Test discovery without a network request

```sh
node --input-type=module -e "
import { discover } from './tools/discovery/pages.mjs'
const series = { id: 'LYUB', pages: [{ url: 'https://example.org/' }] }
const [page] = await discover(series, {
  year: 2026,
  fetchImpl: async () => new Response('<a href=criteria.pdf>Критерии за оценяване 2026</a>')
})
console.log(page.status, page.links[0].kind, page.links[0].url)
"
```

Expect `checked criteria https://example.org/criteria.pdf`. The injected response supplies the whole page. See the [workflow tests](tests/integration/maintenance-workflow.test.mjs) for temporary sessions, simulated downloads, approval checks and rollback.

## Function index

These ES modules live under [tools/](tools/). For example, `archive(view())` in `archive-data.mjs` reads local data, while `archive(base, options)` in `archive/index.mjs` downloads a selected source. Import the library modules below for reusable functions. The validation, reporting and export `index.mjs` files execute their commands on import.

| Module | Exports and responsibilities |
| --- | --- |
| [archive-data.mjs](tools/archive-data.mjs) | `root` and `fixed` identify inputs. `view(overlay)` exposes `load`, `files` and `locate`. `archive` loads records, `counts` summarizes them, `json` formats output and `sha` hashes bytes. |
| [discovery/session.mjs](tools/discovery/session.mjs) | `root`, `main`, `today`, `workPath` and `session` handle startup and session state. `activeSeries` loads the watch list. `safe`, `check`, `text` and `day` validate inputs. `json`, `pretty`, `save`, `fileHash` and `sha256` handle storage and digests. |
| [discovery/check.mjs](tools/discovery/check.mjs) and [pages.mjs](tools/discovery/pages.mjs) | `inspect` starts or resumes a run. `discover` parses pages, filters links and returns check results. |
| [archive/http.mjs](tools/archive/http.mjs) and [index.mjs](tools/archive/index.mjs) | `sourceURL` normalizes links, `participantMaterial` flags excluded content, `download` limits redirects and bytes, and `detectFormat` checks the file type. `archive` records the download. |
| [review/scouting.mjs](tools/review/scouting.mjs) | `scoutKey` identifies a series and URL. `reviewScouting` checks decisions, `candidateDocuments` selects queued sources and `canArchive` checks session eligibility. |
| [review/findings.mjs](tools/review/findings.mjs), [match.mjs](tools/review/match.mjs), [state.mjs](tools/review/state.mjs) and [index.mjs](tools/review/index.mjs) | `positionKey` identifies a paper position. `review` validates evidence, `match` compares proposed changes, `stageResearch` updates staged tracking and events, and `inspectReview` coordinates preparation. |
| [publication/files.mjs](tools/publication/files.mjs) | `mutable`, `allowed` and `list` control file selection. `baseline` hashes the structured archive, `manifest` records changes and `runTool` calls other tools. |
| [publication/index.mjs](tools/publication/index.mjs) and [transaction.mjs](tools/publication/transaction.mjs) | `publish` verifies the batch and approval. `install` applies changes with backups and a journal. `recover` restores files or finishes cleanup. |
| [validation/schema.mjs](tools/validation/schema.mjs) and [verify.mjs](tools/validation/verify.mjs) | `schemas` builds the schema validator. `verifyFiles` checks inventories against disk. `verify(view())` returns validated `data` and `totals`. |
| [validation/content.mjs](tools/validation/content.mjs) | `check` asserts conditions, `unique` indexes records, `presentation` checks options and images, `roles` maps official grading bases to citation roles, and `evidence` checks assessment fields against the task and citations. |
| [validation/materials.mjs](tools/validation/materials.mjs) | `checkPages` checks page locators against known page counts, `dependencies` verifies earlier positions on the same paper, and `sourceMaterials` resolves shared texts and their images. |
| [reporting/reports.mjs](tools/reporting/reports.mjs) and [export/bundle.mjs](tools/export/bundle.mjs) | `reports(data)` returns Markdown lines for each report. `bundle({ data, totals })` builds the combined JSON payload and digest in memory. |

## Troubleshooting

| Symptom | Next step |
| --- | --- |
| A source is rejected | Compare the exact URL, host and scouting decision with the session snapshot and current watch list. A separate document host requires a matching queued candidate. Start a new run after a watch-list change. |
| Download fails | Check the file type, redirect and size. The tools allow 8 MiB per monitored page, 64 MiB per document and 20 seconds per request including redirects. Inspect unexpected responses manually. |
| `Evidence mismatch` | Match the reviewed ID, action, URLs, basis and mode to the exact appearance. Recheck repeats and positions affected by a changed passage or prerequisite. |
| `Stale batch` | Set the unpublished `batch.json` aside outside `staged/`. Recheck inputs, prepare again and request approval for the new digest. |
| Missing file or checksum mismatch | Inspect the inventory and original bytes using the [validation guide](docs/validation.md). Preserve earlier versions. |
| Interrupted publication | Confirm the process has stopped. Inspect `.work/.publication/journal.json` and the session receipt. Follow [recovery instructions](docs/maintenance.md) for the matching run. |

For a confirmed interruption with a journal, use `npm run publish -- --run 2027-03-10-01 --recover` with the actual run ID, then `npm run verify`. If files were edited externally, compare them before recovery. Keep the journal and backups intact until recovery succeeds.
