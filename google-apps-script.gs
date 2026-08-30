/**
 * Toman Tracker — Google Apps Script backend
 *
 * SETUP:
 * 1. Create a new Google Sheet.
 * 2. Rename the first tab to exactly: Transactions
 * 3. In row 1, add these headers (exact spelling):
 *    Id | Date | Type | Amount | Category | Subcategory | Person | Description
 * 4. Add a second tab named exactly: Todos
 * 5. In row 1 of the Todos tab, add these headers (exact spelling):
 *    Id | CreatedAt | When | Who | Title | Description | Category | Done
 * 6. In the Sheet, go to Extensions > Apps Script.
 * 7. Delete any placeholder code and paste this whole file in.
 * 8. Click Deploy > New deployment.
 *    - Type: Web app
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 9. Copy the Web App URL it gives you.
 * 10. Paste that URL into the website's Settings (gear icon).
 */

const SHEET_NAME = 'Transactions';
const TODOS_SHEET_NAME = 'Todos';

function getSheet_(name) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sheet) throw new Error('Sheet tab "' + name + '" not found.');
  return sheet;
}

function readSheet_(name) {
  const sheet = getSheet_(name);
  const data = sheet.getDataRange().getValues();
  if (data.length < 2) return [];
  const headers = data.shift();
  return data
    .filter(row => row.some(cell => cell !== '' && cell !== null))
    .map(row => {
      const obj = {};
      headers.forEach((h, i) => { obj[h] = row[i]; });
      return obj;
    });
}

function doGet(e) {
  const type = e.parameter && e.parameter.type;
  if (type === 'todo') {
    return jsonResponse_(readSheet_(TODOS_SHEET_NAME));
  }
  return jsonResponse_(readSheet_(SHEET_NAME));
}

function doPost(e) {
  const body = JSON.parse(e.postData.contents);
  if (body.resource === 'todo') {
    return handleTodoPost_(body);
  }
  if (body.action === 'delete') {
    const sheet = getSheet_(SHEET_NAME);
    const row = findRowById_(sheet, body.id);
    if (row > 0) sheet.deleteRow(row);
    return jsonResponse_({ status: 'ok' });
  }

  const sheet = getSheet_(SHEET_NAME);
  sheet.appendRow([
    body.id || String(Date.now()),
    body.date || new Date().toISOString(),
    body.type || '',
    Number(body.amount) || 0,
    body.category || '',
    body.subcategory || '',
    body.person || '',
    body.description || '',
  ]);
  return jsonResponse_({ status: 'ok' });
}

function handleTodoPost_(body) {
  const sheet = getSheet_(TODOS_SHEET_NAME);
  const action = body.action || 'add';

  if (action === 'add') {
    sheet.appendRow([
      body.id || String(Date.now()),
      body.createdAt || new Date().toISOString(),
      body.when || '',
      body.who || '',
      body.title || '',
      body.description || '',
      body.category || '',
      body.done ? 'TRUE' : 'FALSE',
    ]);
  } else if (action === 'toggle') {
    const row = findRowById_(sheet, body.id);
    if (row > 0) sheet.getRange(row, 8).setValue(body.done ? 'TRUE' : 'FALSE');
  } else if (action === 'delete') {
    const row = findRowById_(sheet, body.id);
    if (row > 0) sheet.deleteRow(row);
  }

  return jsonResponse_({ status: 'ok' });
}

function findRowById_(sheet, id) {
  if (sheet.getLastRow() < 2) return -1;
  const ids = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === String(id)) return i + 2;
  }
  return -1;
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
