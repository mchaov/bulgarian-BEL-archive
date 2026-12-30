# Sources and attribution

Start with the exact page a pupil sees. Another reader should be able to recover the passage, printed question, choices and illustrations, then find the evidence for each grading decision. Keep the public locator alongside any archived copy.

## Establish the source

1. Confirm the competition, edition, round, grade or group, variant and event date from the paper or a matching organizer notice. Record a documented period when the exact day is unknown. Upload dates can be years later.
2. Prefer the organizer’s original. Preserve the printed title, authors, translator, adapter, illustrator, publication credits and source notes wherever supplied. Distinguish the paper’s issuer, the author of an excerpt and the host serving the file.
3. Compare the printed number and subpart to the corresponding key, examples, criteria and later corrections. An index can establish that a paper existed. A key alone cannot reconstruct a missing prompt. Record discrepancies in the [research queue](../research/tracking.json).
4. Retain only public educational materials. Exclude participant lists, registration data, credentials, private links and temporary signatures. When direct access requires a private parameter, cite the public referring page and the document’s locator there.

The [watch list](../sources/websites.json) identifies approved pages and document hosts by competition. The [scouting record](../sources/scouting.json) explains each URL decision. Obtain approval for a new host before adding it. In particular, the [Любословие index](https://lyuboslovie2011.wixsite.com/sustezanie/blank-1) links to a separate file host. Its exact subdomain belongs in `documentHosts`, and the paper and key each have their own decision. A mirror needs its own review, including evidence connecting it to the publisher.

## Map documents to files

Use the [document inventory](../sources/documents.json) and [document schema](../schemas/document.schema.json). Compute the lowercase SHA-256 digest of the original bytes. Use that value for both `id` and `sha256`. Record the byte count in `size`, the media type, names, source links, associated series, roles and rights. Add `pageCount` for paginated originals when verified.

| Situation | What to preserve |
| --- | --- |
| New document | Keep the exact bytes under `raw/<competition>/<year>/`. Use a documented year range or `undated/` where appropriate. Retain `publisher`, `authors` and `sourceNotes` when established. |
| Identical bytes elsewhere | Reuse the digest. Add names to `originalNames`, public file links to `urls` and linking pages to `referrers`. Preserve alternate source paths in `aliases`. Read the physical file from `path`. |
| Revised document at an existing URL | Give the revised bytes their own record and path. Keep previously cited originals. Compare the relevant pages and record which official amendment governs each affected appearance. |
| Shared original | Store a file once and retain every relevant series and role. Use `raw/shared/` for originals shared across competitions. Reference a multi-grade bundle from every paper it supports. |
| HTML and attachments | Preserve relative attachments with their referring HTML. Record relationships in `relatedDocuments` and set `inert` to `true` for archived HTML. |
| ZIP package | Preserve the unopened package bytes. Record each member’s exact name, uncompressed size and SHA-256 in `members`. Cite an individual file with its `member` locator. |
| Contributor-supplied extracted PDFs | Use `npm run archive -- --run <run> --url <reviewed-zip-url> --file <local-pdf> --member <exact-filename>` once per PDF. Its own bytes determine the document ID. Set `memberOf` to the ZIP URL, include that link in `referrers` and leave `urls` empty. Cite the same package URL without a fragment, the exact `member` and inner PDF pages. Record the contributor's confirmation of provenance. Never synthesize a package or its digest. |

Use exact case and repository-relative paths with forward slashes. Inspect office documents, attachments and packages as untrusted data. Keep scripts and macros disabled. Check for absolute paths, traversal and unsafe member names before extracting into a review directory. Keep downloads inside the review session until the [publication procedure](maintenance.md) installs the approved changes.

## Cite a document at the point of use

Every [appearance](../schemas/appearance.schema.json) has a `citations` array. Give each citation a public `url`, a descriptive `label` identifying the position or part, and one or more `roles`. Preserve meaningful query parameters, URL spelling and page fragments. For paginated documents give the one-based file pages in `pages`. When the printed pagination restarts in a bundle, include the printed locator in the label as needed.

| Role | Evidence |
| --- | --- |
| `question` | Required on every appearance. Covers the statement, instructions, answer options and any passage or image the pupil needs. |
| `key` | The organizer’s accepted answer or alternatives for an `official-key` assessment. |
| `example` | A published example for an `official-example` assessment. A pupil may express the idea differently. |
| `criteria` | Published marking rules or a rubric. Cite these for `official-criteria` or when recording a separate criteria list. |
| `guidance` | Supplementary directions or a key row that only identifies the task. State what remains unavailable. |
| `solution` | The organizer’s own explanation, recorded with `assessment.explanation.basis` set to `official-solution`. |
| `correction` | An official amendment. Keep the corresponding official evidence role and the original source for comparison. |

Choose exactly one way to locate the supporting copy per citation.

| Field | When to use it |
| --- | --- |
| `documentId` | One archived original matches the citation. |
| `documentIds` | At least two distinct verified originals support that same locator. Use separate citations for different URLs. |
| `match: "web-only"` | A public source supports the citation without a local copy. |
| `match: "unresolved"` | The local match is uncertain. Keep the public locator and record what needs comparison. |

Check that each referenced digest appears in the paper’s `documentIds`, its document record covers the competition and URL, and the cited pages exist. Store a shared passage once in the edition’s `materials` with its `documentId`, `pages` and any `credit`. Link each dependent prompt through `materialIds`. Capture paper-wide credits on the register entry and appearance-specific credits on the appearance.

### Two examples from 2026

- **One PDF, two roles.** The [ASB grade 3 picture story](https://smb-pleven.com/wp-content/uploads/2026/03/Tema_3klas_2026_Az_sam_balgarche.pdf#page=4) is task 25. Cite page 4 as `question` and [page 7](https://smb-pleven.com/wp-content/uploads/2026/03/Tema_3klas_2026_Az_sam_balgarche.pdf#page=7) as `criteria`. Both locators refer to the same original. Keep both pictures, the support words and nine criterion weights.
- **Two PDFs, one disagreement.** The [LYUB grade 11 instruction on page 51](https://12eb4234-485a-f966-005b-9883c552e5bf.filesusr.com/ugd/817b84_57e01977901d4814b4c2a358ad4449b7.pdf#page=51) asks for a character and an author. The printed table and the [key on page 12](https://12eb4234-485a-f966-005b-9883c552e5bf.filesusr.com/ugd/817b84_ce59fa314a304401910dc81e9271de99.pdf#page=12) use a character and a title. Cite each document separately. Keep the conflicting wording in the source transcription and explain the disagreement in `assessment.conflict`. Use `human-assessment` pending clarification.

For a missing key, preserve the search evidence and checked URLs before offering any `best-effort` answer. Keep independent explanations labeled separately. See [grading evidence](editorial-guidelines.md#record-grading-evidence).

## Illustrations and reuse terms

Link each PNG by its logical ID in the [asset manifest](../assets/manifest.json). Place it on the shared material, prompt, individual choice or assessment it illustrates. Keep the source page in the citations. A marked answer grid belongs with the assessment so that pupils see the original unmarked grid first.

Record the exact file path, SHA-256, byte count, width, height, Bulgarian `alt` text and `usage`. Preserve the source file unchanged and compare each rendered excerpt against its page. Include meaningful underlining, colour, column headings, verse lines and labels. Keep attribution with the material even when a crop excludes the credit line. Identical images can share a physical path under different logical IDs. Use `research` for images retained solely for an unresolved record and `published` for images used in an edition.

Record documented terms in `rights.terms` and their public source in `rights.url`. Use `rights.status: "undocumented"` when terms are unknown. Check the paper, quoted writing, translations, photographs and illustrations individually before redistribution. Public availability, a digest and inclusion in this inventory establish provenance only. The repository’s [software license](../LICENSE) is separate from the terms attached to third-party material. Keep all known credits and restrictions with their sources.
