import { sourceURL } from '../archive/http.mjs';

export function check(value, context) {
  if (!value) throw Error(context);
}

export function unique(items, label, key = x => x.id) {
  const values = new Map();
  for (const item of items) {
    const id = key(item);
    check(!values.has(id), 'Duplicate ' + label + ' ' + id);
    values.set(id, item);
  }
  return values;
}

export function presentation(p, images) {
  images(p.images);
  if (p.responseType === 'choice') check(p.choices?.length >= 2, 'Missing choices');
  if (p.responseType === 'marking') check(p.images?.length || p.materialIds?.length, 'Missing marking material');
  unique(p.choices ?? [], 'choice label', choice => choice.label);
  for (const choice of p.choices ?? []) if (choice.image) images([choice.image]);
}

export const roles = {
  'official-key': 'key',
  'official-example': 'example',
  'official-criteria': 'criteria'
};

export function evidence(a, p, images = () => {}) {
  const mark = a.assessment;
  const cited = new Set(a.citations.flatMap(c => c.roles));
  check(cited.has('question'), 'Missing question evidence');
  for (const [basis, role] of Object.entries(roles)) {
    check(cited.has(role) === (mark.basis === basis || (role === 'criteria' && !!mark.criteria)),
      'Wrong evidence for ' + role);
  }
  check(!cited.has('correction') || roles[mark.basis], 'Correction without official evidence');
  check(cited.has('solution') === (mark.explanation?.basis === 'official-solution'), 'Unverified official explanation');
  images(mark.images);
  const missing = mark.checkedUrls?.length && mark.missingEvidence;
  for (const url of mark.checkedUrls ?? []) sourceURL(url);
  if (mark.basis === 'best-effort') check(missing && mark.answer, 'Document missing official key');
  if (mark.basis === 'unavailable') {
    check(mark.note && !mark.answer && !mark.correctChoice && !mark.criteria && !mark.components &&
      !mark.alternatives && !mark.explanation && mark.mode === 'human-assessment', 'Missing-key status needs an explanation and no answer');
  } else {
    check(mark.answer || mark.correctChoice || mark.components || mark.criteria || mark.alternatives || mark.images,
      'Empty assessment');
  }
  if (mark.conflict || mark.basis === 'official-example' || p.responseType === 'extended') {
    check(mark.mode === 'human-assessment', 'Human assessment required');
  }
  if (mark.correctChoice) {
    check(!mark.alternatives, 'Use one keyed choice or an alternatives list');
    check(p.choices?.some(c => c.label === mark.correctChoice), 'Invalid choice label');
    if (mark.answer && /^[А-ЯA-Z]$/.test(mark.answer)) check(mark.answer === mark.correctChoice, 'Conflicting choice');
  }
  if (p.responseType === 'choice' && mark.mode === 'direct') {
    check(mark.correctChoice || mark.alternatives?.every(v => p.choices.some(c => c.label === v)), 'Missing keyed choice');
  }
  if (mark.requiredCount && mark.alternatives) check(mark.requiredCount <= mark.alternatives.length, 'Impossible number of alternatives');
  for (const parts of [mark.criteria, mark.components]) {
    if (parts && mark.maxPoints !== undefined) {
      const total = parts.reduce((sum,c) => sum + (c.points ?? 0), 0);
      check(total <= mark.maxPoints + 1e-8, 'Marks exceed maximum');
    }
  }
}
