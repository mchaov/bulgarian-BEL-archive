import { check } from './content.mjs';
import { checkPages } from './materials.mjs';

// The website reads this very small notation, never arbitrary HTML.
export function checkText(value, field) {
  const stack = [];
  for (const [token] of value.matchAll(/<\/?u>|\*\*|<\/?[a-z!][^>\n]*>|[\x00-\x08\x0b\x0c\x0e-\x1f]/gi)) {
    if (token === '<u>' || (token === '**' && !stack.includes('**'))) stack.push(token);
    else if (token === '</u>' || token === '**') {
      check(stack.pop() === (token === '</u>' ? '<u>' : '**'), field + ' unbalanced ' + token);
    } else throw Error(field + ' unsupported markup ' + token);
  }
  check(!stack.length, field + ' unclosed ' + stack.join(' '));
}

export function printReview({a, content, materials, assets, documents, images, context, owners}) {
  const mark = a.assessment;
  const refs = roles => a.citations.filter(c => c.roles.some(role => roles.includes(role)));
  const prompt = refs(['question']);
  const student = new Set(), adult = new Set();
  function use(record, field, citations, target, original = record.images ?? []) {
    const { print } = record;
    const text = print.text ?? record.statement ?? record.text ?? print.note;
    if (text) checkText(text, field + (print.note ? '.print.note' : print.text ? '.print.text' :
      record.statement ? '.statement' : '.text'));
    for (const [index,id] of print.images.entries()) {
      const label = field + '.print.images[' + index + '] ' + id;
      const asset = assets.get(id);
      check(asset?.usage === 'published', label + ' unknown or unpublished');
      const source = asset.source;
      if (source) {
        const doc = documents.get(source.documentId);
        check(!asset.relatedIds || asset.relatedIds.includes(a.problemId), label + ' wrong question');
        check(doc && citations.some(c => (c.documentId === source.documentId ||
          c.documentIds?.includes(source.documentId)) &&
          (!c.pages || source.pages.every(n => c.pages.includes(n)))), label + ' outside cited evidence');
        checkPages(doc,source.pages,label);
      } else check(original.includes(id), label + ' unrelated evidence image');
      if (!owners.has(id)) owners.set(id,context + ' ' + label);
      target.add(asset.sha256);
    }
    images(print.images);
  }
  const name = a.presentation ? 'presentation' : 'problem';
  use(content,name,prompt,student);
  for (const [i,c] of (content.choices ?? []).entries()) {
    const field = name + '.choices[' + i + ']';
    if (c.print) use(c,field,prompt,student,[c.image]);
    else if (c.text) checkText(c.text,field + '.text');
  }
  for (const id of content.materialIds ?? []) {
    const m = materials.get(id);
    use(m,'material ' + id,[m],m.print.audience === 'adult' ? adult : student);
  }
  use(mark,'assessment',refs(['key','criteria','example','guidance','solution','correction']),adult);
  check(![...adult].some(h => student.has(h)), 'print.images shared between student and adult');
  if (mark.basis === 'unavailable') check(!mark.print.images.length, 'assessment.print.images with unavailable evidence');
  else check(mark.answer || mark.correctChoice || mark.components || mark.criteria || mark.alternatives ||
    mark.print.images.length, 'assessment.print.images missing image-only answer');
}
