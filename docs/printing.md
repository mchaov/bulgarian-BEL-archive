# Printing a reviewed appearance

Edition format 1 includes the [WEB-21.1 print fields, version 1](../schemas/print.schema.json). Older checkouts without these decisions require review. Reject an absent `print` even if an old record has no images. An explicit `images: []` says the text is sufficient for that use.

## Read the split archive

1. Pin one reviewed commit. Load `catalog/*.json`, `sources/papers/*.json`, `compiled/*/*.json`, `sources/documents.json` and `assets/manifest.json`. Read only the PNG paths approved below. No PDF, combined export, network access or running service is required.
2. Select the exact register paper, including round and variant. Retain the source date, printed number and citations. Match each collection ID to `catalog/collections.json` and use its `schoolGrade`. Keep trial, sample and model papers separate from actual examinations.
3. Identify an appearance by the pair `(paperId, position)`. Keep `position` as an opaque string. Display `number` as printed. Join `problemId` to the canonical record across **all** editions for ID, title and skills. Take the entire body from `appearance.presentation ?? problem`. This includes the response type, choices, images, material references and print decisions. Never merge missing fields from the other body.
4. Recursively collect `dependsOn` on this paper, deduplicate by position and emit the selected rows and prerequisites in register order. This can include the unnumbered position `dictation`. Keep the pupil's earlier work empty. An answer key cannot supply it.
5. Resolve each effective `materialIds` array in its appearance's edition. Retain the order and reuse shared blocks once per paper and audience. Group related questions by `(paperId, materialId)` only for `passage`. A question can have multiple stimuli. Directions alone never create a group.
6. Only offer a complete variant for a nonempty paper with at most 60 positions, all uniquely resolved to distinct printable problems and all prerequisites available. Preserve duplicate appearances in register order. A duplicate status can mean the canonical problem lives on another paper. An unresolved row makes this variant partial. Individual usable questions remain selectable. A missing key alone has no effect on completeness.

## Render for the right reader

| Record | Reader and content |
| --- | --- |
| Material | Route by `print.audience`. Include `instruction` with its task and `passage` with its stimulus. Reserve `paper-instruction` for the whole paper or relevant section. |
| Question and choices | Student. Use the complete statement followed by choices in the original order with their labels. A pictured choice needs its own nonempty `print.images`. |
| Adult materials | Send only to the reader or teacher. Keep scripts, repetitions, timing and attributions together, including when a dependent task references the same passage. |
| Assessment | Teacher only. Use this appearance's grading, public `print.note` and approved key diagrams. Keep its citations and correction evidence. |

Use `print.text ?? statement` for the body and `print.text ?? text` for a material or choice. Preserve whitespace, line breaks, stress, intentional errors and blanks. Parse only paired `**bold**` and `<u>underlining</u>`. Escape all other text, including literal asterisks on footnotes, before rendering. Keep tabular spacing, including aligned columns where present. Never render source strings as arbitrary HTML.

Print **only** each use's ordered `print.images` by exact manifest ID. Legacy `images`, choice `image`, related IDs, filename patterns and `usage` cannot grant permission. Resolve aliases by ID before reading a possibly shared physical path. Use the listed dimensions and verify byte count and SHA-256. A new crop records `source.documentId`, one-based `source.pages` and `source.description` with its origin. Keep credits and source citations in the teacher copy. Student text contains its own visible attributions. Never append metadata that could answer a question about authorship. A print decision describes editorial suitability. Check redistribution rights separately.

The eight response types are defined in [the response catalog](../catalog/response-types.json). Preserve criteria, ordered components, accepted alternatives, required counts, deductions, explicit points and assessment mode. Use the structured list when the same rubric is also transcribed in `answer`. Distinguish official examples from required answers. Send conflicts and judgment calls for human assessment. Only `assessment.print.note` supplies public commentary. Keep internal `note`, `conflict`, checks and research prose private. For `unavailable`, a suitable message is “Няма публикуван отговор или критерии за оценяване.” Preserve any known point ceiling.

In the adult script for НВО 2022 grade 4, ✓ marks a short pause and ✓✓ a long pause. Keep the original reading legend with the script. Neither symbol is a correctness mark here.

## Review new and corrected records

Compare each use with its cited page and check the student view separately from the teacher view. Examine the image at print size. Crop only the needed illustration, blank layout or solution. Preserve original pixels for raster art. Keep neighbouring tasks, other answers and administrative examples out of student crops. Check the effect of changes on all repeats and dependent positions. Split mixed materials, preserving the original evidence. Use standalone wording for ranges. If an essential stimulus is unavailable, keep the position in research.

Run `npm run print:report` for verified counts and unresolved rows. During review add `-- --overlay .work/<run>/staged`. The [inventory helper](../tools/reporting/print.mjs) demonstrates cross-edition resolution and ordered dependency expansion. The [archive cases](../tests/integration/printed-archive.test.mjs) exercise real examples. Set `BEL_REVIEW_OVERLAY` to the staged directory for those tests during a migration. Unset it for final verification. The checker verifies structure, ordering, asset scope, checksums and dimensions. It cannot certify transcription, the meaning of emphasis or the absence of an answer in a picture. Record actual visual coverage in the review.
