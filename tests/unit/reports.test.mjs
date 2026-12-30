import assert from 'node:assert/strict';
import test from 'node:test';
import { reports } from '../../tools/reporting/reports.mjs';

function fixture() {
  return {
    competitions: { competitions: [{ id:'ASB', status:'active', name:'Аз съм българче' }] },
    collections: { collections: [{ id:40, name:'Трети клас', schoolGrade:3 }] },
    registers: [{ competitionId:'ASB', papers:[] }], editions:[],
    documents: { documents:[] }, assets: { assets:[] }, events: { events:[] },
    websites: { series:[{ id:'ASB', pages:[{ url:'https://example.org/papers' }] }] },
    scouting: { version:1, entries:[] },
    tracking: { checks:{}, queue:{}, closedAliases:{}, latest:{}, archived:[], unreviewed:[] },
  };
}

function publish(data, year, assessments, primary = true) {
  const paperId = 'ASB-' + year + '-MAIN-3';
  const appearances = assessments.map((assessment,i) => ({
    paperId, position:String(i+1), problemId:'Q'+i, primary, assessment, citations:[],
  }));
  data.editions.push({ competitionId:'ASB', year, appearances, materials:[],
    problems:primary ? appearances.map(a => ({ id:a.problemId })) : [] });
  data.registers[0].papers.push({ id:paperId, year, collectionIds:[40],
    positions:appearances.map(({position,problemId}) => ({ position, problemId, status:primary ? 'published' : 'duplicate' })) });
}

test('all four summaries work before the first publication', () => {
  const report = reports(fixture());
  assert.deepEqual(Object.keys(report), ['OVERVIEW','COVERAGE','OUTSTANDING','LEDGER']);
  assert.ok(report.OVERVIEW.includes('No questions have been published yet.'));
  assert.ok(report.COVERAGE.includes('No school grade has published questions yet.'));
  assert.match(report.OUTSTANDING.join('\n'), /initial check · <https:\/\/example.org\/papers>/);
  assert.ok(report.LEDGER.join('\n').includes('https://github.com/mchaov/bulgarian-BEL-archive/issues/new'));
});

test('the ledger merges active register and queue positions while coverage shows both sources', () => {
  const data = fixture();
  const paperId = 'ASB-2026-MAIN-3';
  const passage = { position:'1а', status:'missing-passage' };
  const image = { position:'1б', status:'missing-image' };
  const criteria = { position:'2', status:'missing-criteria' };
  data.registers[0].papers.push(
    { id:paperId, positions:[passage,image,{position:'3',status:'excluded'}] },
    { id:'ASB-2026-CLOSED', positions:[passage] },
  );
  data.competitions.competitions.push({ id:'OLD', name:'Closed', status:'closed' });
  data.registers.push({ competitionId:'OLD', papers:[{id:'OLD-2020-MAIN',positions:[image]}] });
  data.tracking.closedAliases['ASB-2026-CLOSED'] = {};
  data.tracking.queue[paperId] = { series:'ASB', paperId, status:'incomplete', pending:['1а','2'], positions:[passage,criteria] };
  data.tracking.queue['ASB-2026-MAIN-4'] = { series:'ASB', paperId:'ASB-2026-MAIN-4', status:'located', pending:[], positions:[] };
  const { LEDGER, COVERAGE, OUTSTANDING } = reports(data);
  const ledger = LEDGER.join('\n');
  assert.match(ledger, /\*\*2 papers\*\*.*\*\*3 numbered questions or subparts\*\*/);
  assert.match(ledger, /passage or poem .* \| 1 \| 1 \|/);
  assert.match(ledger, /original image.* \| 1 \| 1 \|/);
  assert.match(ledger, /marking criteria \| 1 \| 1 \|/);
  assert.match(ledger, /confirm its question numbers \| 1 \| Unknown \|/);
  assert.doesNotMatch(ledger, /OLD-2020|-CLOSED/);
  assert.ok(COVERAGE.includes('| ASB | missing-passage | 2 | 1 |'));
  assert.ok(COVERAGE.includes('| ASB | missing-image | 1 | 0 |'));
  assert.ok(COVERAGE.includes('| ASB | missing-criteria | 0 | 1 |'));
  assert.match(OUTSTANDING.join('\n'), /registers also list 1 of these positions/);
});

