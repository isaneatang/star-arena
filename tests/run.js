// End-to-end checks for the tournament apps. Runs the real Code.gs and Index.html files
// against an in-memory fake of Google Sheets and Apps Script. Run: node tests/run.js
const fs = require('fs'), path = require('path');
const T = path.join(__dirname, '..', 'tournament');

// ---- fake Google Sheet and Apps Script services ----
const sheets = {};
const mkSheet = () => {
  const g = [];
  return {
    getLastRow: () => g.length,
    getLastColumn: () => g.reduce((m, r) => Math.max(m, (r || []).length), 0),
    clearContents: () => { g.length = 0; },
    deleteRows: (s, n) => { g.splice(s - 1, n); },
    getRange: (r, c, nr, nc) => ({
      getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) =>
        (g[r - 1 + i] && g[r - 1 + i][c - 1 + j] !== undefined) ? g[r - 1 + i][c - 1 + j] : '')),
      setValues: v => v.forEach((row, i) => { g[r - 1 + i] = g[r - 1 + i] || []; row.forEach((x, j) => { g[r - 1 + i][c - 1 + j] = x; }); })
    })
  };
};
const ss = { getSheetByName: n => sheets[n] || null, insertSheet: n => (sheets[n] = mkSheet()) };
const props = { ADMINS: JSON.stringify({ 'Admin 1': 'pw1', 'Admin 2': 'pw2' }) };

function server(file, names) {
  const cache = {}, vm = require('vm');
  const ctx = {
    SpreadsheetApp: { openById: () => ss },
    CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = v; }, remove: k => { delete cache[k]; } }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null }) },
    HtmlService: { createHtmlOutputFromFile: () => ({ setTitle() { return this; }, addMetaTag() { return this; } }) }
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(T, file, 'Code.gs'), 'utf8') + '\n;this.__fn={' + names + '}', ctx);
  return ctx.__fn;
}
const admin = server('admin', 'getState,verifyPin,saveState,listBackups,restoreBackup');
const pubServer = () => server('public', 'getState');

function client(which, srv, test) {
  const code = fs.readFileSync(path.join(T, which, 'Index.html'), 'utf8').match(/<script>([\s\S]*)<\/script>/)[1];
  const els = {}, H = {};
  const mk = () => ({ classList: { toggle() {}, add() {}, remove() {}, contains() { return false; } }, style: {}, value: '', textContent: '', disabled: false, dataset: {}, focus() {}, scrollIntoView() {}, set innerHTML(v) { this._h = v; }, get innerHTML() { return this._h || ''; } });
  const doc = { getElementById: id => els[id] || (els[id] = mk()), addEventListener(t, f) { H[t] = f; }, querySelectorAll: () => [], hidden: false };
  const mkRun = (ok, fail) => new Proxy({}, { get: (t, p) => {
    if (p === 'withSuccessHandler') return f => mkRun(f, fail);
    if (p === 'withFailureHandler') return f => mkRun(ok, f);
    return (...a) => { try { const r = srv[p](...a); ok && ok(r); } catch (e) { fail && fail(e); } };
  } });
  const fn = new Function('google', 'document', 'setInterval', 'H', code + '\n' + test + '\n;return typeof out!=="undefined"?out:null;');
  return fn({ script: { run: mkRun(null, null) } }, doc, () => {}, H);
}

let fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const handles = `const chg=(cls,ds,v)=>H.change({target:{classList:{contains:c=>c===cls},dataset:ds,value:v}});
  const click=(sel,extra)=>{const el=Object.assign({id:"",dataset:{},closest:s=>s===sel?el:null},extra||{});H.click({target:el})};`;

// 1. Sign in, register, draw and play a full knockout week
const a1 = client('admin', admin, handles + `
  $("pw").value="bad";$("go").onclick();const badMsg=$("gn").textContent;
  $("pw").value="pw1";$("go").onclick();
  $("bk").value=Array.from({length:8},(_,i)=>"T"+(i+1)+"|a"+i+"|b"+i).join("\\n");$("bka").onclick();
  $("rg").onclick();
  for(let r=0;r<3;r++)bracket()[r].forEach(m=>{if(m.a>=0&&m.b>=0){chg("sc",{k:m.k,s:"a"},"4");chg("sc",{k:m.k,s:"b"},"2")}});
  const out={S,$,H,chg,click,champ,nm,commit,lg,badMsg};`);
