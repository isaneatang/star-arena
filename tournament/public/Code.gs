// Star Tournament · PUBLIC app (Code.gs)
// This project can only READ the Sheet. It has no function that changes data.
// Replace PASTE_YOUR_SHEET_ID_HERE with your Sheet's ID.

const SHEET_ID = 'PASTE_YOUR_SHEET_ID_HERE';

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Star Tournament')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function readJson_() {
  const sh = SpreadsheetApp.openById(SHEET_ID).getSheetByName('State');
  if (!sh || sh.getLastRow() < 1) return '';
  return sh.getRange(1, 1, sh.getLastRow(), 1).getValues().map(r => r[0]).join('');
}

// Cached for 60 seconds so many viewers do not slow the Sheet down.
function getState() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('s1');
  if (hit !== null) return hit;
  let j = readJson_();
  if (j) {
    try { const o = JSON.parse(j); delete o.log; j = JSON.stringify(o); } catch (e) { j = ''; }
  }
  if (j.length < 90000) cache.put('s1', j, 60);
  return j;
}
