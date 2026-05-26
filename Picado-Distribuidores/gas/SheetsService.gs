function getSpreadsheet() {
  if (CONFIG.SPREADSHEET_ID === 'REEMPLAZAR_CON_TU_SPREADSHEET_ID') {
    throw new Error('Configura CONFIG.SPREADSHEET_ID en Config.gs');
  }

  return SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
}

function getSheet(name) {
  const spreadsheet = getSpreadsheet();
  let sheet = spreadsheet.getSheetByName(name);

  if (!sheet) {
    sheet = spreadsheet.insertSheet(name);
  }

  return sheet;
}

function getHeaders(sheet) {
  const lastColumn = Math.max(sheet.getLastColumn(), 1);
  const headerValues = sheet.getRange(1, 1, 1, lastColumn).getValues()[0];
  return headerValues.map((h) => String(h || '').trim()).filter(Boolean);
}

function ensureHeaders(sheetName, headers) {
  const sheet = getSheet(sheetName);
  const currentHeaders = getHeaders(sheet);

  if (currentHeaders.length === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    return headers;
  }

  return currentHeaders;
}

function appendRecordByHeaders(sheetName, record, requiredHeaders) {
  const headers = ensureHeaders(sheetName, requiredHeaders);
  const sheet = getSheet(sheetName);

  const row = headers.map((header) => (record[header] !== undefined ? record[header] : ''));
  sheet.appendRow(row);

  return row;
}