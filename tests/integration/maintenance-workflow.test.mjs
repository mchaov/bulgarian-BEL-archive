import { test } from "node:test";
import assert from "node:assert/strict";
import { tmpdir } from "node:os";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { inspect } from "../../tools/discovery/check.mjs";
import { fileHash, safe, json, save, session, workPath } from "../../tools/discovery/session.mjs";
import { archive } from "../../tools/archive/index.mjs";
import { inspectReview } from "../../tools/review/index.mjs";
import { publish } from "../../tools/publication/index.mjs";
import { recover } from "../../tools/publication/transaction.mjs";

const url = "https://example.org/";
const questionUrl = url + "source.pdf";
const series = { id: "LYUB", pages: [{ url }], rounds: ["MAIN"], collectionIds: [1, 2] };
const row = { position: "13а", status: "verified", action: "add", id: "LYUB-2027-1-13a", question: "с. 1", questionUrl,
  key: "с. 1", keyUrl: questionUrl, basis: "official-key", mode: "direct", reason: "Only a key.",
  duplicateCheck: "Searched by statement", visuallyChecked: true };
const paper = { paperId: "LYUB-2027-MAIN-1", series: "LYUB", collectionIds: [1], round: "MAIN", period: "04.12.2027", url,
  status: "reviewed", numbers: [row.position], positions: [row] };
const appearance = { paperId: paper.paperId, position: row.position, number: row.position, problemId: row.id,
  assessment: { basis: row.basis, mode: row.mode, answer: "гора" }, primary: true,
  citations: [{ url: questionUrl, label: "с. 1", roles: ["question", "key"] }] };
const edition = { version: 1, language: "bg", competitionId: "LYUB", year: 2027, materials: [], problems: [{ id: row.id, statement: "Допиши думата." }],
  appearances: [appearance] };
const register = { papers: [{ id: paper.paperId, positions: [{ position: row.position, status: "published", problemId: row.id,
  question: row.question, key: row.key }], collectionIds: [1], dateLabel: paper.period, roundCode: "MAIN" }] };
const run = "2027-12-05-01";
const path = workPath(run);
const staged = path + "/staged/";
const findings = { id: run, started: "2027-12-05", filters: {}, checks: [], archives: [], papers: [paper], events: [], notes: [] };
const tracking = { version: 1, checks: {}, latest: {}, queue: {}, closedAliases: {}, unreviewed: [], archived: [] };
const compiled = "compiled/LYUB/2027.json";
const papers = "sources/papers/LYUB.json";
const execute = () => {};

function baseFor(t) {
  const base = mkdtempSync(join(tmpdir(), "archive-test-"));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  save(base, "sources/websites.json", { version: 1, series: [series] });
  save(base, "sources/scouting.json", { version: 1, entries: [] });
  save(base, "sources/documents.json", { version: 1, documents: [] });
  save(base, "research/tracking.json", tracking);
  save(base, "research/events.json", { version: 1, events: [] });
  return base;
}

function prepare(t) {
  const base = baseFor(t);
  save(base, path + "/findings.json", findings);
  save(base, staged + compiled, edition);
  save(base, staged + papers, register);
  inspectReview(base, run, { prepare: true, execute });
  return { base, approval: publish(base, run, { execute }).digest };
}

test("offline imports bind direct URLs to candidates and keep separate receipts for a shared index", async t => {
  const base = baseFor(t);
  const index = { series:"LYUB", url, referrer:url, decision:"monitored", kind:"index", discovered:"2025-01-01",
    inspected:"2025-01-01", evidence:"Public list", next:"Check for revisions" };
  const candidate = { ...index, decision:"document", kind:"paper", url:questionUrl, year:2025, round:"MAIN", queuedOn:index.inspected };
  save(base, "sources/scouting.json", { version:1, entries:[index, candidate] });
  const offline = { log() {}, fetchImpl: () => assert.fail("Unexpected network access") };
  const initial = await inspect(base, { offline:true, series:"LYUB" }, offline);
  assert.deepEqual(initial.checks, []);
  const local = opts => archive(base, { run:initial.id, ...opts }, offline.fetchImpl);
  const docs = [];
  for (const name of ["first.pdf","second.pdf","third.pdf"]) {
    const file = join(base, name);
    writeFileSync(file, "%PDF-" + name);
    const direct = name === "third.pdf";
    const options = direct ? { file, url:questionUrl } : { file, referrer:url };
    const imported = await local(options);
    assert.equal(imported.originalName, name);
    assert.deepEqual(await local(options), imported);
    assert.equal(fileHash(base, imported.path), imported.sha256);
    docs.push({ sha256:imported.sha256, series:["LYUB"], urls:direct ? [questionUrl] : [], referrers:[url], originalNames:[name] });
  }
  const file = join(base, "first.pdf");
  await assert.rejects(() => local({ file, referrer:url + "other" }), /monitored index/);
  await assert.rejects(() => local({ file, referrer:url, url:questionUrl }), /instead of/);
  await assert.rejects(() => local({ file, url:url + "other.pdf" }), /reviewed URL/);
  await assert.rejects(() => local({ file, url:"https://another.example/file.pdf" }), /Host needs approval/);
  const scoped = await inspect(base, { series:"LYUB", year:"2025", offline:true }, offline);
  await assert.rejects(() => local({ run:scoped.id, file, referrer:url }), /monitored index/);
  writeFileSync(file, "<html>Error</html>");
  await assert.rejects(() => local({ file, referrer:url }), /format/);
  save(base, "sources/documents.json", { version:1, documents:docs });
  assert.equal(session(base, initial.id).findings.archives.length, 3);
  inspectReview(base, initial.id, { prepare:true, execute });
  const result = json(base, workPath(initial.id) + "/staged/research/tracking.json");
  assert.deepEqual(result.archived.map(e => e.sha256), docs.map(d => d.sha256));
  assert.deepEqual(result.checks, {});
});

