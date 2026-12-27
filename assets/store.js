/* Children, their level and sessions, saved in this browser under syllables-builder-v1 (the shape assets/accounts.js and
 * assets/speech-sync.js read). This app owns only child.taffaha: { sessions, intervention, attempts }. attempts are the answers
 * from before 2026-12-27; they are kept and still count (InterventionGoals.sessions). A session is saved after every answer, and
 * only when a child's account is open. */
((root) => {
    'use strict';
    const KEY = 'syllables-builder-v1', DEVICE = 'sound-train-device-v1', LEVELS = ['easy', 'moderate', 'advanced'];
    // What the level sets: questions in one training, pictures to choose from (never the child's age).
    const PLAN = { easy: { items: 4, choices: 2 }, moderate: { items: 5, choices: 3 }, advanced: { items: 6, choices: 3 } };
    const normalize = name => String(name || '').normalize('NFKC').replace(/[ً-ٰٟـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim().toLocaleLowerCase();
    function read() { try { const data = JSON.parse(localStorage.getItem(KEY)); if (data?.schema === 1 && Array.isArray(data.children)) return data; } catch {} return { schema: 1, children: [], active: null, deletedChildren: {} }; }
    function write(data) { try { localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch { return false; } }
    const active = () => { const data = read(); return data.children.find(child => child.id === data.active) || null; };
    function change(fn, id) { const data = read(), child = data.children.find(entry => entry.id === (id || data.active)); if (!child) return false; fn(child, child.taffaha ||= {}); return write(data); }
    function select(id) { const data = read(); if (!data.children.some(child => child.id === id)) return false; data.active = id; return write(data); }
    function signIn(name) {
        name = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 60); if (!name) return null;
        const data = read(); let child = data.children.find(entry => normalize(entry.name) === normalize(name));
        if (!child) { child = { id: crypto.randomUUID?.() || `c${Date.now()}${Math.random().toString(36).slice(2, 8)}`, name, created: new Date().toISOString(), level: 'easy', role: 'child', taffaha: { attempts: [], sessions: [], intervention: null } }; data.children.push(child); }
        data.active = child.id; return write(data) ? child : null;
    }
    const saveSession = session => change((child, box) => { const list = box.sessions ||= [], at = list.findIndex(entry => entry.id === session.id); if (at < 0) list.push(session); else list[at] = session; while (list.length > 400 || JSON.stringify(list).length > 5e5) list.shift(); }); // the clinic takes up to a million letters a child
    const device = () => { try { return JSON.parse(localStorage.getItem(DEVICE)) || {}; } catch { return {}; } }, saveDevice = patch => { try { localStorage.setItem(DEVICE, JSON.stringify({ ...device(), ...patch })); } catch {} };
    const level = () => { const own = active()?.level; return LEVELS.includes(own) ? own : 'easy'; }, setLevel = (id, value) => LEVELS.includes(value) && change(child => { child.level = value; }, id);
    root.TaffahaProgress = { KEY, PLAN, children: () => read().children, active, select, signIn, saveSession, level, setLevel, plan: () => PLAN[level()], device, saveDevice, intervention: () => active()?.taffaha?.intervention || null, saveIntervention: plan => change((child, box) => { box.intervention = plan; }) };
})(globalThis);
