import React, { useState, useEffect, useRef } from 'react';
import {
  FileSpreadsheet,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Save,
  Download,
  Mail,
  Layers,
  FileCheck2,
  Wrench,
  FileText,
  X,
  Code2,
  Database,
  ArrowRight,
  DownloadCloud,
  UploadCloud,
  ShieldCheck,
  Zap,
  Upload,
  Link as LinkIcon,
  PlusCircle,
  Trash2,
  ClipboardList,
} from 'lucide-react';
import {
  AlkesItem,
  BeritaAcaraPenarikan,
  PemeliharaanItem,
  PerbaikanItem,
  PermintaanBarangItem,
  Teknisi,
} from '../types';
import {
  exportToCsv,
  getSystemConfig,
  GOOGLE_APPS_SCRIPT_SAMPLE,
  pullFromGoogleSheets,
  saveSystemConfig,
  syncToGoogleSheets,
  testGoogleSheetsConnection,
  importFromGoogleSheetUrl,
  parseCsvStringToAlkes,
  parseExcelBufferToAlkes,
  pushBatchAlkesToBackend,
  normalizeDateString,
  purgeDemoDataFromServerAndSheets,
  clearAllAppDataFromServerAndLocal,
} from '../utils/syncEngine';
import { validateAppsScriptWebhookUrl } from '../utils/appStorage';

interface GoogleSheetSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  inventaris: AlkesItem[];
  pemeliharaan: PemeliharaanItem[];
  perbaikan: PerbaikanItem[];
  beritaAcara: BeritaAcaraPenarikan[];
  permintaanBarang?: PermintaanBarangItem[];
  currentTeknisi: Teknisi;
  theme?: 'light' | 'dark';
  onShowNotification?: (type: 'info' | 'warning' | 'sync', title: string, message: string) => void;
  onAllDataCleared?: () => void;
  onDataSynced?: (data: {
    inventaris?: AlkesItem[];
    pemeliharaan?: PemeliharaanItem[];
    perbaikan?: PerbaikanItem[];
    beritaAcara?: BeritaAcaraPenarikan[];
    permintaanBarang?: PermintaanBarangItem[];
  }) => void;
}

