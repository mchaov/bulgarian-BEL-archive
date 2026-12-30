import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { archive, counts, sha, view } from '../../tools/archive-data.mjs';
import { bundle } from '../../tools/export/bundle.mjs';
import { schemas } from '../../tools/validation/schema.mjs';
import { verify, verifyFiles } from '../../tools/validation/verify.mjs';

const source = Buffer.from('Мила чете книга.\n1. Кой чете?\n2. Какво чете този герой?\f1. Мила\n2. книга');
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');
const documentId = sha(source);
const url = 'https://example.org/paper.txt';
const paperId = 'BEL-2026-MAIN-3';
const register = 'sources/papers/BEL.json';
const compiled = 'compiled/BEL/2026.json';
const repo = view();
const validate = schemas(repo);

// Only the schema definitions come from the checkout. The sample paper has two
// positions sharing a passage and its image, with the key on a separate page.
function fixture() {
  const series = { id:'BEL', name:'Четене', collectionIds:[3], rounds:['MAIN'] };
  const document = { id:documentId, sha256:documentId, size:source.length, path:'raw/paper.txt',
    mediaType:'text/plain', originalNames:['paper.txt'], pageCount:2, urls:[url], referrers:[],
    series:['BEL'], roles:['question','key'], rights:{status:'undocumented'} };
  const image = { id:'dot.png', path:'assets/dot.png', sha256:sha(png), size:png.length,
    width:1, height:1, alt:'Точка', usage:'published' };
  const positions = ['1','2'].map(position => ({ position, status:'published', problemId:'BEL-2026-3-' + position }));
  const edition = {
    $schema:'../../schemas/edition.schema.json', version:1, language:'bg', competitionId:'BEL', year:2026,
    materials:[{ id:'text', text:'Мила чете книга.', images:[image.id], documentId, pages:[1],
      print:{images:[image.id],role:'passage',audience:'student'} }],
    problems:positions.map(({problemId},i) => ({
      id:problemId, title:['Читателят','Предметът'][i], statement:['Кой чете?', 'Какво чете този герой?'][i],
      materialIds:['text'], skills:['reading'], responseType:'short', print:{images:[]},
    })),
    appearances:positions.map(({position,problemId},i) => ({
      paperId, problemId, position, number:position, primary:true, ...(i === 1 && { dependsOn:['1'] }),
      assessment:{basis:'official-key', mode:'direct', answer:['Мила','книга'][i], maxPoints:2, print:{images:[]}},
      citations:[
        {label:'Текст', roles:['question'], documentId, pages:[1], url:url + '#page=1'},
        {label:'Ключ', roles:['key'], documentId, pages:[2], url:url + '#page=2'},
      ],
    })),
  };
  const entries = {
    'catalog/collections.json':{ version:1, collections:[{ id:3, kind:'school', schoolGrade:3, name:'Трети клас' }] },
    'catalog/competitions.json':{ version:1, competitions:[{ ...series, status:'active', category:'contest',
      aliases:[], fullName:'Състезание по четене' }] },
    'catalog/classifications.json':{ version:1, skills:[{id:'reading',name:'Четене'}] },
    'catalog/response-types.json':{ version:1, responses:[{id:'short',name:'Кратък отговор'}] },
    'sources/documents.json':{ version:1, documents:[document] },
    'assets/manifest.json':{ version:1, assets:[image] },
    'sources/websites.json':{ version:1, series:[{ ...series, window:'March', pages:[{label:'Теми',url}] }] },
    'sources/scouting.json':{ version:1, entries:[] },
    'research/events.json':{ version:1, events:[] },
    'research/tracking.json':{ version:1, checks:{}, latest:{}, queue:{}, closedAliases:{}, unreviewed:[], archived:[] },
    [register]:{ version:1, competitionId:'BEL', papers:[{ id:paperId, year:2026, date:'2026-03-07',
      roundCode:'MAIN', collectionIds:[3], documentIds:[documentId], positions }] },
    [compiled]:edition,
  };
  const fs = {
    files:prefix => prefix === 'schemas' ? repo.files(prefix) : Object.keys(entries).filter(k => k.startsWith(prefix + '/')),
    load:path => path.startsWith('schemas/') ? repo.load(path) : structuredClone(entries[path]),
  };
  return { fs, entries, edition, document, image };
}

