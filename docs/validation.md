# Validation and review

Use Node.js 22 or later. Run `npm ci` from the repository root after checkout or dependency changes. The remaining checks run offline. Use `npm.cmd` in Windows PowerShell when passing command flags.

## Routine checks

```sh
npm run verify
npm run export
npm run export -- --check
```

`verify` runs `npm test`, `npm run validate` and `npm run report -- --check` in order. The last step compares all four generated research summaries with current inputs. If the inputs changed intentionally, regenerate with `npm run report`, inspect the changes and repeat verification. Edit source records instead of generated reports.

The export command validates the archive, checks the combined schema and creates `dist/archive.json`. The second invocation compares its bytes to a clean in-memory build. See [combined export](data-model.md#combined-export) for the digest calculation.

## What is checked

The [print inventory](printing.md) runs offline with `npm run print:report`. The normal validator and both publication checks enforce the print fields and scoped image references. The inventory reports completeness under the 60-position limit, direct and transitive prerequisites and approved images. Inspect the pages visually for meaning, clipping, answer leakage and fidelity.

| Area | Checks |
| --- | --- |
| JSON | Compile the [schemas](../schemas/), check allowed fields, schema references, version and edition and register paths. |
| Ownership | Check IDs, competition membership, round codes, collection membership, dates and periods. Check the monitored series, scouting decisions and tracking references. |
| Position | Match each published register position to one appearance and one canonical problem. Check primary and repeated status. Resolve earlier dependencies on the same paper. |
| Presentation | Check skill and response IDs, unique option labels, marking material, alternate presentations and referenced image IDs. A material must belong to the edition and use a document on the paper. |
| Evidence | Require question citations, appropriate grading roles and a source for official explanations. Check register locators against the cited roles, validate choice labels and check whether counts or weights exceed a known maximum. Examples, conflicts and extended responses require human assessment. |
| Files | Compare original IDs, file paths, sizes and checksums. Check attachment references, declared page ranges, PNG signatures, dimensions and usage. Flag unlisted files. |
| Research | Reconcile queue numbers, active and closed identities, download receipts and published positions. Count papers of unknown length separately. |

The [unit tests](../tests/unit/) cover the individual rules. The [integration tests](../tests/integration/) cover file handling, combined exports, review, stale approvals and publication recovery using small local fixtures.

## Check a proposed batch

Run the [review procedure](maintenance.md#5-prepare-and-inspect-the-proposed-files) first. Replace the sample ID with the current session ID.

```sh
npm run validate -- --overlay .work/2027-03-10-01/staged
npm run report -- --overlay .work/2027-03-10-01/staged --check
npm run publish -- --run 2027-03-10-01 --dry-run
```

The overlay combines proposed replacements with unchanged archive files. The dry run also compares the findings, prepared manifest and current baseline. A regular `npm run verify` checks the installed archive. After approved publication, rerun it and compare the totals.

## What a person must check

- Open every cited file page. Confirm the publisher, date, grade, variant, printed numbering and later amendments. A checksum confirms the bytes only.
- Read the problem as a pupil would. Include the passage, credits, verse breaks, underlining, punctuation, intentional mistakes, image order and prior questions. Inspect images for cropped labels or answer marks.
- Compare each response with the actual grading source. Confirm every option, exception, partial credit rule and deduction. Avoid inferring points for an unweighted rubric. Confirm whether an example represents one possible response.
- Check every repeat against the whole task. Compare all dependent questions after changing an earlier answer or shared passage.
- Reconcile totals with the paper. An unknown maximum is different from zero. The [ASB example](editorial-guidelines.md#worked-example) includes a calculated reading subtotal. The [LYUB follow-ups](../research/competitions/LYUB.md) show how to preserve conflicting instructions.
- Recheck [attribution and reuse terms](sources-and-attribution.md#illustrations-and-reuse-terms) and exclude participant information. Check the public URLs separately when gathering evidence. Offline validation cannot determine whether a publisher changed a file or moved a page.

For a proposed contribution, include the affected IDs, sources and locators, check results, changes in counts and unresolved issues. See [CONTRIBUTING.md](../CONTRIBUTING.md).