export const GoogleSheetSyncModal: React.FC<GoogleSheetSyncModalProps> = ({
  isOpen,
  onClose,
  inventaris = [],
  pemeliharaan = [],
  perbaikan = [],
  beritaAcara = [],
  permintaanBarang = [],
  theme = 'dark',
  onShowNotification,
  onAllDataCleared,
  onDataSynced,
}) => {
  const isLight = theme === 'light';

  const [webhookUrl, setWebhookUrl] = useState('');
  const [savedWebhookUrl, setSavedWebhookUrl] = useState('');
  const [databaseFile, setDatabaseFile] = useState('data/db-rphs.json');
  const [designatedEmail, setDesignatedEmail] = useState('bulukumba17101994@gmail.com');
  const [autoSyncEnabled, setAutoSyncEnabled] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isPulling, setIsPulling] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [statusMessage, setStatusMessage] = useState('');
  const [testResult, setTestResult] = useState<{ success?: boolean; message?: string } | null>(null);
  const [copiedScript, setCopiedScript] = useState(false);
  const [activeTab, setActiveTab] = useState<'sync' | 'import' | 'script' | 'csv' | 'email'>('sync');

  // Inline confirmation & import feedback states (no window.alert / window.confirm)
  const [isPurgingDemo, setIsPurgingDemo] = useState(false);
  const [confirmPurgeDemo, setConfirmPurgeDemo] = useState(false);
  const [isClearingAll, setIsClearingAll] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  // Direct Google Spreadsheet URL Import state
  const [directSheetUrl, setDirectSheetUrl] = useState('');
  const [isImportingUrl, setIsImportingUrl] = useState(false);
  const [importedPreview, setImportedPreview] = useState<AlkesItem[] | null>(null);
  const [importFeedback, setImportFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load existing config on open
  useEffect(() => {
    if (isOpen) {
      setConfirmPurgeDemo(false);
      setConfirmClearAll(false);
      setTestResult(null);
      setStatusMessage('');
      setSyncStatus('idle');
      setImportFeedback(null);
      getSystemConfig().then((cfg) => {
        if (cfg) {
          const url = cfg.googleSheetsWebhookUrl || '';
          setWebhookUrl(url);
          setSavedWebhookUrl(url);
          setDesignatedEmail(cfg.designatedEmail || 'bulukumba17101994@gmail.com');
          setAutoSyncEnabled(cfg.autoSyncEnabled ?? true);
          if (cfg.databaseFile) {
            setDatabaseFile(cfg.databaseFile);
          }
        }
      });
    }
  }, [isOpen]);

  const handleSaveConfig = async () => {
    const trimmedUrl = webhookUrl.trim();
    if (trimmedUrl) {
      const check = validateAppsScriptWebhookUrl(trimmedUrl);
      if (!check.valid) {
        setTestResult({ success: false, message: check.reason });
        return;
      }
    }

    const res = await saveSystemConfig({
      googleSheetsWebhookUrl: trimmedUrl,
      designatedEmail: designatedEmail.trim(),
      autoSyncEnabled,
    });

    if (res && res.success === false) {
      setTestResult({ success: false, message: res.error || 'Gagal menyimpan konfigurasi webhook.' });
      return;
    }

    setSavedWebhookUrl(trimmedUrl);
    setTestResult({
      success: true,
      message: trimmedUrl
        ? 'URL Google Apps Script Webhook khusus aplikasi ini berhasil disimpan.'
        : 'URL Webhook dikosongkan. Aplikasi berjalan menggunakan database lokal tersendiri.',
    });

    if (onShowNotification) {
      onShowNotification(
        'info',
        'Konfigurasi Disimpan',
        trimmedUrl
          ? 'Pengaturan Google Spreadsheet Webhook tersendiri berhasil diperbarui.'
          : 'Pengaturan Email & Database Tersendiri berhasil diperbarui.'
      );
    }
  };

  const handleTestWebhook = async () => {
    const trimmedUrl = webhookUrl.trim();
    const check = validateAppsScriptWebhookUrl(trimmedUrl);
    if (!check.valid) {
      setTestResult({ success: false, message: check.reason });
      return;
    }

    setIsTesting(true);
    setTestResult(null);
    try {
      const res = await testGoogleSheetsConnection(trimmedUrl);
      if (res && res.success) {
        setSavedWebhookUrl(trimmedUrl);
        setTestResult({
          success: true,
          message: res.message || 'Koneksi ke Google Apps Script Webhook khusus aplikasi ini berhasil aktif!',
        });
      } else {
        setTestResult({
          success: false,
          message: res?.error || 'Gagal terhubung. Pastikan izin deployment Web App diatur "Anyone".',
        });
      }
    } catch (e: any) {
      setTestResult({ success: false, message: e.message || 'Koneksi gagal terhubung.' });
    } finally {
      setIsTesting(false);
    }
  };

  const handleTriggerSync = async () => {
    const trimmedUrl = webhookUrl.trim();
    if (!trimmedUrl) {
      setSyncStatus('error');
      setStatusMessage(
        'URL Google Apps Script Webhook belum diatur untuk aplikasi ini. Silakan buat Google Spreadsheet baru, pasang Code.gs v4.0, lalu tempelkan URL Web App (/exec) di kolom di atas.'
      );
      return;
    }

    const check = validateAppsScriptWebhookUrl(trimmedUrl);
    if (!check.valid) {
      setSyncStatus('error');
      setStatusMessage(check.reason || 'URL Webhook tidak valid.');
      return;
    }

    setIsSyncing(true);
    setSyncStatus('idle');
    setStatusMessage('');

    try {
      const res = await syncToGoogleSheets({
        webhookUrl: trimmedUrl,
        inventaris,
        pemeliharaan,
        perbaikan,
        beritaAcara,
        permintaanBarang,
      });

      if (res && res.success) {
        setSavedWebhookUrl(trimmedUrl);
        setSyncStatus('success');
        const hasWebhook = res.webhook?.attempted;
        const webhookOk = res.webhook?.ok;
        setStatusMessage(
          hasWebhook
            ? webhookOk
              ? `Berhasil disinkronisasi ke Google Spreadsheet khusus aplikasi ini (${res.counts.inventaris} alkes, ${res.counts.pemeliharaan} PPM, ${res.counts.perbaikan} SPK, ${res.counts.beritaAcara} BAP, ${res.counts.permintaanBarang || 0} Permintaan).`
              : `Data disimpan di database server (${databaseFile}). Webhook merespons: ${res.webhook?.error || 'Periksa izin Web App'}`
            : `Seluruh data (${res.counts.inventaris} alkes, ${res.counts.pemeliharaan} PPM, ${res.counts.perbaikan} SPK, ${res.counts.beritaAcara} BAP, ${res.counts.permintaanBarang || 0} Permintaan) tersimpan di database server.`
        );
        if (onShowNotification) {
          onShowNotification(
            'sync',
            'Sinkronisasi Google Sheet Berhasil',
            `${inventaris.length} data alkes & modul terkait telah diperbarui ke Spreadsheet tersendiri.`
          );
        }
      } else {
        setSyncStatus('error');
        setStatusMessage(res?.error || 'Gagal menghubungi server sinkronisasi. Periksa koneksi & URL Webhook.');
      }
    } catch (e: any) {
      setSyncStatus('error');
      setStatusMessage(e.message || 'Terjadi kesalahan saat sinkronisasi');
    } finally {
      setIsSyncing(false);
    }
  };

  const handlePullData = async () => {
    const trimmedUrl = webhookUrl.trim();
    if (!trimmedUrl) {
      setSyncStatus('error');
      setStatusMessage(
        'URL Google Apps Script Webhook belum diatur. Masukkan URL Web App (/exec) milik aplikasi ini terlebih dahulu.'
      );
      return;
    }

    const check = validateAppsScriptWebhookUrl(trimmedUrl);
    if (!check.valid) {
      setSyncStatus('error');
      setStatusMessage(check.reason || 'URL Webhook tidak valid.');
      return;
    }

    setIsPulling(true);
    setSyncStatus('idle');
    setStatusMessage('');

    try {
      const res = await pullFromGoogleSheets(trimmedUrl);
      if (res && res.success && res.data) {
        setSavedWebhookUrl(trimmedUrl);
        setSyncStatus('success');
        setStatusMessage(
          `Berhasil menarik data terbaru dari Google Spreadsheet khusus aplikasi ini (${res.counts.inventaris} alkes, ${res.counts.pemeliharaan} PPM, ${res.counts.perbaikan} SPK, ${res.counts.beritaAcara} BAP, ${res.counts.permintaanBarang || 0} Permintaan).`
        );
        if (onDataSynced) {
          const sanitizedData = {
            ...res.data,
            inventaris: (res.data.inventaris || []).map((i: AlkesItem) => ({
              ...i,
              kalibrasiTerakhir: normalizeDateString(i.kalibrasiTerakhir),
              kalibrasiBerikutnya: normalizeDateString(i.kalibrasiBerikutnya),
            })),
          };
          onDataSynced(sanitizedData);
        }
        if (onShowNotification) {
          onShowNotification(
            'sync',
            'Tarik Data Berhasil',
            `Data terbaru dari Google Sheet khusus aplikasi ini telah dimuat (${res.counts.inventaris} alkes).`
          );
        }
      } else {
        setSyncStatus('error');
        setStatusMessage(res?.error || 'Gagal menarik data dari Google Spreadsheet. Periksa URL Web App atau izin link.');
      }
    } catch (e: any) {
      setSyncStatus('error');
      setStatusMessage(e.message || 'Terjadi kesalahan saat menarik data');
    } finally {
      setIsPulling(false);
    }
  };

  const handlePurgeDemo = async () => {
    if (!confirmPurgeDemo) {
      setConfirmPurgeDemo(true);
      return;
    }
    setConfirmPurgeDemo(false);
    setIsPurgingDemo(true);
    setStatusMessage('');
    try {
      const res = await purgeDemoDataFromServerAndSheets();
      if (res && res.success) {
        if (onDataSynced) {
          onDataSynced({
            inventaris: [],
            pemeliharaan: [],
            perbaikan: [],
            beritaAcara: [],
            permintaanBarang: [],
          });
        }
        setSyncStatus('success');
        setStatusMessage('Seluruh data demo bawaan berhasil dibersihkan dari database aplikasi ini!');
        if (onShowNotification) {
          onShowNotification(
            'sync',
            'Data Demo Berhasil Dihapus',
            'Semua data demo telah dibersihkan secara permanen.'
          );
        }
      } else {
        setSyncStatus('error');
        setStatusMessage(res?.error || 'Gagal menghapus data demo.');
      }
    } catch (e: any) {
      setSyncStatus('error');
      setStatusMessage('Gagal: ' + (e.message || String(e)));
    } finally {
      setIsPurgingDemo(false);
    }
  };

  const handleClearAllAppData = async () => {
    if (!confirmClearAll) {
      setConfirmClearAll(true);
      return;
    }
    setConfirmClearAll(false);
    setIsClearingAll(true);
    setStatusMessage('');
    try {
      const res = await clearAllAppDataFromServerAndLocal();
      if (res && res.success) {
        if (onAllDataCleared) {
          onAllDataCleared();
        }
        setSyncStatus('success');
        setStatusMessage(
          `Seluruh data aplikasi pada database tersendiri (${databaseFile}) dan penyimpanan lokal berhasil dikosongkan.`
        );
        if (onShowNotification) {
          onShowNotification(
            'sync',
            'Database Aplikasi Dikosongkan',
            'Seluruh inventaris, PPM, SPK perbaikan, BAP, dan permintaan barang telah di-reset ke kondisi kosong.'
          );
        }
      } else {
        setSyncStatus('error');
        setStatusMessage(res?.error || 'Gagal mengosongkan seluruh data aplikasi.');
      }
    } catch (e: any) {
      setSyncStatus('error');
      setStatusMessage('Gagal mengosongkan data: ' + (e.message || String(e)));
    } finally {
      setIsClearingAll(false);
    }
  };

  // Handler: Import directly from Google Spreadsheet Link
  const handleImportDirectUrl = async () => {
    if (!directSheetUrl.trim()) {
      setImportFeedback({
        type: 'error',
        message: 'Silakan masukkan link Google Spreadsheet (misal: https://docs.google.com/spreadsheets/d/.../edit).',
      });
      return;
    }

    setIsImportingUrl(true);
    setImportFeedback(null);
    try {
      const res = await importFromGoogleSheetUrl(directSheetUrl.trim());
      if (res && res.success && res.data) {
        if (onDataSynced) {
          const sanitizedData = {
            ...res.data,
            inventaris: (res.data.inventaris || []).map((i: AlkesItem) => ({
              ...i,
              kalibrasiTerakhir: normalizeDateString(i.kalibrasiTerakhir),
              kalibrasiBerikutnya: normalizeDateString(i.kalibrasiBerikutnya),
            })),
          };
          onDataSynced(sanitizedData);
        }
        const count = res.importedCount || res.counts?.inventaris || 0;
        if (onShowNotification) {
          onShowNotification(
            'sync',
            'Impor Google Spreadsheet Berhasil',
            `${count} data inventaris alat kesehatan berhasil diimpor ke aplikasi!`
          );
        }
        setImportFeedback({
          type: 'success',
          message: `Berhasil! Sebanyak ${count} data alkes dari Google Spreadsheet berhasil dimasukkan ke database aplikasi ini.`,
        });
        setDirectSheetUrl('');
      } else {
        setImportFeedback({
          type: 'error',
          message: res?.error || 'Gagal mengimpor dari link Google Spreadsheet. Pastikan akses sharing diatur "Anyone with link".',
        });
      }
    } catch (e: any) {
      setImportFeedback({
        type: 'error',
        message: 'Gagal mengimpor: ' + (e.message || String(e)),
      });
    } finally {
      setIsImportingUrl(false);
    }
  };

  // Handler: Upload Excel / CSV file
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportFeedback(null);
    const fileName = file.name.toLowerCase();
    const reader = new FileReader();

    if (fileName.endsWith('.csv') || fileName.endsWith('.txt')) {
      reader.onload = (evt) => {
        const text = evt.target?.result as string;
        if (text) {
          const parsed = parseCsvStringToAlkes(text);
          if (parsed.length === 0) {
            setImportFeedback({
              type: 'error',
              message: 'File CSV tidak memiliki data alkes yang valid atau kolom tidak terdeteksi.',
            });
          } else {
            setImportedPreview(parsed);
          }
        }
      };
      reader.readAsText(file);
    } else if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls')) {
      reader.onload = (evt) => {
        const buffer = evt.target?.result as ArrayBuffer;
        if (buffer) {
          const parsed = parseExcelBufferToAlkes(buffer);
          if (parsed.length === 0) {
            setImportFeedback({
              type: 'error',
              message: 'File Excel tidak memiliki data alkes yang valid atau kolom tidak terdeteksi.',
            });
          } else {
            setImportedPreview(parsed);
          }
        }
      };
      reader.readAsArrayBuffer(file);
    } else {
      setImportFeedback({
        type: 'error',
        message: 'Format file tidak didukung. Harap unggah file .xlsx, .xls, atau .csv.',
      });
    }
  };

  // Handler: Confirm Save Imported Preview to Inventaris
  const handleConfirmImportPreview = async () => {
    if (!importedPreview || importedPreview.length === 0) return;

    const map = new Map<string, AlkesItem>();
    inventaris.forEach((i) => map.set(i.id, i));
    importedPreview.forEach((item) => {
      map.set(item.id, item);
    });

    const merged = Array.from(map.values());

    if (onDataSynced) {
      onDataSynced({ inventaris: merged });
    }

    await pushBatchAlkesToBackend(merged);

    if (onShowNotification) {
      onShowNotification(
        'sync',
        'Impor Berhasil',
        `Sebanyak ${importedPreview.length} alat kesehatan berhasil ditambahkan ke inventaris.`
      );
    }

    setImportFeedback({
      type: 'success',
      message: `Sukses! ${importedPreview.length} data alat kesehatan berhasil diinput ke inventaris aplikasi ini.`,
    });
    setImportedPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleCopyScript = () => {
    navigator.clipboard.writeText(GOOGLE_APPS_SCRIPT_SAMPLE);
    setCopiedScript(true);
    setTimeout(() => setCopiedScript(false), 2500);
  };

  if (!isOpen) return null;

  const totalAllRecords =
    inventaris.length +
    pemeliharaan.length +
    perbaikan.length +
    beritaAcara.length +
    permintaanBarang.length;

  const cardSurface = isLight
    ? 'border-slate-200 bg-slate-50 text-slate-900'
    : 'border-zinc-800 bg-zinc-950/90 text-white';

  const summaryCardSurface = isLight
    ? 'border-slate-200 bg-white text-slate-900 shadow-xs'
    : 'border-zinc-800 bg-zinc-950 text-white';

  const inputSurface = isLight
    ? 'border-slate-300 bg-white text-slate-900 placeholder-slate-400 focus:border-emerald-600'
    : 'border-zinc-700 bg-zinc-900 text-zinc-100 placeholder-zinc-500 focus:border-red-500';

  const mutedText = isLight ? 'text-slate-600' : 'text-zinc-400';

  return (
    <div
      id="modal-google-sheets-sync"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
    >
      <div
        className={`relative w-full max-w-4xl rounded-3xl border shadow-2xl my-6 flex flex-col max-h-[90vh] ${
          isLight
            ? 'border-slate-300 bg-white text-slate-900'
            : 'border-red-900 bg-zinc-900 text-white'
        }`}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between border-b p-5 rounded-t-3xl ${
            isLight
              ? 'border-slate-200 bg-gradient-to-r from-red-700 via-red-600 to-rose-700 text-white keep-white'
              : 'border-zinc-800 bg-gradient-to-r from-red-950 via-zinc-900 to-zinc-900 text-white'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-950 text-emerald-400 border border-emerald-700 shadow-md keep-white">
              <FileSpreadsheet className="h-6 w-6 text-emerald-400" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-emerald-600 px-2 py-0.5 text-[10px] font-black uppercase text-white keep-white">
                  SMART CLOUD SYNC &amp; IMPORT
                </span>
                <span className="text-[11px] font-mono text-white/85">
                  DATABASE TERSENDIRI ↔ SPREADSHEET KHUSUS
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-black text-white keep-white mt-0.5">
                Pusat Sinkronisasi &amp; Impor Data Google Spreadsheet
              </h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl border border-white/25 bg-black/20 p-2 text-white hover:bg-black/35 transition-colors cursor-pointer keep-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div
          className={`flex flex-wrap items-center gap-1 border-b px-5 pt-2 ${
            isLight ? 'border-slate-200 bg-slate-50' : 'border-zinc-800 bg-zinc-950/60'
          }`}
        >
          <button
            onClick={() => setActiveTab('sync')}
            className={`flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              activeTab === 'sync'
                ? isLight
                  ? 'border-emerald-600 text-emerald-700 bg-emerald-50'
                  : 'border-emerald-500 text-emerald-400 bg-emerald-950/20'
                : isLight
                ? 'border-transparent text-slate-600 hover:text-slate-900'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Sinkronisasi Webhook 2-Arah</span>
          </button>

          <button
            onClick={() => setActiveTab('import')}
            className={`flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              activeTab === 'import'
                ? isLight
                  ? 'border-rose-600 text-rose-800 bg-rose-50'
                  : 'border-red-500 text-red-400 bg-red-950/20'
                : isLight
                ? 'border-transparent text-slate-600 hover:text-slate-900'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Impor Link Sheet / File Excel / CSV</span>
            <span className="rounded-full bg-red-600 px-1.5 py-0.2 text-[9px] text-white keep-white">Praktis</span>
          </button>

          <button
            onClick={() => setActiveTab('script')}
            className={`flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              activeTab === 'script'
                ? isLight
                  ? 'border-rose-600 text-rose-800 bg-rose-50'
                  : 'border-red-500 text-red-400 bg-red-950/20'
                : isLight
                ? 'border-transparent text-slate-600 hover:text-slate-900'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" />
            <span>Kode Apps Script (Code.gs v4.0)</span>
          </button>

          <button
            onClick={() => setActiveTab('csv')}
            className={`flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              activeTab === 'csv'
                ? isLight
                  ? 'border-rose-600 text-rose-800 bg-rose-50'
                  : 'border-red-500 text-red-400 bg-red-950/20'
                : isLight
                ? 'border-transparent text-slate-600 hover:text-slate-900'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Download className="h-3.5 w-3.5" />
            <span>Unduh CSV</span>
          </button>

          <button
            onClick={() => setActiveTab('email')}
            className={`flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              activeTab === 'email'
                ? isLight
                  ? 'border-rose-600 text-rose-800 bg-rose-50'
                  : 'border-red-500 text-red-400 bg-red-950/20'
                : isLight
                ? 'border-transparent text-slate-600 hover:text-slate-900'
                : 'border-transparent text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Mail className="h-3.5 w-3.5" />
            <span>Email Laporan BAP</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Tab 1: Sync Realtime Webhook */}
          {activeTab === 'sync' && (
            <div className="space-y-5">
              {/* Isolated Database & Webhook Status Banner */}
              <div
                id="banner-isolated-db-status"
                className={`rounded-2xl border p-3.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                  savedWebhookUrl
                    ? isLight
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                      : 'border-emerald-800/80 bg-emerald-950/40 text-emerald-200'
                    : isLight
                    ? 'border-amber-300 bg-amber-50 text-amber-950'
                    : 'border-amber-800/80 bg-amber-950/40 text-amber-200'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <ShieldCheck
                    className={`h-4 w-4 shrink-0 mt-0.5 ${
                      savedWebhookUrl
                        ? isLight
                          ? 'text-emerald-600'
                          : 'text-emerald-400'
                        : isLight
                        ? 'text-amber-600'
                        : 'text-amber-400'
                    }`}
                  />
                  <div>
                    <p className="font-bold">
                      Database Tersendiri ({databaseFile}) • Terisolasi dari Aplikasi Sebelumnya
                    </p>
                    <p className="text-[11px] opacity-90 mt-0.5">
                      {savedWebhookUrl
                        ? 'Webhook khusus aplikasi ini sudah terhubung. Sinkronisasi hanya mengarah ke Spreadsheet baru Anda.'
                        : 'URL Google Apps Script Webhook masih kosong (terpisah dari bawaan aplikasi lama). Buat Spreadsheet baru lalu tempelkan URL Web App (/exec) khusus aplikasi ini.'}
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 self-start sm:self-center rounded-lg px-2.5 py-1 text-[10px] font-black uppercase border ${
                    savedWebhookUrl
                      ? isLight
                        ? 'bg-emerald-600 text-white border-emerald-700 keep-white'
                        : 'bg-emerald-900/70 text-emerald-300 border-emerald-700'
                      : isLight
                      ? 'bg-amber-600 text-white border-amber-700 keep-white'
                      : 'bg-amber-900/70 text-amber-300 border-amber-700'
                  }`}
                >
                  {savedWebhookUrl ? 'Webhook Terhubung' : 'Belum Dikonfigurasi'}
                </span>
              </div>

              {/* Summary card */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                <div className={`rounded-2xl border p-3 flex flex-col justify-between ${summaryCardSurface}`}>
                  <div className={`flex items-center justify-between ${mutedText}`}>
                    <span className="text-[11px] font-bold uppercase">Inventaris</span>
                    <Layers className="h-4 w-4 text-red-500" />
                  </div>
                  <div className="mt-2 text-lg font-black">{inventaris.length} Alkes</div>
                </div>

                <div className={`rounded-2xl border p-3 flex flex-col justify-between ${summaryCardSurface}`}>
                  <div className={`flex items-center justify-between ${mutedText}`}>
                    <span className="text-[11px] font-bold uppercase">PPM Terjadwal</span>
                    <FileCheck2 className="h-4 w-4 text-emerald-500" />
                  </div>
                  <div className="mt-2 text-lg font-black">{pemeliharaan.length} Kegiatan</div>
                </div>

                <div className={`rounded-2xl border p-3 flex flex-col justify-between ${summaryCardSurface}`}>
                  <div className={`flex items-center justify-between ${mutedText}`}>
                    <span className="text-[11px] font-bold uppercase">SPK Perbaikan</span>
                    <Wrench className="h-4 w-4 text-amber-500" />
                  </div>
                  <div className="mt-2 text-lg font-black">{perbaikan.length} SPK</div>
                </div>

                <div className={`rounded-2xl border p-3 flex flex-col justify-between ${summaryCardSurface}`}>
                  <div className={`flex items-center justify-between ${mutedText}`}>
                    <span className="text-[11px] font-bold uppercase">BAP Penarikan</span>
                    <FileText className="h-4 w-4 text-rose-500" />
                  </div>
                  <div className="mt-2 text-lg font-black">{beritaAcara.length} Dokumen</div>
                </div>

                <div className={`rounded-2xl border p-3 flex flex-col justify-between col-span-2 sm:col-span-1 ${summaryCardSurface}`}>
                  <div className={`flex items-center justify-between ${mutedText}`}>
                    <span className="text-[11px] font-bold uppercase">Permintaan</span>
                    <ClipboardList className="h-4 w-4 text-sky-500" />
                  </div>
                  <div className="mt-2 text-lg font-black">{permintaanBarang.length} Usulan</div>
                </div>
              </div>

              {/* Webhook Configuration Section */}
              <div className={`rounded-3xl border p-5 space-y-4 ${cardSurface}`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold flex items-center gap-2">
                      <Zap className="h-4 w-4 text-emerald-500" />
                      <span>URL Google Apps Script Webhook (Auto-Sync Khusus Aplikasi Ini)</span>
                    </h3>
                    <p className={`text-xs ${mutedText}`}>
                      Masukkan URL Web App baru hasil deploy Apps Script dari Spreadsheet tersendiri Anda (akhiran <code>/exec</code>).
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('script')}
                    className={`text-xs font-bold underline flex items-center gap-1 self-start sm:self-auto cursor-pointer ${
                      isLight ? 'text-red-700 hover:text-red-800' : 'text-red-400 hover:text-red-300'
                    }`}
                  >
                    <span>Lihat Cara Pasang Script v4.0</span>
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>

                <div className="space-y-2">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      id="input-google-sheets-webhook-url"
                      type="url"
                      value={webhookUrl}
                      onChange={(e) => setWebhookUrl(e.target.value)}
                      placeholder="https://script.google.com/macros/s/URL_BARU_KHUSUS_APLIKASI_INI/exec"
                      className={`flex-1 rounded-2xl border py-3 px-4 text-xs font-mono focus:outline-none focus:ring-1 ${inputSurface}`}
                    />
                    <div className="flex gap-2">
                      <button
                        id="btn-test-webhook"
                        onClick={handleTestWebhook}
                        disabled={isTesting || !webhookUrl.trim()}
                        className={`flex items-center justify-center gap-1.5 rounded-2xl border px-4 py-2.5 text-xs font-bold disabled:opacity-50 transition-all cursor-pointer ${
                          isLight
                            ? 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                            : 'border-zinc-700 bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
                        }`}
                        title="Tes konektivitas ke Google Apps Script Webhook"
                      >
                        <RefreshCw className={`h-3.5 w-3.5 ${isTesting ? 'animate-spin' : ''}`} />
                        <span>{isTesting ? 'Mengecek...' : 'Tes Koneksi'}</span>
                      </button>
                      <button
                        id="btn-save-sheet-config"
                        onClick={handleSaveConfig}
                        className={`flex items-center justify-center gap-1.5 rounded-2xl border px-4 py-2.5 text-xs font-bold transition-all cursor-pointer ${
                          isLight
                            ? 'bg-slate-900 border-slate-900 hover:bg-slate-800 text-white keep-white'
                            : 'bg-zinc-800 border-zinc-700 hover:bg-zinc-700 text-white'
                        }`}
                      >
                        <Save className="h-3.5 w-3.5" />
                        <span>Simpan</span>
                      </button>
                    </div>
                  </div>

                  {/* Test Result Indicator */}
                  {testResult && (
                    <div
                      id="webhook-test-result"
                      className={`flex items-center gap-2 rounded-xl p-3 text-xs font-medium ${
                        testResult.success
                          ? isLight
                            ? 'bg-emerald-50 border border-emerald-300 text-emerald-950'
                            : 'bg-emerald-950/80 border border-emerald-800 text-emerald-300'
                          : isLight
                          ? 'bg-red-50 border border-red-300 text-red-950'
                          : 'bg-red-950/80 border border-red-800 text-red-300'
                      }`}
                    >
                      {testResult.success ? (
                        <CheckCircle2 className={`h-4 w-4 shrink-0 ${isLight ? 'text-emerald-600' : 'text-emerald-400'}`} />
                      ) : (
                        <AlertTriangle className={`h-4 w-4 shrink-0 ${isLight ? 'text-red-600' : 'text-red-400'}`} />
                      )}
                      <span>{testResult.message}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Sync Actions */}
              <div className={`rounded-3xl border p-5 space-y-4 ${cardSurface}`}>
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <h3 className="text-sm font-bold">Aksi Sinkronisasi Data Google Spreadsheet</h3>
                    <p className={`text-xs ${mutedText}`}>
                      Tarik data terbaru dari Spreadsheet khusus aplikasi ini atau kirim data dari aplikasi ke Spreadsheet tersebut.
                    </p>
                  </div>
                </div>

                {statusMessage && (
                  <div
                    id="sync-status-message"
                    className={`rounded-2xl p-4 text-xs font-mono leading-relaxed border ${
                      syncStatus === 'success'
                        ? isLight
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                          : 'bg-emerald-950/60 border-emerald-800 text-emerald-200'
                        : syncStatus === 'error'
                        ? isLight
                          ? 'bg-red-50 border-red-300 text-red-950'
                          : 'bg-red-950/60 border-red-800 text-red-200'
                        : isLight
                        ? 'bg-slate-100 border-slate-300 text-slate-800'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-300'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      {syncStatus === 'success' ? (
                        <CheckCircle2 className={`h-4 w-4 shrink-0 mt-0.5 ${isLight ? 'text-emerald-600' : 'text-emerald-400'}`} />
                      ) : (
                        <AlertTriangle className={`h-4 w-4 shrink-0 mt-0.5 ${isLight ? 'text-red-600' : 'text-red-400'}`} />
                      )}
                      <div>{statusMessage}</div>
                    </div>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
                  <button
                    id="btn-pull-sheet-data"
                    onClick={handlePullData}
                    disabled={isPulling || isSyncing || isPurgingDemo || isClearingAll}
                    className={`flex-1 w-full sm:w-auto flex items-center justify-center gap-2 rounded-2xl border px-5 py-3 text-xs font-black uppercase tracking-wider transition-all active:scale-95 disabled:opacity-50 shadow-sm cursor-pointer ${
                      isLight
                        ? 'bg-white border-slate-300 text-slate-900 hover:bg-slate-100'
                        : 'bg-zinc-800 border-zinc-700 text-zinc-100 hover:bg-zinc-700 hover:text-white'
                    }`}
                    title="Tarik data terbaru dari Google Spreadsheet ke dalam aplikasi ini"
                  >
                    <DownloadCloud className={`h-4 w-4 text-emerald-500 ${isPulling ? 'animate-bounce' : ''}`} />
                    <span>{isPulling ? 'Menarik Data...' : 'Tarik Data dari Sheet (Pull)'}</span>
                  </button>

                  <button
                    id="btn-trigger-full-sheet-sync"
                    onClick={handleTriggerSync}
                    disabled={isSyncing || isPulling || isPurgingDemo || isClearingAll}
                    className="keep-white flex-1 w-full sm:w-auto flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-700 px-5 py-3 text-xs font-black uppercase tracking-wider text-white shadow-lg hover:from-emerald-500 hover:to-teal-600 transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
                    title="Kirim dan sinkronkan seluruh data aplikasi ke Google Spreadsheet"
                  >
                    <UploadCloud className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} />
                    <span>{isSyncing ? 'Menyinkronkan...' : 'Kirim Data ke Sheet (Push)'}</span>
                  </button>
                </div>

                {/* Reset / Kosongkan Data Controls with inline confirmation */}
                <div className={`pt-3 border-t space-y-2.5 ${isLight ? 'border-slate-200' : 'border-zinc-800/80'}`}>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {!confirmPurgeDemo ? (
                      <button
                        id="btn-purge-demo-data"
                        onClick={handlePurgeDemo}
                        disabled={isPurgingDemo || isClearingAll || isSyncing || isPulling}
                        className={`w-full flex items-center justify-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-bold transition-all disabled:opacity-50 cursor-pointer ${
                          isLight
                            ? 'bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-950'
                            : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700 text-zinc-200 hover:text-white'
                        }`}
                        title="Hapus permanen sisa data demo dari database aplikasi"
                      >
                        <Trash2 className={`h-4 w-4 text-amber-500 ${isPurgingDemo ? 'animate-spin' : ''}`} />
                        <span>{isPurgingDemo ? 'Membersihkan...' : 'Bersihkan Data Demo'}</span>
                      </button>
                    ) : (
                      <div
                        className={`flex items-center gap-2 rounded-2xl border p-2 ${
                          isLight ? 'border-amber-400 bg-amber-50 text-amber-950' : 'border-amber-700 bg-amber-950/40 text-amber-200'
                        }`}
                      >
                        <span className="flex-1 text-[11px] font-bold pl-1">Hapus sisa data demo?</span>
                        <button
                          id="btn-confirm-purge-demo"
                          onClick={handlePurgeDemo}
                          className="keep-white rounded-xl bg-amber-600 hover:bg-amber-500 px-3 py-1.5 text-[11px] font-black text-white cursor-pointer"
                        >
                          Ya, Hapus
                        </button>
                        <button
                          onClick={() => setConfirmPurgeDemo(false)}
                          className={`rounded-xl px-2.5 py-1.5 text-[11px] font-bold cursor-pointer ${
                            isLight ? 'bg-slate-200 text-slate-800 hover:bg-slate-300' : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                          }`}
                        >
                          Batal
                        </button>
                      </div>
                    )}

                    {!confirmClearAll ? (
                      <button
                        id="btn-clear-all-app-data"
                        onClick={handleClearAllAppData}
                        disabled={isClearingAll || isPurgingDemo || isSyncing || isPulling || totalAllRecords === 0}
                        className={`w-full flex items-center justify-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-bold transition-all disabled:opacity-65 cursor-pointer ${
                          isLight
                            ? 'bg-rose-50 hover:bg-rose-100 border-rose-300 text-rose-900'
                            : 'bg-red-950/40 hover:bg-red-900/60 border-red-800/70 text-red-300 hover:text-red-100'
                        }`}
                        title="Kosongkan seluruh data aplikasi dari database tersendiri dan cache perangkat"
                      >
                        <Database className={`h-4 w-4 text-rose-600 ${isClearingAll ? 'animate-spin' : ''}`} />
                        <span>
                          {isClearingAll
                            ? 'Mengosongkan Data...'
                            : `Kosongkan Seluruh Data (${totalAllRecords})`}
                        </span>
                      </button>
                    ) : (
                      <div
                        className={`flex items-center gap-2 rounded-2xl border p-2 ${
                          isLight ? 'border-red-400 bg-red-50 text-red-950' : 'border-red-700 bg-red-950/60 text-red-200'
                        }`}
                      >
                        <span className="flex-1 text-[11px] font-bold pl-1">
                          Kosongkan semua {totalAllRecords} data?
                        </span>
                        <button
                          id="btn-confirm-clear-all"
                          onClick={handleClearAllAppData}
                          className="keep-white rounded-xl bg-red-600 hover:bg-red-500 px-3 py-1.5 text-[11px] font-black text-white cursor-pointer"
                        >
                          Ya, Kosongkan
                        </button>
                        <button
                          onClick={() => setConfirmClearAll(false)}
                          className={`rounded-xl px-2.5 py-1.5 text-[11px] font-bold cursor-pointer ${
                            isLight ? 'bg-slate-200 text-slate-800 hover:bg-slate-300' : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                          }`}
                        >
                          Batal
                        </button>
                      </div>
                    )}
                  </div>
                  <p className={`text-[11px] text-center ${mutedText}`}>
                    Database aplikasi ini terpisah dari aplikasi asli sehingga pengelolaan atau pengosongan data tidak memengaruhi spreadsheet atau data aplikasi lama.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Direct Import from Google Sheet Link / Excel / CSV */}
          {activeTab === 'import' && (
            <div className="space-y-6">
              {importFeedback && (
                <div
                  className={`flex items-start gap-2.5 rounded-2xl border p-4 text-xs ${
                    importFeedback.type === 'success'
                      ? isLight
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                        : 'bg-emerald-950/70 border-emerald-800 text-emerald-200'
                      : isLight
                      ? 'bg-red-50 border-red-300 text-red-950'
                      : 'bg-red-950/70 border-red-800 text-red-200'
                  }`}
                >
                  {importFeedback.type === 'success' ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500 mt-0.5" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 shrink-0 text-red-500 mt-0.5" />
                  )}
                  <span className="flex-1">{importFeedback.message}</span>
                  <button
                    onClick={() => setImportFeedback(null)}
                    className={`${mutedText} hover:opacity-100 cursor-pointer`}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

              {/* Opsi 1: Link Google Spreadsheet */}
              <div className={`rounded-3xl border p-5 space-y-4 ${cardSurface}`}>
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-2xl border ${
                      isLight
                        ? 'bg-red-50 text-red-600 border-red-200'
                        : 'bg-red-950 text-red-400 border-red-900'
                    }`}
                  >
                    <LinkIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold">Cara 1: Tempel Link Google Spreadsheet Langsung</h3>
                    <p className={`text-xs ${mutedText}`}>
                      Cukup salin link Google Spreadsheet Anda (Pastikan akses sharing diatur: &quot;Siapa saja yang memiliki link&quot;).
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="url"
                      value={directSheetUrl}
                      onChange={(e) => setDirectSheetUrl(e.target.value)}
                      placeholder="https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5.../edit"
                      className={`flex-1 rounded-2xl border py-3 px-4 text-xs font-mono focus:outline-none ${inputSurface}`}
                    />
                    <button
                      onClick={handleImportDirectUrl}
                      disabled={isImportingUrl || !directSheetUrl.trim()}
                      className="keep-white flex items-center justify-center gap-2 rounded-2xl bg-red-700 hover:bg-red-600 px-5 py-3 text-xs font-bold text-white transition-all disabled:opacity-50 shrink-0 shadow-md cursor-pointer"
                    >
                      <DownloadCloud className={`h-4 w-4 ${isImportingUrl ? 'animate-bounce' : ''}`} />
                      <span>{isImportingUrl ? 'Mengimpor...' : 'Tarik & Impor ke Aplikasi'}</span>
                    </button>
                  </div>
                  <p className={`text-[11px] ${mutedText}`}>
                    Format kolom akan otomatis dicocokkan (Nama Alat, Ruangan, Merk, Tipe, SN, Kondisi, Kalibrasi, dll).
                  </p>
                </div>
              </div>

              {/* Opsi 2: Upload File Excel / CSV */}
              <div className={`rounded-3xl border p-5 space-y-4 ${cardSurface}`}>
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-2xl border ${
                      isLight
                        ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                        : 'bg-emerald-950 text-emerald-400 border-emerald-900'
                    }`}
                  >
                    <Upload className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold">Cara 2: Unggah File Excel (.xlsx, .xls) atau CSV (.csv)</h3>
                    <p className={`text-xs ${mutedText}`}>
                      Pilih file data alkes dari laptop atau HP Anda untuk diinput langsung ke sistem SIM-ALKES.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-3">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx, .xls, .csv, .txt"
                    onChange={handleFileUpload}
                    className="hidden"
                    id="file-upload-alkes-input"
                  />
                  <label
                    htmlFor="file-upload-alkes-input"
                    className={`w-full sm:w-auto flex-1 cursor-pointer flex items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-4 text-xs font-bold transition-all text-center ${
                      isLight
                        ? 'border-slate-300 hover:border-emerald-500 bg-white text-slate-700 hover:text-slate-950'
                        : 'border-zinc-700 hover:border-emerald-500 bg-zinc-900/60 text-zinc-300 hover:text-white'
                    }`}
                  >
                    <FileSpreadsheet className="h-5 w-5 text-emerald-500" />
                    <span>Pilih File Excel / CSV dari Perangkat</span>
                  </label>
                </div>

                {/* Preview Table of Uploaded File */}
                {importedPreview && (
                  <div
                    className={`rounded-2xl border p-4 space-y-3 ${
                      isLight ? 'border-emerald-300 bg-white' : 'border-emerald-800 bg-zinc-900'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-emerald-600 text-xs font-bold">
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Terdeteksi {importedPreview.length} Data Alkes Siap Diimpor</span>
                      </div>
                      <button
                        onClick={handleConfirmImportPreview}
                        className="keep-white flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-black text-white shadow-md transition-all cursor-pointer"
                      >
                        <PlusCircle className="h-4 w-4" />
                        <span>Masukkan ke Inventaris ({importedPreview.length})</span>
                      </button>
                    </div>

                    <div
                      className={`max-h-56 overflow-y-auto rounded-xl border p-2.5 space-y-2 text-[11px] font-mono ${
                        isLight ? 'border-slate-200 bg-slate-50' : 'border-zinc-800'
                      }`}
                    >
                      {importedPreview.slice(0, 15).map((item, idx) => (
                        <div
                          key={idx}
                          className={`rounded-lg border p-2.5 space-y-1 ${
                            isLight ? 'border-slate-200 bg-white' : 'border-zinc-800 bg-zinc-950/70 hover:bg-zinc-800/50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className={`${mutedText} font-bold`}>#{idx + 1}</span>
                              <span className="font-bold truncate">{item.namaAlat}</span>
                            </div>
                            <span
                              className={`shrink-0 px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                item.kondisi === 'Baik'
                                  ? isLight
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-emerald-950 text-emerald-300'
                                  : isLight
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-red-950 text-red-300'
                              }`}
                            >
                              {item.kondisi}
                            </span>
                          </div>
                          <div className={`flex flex-wrap items-center gap-x-3 gap-y-0.5 ${mutedText}`}>
                            <span className="text-emerald-600 font-semibold">{item.ruangan}</span>
                            <span>
                              {item.merk} {item.modelType}
                            </span>
                            <span>SN: {item.serialNumber || '-'}</span>
                          </div>
                        </div>
                      ))}
                      {importedPreview.length > 15 && (
                        <div className={`p-2 text-center text-xs rounded-lg ${mutedText}`}>
                          ... dan {importedPreview.length - 15} alkes lainnya
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tab 3: Apps Script Code */}
          {activeTab === 'script' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold">Kode Google Apps Script Khusus Aplikasi Ini (Code.gs v4.0)</h3>
                  <p className={`text-xs ${mutedText}`}>
                    Siapkan Google Spreadsheet baru yang terpisah dari aplikasi sebelumnya, lalu pasang script ini untuk sinkronisasi 5 sheet (Inventaris, PPM, SPK, BAP, Permintaan Barang).
                  </p>
                </div>
                <button
                  id="btn-copy-apps-script"
                  onClick={handleCopyScript}
                  className="keep-white flex items-center gap-1.5 rounded-xl bg-red-700 hover:bg-red-600 px-3.5 py-1.5 text-xs font-bold text-white transition-all shadow shrink-0 cursor-pointer"
                >
                  {copiedScript ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedScript ? 'Tersalin ke Clipboard!' : 'Salin Seluruh Script'}</span>
                </button>
              </div>

              <div
                className={`rounded-2xl border p-4 font-mono text-[11px] overflow-x-auto max-h-72 ${
                  isLight
                    ? 'border-slate-300 bg-slate-100 text-slate-900'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-300'
                }`}
              >
                <pre className={isLight ? 'text-slate-900' : 'text-zinc-300'}>{GOOGLE_APPS_SCRIPT_SAMPLE}</pre>
              </div>

              <div className={`rounded-2xl border p-4 text-xs space-y-2 ${cardSurface}`}>
                <p className="font-bold">Langkah Pemasangan Spreadsheet Baru (Terisolasi dari Aplikasi Lama):</p>
                <ol className={`list-decimal list-inside space-y-1.5 ${isLight ? 'text-slate-700' : 'text-zinc-300'}`}>
                  <li>
                    Buka{' '}
                    <a
                      href="https://sheets.new"
                      target="_blank"
                      rel="noreferrer"
                      className={`underline font-bold ${isLight ? 'text-red-700' : 'text-red-400'}`}
                    >
                      Google Spreadsheet Baru
                    </a>{' '}
                    (jangan gunakan spreadsheet aplikasi sebelum diremix agar data tidak bercampur).
                  </li>
                  <li>
                    Klik menu <strong>Extensions (Ekstensi) &gt; Apps Script</strong>.
                  </li>
                  <li>
                    Hapus kode bawaan{' '}
                    <code
                      className={`px-1.5 py-0.5 rounded font-mono text-[11px] ${
                        isLight ? 'bg-slate-200 text-slate-900' : 'bg-zinc-800 text-zinc-200'
                      }`}
                    >
                      function myFunction() &#123;&#125;
                    </code>
                    , lalu <strong>Paste (Tempel)</strong> seluruh kode v4.0 di atas.
                  </li>
                  <li>
                    Klik ikon <strong>Simpan (Disket / Ctrl+S)</strong>.
                  </li>
                  <li>
                    Klik tombol biru <strong>Deploy (Terapkan) &gt; New deployment (Deployment baru)</strong> di pojok kanan atas.
                  </li>
                  <li>
                    Klik ikon gerigi &gt; pilih tipe <strong>Web app (Aplikasi web)</strong>.
                  </li>
                  <li>
                    Isi konfigurasi:
                    <ul className={`list-disc list-inside ml-4 mt-1 space-y-0.5 ${mutedText}`}>
                      <li>
                        <strong>Execute as (Jalankan sebagai)</strong>:{' '}
                        <code className="font-mono">Me (Email Anda)</code>
                      </li>
                      <li>
                        <strong>Who has access (Yang memiliki akses)</strong>:{' '}
                        <strong className={isLight ? 'text-emerald-700' : 'text-emerald-400'}>
                          Anyone (Siapa saja)
                        </strong>
                      </li>
                    </ul>
                  </li>
                  <li>
                    Klik <strong>Deploy</strong>, lalu salin <strong>Web app URL</strong> baru (akhiran{' '}
                    <code className="font-mono">/exec</code>) dan tempelkan pada tab{' '}
                    <strong>Sinkronisasi Webhook 2-Arah</strong> lalu klik <strong>Simpan</strong>.
                  </li>
                </ol>
              </div>
            </div>
          )}

          {/* Tab 4: Direct CSV Download */}
          {activeTab === 'csv' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold">Unduh File CSV / Spreadsheet Langsung</h3>
                <p className={`text-xs ${mutedText}`}>
                  Unduh data terformat lengkap dengan header standar medis Kemenkes RI.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  onClick={() => exportToCsv('inventaris', inventaris)}
                  className={`flex items-center justify-between rounded-2xl border p-4 text-left transition-all group cursor-pointer ${summaryCardSurface} ${
                    isLight ? 'hover:border-red-400 hover:bg-red-50/40' : 'hover:border-red-600 hover:bg-zinc-900'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl border ${
                        isLight ? 'bg-red-50 text-red-600 border-red-200' : 'bg-red-950 text-red-400 border-red-900'
                      }`}
                    >
                      <Layers className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold">CSV Inventaris Alkes</p>
                      <p className={`text-[11px] ${mutedText}`}>{inventaris.length} Data Lengkap</p>
                    </div>
                  </div>
                  <Download className={`h-4 w-4 ${mutedText}`} />
                </button>

                <button
                  onClick={() => exportToCsv('pemeliharaan', pemeliharaan)}
                  className={`flex items-center justify-between rounded-2xl border p-4 text-left transition-all group cursor-pointer ${summaryCardSurface} ${
                    isLight ? 'hover:border-blue-400 hover:bg-blue-50/40' : 'hover:border-blue-600 hover:bg-zinc-900'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl border ${
                        isLight ? 'bg-blue-50 text-blue-600 border-blue-200' : 'bg-blue-950 text-blue-400 border-blue-900'
                      }`}
                    >
                      <FileCheck2 className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold">CSV Pemeliharaan (PPM)</p>
                      <p className={`text-[11px] ${mutedText}`}>{pemeliharaan.length} Rekam Kegiatan</p>
                    </div>
                  </div>
                  <Download className={`h-4 w-4 ${mutedText}`} />
                </button>

                <button
                  onClick={() => exportToCsv('perbaikan', perbaikan)}
                  className={`flex items-center justify-between rounded-2xl border p-4 text-left transition-all group cursor-pointer ${summaryCardSurface} ${
                    isLight ? 'hover:border-amber-400 hover:bg-amber-50/40' : 'hover:border-amber-600 hover:bg-zinc-900'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl border ${
                        isLight ? 'bg-amber-50 text-amber-600 border-amber-200' : 'bg-amber-950 text-amber-400 border-amber-900'
                      }`}
                    >
                      <Wrench className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold">CSV Perbaikan (SPK)</p>
                      <p className={`text-[11px] ${mutedText}`}>{perbaikan.length} Laporan SPK</p>
                    </div>
                  </div>
                  <Download className={`h-4 w-4 ${mutedText}`} />
                </button>

                <button
                  onClick={() => exportToCsv('bap', beritaAcara)}
                  className={`flex items-center justify-between rounded-2xl border p-4 text-left transition-all group cursor-pointer ${summaryCardSurface} ${
                    isLight ? 'hover:border-rose-400 hover:bg-rose-50/40' : 'hover:border-rose-600 hover:bg-zinc-900'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl border ${
                        isLight ? 'bg-rose-50 text-rose-600 border-rose-200' : 'bg-rose-950 text-rose-400 border-rose-900'
                      }`}
                    >
                      <FileText className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold">CSV Berita Acara (BAP)</p>
                      <p className={`text-[11px] ${mutedText}`}>{beritaAcara.length} Berita Acara</p>
                    </div>
                  </div>
                  <Download className={`h-4 w-4 ${mutedText}`} />
                </button>

                <button
                  onClick={() => exportToCsv('permintaanBarang', permintaanBarang)}
                  className={`flex items-center justify-between rounded-2xl border p-4 text-left transition-all group cursor-pointer sm:col-span-2 ${summaryCardSurface} ${
                    isLight ? 'hover:border-sky-400 hover:bg-sky-50/40' : 'hover:border-sky-600 hover:bg-zinc-900'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl border ${
                        isLight ? 'bg-sky-50 text-sky-600 border-sky-200' : 'bg-sky-950 text-sky-400 border-sky-900'
                      }`}
                    >
                      <ClipboardList className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold">CSV Permintaan Barang Mendesak</p>
                      <p className={`text-[11px] ${mutedText}`}>{permintaanBarang.length} Usulan Pengadaan</p>
                    </div>
                  </div>
                  <Download className={`h-4 w-4 ${mutedText}`} />
                </button>
              </div>
            </div>
          )}

          {/* Tab 5: Email Pelaporan BAP */}
          {activeTab === 'email' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold">Alamat Email Tujuan Pelaporan Otomatis BAP</h3>
                <p className={`text-xs ${mutedText}`}>
                  Setiap kali teknisi memilih status &quot;Penarikan Alat&quot;, laporan BAP otomatis disimpan dan dapat langsung dikirimkan ke email pimpinan / direktur / pengurus barang ini.
                </p>
              </div>

              <div className={`rounded-2xl border p-4 space-y-3 ${cardSurface}`}>
                <label className="text-xs font-bold uppercase tracking-wider block">
                  Email Tujuan Pelaporan (Designated Email)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="email"
                    value={designatedEmail}
                    onChange={(e) => setDesignatedEmail(e.target.value)}
                    placeholder="bulukumba17101994@gmail.com"
                    className={`flex-1 rounded-xl border py-2 px-3 text-xs font-mono focus:outline-none ${inputSurface}`}
                  />
                  <button
                    onClick={handleSaveConfig}
                    className="keep-white flex items-center justify-center gap-1.5 rounded-xl bg-red-700 hover:bg-red-600 px-4 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>Simpan Email</span>
                  </button>
                </div>
                <div className={`flex items-center gap-2 text-xs pt-1 ${isLight ? 'text-emerald-700' : 'text-emerald-400'}`}>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>
                    Email default aktif: <strong>{designatedEmail}</strong>
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          className={`flex items-center justify-between border-t p-4 rounded-b-3xl text-xs ${
            isLight
              ? 'border-slate-200 bg-slate-50 text-slate-700'
              : 'border-zinc-800 bg-zinc-950/90 text-zinc-400'
          }`}
        >
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Database Terisolasi ({databaseFile}) Siap Sinkron</span>
          </div>
          <button
            onClick={onClose}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
              isLight
                ? 'bg-slate-200 hover:bg-slate-300 text-slate-900'
                : 'bg-zinc-800 hover:bg-zinc-700 text-white'
            }`}
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
