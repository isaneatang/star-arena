// Star Tournament · ADMIN app (Code.gs)
// Paste this into the Apps Script project attached to your data Sheet.
// 1) Replace PASTE_YOUR_SHEET_ID_HERE with your Sheet's ID.
// 2) Add admin passwords in Project Settings > Script properties (see SETUP.md).

const SHEET_ID = 'PASTE_YOUR_SHEET_ID_HERE';
const CHUNK = 30000;

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Star Tournament · Admin')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function ss_() { return SpreadsheetApp.openById(SHEET_ID); }

function readJson_() {
  const sh = ss_().getSheetByName('State');
  if (!sh || sh.getLastRow() < 1) return '';
  return sh.getRange(1, 1, sh.getLastRow(), 1).getValues().map(r => r[0]).join('');
}

function writeJson_(j) {
  const ss = ss_();
  const sh = ss.getSheetByName('State') || ss.insertSheet('State');
  const rows = [];
  for (let i = 0; i < j.length; i += CHUNK) rows.push([j.slice(i, i + CHUNK)]);
  sh.clearContents();
  sh.getRange(1, 1, rows.length, 1).setValues(rows);
}

function getState() { return readJson_(); }

// Returns the admin's name if the password is right, otherwise ''.
function checkPw_(pw) {
  const cache = CacheService.getScriptCache();
  const fails = Number(cache.get('fails') || 0);
  if (fails >= 8) throw new Error('Too many wrong attempts. Try again in 10 minutes.');
  let admins = {};
  try { admins = JSON.parse(PropertiesService.getScriptProperties().getProperty('ADMINS') || '{}'); } catch (e) {}
  for (const name in admins) {
    if (admins[name] && String(pw) === String(admins[name])) { cache.remove('fails'); return name; }
  }
  cache.put('fails', String(fails + 1), 600);
  return '';
}

function verifyPin(pw) { return checkPw_(pw); }

function saveState(json, baseV, pw) {
  const name = checkPw_(pw);
  if (!name) throw new Error('Wrong password.');
  if (typeof json !== 'string' || json.length > 900000) throw new Error('The data is too large.');
  let o;
  try { o = JSON.parse(json); } catch (e) { throw new Error('Invalid data.'); }
  if (!o || !Array.isArray(o.T) || !Array.isArray(o.gm) || typeof o.ko !== 'object') throw new Error('Invalid data.');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const cur = readJson_();
    let old = null;
    if (cur) { try { old = JSON.parse(cur); } catch (e) {} }
    const v = old ? (old.v || 0) : 0;
    if (Number(baseV || 0) !== v) throw new Error('Someone else saved changes first. Reload the page to see them.');
    const why = destructive_(old, o);
    if (why) { needOwner_(name); snapshot_(cur, name, why); }
    o.v = v + 1;
    writeJson_(JSON.stringify(o));
    try { writeViews_(o); } catch (e) {}
    return { v: o.v };
  } finally {
    lock.releaseLock();
  }
}

// Readable copies of the data. They are rewritten after every save.
function writeViews_(o) {
  const ss = ss_();
  const nm = i => (o.T[i] ? o.T[i].n : '');
  const put = (name, rows) => {
    const sh = ss.getSheetByName(name) || ss.insertSheet(name);
    sh.clearContents();
    if (rows.length) sh.getRange(1, 1, rows.length, rows[0].length).setValues(rows);
  };
  const wd = new Set(o.wd || []);
  put('Teams', [['Slot', 'Team', 'Players', 'Type', 'Status']].concat(
    o.T.map((t, i) => [i + 1, t.n, t.p.join(' + '), t.p.length === 1 ? 'Solo' : 'Duo', wd.has(i) ? 'Withdrawn' : 'Active'])));
  put('Fixtures', [['Group', 'Round', 'Team A', 'Team B', 'Score A', 'Score B', 'Walkover', 'Time']].concat(
    o.gm.map(m => [m.g + 1, m.rd, nm(m.a), nm(m.b), m.sa, m.sb,
      m.wo === 'a' ? nm(m.a) + ' wins' : m.wo === 'b' ? nm(m.b) + ' wins' : '', m.tm || ''])));
  put('Tiebreakers', [['Group', 'Team A', 'Team B', 'Score A', 'Score B', 'Walkover', 'Time']].concat(
    (o.tb || []).map(m => [m.g === 'x' ? 'Runners-up' : m.g + 1, nm(m.a), nm(m.b), m.sa, m.sb, m.wo || '', m.tm || ''])));
  put('Knockout', [['Match', 'Score A', 'Score B', 'Walkover', 'Time']].concat(
    Object.keys(o.ko || {}).map(k => [k, o.ko[k].sa, o.ko[k].sb, o.ko[k].wo || '', o.ko[k].tm || ''])));
  put('Winners', [['Week', 'Champion', 'Teams']].concat((o.hist || []).map(h => [h.wk, h.champ, h.n])));
  put('Log', [['Time', 'Admin', 'Action']].concat((o.log || []).map(l => [l.ts || '', l.w, l.x])));
  put('Rules', [['Rules and regulations']].concat(String(o.rules || '').split('\n').map(l => [l])));
  const info = ss.getSheetByName('READ ME') || ss.insertSheet('READ ME', 0);
  info.clearContents();
  info.getRange(1, 1, 4, 1).setValues([
    ['Star Tournament data. The admin app rewrites these tabs after every change.'],
    ['Do not edit them by hand, because edits are overwritten. Make changes in the admin panel.'],
    ['The State tab is the master copy. Do not delete it. The Backups tab keeps automatic snapshots. Use File > Make a copy for a full backup.'],
    ['Last updated: ' + new Date()]]);
}

