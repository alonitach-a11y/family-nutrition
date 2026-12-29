// Free-text meal estimation from a built-in table. Values are approximate.
(function (root) {
  // names (first is shown) | kcal/100g | protein/100g | grams per unit | grams per cup
  const TABLE = `
ביצה,ביצים,ביצה קשה,ביצים קשות,ביצה מקושקשת|143|12.6|55
חביתה,חביתות,אומלט|170|11|120
שקשוקה|100|5|300
חלבון ביצה,חלבוני ביצה|52|11|33
לחם,לחם מלא,לחם לבן,פרוסת לחם,פרוסות לחם,טוסט|250|9|35
פיתה,פיתות|270|9|90
לחמניה,לחמנייה,לחמניות|280|9|80
חלה|290|9|40
כריך,כריכים,סנדוויץ,סנדוויצ,סנדביץ,סנדוויצים|200|9|150
באגט|270|9|100
בייגל,בייגלה|280|10|90
טורטיה,טורטייה|310|8|60
פריכית,פריכיות|385|8|9
קרקר,קרקרים|430|10|8
קורנפלקס,דגני בוקר|370|7|40|30
גרנולה|450|10|40|100
שיבולת שועל,קוואקר|380|13|40|90
דייסה,דייסת שיבולת שועל|90|3.5|250|240
אורז|130|2.7|180|160
פסטה,ספגטי,מקרונים|158|5.8|220|140
קוסקוס|112|3.8|180|160
בורגול|83|3|180|180
קינואה|120|4.4|180|185
פתיתים|150|5|180|160
תפוח אדמה,תפוחי אדמה,תפוא|93|2.5|150
פירה|110|2|200|210
בטטה,בטטות|90|2|180
ציפס,צ׳יפס|310|3.4|120
חזה עוף,עוף,פרגית,פרגיות|165|31|150
שניצל,שניצלים|250|19|120
שווארמה|220|22|150
קציצה,קציצות,קבב,קבבים|220|17|60
המבורגר|250|22|150
בשר,בשר בקר,סטייק,אנטריקוט|230|27|180
בשר טחון|215|26|120|220
נקניקיה,נקניקייה,נקניקיות|280|12|50
פסטרמה|110|18|20
הודו,בשר הודו|150|27|120
סלמון|208|22|150
דג,דגים,אמנון,דניס|130|23|150
טונה,קופסת טונה|110|25|110
סלט טונה|190|16|150|220
סושי|145|6|30
פיצה,משולש פיצה,משולשי פיצה|265|11|110
בורקס,בורקסים|340|8|70
פלאפל,כדורי פלאפל|330|13|17
חומוס|240|8|80|240
טחינה|300|9|40|240
טחינה גולמית|640|24|15|240
גבינה לבנה,גבינה|95|9|60|240
קוטג,קוטג׳|98|11|125|225
גבינה צהובה,פרוסת גבינה צהובה|300|26|25
גבינה בולגרית,בולגרית,פטה|170|13|50|150
לבנה,לאבנה|160|8|40
יוגורט,יוגורטים|62|4|150|240
יוגורט חלבון,מעדן חלבון,יוגורט פרו|75|10|200|240
מילקי,מעדן|130|3.5|130
חלב|60|3.3|240|240
משקה חלבון|60|10|350|240
אבקת חלבון,סקופ חלבון,סקופ|390|78|30
חטיף חלבון|370|33|60
קפה,נס קפה,קפה נמס,נסקפה,נס,נס-קפה|2|0.1|200
קפה עם חלב,נס קפה עם חלב,נס עם חלב,נסקפה עם חלב,קפה נמס עם חלב,קפה הפוך,הפוך,קפוצינו|40|2.2|220
תה|1|0|240
מיץ,מיץ תפוזים|45|0.6|240|240
קולה,משקה מתוק,ספרייט|42|0|330|240
בירה|43|0.5|330|240
יין|83|0.1|150|240
סלט,ירקות,סלט ירקות|35|1.2|200|150
עגבניה,עגבנייה,עגבניות|18|0.9|100
מלפפון,מלפפונים|15|0.7|100
גזר,גזרים|41|0.9|70
פלפל,גמבה|30|1|120
מרק,מרק ירקות|40|1.5|300|240
עדשים|116|9|150|200
שעועית|127|8.7|150|180
טופו|145|16|150
אבוקדו|160|2|100
זית,זיתים|145|1|4
שמן,שמן זית|884|0|10|220
חמאה|717|0.9|10
מיונז|680|1|15
קטשופ|110|1.2|15
ריבה|260|0.3|20
דבש|304|0.3|20
ממרח שוקולד,שוקולד השחר,נוטלה|540|6|20
חמאת בוטנים|590|25|16
סוכר|400|0|5|200
תפוח,תפוחים,תפוח עץ|52|0.3|180
בננה,בננות|89|1.1|110
תפוז,תפוזים|47|0.9|150
קלמנטינה,קלמנטינות,מנדרינה|53|0.8|80
אגס,אגסים|57|0.4|170
אפרסמון,אפרסמונים|70|0.6|170
ענבים|69|0.7|150|150
אבטיח|30|0.6|300|150
מלון|34|0.8|250|160
תות,תותים|33|0.7|15|150
תמר,תמרים|280|2.5|15
אגוזים,אגוזי מלך,שקדים,בוטנים,קשיו|610|20|30|130
במבה|540|15|25
ביסלי|500|9|70
חטיף,חטיף מלוח,תפוציפס|530|7|50
שוקולד,קוביית שוקולד,קוביות שוקולד|540|7|6
עוגיה,עוגייה,עוגיות|480|6|15
עוגה,פרוסת עוגה,עוגת שוקולד|380|5|90
עוגת תפוחים ללא קמח וללא סוכר,עוגת תפוחים ללא קמח ללא סוכר,עוגת תפוחים בלי קמח ובלי סוכר,עוגת תפוחים ללא סוכר וללא קמח,עוגת תפוחים בלי סוכר ובלי קמח,עוגת תפוח ללא קמח וללא סוכר,עוגת תפוח ללא קמח ללא סוכר,עוגת תפוח בלי קמח ובלי סוכר,עוגת תפוח ללא סוכר וללא קמח,עוגת תפוח בלי סוכר ובלי קמח,עוגת תפוחים שלי,עוגת תפוחים ושיבולת שועל|173|5.1|83
עוגת תפוחים,עוגת תפוח|250|4|90
קרואסון|406|8|65
סופגניה,סופגנייה,סופגניות|400|6|80
גלידה,כדור גלידה,כדורי גלידה|207|3.5|60|140`;
  const FOODS = new Map();
  for (const line of TABLE.trim().split('\n')) {
    const [names, kcal, protein, unit, cup] = line.split('|');
    const food = { name: names.split(',')[0], kcal: +kcal, protein: +protein, unit: +unit, cup: cup ? +cup : 240 };
    for (const n of names.split(',')) FOODS.set(clean(n), food);
  }
  function clean(s) { return s.replace(/["'׳״`]/g, ''); }

  const NUMBERS = { אחד: 1, אחת: 1, שני: 2, שתי: 2, שניים: 2, שתיים: 2, זוג: 2, שלוש: 3, שלושה: 3,
    ארבע: 4, ארבעה: 4, חמש: 5, חמישה: 5, שש: 6, שישה: 6, שבע: 7, שבעה: 7, שמונה: 8, עשר: 10, עשרה: 10, חצי: 0.5, רבע: 0.25 };
  const GRAMS = new Set(['גרם', 'גר', 'ג', 'מל', 'g', 'gr', 'ml']);
  const MEASURES = { כוס: 'cup', כוסות: 'cup', כף: 15, כפות: 15, כפית: 5, כפיות: 5, צלחת: 'plate', צלחות: 'plate', קערה: 'plate', קערת: 'plate' };
  const IGNORED = new Set(['אכלתי', 'שתיתי', 'עם', 'ו', 'של', 'גם', 'קצת', 'מנה', 'מנת', 'מנות', 'פרוסה', 'פרוסות', 'פרוסת', 'יחידה', 'יחידות', 'חתיכה', 'חתיכות', 'חתיכת',
    'קטן', 'קטנה', 'גדול', 'גדולה', 'בינוני', 'בינונית', 'בתנור', 'מבושל', 'מבושלת', 'אפוי', 'אפויה', 'מטוגן', 'מטוגנת', 'צלוי', 'טרי', 'טריה', 'ועוד', 'ואז', 'אחר', 'כך']);

  const forms = (w) => [w, w.replace(/^ו/, ''), w.replace(/^ו?[הב]/, '')];

  function matchAt(words, i) {
    for (let len = Math.min(8, words.length - i); len > 0; len--) {
      const rest = words.slice(i + 1, i + len);
      for (const first of forms(words[i])) {
        const food = FOODS.get([first, ...rest].join(' '));
        if (food) return { food, len };
      }
    }
    return null;
  }

  // Reads the quantity words around a food. Returns grams, and which words were used.
  function grams(words, food, trailing) {
    let count = null, measure = null, exact = false;
    for (let w of words) {
      const and = /^ו./.test(w);
      w = w.replace(/^ו(?=.)/, '');
      const n = /^\d+(\.\d+)?$/.test(w) ? +w : NUMBERS[w];
      if (n !== undefined) {
        // "כוס וחצי" and "פיתה וחצי" mean one and a half.
        if (n < 1 && count !== null) count += n;
        else count = n < 1 && and && (measure || trailing) ? 1 + n : n;
      }
      else if (GRAMS.has(w)) exact = true;
      else if (MEASURES[w]) measure = MEASURES[w];
    }
    if (exact && count !== null) return count;
    const size = measure === 'cup' ? food.cup : measure === 'plate' ? Math.max(food.unit, 250) : measure || food.unit;
    // A bare large number ("חזה עוף 200") means grams.
    if (!measure && count >= 20) return count;
    return (count ?? 1) * size;
  }
  const isQuantity = (w) => {
    const x = w.replace(/^ו(?=.)/, '');
    return /^\d+(\.\d+)?$/.test(x) || NUMBERS[x] !== undefined || GRAMS.has(x) || !!MEASURES[x];
  };

  function estimate(text) {
    const words = clean(text).replace(/(\d)([א-תa-z])/gi, '$1 $2').split(/[^א-תa-zA-Z0-9.]+|\.(?!\d)/).filter(Boolean);
    const found = [];
    for (let i = 0; i < words.length;) {
      const m = matchAt(words, i);
      if (m) { found.push({ ...m, start: i, end: i + m.len }); i += m.len; } else i++;
    }
    const used = new Set();
    const items = [];
    found.forEach((f, k) => {
      for (let i = f.start; i < f.end; i++) used.add(i);
      const before = [], after = [];
      const prevEnd = k ? found[k - 1].end : 0;
      for (let i = f.start - 1; i >= prevEnd && !used.has(i) && isQuantity(words[i]); i--) { before.unshift(words[i]); used.add(i); }
      // Skip over "פרוסות" and similar, so "3 פרוסות לחם" keeps its number.
      let j = f.start - before.length - 1;
      if (!before.length && j >= prevEnd && IGNORED.has(words[j])) {
        for (let i = j - 1; i >= prevEnd && !used.has(i) && isQuantity(words[i]); i--) { before.unshift(words[i]); used.add(i); }
      }
      // Quantity after the food: only if none before it, or "וחצי".
      const nextStart = found[k + 1]?.start ?? words.length;
      let i = f.end;
      while (i < nextStart && IGNORED.has(words[i])) i++;
      if (!before.length) {
        const trailing = [];
        while (i < nextStart && isQuantity(words[i])) trailing.push(words[i++]);
        // A number right before the next food belongs to that food.
        const belongsToNext = i === nextStart && k + 1 < found.length && !trailing.some((w) => GRAMS.has(w));
        if (!belongsToNext) trailing.forEach((w, t) => { after.push(w); used.add(i - trailing.length + t); });
      } else if (words[f.end] === 'וחצי' || words[f.end] === 'ורבע') { after.push(words[f.end]); used.add(f.end); }
      const negated = ['בלי', 'ללא'].includes(words[f.start - 1]);
      if (negated) { used.add(f.start - 1); return; }
      // "כריך עם טונה" counts the filling separately, so the sandwich is only its two slices of bread.
      const next = words[f.end] || '';
      const filled = f.food.name === 'כריך' && (next === 'עם' || (found[k + 1]?.start === f.end && !next.startsWith('ו')));
      const food = filled ? { ...FOODS.get('לחם'), name: 'לחם לכריך', unit: 70 } : f.food;
      const g = Math.min(2000, grams([...before, ...after], food, !before.length));
      items.push({ name: food.name, grams: Math.round(g), kcal: (g * food.kcal) / 100, protein: (g * food.protein) / 100 });
    });
    const unknown = words.filter((w, i) => !used.has(i) && !IGNORED.has(w) && !IGNORED.has(w.replace(/^ו/, '')) && !isQuantity(w));
    const sum = (key) => Math.round(items.reduce((a, x) => a + x[key], 0));
    return { items, unknown, kcal: sum('kcal'), protein: sum('protein') };
  }

  const api = { estimate };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Foods = api;
})(this);
