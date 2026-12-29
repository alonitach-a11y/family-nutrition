(function () {
  const KEY = 'nutrition-v1';
  const app = document.getElementById('app');
  const dialog = document.getElementById('dialog');
  let state = load();
  let openSlot; // meal card the user tapped open
  let viewing = null; // key of a past day being edited, null for today
  let viewingWeek = 0;
  const THEMES = { auto: ['📱', 'אוטומטי'], light: ['☀️', 'בהיר'], dark: ['🌙', 'כהה'] };
  // "auto" leaves the choice to the phone's appearance setting.
  const applyTheme = () => {
    if (state.theme && state.theme !== 'auto') document.documentElement.dataset.theme = state.theme;
    else delete document.documentElement.dataset.theme;
  };

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || { profile: null, days: {} }; }
    catch { return { profile: null, days: {} }; }
  }
  const save = () => localStorage.setItem(KEY, JSON.stringify(state));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const dateKey = (d = new Date()) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const currentDay = () => (state.days[viewing || dateKey()] ||= { eaten: {} });
  const options = (map, selected) => Object.entries(map)
    .map(([id, o]) => `<option value="${id}" ${id === selected ? 'selected' : ''}>${o.name}</option>`).join('');

  const isDark = () => (state.theme === 'dark'
    || (state.theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches));

  function profileView() {
    const p = state.profile || { sex: '', activity: 'light', goal: 'healthy' };
    const num = (name, label, value, extra = '') =>
      `<label ${extra}>${label}<input name="${name}" type="number" inputmode="decimal" step="any" value="${value ?? ''}"></label>`;
    app.innerHTML = `<h1>הפרטים שלי</h1>
      <form class="card" novalidate>
        <fieldset class="themes"><legend>תצוגה</legend>
          ${Object.entries(THEMES).map(([id, [icon, label]]) => `<button type="button" data-theme-choice="${id}"
            aria-pressed="${(state.theme || 'auto') === id}"><span aria-hidden="true">${icon}</span>${label}</button>`).join('')}</fieldset>
        <label>שם<input name="name" value="${esc(p.name || '')}" autocomplete="given-name"></label>
        <label>מין<select name="sex"><option value="">בחירה…</option>
          ${options({ f: { name: 'נקבה' }, m: { name: 'זכר' } }, p.sex)}</select></label>
        ${num('age', 'גיל', p.age)} ${num('height', 'גובה (ס״מ)', p.height)} ${num('weight', 'משקל (ק״ג)', p.weight)}
        <label>פעילות גופנית<select name="activity">${options(Calc.ACTIVITY, p.activity)}</select></label>
        <label>המטרה שלי<select name="goal"></select></label>
        ${num('targetWeight', 'משקל מטרה (ק״ג)', p.targetWeight, 'data-target')}
        <label class="check"><input type="checkbox" name="medical" ${p.medical ? 'checked' : ''}>הריון, הנקה או מצב רפואי שמשפיע על התזונה</label>
        <label class="check"><input type="checkbox" name="hasManual" ${p.manualKcal ? 'checked' : ''}>רופא או דיאטנית קבעו לי יעד קלורי</label>
        ${num('manualKcal', 'היעד שנקבע (קלוריות ליום)', p.manualKcal, 'data-manual')}
        ${window.PHOTO_URL ? `<label for="familyCode">קוד משפחתי לצילום אוכל (לא חובה)</label>
        <div class="secret"><input id="familyCode" name="familyCode" type="password" value="${esc(state.familyCode || '')}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">
          <button type="button" class="ghost" data-reveal aria-pressed="false">הצגה</button></div>` : ''}
        <p class="warn" role="alert"></p>
        <div class="actions"><button>שמירה</button>
          ${state.profile ? '<button type="button" class="ghost" data-cancel>ביטול</button>' : ''}</div>
      </form>
      <p class="muted">החישוב הוא הערכה ואינו ייעוץ רפואי. הנתונים נשמרים בטלפון הזה בלבד.</p>`;
    const form = app.querySelector('form');
    const el = form.elements;
    const sync = () => {
      const teen = Number(el.age.value) > 0 && Number(el.age.value) < 18;
      const goals = Object.fromEntries(Object.entries(Calc.GOALS).filter(([, g]) => !(teen && g.adultOnly)));
      const chosen = el.goal.value || p.goal;
      el.goal.innerHTML = options(goals, goals[chosen] ? chosen : 'healthy');
      form.querySelector('[data-target]').hidden = el.goal.value !== 'lose';
      form.querySelector('[data-manual]').hidden = !el.hasManual.checked;
    };
    form.addEventListener('input', sync);
    const choices = form.querySelectorAll('[data-theme-choice]');
    choices.forEach((button) => {
      button.onclick = () => {
        state.theme = button.dataset.themeChoice; save(); applyTheme();
        choices.forEach((b) => b.setAttribute('aria-pressed', b === button));
      };
    });
    const reveal = form.querySelector('[data-reveal]');
    if (reveal) reveal.onclick = () => {
      const show = el.familyCode.type === 'password';
      el.familyCode.type = show ? 'text' : 'password';
      reveal.textContent = show ? 'הסתרה' : 'הצגה';
      reveal.setAttribute('aria-pressed', show);
    };
    sync();
    form.onsubmit = (e) => {
      e.preventDefault();
      const n = (x) => (x.value === '' ? undefined : Number(x.value));
      const next = {
        name: el.name.value.trim(), sex: el.sex.value, age: n(el.age), height: n(el.height), weight: n(el.weight),
        activity: el.activity.value, goal: el.goal.value, medical: el.medical.checked,
        targetWeight: el.goal.value === 'lose' ? n(el.targetWeight) : undefined,
        manualKcal: el.hasManual.checked ? n(el.manualKcal) : undefined,
      };
      const result = Calc.plan(next);
      if (result.error) { form.querySelector('.warn').textContent = result.error; return; }
      if (el.familyCode) state.familyCode = el.familyCode.value.trim();
      if (next.weight !== state.profile?.weight) (state.weights ||= {})[dateKey()] = next.weight;
      state.profile = next; save(); dayView();
    };
    const cancel = form.querySelector('[data-cancel]');
    if (cancel) cancel.onclick = dayView;
  }

  function dayView() {
    const plan = state.profile && Calc.plan(state.profile);
    if (!plan || plan.error) return profileView();
    const past = !!viewing;
    const day = currentDay();
    // A past day keeps the target it was logged against.
    if (!past || day.target === undefined) { day.target = plan.kcal; day.tdee = plan.tdee; }
    save();
    const target = day.target;
    const total = Object.values(day.eaten).reduce((a, b) => a + b, 0);
    const left = target - total;
    // Entries without a saved protein value are estimated from their calories.
    const proteinOf = (slot) => day.eaten[slot.id] === undefined ? 0
      : day.protein?.[slot.id] ?? estimateProtein(slot, day.eaten[slot.id]);
    const protein = plan.slots.reduce((a, s) => a + proteinOf(s), 0);
    // Teens get neutral wording: no "over the limit" warnings.
    const status = left >= 0 ? `נשארו ${left} קלוריות`
      : plan.teen ? `נאכלו ${past ? 'ביום הזה' : 'היום'} ${total} קלוריות` : `חריגה של ${-left} קלוריות`;
    const open = openSlot;
    const askWeight = !past && (!plan.teen || state.profile.goal === 'muscle')
      && state.weightSkip !== Calc.mondayKey(new Date()) && Calc.weightDue(state.weights, new Date());
    const date = new Date(past ? `${viewing}T12:00:00` : Date.now()).toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'long' });
    const header = past
      ? `<header><div><p>עריכת יום קודם</p><h1>${date}</h1></div><button class="ghost" data-back>חזרה</button></header>`
      : `<header><div><p>${date}</p>
          <h1>${state.profile.name ? `היום של ${esc(state.profile.name)}` : 'היום שלי'}</h1></div>
        <div class="nav"><button class="ghost theme-toggle" data-theme-toggle
          aria-label="${isDark() ? 'מעבר לתצוגה בהירה' : 'מעבר לתצוגה כהה'}">${isDark() ? '☀️' : '🌙'}</button><button class="ghost" data-summary>סיכום</button><button class="ghost" data-edit>פרטים</button></div></header>`;
    app.innerHTML = `${header}
      <section class="card summary">
        <div class="ring" style="--p:${Math.min(100, (total / target) * 100)}" role="img" aria-label="${total} מתוך ${target} קלוריות">
          <div><div class="big">${total}</div><span class="muted">מתוך ${target} קל׳</span></div></div>
        <p><b>${status}</b></p>
        <div class="row protein"><b>חלבון</b><span>${protein} מתוך ${plan.protein} ג׳</span></div>
        <div class="bar"><i style="width:${Math.min(100, (protein / plan.protein) * 100)}%"></i></div>
        <div class="muted">יעד יומי: פחמימות ${plan.carbs} ג׳ · שומן ${plan.fat} ג׳</div>
        ${plan.weeks && !past ? `<div class="muted">למשקל המטרה: כ־${plan.weeks} שבועות (הערכה)</div>` : ''}
        ${plan.notes.map((t) => `<p class="warn">${t}</p>`).join('')}
      </section>
      ${askWeight ? `<section class="card weigh"><h2>⚖️ שקילה שבועית</h2>
        <p class="muted">עדיף בבוקר, לפני האוכל.</p>${weightForm()}
        <button class="ghost skip" data-skip>לא השבוע</button></section>` : ''}
      <button class="ghost workout" data-workout aria-pressed="${!!day.workout}">${day.workout ? '✓' : '🏋️'} ${past ? 'התאמנתי ביום הזה' : 'התאמנתי היום'}</button>
      <h3>${past ? 'הארוחות של אותו יום' : 'הארוחות של היום'}</h3>
      ${plan.slots.map((s) => {
        const ate = day.eaten[s.id];
        const skipped = !!day.skipped?.[s.id];
        const done = ate !== undefined && !skipped;
        return `<section class="card meal ${done ? 'done' : ''} ${skipped ? 'skipped' : ''} ${open === s.id ? 'open' : ''}" data-slot="${s.id}">
          <div class="head">
            <button class="title" data-toggle aria-expanded="${open === s.id}"><b>${s.name}</b>
              <span>${skipped ? 'דולגה' : done ? `${ate} קל׳ · ${proteinOf(s)} ג׳ חלבון` : `${plan.teen ? 'כ־' : 'עד '}${s.kcal} קל׳ · ${s.protein} ג׳ חלבון`}</span></button>
            <button class="round" data-eat aria-label="${done ? 'עריכת' : 'סימון'} ${s.name}">${done ? '✓' : skipped ? '–' : '+'}</button>
          </div>
          <div ${open === s.id ? '' : 'hidden'}>
            <p class="muted">הקצאה: חלבון ${s.protein} ג׳ · פחמימות ${s.carbs} ג׳ · שומן ${s.fat} ג׳</p>
            <div class="actions"><button data-eat>${done ? 'עריכה' : 'אכלתי'}</button>
              ${past ? '' : '<button class="ghost" data-idea>רעיון לארוחה</button>'}
              ${done ? '' : `<button class="ghost" ${skipped ? 'data-unskip>ביטול הדילוג' : 'data-skip-meal>דילגתי'}</button>`}</div>
            ${skipped && plan.teen && state.profile.goal === 'muscle' ? '<p class="muted">דילוג על ארוחה מקשה על בניית שריר. אם אפשר, השלימו בארוחה הבאה.</p>' : ''}
          </div></section>`;
      }).join('')}`;
    if (past) app.querySelector('[data-back]').onclick = () => { viewing = null; openSlot = undefined; summaryView(viewingWeek); };
    else {
      app.querySelector('[data-edit]').onclick = profileView;
    bindWeight(dayView);
    const skip = app.querySelector('[data-skip]');
    if (skip) skip.onclick = () => { state.weightSkip = Calc.mondayKey(new Date()); save(); dayView(); };
      app.querySelector('[data-summary]').onclick = () => summaryView(0);
      app.querySelector('[data-theme-toggle]').onclick = () => {
        state.theme = isDark() ? 'light' : 'dark'; save(); applyTheme(); dayView();
      };
    }
    app.querySelector('[data-workout]').onclick = () => { day.workout = !day.workout; save(); dayView(); };
    for (const card of app.querySelectorAll('[data-slot]')) {
      const slot = plan.slots.find((s) => s.id === card.dataset.slot);
      card.querySelectorAll('[data-eat]').forEach((button) => { button.onclick = () => eatDialog(slot); });
      const idea = card.querySelector('[data-idea]');
      if (idea) idea.onclick = () => ideaDialog(slot, Math.floor(Math.random() * 100));
      const skipMeal = card.querySelector('[data-skip-meal]');
      if (skipMeal) skipMeal.onclick = () => {
        day.eaten[slot.id] = 0; (day.protein ||= {})[slot.id] = 0; (day.skipped ||= {})[slot.id] = true;
        delete day.text?.[slot.id]; openSlot = undefined; save(); dayView();
      };
      const unskip = card.querySelector('[data-unskip]');
      if (unskip) unskip.onclick = () => { clearMeal(day, slot.id); save(); dayView(); };
      card.querySelector('[data-toggle]').onclick = () => { openSlot = open === slot.id ? '' : slot.id; dayView(); };
    }
  }

  function clearMeal(day, id) {
    delete day.eaten[id]; delete day.protein?.[id]; delete day.text?.[id]; delete day.skipped?.[id];
  }

  const STATUS = {
    deficit: '↓ בגירעון', target: '✓ ביעד', over: '↑ חריגה', partial: 'רישום חלקי', none: 'אין רישום',
  };

  const weightForm = () => `<div class="weight-form"><input data-weight type="text" inputmode="decimal" aria-label="משקל בקילוגרמים"
      placeholder="משקל בק״ג" value="${esc(state.weights?.[dateKey()] ?? '')}"><button data-weight-save>שמירה</button></div>
    <p class="warn" data-weight-error role="alert"></p>`;

  function bindWeight(done) {
    const button = app.querySelector('[data-weight-save]');
    if (!button) return;
    button.onclick = () => {
      const kg = Number(app.querySelector('[data-weight]').value.replace(',', '.'));
      const result = Calc.updateWeight(state.profile, kg);
      const message = app.querySelector('[data-weight-error]');
      if (!(kg >= 30 && kg <= 300)) { message.textContent = 'יש להזין משקל בין 30 ל־300 ק״ג'; return; }
      (state.weights ||= {})[dateKey()] = Math.round(kg * 10) / 10;
      state.profile = result.profile;
      save();
      if (result.reached) alert('הגעת למשקל המטרה! המטרה עודכנה ל"שמירה על המשקל".');
      else if (result.error) alert(`המשקל נשמר, אבל היעד לא עודכן: ${result.error}`);
      done();
    };
  }

  function weightChart(target) {
    const all = Object.entries(state.weights || {}).sort().slice(-26);
    if (!all.length) return '<p class="muted">עוד אין שקילות.</p>';
    const time = (k) => new Date(`${k}T12:00:00`).getTime();
    const values = all.map(([, v]) => v).concat(target ? [target] : []);
    const low = Math.min(...values) - 1, high = Math.max(...values) + 1;
    const start = time(all[0][0]), span = time(all[all.length - 1][0]) - start;
    const x = (k) => (span ? 36 + ((time(k) - start) / span) * 270 : 171);
    const y = (v) => 12 + ((high - v) / (high - low)) * 120;
    const short = (k) => k.slice(5).split('-').reverse().map(Number).join('.');
    const change = Math.round((all[all.length - 1][1] - all[0][1]) * 10) / 10;
    return `<p><b>${all[all.length - 1][1]} ק״ג</b>${all.length > 1 ? ` <span class="muted">· ${change > 0 ? 'עלייה של' : change < 0 ? 'ירידה של' : 'ללא שינוי'} ${change ? `${Math.abs(change)} ק״ג` : ''} מאז ${short(all[0][0])}</span>` : ''}</p>
      <svg class="chart" viewBox="0 0 320 160" direction="ltr" role="img" aria-label="גרף משקל">
        ${[high - 1, low + 1].filter((v, i, a) => a.indexOf(v) === i).map((v) => `<text x="0" y="${y(v) + 4}">${Math.round(v * 10) / 10}</text>`).join('')}
        ${target ? `<line class="goal" x1="36" x2="306" y1="${y(target)}" y2="${y(target)}"/><text x="306" y="${y(target) - 4}" text-anchor="end">יעד ${target}</text>` : ''}
        <polyline points="${all.map(([k, v]) => `${x(k)},${y(v)}`).join(' ')}"/>
        ${all.map(([k, v]) => `<circle cx="${x(k)}" cy="${y(v)}" r="4"/>`).join('')}
        <text x="${x(all[0][0])}" y="154" text-anchor="middle">${short(all[0][0])}</text>
        ${all.length > 1 ? `<text x="306" y="154" text-anchor="end">${short(all[all.length - 1][0])}</text>` : ''}
      </svg>
      <p class="muted">המשקל משתנה מיום ליום. חשוב הכיוון לאורך כמה שבועות.</p>`;
  }

  const workoutCount = (n) => (n === 1 ? 'אימון אחד בשבוע הזה' : `${n} אימונים בשבוע הזה`);

  function summaryView(offset, keepScroll) {
    const plan = Calc.plan(state.profile);
    const date = new Date();
    date.setDate(date.getDate() + offset * 7);
    const w = Calc.week(state.days, date, plan);
    const short = (d) => `${d.getDate()}.${d.getMonth() + 1}`;
    const count = (n, label, type) => `<div class="${type}"><b>${n}</b>${label}</div>`;
    const building = plan.teen && state.profile.goal === 'muscle';
    app.innerHTML = `<header><div><p>${short(w.days[0].date)}–${short(w.days[6].date)}</p><h1>סיכום שבועי</h1></div>
        <button class="ghost" data-back>חזרה</button></header>
      <div class="actions weeks"><button class="ghost" data-prev>שבוע קודם</button>
        <button class="ghost" data-nextweek ${offset === 0 ? 'disabled' : ''}>שבוע הבא</button></div>
      ${plan.teen ? '' : `<section class="counts">${count(w.deficit, 'בגירעון', 'deficit')}${count(w.target, 'ביעד', 'target')}${count(w.over, 'חריגות', 'over')}</section>`}
      ${building ? `<section class="counts single">${count(w.days.filter((d) => d.reached).length, 'ימים שהגעת ליעד', 'deficit')}</section>` : ''}
      <section class="card">
        <p><b>🏋️ ${workoutCount(w.days.filter((d) => state.days[d.key]?.workout).length)}</b></p>
        <p class="muted">לחיצה על יום פותחת אותו לעריכה.</p>
        <p>${w.full} מתוך 7 ימים עם רישום מלא${w.average === null ? '' : ` · ממוצע ${w.average} קל׳`}</p>
        ${w.days.map((d) => {
          const reached = building && d.reached;
          const status = reached || (plan.teen && ['deficit', 'target', 'over'].includes(d.status)) ? 'target' : d.status;
          const trained = !!state.days[d.key]?.workout;
          const name = d.date.toLocaleDateString('he-IL', { weekday: 'long' });
          return `<div class="row day"><button class="train" data-train="${d.key}" aria-pressed="${trained}"
              aria-label="אימון ב${name}" ${d.key > Calc.dayKey(new Date()) ? 'disabled' : ''}>🏋️</button><button class="open-day" data-open="${d.key}"
              ${d.key > Calc.dayKey(new Date()) ? 'disabled' : ''}>${name} ${short(d.date)}${d.key > Calc.dayKey(new Date()) ? '' : ' ✎'}${d.skipped ? '<small class="muted">דולגה ארוחה</small>' : ''}</button>
            <span class="muted">${d.total ? `${d.total} קל׳` : ''}</span>
            <span class="tag ${status}">${reached ? '✓ הגעת ליעד' : plan.teen && status === 'target' ? '✓ נרשם' : STATUS[status]}</span></div>`;
        }).join('')}
      </section>
      <section class="card"><h2>⚖️ משקל</h2>
        ${weightChart(state.profile.goal === 'lose' ? state.profile.targetWeight : null)}
        ${weightForm()}</section>
      <p class="muted">יום נספר רק כשסומנו בוקר, צהריים וערב. אם דילגתם על ארוחה, סמנו "דילגתי".${plan.teen ? '' : ' "בגירעון" הוא פחות ממה שהגוף צורך לפי ההערכה, בלי לעבור את היעד.'}</p>`;
    app.querySelector('[data-back]').onclick = dayView;
    bindWeight(() => summaryView(offset, true));
    app.querySelectorAll('[data-open]').forEach((button) => {
      button.onclick = () => {
        viewing = button.dataset.open === dateKey() ? null : button.dataset.open;
        viewingWeek = offset; openSlot = undefined; dayView(); scrollTo(0, 0);
      };
    });
    app.querySelectorAll('[data-train]').forEach((button) => {
      button.onclick = () => {
        const d = (state.days[button.dataset.train] ||= { eaten: {} });
        d.workout = !d.workout; save(); summaryView(offset, true);
      };
    });
    app.querySelector('[data-prev]').onclick = () => summaryView(offset - 1);
    app.querySelector('[data-nextweek]').onclick = () => summaryView(offset + 1);
    if (!keepScroll) scrollTo(0, 0);
  }

  const estimateProtein = (slot, kcal) => Math.round((slot.protein * kcal) / slot.kcal) || 0;

  function eatDialog(slot) {
    const day = currentDay();
    const skipped = !!day.skipped?.[slot.id];
    const logged = skipped ? undefined : day.eaten[slot.id];
    dialog.innerHTML = `<h2>${slot.name}</h2>
      <label>מה אכלת? (לא חובה)<textarea rows="2" placeholder="למשל: 2 ביצים, פרוסת לחם וסלט">${esc(day.text?.[slot.id] || '')}</textarea></label>
      ${window.PHOTO_URL ? `<label class="camera">📷 צילום הארוחה<input data-photo type="file" accept="image/*"></label>` : ''}
      <div data-found class="muted" aria-live="polite"></div>
      <div class="pair"><label>קלוריות<input class="number" type="text" inputmode="numeric" value="${logged ?? slot.kcal}"></label>
      <label>חלבון (גרם)<input data-protein class="number" type="text" inputmode="numeric"
        value="${(skipped ? undefined : day.protein?.[slot.id]) ?? estimateProtein(slot, logged ?? slot.kcal)}"></label></div>
      <p class="warn" role="alert"></p>
      <div class="actions"><button data-ok>שמירה</button><button class="ghost" data-close>ביטול</button></div>
      ${logged !== undefined ? '<div class="actions"><button class="ghost" data-undo>ביטול הסימון</button></div>' : ''}`;
    const done = () => { save(); dialog.close(); openSlot = undefined; dayView(); };
    const [kcalInput, proteinInput] = dialog.querySelectorAll('input.number');
    // Protein follows the calories until the user types their own value.
    let ownProtein = !skipped && day.protein?.[slot.id] !== undefined
      && day.protein[slot.id] !== estimateProtein(slot, logged);
    proteinInput.oninput = () => { ownProtein = true; };
    kcalInput.oninput = () => { if (!ownProtein) proteinInput.value = estimateProtein(slot, Number(kcalInput.value)); };
    const textInput = dialog.querySelector('textarea');
    const found = dialog.querySelector('[data-found]');
    const describe = () => {
      const r = Foods.estimate(textInput.value);
      found.innerHTML = r.items.map((i) => `<div>${i.name}, ${i.grams} ג׳: ${Math.round(i.kcal)} קל׳, ${Math.round(i.protein)} ג׳ חלבון</div>`).join('')
        + (r.unknown.length ? `<p class="warn">לא זוהה: ${esc(r.unknown.join(' '))}. ${r.items.length ? 'הסכום לא כולל את זה' : 'המספרים למטה הם רק ההקצאה לארוחה'}, אפשר לתקן ידנית.</p>` : '');
      return r;
    };
    textInput.oninput = () => {
      const r = describe();
      ownProtein = r.items.length > 0;
      kcalInput.value = r.items.length ? r.kcal : logged ?? slot.kcal;
      proteinInput.value = r.items.length ? r.protein : estimateProtein(slot, Number(kcalInput.value));
    };
    if (textInput.value) describe();
    let photoNames = '';
    const photoInput = dialog.querySelector('[data-photo]');
    if (photoInput) photoInput.onchange = async () => {
      const file = photoInput.files[0];
      photoInput.value = '';
      if (!file) return;
      if (!state.familyCode) { found.textContent = 'כדי לצלם צריך להזין קוד משפחתי ב"פרטים"'; return; }
      found.textContent = 'מנתח את התמונה…';
      try {
        const r = await Photo.analyze(file, textInput.value.trim(), state.familyCode);
        if (!found.isConnected) return; // the sheet was closed or reopened meanwhile
        if (!r.items.length) { found.textContent = 'לא זיהיתי אוכל בתמונה'; return; }
        found.innerHTML = r.items.map((i) => `<div>${esc(i.name)}, ${Math.round(i.grams)} ג׳: ${Math.round(i.kcal)} קל׳, ${Math.round(i.protein)} ג׳ חלבון</div>`).join('')
          + '<p class="warn">הערכה מתמונה. בדקו ותקנו לפני השמירה.</p>';
        kcalInput.value = r.kcal;
        proteinInput.value = r.protein;
        ownProtein = true;
        photoNames = r.items.map((i) => i.name).join(', ');
      } catch (error) {
        if (found.isConnected) found.textContent = error.name === 'Error' ? error.message : 'אין חיבור לשרת הצילום. נסו שוב';
      }
    };
    // Touching a number selects all of it, so typing replaces it.
    for (const input of [kcalInput, proteinInput]) {
      input.onfocus = () => setTimeout(() => input.select(), 50);
    }
    dialog.querySelector('[data-ok]').onclick = () => {
      const raw = kcalInput.value;
      const v = Math.round(Number(raw));
      if (raw === '' || !(v >= 0 && v <= 5000)) { dialog.querySelector('.warn').textContent = 'יש להזין מספר בין 0 ל־5000'; return; }
      const g = Math.round(Number(proteinInput.value));
      if (proteinInput.value === '' || !(g >= 0 && g <= 400)) { dialog.querySelector('.warn').textContent = 'חלבון צריך להיות בין 0 ל־400 גרם'; return; }
      delete day.skipped?.[slot.id];
      day.eaten[slot.id] = v; (day.protein ||= {})[slot.id] = g;
      (day.text ||= {})[slot.id] = textInput.value.trim() || photoNames; done();
    };
    dialog.querySelector('[data-close]').onclick = () => dialog.close();
    const undo = dialog.querySelector('[data-undo]');
    if (undo) undo.onclick = () => { clearMeal(day, slot.id); done(); };
    dialog.showModal();
    dialog.focus(); // keep the keyboard closed until a field is touched
  }

  function ideaDialog(slot, index) {
    const m = Meals.idea(slot.id, slot.kcal, index);
    dialog.innerHTML = `<h2>${m.name}</h2>
      <div class="muted">כ־${Math.round(m.kcal)} קלוריות · כ־${Math.round(m.protein)} ג׳ חלבון</div>
      <ul>${m.items.map(([n, g]) => `<li>${n}: ${g} ג׳</li>`).join('')}</ul>
      <div class="actions"><button data-next>רעיון אחר</button><button class="ghost" data-close>סגירה</button></div>`;
    dialog.querySelector('[data-next]').onclick = () => ideaDialog(slot, index + 1);
    dialog.querySelector('[data-close]').onclick = () => dialog.close();
    if (!dialog.open) dialog.showModal();
  }

  // Refresh when the app returns to the foreground, so a new day starts clean.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !dialog.open && app.querySelector('[data-edit]')) dayView();
  });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
  applyTheme();
  dayView();
})();
