/* «مقطع» · the sound train. Words of a sentence, syllables and sounds are wagons; the first one is behind the engine, on the right.
 * Three kinds of question: build (add a wagon for every piece, then let the train go), pick (choose the picture) and say (the child
 * says it, the therapist marks it). The app plays the first question by itself, then the child's own, then the missed ones once more.
 * Words and sounds: data.js. Children, plan and stations: store.js, intervention-goals.js, road.js. Report: report.js. */
(() => {
    'use strict';
    const { words: W, items: ITEMS } = window.TRAIN, P = window.TaffahaProgress, G = window.InterventionGoals, Road = window.TrainRoad, S = window.Sound, I = window.ICON, { ENGINE, HAND, STAR, draw } = window.TRAIN_ART;
    const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], app = $('#app'), tools = $('#tools'), ask = $('#ask'), hand = $('#hand'), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches, wait = ms => new Promise(r => setTimeout(r, still() ? Math.min(ms, 40) : ms)), shuffle = a => { a = [...a]; for (let i = a.length; i-- > 1;) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const family = () => !!window.SuiteChild?.family, therapist = () => !family() && !!window.InterventionPlan?.isActive(), gender = () => window.SuiteChild?.active?.()?.gender || '', girl = () => gender() === 'female', by = (his, hers) => girl() ? hers : his;
    const NAME = Object.fromEntries(G.STATIONS), ORDER = G.STATIONS.map(s => s[0]), color = s => 'c' + ORDER.indexOf(s) % 6;
    const STEP = {
        sentence: { kind: 'build', ask: 'كم كلمة في الجملة؟', how: 'how-word' }, syllable: { kind: 'build', ask: 'كم مقطعاً في الكلمة؟', how: 'how-syllable' }, split: { kind: 'build', ask: 'كم صوتاً في الكلمة؟', how: 'how-sound', say: 'ما أصوات الكلمة؟' },
        rhyme: { kind: 'pick', ask: 'أي كلمة نهايتها مثلها؟', say: 'كلمة نهايتها مثلها' }, first: { kind: 'pick', ask: 'أي كلمة تبدأ مثلها؟', say: 'ما أول صوت؟' }, last: { kind: 'pick', ask: 'أي كلمة تنتهي بهذا الصوت؟', say: 'ما آخر صوت؟' }, blend: { kind: 'pick', ask: 'ما هي الكلمة؟', say: 'ما هي الكلمة؟' }, change: { kind: 'pick', ask: 'ماذا صارت الكلمة؟' }
    };
    const SAY = { rhyme: 'say-rhyme', first: 'say-first', last: 'say-last', split: 'say-sounds', blend: 'ask-blend' };

    // ---- Sound: a new screen or a new tap stops what was playing (every step checks that it is still its turn) ----
    let turn = 0, idle = 0; const STOP = Symbol('stop'), src = id => 'assets/snd/' + (/\.\w+$/.test(id) ? id : id + '.m4a'), live = r => { if (r !== turn) throw STOP; }, rest = async (ms, r) => { await wait(ms); live(r); };
    const say = async (r, ...list) => { await S.play(...list.filter(Boolean).map(src)); live(r); };
    const flow = fn => { const r = ++turn; S.hush(); clearTimeout(idle); $$('.wagon.on,.pic.on,.pick.on', app).forEach(x => x.classList.remove('on')); return Promise.resolve(fn(r)).catch(e => { if (e !== STOP) throw e; }); };
    const lit = async (r, el, id) => { el?.classList.add('on'); await S.play(id && src(id)); el?.classList.remove('on'); live(r); };
    let lastPhrase = ''; const phrase = list => { const more = list.filter(x => x !== lastPhrase); return lastPhrase = more[Math.floor(Math.random() * more.length)]; }, own = list => gender() ? list.map(x => `${x}-${girl() ? 'girl' : 'boy'}`) : [];
    const praise = () => phrase(['praise-1', 'praise-4', 'praise-5', 'praise-7', 'praise-8', ...own(['praise-2', 'praise-6', 'praise-10'])]), retry = () => gender() ? phrase(own(['retry-2', 'retry-5']).concat('retry-4')) : 'retry-4';

    // ---- Pieces of a screen ----
    const text = id => W[id][0], voice = id => W[id][1], picture = id => `assets/img/${id}.webp`, bar = (title, end = '', back = 'home') => `<header class="bar"><button class="round" data-go="${back}" aria-label="${back === 'home' ? 'الرئيسية' : 'رجوع'}" title="${back === 'home' ? 'الرئيسية' : 'رجوع'}">${I(back === 'home' ? 'home' : 'next')}</button><h1>${title}</h1>${end || '<span class="gap"></span>'}</header>`;
    const wagon = (i, inner = '', c = '') => `<div class="wagon ${/\bc\d/.test(c) ? '' : 'c' + i % 6} ${c}"><span class="link"></span>${inner}</div>`, train = (inner, c = '') => `<div class="line"><div class="train ${c}"><div class="engine">${ENGINE}</div>${inner}</div></div>`;
    const card = (id, t, c = '') => `<button class="pic ${c}" data-hear aria-label="استمع: ${t}"><img src="${picture(id)}" alt="" draggable="false"><span class="ear">${I('sound')}</span></button>`, label = t => `<b>${t}</b>`;
    const main = x => x.a || (Array.isArray(x.w) ? x.img : x.w) || x.b, nameOf = x => Array.isArray(x.w) ? x.t : text(main(x)), whole = x => x.snd || voice(main(x)), parts = x => Array.isArray(x.w) ? x.w : x.parts; // a part: [text, recording, picture]
    const itemOf = k => { const [s, p] = k.split('-'); return (ITEMS[`${s}-${p}`] || []).find(x => x.k === k); };

    // ---- Pages ----
    let view = 'home', R = null;
    function go(next, more) {
        if (['tools', 'report'].includes(next) && !therapist() || ['tests', 'test', 'result'].includes(next) && family()) next = 'home';
        turn++; S.hush(); clearTimeout(idle); hand.hidden = true; if (ask.open) ask.close(); view = next; document.body.dataset.view = next; if (location.hash.slice(1) !== next) history.replaceState(null, '', '#' + next);
        tools.hidden = next !== 'tools'; app.hidden = next === 'tools'; if (next === 'tools') { app.replaceChildren(); paintTools(); } else (PAGES[next] || PAGES.home)(more); scrollTo(0, 0);
    }
    const PAGES = {
        home() {
            const list = Road.stations(), now = Road.now(), on = therapist(), kin = family(), kid = P.active(); R = null;
            const tab = (attr, icon, name, more = '') => `<button ${attr} ${more}>${I(icon)}<span>${name}</span></button>`;
            app.innerHTML = `<div class="page home"><header class="bar"><div class="brand"><img src="assets/icons/logo.webp" alt="" width="48" height="48">مقطع</div><p class="contact" dir="ltr"><span dir="rtl">اختصاصي الكلام واللغة أحمد غانم</span><a href="https://wa.me/963988451245" target="_blank" rel="noopener" aria-label="WhatsApp +963 988 451 245" title="WhatsApp">${I('chat')}</a><a href="https://ahmadghanem-slp.pages.dev" target="_blank" rel="noopener" aria-label="ahmadghanem-slp.pages.dev" title="ahmadghanem-slp.pages.dev">${I('globe')}</a></p>${kin ? '' : `<button class="round" data-family-hide data-lock aria-pressed="${on}" aria-label="المعالج" title="المعالج">${I(on ? 'open' : 'lock')}</button>`}</header>
                <main><div class="hello"><h1>قطار الأصوات</h1><p>${kid ? `<bdi>${esc(kid.name)}</bdi>` : 'في كل محطة لعبة جديدة'}</p><div id="note-home"></div></div>
                <div class="rail" id="rail"><svg class="track" aria-hidden="true"></svg>${list.map((s, i) => `<button class="stop c${i % 6}${s.now ? ' now' : ''}${s.goals.length || on || !kid ? '' : ' later'}" data-station="${s.id}" ${kin && !s.open ? 'disabled' : ''} aria-label="${i + 1}: ${s.name}${s.star ? ' · نجمة' : s.now ? ' · تدريب اليوم' : ''}"><span class="disc">${draw(s.id)}<span class="num">${i + 1}</span>${s.star ? `<span class="star">${STAR}</span>` : ''}</span><b>${s.name}</b>${s.goals.length > 1 ? `<span class="pips" aria-hidden="true">${s.goals.map(g => `<i class="${g.star ? 'got' : ''}"></i>`).join('')}</span>` : ''}</button>`).join('')}<div class="here" aria-hidden="true">${ENGINE}</div></div></main>
                <nav class="foot" aria-label="أقسام التطبيق">${tab('aria-current="page"', 'home', 'الرئيسية')}${tab('data-today', 'today', now?.today ? 'تدرّبنا اليوم' : 'تدريب اليوم', now?.today ? 'class="ok"' : '')}${kin ? '' : tab('data-family-hide data-go="tests"', 'test', 'اختبار')}${on ? tab('data-family-hide data-accounts', 'child', 'الطفل') : ''}${kin ? '' : tab('data-family-hide data-tools', on ? 'open' : 'lock', 'المعالج', `aria-pressed="${on}"`)}</nav></div>`;
            lay(); window.HomeMessage?.mount($('#note-home')); if ($('#note-home').children.length) lay();
        },
        play() { if (R) paint(); else go('home'); },
        end() {
            const { all, had } = R, star = R.goal && !had && Road.goals().some(g => g.id === R.goal && g.star), next = star && Road.now(), cargo = e => picture(main(e.x)), got = all.filter(e => R.got.has(e.x.k)).length; S.win();
            app.innerHTML = `<div class="page ${color(all[0].s)}"><header class="bar"><button class="round" data-go="home" aria-label="الرئيسية" title="الرئيسية">${I('home')}</button></header><main class="end">${star ? `<span class="new-star" aria-hidden="true">${STAR}</span>` : ''}<h1>${star ? 'نجمة جديدة!' : by('أحسنت!', 'أحسنتِ!')}</h1><div class="stars" role="img" aria-label="${got} من ${all.length}">${all.map((e, i) => `<i class="${i < got ? 'got' : ''}" style="animation-delay:${.9 + i * .15}s">${STAR}</i>`).join('')}</div>${train(all.map((e, i) => wagon(i, `<img src="${cargo(e)}" alt="">`)).join(''), 'many')}<div class="keys"><button class="round" data-again aria-label="مرة أخرى" title="مرة أخرى">${I('again')}</button>${next && !next.star ? '<button class="main" data-today>المحطة التالية</button>' : '<button class="main" data-go="home">إلى القطار</button>'}</div></main></div>`;
            flow(async r => { await rest(900, r); await say(r, 'station'); });
        },
        tests() { // a test never starts on everything by itself: one station, or all of them on purpose
            app.innerHTML = `<div class="page">${bar('اختبار')}<main class="wide"><p class="lead">أي محطة نختبر؟</p><div class="cats">${ORDER.map((s, i) => `<button class="cat c${i % 6}" data-test="${s}"><span class="mark">${draw(s)}</span><b>${NAME[s]}</b></button>`).join('')}</div></main><div class="dock"><button class="quiet" data-test="all">كل المحطات</button></div></div>`;
        },
        test() { if (R?.test) paint(); else go('tests'); },
        result() {
            const list = R?.test ? R.session.records : []; if (!list.length) { go('home'); return; } S.win(); setTimeout(() => view === 'result' && flow(r => say(r, girl() ? 'done-1-girl' : gender() ? 'done-1-boy' : 'done-2')), 600);
            if (!therapist()) { app.innerHTML = `<div class="page c1"><main class="end"><h1>${by('أحسنت!', 'أحسنتِ!')}</h1>${train(R.all.slice(0, 5).map((e, i) => wagon(i, `<img src="${picture(main(e.x))}" alt="">`)).join(''), 'many')}<button class="main" data-go="home">إلى القطار</button></main></div>`; return; }
            const rows = ORDER.map(s => [s, list.filter(r => r.s === s)]).filter(x => x[1].length), missed = list.filter(r => !r.ok).map(r => r.k);
            app.innerHTML = `<div class="page">${bar('نتيجة الاختبار')}<main class="wide"><section class="card"><div class="rows-result">${rows.map(([s, l]) => { const ok = l.filter(r => r.ok).length; return `<div class="${color(s)}"><span class="mark">${draw(s)}</span><b>${NAME[s]}</b><span class="cells" aria-hidden="true">${l.map(r => `<i class="${r.ok ? 'got' : ''}"></i>`).join('')}</span><strong dir="ltr">${ok} / ${l.length}</strong></div>`; }).join('')}</div></section></main><div class="dock">${missed.length ? `<button class="main" data-train="${missed.join()}">تدريب على هذه الأسئلة</button>` : ''}<button class="quiet" data-go="report">التقرير</button></div></div>`;
        },
        report() { app.innerHTML = `<div class="page">${bar('تقرير الطفل', `<button class="round" data-pdf aria-label="تنزيل التقرير PDF" title="تنزيل التقرير PDF">${I('pdf')}</button>`, 'tools')}<main class="wide" id="report"></main></div>`; window.TrainReport.render($('#report'), { girl: girl(), label: r => { const x = itemOf(r.k); return x ? nameOf(x) : r.name || ''; }, picture: r => { const x = itemOf(r.k); return x ? picture(main(x)) : ''; } }); }
    };
    function lay() { // the railway: rows of 4 (tablet) or 2 (phone), turning at the ends, the first station on the right
        const box = $('#rail'); if (!box) return; const w = box.clientWidth, h = box.clientHeight, per = w > 640 ? 4 : 2, rows = 8 / per, stops = $$('.stop', box);
        const at = stops.map((_, i) => { const row = Math.floor(i / per), k = i % per, c = row % 2 ? per - 1 - k : k; return [w * (1 - (c + .5) / per), h * (row + .5) / rows - 14]; }); stops.forEach((b, i) => { b.style.left = at[i][0] + 'px'; b.style.top = at[i][1] + 'px'; });
        // The engine waits on the rails just before today's station and looks the way it goes.
        const k = stops.findIndex(b => b.matches('.now')), e = $('.here', box); e.hidden = k < 0;
        if (k >= 0) { const [x, y] = at[k], row = Math.floor(k / per), side = row % 2 ? -1 : 1, near = k % per > 0; e.style.left = Math.max(26, Math.min(w - 26, near ? (x + at[k - 1][0]) / 2 : x + side * (per === 4 ? w * .115 : w * .22))) + 'px'; e.style.top = y + 'px'; e.style.transform = row % 2 ? '' : 'scaleX(-1)'; }
        let d = `M${Math.min(w + 40, at[0][0] + 260)} ${at[0][1]}L${at[0]}`; for (let i = 1; i < 8; i++) { const [x, y] = at[i], [a, b] = at[i - 1]; if (Math.abs(y - b) < 2) d += `L${x} ${y}`; else { const q = (x < w / 2 ? -1 : 1) * Math.min(per === 4 ? 128 : 84, w * .24); d += `C${x + q} ${b} ${x + q} ${y} ${x} ${y}`; } } d += `L${at[7][0] + (rows % 2 ? -1 : 1) * 200} ${at[7][1]}`;
        $('.track', box).setAttribute('viewBox', `0 0 ${w} ${h}`); $('.track', box).innerHTML = `<g fill="none"><path d="${d}" stroke="#d3e0ea" stroke-width="30" stroke-dasharray="8 12"/><path d="${d}" stroke="#9db6c8" stroke-width="18"/><path d="${d}" stroke="#f4f8fb" stroke-width="9"/></g>`;
    }

    // ---- A round. An entry: { x: the item, s: station, p: part } ----
    const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`, entry = x => { const [s, p] = x.k.split('-'); return { x, s, p: Number(p) }; };
    const session = (mode, more = {}) => ({ id: uid(), date: new Date().toISOString(), mode, level: P.level(), by: family() ? 'parents' : 'therapist', ...more, records: [] }), keep = () => { if (R?.session.records.length && P.active()) { P.saveSession(R.session); window.PlanAuto?.run(); } };
    function begin(goal, keys) { // one goal of a station, or the questions of the report that need more work
        const { items, choices } = P.plan(), list = keys ? keys.map(itemOf).filter(Boolean).slice(0, 8) : Road.pick(goal, items), now = Road.now(), sample = keys ? null : Road.example(goal, list); if (!list.length) return;
        const all = list.map(entry); R = { goal: goal || '', keys, all, list: all, at: 0, sample: sample && entry(sample), n: choices, missed: [], got: new Set(), had: !!Road.goals().find(g => g.id === goal)?.star, session: session(goal && now?.id === goal ? 'road' : 'practice', goal ? { goal } : {}) }; go('play');
    }
    function beginTest(station) { // three questions of each part of one station, or one of each part of all stations; no help, no right or wrong
        const from = station === 'all' ? ORDER : [station], n = station === 'all' ? 1 : 3, all = from.flatMap(s => [1, 2, 3].flatMap(p => shuffle(ITEMS[`${s}-${p}`]).slice(0, n))).map(entry); R = { all, list: all, at: 0, n: 3, test: true, missed: [], got: new Set(), session: session('test', { station }) }; go('test');
    }
    const E = () => R.sample || R.list[R.at], kindOf = e => e.p === 4 ? 'say' : STEP[e.s].kind;
    function paint() {
        const e = E(), { x, s } = e, step = STEP[s], kind = kindOf(e), first = R.at === 0 && !R.sample; R.tries = 0; R.busy = false; R.count = 0; R.told = false; hand.hidden = true;
        const dots = R.list.map((q, i) => { const got = !R.repeat && R.got.has(q.x.k); return `<i class="${!R.sample && i === R.at ? 'on' : ''}${R.test ? i < R.at ? ' past' : '' : got ? ' got' : i < R.at ? ' miss' : ''}">${got && !R.test ? STAR : ''}</i>`; }).join('');
        app.innerHTML = `<div class="page play ${color(s)}"><header class="bar"><button class="round" data-go="home" aria-label="الرئيسية" title="الرئيسية">${I('home')}</button><div class="dots${R.list.length > 9 ? ' long' : ''}" role="img" aria-label="${R.at + 1} / ${R.list.length}">${dots}</div>${R.sample ? `<button class="round" data-skip aria-label="دوري الآن" title="دوري الآن">${I('skip')}</button>` : `<button class="round" data-replay aria-label="إعادة السؤال" title="إعادة السؤال">${I('again')}</button>`}</header>
            <main><h1 class="ask">${kind === 'say' ? step.say : step.ask}</h1>${R.test ? '' : R.sample ? '<p class="turn">شاهد</p>' : R.repeat ? '<p class="turn">مرة ثانية</p>' : first && R.showed ? '<p class="turn">دورك</p>' : ''}<div class="work q-${kind}">${VIEW[kind](x, s)}</div></main></div>`;
        warm(); flow(async r => {
            await rest(350, r); const news = R.sample || first || R.test && R.list[R.at - 1]?.s !== s;
            if (R.sample) await say(r, 'st-' + s, 'watch'); else if (R.test && first) await say(r, 'test'); else if (R.repeat && first) await say(r, 'again'); else if (first && R.showed) await say(r, 'turn');
            await cue(e, r, news || R.test); if (news && step.how && kind === 'build') await say(r, step.how); if (R.sample) await show(e, r);
        });
    }
    const warm = () => { const next = R.sample ? R.list[0] : R.list[R.at + 1]; if (next) for (const id of [next.x.img, next.x.a, next.x.b, ...(next.x.no || []), Array.isArray(next.x.w) ? '' : next.x.w]) if (id) new Image().src = picture(id); };
    const picks = x => `<div class="picks n${R.n}">${shuffle([x.b, ...x.no.slice(0, R.n - 1)]).map(id => `<button class="pick" data-pick="${id}" aria-label="${text(id)}"><img src="${picture(id)}" alt="" draggable="false"></button>`).join('')}</div>`;
    const marked = (s, k) => [0, 1, 2].map(i => wagon(i, '', i === k ? color(s) + ' mark' : 'plain')).join(''), cars = (x, c = '') => train(parts(x).map((p, i) => wagon(i, label(p[0]))).join(''), c + (parts(x).length > 3 ? ' many' : '')), unknown = '<div class="pic what">؟</div>';
    const VIEW = {
        build: (x) => `${card(main(x), nameOf(x))}${train('')}<div class="keys"><button class="big" data-add aria-label="زد عربة" title="زد عربة">${I('add')}</button><button class="big start" data-leave aria-label="انطلق" title="انطلق" disabled>${I('play')}</button></div>`,
        pick: (x, s) => s === 'blend' ? `${cars(x, 'apart')}<div class="name"></div>${picks(x)}` : s === 'change' ? `<div class="pair">${card(x.a, text(x.a))}<span class="arrow">${I('next')}</span>${unknown}</div>${cars(x)}${picks(x)}` : `${card(x.a, text(x.a))}${train(marked(s, s === 'first' ? 0 : 2))}<div class="name"></div>${picks(x)}`,
        say: (x, s) => `<div class="pair">${s === 'blend' ? unknown : card(main(x), nameOf(x))}${s === 'rhyme' ? `<span class="arrow">${I('next')}</span>${unknown}` : ''}</div>${s === 'blend' ? cars(x, 'apart') : s === 'split' ? train('') : train(marked(s, s === 'first' ? 0 : 2))}<div class="name"></div><div class="keys" data-marks><button class="big start" data-tell aria-label="اسمع الجواب" title="اسمع الجواب">${I('sound')}</button></div>`
    };
    /** What the app says for a question. full: with the spoken question (first time, test, or the repeat button). */
    async function cue(e, r, full) {
        const { x, s, p } = e, kind = kindOf(e), ws = $$('.wagon', app), line = kind === 'say' ? SAY[s] : s === 'change' ? p === 1 ? 'ask-take' : 'ask-swap' : 'ask-' + s;
        if (s === 'blend') { if (full) await say(r, line); $('.train', app).classList.add('apart'); await rest(200, r); for (let i = 0; i < x.parts.length; i++) { await lit(r, ws[i], x.parts[i][1]); await rest(280, r); } return; }
        await lit(r, $('.pic', app), whole(x));
        if (s === 'change') { await change(x, r); if (full || R.tries) await say(r, line); return; }
        if (kind !== 'build' && kind !== 'say' && s !== 'rhyme') { await rest(200, r); const m = $('.mark', app); if (full) await say(r, s === 'first' ? 'begins' : 'ends'); await lit(r, m, x.s[1]); }
        if (full) { await rest(200, r); await say(r, line); }
    }
    async function change(x, r) { // a wagon leaves; at the later parts another sound takes its place
        const t = $('.train', app); $$('.wagon', t).forEach(w => w.remove()); t.insertAdjacentHTML('beforeend', x.parts.map((p, i) => wagon(i, label(p[0]))).join('')); const ws = $$('.wagon', t), out = ws[x.out]; await rest(200, r);
        if (!x.in) for (let i = 0; i < ws.length; i++) await lit(r, ws[i], x.parts[i][1]); else await lit(r, out, x.parts[x.out][1]);
        out.classList.add('leave'); S.soft(); await rest(680, r); if (!x.in) { out.classList.add('gone'); return; }
        out.outerHTML = wagon(4, label(x.in[0]), 'come new'); S.tap(); await rest(620, r); await lit(r, $('.new', t), x.in[1]);
    }

    // ---- Build: add wagons, then let the train go and count together ----
    function add() {
        const t = $('.train', app); if (R.count >= 6) return; t.insertAdjacentHTML('beforeend', wagon(R.count, '', 'enter').replace('<div', '<button type="button" aria-label="إزالة العربة"').replace(/div>$/, 'button>')); R.count++; t.classList.toggle('many', R.count > 3); S.step(R.count); $('[data-leave]', app).disabled = false;
        clearTimeout(idle); if (!R.sample && !R.test) idle = setTimeout(() => !R?.busy && view === 'play' && flow(r => say(r, 'go')), 7000);
    }
    function takeOff(el) { if (R.busy || !el.closest('.work.q-build')) return; el.remove(); R.count--; const t = $('.train', app); $$('.wagon', t).forEach((w, i) => { w.className = `wagon c${i % 6}`; }); t.classList.toggle('many', R.count > 3); $('[data-leave]', app).disabled = !R.count; S.soft(); }
    async function leave(r) {
        const { x } = E(), p = parts(x), t = $('.train', app); R.busy = true; $$('.big', app).forEach(b => { b.disabled = true; }); const right = R.count === p.length; if (R.test) return mark(right, r, { got: R.count });
        if (!right) R.tries++; const teach = !right && R.tries > 1; if (R.said == null) R.said = R.count; if (teach) while (R.count > p.length) { t.lastElementChild.remove(); R.count--; }
        for (let i = 0; i < Math.max(p.length, R.count); i++) {
            if (i >= $$('.wagon', t).length) t.insertAdjacentHTML('beforeend', wagon(i, '', teach ? 'enter' : 'ghost enter')); t.classList.toggle('many', $$('.wagon', t).length > 3); const w = $$('.wagon', t)[i];
            if (p[i]) { if (right || teach) w.insertAdjacentHTML('beforeend', p[i][2] ? `<img src="${picture(p[i][2])}" alt="${p[i][0]}">` : label(p[i][0])); await lit(r, w, p[i][1]); await rest(160, r); } else { w.classList.add('ghost'); S.soft(); await rest(300, r); }
        }
        if (right || teach) { await rest(150, r); await say(r, `count-${p.length}.mp3`); $('.pic', app).classList.add('on'); t.classList.add('go'); await say(r, whole(x)); $('.pic', app).classList.remove('on'); return finish(right && R.tries === 0, r, { got: R.said }); }
        await say(r, retry()); $$('.wagon', app).forEach(w => w.remove()); R.count = 0; t.classList.remove('many'); R.busy = false; $('[data-add]', app).disabled = false; await cue(E(), r);
    }
    // ---- Pick a picture ----
    async function choose(b, r) {
        const e = E(), { x, s } = e, id = b.dataset.pick, right = id === x.b; R.busy = true; if (R.test) { b.classList.add('picked'); S.tap(); await rest(420, r); return mark(right, r); }
        if (!right) {
            R.tries++; b.classList.add('no'); S.soft(); await say(r, voice(id)); b.classList.add('off'); b.disabled = true;
            if (R.tries < Math.min(2, R.n - 1)) { await say(r, retry()); R.busy = false; return cue(e, r); } b = $(`[data-pick="${x.b}"]`, app); // the right picture is shown
        }
        b.classList.add('yes'); $$('.pick', app).forEach(q => q !== b && q.classList.add('off')); if (right) { S.good(); await rest(250, r); } await reveal(e, r, b); return finish(right && R.tries === 0, r);
    }
    const tail = (t, end) => `<span>${t.slice(0, -end.length)}<em>${end}</em></span>`, head = t => `<span><em>${t[0]}</em>${t.slice(1)}</span>`;
    async function reveal({ x, s }, r, b) { // the answer: the train shows why
        const nm = $('.name', app), t = $('.train', app), what = $('.what', app); if (what && x.b && s !== 'first' && s !== 'last') { what.classList.add('full'); what.innerHTML = `<img src="${picture(x.b)}" alt="${text(x.b)}">`; }
        if (s === 'blend') { t.classList.remove('apart'); t.classList.add('go'); nm.innerHTML = `<span>${text(x.b)}</span>`; await say(r, voice(x.b)); return; }
        if (s === 'change') { if (x.in) await lit(r, $('.new', t), x.in[1]); await say(r, voice(x.b)); return; }
        const m = $('.mark', app); nm.innerHTML = s === 'rhyme' ? tail(text(x.a), x.end) + tail(text(x.b), x.end) : s === 'first' ? head(text(x.a)) + head(text(x.b)) : tail(text(x.a), x.s[0]) + tail(text(x.b), x.s[0]); m.classList.add('on'); await lit(r, $('.pic', app), voice(x.a)); await rest(120, r); b?.classList.add('on'); await say(r, voice(x.b)); b?.classList.remove('on'); m.classList.remove('on');
    }
    // ---- The child says it; then the train tells, and the therapist marks ----
    async function tell(r) {
        const e = E(), { x, s } = e, t = $('.train', app); R.busy = true; $('[data-tell]', app).disabled = true;
        if (s === 'split') { t.classList.toggle('many', x.parts.length > 3); for (let i = 0; i < x.parts.length; i++) { t.insertAdjacentHTML('beforeend', wagon(i, label(x.parts[i][0]), 'enter')); await lit(r, $$('.wagon', t)[i], x.parts[i][1]); await rest(120, r); } t.classList.add('go'); await say(r, whole(x)); }
        else if (s === 'first' || s === 'last') { const m = $('.mark', app); m.insertAdjacentHTML('beforeend', label(x.s[0])); $('.name', app).innerHTML = s === 'first' ? head(text(x.a)) : tail(text(x.a), x.s[0]); await say(r, s === 'first' ? 'begins' : 'ends'); await lit(r, m, x.s[1]); await say(r, whole(x)); }
        else await reveal(e, r);
        R.busy = false; R.told = true; if (R.sample) return finish(true, r);
        $('[data-marks]', app).innerHTML = therapist() && !R.repeat ? `<button class="quiet" data-said="0">${by('لم يقلها بعد', 'لم تقلها بعد')}</button><button class="main" data-said="1">${by('قالها', 'قالتها')}</button>` : `<button class="main go" data-said="" aria-label="التالي" title="التالي">${I('next')}</button>`;
    }

    // ---- After a question ----
    const note = (ok, more = {}) => { const { x, s, p } = E(); R.session.records.push({ k: x.k, s, p, ok, n: kindOf(E()) === 'pick' ? R.n : 0, ...more }); keep(); };
    async function mark(right, r, more) { note(right ? 1 : 0, more); await rest(150, r); R.at++; R.at < R.list.length ? paint() : go('result'); } // in a test
    async function finish(clean, r, more) {
        const { x, p } = E(); R.said = null;
        if (R.sample) { await rest(700, r); R.sample = null; R.showed = true; return paint(); }
        if (!R.repeat) { note(clean == null ? null : clean ? 1 : 0, more); if (clean === false) R.missed.push(E()); else if (clean) R.got.add(x.k); } else if (clean) R.got.add(x.k); // a star for the child too; the record keeps the first answer
        if (clean && p !== 4) await say(r, praise()); else if (clean) S.good(); await rest(250, r); R.at++; if (R.at < R.list.length) return paint();
        if (R.missed.length && !R.repeat) { R.list = R.missed; R.at = 0; R.repeat = true; return paint(); } go('end'); // the hard ones come back once, without marks
    }
    // The app plays the first question by itself: a hand taps, the train answers.
    async function show(e, r) {
        const tap = async el => { if (!el) return; const b = el.getBoundingClientRect(); hand.hidden = false; hand.innerHTML = HAND; hand.offsetWidth; hand.style.transform = `translate(${b.left + b.width / 2 - 24}px,${b.top + b.height * .55}px)`; await rest(800, r); hand.classList.add('tap'); await wait(330); hand.classList.remove('tap'); live(r); };
        hand.style.transform = `translate(${innerWidth / 2}px,${innerHeight - 60}px)`; await rest(250, r); const kind = kindOf(e);
        if (kind === 'build') { for (const _ of parts(e.x)) { await tap($('[data-add]', app)); add(); await rest(200, r); } await tap($('[data-leave]', app)); hand.hidden = true; return leave(r); }
        if (kind === 'say') { await rest(900, r); await tap($('[data-tell]', app)); hand.hidden = true; return tell(r); }
        const b = $(`[data-pick="${e.x.b}"]`, app); await tap(b); hand.hidden = true; return choose(b, r);
    }

    // ---- The therapist's tools, the children, the parts of a station ----
    function paintTools() { const kid = P.active(); $('#current').textContent = kid ? `الحساب المفتوح: ${kid.name}` : 'لا يوجد حساب مفتوح. افتح حساب طفل ليُحفظ تقدّمه.'; $('#open-report').disabled = !kid; }
    async function accounts() {
        if (family()) return; if (!therapist() && P.children().length && !await window.ChildAccountGate.request()) return; const box = $('#accounts');
        const row = kid => { const open = document.createElement('button'); open.type = 'button'; open.onclick = () => { P.select(kid.id); box.close(); changed(); }; return window.SuiteAccounts.row(kid, open, [window.ChildLevel.menu(kid.level, level => { P.setLevel(kid.id, level); if (view === 'home') PAGES.home(); }, `مستوى ${kid.name}`)]); };
        window.SuiteAccounts.render($('#account-list'), P.children(), row); const empty = $('#account-list .suite-account-empty'); if (empty) empty.textContent = 'لا يوجد أطفال بعد. أضف الطفل من لوحة العيادة (+).'; if (!box.open) box.showModal();
    }
    function changed() { window.PlanAuto?.run(); R = null; go(view === 'tools' ? 'tools' : 'home'); } // everything on the screen belongs to the child who is open now
    const switchLock = () => $('[data-therapist]').click();
    function station(id) { // the therapist chooses the part; a child starts where the plan is
        if (!therapist()) { begin(Road.partFor(id)); return; } const mine = Road.goals();
        ask.className = 'parts ' + color(id); ask.innerHTML = `<header><span class="mark">${draw(id)}</span><h2 id="ask-title">${NAME[id]}</h2><button class="round" data-closeask aria-label="إغلاق" title="إغلاق">${I('close')}</button></header><div class="rows">${G.GOALS.find(g => g.id === id).short.map((g, i) => { const own = mine.find(m => m.id === g.id); return `<button class="part${own ? ' own' : ''}" data-goal="${g.id}"><span class="num">${i + 1}</span><span>${g.text}</span>${own?.star ? `<i class="star">${STAR}</i>` : ''}</button>`; }).join('')}</div>`; ask.showModal();
    }

    // ---- Taps ----
    document.addEventListener('click', event => {
        if (event.target === ask) { ask.close(); return; } const taken = event.target.closest('.work.q-build .wagon'); if (taken && R && !R.sample) { takeOff(taken); return; }
        const el = event.target.closest('#app button,#ask button,#tools button,#accounts [data-close]'); if (!el || el.disabled) return; const d = el.dataset;
        if (d.go) go(d.go); else if ('lock' in d) switchLock(); else if ('tools' in d) { therapist() ? go('tools') : switchLock(); } else if ('accounts' in d) accounts(); else if (el.id === 'open-report') go('report'); else if ('close' in d) $('#accounts').close(); else if ('closeask' in d) ask.close(); else if ('pdf' in d) window.TrainReport.pdf(el);
        else if ('today' in d) { const now = Road.now(); if (now) begin(now.id); } else if (d.station) station(d.station); else if (d.goal) begin(d.goal); else if (d.test) beginTest(d.test); else if (d.train) begin('', d.train.split(',')); else if ('again' in d) begin(R.goal, R.keys);
        else if (!R || view !== 'play' && view !== 'test') return; else if ('skip' in d) { if (R.sample) { R.sample = null; R.showed = true; paint(); } } else if (R.sample || R.busy) return; // the app is showing, or the train is on its way
        else if ('replay' in d) flow(r => cue(E(), r, true)); else if ('hear' in d) flow(r => lit(r, el, whole(E().x))); else if ('add' in d) flow(add); else if ('leave' in d) flow(leave); else if (d.pick) flow(r => choose(el, r));
        else if ('tell' in d) flow(tell); else if ('said' in d) flow(r => { R.busy = true; return finish(d.said === '' ? null : d.said === '1', r); });
    });

    // ---- Start ----
    for (const [id, icon, name] of [['#open-accounts', 'child', 'حسابات الأطفال'], ['#open-report', 'chart', 'تقرير الطفل'], ['#tools [data-open-plan]', 'plan', 'خطة التدخل'], ['#tools-lock', 'open', 'قفل وضع المعالج'], ['#tools-home', 'home', '']]) $(id).innerHTML = I(icon) + (name && `<span>${name}</span>`); $('#accounts [data-close]').innerHTML = I('close');
    window.addEventListener('voc-therapist-change', event => { if (event.detail.active && view === 'home') PAGES.home(); else if (!event.detail.active && ['tools', 'report', 'home', 'result'].includes(view)) go('home'); });
    window.addEventListener('suite-child', () => view === 'home' && PAGES.home());
    let was = family(), kid = P.active()?.id; new MutationObserver(() => { if (family() === was) return; was = family(); changed(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] }); // a family signed in
    setInterval(() => { const id = P.active()?.id; if (id === kid) return; kid = id; if (['home', 'tools'].includes(view)) changed(); }, 2000); // an account opened by «عيادتي»
    let resized = 0; addEventListener('resize', () => { lay(); clearTimeout(resized); resized = setTimeout(() => view === 'report' && PAGES.report(), 300); }); document.fonts?.ready.then(lay);
    window.PlanAuto?.run(); const open = location.hash.slice(1); go(['tests', 'tools', 'report'].includes(open) ? open : 'home');
    addEventListener('hashchange', () => { const h = location.hash.slice(1); if (h !== view && ['home', 'tests', 'tools', 'report', ''].includes(h)) go(h || 'home'); });
    window.TrainApp = { begin, beginTest, state: () => ({ view, sample: !!R?.sample, busy: !!R?.busy, told: !!R?.told, at: R?.at, total: R?.list.length, repeat: !!R?.repeat, goal: R?.goal, station: R && E()?.s, kind: R && E() && kindOf(E()), key: R && E()?.x.k, right: R && E()?.x.b, size: R && E() && parts(E().x)?.length, count: R?.count, out: R?.session.records }) };
})();
