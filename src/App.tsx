import React, { useState, useEffect, useCallback } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlkesItem,
  ApkNotification,
  BeritaAcaraPenarikan,
  DAFTAR_RUANGAN,
  PemeliharaanItem,
  PerbaikanItem,
  PerbaikanComment,
  StatusPerbaikanType,
  PermintaanBarangItem,
  StatusPermintaanBarangType,
  TabMenuType,
  Teknisi,
  TEKNISI_ACCOUNTS,
} from './types';
import {
  INITIAL_ALKES,
  INITIAL_BERITA_ACARA,
  INITIAL_PEMELIHARAAN,
  INITIAL_PERBAIKAN,
  INITIAL_PERMINTAAN_BARANG,
} from './data/initialData';
import { LoginScreen } from './components/LoginScreen';
import { Sidebar } from './components/Sidebar';
import { Navbar } from './components/Navbar';
import { Dashboard } from './components/Dashboard';
import { InventarisView } from './components/InventarisView';
import { PemeliharaanView } from './components/PemeliharaanView';
import { PerbaikanView } from './components/PerbaikanView';
import { PermintaanBarangView } from './components/PermintaanBarangView';
import { BeritaAcaraListView, BeritaAcaraModal } from './components/BeritaAcaraModal';
import { AiChatView } from './components/AiChatView';
import { QrScannerModal } from './components/QrScannerModal';
import { RuanganManagementModal } from './components/RuanganManagementModal';
import { ApkNotificationToast } from './components/ApkNotificationToast';
import { GoogleSheetSyncModal } from './components/GoogleSheetSyncModal';
import { Sparkles, Bot } from 'lucide-react';
import {
  loadLocalData,
  saveLocalData,
  subscribeSyncChannel,
  subscribeServerEvents,
  broadcastChange,
  broadcastDelete,
  pullBackendData,
  pushItemToBackend,
  deleteItemFromBackend,
  mergeDatasets,
  recordDeletedId,
  getDeletedIdsMap,
  pushBatchSyncToBackend,
  restoreFromPersistentIndexedDb,
  requestStoragePersistence,
} from './utils/syncEngine';
import {
  playEmergencyReportSound,
  playWarningSound,
  playSyncSound,
  playMessageSound,
  unlockAudio,
} from './utils/soundAlerts';
import {
  initServiceWorker,
  requestNotificationPermission,
  getNotificationPermissionStatus,
  showSystemNotification,
} from './utils/notificationService';
import { Bell, Volume2, VolumeX, CheckCircle, ShieldAlert, Radio } from 'lucide-react';
import { renameRoomCustomColor, deleteRoomCustomColor } from './utils/roomColors';
import { STORAGE_KEYS } from './utils/appStorage';