test('assessment and grade tables count appearances in their editions and sum only explicit maxima', () => {
  const data = fixture();
  publish(data, 2025, [
    { basis:'official-key', mode:'direct', maxPoints:0 },
    { basis:'official-example', mode:'human-assessment', maxPoints:2.5 },
    { basis:'official-criteria', mode:'human-assessment', criteria:[{ text:'Критерий', points:4 }] },
  ]);
  publish(data, 2026, [{ basis:'official-key', mode:'direct', maxPoints:1 }], false);
  const { OVERVIEW, COVERAGE } = reports(data);
  assert.ok(OVERVIEW.includes('| official-key | direct | 2 | 2 | 0 | 1 |'));
  assert.ok(OVERVIEW.includes('| official-example | human-assessment | 1 | 1 | 0 | 2.5 |'));
  assert.ok(OVERVIEW.includes('| official-criteria | human-assessment | 1 | 0 | 1 | — |'));
  assert.ok(OVERVIEW.includes('| Total |  | 4 | 3 | 1 | 3.5 |'));
  assert.ok(COVERAGE.includes('| 3 | ASB | 2025 | 1 | 3 | 3 | 2 | 1 | 2.5 |'));
  assert.ok(COVERAGE.includes('| 3 | ASB | 2026 | 1 | 1 | 1 | 1 | 0 | 1 |'));
  assert.ok(COVERAGE.includes('| 40 | Трети клас | 3 | 3 |'));
});

test('published conflicts and missing evidence stay separate from the active gap total', () => {
  const data = fixture();
  publish(data, 2026, [
    { basis:'official-key', mode:'human-assessment', conflict:'Key | prompt\nmismatch' },
    { basis:'unavailable', mode:'human-assessment', note:'No guidance' },
    { basis:'best-effort', mode:'human-assessment', missingEvidence:'Missing original key', conflict:'Two variants' },
    { basis:'official-key', mode:'direct', note:'Routine note', explanation:{basis:'best-effort'} },
  ]);
  const { LEDGER, OUTSTANDING, OVERVIEW } = reports(data);
  assert.match(LEDGER.join('\n'), /\*\*0 papers\*\*.*\*\*0 numbered questions or subparts\*\*/);
  assert.ok(LEDGER.includes('## Optional grading notes'));
  assert.ok(OVERVIEW.some(s => s.includes('LEDGER.md#optional-grading-notes')));
  assert.deepEqual(LEDGER.filter(s => s.includes('../compiled/ASB/2026.json')), [
    '| [ASB-2026-MAIN-3](../compiled/ASB/2026.json) | 1 | 1 | 1, 3 |',
  ]);
  assert.doesNotMatch(OUTSTANDING.join('\n'), /ASB-2026-MAIN-3|\bpublished position|grading notes|No guidance|Two variants/);
});

test('completed repeats stay out of the queue alongside a missing reading passage', () => {
  const data = fixture();
  const assessment = { basis:'unavailable', mode:'human-assessment', note:'No key', conflict:'Printed twice' };
  publish(data, 2025, [assessment]);
  publish(data, 2026, [assessment], false);
  const paperId = 'ASB-2026-MAIN-4';
  const position = { position:'retelling', status:'missing-passage', next:'Find the passage' };
  data.registers[0].papers.push({ id:paperId, positions:[position] });
  data.tracking.queue[paperId] = { series:'ASB', paperId, status:'incomplete', pending:['retelling'], positions:[position] };
  const { LEDGER, OUTSTANDING } = reports(data);
  const outstanding = OUTSTANDING.join('\n');
  assert.match(outstanding, /1 unpublished position and 0 papers/);
  assert.match(outstanding, /ASB-2026-MAIN-4.*missing-passage.*Find the passage/);
  assert.doesNotMatch(outstanding, /MAIN-3|No key|Printed twice/);
  assert.equal(LEDGER.filter(s => s.endsWith('| 1 | 0 | 1 |')).length, 2);
});