// ---- Safety: automatic backups and owner-only destructive actions ----
function results_(o) {
  let n = 0;
  const has = m => m && (m.sa !== '' && m.sa !== undefined || m.sb !== '' && m.sb !== undefined || m.wo);
  (o.gm || []).forEach(m => { if (has(m)) n++; });
  (o.tb || []).forEach(m => { if (has(m)) n++; });
  Object.keys(o.ko || {}).forEach(k => { if (has(o.ko[k])) n++; });
  return n;
}

// Returns a reason when a save closes a week or wipes results, otherwise ''.
function destructive_(a, b) {
  if (!a) return '';
  if (a.wk !== b.wk) return 'Before week ' + a.wk + ' was closed';
  if (results_(a) > 0 && results_(b) === 0) return 'Before the results of week ' + a.wk + ' were cleared';
  return '';
}

// If the OWNERS script property lists names, only those admins may do destructive things.
function needOwner_(name) {
  let owners = [];
  try { owners = JSON.parse(PropertiesService.getScriptProperties().getProperty('OWNERS') || '[]'); } catch (e) {}
  if (owners.length && owners.indexOf(name) < 0) throw new Error('Only an owner can start a new week, clear results or restore a backup.');
}

function snapshot_(json, name, reason) {
  if (!json) return;
  const ss = ss_();
  const sh = ss.getSheetByName('Backups') || ss.insertSheet('Backups');
  const parts = [];
  for (let i = 0; i < json.length; i += CHUNK) parts.push(json.slice(i, i + CHUNK));
  const row = [new Date().toISOString(), name, reason].concat(parts);
  sh.getRange(sh.getLastRow() + 1, 1, 1, row.length).setValues([row]);
  const extra = sh.getLastRow() - 30;
  if (extra > 0) sh.deleteRows(1, extra);
}

function listBackups(pw) {
  if (!checkPw_(pw)) throw new Error('Wrong password.');
  const sh = ss_().getSheetByName('Backups');
  if (!sh || sh.getLastRow() < 1) return [];
  return sh.getRange(1, 1, sh.getLastRow(), 3).getValues()
    .map(r => ({ id: String(r[0]), admin: r[1], reason: r[2], time: String(r[0]).replace('T', ' ').slice(0, 16) + ' UTC' }))
    .reverse();
}

function restoreBackup(pw, id, baseV) {
  const name = checkPw_(pw);
  if (!name) throw new Error('Wrong password.');
  needOwner_(name);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = ss_().getSheetByName('Backups');
    if (!sh || sh.getLastRow() < 1) throw new Error('No backups found.');
    const rows = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getValues();
    const row = rows.filter(r => String(r[0]) === String(id))[0];
    if (!row) throw new Error('That backup no longer exists.');
    const o = JSON.parse(row.slice(3).join(''));
    const cur = readJson_();
    let v = 0;
    if (cur) { try { v = JSON.parse(cur).v || 0; } catch (e) {} }
    if (Number(baseV || 0) !== v) throw new Error('Someone else saved changes first. Reload the page and try again.');
    snapshot_(cur, name, 'Before a backup was restored');
    o.v = v + 1;
    const out = JSON.stringify(o);
    writeJson_(out);
    try { writeViews_(o); } catch (e) {}
    return { v: o.v, json: out };
  } finally {
    lock.releaseLock();
  }
}
