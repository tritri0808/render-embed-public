/**
 * Web App quét mã QR / Barcode và đẩy dữ liệu trực tiếp vào Google Sheets.
 * Triển khai cùng với file Index.html trong Google Apps Script.
 */

var CONFIG = {
  SHEET_NAME: 'ScanLogs',
  // Để trống ('') nếu script gắn trực tiếp trong Google Sheet (Extensions -> Apps Script).
  // Nếu dùng Standalone Script, điền ID của Google Sheet vào đây.
  SPREADSHEET_ID: '',
  TIMEZONE: 'Asia/Ho_Chi_Minh',
  HEADERS: ['Thời gian', 'Mã quét', 'Loại mã', 'Người quét', 'Ghi chú'],
  MAX_CODE_LENGTH: 2000,
  MAX_NOTE_LENGTH: 500,
  MAX_SCANNER_LENGTH: 120
};

/**
 * Phục vụ giao diện Web App tối ưu cho trình duyệt điện thoại.
 */
function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Quét mã QR / Barcode')
    .addMetaTag(
      'viewport',
      'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no'
    )
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * Lấy hoặc khởi tạo sheet lưu log quét mã.
 * @return {GoogleAppsScript.Spreadsheet.Sheet}
 */
function getOrCreateSheet_() {
  var ss = CONFIG.SPREADSHEET_ID
    ? SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID)
    : SpreadsheetApp.getActiveSpreadsheet();

  if (!ss) {
    throw new Error(
      'Không tìm thấy Google Sheet. Hãy tạo Apps Script từ Google Sheet hoặc điền SPREADSHEET_ID trong Code.gs.'
    );
  }

  var sheet = ss.getSheetByName(CONFIG.SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(CONFIG.SHEET_NAME);
  }

  if (sheet.getLastRow() === 0) {
    var headerRange = sheet.getRange(1, 1, 1, CONFIG.HEADERS.length);
    headerRange.setValues([CONFIG.HEADERS]);
    headerRange
      .setFontWeight('bold')
      .setBackground('#1e293b')
      .setFontColor('#ffffff')
      .setVerticalAlignment('middle');
    sheet.setRowHeight(1, 32);
    sheet.setFrozenRows(1);

    // Ép cột Mã quét (cột B) thành Plain Text để không mất số 0 ở đầu (VD: 0893...)
    sheet.getRange('B:B').setNumberFormat('@');

    var widths = [170, 220, 120, 160, 240];
    for (var i = 0; i < widths.length; i++) {
      sheet.setColumnWidth(i + 1, widths[i]);
    }
  }

  return sheet;
}

/**
 * Làm sạch giá trị trước khi ghi vào ô để chống formula injection (=, +, -, @).
 * @param {*} value
 * @param {number=} maxLength
 * @return {string}
 */
function sanitizeCell_(value, maxLength) {
  var text = value === null || value === undefined ? '' : String(value).trim();
  if (maxLength && text.length > maxLength) {
    text = text.substring(0, maxLength);
  }
  if (text && /^[=+\-@]/.test(text)) {
    return "'" + text;
  }
  return text;
}

/**
 * Lấy email người dùng hiện tại nếu quyền truy cập cho phép.
 * @return {string}
 */
function getCurrentUserEmail_() {
  try {
    return Session.getActiveUser().getEmail() || '';
  } catch (err) {
    return '';
  }
}

/**
 * Lưu một lượt quét mã vào Google Sheet. Được gọi từ client qua google.script.run.
 * @param {{code: string, format?: string, scanner?: string, note?: string}} payload
 * @return {Object}
 */
function saveScan(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Dữ liệu gửi lên không hợp lệ.');
  }

  var rawCode =
    payload.code === null || payload.code === undefined ? '' : String(payload.code).trim();
  if (!rawCode) {
    throw new Error('Mã quét không được để trống.');
  }
  if (rawCode.length > CONFIG.MAX_CODE_LENGTH) {
    throw new Error('Mã quét vượt quá độ dài tối đa (' + CONFIG.MAX_CODE_LENGTH + ' ký tự).');
  }

  var format = payload.format ? String(payload.format).trim() : 'QR_CODE';
  var scanner = payload.scanner ? String(payload.scanner).trim() : '';
  if (!scanner) {
    scanner = getCurrentUserEmail_() || 'Ẩn danh';
  }
  var note = payload.note ? String(payload.note).trim() : '';

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheet = getOrCreateSheet_();
    var timestamp = Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'yyyy-MM-dd HH:mm:ss');
    var nextRow = sheet.getLastRow() + 1;
    var range = sheet.getRange(nextRow, 1, 1, CONFIG.HEADERS.length);

    // Đặt định dạng text '@' trước khi setValues để bảo toàn chuỗi mã vạch/số 0 đầu
    range.setNumberFormats([['@', '@', '@', '@', '@']]);
    range.setValues([
      [
        timestamp,
        sanitizeCell_(rawCode, CONFIG.MAX_CODE_LENGTH),
        sanitizeCell_(format, 60),
        sanitizeCell_(scanner, CONFIG.MAX_SCANNER_LENGTH),
        sanitizeCell_(note, CONFIG.MAX_NOTE_LENGTH)
      ]
    ]);

    SpreadsheetApp.flush();

    return {
      ok: true,
      row: nextRow,
      timestamp: timestamp,
      code: rawCode,
      format: format,
      scanner: scanner,
      note: note
    };
  } finally {
    lock.releaseLock();
  }
}

/**
 * Lấy danh sách các lượt quét gần nhất để hiển thị trên điện thoại.
 * @param {number=} limit
 * @return {{sheetName: string, userEmail: string, items: Array<Object>}}
 */
function getRecentScans(limit) {
  var parsedLimit = parseInt(limit, 10);
  if (isNaN(parsedLimit) || parsedLimit < 1) {
    parsedLimit = 10;
  } else if (parsedLimit > 50) {
    parsedLimit = 50;
  }

  var sheet = getOrCreateSheet_();
  var lastRow = sheet.getLastRow();
  var items = [];

  if (lastRow > 1) {
    var dataRows = lastRow - 1;
    var count = Math.min(parsedLimit, dataRows);
    var startRow = lastRow - count + 1;
    var values = sheet.getRange(startRow, 1, count, CONFIG.HEADERS.length).getDisplayValues();

    for (var i = values.length - 1; i >= 0; i--) {
      var row = values[i];
      items.push({
        row: startRow + i,
        timestamp: row[0] || '',
        code: row[1] || '',
        format: row[2] || '',
        scanner: row[3] || '',
        note: row[4] || ''
      });
    }
  }

  return {
    sheetName: sheet.getName(),
    userEmail: getCurrentUserEmail_(),
    items: items
  };
}
