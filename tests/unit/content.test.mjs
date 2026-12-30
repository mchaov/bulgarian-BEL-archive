import assert from 'node:assert/strict';
import test from 'node:test';
import { evidence, presentation } from '../../tools/validation/content.mjs';

const short = {responseType:'short', statement:'Кой чете?'};
const choice = {
  responseType:'choice', statement:'Коя е книгата?', images:['shelf.png'],
  choices:[{label:'А', text:'Приказки'}, {label:'Б', image:'book.png'}],
};
const key = {basis:'official-key', mode:'direct', answer:'Мила'};
const keyedChoice = {...key, answer:'Б', correctChoice:'Б'};
const grade = (assessment, roles = ['question','key'], problem = short, images) =>
  evidence({assessment, citations:[{roles}]}, problem, images);

test('presentation validates choices and passes every referenced image to the checker', () => {
  const seen = [];
  const images = ids => seen.push(...ids);
  presentation(choice, images);
  grade({...keyedChoice, images:['solution.png']}, ['question','key'], choice, images);
  assert.deepEqual(seen, ['shelf.png','book.png','solution.png']);
  assert.throws(() => presentation({...choice, choices:[choice.choices[0]]}, images), /Missing choices/);
  assert.throws(() => presentation({...choice, choices:[{label:'А', text:'Име'}, choice.choices[0]]}, images),
    /Duplicate choice label А/);
});

test('a marking task needs an image or a reference to shared material', () => {
  const task = {responseType:'marking', statement:'Огради думите в таблицата.'};
  const images = () => {};
  presentation({...task, materialIds:['grid']}, images);
  presentation({...task, images:['grid.png']}, images);
  assert.throws(() => presentation(task, images), /Missing marking material/);
});

test('direct choices use the printed labels and agree with the official answer', () => {
  const checkChoice = assessment => grade(assessment, ['question','key'], choice);
  checkChoice(keyedChoice);
  assert.throws(() => checkChoice({...keyedChoice, alternatives:['А']}), /one keyed choice/);
  assert.throws(() => checkChoice({...keyedChoice, correctChoice:'В'}), /Invalid choice label/);
  assert.throws(() => checkChoice({...keyedChoice, answer:'А'}), /Conflicting choice/);
  assert.throws(() => checkChoice({...key, answer:'Б'}), /Missing keyed choice/);
  const alternatives = {basis:'official-key', mode:'direct', alternatives:['А','Б'], requiredCount:2};
  checkChoice(alternatives);
  assert.throws(() => checkChoice({...alternatives, alternatives:['А','В']}), /Missing keyed choice/);
  assert.throws(() => checkChoice({...alternatives, requiredCount:3}), /Impossible number of alternatives/);
  grade({...key, answer:'Мила, Мая', requiredCount:2});
});

test('the prompt and grading evidence need matching citation roles', () => {
  evidence({assessment:key, citations:[{roles:['question']},{roles:['key','correction']}]}, short);
  assert.throws(() => grade(key, ['key']), /Missing question evidence/);
  assert.throws(() => grade(key, ['question','example']), /Wrong evidence for key/);
  assert.throws(() => grade(key, ['question','key','example']), /Wrong evidence for example/);
  assert.throws(() => grade({basis:'official-key', mode:'direct'}), /Empty assessment/);
  const withCriteria = {...key, criteria:[{text:'Правилно изписано име.'}]};
  grade(withCriteria, ['question','key','criteria']);
  assert.throws(() => grade(withCriteria), /Wrong evidence for criteria/);
});

test('an official explanation needs its own citation even when the answer is official', () => {
  const explanation = {basis:'official-solution', text:'Името е в първото изречение.'};
  grade({...key, explanation}, ['question','key','solution']);
  assert.throws(() => grade({...key, explanation}), /Unverified official explanation/);
  const independent = {...key, explanation:{...explanation, basis:'best-effort'}};
  grade(independent);
  assert.throws(() => grade(independent, ['question','key','solution']), /Unverified official explanation/);
});

test('conflicts, organizer examples and extended responses require human assessment', () => {
  const cases = [
    [{...key, conflict:'В текста името е Мая.'}, ['question','key'], short],
    [{...key, basis:'official-example'}, ['question','example'], short],
    [{basis:'official-criteria', criteria:[{text:'Подходящо заглавие'}]}, ['question','criteria'],
      {responseType:'extended', statement:'Напиши разказ.'}],
  ];
  for (const [assessment,roles,problem] of cases) {
    grade({...assessment, mode:'human-assessment'}, roles, problem);
    assert.throws(() => grade({...assessment, mode:'direct'}, roles, problem), /Human assessment required/);
  }
});

test('fractional criteria and component marks respect the printed maximum', () => {
  const rubric = {basis:'official-criteria', mode:'human-assessment', maxPoints:0.3,
    criteria:[{text:'Заглавие', points:0.1}, {text:'Съдържание', points:0.2}]};
  grade(rubric, ['question','criteria']);
  assert.throws(() => grade({...rubric, maxPoints:0.25}, ['question','criteria']), /Marks exceed maximum/);
  const parts = {basis:'official-key', mode:'direct', maxPoints:1, components:[
    {label:'а', answer:'йо', points:0.5}, {label:'б', answer:'ьо', points:0.5},
  ]};
  grade(parts);
  assert.throws(() => grade({...parts, maxPoints:0}), /Marks exceed maximum/);
});

test('best-effort answers document missing evidence and the public URLs checked', () => {
  const independent = {...key, basis:'best-effort', missingEvidence:'No key for this grade.',
    checkedUrls:['https://example.org/papers']};
  grade(independent, ['question']);
  for (const field of ['answer','missingEvidence','checkedUrls']) {
    const incomplete = {...independent};
    delete incomplete[field];
    assert.throws(() => grade(incomplete, ['question']), /Document missing official key/);
  }
  assert.throws(() => grade({...independent, checkedUrls:['https://example.org/?token=test']}, ['question']),
    /public URL without credentials/);
  assert.throws(() => grade(independent, ['question','correction']), /Correction without official evidence/);
});

test('unavailable grading records a reason and leaves the answer open for human review', () => {
  const unavailable = {basis:'unavailable', mode:'human-assessment', note:'The key has only a heading.'};
  grade(unavailable, ['question']);
  for (const change of [{note:''}, {mode:'direct'}, {answer:'Мила'}, {correctChoice:'Б'},
    {alternatives:['Мила']}, {components:[{label:'а',answer:'Мила'}]},
    {explanation:{basis:'best-effort',text:'Вероятно Мила.'}}]) {
    assert.throws(() => grade({...unavailable, ...change}, ['question']), /Missing-key status/);
  }
  assert.throws(() => grade({...unavailable, criteria:[{text:'Правопис'}]}, ['question','criteria']),
    /Missing-key status/);
});
