function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) || "";

  if (action === "getRoster") {
    return jsonResponse({
      ok: true,
      roster: getSheetRows_("Roster")
    });
  }

  return jsonResponse({
    ok: true,
    message: "StoreScape Metro sheet bridge is running."
  });
}

function doPost(e) {
  var payload = JSON.parse((e && e.postData && e.postData.contents) || "{}");
  var action = payload.action || "";

  if (action === "replaceRoster") {
    writeObjects_("Roster", payload.roster || []);
    return jsonResponse({ ok: true, rows: (payload.roster || []).length });
  }

  if (action === "appendSubmission") {
    appendObject_("Submissions", payload.submission || {});
    writeObjects_("Rankings", payload.rankings || []);
    return jsonResponse({ ok: true });
  }

  if (action === "replaceSubmissions") {
    writeObjects_("Submissions", payload.submissions || []);
    writeObjects_("Rankings", payload.rankings || []);
    return jsonResponse({ ok: true });
  }

  return jsonResponse({ ok: false, error: "Unsupported action: " + action });
}

function getSheetRows_(sheetName) {
  var sheet = getOrCreateSheet_(sheetName);
  var values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  var headers = values[0];

  return values.slice(1).filter(function(row) {
    return row.join("").trim() !== "";
  }).map(function(row) {
    var record = {};
    headers.forEach(function(header, index) {
      record[String(header)] = row[index];
    });
    return record;
  });
}

function writeObjects_(sheetName, objects) {
  var sheet = getOrCreateSheet_(sheetName);
  sheet.clearContents();

  if (!objects.length) return;

  var headers = uniqueKeys_(objects);
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  var rows = objects.map(function(item) {
    return headers.map(function(header) {
      return item[header] != null ? item[header] : "";
    });
  });
  sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
}

function appendObject_(sheetName, object) {
  var sheet = getOrCreateSheet_(sheetName);
  var data = sheet.getDataRange().getValues();

  if (data.length === 1 && data[0][0] === "") {
    data = [];
  }

  if (!data.length) {
    var headers = Object.keys(object);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(2, 1, 1, headers.length).setValues([headers.map(function(header) {
      return object[header] != null ? object[header] : "";
    })]);
    return;
  }

  var existingHeaders = data[0];
  var row = existingHeaders.map(function(header) {
    return object[header] != null ? object[header] : "";
  });
  sheet.appendRow(row);
}

function uniqueKeys_(objects) {
  var seen = {};
  var keys = [];
  objects.forEach(function(item) {
    Object.keys(item).forEach(function(key) {
      if (!seen[key]) {
        seen[key] = true;
        keys.push(key);
      }
    });
  });
  return keys;
}

function getOrCreateSheet_(sheetName) {
  var spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = spreadsheet.getSheetByName(sheetName);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(sheetName);
  }
  return sheet;
}

function jsonResponse(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
