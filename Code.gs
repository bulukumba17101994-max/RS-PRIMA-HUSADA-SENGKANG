/**
 * ====================================================================================
 * SISTEM INFORMASI MANAJEMEN ALAT KESEHATAN (SIM-ALKES)
 * DATABASE & SPREADSHEET KHUSUS APLIKASI (TERISOLASI)
 * ====================================================================================
 * FILE: Code.gs (Google Apps Script)
 * VERSI: 4.0 (Isolated Instance, 5 Sheets, Multi-Device Real-Time Sync & LockService)
 * APP INSTANCE ID: sim_alkes_rphs_v1
 *
 * FITUR UTAMA:
 * 1. SPREADSHEET TERPISAH: Wajib dipasang pada Google Spreadsheet BARU agar data
 *    tidak bercampur atau bentrok dengan aplikasi sebelumnya.
 * 2. SIMPAN & UPDATE DATA (doPost): Mendukung upsert 1 item, delete item, dan batch sync.
 * 3. TARIK DATA REAL-TIME (doGet / doPost action 'GET_ALL'): Mengambil seluruh data
 *    inventaris alkes, pemeliharaan PPM, perbaikan SPK, BAP, dan permintaan barang.
 * 4. ANTI-BENTROK KONKURENSI (LockService): Mencegah data tertimpa saat input bersamaan.
 * 5. OTOMATISASI SHEET & HEADER: Otomatis membuat 5 tab sheet resmi SIM-ALKES.
 *
 * ====================================================================================
 * PETUNJUK PEMASANGAN (HANYA 3 MENIT):
 * 1. Buka Google Spreadsheet BARU di Google Drive (kunjungi https://sheets.new).
 *    JANGAN gunakan Google Spreadsheet milik aplikasi sebelumnya!
 * 2. Klik menu: Ekstensi (Extensions) > Apps Script.
 * 3. Hapus semua kode bawaan, lalu Salin & Tempel (Paste) seluruh isi script ini.
 * 4. Klik tombol "Simpan" (ikon disket / Ctrl+S).
 * 5. Klik tombol "Terapkan" (Deploy) di kanan atas > "Deployment baru" (New deployment).
 * 6. Pilih jenis: "Aplikasi Web" (Web app).
 * 7. Konfigurasi Deployment:
 *    - Deskripsi          : SIM-ALKES Webhook Khusus Aplikasi Ini
 *    - Jalankan sebagai   : "Saya" (Me / email Anda)
 *    - Yang memiliki akses: "Siapa saja" (Anyone) -> PENTING agar semua device bisa akses
 * 8. Klik "Terapkan" (Deploy) dan berikan izin otorisasi Google jika diminta.
 * 9. Salin "URL Aplikasi Web" (akhiran /exec) yang BARU, lalu tempelkan ke menu
 *    "Pusat Sinkronisasi & Impor Data Google Spreadsheet" di aplikasi ini.
 * ====================================================================================
 */

var APP_INSTANCE_ID = "sim_alkes_rphs_v1";

// Konfigurasi Nama Tab Sheet Resmi
var SHEET_NAMES = {
  INVENTARIS: "INVENTARIS_ALKES",
  PEMELIHARAAN: "PEMELIHARAAN_PPM",
  PERBAIKAN: "PERBAIKAN_SPK",
  BERITA_ACARA: "BERITA_ACARA_PENARIKAN",
  PERMINTAAN_BARANG: "PERMINTAAN_BARANG",
  LOGS: "SYNC_LOGS"
};

// Warna Header & Zebra Styling
var THEME_COLOR = {
  HEADER_BG: "#881337",
  HEADER_FONT: "#FFFFFF",
  ZEBRA_BG: "#FFF1F2"
};

/**
 * ====================================================================================
 * 1. HANDLER doGet: CEK KONEKSI (PING) & TARIK DATA (PULL) REAL-TIME
 * ====================================================================================
 */
function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) ? e.parameter.action : "GET_ALL";

  if (action === "PING" || action === "HEALTH") {
    return createJsonResponse({
      status: "success",
      appInstanceId: APP_INSTANCE_ID,
      spreadsheetId: SpreadsheetApp.getActiveSpreadsheet().getId(),
      spreadsheetName: SpreadsheetApp.getActiveSpreadsheet().getName(),
      message: "SIM-ALKES Google Apps Script Webhook (Khusus Aplikasi Ini) Aktif & Siap Sinkronisasi.",
      timestamp: new Date().toISOString(),
      version: "4.0"
    });
  }

  return handleGetAllData();
}

