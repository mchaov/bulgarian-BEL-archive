import { existsSync } from "node:fs";
import { isDeepStrictEqual as same } from "node:util";
import { check, safe, json } from "../discovery/session.mjs";
import { list } from "../publication/files.mjs";
import { roles } from "../validation/content.mjs";
import { positionKey } from "./findings.mjs";

// A repeat must never silently inherit a different answer after a correction.
function index(base, staged) {
  const appearances = new Map(), problems = new Map(), materials = new Map();
  const names = new Set(list(base, "compiled"));
  if (staged) for (const path of list(base, staged + "/compiled")) names.add(path);
  for (const path of names) {
    const file = "compiled/" + path;
    const replacement = staged && staged + "/" + file;
    const edition = json(base, replacement && existsSync(safe(base, replacement)) ? replacement : file);
    const blocks = new Map(edition.materials.map(m => [m.id, m]));
    for (const problem of edition.problems) {
      check(!problems.has(problem.id), "Duplicate problem " + problem.id);
      problems.set(problem.id, problem);
    }
    for (const appearance of edition.appearances) {
      const key = positionKey(appearance);
      check(!appearances.has(key), "Duplicate paper position " + key);
      appearances.set(key, appearance);
      materials.set(key, blocks);
    }
  }
  return { appearances, problems, materials };
}

// Compare the content actually seen on the paper, including all prerequisites.
function effective(index, key, visiting = new Set()) {
  const appearance = index.appearances.get(key);
  check(appearance && !visiting.has(key), "Invalid dependency " + key);
  visiting.add(key);
  const problem = index.problems.get(appearance.problemId);
  const { id, title, skills } = problem;
  const body = appearance.presentation ?? problem;
  const blocks = (body.materialIds ?? []).map(name => index.materials.get(key).get(name));
  const dependencies = (appearance.dependsOn ?? []).map(position =>
    effective(index, positionKey({paperId: appearance.paperId, position}), visiting));
  visiting.delete(key);
  return { id, title, skills, body, blocks, dependencies, assessment: appearance.assessment };
}

function matchRow(review, key, appearance, action) {
  const row = review.ready.get(key)?.row;
  const mark = appearance.assessment;
  const has = (role, url, label) => {
    const id = role === "question" ? row.questionDocumentId : row.keyDocumentId;
    return appearance.citations.some(c => c.roles.includes(role) && c.url === url && c.label === label &&
      (!id || id === c.documentId || c.documentIds?.includes(id)));
  };
  check(row?.action === action && row.id === appearance.problemId && row.basis === mark.basis &&
    row.mode === mark.mode && has("question", row.questionUrl, row.question) &&
    (!roles[mark.basis] || has(roles[mark.basis], row.keyUrl, row.key)) &&
    (mark.basis !== "unavailable" || (!(row.key || row.keyUrl) || has("guidance", row.keyUrl, row.key))) &&
    (mark.basis !== "best-effort" || (row.missingEvidence === mark.missingEvidence && same(row.checkedUrls, mark.checkedUrls))),
    "Evidence mismatch " + key);
}

export function match(base, staged, review) {
  check(!review.counts.pending, "Finish or separate pending reviews");
  const previous = index(base), proposed = index(base, staged);
  for (const id of previous.problems.keys()) check(proposed.problems.has(id), "Cannot remove problem " + id);
  for (const [key, a] of previous.appearances) {
    const later = proposed.appearances.get(key);
    check(later?.problemId === a.problemId && a.primary === later.primary, "Changed paper identity " + key);
  }
  const touched = new Set();
  for (const [key, a] of proposed.appearances) {
    const old = previous.appearances.get(key);
    const problem = proposed.problems.get(a.problemId);
    check(problem, "Unknown problem ID " + a.problemId);
    if (old && same(old, a) && same(effective(previous, key), effective(proposed, key))) continue;
    matchRow(review, key, a, old ? "correct" : a.primary ? "add" : "repeat");
    touched.add(key);
  }
  check(touched.size === review.ready.size, "Unapplied verified positions");
  const bySeries = new Map();
  for (const p of review.papers) {
    if (!p.positions.some(row => ["verified", "published", "duplicate"].includes(row.status))) continue;
    const path = "sources/papers/" + p.series + ".json";
    if (!bySeries.has(p.series)) {
      const register = json(base, existsSync(safe(base, staged + "/" + path)) ? staged + "/" + path : path);
      bySeries.set(p.series, new Map(register.papers.map(x => [x.id, x])));
    }
    const paper = bySeries.get(p.series).get(p.paperId);
    check(paper && same(paper.collectionIds, p.collectionIds) && paper.dateLabel === p.period &&
      paper.roundCode === p.round && same(paper.positions.map(x => x.position), p.numbers),
      "Paper register mismatch " + p.paperId);
    for (const [i, row] of p.positions.entries()) {
      const current = paper.positions[i];
      const key = positionKey({ paperId: p.paperId, position: row.position });
      if (row.status === "verified") {
        const a = proposed.appearances.get(key);
        check(current.problemId === row.id && current.status === (a.primary ? "published" : "duplicate") &&
          current.question === row.question && (current.key ?? null) === (row.key ?? null), "Wrong locator " + key);
      } else {
        check(current.status === row.status && current.problemId === row.id, "Changed review outcome " + key);
      }
    }
  }
}
