# Bulgarian language and literature archive backlog

The tickets below follow the implementation order. Each acceptance check describes how to verify the result. For source requests and gaps in individual papers, use the [research queue](../research/tracking.json) and [competition briefs](../research/competitions/).

## BEL-1 · Establish the repository foundation

**Status** · Implemented

- **Files** — `package.json`, `package-lock.json`, `.gitattributes`, `.gitignore`, `LICENSE`, `tools/archive-data.mjs`.
- **Before** — The initial repository lacks a repeatable maintenance environment and a common way to read archive records.
- **After** — Node.js 22 or later runs the locked command-line tools. A shared reader loads files by repository-relative path, optionally using proposed replacements from one review session.
- **Reasoning** — Reviewers need reproducible checks and a way to inspect proposed changes without copying the entire archive.
- **Acceptance** — A clean `npm ci` succeeds. Text uses UTF-8, binary files retain their bytes, and generated exports, dependencies, temporary files and `.work/` stay untracked.

## BEL-2 · Introduce the archive and contributor workflow

**Status** · Implemented

- **Files** — `README.md`, `CONTRIBUTING.md`, `AGENTS.md`, `developer.md`, `docs/backlog.md`.
- **Before** — Readers have no route from the archive’s purpose to a source, a correction or a maintenance command.
- **After** — The Bulgarian README introduces the project and six series. English guides cover contributions, agent responsibilities, developer examples and the review sequence.
- **Reasoning** — A parent reporting a missing underline should be able to help without installing tools. A maintainer needs enough detail to verify the proposed change.
- **Acceptance** — Follow an ASB example from the README to the original and grading guide. Check relative links, command names, Windows examples and the distinction between proposing a batch and authorizing publication.

## BEL-3 · Define the catalogs

**Status** · Implemented

- **Files** — `catalog/collections.json`, `catalog/competitions.json`, `catalog/classifications.json`, `catalog/response-types.json`, `docs/classification.md`.
- **Before** — Grade groups, series names, skills and answer formats occur only in prose.
- **After** — Twelve school collections and six active series use stable IDs. Sixteen skills describe what pupils practise. Eight response types describe what they submit.
- **Reasoning** — A shared grade group can serve multiple collections. A single skill can be tested through different kinds of response.
- **Acceptance** — Verify the grade ranges and rounds for ASB, LYUB, OBR, OBEL, AB and SN. Read grades from `schoolGrade`. Check that every ID is unique within its catalog and every classification example resolves.

## BEL-4 · Specify the archive records

**Status** · Implemented

- **Files** — `schemas/*.schema.json`, `docs/data-model.md`, `docs/editorial-guidelines.md`.
- **Before** — A question alone cannot express which passage, earlier answer or marking guide an edition requires.
- **After** — Versioned schemas describe catalogs, papers, materials, problems, appearances, grading evidence, files, research and exports. Each appearance retains its own citations and assessment.
- **Reasoning** — Repeated problems can change presentation or marking. Independent explanations and official material need distinct provenance.
- **Acceptance** — Compile all schemas. Check examples with shared passages, alternate presentations, dependencies, fractional weights, an official example, a conflict and an unavailable answer. Reject invalid structures and unknown fields.

## BEL-5 · Preserve originals, illustrations and attribution

**Status** · Implemented

- **Files** — `tools/archive/`, `sources/documents.json`, `assets/manifest.json`, `docs/sources-and-attribution.md`. Approved files belong in `raw/` and `assets/<series>/<year>/`.
- **Before** — A remote URL alone cannot pin down which revision a pupil or reviewer saw.
- **After** — Explicitly selected downloads stay in the session until approval. The inventories record checksums, file paths, source links, credits, rights, image dimensions and Bulgarian descriptions.
- **Reasoning** — One PDF can cover multiple grades. One passage can contain a photograph or illustration with separate attribution.
- **Acceptance** — Reuse identical bytes, retain changed originals separately and verify every file against its inventory. Confirm that unsupported downloads, participant material and unsafe paths are rejected. Preserve unknown reuse terms as undocumented.

## BEL-6 · Discover and monitor sources

**Status** · Implemented

- **Files** — `.agents/skills/scan-contest-sources/`, `tools/discovery/`, `tools/review/scouting.mjs`, `sources/websites.json`, `sources/scouting.json`.
- **Before** — Repeated searches cannot distinguish a new lead from a previously reviewed or blocked address.
- **After** — The discovery skill can update the watch list and URL decisions. A separate scoped check records page results and candidate documents in a resumable session.
- **Reasoning** — Monitoring an organizer’s index and selecting individual files require different decisions, especially when the organizer uses a separate file host.
- **Acceptance** — Confirm one decision per series and normalized URL. Check year and round filters, exact document host approval, duplicate handling and retries. Keep unapproved mirrors outside eligible downloads. Confirm that the three 2026 pilot originals leave the queue after publication.

## BEL-7 · Review, publish and recover a batch

**Status** · Implemented

- **Files** — `tools/review/`, `tools/publication/`, `docs/maintenance.md`. Session findings, proposed replacements, the batch manifest and the receipt stay in `.work/`.
- **Before** — A multi-file update can leave a register, original and edition out of sync.
- **After** — Review compares every proposed position and its evidence against the staged files. A dry run identifies the exact changes and digest. Publication requires explicit human approval for that digest. A journal supports recovery.
- **Reasoning** — Review must cover the same bytes eventually installed, even when a session is interrupted or another editor changes a file.
- **Acceptance** — A dry run leaves live records unchanged. Reject a wrong digest, changed findings, stale baseline or modified replacement. Test rollback before a receipt, recovery after a receipt and refusal to overwrite an unrelated edit.

## BEL-8 · Validate and export the archive

**Status** · Implemented