/**
 * ====================================================================================
 * 2. HANDLER doPost: SIMPAN, UPDATE, HAPUS, & SINKRONISASI DATA DENGAN LOCK ANTI-BENTROK
 * ====================================================================================
 */
function doPost(e) {
  var lock = LockService.getScriptLock();
  var hasLock = false;

  try {
    hasLock = lock.tryLock(30000);
    if (!hasLock) {
      return createJsonResponse({
        status: "error",
        error: "Server sedang memproses transaksi input lain. Silakan coba 1 detik lagi.",
        code: "LOCK_TIMEOUT"
      });
    }

    var contents = e.postData ? e.postData.contents : "{}";
    var payload = JSON.parse(contents);
    var action = payload.action || "SYNC_ALL_SHEETS";

    var ss = SpreadsheetApp.getActiveSpreadsheet();

    if (action === "GET_ALL" || action === "PULL_ALL_DATA") {
      return handleGetAllData();
    }

    if (action === "UPSERT_ITEM") {
      var sheetName = payload.sheetName;
      var rowItem = payload.item;
      var idColIndex = payload.idIndex || 0;

      if (!sheetName || !rowItem) {
        throw new Error("Parameter sheetName dan item wajib disertakan.");
      }

      var sheet = getOrCreateSheet(ss, sheetName);
      var result = upsertRowById(sheet, rowItem, idColIndex);

      logSyncActivity(ss, "UPSERT_ITEM", "Sheet " + sheetName + " | ID: " + rowItem[idColIndex]);

      return createJsonResponse({
        status: "success",
        appInstanceId: APP_INSTANCE_ID,
        message: "Data item berhasil disimpan & diperbarui tanpa bentrok.",
        action: "UPSERT_ITEM",
        sheetName: sheetName,
        rowUpdated: result.rowIndex,
        isNew: result.isNew,
        timestamp: new Date().toISOString()
      });
    }

    if (action === "DELETE_ITEM") {
      var delSheetName = payload.sheetName;
      var targetId = payload.id;
      var delIdColIndex = payload.idIndex || 0;

      if (!delSheetName || !targetId) {
        throw new Error("Parameter sheetName dan id wajib disertakan.");
      }

      var delSheet = ss.getSheetByName(delSheetName);
      var deleted = false;
      if (delSheet) {
        deleted = deleteRowById(delSheet, targetId, delIdColIndex);
      }

      logSyncActivity(ss, "DELETE_ITEM", "Sheet " + delSheetName + " | ID: " + targetId);

      return createJsonResponse({
        status: "success",
        appInstanceId: APP_INSTANCE_ID,
        message: deleted ? "Data item berhasil dihapus dari sheet." : "Item tidak ditemukan di sheet.",
        action: "DELETE_ITEM",
        sheetName: delSheetName,
        deleted: deleted,
        timestamp: new Date().toISOString()
      });
    }

    // Full Sync seluruh sheet
    var sheetsData = payload.data || {};
    var summary = {};

    for (var sName in sheetsData) {
      var item = sheetsData[sName];
      var targetSheet = getOrCreateSheet(ss, sName);

      if (item.headers && item.headers.length > 0) {
        setupSheetHeader(targetSheet, item.headers);
      }

      if (item.rows) {
        var lastRow = targetSheet.getLastRow();
        var lastCol = targetSheet.getLastColumn();
        if (lastRow > 1 && lastCol > 0) {
          targetSheet.getRange(2, 1, lastRow - 1, lastCol).clearContent();
        }

        if (item.rows.length > 0) {
          var numCols = item.headers ? item.headers.length : item.rows[0].length;
          var dataRange = targetSheet.getRange(2, 1, item.rows.length, numCols);
          dataRange.setValues(item.rows);
          applyZebraFormatting(targetSheet, 2, item.rows.length, numCols);
        }

        summary[sName] = item.rows.length;
      }
    }

    logSyncActivity(ss, "SYNC_ALL_SHEETS", JSON.stringify(summary));

    return createJsonResponse({
      status: "success",
      appInstanceId: APP_INSTANCE_ID,
      message: "Data SIM-ALKES berhasil disinkronkan ke Google Spreadsheet khusus aplikasi ini.",
      counts: summary,
      timestamp: new Date().toISOString()
    });

  } catch (err) {
    return createJsonResponse({
      status: "error",
      error: err.toString(),
      timestamp: new Date().toISOString()
    });
  } finally {
    if (hasLock) {
      lock.releaseLock();
    }
  }
}

