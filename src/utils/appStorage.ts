export const APP_INSTANCE_ID = 'sim_alkes_rphs_v1';
export const APP_INSTANCE_LABEL = 'SIM-ALKES (Database Tersendiri)';

export const STORAGE_KEYS = {
  INVENTARIS: 'rphs_sim_alkes_inventaris',
  PEMELIHARAAN: 'rphs_sim_alkes_pemeliharaan',
  PERBAIKAN: 'rphs_sim_alkes_perbaikan',
  BAP: 'rphs_sim_alkes_bap',
  PERMINTAAN_BARANG: 'rphs_sim_alkes_permintaan_barang',
  DELETED_IDS: 'rphs_sim_alkes_deleted_ids',
  DAFTAR_RUANGAN: 'rphs_sim_alkes_daftar_ruangan',
  TEKNISI_SESSION: 'rphs_sim_alkes_teknisi_session',
  THEME: 'rphs_sim_alkes_theme',
  ROOM_COLORS: 'rphs_sim_alkes_room_colors',
  ROOM_SIGNATURES: 'rphs_sim_alkes_ppm_room_signatures_v1',
  AI_CHAT_HISTORY: 'rphs_sim_alkes_ai_chat_history',
} as const;

export const IDB_NAME = 'rphs_sim_alkes_offline_db_v1';
export const IDB_STORE = 'collections';
export const CACHE_SNAPSHOT_NAME = 'rphs_sim_alkes_offline_snapshot_v1';
export const SYNC_CHANNEL_NAME = 'rphs_sim_alkes_sync_channel_v1';
export const ROOM_COLORS_EVENT = 'rphs-sim-alkes-room-colors-updated';

/**
 * URL Google Apps Script bawaan aplikasi lama (sebelum remix) yang tidak boleh dipakai otomatis.
 */
export const LEGACY_ORIGINAL_WEBHOOK_URL =
  'https://script.google.com/macros/s/AKfycbzUmPWBm_bEfgzYfttT8wwDIE3K5-z5xXxC03mY-i5LC7pHW9Bn9Qk9sUuxd31O9B9r5A/exec';

export const isLegacyOriginalWebhookUrl = (url?: string | null): boolean => {
  if (!url) return false;
  return url.trim() === LEGACY_ORIGINAL_WEBHOOK_URL;
};

export const validateAppsScriptWebhookUrl = (
  url: string
): { valid: boolean; isSpreadsheetUrl?: boolean; isLegacy?: boolean; reason?: string } => {
  const trimmed = String(url || '').trim();
  if (!trimmed) {
    return { valid: false, reason: 'URL Google Apps Script Webhook belum diisi.' };
  }
  if (!/^https?:\/\//i.test(trimmed)) {
    return { valid: false, reason: 'URL harus diawali dengan https://' };
  }
  if (trimmed.includes('docs.google.com/spreadsheets')) {
    return {
      valid: false,
      isSpreadsheetUrl: true,
      reason:
        'URL ini adalah link Google Spreadsheet, bukan URL Web App Apps Script (akhiran /exec). Gunakan tab Impor Link Sheet atau deploy Code.gs terlebih dahulu.',
    };
  }
  if (isLegacyOriginalWebhookUrl(trimmed)) {
    return {
      valid: false,
      isLegacy: true,
      reason:
        'URL ini adalah Webhook bawaan aplikasi lama sebelum diremix. Gunakan URL Apps Script baru khusus untuk aplikasi ini agar data tidak bentrok.',
    };
  }
  if (!trimmed.includes('script.google.com') || !trimmed.endsWith('/exec')) {
    return {
      valid: true,
      reason: 'Pastikan URL berasal dari deploy Web App Google Apps Script dengan akhiran /exec.',
    };
  }
  return { valid: true };
};
