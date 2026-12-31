/* The child's report (therapist only): the graphs on the screen and the same graphs in the PDF. */
(() => {
    'use strict';
    const P = window.TaffahaProgress, G = window.InterventionGoals, C = window.Charts, BLUE = '#0b6fae', GREEN = '#1f7a55', INK = '#1f3f56', SOFT = '#516b7f', esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const dmy = iso => { const d = new Date(iso); return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`; }, short = iso => dmy(iso).replace(/\/\d+$/, ''), good = r => r.ok === 1, pct = list => Math.round(list.filter(good).length / list.length * 100), of = list => `${list.filter(good).length} / ${list.length}`;
    const count = (n, one, two, some, many) => n === 1 ? one : n === 2 ? two : n > 2 && n < 11 ? `${n} ${some}` : `${n} ${many}`, times = n => count(n, 'مرة', 'مرتان', 'مرات', 'مرة'), NAME = Object.fromEntries(G.STATIONS);
    // What a guess would give: pictures 1 of n; a train of 1 to 5 wagons about 1 of 5; a word the child says, nothing.
    const chance = list => Math.round(list.reduce((sum, r) => sum + (r.p === 4 ? 0 : 100 / (r.n || 5)), 0) / list.length);
    const table = (caption, head, rows) => `<div class="sr"><table><caption>${caption}</caption><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></div>`, percent = v => v == null ? 'لا قياس' : v + '%';
    let W = null, made = null; // the names and pictures of the app, and the last report

    function build(child) {
        const she = W.girl, v = (he, her) => she ? her : he, sessions = G.sessions(child), out = [], every = sessions.flatMap(s => s.records.filter(r => r.ok != null).map(r => ({ ...r, date: s.date, by: s.by, mode: s.mode })));
        if (!sessions.length) return { tiles: [], out, sessions };
        const dayOf = iso => new Date(iso).toDateString(), days = [...new Set(sessions.map(s => dayOf(s.date)))], done = G.migrate(child.taffaha?.intervention?.goals).goals.filter(g => g.achieved || g.rating >= G.ACHIEVED).length;
        const tiles = [[String(days.length), 'أيام التدريب'], [String(new Set(sessions.flatMap(s => s.records.map(r => r.s))).size), v('محطات تدرّب فيها', 'محطات تدرّبت فيها')], [String(done), v('أهداف أتقنها', 'أهداف أتقنتها')]];
        const mine = G.STATIONS.map(([id, name]) => ({ id, name, all: every.filter(r => r.s === id) })).filter(s => s.all.length >= 3);
        // The last ten answers of each station beside the ten before them.
        const bars = mine.map(s => { const now = s.all.slice(-10), was = s.all.slice(-20, -10); return { name: s.name, value: pct(now), prev: was.length >= 3 ? pct(was) : null, note: of(now), chance: chance(now) }; });
        if (bars.length) out.push({ title: 'المحطات', note: 'آخر 10 أسئلة من كل محطة، وتحتها العشرة التي قبلها. الجواب الصحيح من أول مرة.', scene: w => C.bars(w, { rows: bars, goal: 80 }), table: table('المحطات', ['المحطة', 'الآن', 'قبل', 'التخمين'], bars.map(r => [r.name, percent(r.value), percent(r.prev), r.chance + '%'])) });
        // Day by day: one small graph for each station.
        const lines = mine.map(s => { const list = days.map(d => s.all.filter(r => dayOf(r.date) === d)).filter(l => l.length >= 3).slice(-10); return { name: s.name, dates: list.map(l => l[0].date), values: list.map(pct) }; }).filter(s => s.values.length);
        if (lines.length) out.push({ title: 'التقدّم يوماً بيوم', note: 'الخط المتقطّع هو الهدف: 80%.', scene: w => C.grid(w, lines.map(s => ({ name: s.name, scene: q => C.lines(q, { series: [{ name: s.name, color: BLUE, values: s.values }], dates: s.dates.map(short), goal: 80, step: 40, height: w < 640 && lines.length > 6 ? 76 : 120, keys: false }) }))), // eight graphs fit one page of the PDF
            table: lines.map(s => table(s.name, ['التاريخ', 'صحيح'], s.dates.map((d, i) => [dmy(d), s.values[i] + '%']))).join('') });
        // The newest test beside the test before it.
        const tests = sessions.filter(s => s.mode === 'test'), t = tests.at(-1), of1 = (s, id) => s?.records.filter(r => r.s === id) || [];
        if (t) { const rows = G.STATIONS.filter(([id]) => of1(t, id).length).map(([id, name]) => { const now = of1(t, id), was = tests.slice(0, -1).filter(s => of1(s, id).length).at(-1); return { name, value: pct(now), prev: was ? pct(of1(was, id)) : null, note: of(now), chance: chance(now) }; }); out.push({ title: `الاختبار · ${dmy(t.date)}`, note: 'بلا مساعدة. وتحت كل شريط نتيجة الاختبار السابق إن وُجد.', scene: w => C.bars(w, { rows, goal: 80, color: GREEN, before: '#a9cbb9', names: ['هذا الاختبار', 'الاختبار السابق'] }), table: table('الاختبار', ['المحطة', 'هذا الاختبار', 'الاختبار السابق', 'التخمين'], rows.map(r => [r.name, percent(r.value), percent(r.prev), r.chance + '%'])) }); }
        const train = every.filter(r => r.mode !== 'test'), home = train.filter(r => r.by === 'parents'), here = train.filter(r => r.by !== 'parents'), visits = who => sessions.filter(s => s.mode !== 'test' && (s.by === 'parents') === who).length;
        if (home.length >= 3 && here.length >= 3) { const rows = [['مع المعالج', here, visits(false)], ['مع الأهل', home, visits(true)]].map(([name, l, n]) => ({ name, value: pct(l), note: times(n), chance: chance(l) })); out.push({ title: 'مع المعالج ومع الأهل', note: 'الجواب الصحيح من أول مرة، وعدد مرات التدريب.', scene: w => C.bars(w, { rows, goal: 80 }), table: table('مع المعالج ومع الأهل', ['مع', 'صحيح', 'المرات'], rows.map(r => [r.name, r.value + '%', r.note])) }); }
        const last = new Map(); for (const r of every) { last.delete(r.k); last.set(r.k, r); } const hard = [...last.values()].filter(r => !good(r)).reverse().slice(0, 12).map(r => ({ k: r.k, name: W.label(r), src: W.picture(r), station: NAME[r.s] })).filter(w => w.name);
        const MODE = { road: 'القطار', practice: 'تدريب', test: 'اختبار', old: 'تدريب' }, log = [...sessions].reverse().slice(0, 30).map(s => { const marked = s.records.filter(r => r.ok != null), where = [...new Set(s.records.map(r => NAME[r.s]))]; return [dmy(s.date), MODE[s.mode] || 'تدريب', where.length > 2 ? count(where.length, '', '', 'محطات', 'محطة') : where.join('، '), marked.length ? `\u2066${of(marked)}\u2069` : '', s.by === 'parents' ? 'الأهل' : 'المعالج']; });
        return { tiles, out, hard, log, sessions };
    }

    const FONT = '"Baloo Bhaijaan 2"', fonts = () => Promise.all([600, 700, 800].flatMap(w => ['ا', 'a1'].map(t => document.fonts.load(`${w} 30px ${FONT}`, t)))); // the graphs measure their words, so the letters come first
    async function render(host, app) {
        await fonts().catch(() => {}); if (!host.isConnected) return;
        W = app; const child = P.active(); if (!child) { host.innerHTML = '<p class="lead">افتح حساب طفل أولاً.</p>'; return; } const R = made = { child, ...build(child) }, wide = Math.max(270, Math.min(host.clientWidth - 40, 960));
        host.innerHTML = `<p class="lead"><bdi>${esc(child.name)}</bdi></p>` + (R.sessions.length ? `<div class="facts">${R.tiles.map(([n, name]) => `<div><b>${n}</b><span>${name}</span></div>`).join('')}</div>` : '<section class="card"><p>لا تدريب بعد. ابدأ من تدريب اليوم، ثم عد إلى هنا.</p></section>')
            + R.out.map(s => `<section class="card"><h2>${s.title}</h2>${s.note ? `<p>${s.note}</p>` : ''}${C.svg(s.scene(wide))}${s.table}</section>`).join('')
            + (R.hard?.length ? `<section class="card"><h2>أسئلة نتابع عليها</h2><div class="shelf">${R.hard.map(w => `<span class="toy">${w.src ? `<img src="${w.src}" alt="">` : ''}<b>${esc(w.name)}</b><small>${w.station}</small></span>`).join('')}</div>${R.hard.some(w => w.src) ? `<button class="quiet" data-train="${R.hard.filter(w => w.src).map(w => w.k).join()}">تدريب على هذه الأسئلة</button>` : ''}</section>` : '')
            + (R.log?.length ? `<section class="card"><h2>سجل الأيام</h2><ol class="log">${R.log.map(r => `<li><time dir="ltr">${r[0]}</time>${r.slice(1).filter(Boolean).map(x => `<span>${x}</span>`).join('')}</li>`).join('')}</ol></section>` : '');
        const goals = window.InterventionPlan?.reportSection?.(); if (goals) host.append(goals); const button = document.querySelector('[data-pdf]'); if (button) button.disabled = !R.sessions.length;
    }

    // ---- PDF: the same graphs, A4 pages ----
    let library; const load = () => library ||= new Promise((ok, no) => { if (window.jspdf) { ok(window.jspdf.jsPDF); return; } const s = document.createElement('script'); s.src = G.APP.pdfLibrary; s.onload = () => ok(window.jspdf.jsPDF); s.onerror = () => { library = null; no(Error('pdf')); }; document.head.append(s); });
    async function pages(report = made) {
        const width = 1240, height = 1754, M = 80, K = 1.75, pages = []; await fonts(); let c, y;
        const text = (s, x, yy, size = 26, color = INK, align = 'right', weight = 700) => { s = String(s); c.font = `${weight} ${size}px ${FONT}`; c.fillStyle = color; c.textAlign = align; c.direction = /[\u0600-\u06FF]/.test(s) ? 'rtl' : 'ltr'; c.textBaseline = 'middle'; c.fillText(s, x, yy); }, box = (x, yy, w, h, fill) => { c.beginPath(); c.roundRect(x, yy, w, h, 24); c.fillStyle = fill; c.fill(); };
        const page = () => { const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height; c = canvas.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, width, height); pages.push(canvas); box(M, 56, width - M * 2, 130, '#e9f3f9'); text(report.child.name, width - M - 30, 104, 38, INK, 'right', 800); text('مقطع · تقرير التدريب', width - M - 30, 154, 23, SOFT, 'right', 600); text(dmy(new Date()), M + 30, 104, 25, SOFT, 'left', 600); text(window.SuiteChild?.clinician?.('اختصاصي الكلام واللغة أحمد غانم') || 'اختصاصي الكلام واللغة أحمد غانم', M + 30, 154, 22, SOFT, 'left', 600); y = 226; };
        const room = need => { if (y + need > height - 90) page(); }, title = t => { text(t, width - M, y + 14, 31, INK, 'right', 800); }; page();
        report.tiles.forEach(([n, name], i) => { const w = (width - M * 2 - 40) / 3, x = width - M - w - i * (w + 20); box(x, y, w, 124, '#eff6fa'); text(n, x + w / 2, y + 46, 46, BLUE, 'center', 800); text(name, x + w / 2, y + 96, 23, SOFT, 'center', 600); }); y += 164;
        for (const s of report.out) { const scene = s.scene((width - M * 2) / K); room(scene.h * K + (s.note ? 104 : 66)); title(s.title); y += 44; if (s.note) { text(s.note, width - M, y + 8, 21, SOFT, 'right', 600); y += 36; } C.paint(c, scene, M, y + 6, K); y += scene.h * K + 44; }
        if (report.hard?.length) { room(120); title('أسئلة نتابع عليها'); y += 50; for (const w of report.hard) { room(44); text(w.name, width - M, y + 10, 25, INK, 'right', 600); text(w.station, width - M - 560, y + 10, 23, SOFT, 'right', 600); y += 42; } y += 26; }
        if (report.log?.length) { room(160); title('سجل الأيام'); y += 54; for (const r of report.log) { room(44); [width - M, width - M - 200, width - M - 340, width - M - 760, width - M - 930].forEach((x, i) => r[i] && text(r[i], x, y + 10, 23, i ? SOFT : INK, 'right', 600)); y += 42; } }
        pages.forEach((p, i) => { c = p.getContext('2d'); text(`${i + 1} / ${pages.length}`, width / 2, height - 46, 20, SOFT, 'center', 600); }); return pages;
    }
    async function pdf(button) {
        if (!made?.sessions.length) return; if (button) button.disabled = true;
        try { const [Doc, list] = await Promise.all([load(), pages()]), doc = new Doc({ unit: 'mm', format: 'a4', compress: true }); doc.setProperties({ title: `مقطع - ${made.child.name}`, creator: 'مقطع' }); list.forEach((p, i) => { if (i) doc.addPage(); doc.addImage(p.toDataURL('image/jpeg', .93), 'JPEG', 0, 0, 210, 297); }); doc.save(`مقطع-${made.child.name.replace(/[^\p{L}\p{N}_-]/gu, '_')}-${dmy(new Date()).replaceAll('/', '-')}.pdf`); }
        catch { document.getElementById('live').textContent = 'تعذّر إنشاء الملف. أعد المحاولة.'; } finally { if (button?.isConnected) button.disabled = false; }
    }
    window.TrainReport = { render, pdf, pages };
})();
