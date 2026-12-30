import { counts } from '../archive-data.mjs';
import { reviewScouting, candidateDocuments } from '../review/scouting.mjs';

const amount = n => n.toLocaleString('en-US');
const quantity = (n, singular, plural = singular + 's') => amount(n) + ' ' + (n === 1 ? singular : plural);
const line = cells => '| ' + cells.map(c => String(c).replaceAll('|', '\\|').replace(/\r?\n/g, ' ')).join(' | ') + ' |';
const url = value => '<' + value.replaceAll(' ', '%20').replaceAll('>', '%3E') + '>';
const size = items => new Set(items).size;

// Match the queue to the register by paper and printed position, including subparts.
function paperNeeds({ competitions, registers, tracking }) {
  const active = new Map(competitions.competitions.filter(c => c.status === 'active').map(c => [c.id, c.name]));
  const papers = new Map();
  function record(series, id, positions) {
    if (!active.has(series) || Object.hasOwn(tracking.closedAliases, id)) return;
    if (!papers.has(id)) papers.set(id, { series, positions: new Map() });
    const rows = papers.get(id).positions;
    for (const row of positions) rows.set(row.position, row.status);
  }
  for (const register of registers) {
    for (const p of register.papers) record(register.competitionId, p.id, p.positions);
  }
  for (const p of Object.values(tracking.queue)) record(p.series, p.paperId, p.positions);

  const needs = [
    ['missing-paper', 'Find the original wording and choices'],
    ['missing-passage', 'Find the passage or poem used in the paper'],
    ['missing-image', 'Find the original image, diagram or answer layout'],
    ['missing-date', 'Confirm the event date or period from an organizer’s notice'],
    ['missing-key', 'Find an official answer key for the exact paper'],
    ['missing-criteria', 'Find the organizer’s marking criteria'],
    ['ambiguous', 'Supply a clearer copy or an official correction'],
    ['unnumbered', 'Find a complete paper to confirm its question numbers'],
  ];
  const affected = new Set();
  let total = 0;
  const rows = needs.map(([status, action]) => {
    let count = 0, paperCount = 0, largest = 0, example = '—';
    for (const [id, { series, positions }] of papers) {
      const matches = status === 'unnumbered' ? Number(!positions.size)
        : [...positions.values()].filter(s => s === status).length;
      if (!matches) continue;
      affected.add(id);
      paperCount++;
      count += matches;
      if (matches > largest) {
        largest = matches;
        example = '[' + active.get(series) + '](competitions/' + series + '.md) · `' + id + '`';
      }
    }
    if (status !== 'unnumbered') total += count;
    return line([action, amount(paperCount), status === 'unnumbered' ? 'Unknown' : amount(count), example]);
  });
  return [
    'More evidence is needed for **' + quantity(affected.size, 'paper') + '** covering **' +
      quantity(total, 'numbered question or subpart', 'numbered questions or subparts') + '**.',
    '', '| What you can help with | Papers | Questions or subparts | Competition brief and example paper ID |',
    '| --- | ---: | ---: | --- |', ...rows, '',
    'A paper can appear in several rows. Each question or subpart counts once per paper, even if both the register and the review queue list it. The totals exclude closed investigations and make no estimate for unknown numbering.',
  ];
}

// A printed maximum of zero is known. Scoring rules alone do not give a maximum.
function marks(appearances) {
  const known = appearances.filter(a => Number.isFinite(a.assessment.maxPoints));
  const points = known.reduce((sum,a) => sum + a.assessment.maxPoints, 0);
  return [amount(appearances.length), amount(known.length), amount(appearances.length - known.length),
    known.length ? amount(points) : '—'];
}

function gradingEvidence(appearances) {
  if (!appearances.length) return ['No questions have been published yet.'];
  const rows = [];
  for (const basis of ['official-key','official-example','official-criteria','best-effort','unavailable']) {
    for (const mode of ['direct','human-assessment']) {
      const group = appearances.filter(a => a.assessment.basis === basis && a.assessment.mode === mode);
      if (group.length) rows.push(line([basis,mode,...marks(group)]));
    }
  }
  return [
    'Each appearance counts once. Known points sum only the printed maxima. A question with no stated maximum contributes to the unknown count.',
    '', '| Assessment basis | Mode | Appearances | With maximum | Unknown maximum | Known points |',
    '| --- | --- | ---: | ---: | ---: | ---: |', ...rows, line(['Total','',...marks(appearances)]),
    '', 'The [optional grading notes](LEDGER.md#optional-grading-notes) link to published papers with missing evidence or source discrepancies.',
  ];
}

