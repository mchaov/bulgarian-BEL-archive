import { lstatSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { parseArgs } from "node:util";
import { activeSeries, check, fileHash, json, main, root, safe, session, sha256, today } from "../discovery/session.mjs";
import { canArchive, reviewScouting, scoutKey } from "../review/scouting.mjs";
import { detectFormat, download, participantMaterial, sourceURL } from "./http.mjs";

const limit = 64 * 1024 * 1024;

function supplied(file, url) {
  const stat = lstatSync(file);
  check(stat.isFile() && stat.size > 0 && stat.size <= limit, "Expected a nonempty regular file within the download limit");
  check(!participantMaterial(basename(file)), "Participant material is excluded");
  const bytes = readFileSync(file);
  check(bytes.length === stat.size, "File size changed during import");
  const doc = { bytes, sha256: sha256(bytes), type: "", url };
  const extension = detectFormat(doc);
  check(basename(file).toLowerCase().endsWith("." + extension), "File extension disagrees with contents");
  return doc;
}

// A download is an untrusted review candidate. Only a separate, approved batch adds originals.
export async function archive(base, { run, url, series, file, referrer, member }, fetchImpl = fetch) {
  const current = session(base, run);
  current.editable();
  const sources = activeSeries(base);
  const { findings } = current;
  const id = series?.toUpperCase() ?? findings?.filters.series;
  const item = sources.find(s => s.id === id);
  check(findings && item && (!findings.filters.series || findings.filters.series === id),
    "Choose a series in the session");
  check(referrer === undefined || (file && !url), "A referring index requires a local file instead of a direct URL");
  const target = sourceURL(referrer ?? url);
  const host = value => new URL(value).hostname.replace(/^www\./, "");
  check(item.pages.some(p => host(p.url) === host(target)) || item.documentHosts?.includes(host(target)), "Host needs approval for this competition");
  const reviewed = reviewScouting(json(base, "sources/scouting.json"), sources);
  if (referrer) {
    const key = scoutKey(id, target);
    check(!findings.filters.year && !findings.filters.round &&
      findings.watchPages?.[id]?.some(page => scoutKey(id, page) === key) &&
      reviewed.get(key)?.decision === "monitored" && reviewed.get(key).kind === "index",
      "Choose a monitored index in a session without year or round filters");
  } else {
    check(canArchive(findings, reviewed, id, target), "Choose a reviewed URL in this session");
  }
  if (member !== undefined) {
    check(file && url && !referrer && /\.zip$/i.test(new URL(target).pathname) &&
      member === basename(file) && !/[\\/:\x00-\x1f]/.test(member) && /\.pdf$/i.test(member),
      "Expected an extracted PDF and its reviewed ZIP link");
  }
  const locator = member ? new URL(encodeURIComponent(member), target).href : target;
  const doc = file ? supplied(file, locator) : await download(target, fetchImpl, limit);
  const extension = detectFormat({ ...doc, url: locator });
  const directory = current.path + "/downloads";
  const path = directory + "/" + doc.sha256 + "." + extension;
  const entry = { date: today(), series: id, url: target, path, sha256: doc.sha256, size: doc.bytes.length };
  if (file) entry.originalName = basename(file);
  if (referrer) entry.viaIndex = true;
  if (member) entry.member = member;
  else if (doc.url !== target) entry.resolvedUrl = doc.url;
  mkdirSync(safe(base, directory), { recursive: true });
  if (fileHash(base, path) === null) writeFileSync(safe(base, path), doc.bytes, { flag: "wx" });
  check(fileHash(base, path) === doc.sha256, "Existing download has different bytes");
  if (!findings.archives.some(a => a.sha256 === entry.sha256 && scoutKey(id, target) === scoutKey(a.series, a.url))) {
    findings.archives.push(entry);
    current.persist(findings);
  }
  return entry;
}

if (main(import.meta.url)) {
  const { values } = parseArgs({ options: Object.fromEntries(["run","series","url","file","referrer","member"].map(k => [k, { type: "string" }])) });
  const result = await archive(root, values);
  console.log(result.path, result.size, "bytes", result.url);
}
