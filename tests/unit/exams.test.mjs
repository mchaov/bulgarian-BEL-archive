import { test } from "node:test";
import assert from "node:assert/strict";
import { checkExams, examRows } from "../../tools/discovery/exams.mjs";
import { checkMember } from "../../tools/validation/materials.mjs";

const pdf = "https://www.mon.bg/nfs/2026/06/test.pdf";
const zip = "https://www.mon.bg/nfs/2018/01/test.zip";
const csv = [
  '"grade","year","session","kind","subject","level","form","variant","answers","bytes","url"',
  '"4","2026","","изпит","Български език и литература","","","","не","9","' + pdf + '"',
  '"12","2008","август","изпит","Български език и литература","","по желание, ООП","","","17","' + zip + '"',
  '"7","2026","","изпит","Математика","","","","да","9","https://example.org/other.pdf"',
].join("\r\n");
const common = {subject:"bel",kind:"exam",level:null,variant:null};
const tests = [
  {...common,grade:4,year:2026,session:null,form:null,hasAnswers:false,bytes:9,url:pdf},
  {...common,grade:12,year:2008,session:"august",form:"по желание, ООП",hasAnswers:null,bytes:17,url:zip},
];
const read = () => ({rows:examRows(csv,{tests}), revision:"a".repeat(40), sha256:"b".repeat(64)});

test("the two BEL series share a quoted index and preserve sessions and answer flags", () => {
  const [main, late] = read().rows;
  assert.equal(main.series,"NVO");
  assert.equal(main.round,"MAIN");
  assert.equal(main.hasAnswers,false);
  assert.equal(late.series,"DZI");
  assert.equal(late.round,"AUG");
  assert.equal(late.hasAnswers,null);
  assert.equal(late.form,"по желание, ООП");
  assert.equal(late.url,zip);
});

test("reject catalogue drift, unknown hosts and repeated links", () => {
  for (const bad of [csv.replace("grade","class"), csv.replace("9","8"), csv.replace("www.mon.bg","example.org"),
    csv.replace("test.pdf","ranking.pdf"), csv + "\n" + csv.split("\n")[1]]) {
    assert.throws(() => examRows(bad,{tests}));
  }
  assert.throws(() => examRows(csv,{tests:[...tests,tests[0]]}));
});

test("scope checks to requested papers and flag metadata changes at known URLs", () => {
  const lookup = (scope, fingerprint) => checkExams(".",undefined,"NVO",scope,new Set([pdf]),
    new Map([["NVO " + pdf,{catalogueFingerprint:fingerprint}]]),read).links;
  const [link] = lookup({year:2026,round:"MAIN"},read().rows[0].fingerprint);
  assert.equal(link.known,true);
  assert.equal(link.revised,false);
  assert.equal(lookup({year:2008}).length,0);
  assert.equal(lookup({round:"MODEL"}).length,0);
  assert.equal(lookup({},"old")[0].revised,true);
  assert.equal(lookup({},"old")[0].known,false);
  const failed = checkExams(".","./missing-clone","DZI",{},new Set(),new Map());
  assert.equal(failed.status,"failed");
  assert.deepEqual(failed.links,[]);
  assert.ok(!failed.note.includes("missing-clone"));
});

test("archive citations identify the inventoried member and page inside it", () => {
  const doc = {members:[{name:"test.pdf"}]};
  const cite = {url:zip,member:"test.pdf",pages:[1],label:"test.pdf, с. 1"};
  checkMember(doc,cite,"task");
  for (const change of [{member:"absent.pdf"},{member:undefined},{label:"1"},{pages:[]},{url:zip+"#page=1"}]) {
    assert.throws(() => checkMember(doc,{...cite,...change},"task"));
  }
});