test('print decisions, public conflict notes and pictured choices are mandatory', () => {
  for (const edit of [
    e => delete e.problems[0].print,
    e => delete e.materials[0].print,
    e => e.materials[0].print.audience = 'everyone',
    e => e.materials[0].print.role = 'header',
    e => delete e.appearances[0].assessment.print.images,
    e => Object.assign(e.appearances[0].assessment,{conflict:'Other key',mode:'human-assessment'}),
    e => e.appearances[0].assessment.print.note = 'Check the source',
    e => e.problems[0].choices = [{label:'А',image:'dot.png'},{label:'Б',text:'не'}],
    e => e.problems[0].choices = [{label:'А',image:'dot.png',print:{images:[]}},{label:'Б',text:'не'}],
  ]) {
    const {edition} = fixture();
    edit(edition);
    assert.throws(() => validate('edition',edition,compiled), /BEL-2026-MAIN-3\/1 BEL-2026-3-1/);
  }
});

test('printable pictures belong to this use and its cited pages, with no silent fallback', () => {
  const {fs,edition,image} = fixture();
  const check = () => verify(fs,{checkFiles:false});
  const q = edition.problems[0], a = edition.appearances[0];
  q.print.images = [image.id];
  assert.throws(check,/problem.print.images.*unrelated/);
  image.source = {documentId,pages:[2],description:'Точка от ключа.'};
  assert.throws(check,/outside cited evidence/);
  image.source.pages = [1];
  check();
  image.relatedIds = [edition.problems[1].id];
  assert.throws(check,/wrong question/);
  delete image.relatedIds;
  delete a.assessment.answer;
  a.assessment.images = [image.id];
  assert.throws(check,/missing image-only answer/);
  a.assessment.print.images = [image.id];
  delete image.source;
  q.print.images = [];
  assert.throws(check,/shared between student and adult/);
  edition.materials[0].print.images = [];
  check();
});

test('standalone text, same-paper prerequisites and publication order are checked', () => {
  const {fs,edition} = fixture();
  const check = () => verify(fs,{checkFiles:false});
  const q = edition.problems[0];
  for (const s of ['<img src=x>', '**<u>дума**</u>', '<u>незатворено', '**дума']) {
    q.print.text = s;
    assert.throws(check,/problem.print.text/);
  }
  q.print.text = '**<u>Кой</u> чете?**';
  check();
  edition.appearances[0].dependsOn = ['2'];
  assert.throws(check,/dependsOn/);
  delete edition.appearances[0].dependsOn;
  edition.appearances.reverse();
  assert.throws(check,/outside register order/);
});

test('index citations require the exact original, filename and pages on a monitored index', () => {
  const {fs,entries,edition,document} = fixture();
  document.urls = [];
  document.referrers = [url];
  entries['sources/scouting.json'].entries.push({ series:'BEL', url, referrer:url, kind:'index', decision:'monitored',
    discovered:'2026-03-09', inspected:'2026-03-09', evidence:'Paper index', next:'Review updates' });
  entries['research/tracking.json'].archived.push({ series:'BEL', url, sha256:documentId, date:'2026-03-09' });
  for (const a of edition.appearances) for (const c of a.citations) {
    c.url = url;
    c.label += ' paper.txt';
  }
  const check = () => verify(fs, { checkFiles:false });
  check();
  const c = edition.appearances[0].citations[0];
  for (const field of [{ label:'other.txt' }, { url:url + '#page=1' }, { pages:[3] }, { pages:undefined },
    { url:'https://example.org/other' }]) {
    const saved = { ...c };
    Object.assign(c,field);
    assert.throws(check);
    Object.assign(c,saved);
  }
  entries['sources/scouting.json'].entries = [];
  assert.throws(check, /Missing archived source/);
});

