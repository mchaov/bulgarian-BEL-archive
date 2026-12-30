import { parseArgs } from 'node:util';
import { main } from '../discovery/session.mjs';
import { view } from '../archive-data.mjs';
import { verify } from '../validation/verify.mjs';

const index = rows => new Map(rows.map(x => [x.id,x]));
const count = (rows, key) => Object.fromEntries(
  Object.entries(Object.groupBy(rows,key)).map(([k,v]) => [k,v.length]));

// Run on verified data. Positions are opaque and paper order comes from the register.
export function printInventory(data) {
  const papers = index(data.registers.flatMap(r => r.papers));
  const problems = index(data.editions.flatMap(e => e.problems));
  const collections = index(data.collections.collections);
  const approved = new Set(), records = new Map(), complete = [], partial = [];
  for (const e of data.editions) {
    const local = index(e.materials);
    for (const a of e.appearances) {
      const problem = problems.get(a.problemId);
      const body = a.presentation ?? problem;
      const paper = papers.get(a.paperId);
      const grades = paper.collectionIds.map(id => collections.get(id).schoolGrade);
      const materials = (body.materialIds ?? []).map(id => local.get(id));
      for (const x of [body,...(body.choices ?? []),...materials,a.assessment]) {
        for (const id of x.print?.images ?? []) approved.add(id);
      }
      if (!records.has(paper.id)) records.set(paper.id,new Map());
      records.get(paper.id).set(a.position,{problem,body,appearance:a,materials,grades,series:e.competitionId});
    }
  }

  function expand(id, selected) {
    const positions = papers.get(id).positions;
    const required = new Set();
    function visit(n) {
      if (required.has(n)) return;
      const record = records.get(id)?.get(n);
      if (!record) throw Error('Unpublished position ' + id + '/' + n);
      required.add(n);
      for (const earlier of record.appearance.dependsOn ?? []) visit(earlier);
    }
    selected.forEach(visit);
    return positions.filter(x => required.has(x.position)).map(x => records.get(id).get(x.position));
  }

  for (const paper of papers.values()) {
    const rows = paper.positions;
    const missing = rows.filter(x => !x.problemId);
    const ids = new Set(rows.filter(x => x.problemId).map(x => x.problemId));
    if (rows.length && rows.length <= 60 && !missing.length && ids.size === rows.length) complete.push(paper.id);
    else partial.push({paperId:paper.id, published:records.get(paper.id)?.size ?? 0, required:rows.length, missing});
  }
  const appearances = [...records.values()].flatMap(m => [...m.values()]);
  const materials = data.editions.flatMap(e => e.materials);
  const totals = {
    appearances:appearances.length, distinct:problems.size, editions:data.editions.length,
    series:count(appearances,r => r.series),
    grades:count(appearances.flatMap(r => r.grades),n => n),
    response:count(appearances,r => r.body.responseType),
    basis:count(appearances,r => r.appearance.assessment.basis),
    directPrerequisites:count(appearances,r => r.appearance.dependsOn?.length ?? 0),
    allPrerequisites:count(appearances,({appearance:a}) => expand(a.paperId,[a.position]).length - 1),
    conflicts:appearances.filter(r => r.appearance.assessment.conflict).length,
    overrides:appearances.filter(r => r.appearance.presentation).length,
    materials:materials.length, roleByAudience:count(materials,m => m.print.role + '/' + m.print.audience),
    approvedAssets:approved.size, manifestEntries:data.assets.assets.length,
    approvedFiles:new Set(data.assets.assets.filter(x => approved.has(x.id)).map(x => x.path)).size,
    complete:complete.length, partial:partial.length, populated:records.size,
    rights:count(data.documents.documents,d => d.rights.status),
  };
  return {records,expand,complete,partial,totals,approved};
}

if (main(import.meta.url)) {
  const {values} = parseArgs({options:{overlay:{type:'string'}}});
  const {data} = verify(view(values.overlay));
  const {totals,partial} = printInventory(data);
  console.log(JSON.stringify({totals,partial},null,2));
}
