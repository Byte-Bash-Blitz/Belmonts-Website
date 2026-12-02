/**
 * Google Apps Script backend for The Belmonts · Project Showcase (register.html)
 *
 * Setup (takes ~2 minutes):
 * 1. Open https://sheets.new to create a Google Sheet (name it e.g. "Belmonts Showcase Registrations").
 * 2. Click Extensions -> Apps Script.
 * 3. Delete any starter code in Code.gs and paste this entire file, then Save.
 * 4. Optional: select `setupSheet` in the top toolbar and click Run once to create the headers and authorize permissions.
 * 5. Click Deploy -> New deployment -> Select type: Web app.
 *    - Description: Belmonts Showcase Registration
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 6. Click Deploy, copy the Web App URL (ends with /exec), and paste it into
 *    GOOGLE_SCRIPT_URL inside register.html.
 *
 * Tip: In Google Sheets you can click File -> Download -> Microsoft Excel (.xlsx)
 * at any time to export the live sheet as an Excel workbook.
 */

var SHEET_NAME = 'Registrations';
var HEADERS = [
  'Timestamp',
  'Name',
  'Clan',
  'Time Slot',
  'Teammate',
  'Project Title',
  'Git URL',
  'Joined Showcase'
];

function setupSheet() {
  getOrCreateSheet_();
}

function getOrCreateSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    var first = ss.getSheets()[0];
    if (first && first.getLastRow() === 0 && first.getName() === 'Sheet1') {
      first.setName(SHEET_NAME);
      sheet = first;
    } else {
      sheet = ss.insertSheet(SHEET_NAME);
    }
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet
      .getRange(1, 1, 1, HEADERS.length)
      .setFontWeight('bold')
      .setBackground('#1c1710')
      .setFontColor('#d3a85f');
  }
  return sheet;
}

function safeCell_(value) {
  var str = String(value == null ? '' : value).trim();
  if (/^[=+\-@]/.test(str)) {
    return "'" + str;
  }
  return str;
}

function jsonResponse_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var data = {};
  if (e && e.postData && e.postData.contents) {
    try {
      data = JSON.parse(e.postData.contents);
    } catch (parseErr) {
      data = e.parameter || {};
    }
  } else if (e && e.parameter) {
    data = e.parameter;
  }

  var name = String(data.name || '').trim();
  var clan = String(data.clan || '').trim();
  var slot = String(data.slot || '').trim();
  var teammate = String(data.teammate || '').trim();
  var title = String(data.title || '').trim();
  var git = String(data.git || '').trim();
  var joined = String(data.joined || 'Yes').trim();

  if (!name || !clan || !slot || !title || !/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(git)) {
    return jsonResponse_({
      ok: false,
      error: 'Missing or invalid registration fields.'
    });
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheet = getOrCreateSheet_();
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var formattedTime = Utilities.formatDate(
      new Date(),
      ss.getSpreadsheetTimeZone(),
      'yyyy-MM-dd HH:mm:ss'
    );

    sheet.appendRow([
      formattedTime,
      safeCell_(name),
      safeCell_(clan),
      safeCell_(slot),
      safeCell_(teammate),
      safeCell_(title),
      git,
      safeCell_(joined)
    ]);

    return jsonResponse_({
      ok: true,
      row: sheet.getLastRow(),
      timestamp: formattedTime
    });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: err && err.message ? err.message : String(err)
    });
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  try {
    var sheet = getOrCreateSheet_();
    var lastRow = sheet.getLastRow();
    if (lastRow <= 1) {
      return jsonResponse_({ ok: true, rows: [] });
    }
    var values = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getDisplayValues();
    var rows = values
      .filter(function (r) {
        return r.some(function (cell) {
          return String(cell).trim() !== '';
        });
      })
      .map(function (r) {
        return {
          timestamp: r[0],
          name: r[1],
          clan: r[2],
          slot: r[3],
          teammate: r[4],
          title: r[5],
          git: r[6],
          joined: r[7]
        };
      });
    return jsonResponse_({ ok: true, rows: rows });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: err && err.message ? err.message : String(err)
    });
  }
}