export const App: React.FC = () => {
  // Theme Mode State (Light / Dark)
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    if (saved === 'light' || saved === 'dark') return saved;
    if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
      return 'light';
    }
    return 'dark';
  });

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.remove('dark', 'light');
      document.documentElement.classList.add(theme);
      document.documentElement.setAttribute('data-theme', theme);
      localStorage.setItem(STORAGE_KEYS.THEME, theme);
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  // Authentication State
  const [currentTeknisi, setCurrentTeknisi] = useState<Teknisi | null>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.TEKNISI_SESSION);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return null;
      }
    }
    return null;
  });

  // Active Navigation Tab
  const [activeTab, setActiveTab] = useState<TabMenuType>('dashboard');

  // Core Data States with local storage & backend sync fallback
  const [inventaris, setInventaris] = useState<AlkesItem[]>(() =>
    loadLocalData(STORAGE_KEYS.INVENTARIS, INITIAL_ALKES)
  );
  const [pemeliharaan, setPemeliharaan] = useState<PemeliharaanItem[]>(() =>
    loadLocalData(STORAGE_KEYS.PEMELIHARAAN, INITIAL_PEMELIHARAAN)
  );
  const [perbaikan, setPerbaikan] = useState<PerbaikanItem[]>(() =>
    loadLocalData(STORAGE_KEYS.PERBAIKAN, INITIAL_PERBAIKAN)
  );
  const [beritaAcara, setBeritaAcara] = useState<BeritaAcaraPenarikan[]>(() =>
    loadLocalData(STORAGE_KEYS.BAP, INITIAL_BERITA_ACARA)
  );
  const [permintaanBarang, setPermintaanBarang] = useState<PermintaanBarangItem[]>(() =>
    loadLocalData(STORAGE_KEYS.PERMINTAAN_BARANG, INITIAL_PERMINTAAN_BARANG)
  );

  // Sync state indicator
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<Date>(new Date());

  // Master Ruangan List with persistent storage fallback
  const [ruanganList, setRuanganList] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.DAFTAR_RUANGAN);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return DAFTAR_RUANGAN;
  });

  // Modals
  const [isQrScannerOpen, setIsQrScannerOpen] = useState(false);
  const [isBapModalOpen, setIsBapModalOpen] = useState(false);
  const [isGoogleSheetModalOpen, setIsGoogleSheetModalOpen] = useState(false);
  const [isRuanganModalOpen, setIsRuanganModalOpen] = useState(false);
  const [bapPrefillAlkes, setBapPrefillAlkes] = useState<AlkesItem | null>(null);

  // Sync unique rooms from alkes inventory into ruanganList
  useEffect(() => {
    if (inventaris && inventaris.length > 0) {
      const uniqueRooms = Array.from(new Set(inventaris.map((i) => i.ruangan).filter(Boolean)));
      setRuanganList((prev) => {
        let changed = false;
        const next = [...prev];
        uniqueRooms.forEach((r) => {
          if (!next.some((existing) => existing.toLowerCase() === r.toLowerCase())) {
            next.push(r);
            changed = true;
          }
        });
        if (changed) {
          try {
            localStorage.setItem(STORAGE_KEYS.DAFTAR_RUANGAN, JSON.stringify(next));
          } catch (e) {}
          return next;
        }
        return prev;
      });
    }
  }, [inventaris]);

  const [isPpmModalOpen, setIsPpmModalOpen] = useState(false);
  const [isPerbaikanModalOpen, setIsPerbaikanModalOpen] = useState(false);
  const [isPermintaanModalOpen, setIsPermintaanModalOpen] = useState(false);
  const [isAlkesModalOpen, setIsAlkesModalOpen] = useState(false);
  const [selectedThreadPerbaikan, setSelectedThreadPerbaikan] = useState<PerbaikanItem | null>(null);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [inventarisQuickSearch, setInventarisQuickSearch] = useState('');
  const [inventarisRoomJump, setInventarisRoomJump] = useState<{ room: string; nonce: number } | null>(null);
  const [ppmRoomJump, setPpmRoomJump] = useState<{ room: string; nonce: number } | null>(null);

  const handleNavigateTab = useCallback((tab: TabMenuType) => {
    setInventarisRoomJump(null);
    setPpmRoomJump(null);
    setActiveTab(tab);
  }, []);

  const handleOpenRoomDetailFromDashboard = useCallback(
    (ruangan: string, mode: 'inventaris' | 'aktivitas') => {
      const nonce = Date.now();
      if (mode === 'inventaris') {
        setInventarisQuickSearch('');
        setInventarisRoomJump({ room: ruangan, nonce });
        setActiveTab('inventaris');
      } else {
        setPpmRoomJump({ room: ruangan, nonce });
        setActiveTab('pemeliharaan');
      }
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    []
  );

  const handleOpenPerbaikanThread = (item: PerbaikanItem) => {
    setSelectedThreadPerbaikan(item);
    setActiveTab('perbaikan');
  };

  // Notifications & Permissions State
  const [notifications, setNotifications] = useState<ApkNotification[]>([]);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>('default');
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [showPermissionBanner, setShowPermissionBanner] = useState(true);

  // Check notification permission on mount and init Service Worker
  useEffect(() => {
    initServiceWorker();
    const status = getNotificationPermissionStatus();
    setNotifPermission(status);
    if (status === 'granted') {
      setShowPermissionBanner(false);
    }
  }, []);

  // Listen to Service Worker navigation messages
  useEffect(() => {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      const handleMessage = (event: MessageEvent) => {
        if (event.data && event.data.type === 'NAVIGATE_TAB' && event.data.tab) {
          setActiveTab(event.data.tab as TabMenuType);
        }
      };
      navigator.serviceWorker.addEventListener('message', handleMessage);
      return () => navigator.serviceWorker.removeEventListener('message', handleMessage);
    }
  }, []);

  // User unlocks sound & grants native system notification permission
  const handleEnableNotifications = async () => {
    unlockAudio();
    const result = await requestNotificationPermission();
    setNotifPermission(result);
    if (result === 'granted') {
      setShowPermissionBanner(false);
      playSyncSound();
      showSystemNotification({
        title: '🔔 NOTIFIKASI REAL-TIME AKTIF!',
        body: 'SIM-ALKES RS PRIMA HUSADA SENGKANG siap mengirimkan alarm suara & popup kerusakan alkes saat aplikasi aktif atau di latar belakang.',
        tab: 'dashboard',
      });
      addNotification({
        type: 'sync',
        title: 'Notifikasi & Suara Aktif',
        message: 'Izin notifikasi sistem & audio buzzer berhasil diaktifkan untuk HP dan PC ini.',
      });
    }
  };

  // Add Notification Helper with Auto-Sound and Native OS Background Notification
  const addNotification = useCallback(
    (notif: Omit<ApkNotification, 'id' | 'timestamp' | 'read'>) => {
      const newNotif: ApkNotification = {
        ...notif,
        id: `NOTIF-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        timestamp: new Date().toISOString(),
        read: false,
      };
      setNotifications((prev) => [newNotif, ...prev.slice(0, 4)]);

      // Audio buzzer
      if (isAudioEnabled) {
        if (notif.type === 'perbaikan') {
          playEmergencyReportSound();
        } else if (notif.type === 'penarikan_bap') {
          playWarningSound();
        } else {
          playSyncSound();
        }
      }
    },
    [isAudioEnabled]
  );

  const dismissNotification = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  // Login handler
  const handleLogin = (teknisi: Teknisi) => {
    setCurrentTeknisi(teknisi);
    unlockAudio();
    localStorage.setItem(STORAGE_KEYS.TEKNISI_SESSION, JSON.stringify(teknisi));
    addNotification({
      type: 'info',
      title: `Selamat Datang, ${teknisi.namaLengkap}`,
      message: 'Anda masuk sebagai Teknisi Elektromedis RS PRIMA HUSADA SENGKANG.',
    });
  };

  // Logout handler
  const handleLogout = () => {
    setCurrentTeknisi(null);
    localStorage.removeItem(STORAGE_KEYS.TEKNISI_SESSION);
  };

  // Track known IDs to prevent duplicated notification triggers
  const knownPerbaikanIdsRef = React.useRef<Set<string>>(new Set());
  const knownPermintaanIdsRef = React.useRef<Set<string>>(new Set());
  const isInitialSyncDoneRef = React.useRef(false);

  // 0. Double-Layer Storage Recovery (ensures data stays intact even if browser purges localStorage after days of inactivity)
  useEffect(() => {
    let isMounted = true;
    requestStoragePersistence().catch(() => {});
    restoreFromPersistentIndexedDb().then((restored) => {
      if (!isMounted || !restored) return;
      if (restored.inventaris && restored.inventaris.length > 0) {
        setInventaris((prev) => (prev.length === 0 ? restored.inventaris! : prev));
      }
      if (restored.pemeliharaan && restored.pemeliharaan.length > 0) {
        setPemeliharaan((prev) => (prev.length === 0 ? restored.pemeliharaan! : prev));
      }
      if (restored.perbaikan && restored.perbaikan.length > 0) {
        setPerbaikan((prev) => (prev.length === 0 ? restored.perbaikan! : prev));
      }
      if (restored.beritaAcara && restored.beritaAcara.length > 0) {
        setBeritaAcara((prev) => (prev.length === 0 ? restored.beritaAcara! : prev));
      }
      if (restored.permintaanBarang && restored.permintaanBarang.length > 0) {
        setPermintaanBarang((prev) => (prev.length === 0 ? restored.permintaanBarang! : prev));
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  // 1. Instant Real-Time Multi-Device SSE Stream Listener (Instant Push < 50ms)
  useEffect(() => {
    const unsubscribeSSE = subscribeServerEvents((event) => {
      if (!event || !event.type) return;

      if (event.type === 'ITEM_SYNC_UPDATE') {
        const { collection, action, item, timestamp } = event;
        if (!item || !item.id) return;

        if (collection === 'perbaikan') {
          setPerbaikan((prev) => {
            const exists = prev.some((i) => i.id === item.id);
            const next = exists ? prev.map((i) => (i.id === item.id ? item : i)) : [item, ...prev];
            saveLocalData(STORAGE_KEYS.PERBAIKAN, next);
            return next;
          });

          // If new report created on another device
          if (action === 'create' && !knownPerbaikanIdsRef.current.has(item.id)) {
            knownPerbaikanIdsRef.current.add(item.id);
            // Trigger multi-tone alarm sound
            playEmergencyReportSound();
            // Pop up native OS system notification (works in background / lock screen)
            showSystemNotification({
              title: '🚨 LAPORAN KERUSAKAN ALKES MASUK!',
              body: `[Ruang ${item.ruangan}] ${item.namaAlat} dilaporkan oleh ${item.pelapor}. Keluhan: "${item.keluhanKerusakan}".`,
              tab: 'perbaikan',
            });
            addNotification({
              type: 'perbaikan',
              title: '🚨 LAPORAN KERUSAKAN MASUK!',
              message: `[Ruang ${item.ruangan}] ${item.namaAlat} (SN: ${item.serialNumber || '-'}) dilaporkan oleh ${item.pelapor}. Keluhan: "${item.keluhanKerusakan}".`,
            });
          }
        } else if (collection === 'inventaris') {
          setInventaris((prev) => {
            const exists = prev.some((i) => i.id === item.id);
            const next = exists ? prev.map((i) => (i.id === item.id ? item : i)) : [item, ...prev];
            saveLocalData(STORAGE_KEYS.INVENTARIS, next);
            return next;
          });

          // If equipment condition changed to Rusak Berat / Penarikan
          if (item.kondisi === 'Rusak Berat' || item.keterangan === 'Penarikan Alat') {
            playWarningSound();
            showSystemNotification({
              title: '⚠️ REKOMENDASI PENARIKAN ALAT',
              body: `Alat ${item.namaAlat} (${item.ruangan}) berstatus Rusak Berat. Perlu penerbitan Berita Acara Penarikan (BAP).`,
              tab: 'beritaAcara',
            });
          }
        } else if (collection === 'pemeliharaan') {
          setPemeliharaan((prev) => {
            const exists = prev.some((i) => i.id === item.id);
            const next = exists ? prev.map((i) => (i.id === item.id ? item : i)) : [item, ...prev];
            saveLocalData(STORAGE_KEYS.PEMELIHARAAN, next);
            return next;
          });
        } else if (collection === 'beritaAcara' || collection === 'bap') {
          setBeritaAcara((prev) => {
            const exists = prev.some((i) => i.id === item.id);
            const next = exists ? prev.map((i) => (i.id === item.id ? item : i)) : [item, ...prev];
            saveLocalData(STORAGE_KEYS.BAP, next);
            return next;
          });
        } else if (collection === 'permintaanBarang') {
          setPermintaanBarang((prev) => {
            const exists = prev.some((i) => i.id === item.id);
            const next = exists ? prev.map((i) => (i.id === item.id ? item : i)) : [item, ...prev];
            saveLocalData(STORAGE_KEYS.PERMINTAAN_BARANG, next);
            return next;
          });

          if (action === 'create' && !knownPermintaanIdsRef.current.has(item.id)) {
            knownPermintaanIdsRef.current.add(item.id);
            const hasUrgent = Array.isArray(item.items) && item.items.some((it: any) => it.urgensi === '1');
            if (hasUrgent) playWarningSound();
            showSystemNotification({
              title: '📋 USULAN PERMINTAAN BARANG MENDESAK',
              body: `[${item.unitPengusul}] ${item.nomorDokumen || item.id} — ${(item.items || []).length} item kebutuhan.`,
              tab: 'permintaanBarang',
            });
            addNotification({
              type: hasUrgent ? 'warning' : 'info',
              title: '📋 Permintaan Barang Baru',
              message: `[${item.unitPengusul}] ${item.nomorDokumen || item.id} (${(item.items || []).length} item kebutuhan) diterima.`,
            });
          }
        }

        setLastSyncTime(new Date(timestamp || Date.now()));
      } else if (event.type === 'ITEM_DELETE_UPDATE') {
        const { collection, id } = event;
        recordDeletedId(id);
        if (collection === 'inventaris') {
          setInventaris((prev) => {
            const next = prev.filter((i) => i.id !== id);
            saveLocalData(STORAGE_KEYS.INVENTARIS, next);
            return next;
          });
        } else if (collection === 'pemeliharaan') {
          setPemeliharaan((prev) => {
            const next = prev.filter((i) => i.id !== id);
            saveLocalData(STORAGE_KEYS.PEMELIHARAAN, next);
            return next;
          });
        } else if (collection === 'perbaikan') {
          setPerbaikan((prev) => {
            const next = prev.filter((i) => i.id !== id);
            saveLocalData(STORAGE_KEYS.PERBAIKAN, next);
            return next;
          });
        } else if (collection === 'beritaAcara' || collection === 'bap') {
          setBeritaAcara((prev) => {
            const next = prev.filter((i) => i.id !== id);
            saveLocalData(STORAGE_KEYS.BAP, next);
            return next;
          });
        } else if (collection === 'permintaanBarang') {
          setPermintaanBarang((prev) => {
            const next = prev.filter((i) => i.id !== id);
            saveLocalData(STORAGE_KEYS.PERMINTAAN_BARANG, next);
            return next;
          });
          knownPermintaanIdsRef.current.delete(id);
        }
      } else if (event.type === 'BATCH_SYNC_UPDATE' && event.data) {
        if (event.forceClear) {
          setInventaris([]);
          setPemeliharaan([]);
          setPerbaikan([]);
          setBeritaAcara([]);
          setPermintaanBarang([]);
          knownPerbaikanIdsRef.current.clear();
          knownPermintaanIdsRef.current.clear();
          saveLocalData(STORAGE_KEYS.INVENTARIS, [], true);
          saveLocalData(STORAGE_KEYS.PEMELIHARAAN, [], true);
          saveLocalData(STORAGE_KEYS.PERBAIKAN, [], true);
          saveLocalData(STORAGE_KEYS.BAP, [], true);
          saveLocalData(STORAGE_KEYS.PERMINTAAN_BARANG, [], true);
          setLastSyncTime(new Date(event.timestamp || Date.now()));
          return;
        }
        if (event.deletedIds && typeof event.deletedIds === 'object') {
          try {
            const currentMap = getDeletedIdsMap();
            Object.assign(currentMap, event.deletedIds);
            localStorage.setItem(STORAGE_KEYS.DELETED_IDS, JSON.stringify(currentMap));
          } catch {}
        }
        const deletedIds = getDeletedIdsMap();
        if (Array.isArray(event.data.inventaris)) {
          setInventaris((prev) => {
            const { merged } = mergeDatasets(prev, event.data.inventaris, deletedIds);
            saveLocalData(STORAGE_KEYS.INVENTARIS, merged);
            return merged;
          });
        }
        if (Array.isArray(event.data.pemeliharaan)) {
          setPemeliharaan((prev) => {
            const { merged } = mergeDatasets(prev, event.data.pemeliharaan, deletedIds);
            saveLocalData(STORAGE_KEYS.PEMELIHARAAN, merged);
            return merged;
          });
        }
        if (Array.isArray(event.data.perbaikan)) {
          setPerbaikan((prev) => {
            const { merged } = mergeDatasets(prev, event.data.perbaikan, deletedIds);
            saveLocalData(STORAGE_KEYS.PERBAIKAN, merged);
            return merged;
          });
        }
        if (Array.isArray(event.data.beritaAcara)) {
          setBeritaAcara((prev) => {
            const { merged } = mergeDatasets(prev, event.data.beritaAcara, deletedIds);
            saveLocalData(STORAGE_KEYS.BAP, merged);
            return merged;
          });
        }
        if (Array.isArray(event.data.permintaanBarang)) {
          setPermintaanBarang((prev) => {
            const { merged } = mergeDatasets(prev, event.data.permintaanBarang, deletedIds);
            saveLocalData(STORAGE_KEYS.PERMINTAAN_BARANG, merged);
            return merged;
          });
        }
        setLastSyncTime(new Date(event.timestamp || Date.now()));
      }
    });

    return () => unsubscribeSSE();
  }, [addNotification]);

  // 2. Active Resilient Sync & Polling Engine: Bidirectional Merge (Never Deletes Local Data)
  useEffect(() => {
    let isMounted = true;

    const performSync = async () => {
      try {
        const serverData = await pullBackendData();
        if (!serverData || !isMounted) return;

        const deletedIds = getDeletedIdsMap();

        // 1. Merge Inventaris with Anti-Wipe Guard
        let pushInventaris: AlkesItem[] = [];
        setInventaris((prev) => {
          // Guard: If server returned empty list but local state has items, do NOT wipe local items!
          if ((!serverData.inventaris || serverData.inventaris.length === 0) && prev.length > 0) {
            pushInventaris = prev;
            return prev;
          }
          const { merged, pendingToPush } = mergeDatasets(prev, serverData.inventaris || [], deletedIds);
          pushInventaris = pendingToPush;
          saveLocalData(STORAGE_KEYS.INVENTARIS, merged);
          return merged;
        });

        // 2. Merge Pemeliharaan with Anti-Wipe Guard
        let pushPpm: PemeliharaanItem[] = [];
        setPemeliharaan((prev) => {
          if ((!serverData.pemeliharaan || serverData.pemeliharaan.length === 0) && prev.length > 0) {
            pushPpm = prev;
            return prev;
          }
          const { merged, pendingToPush } = mergeDatasets(prev, serverData.pemeliharaan || [], deletedIds);
          pushPpm = pendingToPush;
          saveLocalData(STORAGE_KEYS.PEMELIHARAAN, merged);
          return merged;
        });

        // 3. Merge Perbaikan with Anti-Wipe Guard
        let pushPerbaikan: PerbaikanItem[] = [];
        setPerbaikan((prev) => {
          if ((!serverData.perbaikan || serverData.perbaikan.length === 0) && prev.length > 0) {
            pushPerbaikan = prev;
            return prev;
          }
          const { merged, pendingToPush } = mergeDatasets(prev, serverData.perbaikan || [], deletedIds);
          pushPerbaikan = pendingToPush;
          saveLocalData(STORAGE_KEYS.PERBAIKAN, merged);

          // Check for new incoming Perbaikan (Laporan Kerusakan) from other devices
          if (isInitialSyncDoneRef.current) {
            const newReports = (serverData.perbaikan || []).filter(
              (p: PerbaikanItem) => p.id && !knownPerbaikanIdsRef.current.has(p.id)
            );

            if (newReports.length > 0) {
              playEmergencyReportSound();
              newReports.forEach((item: PerbaikanItem) => {
                showSystemNotification({
                  title: '🚨 LAPORAN KERUSAKAN MASUK!',
                  body: `[Ruang ${item.ruangan}] ${item.namaAlat} dilaporkan oleh ${item.pelapor}. Keluhan: "${item.keluhanKerusakan}".`,
                  tab: 'perbaikan',
                });
                addNotification({
                  type: 'perbaikan',
                  title: '🚨 LAPORAN KERUSAKAN MASUK!',
                  message: `[Ruang ${item.ruangan}] ${item.namaAlat} (SN: ${item.serialNumber || '-'}) dilaporkan oleh ${item.pelapor}. Keluhan: "${item.keluhanKerusakan}".`,
                });
              });
            }
          }
          knownPerbaikanIdsRef.current = new Set(merged.map((p) => p.id));
          return merged;
        });

        // 4. Merge Berita Acara with Anti-Wipe Guard
        let pushBap: BeritaAcaraPenarikan[] = [];
        setBeritaAcara((prev) => {
          if ((!serverData.beritaAcara || serverData.beritaAcara.length === 0) && prev.length > 0) {
            pushBap = prev;
            return prev;
          }
          const { merged, pendingToPush } = mergeDatasets(prev, serverData.beritaAcara || [], deletedIds);
          pushBap = pendingToPush;
          saveLocalData(STORAGE_KEYS.BAP, merged);
          return merged;
        });

        // 4b. Merge Permintaan Barang with Anti-Wipe Guard
        let pushPermintaan: PermintaanBarangItem[] = [];
        setPermintaanBarang((prev) => {
          if ((!serverData.permintaanBarang || serverData.permintaanBarang.length === 0) && prev.length > 0) {
            pushPermintaan = prev;
            return prev;
          }
          const { merged, pendingToPush } = mergeDatasets(prev, serverData.permintaanBarang || [], deletedIds);
          pushPermintaan = pendingToPush;
          saveLocalData(STORAGE_KEYS.PERMINTAAN_BARANG, merged);

          if (isInitialSyncDoneRef.current) {
            const newRequests = (serverData.permintaanBarang || []).filter(
              (r: PermintaanBarangItem) => r.id && !knownPermintaanIdsRef.current.has(r.id)
            );
            if (newRequests.length > 0) {
              playWarningSound();
              newRequests.forEach((reqItem: PermintaanBarangItem) => {
                showSystemNotification({
                  title: '📋 PERMINTAAN BARANG MENDESAK MASUK',
                  body: `[${reqItem.unitPengusul}] ${reqItem.nomorDokumen || reqItem.id} — ${(reqItem.items || []).length} item kebutuhan.`,
                  tab: 'permintaanBarang',
                });
                addNotification({
                  type: 'warning',
                  title: '📋 Permintaan Barang Mendesak',
                  message: `[${reqItem.unitPengusul}] ${reqItem.nomorDokumen || reqItem.id} baru diajukan.`,
                });
              });
            }
          }
          knownPermintaanIdsRef.current = new Set(merged.map((r) => r.id));
          return merged;
        });

        // 5. If local client has unpushed items, push them to server to persist permanently
        if (
          pushInventaris.length > 0 ||
          pushPpm.length > 0 ||
          pushPerbaikan.length > 0 ||
          pushBap.length > 0 ||
          pushPermintaan.length > 0
        ) {
          pushBatchSyncToBackend({
            inventaris: pushInventaris,
            pemeliharaan: pushPpm,
            perbaikan: pushPerbaikan,
            beritaAcara: pushBap,
            permintaanBarang: pushPermintaan,
          });
        }

        isInitialSyncDoneRef.current = true;
        setLastSyncTime(new Date());
      } catch (err) {
        // network or idle
      }
    };

    // Initial pull immediately
    performSync();

    // Re-sync on window focus (user switches back to tab or reopens device after days)
    const handleFocus = () => performSync();
    window.addEventListener('focus', handleFocus);
    window.addEventListener('online', handleFocus);

    // Polling timer
    const interval = setInterval(performSync, 4000);

    return () => {
      isMounted = false;
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('online', handleFocus);
      clearInterval(interval);
    };
  }, [addNotification]);

  // 3. Listen to cross-tab BroadcastChannel
  useEffect(() => {
    const unsubscribe = subscribeSyncChannel((event) => {
      const { type, payload } = event;
      if (type === 'delete_inventaris') {
        setInventaris((prev) => {
          const next = prev.filter((i) => i.id !== payload.id);
          saveLocalData(STORAGE_KEYS.INVENTARIS, next);
          return next;
        });
      } else if (type === 'delete_pemeliharaan') {
        setPemeliharaan((prev) => {
          const next = prev.filter((p) => p.id !== payload.id);
          saveLocalData(STORAGE_KEYS.PEMELIHARAAN, next);
          return next;
        });
      } else if (type === 'delete_perbaikan') {
        setPerbaikan((prev) => {
          const next = prev.filter((p) => p.id !== payload.id);
          saveLocalData(STORAGE_KEYS.PERBAIKAN, next);
          return next;
        });
        knownPerbaikanIdsRef.current.delete(payload.id);
      } else if (type === 'delete_bap') {
        setBeritaAcara((prev) => {
          const next = prev.filter((b) => b.id !== payload.id);
          saveLocalData(STORAGE_KEYS.BAP, next);
          return next;
        });
      } else if (type === 'delete_permintaanBarang') {
        setPermintaanBarang((prev) => {
          const next = prev.filter((r) => r.id !== payload.id);
          saveLocalData(STORAGE_KEYS.PERMINTAAN_BARANG, next);
          return next;
        });
        knownPermintaanIdsRef.current.delete(payload.id);
      } else if (type === 'inventaris') {
        setInventaris((prev) => {
          const exists = prev.some((i) => i.id === payload.id);
          const next = exists ? prev.map((i) => (i.id === payload.id ? payload : i)) : [payload, ...prev];
          saveLocalData(STORAGE_KEYS.INVENTARIS, next);
          return next;
        });
      } else if (type === 'pemeliharaan') {
        setPemeliharaan((prev) => {
          const exists = prev.some((i) => i.id === payload.id);
          const next = exists ? prev.map((i) => (i.id === payload.id ? payload : i)) : [payload, ...prev];
          saveLocalData(STORAGE_KEYS.PEMELIHARAAN, next);
          return next;
        });
      } else if (type === 'perbaikan') {
        setPerbaikan((prev) => {
          const exists = prev.some((i) => i.id === payload.id);
          const next = exists ? prev.map((i) => (i.id === payload.id ? payload : i)) : [payload, ...prev];
          saveLocalData(STORAGE_KEYS.PERBAIKAN, next);
          return next;
        });
        knownPerbaikanIdsRef.current.add(payload.id);
      } else if (type === 'bap') {
        setBeritaAcara((prev) => {
          const exists = prev.some((i) => i.id === payload.id);
          const next = exists ? prev.map((i) => (i.id === payload.id ? payload : i)) : [payload, ...prev];
          saveLocalData(STORAGE_KEYS.BAP, next);
          return next;
        });
      } else if (type === 'permintaanBarang') {
        setPermintaanBarang((prev) => {
          const exists = prev.some((i) => i.id === payload.id);
          const next = exists ? prev.map((i) => (i.id === payload.id ? payload : i)) : [payload, ...prev];
          saveLocalData(STORAGE_KEYS.PERMINTAAN_BARANG, next);
          return next;
        });
        knownPermintaanIdsRef.current.add(payload.id);
      }

      setLastSyncTime(new Date());
    });

    return () => unsubscribe();
  }, []);

  // Ruangan Management Handlers (Tambah, Edit, Hapus, & Reset)
  const handleAddRuangan = (newRoom: string) => {
    const trimmed = newRoom.trim().toUpperCase();
    if (!trimmed) return;
    if (ruanganList.some((r) => r.toLowerCase() === trimmed.toLowerCase())) return;

    const nextRooms = [...ruanganList, trimmed];
    setRuanganList(nextRooms);
    try {
      localStorage.setItem(STORAGE_KEYS.DAFTAR_RUANGAN, JSON.stringify(nextRooms));
    } catch (e) {}
    addNotification({
      type: 'info',
      title: 'Ruangan Ditambahkan',
      message: `Ruangan "${trimmed}" berhasil didaftarkan ke seluruh menu aplikasi.`,
    });
  };

  const handleRenameRuangan = (oldName: string, newName: string) => {
    const trimmed = newName.trim().toUpperCase();
    if (!trimmed || oldName === trimmed) return;

    // 1. Update ruanganList
    const nextRooms = ruanganList.map((r) => (r === oldName ? trimmed : r));
    setRuanganList(nextRooms);
    try {
      localStorage.setItem(STORAGE_KEYS.DAFTAR_RUANGAN, JSON.stringify(nextRooms));
    } catch (e) {}
    renameRoomCustomColor(oldName, trimmed);

    // 2. Cascade rename in inventaris
    let changedAlkes = false;
    const nextInventaris = inventaris.map((item) => {
      if (item.ruangan === oldName) {
        changedAlkes = true;
        return { ...item, ruangan: trimmed, updatedAt: new Date().toISOString() };
      }
      return item;
    });
    if (changedAlkes) {
      setInventaris(nextInventaris);
      saveLocalData(STORAGE_KEYS.INVENTARIS, nextInventaris);
    }

    // 3. Cascade rename in pemeliharaan
    let changedPpm = false;
    const nextPemeliharaan = pemeliharaan.map((item) => {
      if (item.ruangan === oldName) {
        changedPpm = true;
        return { ...item, ruangan: trimmed, updatedAt: new Date().toISOString() };
      }
      return item;
    });
    if (changedPpm) {
      setPemeliharaan(nextPemeliharaan);
      saveLocalData(STORAGE_KEYS.PEMELIHARAAN, nextPemeliharaan);
    }

    // 4. Cascade rename in perbaikan
    let changedPerbaikan = false;
    const nextPerbaikan = perbaikan.map((item) => {
      if (item.ruangan === oldName) {
        changedPerbaikan = true;
        return { ...item, ruangan: trimmed, updatedAt: new Date().toISOString() };
      }
      return item;
    });
    if (changedPerbaikan) {
      setPerbaikan(nextPerbaikan);
      saveLocalData(STORAGE_KEYS.PERBAIKAN, nextPerbaikan);
    }

    // 5. Cascade rename in beritaAcara
    let changedBap = false;
    const nextBap = beritaAcara.map((item) => {
      if (item.ruangan === oldName) {
        changedBap = true;
        return { ...item, ruangan: trimmed, updatedAt: new Date().toISOString() };
      }
      return item;
    });
    if (changedBap) {
      setBeritaAcara(nextBap);
      saveLocalData(STORAGE_KEYS.BAP, nextBap);
    }

    // 6. Cascade rename in permintaanBarang
    let changedPermintaan = false;
    const nextPermintaan = permintaanBarang.map((item) => {
      if (item.unitPengusul === oldName) {
        changedPermintaan = true;
        return { ...item, unitPengusul: trimmed, updatedAt: new Date().toISOString() };
      }
      return item;
    });
    if (changedPermintaan) {
      setPermintaanBarang(nextPermintaan);
      saveLocalData(STORAGE_KEYS.PERMINTAAN_BARANG, nextPermintaan);
    }

    // Push batch updates if any records changed
    if (changedAlkes || changedPpm || changedPerbaikan || changedBap || changedPermintaan) {
      pushBatchSyncToBackend({
        inventaris: changedAlkes ? nextInventaris : undefined,
        pemeliharaan: changedPpm ? nextPemeliharaan : undefined,
        perbaikan: changedPerbaikan ? nextPerbaikan : undefined,
        beritaAcara: changedBap ? nextBap : undefined,
        permintaanBarang: changedPermintaan ? nextPermintaan : undefined,
      });
    }

    addNotification({
      type: 'info',
      title: 'Ruangan Diubah',
      message: `Ruangan "${oldName}" diubah menjadi "${trimmed}" dan seluruh data terkait telah disinkronkan.`,
    });
  };

  const handleDeleteRuangan = (roomToDelete: string, targetReassignRoom?: string) => {
    // 1. Remove from ruanganList
    const nextRooms = ruanganList.filter((r) => r !== roomToDelete);
    setRuanganList(nextRooms);
    try {
      localStorage.setItem(STORAGE_KEYS.DAFTAR_RUANGAN, JSON.stringify(nextRooms));
    } catch (e) {}
    deleteRoomCustomColor(roomToDelete);

    // 2. Reassign if targetReassignRoom provided
    if (targetReassignRoom) {
      let changedAlkes = false;
      const nextInventaris = inventaris.map((item) => {
        if (item.ruangan === roomToDelete) {
          changedAlkes = true;
          return { ...item, ruangan: targetReassignRoom, updatedAt: new Date().toISOString() };
        }
        return item;
      });
      if (changedAlkes) {
        setInventaris(nextInventaris);
        saveLocalData(STORAGE_KEYS.INVENTARIS, nextInventaris);
      }

      let changedPpm = false;
      const nextPemeliharaan = pemeliharaan.map((item) => {
        if (item.ruangan === roomToDelete) {
          changedPpm = true;
          return { ...item, ruangan: targetReassignRoom, updatedAt: new Date().toISOString() };
        }
        return item;
      });
      if (changedPpm) {
        setPemeliharaan(nextPemeliharaan);
        saveLocalData(STORAGE_KEYS.PEMELIHARAAN, nextPemeliharaan);
      }

      let changedPerbaikan = false;
      const nextPerbaikan = perbaikan.map((item) => {
        if (item.ruangan === roomToDelete) {
          changedPerbaikan = true;
          return { ...item, ruangan: targetReassignRoom, updatedAt: new Date().toISOString() };
        }
        return item;
      });
      if (changedPerbaikan) {
        setPerbaikan(nextPerbaikan);
        saveLocalData(STORAGE_KEYS.PERBAIKAN, nextPerbaikan);
      }

      let changedBap = false;
      const nextBap = beritaAcara.map((item) => {
        if (item.ruangan === roomToDelete) {
          changedBap = true;
          return { ...item, ruangan: targetReassignRoom, updatedAt: new Date().toISOString() };
        }
        return item;
      });
      if (changedBap) {
        setBeritaAcara(nextBap);
        saveLocalData(STORAGE_KEYS.BAP, nextBap);
      }

      let changedPermintaan = false;
      const nextPermintaan = permintaanBarang.map((item) => {
        if (item.unitPengusul === roomToDelete) {
          changedPermintaan = true;
          return { ...item, unitPengusul: targetReassignRoom, updatedAt: new Date().toISOString() };
        }
        return item;
      });
      if (changedPermintaan) {
        setPermintaanBarang(nextPermintaan);
        saveLocalData(STORAGE_KEYS.PERMINTAAN_BARANG, nextPermintaan);
      }

      pushBatchSyncToBackend({
        inventaris: changedAlkes ? nextInventaris : undefined,
        pemeliharaan: changedPpm ? nextPemeliharaan : undefined,
        perbaikan: changedPerbaikan ? nextPerbaikan : undefined,
        beritaAcara: changedBap ? nextBap : undefined,
        permintaanBarang: changedPermintaan ? nextPermintaan : undefined,
      });
    }

    addNotification({
      type: 'info',
      title: 'Ruangan Dihapus',
      message: `Ruangan "${roomToDelete}" telah dihapus${targetReassignRoom ? ` dan datanya dialihkan ke "${targetReassignRoom}"` : ''}.`,
    });
  };

  const handleResetDefaultRuangan = () => {
    setRuanganList((prev) => {
      const merged = Array.from(new Set([...prev, ...DAFTAR_RUANGAN]));
      try {
        localStorage.setItem(STORAGE_KEYS.DAFTAR_RUANGAN, JSON.stringify(merged));
      } catch (e) {}
      return merged;
    });
    addNotification({
      type: 'info',
      title: 'Standar Ruangan Dipulihkan',
      message: 'Daftar 28 ruangan standar RS PRIMA HUSADA SENGKANG berhasil dipulihkan.',
    });
  };

  // Handler: Save Alkes (Inventaris)
  const handleSaveAlkes = (item: AlkesItem, isEdit: boolean) => {
    const normalizedKeterangan =
      !item.keterangan || item.keterangan.trim().toLowerCase() === 'berfungsi'
        ? 'Siap Digunakan'
        : item.keterangan;
    const finalItem: AlkesItem = {
      ...item,
      keterangan: normalizedKeterangan,
    };

    let nextList: AlkesItem[];
    if (isEdit) {
      nextList = inventaris.map((i) => (i.id === finalItem.id ? finalItem : i));
    } else {
      nextList = [finalItem, ...inventaris];
    }
    setInventaris(nextList);
    saveLocalData(STORAGE_KEYS.INVENTARIS, nextList);
    broadcastChange('inventaris', finalItem);
    pushItemToBackend('inventaris', finalItem);

    // CRITICAL USER REQUIREMENT:
    // "apabila dipilih Penarikan alat Maka muncul notifikasi di akun teknisi berbunyi
    // (tolong buatkan berita acara Penarikan alat) lengkap dengan berita acara penarikan"
    if (finalItem.keterangan === 'Penarikan Alat') {
      setBapPrefillAlkes(finalItem);
      addNotification({
        type: 'penarikan_bap',
        title: 'PERINGATAN PENARIKAN ALKES',
        message: `(Tolong buatkan berita acara Penarikan alat) untuk "${finalItem.namaAlat}" - ${finalItem.ruangan}.`,
        alkesPayload: finalItem,
      });
      setIsBapModalOpen(true);
    } else {
      addNotification({
        type: 'info',
        title: isEdit ? 'Alkes Berhasil Diperbarui' : 'Alkes Berhasil Ditambahkan',
        message: `${finalItem.namaAlat} (${finalItem.serialNumber}) tersimpan di ${finalItem.ruangan} (${finalItem.keterangan}).`,
      });
    }
  };

  // Handler: Delete Alkes
  const handleDeleteAlkes = (id: string) => {
    recordDeletedId(id);
    const nextList = inventaris.filter((i) => i.id !== id);
    setInventaris(nextList);
    saveLocalData(STORAGE_KEYS.INVENTARIS, nextList);
    broadcastDelete('inventaris', id);
    deleteItemFromBackend('inventaris', id);
    addNotification({
      type: 'info',
      title: 'Alkes Dihapus',
      message: 'Data inventaris alat kesehatan telah dihapus dari seluruh device dan spreadsheet.',
    });
  };

  // Handler: Save PPM
  const handleSavePpm = (item: PemeliharaanItem, isEdit: boolean) => {
    let nextList: PemeliharaanItem[];
    if (isEdit) {
      nextList = pemeliharaan.map((p) => (p.id === item.id ? item : p));
    } else {
      nextList = [item, ...pemeliharaan];
    }
    setPemeliharaan(nextList);
    saveLocalData(STORAGE_KEYS.PEMELIHARAAN, nextList);
    broadcastChange('pemeliharaan', item);
    pushItemToBackend('pemeliharaan', item);

    addNotification({
      type: 'ppm',
      title: isEdit ? 'Lembar PPM Diperbarui' : 'Lembar PPM Disimpan',
      message: `Kegiatan pemeliharaan ${item.namaAlat} (${item.ruangan}) berhasil dicatat.`,
    });
  };

  // Handler: Delete PPM
  const handleDeletePpm = (id: string) => {
    recordDeletedId(id);
    const nextList = pemeliharaan.filter((p) => p.id !== id);
    setPemeliharaan(nextList);
    saveLocalData(STORAGE_KEYS.PEMELIHARAAN, nextList);
    broadcastDelete('pemeliharaan', id);
    deleteItemFromBackend('pemeliharaan', id);
    addNotification({
      type: 'info',
      title: 'Lembar PPM Dihapus',
      message: 'Riwayat pemeliharaan PPM telah dihapus dari seluruh device dan spreadsheet.',
    });
  };

  // Handler: Save Perbaikan
  const handleSavePerbaikan = (item: PerbaikanItem, isEdit: boolean) => {
    let nextList: PerbaikanItem[];
    if (isEdit) {
      nextList = perbaikan.map((p) => (p.id === item.id ? item : p));
    } else {
      nextList = [item, ...perbaikan];
    }
    setPerbaikan(nextList);
    saveLocalData(STORAGE_KEYS.PERBAIKAN, nextList);
    knownPerbaikanIdsRef.current.add(item.id);
    broadcastChange('perbaikan', item);
    pushItemToBackend('perbaikan', item);

    // Sync state of inventaris if linked
    if (item.alkesId) {
      const matchingAlkes = inventaris.find((i) => i.id === item.alkesId);
      if (matchingAlkes) {
        let updatedKondisi = matchingAlkes.kondisi;
        let updatedKeterangan = matchingAlkes.keterangan;

        if (item.statusPerbaikan === 'Selesai (Alat Normal)') {
          updatedKondisi = 'Baik';
          updatedKeterangan = 'Siap Digunakan';
        } else if (item.statusPerbaikan === 'Rekomendasi Penarikan') {
          updatedKondisi = 'Rusak Berat';
          updatedKeterangan = 'Penarikan Alat';
        } else {
          if (matchingAlkes.kondisi === 'Baik') updatedKondisi = 'Rusak Ringan';
          updatedKeterangan = 'Perlu penggantian sparepart';
        }

        if (updatedKondisi !== matchingAlkes.kondisi || updatedKeterangan !== matchingAlkes.keterangan) {
          const updatedAlkes: AlkesItem = {
            ...matchingAlkes,
            kondisi: updatedKondisi,
            keterangan: updatedKeterangan,
            updatedAt: new Date().toISOString(),
          };
          const nextInventaris = inventaris.map((i) => (i.id === matchingAlkes.id ? updatedAlkes : i));
          setInventaris(nextInventaris);
          saveLocalData(STORAGE_KEYS.INVENTARIS, nextInventaris);
          broadcastChange('inventaris', updatedAlkes);
          pushItemToBackend('inventaris', updatedAlkes);
        }
      }
    }

    if (currentTeknisi?.role === 'user') {
      addNotification({
        type: 'perbaikan',
        title: '✅ Laporan Kerusakan Terkirim!',
        message: `Laporan kerusakan ${item.namaAlat} (${item.ruangan}) berhasil dikirim ke Teknisi Elektromedis IPSRS RS PRIMA HUSADA SENGKANG dan tersinkronisasi otomatis.`,
      });
    } else {
      addNotification({
        type: 'perbaikan',
        title: isEdit ? 'SPK Perbaikan Diperbarui' : 'SPK Perbaikan Dibuat',
        message: `${item.nomorSpk} - ${item.namaAlat} (${item.statusPerbaikan}) tersimpan dan tersinkronisasi.`,
      });
    }
  };

  // Handler: Delete Perbaikan
  const handleDeletePerbaikan = (id: string) => {
    recordDeletedId(id);
    const nextList = perbaikan.filter((p) => p.id !== id);
    setPerbaikan(nextList);
    saveLocalData(STORAGE_KEYS.PERBAIKAN, nextList);
    knownPerbaikanIdsRef.current.delete(id);
    broadcastDelete('perbaikan', id);
    deleteItemFromBackend('perbaikan', id);
    addNotification({
      type: 'info',
      title: 'Laporan Perbaikan Dihapus',
      message: 'Data laporan perbaikan telah dihapus dari seluruh device dan spreadsheet.',
    });
  };

  // Handler: Add comment to perbaikan report thread
  const handleAddPerbaikanComment = (
    perbaikanId: string,
    comment: PerbaikanComment,
    updatedStatus?: StatusPerbaikanType
  ) => {
    const targetItem = perbaikan.find((p) => p.id === perbaikanId);
    if (!targetItem) return;

    const existingComments = targetItem.comments || [];
    const updatedComments = [...existingComments, comment];

    const updatedItem: PerbaikanItem = {
      ...targetItem,
      comments: updatedComments,
      statusPerbaikan: updatedStatus || targetItem.statusPerbaikan,
      updatedAt: new Date().toISOString(),
    };

    handleSavePerbaikan(updatedItem, true);

    unlockAudio();
    playMessageSound();

    const isSenderTeknisi = comment.senderRole === 'teknisi' || comment.senderRole === 'admin';
    addNotification({
      type: 'perbaikan',
      title: isSenderTeknisi
        ? `💬 Tanggapan Teknisi: ${targetItem.namaAlat}`
        : `💬 Komentar Ruangan (${targetItem.ruangan}): ${targetItem.namaAlat}`,
      message: `${comment.senderName}: "${comment.message.slice(0, 80)}${
        comment.message.length > 80 ? '...' : ''
      }"`,
    });
  };

  // Handler: Quick status update for perbaikan report
  const handleUpdatePerbaikanStatus = (perbaikanId: string, status: StatusPerbaikanType) => {
    const targetItem = perbaikan.find((p) => p.id === perbaikanId);
    if (!targetItem) return;

    const updatedItem: PerbaikanItem = {
      ...targetItem,
      statusPerbaikan: status,
      updatedAt: new Date().toISOString(),
    };

    handleSavePerbaikan(updatedItem, true);

    addNotification({
      type: 'perbaikan',
      title: `Status Diperbarui: ${targetItem.nomorSpk}`,
      message: `Status perbaikan ${targetItem.namaAlat} (${targetItem.ruangan}) kini: "${status}".`,
    });
  };

  // Handler: Save BAP
  const handleSaveBap = (bap: BeritaAcaraPenarikan) => {
    const exists = beritaAcara.some((b) => b.id === bap.id);
    const nextList = exists ? beritaAcara.map((b) => (b.id === bap.id ? bap : b)) : [bap, ...beritaAcara];
    setBeritaAcara(nextList);
    saveLocalData(STORAGE_KEYS.BAP, nextList);
    broadcastChange('bap', bap);
    pushItemToBackend('bap', bap);

    addNotification({
      type: 'info',
      title: 'Berita Acara (BAP) Berhasil Dibuat',
      message: `Berita Acara Penarikan untuk alat ${bap.namaAlat} berhasil dicetak dan diarsipkan.`,
    });
  };

  const handleDeleteBap = (id: string) => {
    recordDeletedId(id);
    const nextList = beritaAcara.filter((b) => b.id !== id);
    setBeritaAcara(nextList);
    saveLocalData(STORAGE_KEYS.BAP, nextList);
    broadcastDelete('bap', id);
    deleteItemFromBackend('bap', id);
    addNotification({
      type: 'info',
      title: 'Berita Acara Dihapus',
      message: 'Dokumen Berita Acara Penarikan telah dihapus dari seluruh device dan spreadsheet.',
    });
  };

  // Handler: Save Permintaan Barang (Mendesak)
  const handleSavePermintaanBarang = (item: PermintaanBarangItem, isEdit: boolean) => {
    const nextList = isEdit
      ? permintaanBarang.map((r) => (r.id === item.id ? item : r))
      : [item, ...permintaanBarang];
    setPermintaanBarang(nextList);
    saveLocalData(STORAGE_KEYS.PERMINTAAN_BARANG, nextList);
    knownPermintaanIdsRef.current.add(item.id);
    broadcastChange('permintaanBarang', item);
    pushItemToBackend('permintaanBarang', item);

    const hasLifeSaving = (item.items || []).some((it) => it.urgensi === '1');
    addNotification({
      type: hasLifeSaving ? 'warning' : 'info',
      title: isEdit ? 'Permintaan Barang Diperbarui' : 'Permintaan Barang Disimpan',
      message: `${item.nomorDokumen || item.id} (${item.unitPengusul}) — ${(item.items || []).length} item kebutuhan tersimpan dan disinkronkan.`,
    });
  };

  // Handler: Delete Permintaan Barang
  const handleDeletePermintaanBarang = (id: string) => {
    recordDeletedId(id);
    const nextList = permintaanBarang.filter((r) => r.id !== id);
    setPermintaanBarang(nextList);
    saveLocalData(STORAGE_KEYS.PERMINTAAN_BARANG, nextList);
    knownPermintaanIdsRef.current.delete(id);
    broadcastDelete('permintaanBarang', id);
    deleteItemFromBackend('permintaanBarang', id);
    addNotification({
      type: 'info',
      title: 'Permintaan Barang Dihapus',
      message: 'Dokumen permintaan barang telah dihapus dari seluruh perangkat dan spreadsheet.',
    });
  };

  // Handler: Quick Status Update Permintaan Barang
  const handleUpdateStatusPermintaanBarang = (
    id: string,
    status: StatusPermintaanBarangType,
    catatan?: string
  ) => {
    const target = permintaanBarang.find((r) => r.id === id);
    if (!target) return;

    const updatedItem: PermintaanBarangItem = {
      ...target,
      statusPermintaan: status,
      catatanVerifikasi: catatan !== undefined ? catatan : target.catatanVerifikasi,
      updatedAt: new Date().toISOString(),
    };
    handleSavePermintaanBarang(updatedItem, true);
  };

  // QR Code scanned item action
  const handleQrSelectAlkes = (alkes: AlkesItem, action?: 'view' | 'ppm' | 'perbaikan') => {
    if (action === 'ppm') {
      setActiveTab('pemeliharaan');
      setIsPpmModalOpen(true);
    } else if (action === 'perbaikan') {
      setActiveTab('perbaikan');
      setIsPerbaikanModalOpen(true);
    } else {
      setActiveTab('inventaris');
    }
  };

  // If not authenticated, show Login Screen
  if (!currentTeknisi) {
    return (
      <div className={`min-h-screen ${theme === 'light' ? 'bg-slate-50 text-black' : 'bg-black text-white'} selection:bg-red-600 selection:text-white`}>
        <LoginScreen onLoginSuccess={handleLogin} theme={theme} toggleTheme={toggleTheme} />
      </div>
    );
  }

  return (
    <div
      id="sim-alkes-app"
      className={`min-h-screen flex flex-col lg:flex-row gap-4 p-3 sm:p-4 font-sans selection:bg-orange-600 selection:text-white transition-colors ${
        theme === 'light' ? 'bg-[#f3f4f6] text-slate-900' : 'text-zinc-100'
      }`}
    >
      {/* Left Floating V32 Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={handleNavigateTab}
        currentTeknisi={currentTeknisi}
        onLogout={handleLogout}
        onOpenQrScanner={() => setIsQrScannerOpen(true)}
        onOpenSyncModal={() => setIsGoogleSheetModalOpen(true)}
        onOpenRuanganModal={() => setIsRuanganModalOpen(true)}
        isSyncing={isSyncing}
        totalAlkes={inventaris.length}
        baikAlkes={inventaris.filter((i) => i.kondisi === 'Baik').length}
        totalRuangan={ruanganList.length}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      {/* Right Main Workspace Column */}
      <div className="flex-1 min-w-0 flex flex-col gap-4 max-w-[1440px] mx-auto w-full">
        {/* Top Floating Header Bar */}
        <Navbar
          currentTeknisi={currentTeknisi}
          activeTab={activeTab}
          setActiveTab={handleNavigateTab}
          onLogout={handleLogout}
          onOpenQrScanner={() => setIsQrScannerOpen(true)}
          onOpenSyncModal={() => setIsGoogleSheetModalOpen(true)}
          notifications={notifications as any}
          onOpenNotifications={() => {
            if (notifications.length > 0) {
              // open notification action
            }
          }}
          isSyncing={isSyncing}
          theme={theme}
          toggleTheme={toggleTheme}
          onOpenMobileMenu={() => setIsMobileSidebarOpen(true)}
          onQuickSearch={(q) => {
            setInventarisQuickSearch(q);
            setActiveTab('inventaris');
          }}
        />

        {/* Real-time Push & Sound Activation Bar */}
        {showPermissionBanner && notifPermission !== 'granted' && (
          <div className="v32-glass-card rounded-2xl border border-orange-500/35 px-4 py-3 text-xs">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-center sm:text-left">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-orange-500/15 border border-orange-500/30 text-orange-400">
                  <Bell className="h-4 w-4" />
                </span>
                <div>
                  <span className="font-bold">Aktifkan Notifikasi & Alarm Real-Time (HP & PC):</span>{' '}
                  <span className={theme === 'light' ? 'text-slate-600' : 'text-zinc-300'}>
                    Dapatkan bunyi alarm & popup saat ada laporan kerusakan alkes baru, meskipun aplikasi berjalan di latar belakang.
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  id="btn-enable-system-notifications"
                  onClick={handleEnableNotifications}
                  className="v32-accent-btn keep-white flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-md hover:from-orange-500 hover:to-amber-500 transition-all cursor-pointer"
                >
                  <Bell className="h-3.5 w-3.5" />
                  <span>Aktifkan Sekarang</span>
                </button>
                <button
                  onClick={() => setShowPermissionBanner(false)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    theme === 'light'
                      ? 'border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200'
                      : 'border-white/10 bg-white/[0.04] text-zinc-400 hover:text-white'
                  }`}
                >
                  Nanti
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Compact Live Sync & Audio Control Strip */}
        <div className="v32-glass-card rounded-2xl px-4 py-2 text-[11px]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Radio className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
              <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                LIVE SYNC: Multi-Device Real-Time
              </span>
              <span className={theme === 'light' ? 'text-slate-400' : 'text-zinc-600'}>•</span>
              <span
                className={`hidden sm:inline font-mono tabular-nums ${
                  theme === 'light' ? 'text-slate-600 font-medium' : 'text-zinc-400'
                }`}
              >
                Update Terakhir: {lastSyncTime.toLocaleTimeString('id-ID')}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  unlockAudio();
                  setIsAudioEnabled(!isAudioEnabled);
                }}
                title="Aktif/Nonaktifkan Suara Alarm"
                className={`flex items-center gap-1 px-2.5 py-1 rounded-xl border font-semibold transition-colors cursor-pointer ${
                  isAudioEnabled
                    ? theme === 'light'
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                      : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                    : theme === 'light'
                    ? 'border-slate-200 bg-slate-100 text-slate-500'
                    : 'border-white/10 bg-white/[0.04] text-zinc-500'
                }`}
              >
                {isAudioEnabled ? <Volume2 className="h-3 w-3" /> : <VolumeX className="h-3 w-3" />}
                <span>{isAudioEnabled ? 'Suara ON' : 'Mute'}</span>
              </button>

              <button
                onClick={() => {
                  unlockAudio();
                  playEmergencyReportSound();
                  showSystemNotification({
                    title: '🚨 TES ALARM KERUSAKAN ALKES',
                    body: 'Alarm suara & popup background berfungsi normal di perangkat ini (RS PRIMA HUSADA SENGKANG).',
                    tab: 'perbaikan',
                  });
                  addNotification({
                    type: 'perbaikan',
                    title: '🚨 TES ALARM SISTEM',
                    message: 'Suara buzzer medis dan popup notifikasi telah diuji coba berhasil.',
                  });
                }}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-xl border font-semibold transition-colors cursor-pointer ${
                  theme === 'light'
                    ? 'border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100'
                    : 'border-orange-500/25 bg-orange-500/10 text-orange-300 hover:bg-orange-500/20'
                }`}
              >
                <span>Tes Alarm</span>
              </button>
            </div>
          </div>
        </div>

        {/* Main Content Area with V32 View Transitions */}
        <main className="flex-1 min-w-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeTab === 'dashboard' && (
                <Dashboard
                  inventaris={inventaris}
                  pemeliharaan={pemeliharaan}
                  perbaikan={perbaikan}
                  beritaAcara={beritaAcara}
                  permintaanBarang={permintaanBarang}
                  currentTeknisi={currentTeknisi}
                  ruanganList={ruanganList}
                  onOpenRuanganModal={() => setIsRuanganModalOpen(true)}
                  onNavigate={handleNavigateTab}
                  onNavigateTab={handleNavigateTab}
                  onOpenRoomDetail={handleOpenRoomDetailFromDashboard}
                  onOpenQrScanner={() => setIsQrScannerOpen(true)}
                  onOpenSyncModal={() => setIsGoogleSheetModalOpen(true)}
                  onOpenNewAlkesModal={() => {
                    setInventarisRoomJump(null);
                    setActiveTab('inventaris');
                    setIsAlkesModalOpen(true);
                  }}
                  onOpenNewPpmModal={() => {
                    setPpmRoomJump(null);
                    setActiveTab('pemeliharaan');
                    setIsPpmModalOpen(true);
                  }}
                  onOpenNewPermintaanModal={() => {
                    setActiveTab('permintaanBarang');
                    setIsPermintaanModalOpen(true);
                  }}
                  onOpenNewBapModal={(alkes) => {
                    setBapPrefillAlkes(alkes || null);
                    setIsBapModalOpen(true);
                  }}
                  onRequestBap={(alkes) => {
                    setBapPrefillAlkes(alkes || null);
                    setIsBapModalOpen(true);
                  }}
                  onOpenPerbaikanThread={handleOpenPerbaikanThread}
                  theme={theme}
                />
              )}

              {activeTab === 'inventaris' && (
                <InventarisView
                  inventaris={inventaris}
                  currentTeknisi={currentTeknisi}
                  ruanganList={ruanganList}
                  onOpenRuanganModal={() => setIsRuanganModalOpen(true)}
                  onAddRuangan={handleAddRuangan}
                  onSaveAlkes={handleSaveAlkes}
                  onDeleteAlkes={handleDeleteAlkes}
                  onRequestBap={(alkes) => {
                    setBapPrefillAlkes(alkes);
                    setIsBapModalOpen(true);
                  }}
                  isModalOpen={isAlkesModalOpen}
                  setIsModalOpen={setIsAlkesModalOpen}
                  onOpenSyncModal={() => setIsGoogleSheetModalOpen(true)}
                  externalSearchQuery={inventarisQuickSearch}
                  externalRuanganJump={inventarisRoomJump}
                />
              )}

              {activeTab === 'pemeliharaan' && (
                <PemeliharaanView
                  pemeliharaan={pemeliharaan}
                  inventaris={inventaris}
                  currentTeknisi={currentTeknisi}
                  ruanganList={ruanganList}
                  onOpenRuanganModal={() => setIsRuanganModalOpen(true)}
                  onSavePpm={handleSavePpm}
                  onDeletePpm={handleDeletePpm}
                  isModalOpen={isPpmModalOpen}
                  setIsModalOpen={setIsPpmModalOpen}
                  externalRuanganJump={ppmRoomJump}
                />
              )}

              {activeTab === 'perbaikan' && (
                <PerbaikanView
                  perbaikan={perbaikan}
                  inventaris={inventaris}
                  currentTeknisi={currentTeknisi}
                  ruanganList={ruanganList}
                  onOpenRuanganModal={() => setIsRuanganModalOpen(true)}
                  onSavePerbaikan={handleSavePerbaikan}
                  onDeletePerbaikan={handleDeletePerbaikan}
                  onRequestBap={(alkes) => {
                    setBapPrefillAlkes(alkes);
                    setIsBapModalOpen(true);
                  }}
                  isModalOpen={isPerbaikanModalOpen}
                  setIsModalOpen={setIsPerbaikanModalOpen}
                  onAddComment={handleAddPerbaikanComment}
                  onUpdateStatus={handleUpdatePerbaikanStatus}
                  theme={theme}
                  initialThreadItem={selectedThreadPerbaikan}
                  onClearInitialThreadItem={() => setSelectedThreadPerbaikan(null)}
                />
              )}

              {activeTab === 'permintaanBarang' && (
                <PermintaanBarangView
                  permintaanBarang={permintaanBarang}
                  inventaris={inventaris}
                  currentTeknisi={currentTeknisi}
                  ruanganList={ruanganList}
                  onOpenRuanganModal={() => setIsRuanganModalOpen(true)}
                  onSavePermintaan={handleSavePermintaanBarang}
                  onDeletePermintaan={handleDeletePermintaanBarang}
                  onUpdateStatus={handleUpdateStatusPermintaanBarang}
                  isModalOpen={isPermintaanModalOpen}
                  setIsModalOpen={setIsPermintaanModalOpen}
                  theme={theme}
                />
              )}

              {activeTab === 'beritaAcara' && (
                <BeritaAcaraListView
                  beritaAcara={beritaAcara}
                  inventaris={inventaris}
                  currentTeknisi={currentTeknisi}
                  onOpenNewBapModal={() => {
                    setBapPrefillAlkes(null);
                    setIsBapModalOpen(true);
                  }}
                  onDeleteBap={handleDeleteBap}
                />
              )}

              {activeTab === 'aiChat' && (
                <AiChatView
                  currentTeknisi={currentTeknisi}
                  inventaris={inventaris}
                  pemeliharaan={pemeliharaan}
                  perbaikan={perbaikan}
                  beritaAcara={beritaAcara}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Minimal Footer */}
        <footer
          className={`mt-auto pt-3 pb-2 border-t text-xs flex flex-col sm:flex-row items-center justify-between gap-2 ${
            theme === 'light'
              ? 'border-slate-200 text-slate-600'
              : 'border-white/10 text-zinc-500'
          }`}
        >
          <p className="font-semibold">
            SIM-ALKES RS PRIMA HUSADA SENGKANG · Standar Elektromedis & Kemenkes RI
          </p>
          <p className="text-[11px] font-mono">
            Unit Pemeliharaan Sarana, Prasarana & Alat Kesehatan (IPSRS/Elektromedis)
          </p>
        </footer>
      </div>

      {/* Floating AI Elektromedis Button (when on other tabs) */}
      {activeTab !== 'aiChat' && (
        <button
          id="btn-floating-ai-chat"
          type="button"
          onClick={() => setActiveTab('aiChat')}
          className="v32-accent-btn keep-white fixed bottom-6 right-6 z-30 flex items-center gap-2 rounded-full bg-gradient-to-r from-orange-600 to-amber-600 px-4 py-3 text-xs font-bold text-white shadow-2xl shadow-orange-950/60 ring-1 ring-orange-400/40 hover:scale-105 hover:from-orange-500 hover:to-amber-500 transition-all cursor-pointer"
          title="Tanya AI Elektromedis & SIM-ALKES"
        >
          <Sparkles className="h-4 w-4 text-amber-200" />
          <span className="hidden sm:inline">AI Elektromedis</span>
        </button>
      )}

      {/* APK Notification Toast System */}
      <ApkNotificationToast
        notifications={notifications}
        onDismiss={dismissNotification}
        onActionClick={(notif) => {
          if (notif.alkesPayload) {
            setBapPrefillAlkes(notif.alkesPayload);
            setIsBapModalOpen(true);
          }
        }}
      />

      {/* QR & Barcode Scanner Modal */}
      <QrScannerModal
        isOpen={isQrScannerOpen}
        onClose={() => setIsQrScannerOpen(false)}
        inventaris={inventaris}
        onSelectAlkes={handleQrSelectAlkes}
      />

      {/* Berita Acara Penarikan Modal */}
      <BeritaAcaraModal
        isOpen={isBapModalOpen}
        onClose={() => {
          setIsBapModalOpen(false);
          setBapPrefillAlkes(null);
        }}
        beritaAcara={beritaAcara}
        inventaris={inventaris}
        currentTeknisi={currentTeknisi}
        ruanganList={ruanganList}
        onOpenRuanganModal={() => setIsRuanganModalOpen(true)}
        onSaveBap={handleSaveBap}
        onDeleteBap={handleDeleteBap}
        prefillAlkes={bapPrefillAlkes}
      />

      {/* Master Data Ruangan Management Modal (Tambah, Edit, Hapus Ruangan) */}
      <RuanganManagementModal
        isOpen={isRuanganModalOpen}
        onClose={() => setIsRuanganModalOpen(false)}
        ruanganList={ruanganList}
        inventaris={inventaris}
        pemeliharaan={pemeliharaan}
        perbaikan={perbaikan}
        beritaAcara={beritaAcara}
        currentTeknisi={
          currentTeknisi || {
            username: 'user',
            namaLengkap: 'Petugas Ruangan',
            gelar: '',
            nip: '',
            jabatan: 'Petugas',
            avatarColor: 'bg-zinc-700',
            role: 'user',
          }
        }
        onAddRuangan={handleAddRuangan}
        onRenameRuangan={handleRenameRuangan}
        onDeleteRuangan={handleDeleteRuangan}
        onResetDefaultRuangan={handleResetDefaultRuangan}
      />

      {/* Google Sheets Sync & Configuration Modal */}
      <GoogleSheetSyncModal
        isOpen={isGoogleSheetModalOpen}
        onClose={() => setIsGoogleSheetModalOpen(false)}
        inventaris={inventaris}
        pemeliharaan={pemeliharaan}
        perbaikan={perbaikan}
        beritaAcara={beritaAcara}
        permintaanBarang={permintaanBarang}
        currentTeknisi={currentTeknisi}
        theme={theme}
        onShowNotification={(type, title, message) => {
          addNotification({
            type,
            title,
            message,
          });
        }}
        onAllDataCleared={() => {
          setInventaris([]);
          setPemeliharaan([]);
          setPerbaikan([]);
          setBeritaAcara([]);
          setPermintaanBarang([]);
          knownPerbaikanIdsRef.current.clear();
          knownPermintaanIdsRef.current.clear();
          saveLocalData(STORAGE_KEYS.INVENTARIS, [], true);
          saveLocalData(STORAGE_KEYS.PEMELIHARAAN, [], true);
          saveLocalData(STORAGE_KEYS.PERBAIKAN, [], true);
          saveLocalData(STORAGE_KEYS.BAP, [], true);
          saveLocalData(STORAGE_KEYS.PERMINTAAN_BARANG, [], true);
        }}
        onDataSynced={(data) => {
          const deletedIds = getDeletedIdsMap();
          if (data.inventaris) {
            setInventaris((prev) => {
              const { merged } = mergeDatasets(prev, data.inventaris!, deletedIds);
              saveLocalData(STORAGE_KEYS.INVENTARIS, merged);
              return merged;
            });
          }
          if (data.pemeliharaan) {
            setPemeliharaan((prev) => {
              const { merged } = mergeDatasets(prev, data.pemeliharaan!, deletedIds);
              saveLocalData(STORAGE_KEYS.PEMELIHARAAN, merged);
              return merged;
            });
          }
          if (data.perbaikan) {
            setPerbaikan((prev) => {
              const { merged } = mergeDatasets(prev, data.perbaikan!, deletedIds);
              saveLocalData(STORAGE_KEYS.PERBAIKAN, merged);
              return merged;
            });
          }
          if (data.beritaAcara) {
            setBeritaAcara((prev) => {
              const { merged } = mergeDatasets(prev, data.beritaAcara!, deletedIds);
              saveLocalData(STORAGE_KEYS.BAP, merged);
              return merged;
            });
          }
          if (data.permintaanBarang) {
            setPermintaanBarang((prev) => {
              const { merged } = mergeDatasets(prev, data.permintaanBarang!, deletedIds);
              saveLocalData(STORAGE_KEYS.PERMINTAAN_BARANG, merged);
              return merged;
            });
          }
        }}
      />
    </div>
  );
};

export default App;
