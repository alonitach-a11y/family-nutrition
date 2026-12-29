const test = require('node:test');
const assert = require('node:assert');
const { estimate } = require('../foods.js');
const got = (text) => estimate(text).items.map((i) => [i.name, i.grams]);

test('counts, measures and grams', () => {
  assert.deepStrictEqual(got('שתי ביצים ו-2 פרוסות לחם'), [['ביצה', 110], ['לחם', 70]]);
  assert.deepStrictEqual(got('200 גרם חזה עוף, כוס אורז'), [['חזה עוף', 200], ['אורז', 160]]);
  assert.deepStrictEqual(got('חזה עוף 150 גרם ואורז'), [['חזה עוף', 150], ['אורז', 180]]);
  assert.deepStrictEqual(got('כוס וחצי אורז'), [['אורז', 240]]);
  assert.deepStrictEqual(got('ביצה וחצי פיתה'), [['ביצה', 55], ['פיתה', 45]]);
  assert.deepStrictEqual(got('פיתה וחצי עם 2 כפות חומוס'), [['פיתה', 135], ['חומוס', 30]]);
  assert.deepStrictEqual(got('אכלתי 100g טונה'), [['טונה', 100]]);
  assert.deepStrictEqual(got('תפוח אדמה ותפוח'), [['תפוח אדמה', 150], ['תפוח', 180]]);
});
test('negation and unknown words', () => {
  assert.deepStrictEqual(got('סלט בלי שמן'), [['סלט', 200]]);
  const r = estimate('ביצה וקובה סלק');
  assert.deepStrictEqual(r.unknown, ['וקובה', 'סלק']);
  assert.strictEqual(r.kcal, 79);
  assert.strictEqual(estimate('').items.length, 0);
});

test('long food names', () => {
  assert.deepStrictEqual(got('נס קפה עם חלב וחתיכת עוגת תפוחים ללא קמח וללא סוכר'), [['קפה עם חלב', 220], ['עוגת תפוחים ללא קמח וללא סוכר', 83]]);
  assert.deepStrictEqual(got('2 חתיכות עוגת תפוחים בלי קמח ובלי סוכר'), [['עוגת תפוחים ללא קמח וללא סוכר', 166]]);
  assert.deepStrictEqual(got('עוגת תפוחים'), [['עוגת תפוחים', 90]]);
  assert.deepStrictEqual(estimate('נס קפה עם חלב וחתיכת עוגת תפוחים ללא קמח וללא סוכר').unknown, []);
});

test('family apple cake', () => {
  const r = estimate('חתיכת עוגת תפוחים שלי');
  assert.deepStrictEqual([r.kcal, r.protein, r.unknown], [144, 4, []]);
});

test('instant coffee spellings', () => {
  for (const t of ['נסקפה', 'נס קפה', 'כוס נס']) assert.strictEqual(estimate(t).items[0].name, 'קפה', t);
  for (const t of ['נסקפה עם חלב', 'נס עם חלב']) assert.deepStrictEqual(got(t), [['קפה עם חלב', 220]], t);
});

test('sandwich and persimmon', () => {
  assert.deepStrictEqual(got('כריך ואפרסמון'), [['כריך', 150], ['אפרסמון', 170]]);
  assert.deepStrictEqual(got('2 כריכים'), [['כריך', 300]]);
  assert.deepStrictEqual(got('כריך עם גבינה צהובה'), [['לחם לכריך', 70], ['גבינה צהובה', 25]]);
  assert.deepStrictEqual(got('כריך טונה'), [['לחם לכריך', 70], ['טונה', 110]]);
});
