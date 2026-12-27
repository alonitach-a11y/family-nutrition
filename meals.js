// Meal ideas. Each ingredient: [name, grams, kcal per 100g, protein per 100g]. Values are approximate.
(function (root) {
  const F = {
    egg: ['ביצים', 143, 12.6], bread: ['לחם מלא', 250, 10], cottage: ['קוטג׳ 5%', 98, 11],
    veg: ['ירקות חתוכים', 25, 1], yogurt: ['יוגורט 3%', 62, 4], greek: ['יוגורט חלבון', 75, 10],
    oats: ['שיבולת שועל', 380, 13], banana: ['בננה', 89, 1.1], apple: ['תפוח', 52, 0.3],
    berries: ['תותים', 33, 0.7], milk: ['חלב 3%', 60, 3.3], nuts: ['אגוזים', 620, 18],
    tahini: ['טחינה גולמית', 640, 24], hummus: ['חומוס', 240, 8], tuna: ['טונה במים', 110, 25],
    chicken: ['חזה עוף (מבושל)', 165, 31], turkeyM: ['בשר הודו טחון (מבושל)', 190, 27],
    salmon: ['סלמון אפוי', 208, 22], beef: ['בשר בקר רזה (מבושל)', 215, 29],
    rice: ['אורז (מבושל)', 130, 2.7], pasta: ['פסטה (מבושלת)', 158, 5.8],
    potato: ['תפוחי אדמה אפויים', 93, 2.5], sweet: ['בטטה אפויה', 90, 2], bulgur: ['בורגול (מבושל)', 83, 3],
    lentils: ['עדשים (מבושלות)', 116, 9], tofu: ['טופו', 145, 16], cheese: ['גבינה צהובה 15%', 220, 28],
    bulgarian: ['גבינה בולגרית 5%', 105, 12], oil: ['שמן זית', 884, 0], avocado: ['אבוקדו', 160, 2],
    pita: ['פיתה מלאה', 265, 10], crackers: ['פריכיות אורז', 385, 8], dates: ['תמרים', 280, 2.5],
  };
  const make = (name, items) => ({ name, items: items.map(([k, g]) => [F[k][0], g, F[k][1], F[k][2]]) });
  const IDEAS = {
    breakfast: [
      make('חביתה, לחם וסלט', [['egg', 100], ['bread', 70], ['veg', 150], ['oil', 5], ['cottage', 60]]),
      make('דייסת שיבולת שועל ובננה', [['oats', 50], ['milk', 250], ['banana', 100], ['nuts', 10]]),
      make('יוגורט חלבון, פירות וגרנולה ביתית', [['greek', 250], ['oats', 35], ['berries', 120], ['nuts', 15]]),
      make('טוסט גבינה וירקות', [['bread', 80], ['cheese', 50], ['veg', 150], ['avocado', 40]]),
      make('שקשוקה עם פיתה', [['egg', 100], ['veg', 250], ['oil', 8], ['pita', 70]]),
    ],
    lunch: [
      make('חזה עוף, אורז וסלט', [['chicken', 150], ['rice', 200], ['veg', 200], ['oil', 10]]),
      make('פסטה ברוטב בשר הודו', [['pasta', 220], ['turkeyM', 130], ['veg', 150], ['oil', 8]]),
      make('סלמון ובטטה', [['salmon', 140], ['sweet', 250], ['veg', 200], ['oil', 5]]),
      make('מג׳דרה עם סלט וטחינה', [['rice', 150], ['lentils', 180], ['veg', 200], ['tahini', 20]]),
      make('קציצות בקר ובורגול', [['beef', 130], ['bulgur', 220], ['veg', 200], ['oil', 8]]),
      make('מוקפץ טופו ואורז', [['tofu', 200], ['rice', 180], ['veg', 250], ['oil', 10]]),
    ],
    dinner: [
      make('סלט טונה ולחם', [['tuna', 110], ['veg', 250], ['bread', 70], ['oil', 8], ['egg', 50]]),
      make('חומוס, ביצה קשה ופיתה', [['hummus', 100], ['egg', 100], ['pita', 70], ['veg', 150]]),
      make('עוף ותפוחי אדמה', [['chicken', 120], ['potato', 250], ['veg', 200], ['oil', 8]]),
      make('סלט בולגרית ועדשים', [['bulgarian', 100], ['lentils', 150], ['veg', 250], ['oil', 10], ['bread', 40]]),
      make('כריך אבוקדו וקוטג׳', [['bread', 90], ['avocado', 60], ['cottage', 150], ['veg', 150]]),
    ],
    snack: [
      make('תפוח וטחינה', [['apple', 150], ['tahini', 12]]),
      make('יוגורט ותותים', [['greek', 150], ['berries', 100]]),
      make('ירקות וחומוס', [['veg', 150], ['hummus', 45]]),
      make('תמרים ואגוזים', [['dates', 30], ['nuts', 12]]),
      make('פריכיות וקוטג׳', [['crackers', 20], ['cottage', 80]]),
      make('בננה וכוס חלב', [['banana', 100], ['milk', 150]]),
    ],
  };
  const totals = (items) => items.reduce(
    (t, [, g, k, p]) => ({ kcal: t.kcal + (g * k) / 100, protein: t.protein + (g * p) / 100 }),
    { kcal: 0, protein: 0 });

  // Scales a meal's quantities to the slot's calories.
  function idea(slotId, kcal, index) {
    const list = IDEAS[slotId.startsWith('snack') ? 'snack' : slotId];
    const meal = list[index % list.length];
    const factor = kcal / totals(meal.items).kcal;
    const items = meal.items.map(([n, g, k, p]) => [n, Math.max(5, Math.round((g * factor) / 5) * 5), k, p]);
    return { name: meal.name, items, ...totals(items) };
  }
  const api = { IDEAS, idea };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Meals = api;
})(this);
