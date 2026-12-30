import assert from 'node:assert/strict';
import test from 'node:test';
import { archive, view } from '../../tools/archive-data.mjs';
import { printInventory } from '../../tools/reporting/print.mjs';
import { checkMember } from '../../tools/validation/materials.mjs';

const data = archive(view(process.env.BEL_REVIEW_OVERLAY));
const { records, expand, complete, partial, totals } = printInventory(data);
const at = (paper,n) => records.get(paper).get(String(n));
const text = x => x.print.text ?? x.statement ?? x.text;
const passages = r => r.materials.filter(m => m.print.role === 'passage');
const positions = rows => rows.map(r => r.appearance.position);

test('all response types resolve through the effective presentation', () => {
  assert.deepEqual(Object.keys(totals.response).sort(),data.responseTypes.responses.map(r => r.id).sort());
  assert.equal(Object.values(totals.basis).reduce((a,b) => a+b),totals.appearances);
});

test('one problem has separate ASB and NVO papers, local readings and grades', () => {
  const asb = at('ASB-2026-MAIN-3',3), nvo = at('NVO-2023-MAIN-4',13);
  assert.equal(asb.problem.id,'ASB-2026-3-03');
  assert.equal(asb.problem,nvo.problem);
  assert.equal(nvo.body,nvo.appearance.presentation);
  assert.deepEqual([asb.grades,nvo.grades],[[3],[4]]);
  for (const r of [asb,nvo]) {
    const [m] = passages(r);
    assert.match(text(m),/<u>съмнението<\/u>/i);
    assert.match(m.credit ?? text(m),/Антонова/);
    assert.equal(r.appearance.assessment.correctChoice,'Б');
    assert.equal(r.appearance.assessment.maxPoints,2);
  }
  assert.notEqual(passages(asb)[0].documentId,passages(nvo)[0].documentId);
  for (let n=6;n<=11;n++) {
    const r = at('ASB-2026-MAIN-3',n);
    assert.equal(passages(r).length,1);
    assert.ok(r.materials.some(m => m.print.role === 'instruction'));
  }
  const task = at('ASB-2026-MAIN-3',25);
  assert.equal(task.body.print.images.length,2);
  assert.equal(task.appearance.assessment.criteria.length,9);
  const author = at('ASB-2024-MAIN-4',7);
  assert.ok(passages(author)[0].credit.includes('Валери Петров'));
  for (const m of author.materials) assert.doesNotMatch(text(m),/Бяла приказка|Валери Петров/);
});

test('emphasis and adult scripts survive without printing neighbouring questions', () => {
  const water = at('OBEL-2012-REG-7',16);
  assert.match(text(water.body),/<u>е годна<\/u>/);
  assert.deepEqual(water.body.print.images,[]);
  for (const n of [19,20]) {
    const r = at('OBR-2019-MAIN-4',n);
    assert.ok(r.body.images.includes('obr-2019-main-4-20a.png'));
    assert.ok(!r.body.print.images.includes('obr-2019-main-4-20a.png'));
  }
  const retelling = at('OBEL-2010-REG-6','retelling');
  assert.ok(retelling.materials.every(m => m.print.audience === 'adult'));
  assert.ok(retelling.materials.some(m => m.print.role === 'instruction' && /два пъти/.test(text(m))));
  assert.match(text(passages(retelling)[0]),/МОСТЪТ/);
  assert.doesNotMatch(text(retelling.body),/Разярената река/);
});

test('a prerequisite is pupil work and image-only keys have approved diagrams', () => {
  const [words,storm] = expand('LYUB-2026-MAIN-2',['16']);
  assert.deepEqual(positions([words,storm]),['15','16']);
  assert.match(words.appearance.assessment.print.note,/гр[ъЪ]мотевиц/);
  assert.ok(at('LYUB-2024-MAIN-5',14).appearance.assessment.print.images.length);
  for (const [paper,n] of [['LYUB-2020-SECOND-5',18],['LYUB-2022-MAIN-5',18],['LYUB-2025-MAIN-5',16]]) {
    const key = at(paper,n).appearance.assessment;
    assert.ok(key.print.images.length);
    assert.equal(key.answer,undefined);
  }
});

test('Montana groups by reading while Burgas and Ruse keep different keys', () => {
  const id = 'NTBEL-2010-MUN-7-MONTANA';
  const rows = [...records.get(id).values()];
  assert.ok(complete.includes(id));
  assert.equal(rows.length,60);
  const passage = passages(rows[0])[0];
  assert.ok(passage);
  assert.equal(rows.filter(r => passages(r).includes(passage)).length,7);
  assert.ok(rows.every(r => r.materials.some(m => m.print.role === 'paper-instruction')));
  const b = at('NTBEL-2010-MUN-7-BURGAS',20), r = at('NTBEL-2010-MUN-7-RUSE',22);
  assert.equal(b.problem,r.problem);
  assert.notDeepEqual(b.appearance.citations,r.appearance.citations);
  assert.notDeepEqual(b.appearance.assessment,r.appearance.assessment);
});

test('dictations are private, deduplicated and never inferred for incomplete papers', () => {
  const chain = expand('NVO-2012-MAIN-4',['2','1']);
  assert.deepEqual(positions(chain),['dictation','1','2']);
  const pair = expand('NVO-2008-MAIN-4',['2','1']);
  assert.deepEqual(positions(pair),['dictation','1','2']);
  for (const rows of [chain,pair]) {
    const script = passages(rows[0]).find(m => m.print.audience === 'adult');
    assert.ok(script);
    assert.ok(rows.every(r => !text(r.body).includes(text(script))));
  }
  const dictation = at('NVO-2022-MAIN-4','dictation');
  assert.ok(dictation.materials.some(m => m.print.role === 'instruction' &&
    m.print.audience === 'adult' && /✓✓ - голяма пауза/.test(text(m))));
  assert.doesNotMatch(text(passages(dictation)[0]),/Легенда за четец/);
  for (const id of ['NVO-2013-MAIN-4','NVO-2021-MAIN-4']) {
    assert.ok(partial.find(p => p.paperId === id).missing.some(x => x.position === 'dictation' && x.reason));
    assert.throws(() => expand(id,['dictation']),/Unpublished/);
  }
});

test('DZI part instructions are separate from charts, responses and grading', () => {
  const id = 'DZI-2026-AUG-12';
  for (let n=14;n<=21;n++) {
    const r = at(id,n);
    assert.equal(passages(r).length,1);
    assert.equal(passages(r)[0].print.images.length,1);
    assert.ok(r.materials.some(m => m.print.role === 'paper-instruction'));
  }
  assert.equal(at(id,41).body.responseType,'extended');
  assert.equal(at(id,41).appearance.assessment.basis,'unavailable');
  const recovered = at('DZI-2008-MAY-12',41).appearance;
  assert.equal(recovered.citations.filter(c => c.roles.includes('criteria') && c.member).length,2);
  assert.ok(at('DZI-2008-MAY-12',1).appearance.assessment.print.note);
});

test('a PDF member cannot borrow a locator from its sibling in the same archive', () => {
  const {citations} = at('DZI-2008-MAY-12',41).appearance;
  const [first,second] = citations.filter(c => c.roles.includes('criteria'));
  const doc = data.documents.documents.find(d => d.id === first.documentId);
  assert.equal(first.url,second.url);
  assert.notEqual(first.documentId,second.documentId);
  checkMember(doc,first,'41');
  for (const change of [second,{pages:[]},{label:'Критерии'},{url:first.url+'#page=1'}]) {
    assert.throws(() => checkMember(doc,{...first,...change},'41'),/extracted member/);
  }
});