/**
 * ====================================================================================
 * 3. FUNGSI EKSTRAKSI SELURUH DATA SPREADSHEET (REAL-TIME PULL)
 * ====================================================================================
 */
function findSheetFlexible(ss, primaryName, keywords) {
  var sheet = ss.getSheetByName(primaryName);
  if (sheet) return sheet;

  var sheets = ss.getSheets();
  if (!sheets || sheets.length === 0) return null;

  for (var i = 0; i < sheets.length; i++) {
    var name = sheets[i].getName().toLowerCase();
    for (var k = 0; k < keywords.length; k++) {
      if (name.indexOf(keywords[k].toLowerCase()) >= 0) {
        return sheets[i];
      }
    }
  }

  if (primaryName === SHEET_NAMES.INVENTARIS && sheets.length === 1) {
    return sheets[0];
  }

  return null;
}

function handleGetAllData() {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();

    var inventarisSheet = findSheetFlexible(ss, SHEET_NAMES.INVENTARIS, ["inventaris", "alkes", "alat", "medis", "sheet1", "data"]);
    var pemeliharaanSheet = findSheetFlexible(ss, SHEET_NAMES.PEMELIHARAAN, ["pemeliharaan", "ppm", "maintenance"]);
    var perbaikanSheet = findSheetFlexible(ss, SHEET_NAMES.PERBAIKAN, ["perbaikan", "spk", "repair", "service"]);
    var bapSheet = findSheetFlexible(ss, SHEET_NAMES.BERITA_ACARA, ["berita", "bap", "penarikan", "afkir"]);
    var permintaanSheet = findSheetFlexible(ss, SHEET_NAMES.PERMINTAAN_BARANG, ["permintaan", "usulan", "barang"]);

    var data = {
      inventaris: inventarisSheet ? sheetToObjects(inventarisSheet, "inventaris") : [],
      pemeliharaan: pemeliharaanSheet ? sheetToObjects(pemeliharaanSheet, "pemeliharaan") : [],
      perbaikan: perbaikanSheet ? sheetToObjects(perbaikanSheet, "perbaikan") : [],
      beritaAcara: bapSheet ? sheetToObjects(bapSheet, "beritaAcara") : [],
      permintaanBarang: permintaanSheet ? sheetToObjects(permintaanSheet, "permintaanBarang") : [],
      serverTime: new Date().toISOString(),
      appInstanceId: APP_INSTANCE_ID
    };

    return createJsonResponse({
      status: "success",
      message: "Data berhasil ditarik dari Google Spreadsheet khusus aplikasi ini.",
      data: data,
      counts: {
        inventaris: data.inventaris.length,
        pemeliharaan: data.pemeliharaan.length,
        perbaikan: data.perbaikan.length,
        beritaAcara: data.beritaAcara.length,
        permintaanBarang: data.permintaanBarang.length
      }
    });

  } catch (err) {
    return createJsonResponse({
      status: "error",
      error: "Gagal menarik data dari sheet: " + err.toString()
    });
  }
}

