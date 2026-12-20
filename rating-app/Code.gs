// Star Rating web app backend. Paste into Code.gs of the Apps Script project
// attached to your Google Sheet (Extensions > Apps Script).

// REQUIRED: set your admin PIN. Without one, saving is disabled.
const PIN = '';

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Star Rating')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function checkPin_(pin) {
  if (!PIN) throw new Error('Set a PIN in Code.gs first.');
  if (String(pin || '') !== PIN) throw new Error('Wrong PIN.');
}

function verifyPin(pin) {
  return !!PIN && String(pin || '') === PIN;
}

function getData() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const lb = ss.getSheetByName('Leaderboard').getRange('A5:H34').getValues();
  const leaderboard = lb.filter(r => r[0] !== '').map(r => ({
    rank: r[0], name: r[1], rating: Math.round(r[2]),
    games: r[3], w: r[4], d: r[5], l: r[6], pct: Math.round(r[7] * 100)
  }));
  const players = ss.getSheetByName('Players').getRange('A5:A34').getValues()
    .map(r => String(r[0]).trim()).filter(String);
  const tz = ss.getSpreadsheetTimeZone();
  const m = ss.getSheetByName('Matches').getRange('A5:L504').getValues();
  const recent = m.filter(r => r[11] === 'OK').slice(-10).reverse().map(r => ({
    date: r[0] instanceof Date ? Utilities.formatDate(r[0], tz, 'MMM d') : '',
    a: r[1], b: r[2], ka: r[3], kb: r[4],
    da: Math.round(r[9] * 10) / 10, db: Math.round(r[10] * 10) / 10
  }));
  return { leaderboard: leaderboard, players: players, recent: recent };
}

function addPlayer(name, pin) {
  checkPin_(pin);
  name = String(name || '').trim().slice(0, 20);
  if (!name) throw new Error('Enter a name.');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Players');
    const vals = sh.getRange('A5:A34').getValues();
    if (vals.some(r => String(r[0]).trim().toLowerCase() === name.toLowerCase()))
      throw new Error('That player already exists.');
    const i = vals.findIndex(r => String(r[0]).trim() === '');
    if (i < 0) throw new Error('Player list is full (30).');
    sh.getRange(5 + i, 1).setValue(name);
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  return getData();
}

function addMatch(p1, p2, k1, k2, pin) {
  checkPin_(pin);
  k1 = Number(k1); k2 = Number(k2);
  if (!Number.isInteger(k1) || !Number.isInteger(k2) || k1 < 0 || k2 < 0)
    throw new Error('Kills must be whole numbers, 0 or more.');
  if (!p1 || !p2 || p1 === p2) throw new Error('Pick two different players.');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const names = ss.getSheetByName('Players').getRange('A5:A34').getValues()
      .map(r => String(r[0]).trim());
    if (names.indexOf(p1) < 0 || names.indexOf(p2) < 0)
      throw new Error('Player not found.');
    const sh = ss.getSheetByName('Matches');
    const col = sh.getRange('B5:B504').getValues();
    const i = col.findIndex(r => String(r[0]).trim() === '');
    if (i < 0) throw new Error('Matches sheet is full (500 rows).');
    sh.getRange(5 + i, 1, 1, 5).setValues([[new Date(), p1, p2, k1, k2]]);
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  return getData();
}
