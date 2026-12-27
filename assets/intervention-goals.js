/* Goal bank for «مقطع» (the sound train), in the same shape as the other apps. The clinic boards load this file on its own, so
 * it needs no other script. Eight stations from big pieces of speech to small ones: words of a sentence, syllables, rhyme, first
 * sound, last sound, blending, segmenting, changing. Each station has three parts (easier to harder), and five stations have a
 * fourth part where the child says it and the therapist marks it.
 * The order follows Anthony et al. (2003): children gain larger units before smaller ones, and the steps overlap, so a plan mixes
 * neighbouring stations and does not wait for one to end. 80% is the user's own criterion, not a published norm. */
((root) => {
    'use strict';
    const APP = { id: 'taffaha', name: 'مقطع', therapistKey: 'syllables-builder-therapist', suggested: ['#f1f8fc', '#bcd8ea', '#0b6fae'], progress: () => root.TaffahaProgress, font: '"Baloo Bhaijaan 2"', pdfLibrary: 'assets/vendor/jspdf.umd.min.js' };
    const SOURCES = {
        'anthony-2003': { label: 'Anthony, J. L., Lonigan, C. J., Driscoll, K., Phillips, B. M., & Burgess, S. R. (2003). Phonological sensitivity: A quasi-parallel progression of word structure units and cognitive operations. Reading Research Quarterly, 38(4), 470-487.', url: 'https://doi.org/10.1598/RRQ.38.4.3', note: 'Order of the skills in preschool and kindergarten children: larger units first, with overlapping steps.' },
        'gillon-2000': { label: 'Gillon, G. T. (2000). The efficacy of phonological awareness intervention for children with spoken language impairment. Language, Speech, and Hearing Services in Schools, 31(2), 126-141.', url: 'https://doi.org/10.1044/0161-1461.3102.126', note: 'Phonological awareness intervention improved phonological awareness and speech in children aged 5 to 7 with speech impairment.' },
        'asha-ssd': { label: 'ASHA Practice Portal: Speech Sound Disorders: Articulation and Phonology', url: 'https://www.asha.org/practice-portal/clinical-topics/articulation-and-phonology/', note: 'Phonological awareness tasks: segmentation and blending at the word, onset-rime, syllable and phoneme levels.' },
        'asha-sld': { label: 'ASHA Practice Portal: Spoken Language Disorders', url: 'https://www.asha.org/practice-portal/clinical-topics/spoken-language-disorders/', note: 'Use of the learned skill at home and in daily life.' }
    };
    // The stations in their order: [id, name on the railway].
    const STATIONS = [['sentence', 'كلمات الجملة'], ['syllable', 'المقاطع'], ['rhyme', 'القافية'], ['first', 'أول صوت'], ['last', 'آخر صوت'], ['blend', 'نجمع الأصوات'], ['split', 'نفصل الأصوات'], ['change', 'نبدّل صوتاً']];
    const PA = ['anthony-2003', 'gillon-2000', 'asha-ssd'], SAY = 'يقولها الطفل · تقييم المعالج', station = (id, title, text, parts, say) => ({ id, title, text, sources: PA, short: [...parts.map((t, i) => ({ id: `${id}-${i + 1}`, text: t, where: `محطة ${STATIONS.find(s => s[0] === id)[1]} · ${i + 1}` })), ...(say ? [{ id: `${id}-4`, text: say, where: SAY }] : [])] });
    const GOALS = [
        station('sentence', 'كلمات الجملة', 'يعرف الطفل أن الجملة كلمات، ويعدّها.', ['يعدّ كلمات جملة من كلمتين.', 'يعدّ كلمات جملة من 3 كلمات.', 'يعدّ كلمات جملة من 4 كلمات.']),
        station('syllable', 'المقاطع', 'يقطّع الطفل الكلمة إلى مقاطع ويعدّها.', ['يقطّع كلمة من مقطع أو مقطعين.', 'يقطّع كلمة من 3 مقاطع.', 'يقطّع كلمة من 4 أو 5 مقاطع.']),
        station('rhyme', 'القافية', 'ينتبه الطفل إلى نهاية الكلمة، ويعرف الكلمات المتشابهة في النهاية.', ['يختار كلمة نهايتها مثل كلمة يسمعها: «بطة، قطة».', 'يختار كلمة على القافية نفسها: «باب، كتاب».', 'يختار كلمة على القافية والتشابه قليل: «مطر، قمر».'], 'يقول كلمة على القافية نفسها.'),
        station('first', 'أول صوت', 'يعرف الطفل أول صوت في الكلمة.', ['يختار كلمة تبدأ بالصوت نفسه: ب، س، ف، ت، ش، د.', 'يختار كلمة تبدأ بالصوت نفسه: م، ك، ح، خ، ن، ل.', 'يختار كلمة تبدأ بالصوت نفسه: ج، ط، ر، ز، ع، و.'], 'يقول أول صوت في الكلمة.'),
        station('last', 'آخر صوت', 'يعرف الطفل آخر صوت في الكلمة.', ['يختار كلمة تنتهي بالصوت نفسه: ب، ت، ل، ن، ر، ح.', 'يختار كلمة تنتهي بالصوت نفسه: س، م، د، ف، ط، ب.', 'يختار كلمة تنتهي بالصوت نفسه: خ، ع، ز، ن، ر، ل.'], 'يقول آخر صوت في الكلمة.'),
        station('blend', 'جمع الأصوات', 'يجمع الطفل المقاطع والأصوات ويعرف الكلمة.', ['يسمع المقاطع ويختار الصورة.', 'يسمع 3 أصوات ويختار الصورة.', 'يسمع 4 أصوات ويختار الصورة.'], 'يسمع الأصوات ويقول الكلمة.'),
        station('split', 'فصل الأصوات', 'يفصل الطفل الكلمة إلى أصواتها.', ['يفصل كلمة من 3 أصوات.', 'يفصل كلمة من 4 أصوات.', 'يفصل كلمة من 5 أصوات.'], 'يقول أصوات الكلمة واحداً واحداً.'),
        station('change', 'تبديل الأصوات', 'يحذف الطفل صوتاً أو يبدّله، ويعرف الكلمة الجديدة.', ['يحذف كلمة من كلمتين ويعرف ما بقي.', 'يبدّل أول صوت ويختار الكلمة الجديدة.', 'يبدّل صوتاً في وسط الكلمة أو آخرها ويختار الكلمة الجديدة.']),
        { id: 'word', title: 'قول الكلمة كاملة', text: 'يقول الطفل الكلمة الطويلة بكل مقاطعها.', sources: ['asha-ssd'], short: [
            { id: 'word-copy', text: 'يكرّر الكلمة مقطعاً مقطعاً، مع تصفيقة لكل مقطع.', where: 'خارج التطبيق · يقيّمه المعالج' },
            { id: 'word-3', text: 'يقول كلمة من 3 مقاطع بدون حذف.', where: 'خارج التطبيق · يقيّمه المعالج' },
            { id: 'word-4', text: 'يقول كلمة من 4 أو 5 مقاطع بدون حذف.', where: 'خارج التطبيق · يقيّمه المعالج' }] },
        { id: 'daily', title: 'الاستعمال اليومي', text: 'يستعمل الطفل ما تعلّمه مع كلمات جديدة وفي كلامه.', sources: ['asha-sld', 'gillon-2000'], short: [
            { id: 'daily-new', text: 'يقطّع كلمات جديدة لم يتدرّب عليها.', where: 'خارج التطبيق · يقيّمه المعالج' },
            { id: 'daily-home', text: 'يقول الكلمات الطويلة كاملة في البيت (حسب الأهل).', where: 'خارج التطبيق · يقيّمه المعالج' },
            { id: 'daily-keep', text: 'يتذكّر المهارة بعد أسبوعين بدون تدريب.', where: 'الاختبار · يقيّمه المعالج' }] }
    ];
    const PLANS = [
        { id: 'P1', title: 'بداية', text: 'كلمات الجملة والمقاطع، ثم القافية', goals: ['sentence-1', 'syllable-1', 'sentence-2', 'syllable-2', 'rhyme-1'] },
        { id: 'P2', title: 'متوسط', text: 'مقاطع طويلة، وأول صوت، وجمع المقاطع', goals: ['syllable-3', 'rhyme-2', 'first-1', 'blend-1', 'first-2', 'last-1'] },
        { id: 'P3', title: 'متقدم', text: 'جمع الأصوات وفصلها وتبديلها', goals: ['last-2', 'blend-2', 'split-1', 'change-1', 'split-2', 'change-2', 'first-4'] }
    ];
    const LEVELS = [20, 40, 60, 80], ACHIEVED = 80, byId = new Map(GOALS.flatMap(goal => goal.short.map(item => [item.id, { ...item, long: goal }])));

    // ---- Before 2026-12-27 the app had two tests (count the syllables, join the syllables): its goals and answers live on ----
    const OLD = { 'S1.1': 'syllable-1', 'S1.2': 'syllable-2', 'S1.3': 'syllable-3', 'S2.1': 'syllable-1', 'S2.2': 'syllable-2', 'S2.3': 'syllable-3', 'S3.1': 'blend-1', 'S3.2': 'blend-1', 'S3.3': 'blend-1', 'S4.1': 'word-copy', 'S4.2': 'word-3', 'S4.3': 'word-4', 'S4.4': 'word-copy', 'S5.1': 'daily-new', 'S5.2': 'daily-home', 'S5.3': 'daily-keep' };
    /** Old goal ids become the new ones. Two old goals that are one now: it is achieved only when both were. */
    function migrate(goals) {
        if (!Array.isArray(goals)) return { goals: [], changed: false }; const out = []; let changed = false;
        for (const goal of goals) {
            const id = OLD[goal?.id]; if (!id) { out.push(goal); continue; } changed = true; const same = out.find(g => g.id === id); if (!same) { out.push({ ...goal, id }); continue; }
            if (!goal.achieved || !same.achieved) delete same.achieved; else if (String(goal.achieved) > String(same.achieved)) same.achieved = goal.achieved;
            same.rating = same.rating == null || goal.rating == null ? null : Math.min(same.rating, goal.rating); same.history = [...(same.history || []), ...(goal.history || [])].sort((a, b) => String(a.date).localeCompare(String(b.date)));
        }
        return { goals: out, changed };
    }
    /** Every session of the child, oldest first: the new ones, and the old answers as sessions of the same shape.
     *  A record: { k: item, s: station, p: part, ok: 1 | 0 | null, n: how many pictures to choose from (0 = the child builds the train) }. */
    function sessions(child) {
        const box = child?.taffaha || {}, groups = new Map(), seen = new Set();
        for (const a of box.attempts || []) {
            if (!a?.date || !(a.completed || a.correct === false)) continue; const id = a.sessionId || String(a.date).slice(0, 10), one = `${id}|${a.wordId}|${a.mode}`; if (seen.has(one)) continue; seen.add(one); // the first answer to a word counts
            const s = groups.get(id) || { id, date: a.date, mode: 'old', by: a.by || 'therapist', records: [] }; groups.set(id, s);
            s.records.push({ k: 'old-' + a.wordId, name: a.label, s: a.mode === 'count' ? 'syllable' : 'blend', p: a.mode === 'count' ? (a.count < 3 ? 1 : a.count === 3 ? 2 : 3) : 1, ok: a.correct && a.firstTry ? 1 : 0, n: 2 });
        }
        return [...groups.values(), ...(box.sessions || []).filter(s => s?.date && s.records?.length)].sort((a, b) => String(a.date).localeCompare(String(b.date)));
    }

    // ---- Estimates: one session gives each goal it practised 0–100, or nothing with fewer than three answers ----
    const FEWEST = 3, rate = list => list.length >= FEWEST ? Math.round(list.filter(r => r.ok).length / list.length * 100) : null;
    const MEASURES = Object.fromEntries(GOALS.filter(g => STATIONS.some(s => s[0] === g.id)).flatMap(g => g.short.map((item, i) => [item.id, s => rate((s.records || []).filter(r => r.s === g.id && r.p === i + 1 && r.ok != null))])));
    /** Each session moves the estimate halfway toward that session's score. A goal is achieved after 3 sessions in a row at 80% or more. */
    function estimate(child) {
        const out = {};
        for (const session of sessions(child)) for (const [id, measure] of Object.entries(MEASURES)) {
            const score = measure(session); if (score == null) continue; const goal = out[id] ||= { percent: null, sessions: 0, streak: 0, achieved: null, history: [] };
            goal.percent = goal.percent == null ? score : Math.round((goal.percent + score) / 2); goal.sessions++; goal.streak = score >= ACHIEVED ? goal.streak + 1 : 0; goal.last = session.date;
            goal.history.push({ date: session.date, score, percent: goal.percent }); if (!goal.achieved && goal.streak >= 3) goal.achieved = session.date;
        }
        return out;
    }
    /** After an achieved goal, the next one of the same long-term goal that is not in the plan yet. */
    function suggest(planIds, achievedIds, limit = 4) {
        const inPlan = new Set(planIds), done = new Set(achievedIds);
        return GOALS.flatMap(goal => { const ids = goal.short.map(item => item.id), next = ids.some(id => done.has(id)) && ids.find(id => !inPlan.has(id)); return next ? [next] : []; }).slice(0, limit);
    }
    const api = { APP, SOURCES, STATIONS, GOALS, PLANS, FEWEST, LEVELS, ACHIEVED, MEASURES, migrate, sessions, estimate, suggest, short: id => byId.get(id) || null };
    if (typeof module !== 'undefined') module.exports = api;
    root.InterventionGoals = api;
})(globalThis);