ok(a1.badMsg === 'Wrong password.', 'wrong password is refused');
ok(a1.S.auth === 'Admin 1', 'admin signs in');
ok(a1.S.n === 8 && a1.S.fmt === 'ko', 'bulk add registers 8 teams and Auto picks knockout');
ok(a1.champ() >= 0, 'a knockout week produces a champion');
const champName = a1.nm(a1.champ());
ok(JSON.parse(admin.getState()).v >= 3, 'changes were saved to the Sheet');

// 2. Public page reads the same data and cannot edit
const p1 = client('public', pubServer(), 'const out={S,$};');
ok(p1.S.n === 8 && p1.S.log.length === 0, 'public page loads the data without the admin log');
ok(p1.$('stats').innerHTML.includes('Complete'), 'public page shows the stage as Complete');
ok(!p1.$('ko').innerHTML.includes('<input'), 'public page has no score inputs');

// 3. Start next week (needs two taps), champion saved
a1.$('nw').onclick();
ok(a1.S.wk === 1, 'one tap does not start the next week');
a1.$('nw').onclick();
ok(a1.S.wk === 2 && a1.S.hist[0].champ === champName && a1.S.reg, 'second tap saves the champion and reopens registration');
const p2 = client('public', pubServer(), 'const out={S,$};');
ok(p2.$('pwn').innerHTML.includes('Week 1 champion') && p2.$('fmt').textContent.includes('Registration is open'), 'public page shows the previous winner and the registration message');

// 4. Two admins saving at once
const b1 = client('admin', admin, '$("pw").value="pw1";$("go").onclick();const out={S,$,commit,lg};');
const b2 = client('admin', admin, '$("pw").value="pw2";$("go").onclick();const out={S,$,commit,lg};');
b1.lg('first'); b1.commit(); b2.lg('second'); b2.commit();
ok(/Someone else saved/.test(b2.$('sv').textContent), 'a stale second save is refused');

// 5. Owner-only week closing, automatic backups and restore
props.OWNERS = JSON.stringify(['Admin 1']);
const o1 = client('admin', admin, handles + `$("pw").value="pw1";$("go").onclick();
  $("rg").onclick();chg("sc",{k:"r0m0",s:"a"},"3");chg("sc",{k:"r0m0",s:"b"},"1");const out={S,$,click};`);
ok(o1.S.ko.r0m0 && o1.S.ko.r0m0.sa === '3', 'owner enters a result in week 2');
const o2 = client('admin', admin, '$("pw").value="pw2";$("go").onclick();const out={S,$};');
o2.$('nw').onclick(); o2.$('nw').onclick();
ok(o2.S.wk === 2 && /Only an owner/.test(o2.$('sv').textContent), 'a non-owner cannot close the week, and the page reverts');
ok(JSON.parse(admin.getState()).ko.r0m0.sa === '3', 'the result is still on the server');
const before = sheets.Backups ? sheets.Backups.getLastRow() : 0;
o1.$('nw').onclick(); o1.$('nw').onclick();
ok(o1.S.wk === 3 && sheets.Backups.getLastRow() === before + 1, 'owner closes the week and a new backup is made automatically');
const list = admin.listBackups('pw1');
o1.click('[data-rb]', { dataset: { rb: list[0].id } }); o1.click('[data-rb]', { dataset: { rb: list[0].id } });
ok(o1.S.wk === 2 && o1.S.ko.r0m0.sa === '3', 'restoring the backup brings week 2 and its result back');
let denied = ''; try { admin.restoreBackup('pw2', list[0].id, 0); } catch (e) { denied = e.message; }
ok(/Only an owner/.test(denied), 'a non-owner cannot restore a backup');

console.log(fails ? '\n' + fails + ' check(s) FAILED' : '\nAll checks passed');
process.exit(fails ? 1 : 0);