test('a validated export preserves shared text, dependencies and grading with a reproducible digest', () => {
  const {fs} = fixture();
  const checked = verify(fs, {checkFiles:false});
  const result = bundle(checked);
  validate('export', result);
  const {sha256, ...payload} = result;
  assert.equal(sha(JSON.stringify(payload)), sha256);
  assert.equal(bundle(checked).sha256, sha256);
  assert.equal(JSON.stringify(payload).includes('"$schema"'), false);
  assert.ok(checked.data.editions[0].$schema);
  assert.equal(payload.counts.problems, 2);
  assert.equal(payload.counts.appearances, 2);
  assert.equal(payload.counts.memberships, 2);
  assert.equal(payload.counts.pendingPositions, 0);
  const [edition] = payload.editions;
  assert.equal(edition.materials.length, 1);
  assert.equal(edition.materials[0].text, 'Мила чете книга.');
  assert.deepEqual(edition.materials[0].images, ['dot.png']);
  assert.deepEqual(edition.problems.map(q => q.materialIds), [['text'],['text']]);
  assert.deepEqual(edition.appearances[1].dependsOn, ['1']);
  assert.equal(edition.appearances[1].assessment.answer, 'книга');
  checked.data.editions[0].materials[0].text = 'Мила чете стихотворение.';
  assert.notEqual(bundle(checked).sha256, sha256);
});

test('before publication a missing passage stays in the register without an inferred question', () => {
  const {fs,entries} = fixture();
  delete entries[compiled];
  entries['assets/manifest.json'].assets = [];
  entries[register].papers[0].positions = [{position:'1', status:'missing-passage', reason:'Missing text'}];
  const data = archive(fs, validate);
  const exported = bundle({data, totals:counts(data)});
  validate('export', exported);
  assert.deepEqual(exported.editions, []);
  assert.equal(exported.counts.pendingPositions, 1);
  assert.equal(exported.counts.appearances, 0);
  assert.equal(exported.counts.problems, 0);
});

test('whole-archive validation checks the passage, image, citation and position links', () => {
  function rejects(change, error) {
    const sample = fixture();
    change(sample);
    assert.throws(() => verify(sample.fs, {checkFiles:false}), error);
  }
  rejects(({edition}) => { edition.problems[0].materialIds = ['missing']; }, /Unknown or unrelated material missing/);
  rejects(({edition}) => { edition.materials[0].pages = [3]; }, /out-of-range page for text/);
  rejects(({edition}) => { edition.materials.push({...edition.materials[0],id:'extra'}); }, /Unused material/);
  rejects(({image}) => { image.usage = 'research'; }, /Unknown image dot\.png/);
  rejects(({entries}) => { entries[register].papers[0].positions[0].key = 'Текст'; }, /Wrong grading locator/);
  rejects(({entries}) => { entries[register].papers[0].positions[0].question = 'Ключ'; }, /Wrong question locator/);
  rejects(({edition}) => { edition.appearances[0].citations[1].pages = [1]; }, /Page locator mismatch/);
  rejects(({edition}) => { edition.appearances[0].dependsOn = ['2']; }, /earlier published dependency/);
});

