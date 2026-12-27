/* Words, goals, the railway and the old answers, without a browser. node tests/model.cjs */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), root = path.resolve(__dirname, '..'), at = f => path.join(root, f), exists = f => assert.ok(fs.existsSync(at(f)), f + ' is missing');
const store = {}; globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } }; globalThis.window = globalThis;
for (const f of ['data', 'store', 'intervention-goals', 'plan-auto', 'road']) require(at(`assets/${f}.js`));
const { words, items, line } = TRAIN, G = InterventionGoals, P = TaffahaProgress, Road = TrainRoad, snd = id => exists('assets/snd/' + (/\.\w+$/.test(id) ? id : id + '.m4a')), img = id => exists(`assets/img/${id}.webp`);

// ---- Every question has its pictures and recordings, and one right answer ----
for (const [t, s] of Object.values(words)) { assert.ok(t); snd(s); } const keys = new Set();
for (const [group, list] of Object.entries(items)) {
    const [s, p] = group.split('-'); assert.ok(list.length >= 5, group); for (const x of list) {
        assert.ok(!keys.has(x.k), 'twice: ' + x.k); keys.add(x.k); const parts = Array.isArray(x.w) ? x.w : x.parts; for (const q of parts || []) { assert.ok(q[0]); if (q[1]) snd(q[1]); if (q[2]) img(q[2]); } if (x.snd) snd(x.snd); if (x.img) img(x.img); if (x.s) snd(x.s[1]); if (x.in) snd(x.in[1]);
        for (const id of [x.a, x.b, typeof x.w === 'string' && x.w, ...(x.no || [])].filter(Boolean)) { assert.ok(words[id], id); img(id); }
        if (x.b && p !== '4') { assert.equal(new Set([x.b, ...x.no]).size, 3, x.k); assert.ok(!x.no.includes(x.a), x.k); } if (['sentence', 'syllable', 'split'].includes(s)) assert.ok(parts.length >= 1 && parts.length <= 5, x.k);
        // Letters: the answer shares the sound, the other pictures do not.
        const T = id => words[id][0].replace(/^[إأآ]/, 'ا'); if (s === 'first' && p !== '4') { assert.equal(T(x.b)[0], x.s[0], x.k); assert.equal(T(x.a)[0], x.s[0], x.k); assert.ok(x.no.every(n => T(n)[0] !== x.s[0]), x.k); } if (s === 'last' && p !== '4') { assert.equal(T(x.b).at(-1), x.s[0], x.k); assert.ok(x.no.every(n => T(n).at(-1) !== x.s[0]), x.k); }
        if (s === 'rhyme' && p !== '4') { assert.ok(T(x.a).endsWith(x.end) && T(x.b).endsWith(x.end), x.k); assert.ok(x.no.every(n => !T(n).endsWith(x.end)), x.k); }
    }
}
const app = fs.readFileSync(at('assets/app.js'), 'utf8'); for (const [, id] of app.matchAll(/'((?:praise|retry|done)-\d+(?:-(?:boy|girl))?)'/g)) if (!/^(praise-(2|6|10)|retry-(2|5))$/.test(id)) snd(id); for (const n of ['praise-2', 'praise-6', 'praise-10', 'retry-2', 'retry-5']) { snd(n + '-boy'); snd(n + '-girl'); } for (const id of ['welcome', 'watch', 'turn', 'go', 'again', 'station', 'test', 'begins', 'ends', ...Object.keys(line || {})]) snd(id); for (let n = 1; n < 6; n++) snd(`count-${n}.mp3`); for (const [s] of G.STATIONS) snd('st-' + s);