function sheetToObjects(sheet, type) {
  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();
  if (lastRow < 2 || lastCol < 1) return [];

  var headersRange = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  var headers = headersRange.map(function(h) { return String(h || "").toLowerCase().trim(); });

  var findColIndex = function(regex) {
    for (var c = 0; c < headers.length; c++) {
      if (regex.test(headers[c])) return c;
    }
    return -1;
  };

  var values = sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();
  var results = [];

  if (type === "inventaris") {
    var idCol = findColIndex(/(id.*alkes|id.*alat|^id$|kode.*alat|^kode$|no.*inv)/i);
    var namaCol = findColIndex(/(nama.*(alat|alkes|barang)|alat.*kesehatan|jenis.*alat|equipment|nama.*lengkap|^nama$|deskripsi)/i);
    var ruangCol = findColIndex(/(ruang|unit|lokasi|instalasi|penempatan|departemen|ward|room)/i);
    var merkCol = findColIndex(/(merk|brand|merek|manufaktur|pabrik)/i);
    var modelCol = findColIndex(/(model|type|tipe|tipe.*alat|seri|varian)/i);
    var snCol = findColIndex(/(serial|sn|no.*seri|nomor.*seri|s\/n)/i);
    var tahunCol = findColIndex(/(tahun.*pengadaan|tahun.*perolehan|tahun|thn)/i);
    var calibTerakhirCol = findColIndex(/(kalibrasi.*terakhir|tgl.*kalibrasi|terakhir.*kalibrasi|tgl.*uji)/i);
    var calibBerikutnyaCol = findColIndex(/(kalibrasi.*berikutnya|jadwal.*kalibrasi|jatuh.*tempo|expir)/i);
    var statusCalibCol = findColIndex(/(status.*kalibrasi|hasil.*kalibrasi|status.*laik|kelayakan)/i);
    var kondisiCol = findColIndex(/(kondisi.*alat|kondisi.*fisik|kondisi|status.*fisik|keadaan)/i);
    var ketCol = findColIndex(/(keterangan|ket|catatan|fungsi|operasional|status.*alat)/i);
    var noInvCol = findColIndex(/(nomor.*inventaris|no.*inventaris|no.*inv|nomer.*inv|kode.*aset)/i);
    var lokasiCol = findColIndex(/(lokasi.*spesifik|detail.*lokasi|posisi|lantai)/i);

    for (var i = 0; i < values.length; i++) {
      var row = values[i];
      var namaAlat = namaCol !== -1 ? String(row[namaCol] || "").trim() : "";

      if (!namaAlat) {
        for (var c = 0; c < Math.min(row.length, 4); c++) {
          var val = String(row[c] || "").trim();
          if (val && val.length > 2 && !/^\d+$/.test(val) && val.indexOf("ALK-") !== 0) {
            namaAlat = val;
            break;
          }
        }
      }

      if (!namaAlat) continue;

      var id = idCol !== -1 ? String(row[idCol] || "").trim() : "";
      if (!id || id === "-" || /^\d+$/.test(id)) {
        id = "ALK-RPHS-" + (i + 1);
      }

      results.push({
        id: id,
        ruangan: ruangCol !== -1 && row[ruangCol] ? String(row[ruangCol]).trim() : "IPSRS / Umum",
        namaAlat: namaAlat,
        merk: merkCol !== -1 && row[merkCol] ? String(row[merkCol]).trim() : "-",
        modelType: modelCol !== -1 && row[modelCol] ? String(row[modelCol]).trim() : "-",
        serialNumber: snCol !== -1 && row[snCol] ? String(row[snCol]).trim() : "-",
        tahunPengadaan: tahunCol !== -1 && row[tahunCol] ? String(row[tahunCol]).trim() : "-",
        kalibrasiTerakhir: calibTerakhirCol !== -1 ? formatDateValue(row[calibTerakhirCol]) : "",
        kalibrasiBerikutnya: calibBerikutnyaCol !== -1 ? formatDateValue(row[calibBerikutnyaCol]) : "",
        statusKalibrasi: statusCalibCol !== -1 ? String(row[statusCalibCol] || "Terkalibrasi") : "Terkalibrasi",
        kondisi: kondisiCol !== -1 ? String(row[kondisiCol] || "Baik") : "Baik",
        keterangan: ketCol !== -1 ? String(row[ketCol] || "Siap Digunakan") : "Siap Digunakan",
        nomorInventaris: noInvCol !== -1 && row[noInvCol] ? String(row[noInvCol]).trim() : id,
        lokasiSpesifik: lokasiCol !== -1 && row[lokasiCol] ? String(row[lokasiCol]).trim() : "-",
        updatedAt: new Date().toISOString(),
        lastEditedBy: "Google Sheets Sync v4.0"
      });
    }
  } else if (type === "pemeliharaan") {
    for (var p = 0; p < values.length; p++) {
      var rPpm = values[p];
      var idPpm = String(rPpm[0] || "").trim();
      if (!idPpm) continue;

      results.push({
        id: idPpm,
        tanggal: formatDateValue(rPpm[1]),
        namaTeknisi: String(rPpm[2] || "Teknisi Elektromedis"),
        nipTeknisi: String(rPpm[3] || "-"),
        ruangan: String(rPpm[4] || "IPSRS"),
        namaAlat: String(rPpm[5] || ""),
        merk: String(rPpm[6] || "-"),
        modelType: String(rPpm[7] || "-"),
        serialNumber: String(rPpm[8] || "-"),
        kegiatanFisik: String(rPpm[9]).toUpperCase().indexOf("YA") >= 0 || rPpm[9] === true,
        kegiatanSetting: String(rPpm[10]).toUpperCase().indexOf("YA") >= 0 || rPpm[10] === true,
        kegiatanCleaning: String(rPpm[11]).toUpperCase().indexOf("YA") >= 0 || rPpm[11] === true,
        kondisi: String(rPpm[12] || "Baik"),
        status: String(rPpm[13] || "layak pakai"),
        catatan: String(rPpm[14] || "-")
      });
    }
  } else if (type === "perbaikan") {
    for (var k = 0; k < values.length; k++) {
      var rSpk = values[k];
      var idSpk = String(rSpk[0] || "").trim();
      if (!idSpk) continue;

      results.push({
        id: idSpk,
        nomorSpk: String(rSpk[1] || idSpk),
        tanggal: formatDateValue(rSpk[2]),
        pelapor: String(rSpk[3] || "Petugas Ruangan"),
        ruangan: String(rSpk[4] || "IPSRS"),
        namaAlat: String(rSpk[5] || ""),
        merk: String(rSpk[6] || "-"),
        modelType: String(rSpk[7] || "-"),
        serialNumber: String(rSpk[8] || "-"),
        keluhanKerusakan: String(rSpk[9] || "-"),
        analisisTeknisi: String(rSpk[10] || "-"),
        tindakanPerbaikan: String(rSpk[11] || "-"),
        sparepartDiganti: String(rSpk[12] || "-"),
        biayaEstimasi: Number(rSpk[13]) || 0,
        teknisiPelaksana: String(rSpk[14] || "Teknisi Elektromedis"),
        statusPerbaikan: String(rSpk[15] || "Selesai (Alat Normal)")
      });
    }
  } else if (type === "beritaAcara") {
    for (var b = 0; b < values.length; b++) {
      var rBap = values[b];
      var idBap = String(rBap[0] || "").trim();
      if (!idBap) continue;

      results.push({
        id: idBap,
        tanggal: formatDateValue(rBap[1]),
        alkesId: String(rBap[2] || "-"),
        namaAlat: String(rBap[3] || ""),
        merk: String(rBap[4] || "-"),
        modelType: "",
        serialNumber: String(rBap[5] || "-"),
        ruangan: String(rBap[6] || "-"),
        kondisiTerakhir: String(rBap[7] || "Rusak Berat"),
        alasanPenarikan: String(rBap[8] || "-"),
        analisaTeknis: String(rBap[9] || "-"),
        rekomendasiTindakan: String(rBap[10] || "-"),
        namaTeknisi: String(rBap[11] || "Teknisi Elektromedis"),
        nipTeknisi: String(rBap[12] || "-"),
        namaKepalaRuangan: String(rBap[13] || "-"),
        namaKepalaIpsrs: String(rBap[14] || "-")
      });
    }
  } else if (type === "permintaanBarang") {
    for (var q = 0; q < values.length; q++) {
      var rReq = values[q];
      var idReq = String(rReq[0] || "").trim();
      if (!idReq) continue;

      results.push({
        id: idReq,
        nomorDokumen: String(rReq[1] || idReq),
        tanggalUsulan: formatDateValue(rReq[2]),
        unitPengusul: String(rReq[3] || "-"),
        items: [],
        justifikasiUnit: String(rReq[5] || "-"),
        namaPengusul: String(rReq[6] || "-"),
        nipPengusul: String(rReq[7] || "-"),
        namaKepalaBidang: String(rReq[8] || "-"),
        nipKepalaBidang: "-",
        namaVerifikasiStok: String(rReq[9] || "-"),
        nipVerifikasiStok: "-",
        statusPermintaan: String(rReq[10] || "Menunggu Verifikasi")
      });
    }
  }

  return results;
}

