/**
 * Google Apps Script backend for The Belmonts · Project Showcase (register.html)
 * Target Google Sheet:
 * https://docs.google.com/spreadsheets/d/1A7kBiUj0nUuBIuubOgvp6gSrz2XGtLf4hVetSUs0rjM/edit?gid=0#gid=0
 *
 * Setup inside that Google Sheet (~2 minutes):
 * 1. Open the Google Sheet link above.
 * 2. Click Extensions -> Apps Script.
 * 3. Delete any starter code in Code.gs, paste this entire file, and Save.
 * 4. Optional: select `setupSheet` in the toolbar and click Run once to create headers and authorize permissions.
 * 5. Click Deploy -> New deployment -> Select type: Web app.
 *    - Description: Belmonts Showcase Registration
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 6. Click Deploy, copy the Web App URL (ends with /exec), and paste it into
 *    GOOGLE_SCRIPT_URL inside register.html.
 */

var SPREADSHEET_ID = '1A7kBiUj0nUuBIuubOgvp6gSrz2XGtLf4hVetSUs0rjM';
var TARGET_GID = 0;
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
  getTargetSheet_();
}

function getSpreadsheet_() {
  return SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.openById(SPREADSHEET_ID);
}

function getTargetSheet_() {
  var ss = getSpreadsheet_();
  var sheets = ss.getSheets();
  var sheet = null;
  for (var i = 0; i < sheets.length; i++) {
    if (sheets[i].getSheetId() === TARGET_GID) {
      sheet = sheets[i];
      break;
    }
  }
  if (!sheet) {
    sheet = sheets[0];
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet
      .getRange(1, 1, 1, HEADERS.length)
      .setFontWeight('bold')
      .setBackground('#1c1710')
      .setFontColor('#d3a85f');
    sheet.autoResizeColumns(1, HEADERS.length);
  }
  return { ss: ss, sheet: sheet };
}

function safeCell_(value) {
  var str = String(value == null ? '' : value).trim();
  if (/^[=+\-@]/.test(str)) {
    return "'" + str;
  }
  return str;
}

function mapHeaderKey_(header) {
  var h = String(header || '').toLowerCase().trim();
  if (!h) return null;
  if (h.indexOf('time slot') !== -1 || h.indexOf('slot') !== -1 || h.indexOf('hour') !== -1) return 'slot';
  if (h.indexOf('timestamp') !== -1 || h === 'time' || h.indexOf('date') !== -1 || h.indexOf('submitted') !== -1 || h.indexOf('created') !== -1) return 'timestamp';
  if (h.indexOf('teammate') !== -1 || h.indexOf('mate') !== -1 || h.indexOf('partner') !== -1) return 'teammate';
  if (h.indexOf('clan') !== -1) return 'clan';
  if (h.indexOf('title') !== -1 || h.indexOf('project') !== -1) return 'title';
  if (h.indexOf('git') !== -1 || h.indexOf('url') !== -1 || h.indexOf('repo') !== -1 || h.indexOf('link') !== -1) return 'git';
  if (h.indexOf('join') !== -1 || h.indexOf('pledge') !== -1 || h.indexOf('showcase') !== -1) return 'joined';
  if (h.indexOf('name') !== -1) return 'name';
  return null;
}

function getHeaderKeys_(sheet) {
  var lastCol = sheet.getLastColumn();
  if (lastCol < 1 || sheet.getLastRow() < 1) return null;
  var headerRow = sheet.getRange(1, 1, 1, lastCol).getDisplayValues()[0];
  var keys = headerRow.map(mapHeaderKey_);
  var matched = 0;
  for (var i = 0; i < keys.length; i++) {
    if (keys[i]) matched++;
  }
  return matched >= 2 ? keys : null;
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
    var target = getTargetSheet_();
    var ss = target.ss;
    var sheet = target.sheet;
    var formattedTime = Utilities.formatDate(
      new Date(),
      ss.getSpreadsheetTimeZone(),
      'yyyy-MM-dd HH:mm:ss'
    );

    var record = {
      timestamp: formattedTime,
      name: safeCell_(name),
      clan: safeCell_(clan),
      slot: safeCell_(slot),
      teammate: safeCell_(teammate),
      title: safeCell_(title),
      git: git,
      joined: safeCell_(joined)
    };

    var keys = getHeaderKeys_(sheet);
    var rowValues;
    if (keys) {
      rowValues = keys.map(function (key) {
        return key && record[key] !== undefined ? record[key] : '';
      });
    } else {
      rowValues = [
        record.timestamp,
        record.name,
        record.clan,
        record.slot,
        record.teammate,
        record.title,
        record.git,
        record.joined
      ];
    }

    sheet.appendRow(rowValues);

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
    var target = getTargetSheet_();
    var sheet = target.sheet;
    var lastRow = sheet.getLastRow();
    if (lastRow <= 1) {
      return jsonResponse_({ ok: true, rows: [] });
    }
    var keys = getHeaderKeys_(sheet);
    var colCount = keys ? keys.length : HEADERS.length;
    var values = sheet.getRange(2, 1, lastRow - 1, colCount).getDisplayValues();
    var rows = values
      .filter(function (r) {
        return r.some(function (cell) {
          return String(cell).trim() !== '';
        });
      })
      .map(function (r) {
        if (!keys) {
          return {
            timestamp: r[0] || '',
            name: r[1] || '',
            clan: r[2] || '',
            slot: r[3] || '',
            teammate: r[4] || '',
            title: r[5] || '',
            git: r[6] || '',
            joined: r[7] || ''
          };
        }
        var obj = {
          timestamp: '',
          name: '',
          clan: '',
          slot: '',
          teammate: '',
          title: '',
          git: '',
          joined: ''
        };
        for (var i = 0; i < keys.length; i++) {
          if (keys[i]) obj[keys[i]] = r[i] || '';
        }
        return obj;
      });
    return jsonResponse_({ ok: true, rows: rows });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: err && err.message ? err.message : String(err)
    });
  }
}
