// An edition owns reusable texts. Dependencies name earlier positions on this paper.
export function checkMember(doc, citation, label) {
  if (doc?.memberOf) {
    if (citation.url !== doc.memberOf || !doc.originalNames.includes(citation.member) ||
        !citation.label.includes(citation.member) || !citation.pages?.length ||
        !citation.roles.every(role => doc.roles.includes(role))) {
      throw Error('Wrong extracted member for ' + label);
    }
    return;
  }
  if (citation.member || doc?.members?.length || doc?.mediaType === 'application/zip') {
    if (!doc?.members?.some(m => m.name === citation.member) || !citation.pages?.length ||
        !citation.label.includes(citation.member) || new URL(citation.url).hash) {
      throw Error('Missing or inconsistent archive member for ' + label);
    }
  }
}

export function checkPages(doc, pages, label) {
  if (doc?.pageCount && (!pages?.length || pages.some(page => page > doc.pageCount))) {
    throw Error('Missing or out-of-range page for ' + label);
  }
}

export function dependencies(paper, appearance) {
  const index = paper.positions.findIndex(row => row.position === appearance.position);
  let last = -1;
  for (const number of appearance.dependsOn ?? []) {
    const at = paper.positions.findIndex(row => row.position === number && row.problemId);
    if (at <= last || at >= index) {
      throw Error('Expected earlier published dependency ' + paper.id + '/' + number + ' in dependsOn in register order');
    }
    last = at;
  }
}

export function sourceMaterials(records, ids, paper, documents, used, images) {
  for (const id of ids ?? []) {
    const block = records.get(id);
    const doc = documents.get(block?.documentId);
    if (!doc || !paper.documentIds?.includes(block.documentId)) throw Error('Unknown or unrelated material ' + id);
    checkPages(doc, block.pages, id);
    used.add(id);
    images(block.images);
  }
}