/**
 * ====================================================================================
 * 4. HELPER UPSERT & DELETE: MENCEGAH DUPLIKASI DATA & BENTROK ROW
 * ====================================================================================
 */
function upsertRowById(sheet, rowValues, idColIndex) {
  var targetId = String(rowValues[idColIndex]).trim();
  var lastRow = sheet.getLastRow();

  if (lastRow > 1) {
    var idRange = sheet.getRange(2, idColIndex + 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < idRange.length; i++) {
      if (String(idRange[i][0]).trim() === targetId) {
        var existingRow = i + 2;
        sheet.getRange(existingRow, 1, 1, rowValues.length).setValues([rowValues]);
        return { rowIndex: existingRow, isNew: false };
      }
    }
  }

  var newRow = lastRow + 1;
  sheet.getRange(newRow, 1, 1, rowValues.length).setValues([rowValues]);
  return { rowIndex: newRow, isNew: true };
}

function deleteRowById(sheet, targetId, idColIndex) {
  var cleanId = String(targetId).trim();
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return false;

  var idRange = sheet.getRange(2, idColIndex + 1, lastRow - 1, 1).getValues();
  for (var i = idRange.length - 1; i >= 0; i--) {
    if (String(idRange[i][0]).trim() === cleanId) {
      sheet.deleteRow(i + 2);
      return true;
    }
  }
  return false;
}