test("separately supplied PDFs retain their own receipts under the same approved ZIP", async t => {
  const base = baseFor(t);
  const parent = url + "exam.zip";
  const candidate = { series:"LYUB", url:parent, referrer:url, decision:"document", kind:"paper",
    year:2025, round:"MAIN", discovered:"2025-01-01", inspected:"2025-01-01", queuedOn:"2025-01-01",
    evidence:"Published members", next:"Check for revisions" };
  save(base, "sources/scouting.json", { version:1, entries:[candidate] });
  const offline = { log() {}, fetchImpl: () => assert.fail("Unexpected network access") };
  const {id} = await inspect(base, { offline:true,series:"LYUB" }, offline);
  const docs = [];
  for (const member of ["test.pdf","key.pdf"]) {
    const file = join(base,member);
    writeFileSync(file, "%PDF-" + member);
    const capture = name => archive(base,{run:id,file,url:parent,member:name},offline.fetchImpl);
    await assert.rejects(capture("other.pdf"), /extracted PDF/);
    const item = await capture(member);
    assert.equal(item.member,member);
    assert.equal(item.url,parent);
    docs.push({sha256:item.sha256,series:["LYUB"],urls:[],memberOf:parent,originalNames:[member],referrers:[parent]});
  }
  save(base,"sources/documents.json",{version:1,documents:docs});
  inspectReview(base,id,{prepare:true,execute});
  const result = json(base,workPath(id) + "/staged/research/tracking.json");
  assert.deepEqual(result.archived.map(e => e.sha256),docs.map(d => d.sha256));
});

test("failed pages resume, successful pages wait for a fresh run and only approved hosts download", async t => {
  const base = baseFor(t);
  const seen = [];
  const deps = { log() {}, fetchImpl: async path => {
    seen.push(path);
    if (seen.length === 1) return new Response("", { status: 503 });
    return new Response('<a href="source.pdf">Тема 2027</a><a href="https://another.example/solution">Решение</a>');
  } };
  const failed = await inspect(base, { series: "LYUB" }, deps);
  assert.equal(failed.checks[0].status, "failed");
  const sessionId = failed.id;
  const checked = await inspect(base, { run: sessionId }, deps);
  assert.equal(checked.checks[0].status, "checked");
  await inspect(base, { run: sessionId }, deps);
  await assert.rejects(() => inspect(base, { run: sessionId, year: "2026" }, deps));
  await assert.rejects(() => archive(base, { run: sessionId, url: "https://another.example/solution" }, deps.fetchImpl));
  await assert.rejects(() => archive(base, { run: sessionId, url: url + "other.pdf" }, deps.fetchImpl));
  assert.deepEqual(seen, [url, url]);
  const download = text => archive(base, { run: sessionId, url: questionUrl }, async () => new Response("%PDF-" + text));
  const first = await download("one");
  assert.equal((await download("one")).path, first.path);
  assert.notEqual((await download("two")).path, first.path);
  assert.equal(session(base, sessionId).findings.archives.length, 2);
  assert.equal(readFileSync(safe(base, first.path), "utf8"), "%PDF-one");
  assert.equal(existsSync(join(base, "raw")), false);
  inspectReview(base, sessionId, { prepare: true, execute });
  const result = json(base, workPath(sessionId) + "/staged/research/tracking.json");
  assert.equal(result.archived.length, 0);
  assert.equal(result.unreviewed.length, 2);
  assert.equal(result.checks.LYUB[url].status, "checked");
});

