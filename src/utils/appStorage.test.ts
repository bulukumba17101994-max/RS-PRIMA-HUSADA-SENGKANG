import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  APP_INSTANCE_ID,
  CACHE_SNAPSHOT_NAME,
  IDB_NAME,
  LEGACY_ORIGINAL_WEBHOOK_URL,
  ROOM_COLORS_EVENT,
  STORAGE_KEYS,
  SYNC_CHANNEL_NAME,
  isLegacyOriginalWebhookUrl,
  validateAppsScriptWebhookUrl,
} from './appStorage';
import {
  calculateNextCalibration,
  mergeDatasets,
  normalizeDateString,
} from './syncEngine';

describe('Isolated App Storage & Webhook Namespace', () => {
  it('uses isolated storage keys distinct from original pre-remix app', () => {
    assert.equal(APP_INSTANCE_ID, 'sim_alkes_rphs_v1');
    assert.notEqual(STORAGE_KEYS.INVENTARIS, 'sim_alkes_inventaris');
    assert.notEqual(STORAGE_KEYS.PEMELIHARAAN, 'sim_alkes_pemeliharaan');
    assert.notEqual(STORAGE_KEYS.PERBAIKAN, 'sim_alkes_perbaikan');
    assert.notEqual(STORAGE_KEYS.BAP, 'sim_alkes_bap');
    assert.notEqual(STORAGE_KEYS.PERMINTAAN_BARANG, 'sim_alkes_permintaan_barang');
    assert.notEqual(STORAGE_KEYS.DELETED_IDS, 'sim_alkes_deleted_ids');
    assert.notEqual(STORAGE_KEYS.TEKNISI_SESSION, 'sim_alkes_teknisi_session');
    assert.notEqual(IDB_NAME, 'sim_alkes_offline_db_v1');
    assert.notEqual(CACHE_SNAPSHOT_NAME, 'sim_alkes_offline_snapshot_v1');
    assert.notEqual(SYNC_CHANNEL_NAME, 'rsud_siwa_sync_channel_v2');
    assert.notEqual(ROOM_COLORS_EVENT, 'sim-alkes-room-colors-updated');

    Object.values(STORAGE_KEYS).forEach((key) => {
      assert.ok(key.startsWith('rphs_'), `Expected key ${key} to start with rphs_`);
    });
  });

  it('detects legacy pre-remix webhook URL and blocks reuse', () => {
    assert.equal(isLegacyOriginalWebhookUrl(LEGACY_ORIGINAL_WEBHOOK_URL), true);
    assert.equal(isLegacyOriginalWebhookUrl(`  ${LEGACY_ORIGINAL_WEBHOOK_URL}  `), true);
    assert.equal(
      isLegacyOriginalWebhookUrl('https://script.google.com/macros/s/AKfycbNewAppSpecific12345/exec'),
      false
    );
    assert.equal(isLegacyOriginalWebhookUrl(''), false);

    const legacyCheck = validateAppsScriptWebhookUrl(LEGACY_ORIGINAL_WEBHOOK_URL);
    assert.equal(legacyCheck.valid, false);
    assert.equal(legacyCheck.isLegacy, true);
  });

  it('validates new webhook URLs and rejects spreadsheet or malformed URLs', () => {
    assert.equal(validateAppsScriptWebhookUrl('').valid, false);
    assert.equal(validateAppsScriptWebhookUrl('ftp://example.com').valid, false);

    const sheetUrlCheck = validateAppsScriptWebhookUrl(
      'https://docs.google.com/spreadsheets/d/1abcDEF/edit'
    );
    assert.equal(sheetUrlCheck.valid, false);
    assert.equal(sheetUrlCheck.isSpreadsheetUrl, true);

    const validNewCheck = validateAppsScriptWebhookUrl(
      'https://script.google.com/macros/s/AKfycb_RPHS_DEDICATED_WEBHOOK_URL/exec'
    );
    assert.equal(validNewCheck.valid, true);
    assert.equal(validNewCheck.isLegacy, undefined);
  });
});

describe('Sync Engine Pure Helpers', () => {
  it('normalizes dates without shifting calendar days', () => {
    assert.equal(normalizeDateString('2026-08-13'), '2026-08-13');
    assert.equal(normalizeDateString('13/08/2026'), '2026-08-13');
    assert.equal(normalizeDateString('-'), '');
    assert.equal(normalizeDateString(''), '');
  });

  it('calculates next calibration +1 year cleanly', () => {
    const res = calculateNextCalibration('2030-05-10');
    assert.equal(res.nextDate, '2031-05-10');
    assert.equal(res.status, 'Terkalibrasi');

    const emptyRes = calculateNextCalibration('');
    assert.equal(emptyRes.nextDate, '');
    assert.equal(emptyRes.status, 'Perlu Kalibrasi');
  });

  it('merges datasets while filtering out deleted IDs and demo IDs', () => {
    const local = [
      { id: 'ALK-REAL-1', updatedAt: '2026-01-02T00:00:00Z', name: 'Ventilator' },
      { id: 'ALKES-2024-001', updatedAt: '2026-01-01T00:00:00Z', name: 'Demo Item' },
    ];
    const remote = [
      { id: 'ALK-REAL-1', updatedAt: '2026-01-01T00:00:00Z', name: 'Old Ventilator' },
      { id: 'ALK-REAL-2', updatedAt: '2026-01-03T00:00:00Z', name: 'Infusion Pump' },
      { id: 'ALK-DEL-1', updatedAt: '2026-01-01T00:00:00Z', name: 'Deleted Item' },
    ];

    const { merged, pendingToPush } = mergeDatasets(local, remote, {
      'ALK-DEL-1': 1700000000,
    });

    assert.equal(merged.length, 2);
    assert.equal(merged.find((i) => i.id === 'ALK-REAL-1')?.name, 'Ventilator');
    assert.equal(merged.find((i) => i.id === 'ALK-REAL-2')?.name, 'Infusion Pump');
    assert.equal(pendingToPush.length, 1);
    assert.equal(pendingToPush[0].id, 'ALK-REAL-1');
  });
});