// A position can have both an unavailable answer and a source discrepancy.
function gradingNotes(editions) {
  const rows = [];
  for (const { competitionId, year, appearances } of editions) {
    const papers = new Map();
    for (const { paperId, position, assessment } of appearances) {
      const { basis, conflict } = assessment;
      if (!conflict && basis !== 'unavailable' && basis !== 'best-effort') continue;
      if (!papers.has(paperId)) papers.set(paperId, { unavailable:0, independent:0, discrepancies:[] });
      const paper = papers.get(paperId);
      if (basis === 'unavailable') paper.unavailable++;
      if (basis === 'best-effort') paper.independent++;
      if (conflict) paper.discrepancies.push(position);
    }
    for (const [id, paper] of papers) {
      rows.push(line(['[' + id + '](../compiled/' + competitionId + '/' + year + '.json)',
        amount(paper.unavailable), amount(paper.independent), paper.discrepancies.join(', ') || '—']));
    }
  }
  const heading = ['## Optional grading notes', ''];
  if (!rows.length) return [...heading, 'No grading notes to show.'];
  return [...heading,
    'These questions are complete. Select a paper to read the assessment and source notes for each appearance. ' +
    'A source discrepancy can also affect a question with an unavailable or independent answer.',
    '', '| Published paper | Unavailable answers | Independent answers | Positions with source discrepancies |',
    '| --- | ---: | ---: | --- |', ...rows];
}

function gradeCoverage(editions, papers, collections) {
  const grades = new Map(collections.map(c => [c.id,c.schoolGrade]));
  const rows = [];
  for (const { competitionId, year, appearances } of editions) {
    const groups = new Map();
    for (const a of appearances) {
      const assigned = new Set(papers.get(a.paperId).collectionIds.map(id => grades.get(id)).filter(Boolean));
      for (const grade of assigned) {
        if (!groups.has(grade)) groups.set(grade, []);
        groups.get(grade).push(a);
      }
    }
    for (const [grade, group] of groups) {
      rows.push([grade,competitionId,year,amount(size(group.map(a => a.paperId))),
        amount(size(group.map(a => a.problemId))),...marks(group)]);
    }
  }
  if (!rows.length) return ['No school grade has published questions yet.'];
  rows.sort(([g,s,y],[grade,series,year]) => g - grade || s.localeCompare(series,'en') || y - year);
  return [
    'Grades come from each published paper’s collections. A shared paper contributes once per grade. Repeated questions count in the series and year where they appeared.',
    '', '| Grade | Series | Year | Papers | Distinct questions | Appearances | With maximum | Unknown maximum | Known points |',
    '| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |', ...rows.map(line)];
}

// Show the two sources independently. The contribution ledger combines active investigations.
function gapCoverage(registers, queue) {
  const rows = [];
  for (const {competitionId, papers} of registers) {
    const queued = queue.filter(p => p.series === competitionId);
    const statuses = new Map();
    for (const [index, source] of [papers,queued].entries()) {
      for (const p of source) {
        for (const {status} of p.positions) {
          if (status === 'published' || status === 'duplicate') continue;
          if (!statuses.has(status)) statuses.set(status,[0,0]);
          statuses.get(status)[index]++;
        }
      }
    }
    for (const [status,counts] of [...statuses].sort(([a],[b]) => a.localeCompare(b,'en'))) {
      rows.push(line([competitionId,status,...counts.map(amount)]));
    }
    const unknown = [papers,queued].map(items => items.filter(p => !p.positions.length).length);
    if (unknown.some(Boolean)) rows.push(line([competitionId,'Unnumbered papers',...unknown.map(amount)]));
  }
  if (!rows.length) return ['The registers and review queue contain no gaps.'];
  return [
    'Counts refer to positions except where numbering is unknown. A position may occur in both sources. See the [contribution ledger](LEDGER.md) for active totals without overlap.',
    '', '| Series | Status | Register | Review queue |', '| --- | --- | ---: | ---: |', ...rows];
}