test('originals and PNGs reject changed bytes, missing files, unlisted files and inconsistent aliases', t => {
  // verifyFiles reads bytes directly from disk. Only these two tiny files need a physical view.
  const base = mkdtempSync(join(tmpdir(), 'bel-files-'));
  t.after(() => rmSync(base, {recursive:true, force:true}));
  const fs = view(undefined,base);
  const {document,image} = fixture();
  const originals = new Map([[document.id,document]]);
  const assets = new Map([[image.id,image]]);
  const check = () => verifyFiles(fs,originals,assets);
  mkdirSync(fs.locate('raw'));
  mkdirSync(fs.locate('assets'));
  assert.throws(check, /Unknown or duplicate document/);
  writeFileSync(fs.locate(document.path),source);
  assert.throws(check, /Missing or duplicate image path/);
  writeFileSync(fs.locate(image.path),png);
  check();
  assert.throws(() => verifyFiles(fs,new Map([[document.id,{...document,path:'raw/Paper.txt'}]]),assets),
    /Unknown or duplicate document/);
  assert.throws(() => verifyFiles(fs,originals,new Map([[image.id,{...image,path:'assets/DOT.png'}]])),
    /Missing or duplicate image path/);
  assert.throws(() => verifyFiles(fs,new Map(),assets), /Unlisted source/);
  assert.throws(() => verifyFiles(fs,originals,new Map()), /Unlisted image/);
  assets.set('alias.png',{...image,id:'alias.png'});
  check();
  assets.get('alias.png').width++;
  assert.throws(check, /Different bytes for alias/);
  assets.delete('alias.png');
  writeFileSync(fs.locate(document.path), Buffer.alloc(source.length));
  assert.throws(check, /Damaged original/);
  writeFileSync(fs.locate(document.path),source);
  const corrupt = Buffer.from(png);
  corrupt[32] ^= 1;
  writeFileSync(fs.locate(image.path),corrupt);
  assert.throws(check, /Image checksum or dimensions differ/);
  writeFileSync(fs.locate(image.path),png);
  image.height++;
  assert.throws(check, /Image checksum or dimensions differ/);
});

test('archive paths reject traversal, wrong case and mismatched edition years', () => {
  for (const path of ['../raw/paper.txt', 'assets/../dot.png', 'X:/raw/paper.txt', 'raw\\paper.txt']) {
    assert.throws(() => repo.locate(path), /Invalid relative path/);
  }
  assert.throws(() => view('../staged'), /Invalid review path/);
  for (const [file,wrong,error] of [
    [register,'sources/papers/bel.json',/Misplaced register/],
    [compiled,'compiled/bel/2026.json',/Misplaced edition/],
    [compiled,'compiled/BEL/2025.json',/Misplaced edition/],
  ]) {
    const {entries,fs} = fixture();
    entries[wrong] = entries[file];
    delete entries[file];
    assert.throws(() => archive(fs),error);
  }
});

test('school grade is explicit and independent from the collection ID', () => {
  const school = {id:42, name:'Трети клас', kind:'school', schoolGrade:3};
  const check = c => validate('collection', {version:1, collections:[c]});
  check(school);
  check({id:3, name:'Участници', kind:'other'});
  assert.throws(() => check({...school, schoolGrade:13}));
  assert.throws(() => check({...school, kind:'other'}));
  assert.throws(() => check({...school, grade:3}));
});

test('a later edition can repeat a question with its own local text and assessment', () => {
  const {fs,entries,edition} = fixture();
  const original = entries[register].papers[0];
  const later = 'BEL-2027-MAIN-3';
  const position = {...original.positions[0], status:'duplicate'};
  entries[register].papers.push({...original, id:later, year:2027, date:'2027-03-07', positions:[position]});
  const repeat = {
    ...edition.appearances[0], primary:false, paperId:later,
    presentation:{statement:'Кой е читателят?', responseType:'short', materialIds:['second-text'], print:{images:[]}},
    assessment:{basis:'official-key', mode:'direct', answer:'Мила', maxPoints:3, print:{images:[]}},
  };
  entries['compiled/BEL/2027.json'] = {
    ...edition, year:2027, materials:[{...edition.materials[0], id:'second-text'}], problems:[], appearances:[repeat],
  };
  const out = bundle(verify(fs, {checkFiles:false}));
  validate('export', out);
  assert.equal(out.counts.problems, 2);
  assert.equal(out.counts.memberships, 2);
  assert.equal(out.counts.appearances, 3);
  assert.equal(out.counts.repeats, 1);
  assert.equal(out.counts.alternatePresentations, 1);
  assert.deepEqual(out.editions.map(e => e.appearances[0].assessment.maxPoints), [2,3]);
  delete repeat.presentation;
  assert.throws(() => verify(fs, {checkFiles:false}), /Unknown or unrelated material/);
});
