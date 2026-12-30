import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { participantMaterial, sourceURL } from "../archive/http.mjs";
import { check, sha256 } from "./session.mjs";

const repo = "https://github.com/ivandavidov/nvo";
const file = "data/mon/exam-tests.csv";
export const examIndex = repo + "/blob/main/" + file;
const header = "grade,year,session,kind,subject,level,form,variant,answers,bytes,url".split(",");
const kinds = new Map([["изпит","exam"],["примерен","sample"],["модел","model"],["пробен","trial"],["отговори","answers"]]);
const sessions = new Map([["май","may"],["август","august"],["",null]]);
const answers = new Map([["да",true],["не",false],["",null]]);

// The published format quotes every field, including numbers. Reject format
// changes instead of shifting columns on a comma inside a form name.
function fields(line) {
  check(/^"(?:[^"]|"")*"(?:,"(?:[^"]|"")*")*$/.test(line), "Invalid catalogue row");
  const values = [...line.matchAll(/"((?:[^"]|"")*)"(?:,|$)/g)].map(m => m[1].replaceAll('""', '"'));
  check(values.length === header.length, "Unexpected catalogue column count");
  return values;
}

export function examRows(csv, api) {
  const [first, ...lines] = csv.replace(/^\uFEFF/, "").trimEnd().split(/\r?\n/);
  check(isDeepStrictEqual(fields(first), header), "Unexpected catalogue header");
  const tests = api.tests.filter(t => t.subject === "bel");
  const byURL = new Map(tests.map(t => [t.url,t]));
  check(byURL.size === tests.length && tests.length, "Empty or duplicate BEL index");
  const rows = [];
  for (const line of lines) {
    const [g,y,s,k,subject,level,form,variant,a,b,url] = fields(line);
    if (subject !== "Български език и литература") continue;
    const grade = Number(g), year = Number(y), bytes = Number(b);
    const kind = kinds.get(k), session = sessions.get(s);
    check([4,7,10,12].includes(grade) && /^\d{4}$/.test(y) && Number.isSafeInteger(bytes) && bytes > 0 &&
      kind && sessions.has(s) && answers.has(a), "Unknown BEL catalogue metadata");
    check(sourceURL(url) === url && /^https:\/\/www\.mon\.bg\/nfs\/[^?#]+\.(pdf|zip)$/i.test(url) &&
      !participantMaterial(decodeURIComponent(url)), "Unexpected BEL source");
    const test = { grade, year, session, kind, subject:"bel", level:level || null, form:form || null,
      variant:variant || null, hasAnswers:answers.get(a), bytes, url };
    check(isDeepStrictEqual(byURL.get(url), test), "CSV and API disagree or URL repeated");
    byURL.delete(url);
    const series = grade === 12 ? "DZI" : "NVO";
    const round = (kind === "exam" || kind === "answers")
      ? (series === "NVO" ? "MAIN" : session === "may" ? "MAY" : "AUG")
      : kind.toUpperCase();
    check(Boolean(session) === ["MAY","AUG"].includes(round), "Unexpected BEL session");
    rows.push({ ...test, series, round, fingerprint:sha256(JSON.stringify(test)) });
  }
  check(!byURL.size, "BEL entries missing from CSV");
  return rows;
}

// Read only blobs from a single committed revision. Never run catalogue code,
// update the checkout, or fall back to crawling unrelated pages.
export function readExams(base, directory) {
  const cwd = resolve(directory ?? resolve(base, "../nvo"));
  const git = (...args) => execFileSync("git", args, { cwd, windowsHide:true, maxBuffer:8 * 1024 * 1024,
    stdio:["ignore","pipe","pipe"], env:{...process.env, GIT_NO_LAZY_FETCH:"1", GIT_NO_REPLACE_OBJECTS:"1"} });
  const origin = git("config","--local","--get","remote.origin.url").toString().trim();
  check([repo,repo+".git","git@github.com:ivandavidov/nvo.git"].includes(origin), "Unexpected NVO origin");
  const revision = git("rev-parse","--verify","HEAD^{commit}").toString().trim();
  check(/^[0-9a-f]{40}$/.test(revision), "Invalid NVO revision");
  const csv = git("cat-file","blob",revision+":"+file);
  const api = JSON.parse(git("cat-file","blob",revision+":docs/api/v1/tests.json"));
  return { revision, sha256:sha256(csv), rows:examRows(csv.toString("utf8"), api) };
}

export function checkExams(base, directory, series, scope, known, decisions, read = readExams) {
  try {
    const { revision, sha256, rows } = read(base, directory);
    const links = [];
    for (const row of rows) {
      if (row.series !== series || (scope.year && row.year !== scope.year) ||
          (scope.round && row.round !== scope.round)) continue;
      const {url, kind, variant} = row;
      const previous = decisions.get(series + " " + url)?.catalogueFingerprint;
      const revised = Boolean(previous && previous !== row.fingerprint);
      links.push({ url, kind:kind === "answers" || variant === "отговори" ? "key" : "paper",
        known:known.has(url) && !revised, revised, catalogue:row });
    }
    const changed = links.filter(l => l.revised).length;
    return { url:examIndex, revision, sha256, status:"checked", links,
      note:"ivandavidov/nvo at " + revision + ". " + links.length + " BEL links, " + changed + " revised." };
  } catch {
    return { url:examIndex, status:"failed", links:[],
      note:"Check the local ivandavidov/nvo clone, its origin and the two committed test indexes. See --nvo-repo." };
  }
}
