const EXPECTED_HEADERS = [
  'Student_ID',
  'Created_At',
  'Student_Name',
  'Guardian_Name',
  'Mobile_Verified',
  'Education_Level',
  'Category',
  'Course_Class_Trade',
  'Year_Semester',
  'District',
  'Mandal',
  'Institution_Name',
  'Institution_Type',
  'Medium',
  'Guardian_Consent',
  'Account_Status',
  'Photo_Reference_ID',
];

function doPost(event) {
  try {
    const body = JSON.parse(event.postData.contents);
    const properties = PropertiesService.getScriptProperties();
    const expectedSecret = properties.getProperty('SHEETS_SHARED_SECRET');
    const spreadsheetId = properties.getProperty('SPREADSHEET_ID');

    if (!expectedSecret || !spreadsheetId || !constantTimeEqual_(body.secret, expectedSecret)) {
      return respond_({ ok: false, error: 'UNAUTHORIZED' });
    }
    if (body.tab !== 'Student_Registration' || !body.data) {
      return respond_({ ok: false, error: 'INVALID_REQUEST' });
    }

    const values = EXPECTED_HEADERS.map(function (header) {
      return safeCell_(body.data[header]);
    });
    if (!values[0]) return respond_({ ok: false, error: 'MISSING_STUDENT_ID' });
    if (values[4] !== 'Not verified') return respond_({ ok: false, error: 'INVALID_VERIFICATION_STATUS' });

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
      const sheet = spreadsheet.getSheetByName('Student_Registration');
      if (!sheet) return respond_({ ok: false, error: 'TAB_NOT_FOUND' });

      if (sheet.getLastRow() === 0) {
        sheet.getRange(1, 1, 1, EXPECTED_HEADERS.length).setValues([EXPECTED_HEADERS]);
      }
      const currentHeaders = sheet.getRange(1, 1, 1, EXPECTED_HEADERS.length).getValues()[0];
      if (EXPECTED_HEADERS.some(function (header, index) { return currentHeaders[index] !== header; })) {
        return respond_({ ok: false, error: 'HEADER_MISMATCH' });
      }

      const rowCount = sheet.getLastRow();
      const ids = rowCount > 1 ? sheet.getRange(2, 1, rowCount - 1, 1).getDisplayValues() : [];
      const existingIndex = ids.findIndex(function (row) { return row[0] === values[0]; });
      if (existingIndex >= 0) {
        sheet.getRange(existingIndex + 2, 1, 1, EXPECTED_HEADERS.length).setValues([values]);
        return respond_({ ok: true, action: 'updated' });
      }

      sheet.getRange(rowCount + 1, 1, 1, EXPECTED_HEADERS.length).setValues([values]);
      return respond_({ ok: true, action: 'inserted' });
    } finally {
      lock.releaseLock();
    }
  } catch (error) {
    console.error('Student registration sync failed.', error);
    return respond_({ ok: false, error: 'SYNC_FAILED' });
  }
}

function safeCell_(value) {
  const text = value == null ? '' : String(value);
  return /^[\u0000-\u0020]*[=+\-@]/.test(text) ? "'" + text : text;
}

function constantTimeEqual_(actual, expected) {
  if (typeof actual !== 'string' || typeof expected !== 'string' || actual.length !== expected.length) return false;
  let difference = 0;
  for (let index = 0; index < actual.length; index += 1) {
    difference |= actual.charCodeAt(index) ^ expected.charCodeAt(index);
  }
  return difference === 0;
}

function respond_(value) {
  return ContentService.createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}
