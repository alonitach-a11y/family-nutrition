// Pure nutrition calculations (no DOM), shared by the app and the tests.
(function (root) {
  const SLOTS = [
    { id: 'breakfast', name: 'ארוחת בוקר', share: 0.25 },
    { id: 'snack1', name: 'נישנוש 1', share: 0.075 },
    { id: 'lunch', name: 'ארוחת צהריים', share: 0.35 },
    { id: 'snack2', name: 'נישנוש 2', share: 0.075 },
    { id: 'dinner', name: 'ארוחת ערב', share: 0.25 },
  ];
  const GOALS = {
    lose: { name: 'ירידה במשקל', protein: 1.6, adultOnly: true },
    recomp: { name: 'חיטוב', protein: 2.0, adultOnly: true },
    muscle: { name: 'בניית שריר', protein: 1.8, teenProtein: 1.4 },
    gain: { name: 'עלייה במשקל', protein: 1.6, adultOnly: true },
    maintain: { name: 'שמירה על המשקל', protein: 1.2 },
    healthy: { name: 'תזונה מאוזנת', protein: 1.2 },
    strength: { name: 'חיזוק וכושר', protein: 1.4, teenProtein: 1.4 },
  };
  const ACTIVITY = {
    low: { name: 'כמעט בלי פעילות', adult: 1.2, boy: 1.0, girl: 1.0 },
    light: { name: 'פעילות קלה (1–3 בשבוע)', adult: 1.375, boy: 1.13, girl: 1.16 },
    medium: { name: 'פעילות בינונית (3–5 בשבוע)', adult: 1.55, boy: 1.26, girl: 1.31 },
    high: { name: 'פעילות גבוהה (6–7 בשבוע)', adult: 1.725, boy: 1.42, girl: 1.56 },
  };
  const MIN_AGE = 13;
  const bmi = (kg, cm) => kg / Math.pow(cm / 100, 2);

  function validate(p) {
    const inRange = (v, a, b) => Number.isFinite(v) && v >= a && v <= b;
    if (!inRange(p.age, MIN_AGE, 100)) return `גיל צריך להיות בין ${MIN_AGE} ל־100`;
    if (!inRange(p.height, 120, 230)) return 'גובה צריך להיות בין 120 ל־230 ס״מ';
    if (!inRange(p.weight, 30, 300)) return 'משקל צריך להיות בין 30 ל־300 ק״ג';
    if (p.sex !== 'm' && p.sex !== 'f') return 'יש לבחור מין';
    if (!ACTIVITY[p.activity]) return 'יש לבחור רמת פעילות';
    const goal = GOALS[p.goal];
    if (!goal) return 'יש לבחור מטרה';
    if (p.age < 18 && goal.adultOnly) return 'המטרה הזאת זמינה מגיל 18';
    if (p.medical && (p.goal === 'lose' || p.goal === 'recomp'))
      return 'בהריון, בהנקה או במצב רפואי לא מחשבים גירעון. כדאי לפנות לדיאטנית';
    if (p.goal === 'lose') {
      if (!inRange(p.targetWeight, 30, 300)) return 'יש להזין משקל מטרה';
      if (p.targetWeight >= p.weight) return 'משקל המטרה צריך להיות נמוך מהמשקל הנוכחי';
      if (bmi(p.targetWeight, p.height) < 18.5) return 'משקל המטרה נמצא בתת־משקל. יש לבחור יעד גבוה יותר';
    }
    return null;
  }

  // Estimated daily energy use. Under 18: IOM 2005 EER (includes growth). Adults: Mifflin-St Jeor.
  function expenditure(p) {
    const act = ACTIVITY[p.activity];
    const m = p.height / 100;
    if (p.age < 18) {
      return p.sex === 'm'
        ? 88.5 - 61.9 * p.age + act.boy * (26.7 * p.weight + 903 * m) + 25
        : 135.3 - 30.8 * p.age + act.girl * (10 * p.weight + 934 * m) + 25;
    }
    return (10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === 'm' ? 5 : -161)) * act.adult;
  }

  function plan(p) {
    const error = validate(p);
    if (error) return { error };
    const tdee = expenditure(p);
    const teen = p.age < 18;
    const notes = [];
    let kcal = tdee;
    if (p.goal === 'lose') kcal = tdee - Math.min(500, tdee * 0.2);
    if (p.goal === 'recomp') kcal = tdee * 0.9;
    if (p.goal === 'muscle') kcal = tdee + 250;
    if (p.goal === 'gain') kcal = tdee + 350;
    const floor = p.sex === 'm' ? 1500 : 1200;
    if ((p.goal === 'lose' || p.goal === 'recomp') && kcal < floor) {
      kcal = floor;
      notes.push('היעד הוגבל לרצפת הבטיחות. כדאי להגביר פעילות ולהתייעץ עם דיאטנית');
    }
    // A target set by a dietitian replaces the estimate, within safety limits.
    if (p.manualKcal) {
      const min = teen ? Math.max(1600, tdee * 0.85) : floor;
      if (p.manualKcal < min || p.manualKcal > 5000)
        return { error: `יעד ידני צריך להיות בין ${Math.ceil(min)} ל־5000 קלוריות` };
      kcal = p.manualKcal;
      notes.push('היעד הוזן ידנית לפי איש מקצוע');
    }
    if (teen && p.goal === 'muscle')
      notes.push('לבניית שריר בגיל הזה: אימוני כוח בהדרכה, שינה ואוכל רגיל. בלי תוספים בלי אישור רופא');
    kcal = Math.round(kcal / 10) * 10;

    // Protein by body weight, capped at the BMI 27 weight so it does not inflate.
    const refWeight = Math.min(p.weight, 27 * Math.pow(p.height / 100, 2));
    const protein = Math.round(refWeight * (teen ? GOALS[p.goal].teenProtein ?? 1.0 : GOALS[p.goal].protein));
    const fat = Math.round((kcal * 0.3) / 9);
    const carbs = Math.round((kcal - protein * 4 - fat * 9) / 4);

    const slots = SLOTS.map((s) => ({ ...s, kcal: Math.round((kcal * s.share) / 5) * 5 }));
    slots.find((s) => s.id === 'lunch').kcal += kcal - slots.reduce((a, s) => a + s.kcal, 0);
    for (const s of slots) {
      const r = s.kcal / kcal;
      Object.assign(s, { protein: Math.round(protein * r), carbs: Math.round(carbs * r), fat: Math.round(fat * r) });
    }

    let weeks = null;
    if (p.goal === 'lose') {
      const weekly = ((tdee - kcal) * 7) / 7700;
      if (weekly > 0.05) weeks = Math.ceil((p.weight - p.targetWeight) / weekly);
      else notes.push('ביעד הזה כמעט אין גירעון, ולכן אין הערכת זמן');
    }
    return { kcal, protein, carbs, fat, slots, tdee: Math.round(tdee), weeks, teen, notes };
  }

  const dayKey = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  // Sunday to Saturday around `date`. A day is judged only when all three main meals are logged.
  // over: above the daily target. deficit: not over, and below what the body uses. target: the rest.
  function week(days, date, plan) {
    const result = { days: [], deficit: 0, over: 0, target: 0, average: null };
    let sum = 0, full = 0;
    for (let i = 0; i < 7; i++) {
      const d = new Date(date.getFullYear(), date.getMonth(), date.getDate() - date.getDay() + i);
      const key = dayKey(d);
      const saved = days[key];
      const values = Object.values(saved?.eaten || {});
      const total = values.reduce((a, b) => a + b, 0);
      const complete = ['breakfast', 'lunch', 'dinner'].every((id) => saved?.eaten[id] !== undefined);
      let status = values.length ? 'partial' : 'none';
      if (complete) {
        full++; sum += total;
        if (total > (saved.target ?? plan.kcal) + 50) status = 'over';
        else if (total < (saved.tdee ?? plan.tdee) - 100) status = 'deficit';
        else status = 'target';
        result[status]++;
      }
      const reached = values.length > 0 && total >= (saved.target ?? plan.kcal) - 50;
      const skipped = ['breakfast', 'lunch', 'dinner'].some((id) => saved?.skipped?.[id]);
      result.days.push({ key, date: d, total, status, reached, skipped });
    }
    if (full) result.average = Math.round(sum / full);
    result.full = full;
    return result;
  }

  // The weekly weigh-in opens on Monday and stays open until a weight is saved.
  const mondayKey = (date) => dayKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() - ((date.getDay() + 6) % 7)));
  const weightDue = (weights, date) => !Object.keys(weights || {}).some((k) => k >= mondayKey(date));

  // Applies a new weight to the profile, so the calorie target follows it.
  function updateWeight(profile, kg) {
    let next = { ...profile, weight: kg };
    let reached = false;
    if (next.goal === 'lose' && kg <= next.targetWeight) {
      next = { ...next, goal: 'maintain', targetWeight: undefined };
      reached = true;
    }
    const error = validate(next);
    return error ? { error, profile } : { profile: next, reached };
  }

  const api = { mondayKey, weightDue, updateWeight, week, dayKey, SLOTS, GOALS, ACTIVITY, MIN_AGE, plan, validate, expenditure, bmi };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Calc = api;
})(this);