// ---- Goals ----
const ids = G.GOALS.flatMap(g => g.short.map(s => s.id)); assert.equal(new Set(ids).size, ids.length); for (const id of Object.keys(items)) assert.ok(G.short(id), id); for (const plan of G.PLANS) for (const id of plan.goals) assert.ok(items[id], id); for (const g of G.GOALS) for (const s of g.sources) assert.ok(G.SOURCES[s]?.url);
const rec = (s, p, oks) => oks.map((ok, i) => ({ k: items[`${s}-${p}`][i].k, s, p, ok, n: 3 })), ses = (id, days, more) => ({ id, date: new Date(Date.now() - days * 864e5).toISOString(), mode: 'road', by: 'therapist', ...more });
assert.equal(G.MEASURES['rhyme-1'](ses('a', 0, { records: rec('rhyme', 1, [1, 1, 1, 1, 0]) })), 80); assert.equal(G.MEASURES['rhyme-1'](ses('a', 0, { records: rec('rhyme', 1, [1, 1]) })), null); assert.equal(G.MEASURES['first-4'](ses('a', 0, { records: rec('first', 4, [null, null, null, null]) })), null, 'at home nobody marks what is said');
// The plan and answers of the app before 2026-12-27 live on.
const old = G.migrate([{ id: 'S1.1', rating: 60, history: [] }, { id: 'S3.1', achieved: '2026-01-01' }, { id: 'S3.2', rating: 40 }, { id: 'rhyme-1' }]); assert.ok(old.changed); assert.deepEqual(old.goals.map(g => g.id), ['syllable-1', 'blend-1', 'rhyme-1']); assert.ok(!old.goals[1].achieved); assert.equal(G.migrate([{ id: 'rhyme-1' }]).changed, false);
const was = { taffaha: { attempts: [1, 2, 3].map(i => ({ date: '2026-10-0' + i, sessionId: 'o1', wordId: 'w' + i, label: 'موزة', mode: 'count', count: 2, correct: true, firstTry: i < 3, completed: true })) } }; assert.equal(G.sessions(was).length, 1); assert.equal(G.MEASURES['syllable-1'](G.sessions(was)[0]), 67);

// ---- The railway ----
const child = P.signIn('ليان'); assert.equal(P.level(), 'easy'); PlanAuto.run(); assert.deepEqual(P.intervention().goals.map(g => g.id), G.PLANS[0].goals); assert.equal(Road.now().id, 'sentence-1'); assert.equal(Road.stations().length, 8); assert.deepEqual(Road.stations().filter(s => s.open).map(s => s.id), ['sentence', 'syllable', 'rhyme']);
const four = Road.pick('sentence-1', 4); assert.equal(new Set(four).size, 4); assert.ok(!four.includes(Road.example('sentence-1', four)));
P.saveSession(ses('d1', 1, { goal: 'sentence-1', records: rec('sentence', 1, [1, 1, 1, 1]) })); assert.ok(Road.goals()[0].star); assert.equal(Road.now().id, 'syllable-1', 'the next station after a star');
for (const d of [3, 2, 1]) P.saveSession(ses('m' + d, d, { goal: 'syllable-1', records: rec('syllable', 1, [0, 0, 1, 0]) })); assert.equal(Road.now().id, 'sentence-2', 'never stuck: three days, then the next one'); assert.ok(Road.pick('syllable-1', 4).filter(x => [0, 1, 3].some(i => items['syllable-1'][i] === x)).length === 2, 'half of a training are missed questions');
for (const n of [6, 5, 4]) P.saveSession(ses('r' + n, n, { goal: 'rhyme-1', records: rec('rhyme', 1, [1, 1, 1, 1]) })); PlanAuto.run(); const plan = P.intervention().goals; assert.ok(plan.find(g => g.id === 'rhyme-1').achieved); assert.ok(plan.some(g => g.id === 'rhyme-2' && g.auto), 'the next part comes by itself');
for (const [s, name] of G.STATIONS) { assert.ok(name); for (const g of Object.keys(items).filter(k => k.startsWith(s + '-'))) { const l = Road.pick(g, 6); if (Road.example(g, l)) assert.ok(!l.includes(Road.example(g, l))); } } assert.equal(P.children()[0].id, child.id);
// No emoji, no link to another app.
for (const f of ['index.html', ...fs.readdirSync(at('assets')).filter(f => /\.(js|css)$/.test(f)).map(f => 'assets/' + f)]) assert.ok(!/\p{Extended_Pictographic}/u.test(fs.readFileSync(at(f), 'utf8').replace(/[©®™↔↩↪]/g, '')), 'emoji in ' + f);
console.log('ok model', keys.size, 'questions');
