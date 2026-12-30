/* The clinic link with a stand-in database (no network): the therapist's device gets the child from the clinic and sends plan and
 * sessions; the parents open the private link, get the therapist's plan and send their practice; a locked app stays shut.
 * node tests/clinic.cjs [outputFolder] [chromium|webkit] */
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict'), { playwright, serve } = require('./serve.cjs');
const out = process.argv[2] || path.join(require('node:os').tmpdir(), 'sound-train'), only = process.argv[3]; fs.mkdirSync(out, { recursive: true });
// The database, with the same permissions as the clinic's rules for what this app uses.
const NAME = 'سارة', KEY = 'SARAKEYXX234', LINK = `https://hamada013.github.io/apps/#k=${KEY}`, until = new Date(Date.now() + 9e9).toISOString(), db = new Map();
function answer({ op, path: at, data, user }) {
    const owner = user && !user.isAnonymous, device = user && db.get(`devices/${user.uid}`), joined = !!device && db.get(`joinCodes/${device.code}`)?.valid, [place, id, sub] = at.split('/');
    const may = owner || (place === 'joinCodes' ? op === 'get' && user : place === 'devices' ? id === user?.uid && (op === 'get' || op === 'set' && !device) : place === 'children' ? joined && device.children.includes(id) && (!sub ? op === 'get' : op === 'set' ? at.endsWith('_' + user.uid) : true) : false);
    if (!may) return { denied: true }; if (op === 'set') db.set(at, data); if (op === 'delete') db.delete(at); const deep = at.split('/').length + 1;
    return op === 'list' ? { list: [...db].filter(([p]) => p.startsWith(at + '/') && p.split('/').length === deep).map(([p, d]) => [p.split('/').at(-1), d]) } : { data: db.get(at) };
}
const SDK = {
    app: 'export const getApps=()=>[],getApp=()=>({}),initializeApp=()=>({});',
    auth: `const K='stand-in-user',me=()=>JSON.parse(localStorage.getItem(K));export const getAuth=()=>({authStateReady:async()=>{},get currentUser(){return me()}});export const signInAnonymously=async()=>{localStorage.setItem(K,JSON.stringify({uid:'parent1',isAnonymous:true}));return{user:me()}};export class GoogleAuthProvider{setCustomParameters(){}};export const signInWithPopup=async()=>{localStorage.setItem(K,JSON.stringify({uid:'owner1',isAnonymous:false}))};export const signInWithRedirect=async()=>{},getRedirectResult=async()=>null,signOut=async()=>localStorage.removeItem(K);`,
    firestore: `const call=async(op,path,data)=>{const r=await(await fetch('/stand-in',{method:'POST',body:JSON.stringify({op,path,data,user:JSON.parse(localStorage.getItem('stand-in-user'))})})).json();if(r.denied)throw Object.assign(Error('denied '+op+' '+path),{code:'permission-denied'});return r};const snap=(id,d)=>({id,exists:()=>!!d,data:()=>d});export const getFirestore=()=>({}),doc=(_,...p)=>p.join('/'),collection=(_,...p)=>p.join('/'),getDoc=async p=>snap(p.split('/').at(-1),(await call('get',p)).data),getDocs=async p=>({docs:(await call('list',p)).list.map(([id,d])=>snap(id,d))}),setDoc=(p,d)=>call('set',p,d),deleteDoc=p=>call('delete',p);`
};
async function device(browser, port) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce' }), page = await context.newPage(), errors = []; page.setDefaultTimeout(8000);
    // The start screen reloads the app once after signing in; WebKit reports a request cut off by that reload as an error.
    page.on('pageerror', e => { if (!/stand-in due to access control checks/.test(e.message)) errors.push(e.message); });
    await page.route(/^https?:\/\/(?!localhost)/, route => { const sdk = /firebase-(app|auth|firestore)\.js/.exec(route.request().url()); return sdk ? route.fulfill({ contentType: 'text/javascript', headers: { 'Access-Control-Allow-Origin': '*' }, body: SDK[sdk[1]] }) : route.abort(); });
    await page.goto(`http://localhost:${port}/`); await page.waitForSelector('.speech-entry'); return { page, errors, context };
}
const session = (id, by) => ({ id, date: new Date().toISOString(), mode: 'road', goal: 'sentence-1', station: 'sentence', level: 'easy', by, records: [{ k: 'sentence-1-x', s: 'sentence', p: 1, ok: 1, n: 0 }] });
async function run(name, port) {
    db.clear(); db.set('children/kid1', { name: NAME, code: '123459', apps: ['taffaha'], gender: 'female', until }); db.set(`joinCodes/${KEY}`, { all: false, children: ['kid1'], role: 'parents', valid: true });
    const browser = await playwright[name].launch(), t = await device(browser, port);
    // The therapist signs in: the child of the clinic is there by itself, and the plan and session go to the clinic.
    await t.page.click('.speech-entry [data-therapist]'); await t.page.fill('.speech-entry [data-key]', '013'); await t.page.waitForTimeout(600); await t.page.tap('.home .bar [data-lock]'); await t.page.fill('.voc-therapist input', '013'); await t.page.tap('.voc-therapist [type=submit]'); await t.page.evaluate(() => SpeechSync.signInOwner()); await t.page.evaluate(() => SpeechSync.run()); await t.page.waitForTimeout(300);
    await t.page.tap('.foot [data-accounts]'); await t.page.screenshot({ path: `${out}/${name}-clinic-accounts.png` }); const row = t.page.locator('#account-list').getByText(NAME).first(); await row.tap(); await t.page.waitForTimeout(500); assert.equal(await t.page.evaluate(() => TaffahaProgress.active()?.name), NAME); assert.match(await t.page.locator('.home .hello').innerText(), new RegExp(NAME)); await t.page.evaluate(([n, s]) => { PlanAuto.run(); TaffahaProgress.saveSession(s); SuiteChild.sentHome('taffaha', TaffahaProgress.active().id, 'رسالة'); return SpeechSync.run(); }, [NAME, session('t1', 'therapist')]); await t.page.waitForTimeout(300);
    const mine = db.get('children/kid1/records/taffaha_owner1'); assert.equal(mine?.app, 'taffaha'); const sent = JSON.parse(mine.data); assert.equal(sent.taffaha.sessions.length, 1); assert.ok(sent.taffaha.intervention.goals.length > 3, 'the plan is in the clinic'); await t.page.screenshot({ path: `${out}/${name}-clinic-therapist.png` });
    // The parents: the private link, the welcome card, their own child only, nothing of the therapist.
    const p = await device(browser, port); await p.page.evaluate(l => { location.hash = 'k=' + /[A-HJ-NP-Z2-9]{12}/.exec(l)[0]; location.reload(); }, LINK); await p.page.waitForTimeout(1500); await p.page.waitForTimeout(1600); await p.page.screenshot({ path: `${out}/${name}-clinic-welcome.png` }); const welcome = p.page.locator('.speech-welcome button'); if (await welcome.count()) await welcome.first().tap(); await p.page.waitForTimeout(400);
    assert.equal(await p.page.locator('.speech-entry').count(), 0); assert.equal(await p.page.evaluate(() => TaffahaProgress.active()?.name), NAME); assert.equal(await p.page.locator('#app [data-lock],#app [data-tools],#app [data-accounts]').count(), 0); assert.match(await p.page.locator('.home').innerText(), new RegExp(NAME)); assert.equal(await p.page.evaluate(() => SuiteChild.active().gender), 'female');
    await p.page.evaluate(s => { TaffahaProgress.saveSession(s); return SpeechSync.run(); }, session('p1', 'parents')); await p.page.waitForTimeout(300); const home = db.get('children/kid1/records/taffaha_parent1'); assert.equal(home?.role, 'parents'); assert.equal(JSON.parse(home.data).taffaha.sessions.at(-1).id, 'p1'); assert.ok(!home.data.includes('data:image'));
    // The therapist switches the app off: the family sees a message, and nothing of the app.
    db.set('children/kid1', { ...db.get('children/kid1'), apps: [], locked: ['taffaha'] }); await p.page.evaluate(() => SpeechSync.run()).catch(() => {}); await p.page.reload(); await p.page.waitForTimeout(1500); await p.page.screenshot({ path: `${out}/${name}-clinic-locked.png` }); assert.match(await p.page.locator('dialog[open]').last().innerText(), /مقفل/);
    assert.deepEqual([...t.errors, ...p.errors], []); await browser.close(); console.log('ok', name, 'clinic');
}
serve(answer).then(async ({ server, port }) => { for (const name of ['chromium', 'webkit']) if (!only || only === name) try { await run(name, port); } catch (error) { console.error('FAIL', name, String(error.stack).split('\n').filter(x => !/node_modules|node:/.test(x)).slice(0, 7).join('\n')); process.exitCode = 1; } server.close(); process.exit(); });