test("dry runs leave the live files intact and only an exact approval promotes the batch", t => {
  const { base, approval } = prepare(t);
  assert.equal(fileHash(base, compiled), null);
  assert.throws(() => publish(base, run, { approval: "wrong", execute }), /Approval/);
  const calls = [];
  const result = publish(base, run, { approval, execute: (cwd, ...args) => calls.push(args) });
  assert.equal(result.dryRun, false);
  assert.deepEqual(calls, [["validation", "--overlay", staged.slice(0, -1)], ["validation"], ["reporting", "--check"]]);
  assert.deepEqual(json(base, compiled), edition);
  assert.throws(() => publish(base, run, { approval, execute }), /Already published/);
});

test("approval is stale after edits to staging, findings or the archive baseline", t => {
  for (const name of [staged + compiled, path + "/findings.json", "sources/websites.json"]) {
    const { base, approval } = prepare(t);
    save(base, name, { changed: true });
    assert.throws(() => publish(base, run, { approval, execute }), /Stale batch/);
    assert.equal(fileHash(base, compiled), null);
  }
});

test("failed final verification undoes replacements and new files", t => {
  const { base, approval } = prepare(t);
  const track = "research/tracking.json";
  const old = fileHash(base, track);
  assert.throws(() => publish(base, run, { approval, execute: (_, tool, mode) => {
    if (mode === "--check") throw Error("report mismatch");
  } }), /report mismatch/);
  assert.equal(fileHash(base, compiled), null);
  assert.equal(fileHash(base, track), old);
  assert.equal(fileHash(base, path + "/publication.json"), null);
  assert.ok(publish(base, run, { approval, execute }));
});

test("interrupted publication requires explicit recovery, preserving external edits", t => {
  const { base, approval } = prepare(t);
  const { files } = json(base, path + "/batch.json");
  save(base, ".work/.publication/journal.json", { id: run, digest: approval, files });
  assert.throws(() => publish(base, run, { approval, execute }), /recovery/);
  save(base, compiled, { external: true });
  assert.throws(() => recover(base, run), /External edit/);
  assert.deepEqual(json(base, compiled), { external: true });
  save(base, compiled, edition);
  recover(base, run);
  assert.equal(fileHash(base, compiled), null);
});

test("path traversal, unreviewed changes and mismatched evidence cannot be staged", t => {
  const base = baseFor(t);
  for (const path of ["../wrong", "/external", "X:/external", "a\\b", "raw/CON.pdf"]) assert.throws(() => safe(base, path));
  assert.throws(() => workPath("2027-02-29-01"));
  save(base, path + "/findings.json", findings);
  save(base, staged + compiled, edition);
  save(base, staged + papers, register);
  const attempt = () => inspectReview(base, run, { prepare: true, execute });
  save(base, staged + compiled, { ...edition, appearances: [{ ...appearance, citations: [] }] });
  assert.throws(attempt, /Evidence mismatch/);
  save(base, staged + compiled, edition);
  save(base, path + "/findings.json", { ...findings, papers: [] });
  assert.throws(attempt, /Evidence mismatch/);
  save(base, path + "/findings.json", findings);
  save(base, staged + "tools/change.mjs", {});
  assert.throws(attempt, /Unexpected staged/);
});

test("repeats and corrections protect stable IDs, inherited content and original positions", t => {
  const base = baseFor(t);
  const old = { ...appearance, primary: false, position: "14", number: "14" };
  const duplicate = { ...row, position: "14", action: "repeat" };
  const next = { ...edition, appearances: [appearance, old] };
  const updated = {
    ...paper, numbers: [row.position, "14"],
    positions: [{ id: row.id, position: row.position, status: "published" }, duplicate],
  };
  const p = register.papers[0];
  const both = { papers: [{ ...p, positions: [...p.positions, { ...p.positions[0], position: "14", status: "duplicate" }] }] };
  save(base, compiled, edition);
  save(base, papers, register);
  save(base, staged + compiled, next);
  save(base, staged + papers, both);
  save(base, path + "/findings.json", { ...findings, papers: [updated] });
  const attempt = () => inspectReview(base, run, { prepare: true, execute });
  save(base, staged + compiled, { ...next, appearances: [{ ...appearance, problemId: "WRONG" }, old] });
  assert.throws(attempt, /identity/);
  save(base, staged + compiled, next);
  save(base, staged + papers, { papers: [{ ...p, positions: both.papers[0].positions, dateLabel: "2026" }] });
  assert.throws(attempt, /register/);
  save(base, staged + papers, both);
  assert.equal(attempt().counts.verified, 1);
  const { digest: approval } = publish(base, run, { execute });
  publish(base, run, { approval, execute });
  const nextRun = "2027-12-06-02";
  const nextPath = workPath(nextRun);
  const changed = { ...next, problems: [{ id: row.id, statement: "Допиши думите." }] };
  save(base, nextPath + "/staged/" + compiled, changed);
  const correction = { ...row, action: "correct", previous: "Допиши думата.", reason: "Published correction" };
  const correctionPaper = { ...updated, positions: [correction, { ...duplicate, status: "duplicate" }] };
  save(base, nextPath + "/findings.json", { ...findings, id: nextRun, papers: [correctionPaper] });
  const correct = () => inspectReview(base, nextRun, { prepare: true, execute });
  assert.throws(correct, /Evidence mismatch/);
  correctionPaper.positions[1] = { ...correction, position: "14" };
  save(base, nextPath + "/findings.json", { ...findings, id: nextRun, papers: [correctionPaper] });
  assert.equal(correct().counts.verified, 2);
});

