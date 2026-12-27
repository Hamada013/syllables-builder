/* «رسالة الأهل»: after today's practice. It says the goal, the words of the day, and what to do at home without the app.
 * The therapist can edit it and send it by WhatsApp, the share sheet or copy; what is sent also shows on the parents' board
 * (SuiteChild.sentHome). On a family's device the same window is only read. No percentages and no test results. */
(() => {
    'use strict';
    const P = window.TaffahaProgress, G = window.InterventionGoals, { words: W, items: ITEMS } = window.TRAIN, family = () => !!window.SuiteChild?.family, allowed = () => family() || !!window.InterventionPlan?.isActive(), girl = () => window.SuiteChild?.active?.().gender === 'female';
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), day = v => new Date(v).toDateString(), nameOf = r => { const x = Object.values(ITEMS).flat().find(q => q.k === r.k); return !x ? r.name || '' : Array.isArray(x.w) ? `«${x.t}»` : W[x.a || x.w || x.b][0]; };

    // At home: games of the ear, in the moments of the day. [for a boy, for a girl where it differs]
    const HOME = {
        sentence: [['قولوا جملة قصيرة وضعوا مكعّباً لكل كلمة: «ولد - يشرب - مي».'], ['دعوه يمشي خطوة مع كل كلمة.', 'دعوها تمشي خطوة مع كل كلمة.'], ['زيدوا كلمة على الجملة واسألوا: كم صارت؟']],
        syllable: [['صفّقوا مع الكلمة، صفقة لكل مقطع: «بن - دو - رة».'], ['اختاروا ثلاثة أشياء من المطبخ واسألوا: كم صفقة؟'], ['ابحثوا معاً عن كلمة طويلة وكلمة قصيرة.']],
        rhyme: [['قولوا كلمتين واسألوا: هل نهايتهما متشابهة؟ «بطة، قطة».'], ['غنّوا أغنية يحبها وتوقّفوا قبل آخر كلمة ليكملها.', 'غنّوا أغنية تحبها وتوقّفوا قبل آخر كلمة لتكملها.'], ['ألّفوا معاً كلمات مضحكة لها النهاية نفسها.']],
        first: [['ابدؤوا باسمه: ما أول صوت فيه؟', 'ابدؤوا باسمها: ما أول صوت فيه؟'], ['ابحثوا في الغرفة عن شيئين يبدآن بالصوت نفسه.'], ['قولوا الصوت، لا اسم الحرف: «ببب»، وليس «باء».']],
        last: [['مدّوا آخر صوت في الكلمة: «بابببب»، واسألوا: ماذا سمعت؟'], ['قولوا كلمتين واسألوا: هل تنتهيان بالصوت نفسه؟'], ['قولوا الصوت، لا اسم الحرف.']],
        blend: [['تكلّموا مثل الروبوت: «با - ب»، ودعوه يحزر الكلمة.', 'تكلّموا مثل الروبوت: «با - ب»، ودعوها تحزر الكلمة.'], ['اطلبوا منه شيئاً ببطء: «هات الـ كا - سة».', 'اطلبوا منها شيئاً ببطء: «هاتي الـ كا - سة».'], ['ابدؤوا بالمقاطع، ثم بالأصوات.']],
        split: [['ضعوا مكعّباً لكل صوت في الكلمة، ثم عدّوها معاً.'], ['اختاروا كلمات قصيرة من ثلاثة أصوات: «باب، تين».'], ['بدّلوا الأدوار: هو يقطّع الكلمة وأنتم تحزرونها.', 'بدّلوا الأدوار: هي تقطّع الكلمة وأنتم تحزرونها.']],
        change: [['قولوا كلمة وبدّلوا أول صوت فيها: «باب» تصبح «ناب».'], ['بدّلوا أول صوت في أسماء العائلة واضحكوا معاً.'], ['قولوا الكلمة ببطء أولاً، ثم الكلمة الجديدة.']]
    };
    const TIPS = [['أعطوه وقتاً: عدّوا إلى خمسة في سرّكم قبل أن تساعدوه.', 'أعطوها وقتاً: عدّوا إلى خمسة في سرّكم قبل أن تساعدوها.'], ['خمس دقائق كل يوم أفضل من نصف ساعة مرة واحدة.'], ['إذا أخطأ، قولوا الجواب ببطء وأعيدوا السؤال نفسه.', 'إذا أخطأت، قولوا الجواب ببطء وأعيدوا السؤال نفسه.'], ['العبوا بالأصوات في السيارة أو قبل النوم، بلا ورق ولا حروف.']];

    const today = child => (child?.taffaha?.sessions || []).filter(s => s.records?.length && s.mode !== 'test' && day(s.date) === day(Date.now()));
    function compose(child) {
        const list = today(child); if (!list.length) return ''; const she = girl(), fit = pair => she && pair[1] || pair[0], records = list.flatMap(s => s.records), names = [...new Set(records.map(nameOf).filter(Boolean))];
        const goals = [...new Set(list.map(s => s.goal).filter(Boolean))].map(id => G.short(id)).filter(Boolean), kind = goals.at(-1)?.long.id || records.at(-1).s, steps = HOME[kind] || HOME.syllable;
        const again = [...new Set(records.filter(r => r.ok === 0).map(nameOf).filter(Boolean))].slice(0, 5);
        return ['مرحباً،', `تدرّبنا اليوم (${(d => `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`)(new Date())}) على سماع أصوات الكلمات مع ${child.name}.`, ...(goals.length ? ['', goals.length > 1 ? 'الأهداف:' : 'الهدف:', ...goals.map(g => `• ${she ? g.text.replace(/(^|\s|\sو)ي/g, '$1ت') : g.text}`)] : []),
            '', `كلمات اليوم: ${names.slice(0, 14).join('، ')}${names.length > 14 ? '…' : ''}.`, ...(again.length ? [`نكرّر هذا الأسبوع: ${again.join('، ')}.`] : []), '', 'في البيت، من دون التطبيق (خمس دقائق):', ...steps.map((s, i) => `${i + 1}. ${fit(s)}`), '', `نصيحة: ${fit(TIPS[new Date().getDate() % TIPS.length])}`].join('\n');
    }
    let box;
    function open() {
        const child = P.active(), words = child && compose(child); if (!words || !allowed() || box?.open) return; const read = family();
        if (!box) { box = document.createElement('dialog'); box.id = 'home-message'; box.dir = 'rtl'; box.lang = 'ar'; box.setAttribute('aria-labelledby', 'hm-title'); document.body.append(box); box.addEventListener('click', e => { if (e.target === box || e.target.closest('[data-x]')) box.close(); }); }
        box.innerHTML = `<div class="hm-head"><h2 id="hm-title">${read ? 'تدريبنا اليوم' : 'رسالة الأهل'}</h2><button type="button" data-x aria-label="إغلاق">${window.ICON('close')}</button></div>` + (read ? `<div class="hm-read">${esc(words)}</div>` : `<textarea aria-label="رسالة الأهل، يمكنك تعديلها قبل الإرسال">${esc(words)}</textarea>
            <div class="hm-actions"><button type="button" class="hm-main" data-wa>واتساب</button>${navigator.share ? '<button type="button" data-share>مشاركة</button>' : ''}<button type="button" data-copy>نسخ</button></div><p class="hm-note" role="status">ما ترسله يظهر أيضاً في لوحة الأهل.</p>`);
        if (!read) {
            const area = box.querySelector('textarea'), note = box.querySelector('.hm-note'), sent = () => window.SuiteChild?.sentHome?.('taffaha', child.id, area.value), share = box.querySelector('[data-share]');
            box.querySelector('[data-wa]').onclick = () => { sent(); window.open(`https://wa.me/?text=${encodeURIComponent(area.value)}`, '_blank', 'noopener'); };
            if (share) share.onclick = async () => { try { await navigator.share({ text: area.value }); sent(); } catch (error) { if (error.name !== 'AbortError') note.textContent = 'تعذّرت المشاركة. انسخ الرسالة.'; } };
            box.querySelector('[data-copy]').onclick = async () => { try { await navigator.clipboard.writeText(area.value); sent(); note.textContent = 'تم نسخ الرسالة.'; } catch { area.focus(); area.select(); note.textContent = 'حُدّد النص، يمكنك نسخه الآن.'; } };
        }
        box.showModal();
    }
    /** The button on the home page, only on a day with practice. */
    function mount(host) { if (!host || !P.active() || !allowed() || !today(P.active()).length) return; const b = document.createElement('button'); b.type = 'button'; b.id = 'home-message-open'; b.className = 'quiet'; b.lang = 'ar'; b.textContent = family() ? 'تدريبنا اليوم' : 'رسالة الأهل'; b.onclick = open; host.append(b); }
    window.HomeMessage = { compose, open, mount };
})();
