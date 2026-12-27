const test = require('node:test');
const assert = require('node:assert');
const Calc = require('../calc.js');
const Meals = require('../meals.js');

const adult = { sex: 'm', age: 40, height: 180, weight: 90, activity: 'light', goal: 'lose', targetWeight: 80 };
const teen = { sex: 'm', age: 15, height: 170, weight: 60, activity: 'medium', goal: 'healthy' };

test('adult deficit, macros and slots add up', () => {
  const p = Calc.plan(adult);
  assert.strictEqual(p.tdee, 2516);
  assert.strictEqual(p.kcal, 2020);
  assert.strictEqual(p.slots.reduce((a, s) => a + s.kcal, 0), p.kcal);
  assert.ok(Math.abs(p.protein * 4 + p.carbs * 4 + p.fat * 9 - p.kcal) < 15);
  assert.ok(p.weeks > 0);
});
test('a teen never gets a deficit', () => {
  for (const goal of ['lose', 'recomp', 'gain']) assert.ok(Calc.plan({ ...teen, goal, targetWeight: 55 }).error);
  const p = Calc.plan(teen);
  assert.ok(p.kcal >= p.tdee - 5);
  assert.ok(Calc.plan({ ...teen, manualKcal: 1500 }).error);
});
test('unsafe input is refused', () => {
  assert.ok(Calc.plan({ ...adult, targetWeight: 55 }).error);
  assert.ok(Calc.plan({ ...adult, targetWeight: 95 }).error);
  assert.ok(Calc.plan({ ...adult, medical: true }).error);
  assert.ok(Calc.plan({ ...adult, age: 12 }).error);
});
test('calorie floor', () => {
  assert.strictEqual(Calc.plan({ ...adult, sex: 'f', age: 70, height: 150, weight: 50, activity: 'low', targetWeight: 45 }).kcal, 1200);
});
test('every meal idea scales close to the slot', () => {
  for (const [key, list] of Object.entries(Meals.IDEAS)) {
    const kcal = key === 'snack' ? 150 : 600;
    list.forEach((_, i) => {
      const m = Meals.idea(key === 'snack' ? 'snack1' : key, kcal, i);
      assert.ok(Math.abs(m.kcal - kcal) / kcal < 0.1, `${m.name}: ${m.kcal}`);
    });
  }
});

test('weekly summary judges only full days', () => {
  const full = (kcal) => ({ eaten: { breakfast: kcal, lunch: 0, dinner: 0 }, target: 2000, tdee: 2500 });
  const days = { '2026-12-20': full(1900), '2026-12-21': full(2300), '2026-12-22': { eaten: { breakfast: 300 } }, '2026-12-23': full(2040) };
  const w = Calc.week(days, new Date(2026, 11, 24), { kcal: 2000, tdee: 2500 });
  assert.deepStrictEqual([w.deficit, w.over, w.target, w.full], [2, 1, 0, 3]);
  assert.strictEqual(w.days[2].status, 'partial');
  assert.strictEqual(w.days[0].key, '2026-12-20');
  const same = Calc.week({ '2026-12-20': { eaten: full(2000).eaten, target: 2000, tdee: 2000 } }, new Date(2026, 11, 20), {});
  assert.strictEqual(same.target, 1);
});

test('a teen can build muscle with a modest surplus', () => {
  const p = Calc.plan({ ...teen, goal: 'muscle' });
  assert.ok(p.kcal - p.tdee >= 240 && p.kcal - p.tdee <= 260);
  assert.strictEqual(p.protein, Math.round(60 * 1.4));
});

test('reaching the target counts even on a partly logged day', () => {
  const w = Calc.week({ '2026-12-20': { eaten: { breakfast: 2960 }, target: 3000 }, '2026-12-21': { eaten: { breakfast: 2000 }, target: 3000 } },
    new Date(2026, 11, 20), { kcal: 3000, tdee: 2750 });
  assert.deepStrictEqual(w.days.slice(0, 3).map((d) => d.reached), [true, false, false]);
});

test('weekly weigh-in is due from Monday until a weight is saved', () => {
  assert.strictEqual(Calc.mondayKey(new Date(2026, 11, 27)), '2026-12-21');
  assert.strictEqual(Calc.mondayKey(new Date(2026, 11, 28)), '2026-12-28');
  assert.strictEqual(Calc.weightDue({ '2026-12-23': 80 }, new Date(2026, 11, 27)), false);
  assert.strictEqual(Calc.weightDue({ '2026-12-23': 80 }, new Date(2026, 11, 28)), true);
});
test('a new weight moves the target, and reaching the goal switches to maintenance', () => {
  const lower = Calc.updateWeight(adult, 85);
  assert.ok(Calc.plan(lower.profile).kcal < Calc.plan(adult).kcal);
  const done = Calc.updateWeight(adult, 79.5);
  assert.deepStrictEqual([done.reached, done.profile.goal], [true, 'maintain']);
  assert.ok(Calc.updateWeight(adult, 20).error);
});

test('a skipped main meal counts as 0 and is flagged', () => {
  const date = new Date(2026, 11, 27);
  const days = { '2026-12-27': { eaten: { breakfast: 500, lunch: 0, dinner: 600 }, skipped: { lunch: true } } };
  const day = Calc.week(days, date, Calc.plan(adult)).days[0];
  assert.deepStrictEqual([day.status, day.total, day.skipped], ['deficit', 1100, true]);
});