test("a draft or a later watch-list change cannot authorize an earlier check", async t => {
  const base = baseFor(t);
  const external = "https://different.example/source.pdf";
  const original = await inspect(base, { series: "LYUB" }, {
    log() {}, fetchImpl: async () => new Response('<a href="' + external + '">Тема</a>'),
  });
  const updated = { version: 1, series: [{ ...series, pages: [{ url }, { url: "https://different.example/" }] }] };
  save(base, workPath(original.id) + "/staged/sources/websites.json", updated);
  const blocked = () => archive(base, { run: original.id, url: external }, () => assert.fail("Unapproved fetch"));
  await assert.rejects(blocked, /needs approval/);
  save(base, "sources/websites.json", updated);
  await assert.rejects(blocked, /reviewed URL/);
  await assert.rejects(() => inspect(base, { run: original.id }, { fetchImpl: () => assert.fail("Unexpected fetch") }),
    /Watch list changed/);
});

test("a revised passage requires review of both the question and its dependent answer", t => {
  const base = baseFor(t);
  const dependent = { ...appearance, position: "14", number: "14", problemId: "LYUB-2027-1-14", dependsOn: [row.position] };
  const original = {
    ...edition,
    materials: [{ id: "excerpt", text: "Една дума." }],
    problems: [
      { ...edition.problems[0], materialIds: ["excerpt"] },
      { id: dependent.problemId, statement: "Препиши предишния отговор." },
    ],
    appearances: [appearance, dependent],
  };
  const source = register.papers[0];
  const positions = [...source.positions, { ...source.positions[0], position: "14", problemId: dependent.problemId }];
  save(base, compiled, original);
  save(base, papers, { papers: [{ ...source, positions }] });
  save(base, staged + compiled, { ...original, materials: [{ id: "excerpt", text: "Една друга дума." }] });
  const corrected = { ...row, action: "correct", previous: "Една дума.", reason: "Restored omitted word" };
  const followup = { position: "14", status: "published", id: dependent.problemId };
  const update = (first, second) => save(base, path + "/findings.json", { ...findings, papers: [
    { ...paper, numbers: [row.position, "14"], positions: [first, second] },
  ] });
  const attempt = () => inspectReview(base, run, { prepare: true, execute });
  update({ position: row.position, status: "published", id: row.id }, followup);
  assert.throws(attempt, /Evidence mismatch .*13а/);
  update(corrected, followup);
  assert.throws(attempt, /Evidence mismatch .*14/);
  update(corrected, { ...corrected, position: "14", id: dependent.problemId });
  assert.equal(attempt().counts.verified, 2);
});

test("a heading-only answer row has to match its precise guidance locator", t => {
  const base = baseFor(t);
  const assessment = { basis: "unavailable", mode: "human-assessment", note: "Heading only" };
  const record = { ...row, basis: assessment.basis, mode: assessment.mode, reason: assessment.note };
  const citations = [
    { url: questionUrl, label: record.question, roles: ["question"] },
    { url: questionUrl, label: record.key, roles: ["guidance"] },
  ];
  save(base, staged + compiled, { ...edition, appearances: [{ ...appearance, citations, assessment }] });
  save(base, staged + papers, register);
  const attempt = keyUrl => {
    const updated = { ...paper, positions: [{ ...record, keyUrl }] };
    save(base, path + "/findings.json", { ...findings, papers: [updated] });
    return inspectReview(base, run, { prepare: true, execute });
  };
  assert.throws(() => attempt(questionUrl + "#page=2"), /Evidence mismatch/);
  assert.equal(attempt(questionUrl).counts.verified, 1);
});
