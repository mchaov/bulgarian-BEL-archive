import { test } from "node:test";
import assert from "node:assert/strict";
import { review } from "../../tools/review/findings.mjs";

const url = "https://example.org/paper.pdf#page=1";
const row = { position: "1", status: "verified", action: "add", id: "LYUB-2027-1-01", question: "с. 1", questionUrl: url,
  key: "с. 1", keyUrl: url, basis: "official-key", mode: "direct", reason: "Only a key.",
  duplicateCheck: "Compared with archive", visuallyChecked: true };
const sources = [
  { id: "LYUB", rounds: ["MAIN"], collectionIds: [1, 2] },
  { id: "OBEL", rounds: ["FINAL", "FIRST"], collectionIds: [8, 9, 10] },
  { id: "SN", rounds: ["FINAL", "FIRST"], collectionIds: [5] },
  { id: "NEW", rounds: ["MAIN"], collectionIds: [74] },
];
const paper = { paperId: "LYUB-2027-MAIN-1", series: "LYUB", collectionIds: [1], round: "MAIN", period: "04.12.2027", url,
  status: "reviewed", numbers: ["1"], positions: [row] };
const run = { id: "2027-12-05-01", started: "2027-12-05", filters: {}, checks: [], archives: [], events: [], notes: [] };
const check = (...papers) => review({ ...run, papers }, sources);
const withRow = change => check({ ...paper, positions: [{ ...row, ...change }] });

test("collection membership uses the competition catalog rather than a numeric grade range", () => {
  for (const { id, rounds, collectionIds } of sources) {
    const current = { ...paper, series: id, paperId: id + "-2027-" + rounds[0], round: rounds[0], collectionIds };
    assert.equal(check(current).counts.verified, 1);
    assert.throws(() => check({ ...current, collectionIds: [55] }));
    assert.throws(() => check({ ...current, round: "UNKNOWN" }));
  }
});

test("incomplete evidence rejects publication and unconfirmed numbering cannot be inferred", () => {
  assert.throws(() => check(paper, paper));
  assert.throws(() => check({ ...paper, numbers: ["1", "2"] }));
  assert.throws(() => withRow({ status: "pending", next: "Verify" }));
  assert.throws(() => check({ ...paper, numbers: null, positions: [], status: "incomplete" }));
  assert.equal(check({ ...paper, numbers: null, positions: [], status: "incomplete", reason: "No paper", next: "Check" }).counts.unknown, 1);
  assert.equal(withRow({ status: "ambiguous", next: "Seek correction" }).counts.gaps, 1);
});

test("independent answers need search evidence and empty guidance needs a reason", () => {
  assert.equal(withRow({ basis: "best-effort", keyUrl: null, checkedUrls: [url],
    missingEvidence: "No official answer" }).counts.verified, 1);
  assert.equal(withRow({ basis: "unavailable", mode: "human-assessment", reason: "Heading only" }).counts.verified, 1);
  for (const patch of [{ keyUrl: "" }, { visuallyChecked: false }, { duplicateCheck: "" }, { position: "1а" },
    { action: "correct" }, { basis: "best-effort" }, { basis: "unavailable" }, { basis: "other" }]) {
    assert.throws(() => withRow(patch));
  }
});
