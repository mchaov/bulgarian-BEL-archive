# Contribute to the Bulgarian Language and Literature Archive

A contribution can be a source link, a missing passage or a correction to one underline. A useful submission lets someone else identify the paper, find the evidence and reproduce the decision.

## Give us a lead

1. Pick a need from the [contribution ledger](research/LEDGER.md). Check the [survey](research/survey.md), [coverage table](research/COVERAGE.md), [detailed follow-up list](research/OUTSTANDING.md) and [competition briefs](research/competitions/) for existing evidence. The [backlog](docs/backlog.md) lists broader improvements.
2. Open an issue describing the competition, year, round, grade or collection, variant and printed number or subpart. Include the problem ID if known.
3. Link the organizer's document and page. For a correction, include the old value, proposed value, matching key or criteria and any official amendment. Explain what you verified and what remains uncertain.

Do not attach participant lists, private links or credentials. No tools are needed to suggest a lead.

## Follow one real record

Review the [print fields](docs/printing.md) for every new or corrected appearance. Compare the source with the standalone task, any earlier work it requires and the separate teacher copy. An empty approved image list is an editorial decision.

Open the [original grade 3 paper for Аз съм българче](https://smb-pleven.com/wp-content/uploads/2026/03/Tema_3klas_2026_Az_sam_balgarche.pdf) from 7 March 2026. Find the underlined word **съмнението** in the story on PDF page 1. Read question 3 on page 2. The choices in order are А) извинението, Б) подозрението and В) доверието. The key on page 5 awards two points for Б. The passage, question and key share one original.

In the [worked example](docs/editorial-guidelines.md#worked-example) the ID is `ASB-2026-3-03`, position `3` on paper `ASB-2026-MAIN-3`. Look it up in the [ASB edition](compiled/ASB/2026.json) and the [ASB register](sources/papers/ASB.json). Follow `materialIds` to the story, and match the appearance's citation IDs to the [document inventory](sources/documents.json). Compare the [archived PDF](raw/ASB/2026/grade-3-paper-and-key.pdf) with the public original.

The assessment uses `official-key` and `direct`. An explanation you write yourself would carry its own `best-effort` label. Compare question 25 in the same paper. The picture sequence and prompts are on page 4, with nine criteria worth up to 24 points on page 7. A teacher needs both pages to assess the child's text.

## Set up the tools

Install Node.js 22 or later. Run the following in the root of your local copy.

```sh
npm ci
npm run verify
```

These checks work offline once dependencies are installed. For commands with arguments in Windows PowerShell, use `npm.cmd` to preserve the separator, for example `npm.cmd run check -- --series LYUB --year 2026 --round MAIN`. See the [developer guide](developer.md) for examples and the [maintenance guide](docs/maintenance.md) for the full review procedure.

## Discover and archive material

**For people** — Start with the [monitored pages](sources/websites.json). Compare the organizer's index with [current decisions](sources/scouting.json) and the [research queue](research/tracking.json). Read the document, confirm its printed edition and check for corrections. A calendar can confirm a date while the paper is still missing. A web search snippet alone is insufficient.

**For agents** — Read [AGENTS.md](AGENTS.md) and invoke the [discovery skill](.agents/skills/scan-contest-sources/SKILL.md). For example, try one of these requests.

```text
$scan-contest-sources Check Любословие 2026 for revised keys and grading criteria.
$scan-contest-sources Look for missing papers for Аз и буквите. Report only.
```

The skill can update only the monitored pages and scouting decisions. It stops before downloading files, preparing a batch, publishing or making Git changes. Obtain explicit approval for each new host for that competition. Keep recurring pages in `pages`. Put separately approved file hosts in `documentHosts` and record each selected file from those hosts as a `document` decision in the scouting log. Retain the original public URL, referrer, first observation, inspection date, evidence, decision and next action. Use one decision per competition and URL. Read the [decision definitions](.agents/skills/scan-contest-sources/SKILL.md#record-the-handoff).

Run a separate source check. Use the actual ID it prints in place of the sample session below. Resume only if a page needs a retry. The archive command illustrates the selection of the grade 3 PDF. Use it only when that URL is eligible in the session.

```sh
npm run check -- --series ASB --year 2026 --round MAIN
npm run check -- --run 2027-03-10-01
npm run archive -- --run 2027-03-10-01 --series ASB --url "https://smb-pleven.com/wp-content/uploads/2026/03/Tema_3klas_2026_Az_sam_balgarche.pdf"
```

The tools work in one ignored `.work/<run>/` directory. Preserve explicitly selected public originals unchanged, their SHA-256, attribution, aliases, source links and known reuse terms. Retain supporting files for archived HTML. Never run embedded scripts or macros. See [sources and attribution](docs/sources-and-attribution.md) for shared originals, web-only citations and revisions.

## Prepare a contribution

- **Competitions and collections.** Obtain approval for a new competition and its hosts. Choose a unique uppercase code, add it to the [catalog](catalog/competitions.json) and watch list, define its rounds, write an English research brief and add a paper register. Create a [collection](catalog/collections.json) only for a distinct audience. Assign an unused positive ID and a Bulgarian name. Read the grade from `schoolGrade`.
- **Paper evidence.** Record the event date or documented period, printed title, grade group, variant, numbers, subparts and sources. Keep an unnumbered paper unnumbered. Never infer questions from keys. Give a reason and a next step when evidence is incomplete.
- **Questions and appearances.** Search across competitions first. Compare the whole prompt, including any passage and visual context. A shared story can support several distinct questions. For a new task add one canonical problem to its competition/year file. Reuse its ID for a repeat. Record each appearance and supply a complete alternate presentation when the wording, options, images or referenced materials change. Follow the [data model](docs/data-model.md), [schemas](schemas/) and [classification guide](docs/classification.md).
- **Texts and illustrations.** Preserve Bulgarian wording, punctuation, intentional errors, emphasis, stanza breaks, option labels, authorship and source credits. Keep shared texts in the edition's `materials` with document IDs and one-based page numbers. Reference them through `materialIds`. Use `dependsOn` for earlier published positions on the same paper when an answer depends on them. Match each PNG's ID, dimensions and Bulgarian description to the [asset manifest](assets/manifest.json). Reuse identical bytes.
- **Grading.** Follow the latest organizer correction for the exact paper. Keep `assessment` on each appearance. Distinguish exact answers from examples and criteria. Preserve explicit alternatives, required counts, point values and deductions. Label explanations independently. Document the search and URLs checked before supplying a best-effort answer. Flag unresolved conflicts and use human assessment. See the [grading table](docs/editorial-guidelines.md#record-grading-evidence).

## Review and publish locally

Complete `findings.json` in the session. Include every number on each reviewed paper, even if a position is unresolved. Finish or separate pending reviews. Copy only proposed replacement files into `.work/<run>/staged/`, mirroring their final repository paths. Keep originals and images immutable. Preserve the existing records in each changed JSON file. Work on one batch at a time.

```sh
npm run review -- --run 2027-03-10-01
npm run review -- --run 2027-03-10-01 --prepare
npm run publish -- --run 2027-03-10-01 --dry-run
```

Show the maintainer the exact proposed changes, affected IDs, sources and locators, outstanding questions, validation results and digest. **Wait for explicit approval of that SHA-256 digest.** A change to the files, evidence or archive requires another review. The following command applies the reviewed batch locally. Replace the quoted value with the approved digest.

```sh
npm run publish -- --run 2027-03-10-01 --approval "APPROVED_SHA256"
npm run verify
```

Use the [recovery procedure](docs/maintenance.md) if publication is interrupted. Publishing a batch performs no Git operations. Keep current decisions, evidence and unresolved work. Leave temporary downloads, session logs and publication artifacts outside contributions.

## Check the result and request review

| Command | Use |
| --- | --- |
| `npm run report` | Refresh the research overview, coverage and follow-up lists |
| `npm run validate` | Check schemas, relationships, passages, grading evidence, checksums and illustrations |
| `npm test` | Exercise offline scenarios, including review and recovery |
| `npm run verify` | Run tests and validation, then check report freshness |
| `npm run export` | Build the combined native JSON in `dist/archive.json` |
| `npm run export -- --check` | Compare an existing export against a fresh build in memory |

Check edited citations against the actual originals by hand. Compare the number of questions, appearances and unresolved positions with your proposal. Follow the [validation guide](docs/validation.md). In a pull request, list the IDs, evidence, decisions, checks run, changed totals and remaining concerns. Keep the root README in Bulgarian, documentation and tooling in English and source evidence in its original language.
