/**
 * Toman Tracker — Google Apps Script backend
 *
 * SETUP:
 * 1. Create a new Google Sheet.
 * 2. Rename the first tab to exactly: Transactions
 * 3. In row 1, add these headers (exact spelling):
 *    Date | Type | Amount | Category | Subcategory | Person | Description
 * 4. In the Sheet, go to Extensions > Apps Script.
 * 5. Delete any placeholder code and paste this whole file in.
 * 6. Click Deploy > New deployment.
 *    - Type: Web app
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 7. Copy the Web App URL it gives you.
 * 8. Paste that URL into the website's Settings (gear icon).
 */

const SHEET_NAME = 'Transactions';

function getSheet_() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sheet) throw new Error('Sheet tab "' + SHEET_NAME + '" not found.');
  return sheet;
}

function doGet(e) {
  const sheet = getSheet_();
  const data = sheet.getDataRange().getValues();
  if (data.length < 2) {
    return jsonResponse_([]);
  }
  const headers = data.shift();
  const rows = data
    .filter(row => row.some(cell => cell !== '' && cell !== null))
    .map(row => {
      const obj = {};
      headers.forEach((h, i) => { obj[h] = row[i]; });
      return obj;
    });
  return jsonResponse_(rows);
}

function doPost(e) {
  const sheet = getSheet_();
  const body = JSON.parse(e.postData.contents);
  sheet.appendRow([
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

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