- **Files** — `tools/validation/`, `tools/export/`, `tools/archive-data.mjs`, `schemas/export.schema.json`, `docs/validation.md`.
- **Before** — Individual JSON files can look valid while pointing to absent passages, unrelated sources or impossible answer labels.
- **After** — Offline validation checks schemas, cross-file references, page ranges, earlier positions, citations, grading and physical files. Export packages the verified records, counts and digest in `dist/archive.json`.
- **Reasoning** — Readers need reproducible data with enough context to reconstruct each task. Original documents and images remain separately addressable.
- **Acceptance** — Test invalid references, inconsistent grading and altered bytes. Run `npm run validate`, `npm run export` and `npm run export -- --check`. Confirm unchanged inputs produce identical exports.

## BEL-9 · Generate research and coverage reports

**Status** · Implemented

- **Files** — `tools/reporting/`, `research/OVERVIEW.md`, `research/COVERAGE.md`, `research/OUTSTANDING.md`, `research/LEDGER.md`.
- **Before** — Contributors must compare multiple registers and queues to identify gaps.
- **After** — Generated reports show current coverage, assessment evidence, pending positions, source checks and ways to contribute.
- **Reasoning** — Counting papers, problems, appearances and grade memberships independently avoids inflating totals. A pending position may occur in both a register and the queue.
- **Acceptance** — Reconcile counts to the underlying records. Verify that shared pending positions count once and unconfirmed numbering stays unknown. Regenerating unchanged reports is stable and `npm run report -- --check` detects stale output.

## BEL-10 · Preserve the source survey and unresolved work

**Status** · Implemented

- **Files** — `research/survey.md`, `research/competitions/*.md`, `research/events.json`, `research/tracking.json`, `sources/papers/*.json`, `sources/websites.json`, `sources/scouting.json`.
- **Before** — The survey contains useful findings and citations, with no structured way to follow up on a particular paper.
- **After** — The standalone English survey retains its evidence, including leads outside the six active series. Each active competition has a brief, register, monitored publisher pages and a next check.
- **Reasoning** — The Burgas numbering discrepancy, missing СБНУ keys and unverified olympiad mirrors require different follow-ups.
- **Acceptance** — Trace all survey references. Check the two Burgas number mappings, both СБНУ sample years, the ministry access limitation and the Стъпала на знанието grading gaps. Separate planned review dates from contest dates. Leave unknown positions unnumbered.

## BEL-11 · Exercise the workflow offline

**Status** · Implemented

- **Files** — `tests/unit/`, `tests/integration/`, `package.json`.
- **Before** — Changes to discovery, assessment logic or publication could silently break another step.
- **After** — Unit tests cover isolated decisions. Integration tests exercise complete sessions with local fixtures and temporary files.
- **Reasoning** — A contributor should be able to reproduce failures without access to publishers or a populated live archive.
- **Acceptance** — Run `npm test` offline after installation. Include successful and rejected cases for source eligibility, shared material, grading, reporting, export, stale approvals and recovery. Confirm test fixtures do not modify archive records.

## BEL-12 · Review the 2026 pilot

**Status** · Implemented and approved

- **Files** — Originals under `raw/`, PNGs under `assets/`, both inventories, the ASB and LYUB paper registers, `compiled/ASB/2026.json`, `compiled/LYUB/2026.json` and the affected research records and reports.
- **Before** — The survey identifies the papers and grading risks. The four papers await their first approved publication.
- **After** — The approved batch covers 87 printed positions in four grade papers backed by three original PDFs and 42 PNGs. The [ASB](../compiled/ASB/2026.json) and [LYUB](../compiled/LYUB/2026.json) editions preserve six shared materials. The [optional grading notes](../research/LEDGER.md#optional-grading-notes) summarize three source discrepancies and two prompts without grading guidance in this batch.
- **Reasoning** — These papers test a picture story, linked answers, a largely selected-response paper and literary interpretation. Each requires a different combination of evidence and judgement.
- **Acceptance** — Compare every position with its original and matching guide. Check all credits, source pages, marks, illustrations and identified discrepancies. Present the exact files and SHA-256 digest for human approval. Publish only the approved batch, then reconcile the reports with the installed data.

| Paper | Positions | Review focus |
| --- | ---: | --- |
| ASB · grade 3 · 7 March | 25 | Story, underlining, reading subtotal, correction list and nine weighted criteria for the picture story |
| LYUB · grade 2 · 10 February | 20 | Word grid, conflicting answer counts, missing letters and the dependency from 16 to 15 |
| LYUB · grade 7 · 10 February | 21 | Shared article, verse, marked corrections and the writing prompt without a rubric |
| LYUB · grade 11 · 10 February | 21 | Paired texts, literary guidance and the author versus title discrepancy in task 11 |
| **Total** | **87** | Each printed number counts once. |

## BEL-13 · Audit the result

**Status** · Verified

- **Files** — Root guides, `docs/`, catalogs, schemas, registers, inventories, research reports, maintenance tools, tests and the pilot review manifest. Include installed originals and editions after approval.
- **Before** — A passing individual check leaves the consistency of the complete archive to verify.
- **After** — All 57 installed files match the approved manifest. The combined export matches the preview byte for byte. The audit verified the offline examples, relative documentation links, tests, archive validation and report freshness. The [research ledger](../research/LEDGER.md) tracks remaining gaps separately.
- **Reasoning** — A reviewer needs to distinguish reproducible live counts from the forecast for a staged batch.
- **Acceptance** — Run `npm ci` and `npm run verify`. Build and check the export. Follow local links, compare representative pages visually, check UTF-8 Bulgarian text and review the file list for unintended artifacts. Audit the pilot separately with the publication dry run. Repeat live validation and count checks after approved publication.
