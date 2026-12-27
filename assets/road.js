/* The railway: the goals of the child's plan on the eight stations, and the questions of the day for a goal.
 * A goal gets its star at 80% in one training. Today's training is the first goal of the plan without a star; at home, where
 * nobody marks what the child says, it moves on after three days and comes back later, so a child is never stuck.
 * Age is never used, only the plan and the level. */
((root) => {
    'use strict';
    const P = root.TaffahaProgress, G = root.InterventionGoals, STAY = 3, dayOf = iso => { const d = new Date(iso); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };
    const items = () => root.TRAIN.items, stationOf = goal => goal.replace(/-\d$/, ''), planned = () => { const plan = P.intervention()?.goals; return (plan?.length ? G.migrate(plan).goals.map(g => g.id) : G.PLANS[{ easy: 0, moderate: 1, advanced: 2 }[P.level()]].goals).filter(id => items()[id]); };
    /** The goals of the plan that the app practises: star, days of training, today's one (now). */
    function goals() {
        const sessions = G.sessions(P.active()), marks = Object.fromEntries(G.migrate(P.intervention()?.goals).goals.map(g => [g.id, g]));
        const list = planned().map(id => {
            const days = new Set(sessions.filter(s => s.goal === id).map(s => dayOf(s.date))), star = !!marks[id]?.achieved || marks[id]?.rating >= G.ACHIEVED || sessions.some(s => s.mode !== 'test' && G.MEASURES[id](s) >= G.ACHIEVED && (s.goal === id || !s.goal));
            return { id, station: stationOf(id), star, days: days.size, today: days.has(dayOf(Date.now())) };
        });
        const open = list.filter(g => !g.star), turn = g => Math.floor((g.days - (g.today ? 1 : 0)) / STAY), least = Math.min(...open.map(turn)), now = open.find(g => turn(g) === least) || list[0];
        return list.map(g => ({ ...g, now: g === now }));
    }
    const now = () => goals().find(g => g.now) || null;
    /** The eight stations. star: every goal the plan has there got its star. open: the plan has it, or the child was there. */
    function stations() {
        const list = goals(), at = now()?.station;
        return G.STATIONS.map(([id, name]) => { const mine = list.filter(g => g.station === id); return { id, name, goals: mine, star: mine.length > 0 && mine.every(g => g.star), now: id === at, open: mine.length > 0 }; });
    }
    /** The part a station opens with: today's goal, else the first one without a star, else the last of the plan, else the first part. */
    const partFor = station => { const mine = goals().filter(g => g.station === station); return (mine.find(g => g.now) || mine.find(g => !g.star) || mine.at(-1))?.id || station + '-1'; };
    /** The questions of a goal for today: at most half are the ones missed last time, then the ones not met yet, then the oldest. */
    function pick(goal, n, random = Math.random) {
        const last = {}; for (const s of G.sessions(P.active())) for (const r of s.records) last[r.k] = { at: Date.parse(s.date), missed: r.ok === 0 };
        const rank = x => { const l = last[x.k]; return !l ? 1 + random() * .5 : l.missed ? random() * .5 : 2 + l.at / 1e14; }, sorted = items()[goal].map(x => [rank(x), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
        const missed = sorted.filter(x => last[x.k]?.missed), old = missed.slice(0, Math.ceil(n / 2)), rest = [...sorted.filter(x => !missed.includes(x)), ...missed.slice(old.length)];
        return [...old, ...rest].slice(0, n).sort(() => random() - .5);
    }
    /** What the app plays by itself first: a question that is not in the list, from the same part when one is left. */
    function example(goal, list) {
        const s = stationOf(goal), p = Number(goal.at(-1));
        for (const part of p > 3 ? [4] : [p, p + 1, p - 1]) { const free = (items()[`${s}-${part}`] || []).find(x => !list.includes(x)); if (free) return free; }
        return null;
    }
    root.TrainRoad = { goals, stations, now, partFor, pick, example, stationOf };
})(globalThis);