export function reports(data) {
  const { tracking, websites, scouting, registers, editions } = data;
  const totals = counts(data);
  const documents = data.documents.documents, assets = data.assets.assets;
  const queue = Object.values(tracking.queue);
  const appearances = editions.flatMap(e => e.appearances);
  const papers = new Map(registers.flatMap(r => r.papers.map(p => [p.id,p])));
  const monitored = websites.series.flatMap(s => s.pages.map(p => ({id:s.id, ...p})));
  const unchecked = monitored.filter(p => !tracking.checks[p.id]?.[p.url]);
  const retries = Object.entries(tracking.checks).flatMap(([id,sites]) => Object.entries(sites)
    .filter(([,s]) => s.status !== 'checked' && !s.reviewed).map(([link,s]) => [id,link,s.status]));
  const candidates = candidateDocuments(reviewScouting(scouting,websites.series),{},tracking.archived);
  const numbered = new Set([...papers.values()].flatMap(p => p.positions.map(row => p.id + '/' + row.position)));
  const pending = queue.flatMap(p => p.pending.map(n => p.paperId + '/' + n));
  const overlap = pending.filter(id => numbered.has(id)).length;
  const nextDates = Object.values(tracking.latest).map(item => item.nextCheck).sort();
  const header = ['[Archive](../README.md) · [Contribution ledger](LEDGER.md) · [Coverage](COVERAGE.md) · [Follow-up](OUTSTANDING.md)', '',
    'Generated from the Bulgarian language and literature catalogs and research records. Run npm run report after review.', ''];
  const overview = ['# Research overview','',...header,
    'The archive contains ' + quantity(totals.problems,'distinct question') + ' with ' +
    quantity(totals.appearances,'appearance') + ' across ' + quantity(size(appearances.map(a => a.paperId)),'published paper') +
    '. This includes ' + quantity(totals.repeats,'repeat') + ' and ' + quantity(totals.alternatePresentations,'alternate presentation') + '.', '',
    'The archive monitors ' + websites.series.length + ' competitions and has published material for ' +
    size(editions.map(e => e.competitionId)) + '. Closed investigations are retained in the [competition catalog](../catalog/competitions.json).','',
    '## Grading evidence','',...gradingEvidence(appearances),
    '', '## Preserved material', '',
    '- Published editions contain ' + amount(editions.reduce((n,e) => n + (e.materials?.length ?? 0),0)) +
    ' shared texts, instructions and other reading materials.',
    '- [Document inventory](../sources/documents.json) covers ' + amount(documents.length) + ' unique originals and attachments, with ' +
    amount(documents.reduce((n,d) => n + (d.aliases?.length ?? 1),0)) + ' source paths.',
    '- [Image inventory](../assets/manifest.json) covers ' + amount(assets.length) + ' logical images and ' +
    amount(size(assets.map(a => a.sha256))) + ' unique PNGs. ' + assets.filter(a => a.usage === 'research').length + ' images accompany research only.',
    '- [Source decisions](../sources/scouting.json) cover ' + amount(scouting.entries.length) + ' reviewed links. ' +
    amount(tracking.unreviewed.length) + ' discovered leads still await decisions. A lead does not establish a new question.',
    '- [Watch list](../sources/websites.json) includes ' + monitored.length + ' pages. The earliest recorded follow-up date is ' + (nextDates[0] ?? 'undetermined') + '.'];
  const coverage = ['# Coverage','',...header,
    'Select the competition for the research brief or the paper count for its register. Primary records are counted once. Repeats belong to their actual editions.',
    '', '| Competition | Status | Papers | Published years | Primary | Repeats | Missing statements | Ambiguous | Queue | Next check |',
    '| --- | --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | --- |'];
  for (const c of data.competitions.competitions) {
    const id = c.id;
    const reg = registers.find(r => r.competitionId === id);
    const rows = reg.papers.flatMap(p => p.positions);
    const years = editions.filter(e => e.competitionId === id).map(e => e.year).sort((a,b) => a - b);
    const n = k => amount(rows.filter(p => p.status === k).length);
    const spans = [];
    for (const y of years) {
      if (spans.at(-1)?.[1] === y - 1) spans.at(-1)[1] = y;
      else spans.push([y,y]);
    }
    coverage.push(line(['['+ id + ' · ' + c.name + '](competitions/' + id + '.md)',c.status,
      '[' + reg.papers.length + '](../sources/papers/' + id + '.json)',
      spans.map(([a,b]) => a === b ? a : a + '–' + b).join(', ') || '—', n('published'),n('duplicate'),n('missing-paper'),
      n('ambiguous'),queue.filter(p => p.series === id).length, tracking.latest[id]?.nextCheck ?? '—']));
  }
  coverage.push('', '## Published questions by grade, series and year', '',
    ...gradeCoverage(editions,papers,data.collections.collections),
    '', '## Register and queue gaps', '', ...gapCoverage(registers,queue),
    '', '## Collections','', 'A shared question contributes once to each eligible collection. Each school collection specifies its grade.',
    '', '| ID | Collection | Grade | Distinct questions |','| ---: | --- | ---: | ---: |');
  for (const c of data.collections.collections) {
    const ids = appearances.filter(a => papers.get(a.paperId).collectionIds.includes(c.id)).map(a => a.problemId);
    coverage.push(line([c.id,c.name,c.schoolGrade ?? '—',amount(size(ids))]));
  }
  coverage.push('',amount(totals.memberships) + ' question and collection pairs across ' + totals.collections + ' collections.');
  const results = new Map();
  for (const a of appearances) for (const c of a.citations) {
    if (!c.match) continue;
    const link = c.url.split('#')[0];
    if (!results.has(link)) results.set(link, { status: c.match, papers:new Set() });
    results.get(link).papers.add(a.paperId);
  }
  const approvals = scouting.entries.filter(s => s.decision === 'needs-approval');
  const todo = ['# Outstanding research','',...header,
    'The [paper registers](../sources/papers/) identify ' + quantity(totals.pendingPositions,'unpublished position') + ' and ' +
    quantity(totals.unnumbered,'paper') + ' without confirmed numbering. Closed investigations remain documented.',
    '', 'The [review queue](tracking.json) contains ' + quantity(queue.length,'paper') + ' and ' +
    quantity(pending.length,'known position') + '. The registers also list ' + amount(overlap) +
    ' of these positions. See [gaps by status](COVERAGE.md#register-and-queue-gaps) and [active totals](LEDGER.md#where-you-can-help).',
    '', '## Pending paper numbers','', 'Use each competition brief to find the source. The [queue](tracking.json) gives the reason and next action for each number.',
    '', '| Paper | State | Pending numbers | Gaps | Next action |','| --- | --- | --- | --- | --- |',
    ...queue.sort((a,b) => a.paperId.localeCompare(b.paperId,'en')).map(p =>
      line(['[' + p.paperId + '](competitions/' + p.series + '.md)',p.status,p.pending.join(', ') || 'Unconfirmed',
        [...new Set(p.positions.map(row => row.status))].join(', ') || 'Unconfirmed numbering',
        p.next ?? [...new Set(p.positions.map(row => row.next).filter(Boolean))].join(' ') ])),
    '', '## Sources to inspect','',
    'The watch list has ' + quantity(retries.length,'check') + ' to retry or review and ' +
      quantity(unchecked.length,'page') + ' awaiting a first check. See the [event calendar](events.json) for ' +
      quantity(data.events.events.length,'follow-up') + '.','',
    ...retries.map(([id,link,status]) => '- ' + id + ' · ' + status + ' · ' + url(link)),
    ...unchecked.map(p => '- ' + p.id + ' · initial check · ' + url(p.url)),
    '', '## Queued documents','', ...(candidates.length
      ? candidates.map(c => '- ' + c.series + ' · ' + c.year + ' · ' + c.round + ' · ' + url(c.url))
      : ['No documents are queued.']),
    '', '## Hosts awaiting approval','', ...(approvals.length
      ? approvals.map(c => '- ' + c.series + ' · ' + url(c.url))
      : ['No hosts await approval.']),
    '', '## External citations','', ...(results.size
      ? [...results].map(([link,r]) => '- ' + r.status + ' · ' + [...r.papers].join(', ') + ' · ' + url(link))
      : ['No citations need a local match.'])];
  const events = data.events.events;
  const announced = events.filter(e => e.status === 'announced').length;
  const ledger = ['# Contribution ledger', '',
    'One answer key can help verify an entire paper. Start with an example below or [choose a competition](COVERAGE.md) you know. You can [share a lead](#share-a-lead) without installing any tools.',
    '', '## Where you can help', '', ...paperNeeds(data),
    '', '## Where open work lives', '',
    '- **Missing or unclear questions.** Look up the paper ID in the [paper registers](../sources/papers/) or the `queue` in [tracking.json](tracking.json). The `reason` and `next` fields explain the gap and what would resolve it. Browse [pending numbers](OUTSTANDING.md#pending-paper-numbers) by competition.',
    '- **Upcoming work.** The [event calendar](events.json) tracks ' + announced + ' announcements and ' +
      (events.length - announced) + ' other follow-ups. Check the [next review dates](COVERAGE.md) and share a new paper, key or correction from the organizer.',
    '- **Source leads.** The [tracking file](tracking.json) holds ' + amount(tracking.unreviewed.length) +
      ' leads under `unreviewed`. Check [past decisions](../sources/scouting.json) before suggesting a link. The follow-up report lists [' +
      (retries.length + unchecked.length) + ' pages to inspect](OUTSTANDING.md#sources-to-inspect) and [' + candidates.length + ' queued documents](OUTSTANDING.md#queued-documents).',
    '- **Published questions.** The [evidence summary](OVERVIEW.md#grading-evidence) covers keys, examples and marking criteria. The [external citations](OUTSTANDING.md#external-citations) list covers ' + results.size + ' URLs without a confirmed local copy.',
    '', '## Share a lead', '',
    '[Open an issue](https://github.com/mchaov/bulgarian-BEL-archive/issues/new) with the paper ID or competition, year, round, grade and variant. Include the question number, a public link, page number and what the evidence confirms. Leave out personal data and private links.',
    '', 'For changes to the archive, follow the [contribution guide](../CONTRIBUTING.md). The ledger is generated from the records above. Run `npm run report` after review and `npm run verify` to check it.',
    '', ...gradingNotes(editions),
  ];
  return { OVERVIEW:overview, COVERAGE:coverage, OUTSTANDING:todo, LEDGER:ledger };
}