/**
 * ====================================================================================
 * 5. HELPER FORMATTING & STYLING SPREADSHEET
 * ====================================================================================
 */
function getOrCreateSheet(ss, sheetName) {
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
  }
  return sheet;
}

function setupSheetHeader(sheet, headers) {
  var headerRange = sheet.getRange(1, 1, 1, headers.length);
  headerRange.setValues([headers]);
  headerRange.setBackground(THEME_COLOR.HEADER_BG);
  headerRange.setFontColor(THEME_COLOR.HEADER_FONT);
  headerRange.setFontWeight("bold");
  headerRange.setHorizontalAlignment("center");
  headerRange.setVerticalAlignment("middle");
  sheet.setRowHeight(1, 35);
  sheet.setFrozenRows(1);
}

function applyZebraFormatting(sheet, startRow, numRows, numCols) {
  if (numRows <= 0 || numCols <= 0) return;
  for (var r = 0; r < numRows; r++) {
    var rowNum = startRow + r;
    var range = sheet.getRange(rowNum, 1, 1, numCols);
    if (r % 2 === 1) {
      range.setBackground(THEME_COLOR.ZEBRA_BG);
    } else {
      range.setBackground("#FFFFFF");
    }
    sheet.setRowHeight(rowNum, 26);
  }
  sheet.autoResizeColumns(1, numCols);
}

function logSyncActivity(ss, action, detail) {
  try {
    var logSheet = ss.getSheetByName(SHEET_NAMES.LOGS);
    if (!logSheet) {
      logSheet = ss.insertSheet(SHEET_NAMES.LOGS);
      logSheet.getRange(1, 1, 1, 4).setValues([["TIMESTAMP", "ACTION", "DETAIL", "CLIENT_TIME"]]);
      logSheet.getRange(1, 1, 1, 4).setBackground("#374151").setFontColor("#FFFFFF").setFontWeight("bold");
      logSheet.setFrozenRows(1);
    }
    logSheet.appendRow([new Date().toISOString(), action, detail, new Date().toLocaleString("id-ID", { timeZone: "Asia/Makassar" }) + " WITA"]);
  } catch (e) {
    // Abaikan error logging agar tidak mengganggu transaksi utama
  }
}

function formatDateValue(val) {
  if (!val) return "";
  if (val instanceof Date) {
    var y = val.getFullYear();
    var m = String(val.getMonth() + 1).padStart(2, "0");
    var d = String(val.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + d;
  }
  var str = String(val).trim();
  if (!str || str === "-" || str === "null" || str === "undefined") return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return str;
  }
  if (/^\d{4}-\d{2}-\d{2}T/.test(str)) {
    return str.substring(0, 10);
  }
  var parsed = new Date(str);
  if (!isNaN(parsed.getTime()) && parsed.getFullYear() > 1900) {
    var py = parsed.getFullYear();
    var pm = String(parsed.getMonth() + 1).padStart(2, "0");
    var pd = String(parsed.getDate()).padStart(2, "0");
    return py + "-" + pm + "-" + pd;
  }
  return str;
}

function createJsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
