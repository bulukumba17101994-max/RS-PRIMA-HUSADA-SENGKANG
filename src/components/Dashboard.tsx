import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  Layers,
  FileCheck2,
  Wrench,
  AlertTriangle,
  CheckCircle2,
  QrCode,
  ShieldCheck,
  Building2,
  Sparkles,
  ArrowUpRight,
  MessageSquare,
  ChevronRight,
  Printer,
  Download,
  Search,
  FileSpreadsheet,
  HeartPulse,
  ClipboardList,
  Plus,
} from 'lucide-react';
import {
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  LabelList,
} from 'recharts';
import {
  AlkesItem,
  PemeliharaanItem,
  PerbaikanItem,
  PermintaanBarangItem,
  Teknisi,
  BeritaAcaraPenarikan,
  TabMenuType,
} from '../types';
import { EkgMonitor } from './EkgMonitor';
import { generateLaporanBulananPdf, generatePermintaanBarangPdf } from '../utils/pdfGenerator';
import { useRoomColors } from '../utils/roomColors';

interface DashboardProps {
  currentTeknisi: Teknisi;
  inventaris?: AlkesItem[];
  pemeliharaan?: PemeliharaanItem[];
  perbaikan?: PerbaikanItem[];
  beritaAcara?: BeritaAcaraPenarikan[];
  permintaanBarang?: PermintaanBarangItem[];
  ruanganList?: string[];
  onOpenRuanganModal?: () => void;
  onNavigate?: (tab: TabMenuType) => void;
  onNavigateTab?: (tab: TabMenuType) => void;
  onOpenQrScanner?: () => void;
  onOpenSyncModal?: () => void;
  onOpenNewAlkesModal?: () => void;
  onOpenNewPpmModal?: () => void;
  onOpenNewPermintaanModal?: () => void;
  onOpenNewBapModal?: (alkes?: AlkesItem) => void;
  onRequestBap?: (alkes?: AlkesItem) => void;
  onOpenPerbaikanThread?: (item: PerbaikanItem) => void;
  onOpenRoomDetail?: (ruangan: string, mode: 'inventaris' | 'aktivitas') => void;
  theme?: 'light' | 'dark';
}

interface StatCardProps {
  id?: string;
  title: string;
  value: string | number;
  trendText: string;
  trendPositive?: boolean;
  icon: React.FC<{ className?: string }>;
  gradient: string;
  onClick?: () => void;
  delay?: number;
  isLight: boolean;
}

const StatCard: React.FC<StatCardProps> = ({
  id,
  title,
  value,
  trendText,
  trendPositive = true,
  icon: Icon,
  gradient,
  onClick,
  delay = 0,
  isLight,
}) => (
  <motion.div
    id={id}
    initial={{ opacity: 0, y: 14 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.28, delay, ease: [0.16, 1, 0.3, 1] }}
    onClick={onClick}
    className="v32-glass-card v32-glass-card-hover rounded-2xl p-5 cursor-pointer"
  >
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className={`text-xs font-medium truncate ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>
          {title}
        </p>
        <div className={`mt-2 text-2xl sm:text-3xl font-bold font-mono tabular-nums tracking-tight ${isLight ? 'text-slate-900' : 'text-white'}`}>
          {value}
        </div>
      </div>
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${gradient} text-white shadow-md keep-white`}
      >
        <Icon className="h-5 w-5" />
      </div>
    </div>

    <div
      className={`mt-3 flex items-start gap-1 text-[11px] font-medium tabular-nums ${
        trendPositive
          ? isLight
            ? 'text-emerald-600'
            : 'text-emerald-400'
          : isLight
          ? 'text-amber-600'
          : 'text-orange-400'
      }`}
    >
      <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      <span className="leading-tight">{trendText}</span>
    </div>
  </motion.div>
);

export const Dashboard: React.FC<DashboardProps> = ({
  currentTeknisi,
  inventaris = [],
  pemeliharaan = [],
  perbaikan = [],
  beritaAcara = [],
  permintaanBarang = [],
  ruanganList = [],
  onOpenRuanganModal,
  onNavigate,
  onNavigateTab,
  onOpenQrScanner,
  onOpenNewAlkesModal,
  onOpenNewPpmModal,
  onOpenNewPermintaanModal,
  onOpenNewBapModal,
  onRequestBap,
  onOpenPerbaikanThread,
  onOpenRoomDetail,
  theme = 'dark',
}) => {
  const isLight = theme === 'light';
  const totalRuanganCount = ruanganList.length > 0 ? ruanganList.length : 28;
  const { getPreset: getRoomColorPreset } = useRoomColors();

  const handleNav = (tab: TabMenuType) => {
    if (onNavigate) onNavigate(tab);
    else if (onNavigateTab) onNavigateTab(tab);
  };

  const handleRoomClick = (ruangan: string) => {
    if (!ruangan) return;
    if (onOpenRoomDetail) {
      onOpenRoomDetail(ruangan, perfChartMode);
    } else {
      handleNav(perfChartMode === 'inventaris' ? 'inventaris' : 'pemeliharaan');
    }
  };

  const handleBapTrigger = (alkes?: AlkesItem) => {
    if (onOpenNewBapModal) onOpenNewBapModal(alkes);
    else if (onRequestBap) onRequestBap(alkes);
  };

  const isAdminOrTeknisi =
    currentTeknisi.role === 'admin' ||
    (currentTeknisi.role as string) === 'teknisi' ||
    currentTeknisi.username !== 'user';

  // Interactive Chart & Panel View Switchers
  const [perfChartMode, setPerfChartMode] = useState<'inventaris' | 'aktivitas'>('inventaris');
  const [overviewMode, setOverviewMode] = useState<'kesiapan' | 'kalibrasi'>('kesiapan');
  const [leftOpsTab, setLeftOpsTab] = useState<'perhatian' | 'ekg'>('perhatian');
  const [rightOpsTab, setRightOpsTab] = useState<'kondisi' | 'thread'>('kondisi');

  // Laporan Bulanan State & Period Management
  const now = new Date();
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonthKey);
  const [activeReportTab, setActiveReportTab] = useState<'perbaikan' | 'pemeliharaan' | 'permintaanBarang' | 'ruangan'>('perbaikan');
  const [reportSearchQuery, setReportSearchQuery] = useState('');

  const NAMA_BULAN = [
    { value: '01', label: 'Januari' },
    { value: '02', label: 'Februari' },
    { value: '03', label: 'Maret' },
    { value: '04', label: 'April' },
    { value: '05', label: 'Mei' },
    { value: '06', label: 'Juni' },
    { value: '07', label: 'Juli' },
    { value: '08', label: 'Agustus' },
    { value: '09', label: 'September' },
    { value: '10', label: 'Oktober' },
    { value: '11', label: 'November' },
    { value: '12', label: 'Desember' },
  ];

  const availableYears = ['2024', '2025', '2026', '2027'];
  const [selYear, selMonth] = selectedMonth.split('-');
  const namaBulanLabel = `${NAMA_BULAN.find((b) => b.value === selMonth)?.label || selMonth} ${selYear}`;
  const isCurrentMonthSelected = selectedMonth === currentMonthKey;

  const handlePrevMonth = () => {
    const [y, m] = selectedMonth.split('-').map(Number);
    let newY = y;
    let newM = m - 1;
    if (newM < 1) {
      newM = 12;
      newY -= 1;
    }
    setSelectedMonth(`${newY}-${String(newM).padStart(2, '0')}`);
  };

  const handleNextMonth = () => {
    const [y, m] = selectedMonth.split('-').map(Number);
    let newY = y;
    let newM = m + 1;
    if (newM > 12) {
      newM = 1;
      newY += 1;
    }
    setSelectedMonth(`${newY}-${String(newM).padStart(2, '0')}`);
  };

  const handleJumpToCurrentMonth = () => {
    setSelectedMonth(currentMonthKey);
  };

  // Monthly filtered records
  const perbaikanBulan = useMemo(() => {
    return perbaikan.filter((p) => p.tanggal && p.tanggal.startsWith(selectedMonth));
  }, [perbaikan, selectedMonth]);

  const ppmBulan = useMemo(() => {
    return pemeliharaan.filter((p) => p.tanggal && p.tanggal.startsWith(selectedMonth));
  }, [pemeliharaan, selectedMonth]);

  const totalPerbaikanBulan = perbaikanBulan.length;
  const perbaikanSelesaiBulan = perbaikanBulan.filter((p) => p.statusPerbaikan === 'Selesai (Alat Normal)').length;
  const perbaikanProsesBulan = perbaikanBulan.filter(
    (p) => p.statusPerbaikan === 'Dalam Proses' || p.statusPerbaikan === 'Menunggu Sparepart'
  ).length;
  const totalBiayaBulan = perbaikanBulan.reduce((acc, curr) => acc + (curr.biayaEstimasi || 0), 0);
  const rasioSelesaiBulan = totalPerbaikanBulan > 0 ? Math.round((perbaikanSelesaiBulan / totalPerbaikanBulan) * 100) : 0;

  const totalPpmBulan = ppmBulan.length;
  const ppmLayakBulan = ppmBulan.filter((p) => p.status === 'layak pakai').length;
  const ppmPerluPerbaikanBulan = totalPpmBulan - ppmLayakBulan;
  const rasioLayakPpm = totalPpmBulan > 0 ? Math.round((ppmLayakBulan / totalPpmBulan) * 100) : 0;
  const totalAktivitas = totalPerbaikanBulan + totalPpmBulan;

  const filteredPerbaikanBulan = useMemo(() => {
    if (!reportSearchQuery.trim()) return perbaikanBulan;
    const q = reportSearchQuery.toLowerCase();
    return perbaikanBulan.filter(
      (p) =>
        p.namaAlat.toLowerCase().includes(q) ||
        p.nomorSpk.toLowerCase().includes(q) ||
        p.ruangan.toLowerCase().includes(q) ||
        p.pelapor.toLowerCase().includes(q) ||
        p.keluhanKerusakan.toLowerCase().includes(q) ||
        (p.teknisiPelaksana && p.teknisiPelaksana.toLowerCase().includes(q))
    );
  }, [perbaikanBulan, reportSearchQuery]);

  const filteredPpmBulan = useMemo(() => {
    if (!reportSearchQuery.trim()) return ppmBulan;
    const q = reportSearchQuery.toLowerCase();
    return ppmBulan.filter(
      (p) =>
        p.namaAlat.toLowerCase().includes(q) ||
        p.ruangan.toLowerCase().includes(q) ||
        p.namaTeknisi.toLowerCase().includes(q) ||
        (p.catatan && p.catatan.toLowerCase().includes(q))
    );
  }, [ppmBulan, reportSearchQuery]);

  // Permintaan Barang Summary & Monthly Slice
  const permintaanStats = useMemo(() => {
    const total = permintaanBarang.length;
    const urgent = permintaanBarang.filter((req) =>
      (req.items || []).some((it) => it.urgensi === '1')
    ).length;
    const menunggu = permintaanBarang.filter(
      (req) => req.statusPermintaan === 'Menunggu Verifikasi'
    ).length;
    const selesai = permintaanBarang.filter(
      (req) => req.statusPermintaan === 'Terpenuhi / Selesai'
    ).length;
    return { total, urgent, menunggu, selesai };
  }, [permintaanBarang]);

  const permintaanBulan = useMemo(() => {
    return permintaanBarang.filter(
      (r) => r.tanggalUsulan && r.tanggalUsulan.startsWith(selectedMonth)
    );
  }, [permintaanBarang, selectedMonth]);

  const filteredPermintaanBulan = useMemo(() => {
    if (!reportSearchQuery.trim()) return permintaanBulan;
    const q = reportSearchQuery.toLowerCase();
    return permintaanBulan.filter(
      (r) =>
        (r.nomorDokumen || '').toLowerCase().includes(q) ||
        (r.unitPengusul || '').toLowerCase().includes(q) ||
        (r.justifikasiUnit || '').toLowerCase().includes(q) ||
        (r.items || []).some((it) => (it.namaBarang || '').toLowerCase().includes(q))
    );
  }, [permintaanBulan, reportSearchQuery]);

  const roomActivityMap = useMemo(() => {
    const map: Record<string, { perbaikan: number; ppm: number; biaya: number }> = {};
    perbaikanBulan.forEach((p) => {
      if (!map[p.ruangan]) map[p.ruangan] = { perbaikan: 0, ppm: 0, biaya: 0 };
      map[p.ruangan].perbaikan += 1;
      map[p.ruangan].biaya += p.biayaEstimasi || 0;
    });
    ppmBulan.forEach((p) => {
      if (!map[p.ruangan]) map[p.ruangan] = { perbaikan: 0, ppm: 0, biaya: 0 };
      map[p.ruangan].ppm += 1;
    });
    return Object.entries(map)
      .map(([ruangan, data]) => ({
        ruangan,
        ...data,
        total: data.perbaikan + data.ppm,
      }))
      .sort((a, b) => b.total - a.total);
  }, [perbaikanBulan, ppmBulan]);

  const handlePrintMonthlyPdf = () => {
    generateLaporanBulananPdf(selectedMonth, namaBulanLabel, perbaikanBulan, ppmBulan, currentTeknisi);
  };

  const handleExportMonthlyCsv = () => {
    const lines: string[] = [];
    lines.push(`"LAPORAN KINERJA BULANAN INSTALASI ELEKTROMEDIS (IPSRS) - RS PRIMA HUSADA SENGKANG"`);
    lines.push(`"Periode: ${namaBulanLabel}"`);
    lines.push(`"Tanggal Unduh: ${new Date().toLocaleDateString('id-ID')}"`);
    lines.push(``);
    lines.push(`"RINGKASAN KINERJA BULANAN"`);
    lines.push(`"Total Laporan Perbaikan (SPK)",${totalPerbaikanBulan}`);
    lines.push(`"Perbaikan Selesai",${perbaikanSelesaiBulan}`);
    lines.push(`"Dalam Proses / Menunggu Sparepart",${perbaikanProsesBulan}`);
    lines.push(`"Total Pemeliharaan Berkala (PPM)",${totalPpmBulan}`);
    lines.push(`"PPM Layak Pakai",${ppmLayakBulan}`);
    lines.push(`"PPM Perlu Perbaikan",${ppmPerluPerbaikanBulan}`);
    lines.push(`"Total Estimasi Biaya Perbaikan (Rp)",${totalBiayaBulan}`);
    lines.push(``);
    lines.push(`"BAGIAN 1: REKAPITULASI LAPORAN & PERBAIKAN ALKES (SPK)"`);
    lines.push(`"No","Tanggal","Nomor SPK","Ruangan","Nama Alat","Merk","Tipe","SN","Pelapor","Keluhan","Tindakan","Suku Cadang","Estimasi Biaya (Rp)","Status Akhir","Teknisi"`);
    perbaikanBulan.forEach((p, idx) => {
      lines.push(
        [
          idx + 1,
          `"${p.tanggal}"`,
          `"${p.nomorSpk}"`,
          `"${p.ruangan}"`,
          `"${p.namaAlat.replace(/"/g, '""')}"`,
          `"${p.merk.replace(/"/g, '""')}"`,
          `"${(p.modelType || '').replace(/"/g, '""')}"`,
          `"${p.serialNumber}"`,
          `"${p.pelapor.replace(/"/g, '""')}"`,
          `"${(p.keluhanKerusakan || '').replace(/"/g, '""')}"`,
          `"${(p.tindakanPerbaikan || '').replace(/"/g, '""')}"`,
          `"${(p.sparepartDiganti || '').replace(/"/g, '""')}"`,
          p.biayaEstimasi || 0,
          `"${p.statusPerbaikan}"`,
          `"${p.teknisiPelaksana}"`,
        ].join(',')
      );
    });
    lines.push(``);
    lines.push(`"BAGIAN 2: REKAPITULASI RIWAYAT PEMELIHARAAN ALKES (PPM)"`);
    lines.push(`"No","Tanggal","Ruangan","Nama Alat","Merk","Tipe","SN","Teknisi","Pemeriksaan Fisik","Setting & Pemanasan","Cleaning","Kondisi","Status Kelayakan","Catatan"`);
    ppmBulan.forEach((m, idx) => {
      lines.push(
        [
          idx + 1,
          `"${m.tanggal}"`,
          `"${m.ruangan}"`,
          `"${m.namaAlat.replace(/"/g, '""')}"`,
          `"${m.merk.replace(/"/g, '""')}"`,
          `"${(m.modelType || '').replace(/"/g, '""')}"`,
          `"${m.serialNumber}"`,
          `"${m.namaTeknisi}"`,
          m.kegiatanFisik ? '"Ya"' : '"Tidak"',
          m.kegiatanSetting ? '"Ya"' : '"Tidak"',
          m.kegiatanCleaning ? '"Ya"' : '"Tidak"',
          `"${m.kondisi}"`,
          `"${m.status}"`,
          `"${(m.catatan || '').replace(/"/g, '""')}"`,
        ].join(',')
      );
    });

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + encodeURIComponent(lines.join('\n'));
    const link = document.createElement('a');
    link.setAttribute('href', csvContent);
    link.setAttribute('download', `LAPORAN_BULANAN_IPSRS_${selectedMonth}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Core Inventory Metrics
  const totalAlkes = inventaris.length;
  const baikAlkes = inventaris.filter((i) => i.kondisi === 'Baik').length;
  const rusakRingan = inventaris.filter((i) => i.kondisi === 'Rusak Ringan').length;
  const rusakSedang = inventaris.filter((i) => i.kondisi === 'Rusak Sedang').length;
  const rusakBerat = inventaris.filter((i) => i.kondisi === 'Rusak Berat').length;

  const terkalibrasi = inventaris.filter((i) => i.statusKalibrasi === 'Terkalibrasi').length;
  const perluKalibrasi = inventaris.filter(
    (i) => i.statusKalibrasi === 'Perlu Kalibrasi' || i.statusKalibrasi === 'Kadaluarsa'
  ).length;
  const penarikanAlatCount = inventaris.filter((i) => i.keterangan === 'Penarikan Alat').length;
  const perbaikanAktifCount = perbaikan.filter((p) => p.statusPerbaikan !== 'Selesai (Alat Normal)').length;

  const persenBaik = totalAlkes > 0 ? Number(((baikAlkes / totalAlkes) * 100).toFixed(1)) : 0;
  const persenKalibrasi = totalAlkes > 0 ? Number(((terkalibrasi / totalAlkes) * 100).toFixed(1)) : 0;

  // Radial Gauge Calculation
  const activeGaugePercent = overviewMode === 'kesiapan' ? persenBaik : persenKalibrasi;
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (Math.min(100, activeGaugePercent) / 100) * circumference;

  // Room Distribution Bar Chart
  const roomChartData = useMemo(() => {
    const roomMap: Record<string, number> = {};
    inventaris.forEach((item) => {
      if (item.ruangan) {
        roomMap[item.ruangan] = (roomMap[item.ruangan] || 0) + 1;
      }
    });
    return Object.entries(roomMap)
      .map(([ruangan, jumlah]) => ({ ruangan, jumlah }))
      .sort((a, b) => b.jumlah - a.jumlah)
      .slice(0, 10);
  }, [inventaris]);

  const activePerformanceData = useMemo(() => {
    if (perfChartMode === 'inventaris') {
      return roomChartData.map((r) => ({ name: r.ruangan, primary: r.jumlah }));
    }
    if (roomActivityMap.length > 0) {
      return roomActivityMap.slice(0, 10).map((r) => ({
        name: r.ruangan,
        primary: r.ppm,
        secondary: r.perbaikan,
      }));
    }
    return roomChartData.map((r) => ({ name: r.ruangan, primary: 0, secondary: 0 }));
  }, [perfChartMode, roomChartData, roomActivityMap]);

  // Urgent Equipment List
  const urgentList = useMemo(
    () =>
      inventaris.filter(
        (item) =>
          item.keterangan === 'Penarikan Alat' ||
          item.statusKalibrasi === 'Kadaluarsa' ||
          item.kondisi === 'Rusak Berat'
      ),
    [inventaris]
  );

  const reportsWithComments = useMemo(() => {
    return perbaikan
      .filter((p) => p.comments && p.comments.length > 0)
      .sort((a, b) => {
        const lastA = a.comments?.[a.comments.length - 1]?.timestamp || a.updatedAt || '';
        const lastB = b.comments?.[b.comments.length - 1]?.timestamp || b.updatedAt || '';
        return new Date(lastB).getTime() - new Date(lastA).getTime();
      });
  }, [perbaikan]);

  const kondisiProgressItems = [
    { label: 'Kondisi Baik (Layak Pakai)', count: baikAlkes, color: 'from-emerald-500 to-teal-400', dot: 'bg-emerald-500' },
    { label: 'Rusak Ringan', count: rusakRingan, color: 'from-amber-400 to-yellow-500', dot: 'bg-amber-400' },
    { label: 'Rusak Sedang', count: rusakSedang, color: 'from-orange-500 to-amber-500', dot: 'bg-orange-500' },
    { label: 'Rusak Berat / Afkir', count: rusakBerat, color: 'from-red-600 to-rose-500', dot: 'bg-red-500' },
  ];

  return (
    <div id="dashboard-view" className="space-y-5 pb-12">
      {/* Compact Workspace Action Strip */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h2 className={`text-lg sm:text-xl font-bold tracking-tight ${isLight ? 'text-slate-900' : 'text-white'}`}>
            Ringkasan Dashboard
          </h2>
          <p className={`text-xs mt-0.5 ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>
            RS PRIMA HUSADA SENGKANG · {totalRuanganCount} Ruangan Terdaftar · Monitoring Inventaris, PPM & Kalibrasi
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            id="btn-quick-scan-qr"
            type="button"
            onClick={onOpenQrScanner}
            className="v32-accent-btn keep-white flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-md shadow-orange-950/30 hover:from-orange-500 hover:to-amber-500 transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <QrCode className="h-3.5 w-3.5" />
            <span>Scan QR</span>
          </button>

          <button
            id="btn-quick-add-alkes"
            type="button"
            onClick={onOpenNewAlkesModal}
            className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              isLight
                ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                : 'border-white/10 bg-white/[0.04] text-zinc-200 hover:bg-white/[0.08]'
            }`}
          >
            <Layers className="h-3.5 w-3.5 text-orange-500" />
            <span>+ Input Alkes</span>
          </button>

          {isAdminOrTeknisi && onOpenRuanganModal && (
            <button
              id="btn-quick-kelola-ruangan"
              type="button"
              onClick={onOpenRuanganModal}
              className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                isLight
                  ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                  : 'border-amber-500/25 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
              }`}
            >
              <Building2 className="h-3.5 w-3.5 text-amber-500" />
              <span>Kelola Ruangan</span>
            </button>
          )}

          <button
            id="btn-quick-add-ppm"
            type="button"
            onClick={onOpenNewPpmModal}
            className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              isLight
                ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                : 'border-white/10 bg-white/[0.04] text-zinc-200 hover:bg-white/[0.08]'
            }`}
          >
            <FileCheck2 className="h-3.5 w-3.5 text-emerald-500" />
            <span>+ Lembar PPM</span>
          </button>

          <button
            id="btn-quick-add-permintaan"
            type="button"
            onClick={() =>
              onOpenNewPermintaanModal ? onOpenNewPermintaanModal() : handleNav('permintaanBarang')
            }
            className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              isLight
                ? 'border-orange-200 bg-orange-50 text-orange-800 hover:bg-orange-100'
                : 'border-orange-500/25 bg-orange-500/10 text-orange-300 hover:bg-orange-500/20'
            }`}
          >
            <ClipboardList className="h-3.5 w-3.5 text-orange-500" />
            <span>+ Permintaan Barang</span>
          </button>

          <button
            id="btn-quick-open-ai"
            type="button"
            onClick={() => handleNav('aiChat')}
            className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              isLight
                ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                : 'border-white/10 bg-white/[0.04] text-zinc-200 hover:bg-white/[0.08]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-orange-400" />
            <span>AI Elektromedis</span>
          </button>
        </div>
      </div>

      {/* Row 1: 4-Column V32 KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          id="kpi-total-alkes"
          title="Total Inventaris"
          value={totalAlkes.toLocaleString('id-ID')}
          trendText={`${totalRuanganCount} Ruangan RS PRIMA HUSADA SENGKANG`}
          trendPositive
          icon={Layers}
          gradient="from-orange-500 to-amber-600"
          onClick={() => handleNav('inventaris')}
          delay={0}
          isLight={isLight}
        />

        <StatCard
          id="kpi-siap-pakai"
          title="Kondisi Baik (Siap)"
          value={baikAlkes.toLocaleString('id-ID')}
          trendText={`${persenBaik}% Kelaikan Operasional`}
          trendPositive
          icon={CheckCircle2}
          gradient="from-emerald-500 to-teal-600"
          onClick={() => handleNav('inventaris')}
          delay={0.05}
          isLight={isLight}
        />

        <StatCard
          id="kpi-terkalibrasi"
          title="Terkalibrasi Valid"
          value={terkalibrasi.toLocaleString('id-ID')}
          trendText={`${perluKalibrasi} Perlu Kalibrasi Ulang`}
          trendPositive={perluKalibrasi === 0}
          icon={ShieldCheck}
          gradient="from-amber-500 to-orange-600"
          onClick={() => handleNav('inventaris')}
          delay={0.1}
          isLight={isLight}
        />

        <StatCard
          id="kpi-penarikan"
          title="Perbaikan & Penarikan"
          value={(perbaikanAktifCount + penarikanAlatCount).toLocaleString('id-ID')}
          trendText={`${(beritaAcara || []).length} Berita Acara BAP`}
          trendPositive={perbaikanAktifCount + penarikanAlatCount === 0}
          icon={Wrench}
          gradient="from-rose-500 to-red-600"
          onClick={() => handleNav(penarikanAlatCount > 0 ? 'beritaAcara' : 'perbaikan')}
          delay={0.15}
          isLight={isLight}
        />
      </div>

      {/* Row 2: V32 Main Analytics Split (8 cols Performance Bar Chart + 4 cols Overview Circular Gauge) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left 8 Columns: Performance Bar Chart */}
        <motion.div
          id="chart-bar-ruangan"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.12 }}
          className="lg:col-span-8 v32-glass-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div>
              <h2 className={`text-base font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                {perfChartMode === 'inventaris'
                  ? 'Performa Sebaran Alat per Ruangan'
                  : `Aktivitas Pemeliharaan & Perbaikan (${namaBulanLabel})`}
              </h2>
              <p className={`text-xs mt-0.5 ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>
                {perfChartMode === 'inventaris'
                  ? '10 unit ruangan dengan jumlah peralatan medis terbanyak'
                  : 'Perbandingan kegiatan PPM dan perbaikan alat per ruangan'}
              </p>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <div
                className={`flex items-center gap-1 rounded-xl p-1 border ${
                  isLight ? 'bg-slate-100 border-slate-200' : 'bg-white/[0.04] border-white/10'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setPerfChartMode('inventaris')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    perfChartMode === 'inventaris'
                      ? isLight
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'bg-orange-500/20 text-orange-300 border border-orange-500/30'
                      : isLight
                      ? 'text-slate-600 hover:text-slate-900'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Sebaran Alkes
                </button>
                <button
                  type="button"
                  onClick={() => setPerfChartMode('aktivitas')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    perfChartMode === 'aktivitas'
                      ? isLight
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'bg-orange-500/20 text-orange-300 border border-orange-500/30'
                      : isLight
                      ? 'text-slate-600 hover:text-slate-900'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Aktivitas Bulan
                </button>
              </div>
            </div>
          </div>

          <div className="h-64 sm:h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={activePerformanceData} margin={{ top: 22, right: 8, left: -16, bottom: 28 }}>
                <defs>
                  <linearGradient id="v32OrangeBar" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fb923c" stopOpacity={1} />
                    <stop offset="60%" stopColor="#f97316" stopOpacity={0.95} />
                    <stop offset="100%" stopColor="#c2410c" stopOpacity={0.8} />
                  </linearGradient>
                  <linearGradient id="v32EmeraldBar" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#34d399" stopOpacity={1} />
                    <stop offset="100%" stopColor="#059669" stopOpacity={0.85} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke={isLight ? '#e2e8f0' : 'rgba(255,255,255,0.06)'}
                />
                <XAxis
                  dataKey="name"
                  stroke={isLight ? '#64748b' : '#71717a'}
                  fontSize={10}
                  interval={0}
                  tickLine={false}
                  axisLine={false}
                  tick={(tickProps: any) => {
                    const { x, y, payload, index } = tickProps;
                    const labelText = String(payload?.value || '');
                    const shortLabel = labelText.length > 13 ? `${labelText.slice(0, 12)}…` : labelText;
                    return (
                      <g transform={`translate(${x},${y})`}>
                        <text
                          x={0}
                          y={0}
                          dy={12}
                          textAnchor="end"
                          transform="rotate(-24)"
                          fill={isLight ? '#c2410c' : '#fdba74'}
                          fontSize={10}
                          fontWeight={800}
                          className="room-dim-bright-svg"
                          style={{ animationDelay: `${(index || 0) * 0.22}s` }}
                        >
                          {shortLabel}
                        </text>
                      </g>
                    );
                  }}
                />
                <YAxis
                  stroke={isLight ? '#64748b' : '#71717a'}
                  fontSize={11}
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                />
                <RechartsTooltip
                  cursor={{ fill: isLight ? 'rgba(249,115,22,0.08)' : 'rgba(255,255,255,0.04)' }}
                  contentStyle={{
                    backgroundColor: isLight ? '#ffffff' : '#171210',
                    borderColor: isLight ? '#e2e8f0' : 'rgba(249,115,22,0.3)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: isLight ? '#0f172a' : '#fff',
                    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.25)',
                  }}
                  itemStyle={{ color: isLight ? '#0f172a' : '#fff' }}
                />
                <Bar
                  dataKey="primary"
                  name={perfChartMode === 'inventaris' ? 'Jumlah Alkes' : 'Pemeliharaan (PPM)'}
                  fill="url(#v32OrangeBar)"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={36}
                  className="cursor-pointer"
                  onClick={(barData: any) => {
                    const roomName = barData?.name || barData?.payload?.name;
                    if (roomName) handleRoomClick(String(roomName));
                  }}
                >
                  <LabelList
                    dataKey="primary"
                    position="top"
                    content={(labelProps: any) => {
                      const { x, y, width, value, index } = labelProps;
                      if (value === undefined || value === null) return null;
                      return (
                        <text
                          x={Number(x) + Number(width) / 2}
                          y={Number(y) - 6}
                          textAnchor="middle"
                          fill={isLight ? '#9a3412' : '#fed7aa'}
                          fontSize={11}
                          fontWeight={900}
                          fontFamily="JetBrains Mono, monospace"
                          className="room-dim-bright-svg"
                          style={{ animationDelay: `${(index || 0) * 0.22}s` }}
                        >
                          {value}
                        </text>
                      );
                    }}
                  />
                </Bar>
                {perfChartMode === 'aktivitas' && (
                  <Bar
                    dataKey="secondary"
                    name="Perbaikan (SPK)"
                    fill="url(#v32EmeraldBar)"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={36}
                    className="cursor-pointer"
                    onClick={(barData: any) => {
                      const roomName = barData?.name || barData?.payload?.name;
                      if (roomName) handleRoomClick(String(roomName));
                    }}
                  >
                    <LabelList
                      dataKey="secondary"
                      position="top"
                      content={(labelProps: any) => {
                        const { x, y, width, value, index } = labelProps;
                        if (!value) return null;
                        return (
                          <text
                            x={Number(x) + Number(width) / 2}
                            y={Number(y) - 6}
                            textAnchor="middle"
                            fill={isLight ? '#047857' : '#6ee7b7'}
                            fontSize={10}
                            fontWeight={900}
                            fontFamily="JetBrains Mono, monospace"
                            className="room-dim-bright-svg"
                            style={{ animationDelay: `${(index || 0) * 0.22 + 0.11}s` }}
                          >
                            {value}
                          </text>
                        );
                      }}
                    />
                  </Bar>
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Live Animasi Redup-Terang: Daftar Nama Ruangan & Jumlah Alat */}
          {activePerformanceData.length > 0 && (
            <div
              className={`mt-3 pt-3 border-t grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 ${
                isLight ? 'border-slate-200' : 'border-white/10'
              }`}
            >
              {activePerformanceData.map((row, idx) => {
                const roomPreset = getRoomColorPreset(row.name, ruanganList);
                const delayStyle = { animationDelay: `${idx * 0.24}s` };
                const totalCount =
                  perfChartMode === 'inventaris'
                    ? row.primary
                    : row.primary + ((row as { secondary?: number }).secondary || 0);

                return (
                  <button
                    key={row.name}
                    type="button"
                    onClick={() => handleRoomClick(row.name)}
                    style={delayStyle}
                    className={`room-chip-dim-bright group flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left cursor-pointer ${
                      isLight
                        ? 'bg-slate-50 border-slate-200 hover:border-orange-400'
                        : 'bg-white/[0.03] border-white/10 hover:border-orange-500/40'
                    }`}
                    title={`Klik untuk membuka ${
                      perfChartMode === 'inventaris' ? 'Inventaris Alkes' : 'Pemeliharaan PPM'
                    } ruang ${row.name} (${totalCount})`}
                  >
                    <span
                      style={delayStyle}
                      className={`inventaris-room-badge keep-white room-name-dim-bright inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-black uppercase text-white truncate max-w-[68%] ${roomPreset.badgeClass}`}
                    >
                      {row.name}
                    </span>
                    <span
                      style={delayStyle}
                      className={`room-count-dim-bright font-mono text-xs font-black tabular-nums shrink-0 ${
                        isLight ? 'text-orange-700' : 'text-amber-300'
                      }`}
                    >
                      {totalCount}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </motion.div>

        {/* Right 4 Columns: Circular Ring Overview Gauge */}
        <motion.div
          id="chart-donut-kondisi"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.16 }}
          className="lg:col-span-4 v32-glass-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className={`text-base font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                Overview Kesiapan
              </h2>
              <p className={`text-xs mt-0.5 ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>
                {overviewMode === 'kesiapan' ? 'Rasio alkes kondisi baik' : 'Rasio alkes terkalibrasi'}
              </p>
            </div>

            <div
              className={`flex items-center gap-1 rounded-xl p-1 border ${
                isLight ? 'bg-slate-100 border-slate-200' : 'bg-white/[0.04] border-white/10'
              }`}
            >
              <button
                type="button"
                onClick={() => setOverviewMode('kesiapan')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                  overviewMode === 'kesiapan'
                    ? isLight
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'bg-orange-500/20 text-orange-300'
                    : isLight
                    ? 'text-slate-600 hover:text-slate-900'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Siap
              </button>
              <button
                type="button"
                onClick={() => setOverviewMode('kalibrasi')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                  overviewMode === 'kalibrasi'
                    ? isLight
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'bg-orange-500/20 text-orange-300'
                    : isLight
                    ? 'text-slate-600 hover:text-slate-900'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Kalibrasi
              </button>
            </div>
          </div>

          {/* Centered SVG Radial Gauge */}
          <div className="my-4 flex items-center justify-center">
            <div className="relative flex h-44 w-44 items-center justify-center">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 160 160">
                <defs>
                  <linearGradient id="v32RingGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#fbbf24" />
                    <stop offset="50%" stopColor="#f97316" />
                    <stop offset="100%" stopColor="#ea580c" />
                  </linearGradient>
                </defs>
                {/* Track */}
                <circle
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke={isLight ? '#e2e8f0' : 'rgba(255,255,255,0.07)'}
                  strokeWidth="12"
                />
                {/* Progress */}
                <motion.circle
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke="url(#v32RingGradient)"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  initial={{ strokeDashoffset: circumference }}
                  animate={{ strokeDashoffset }}
                  transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className={`font-mono text-3xl font-bold tabular-nums ${isLight ? 'text-slate-900' : 'text-white'}`}>
                  {activeGaugePercent}%
                </span>
                <span className={`text-[11px] font-medium mt-0.5 tabular-nums ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>
                  {overviewMode === 'kesiapan' ? `${baikAlkes} dari ${totalAlkes}` : `${terkalibrasi} dari ${totalAlkes}`} unit
                </span>
              </div>
            </div>
          </div>

          {/* Clean 3-column Summary Footer */}
          <div
            className={`grid grid-cols-3 gap-2 pt-3 border-t text-center ${
              isLight ? 'border-slate-200' : 'border-white/10'
            }`}
          >
            <div>
              <p className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>Baik</p>
              <p className="font-mono text-sm font-bold text-emerald-500 tabular-nums mt-0.5">{baikAlkes}</p>
            </div>
            <div>
              <p className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>Ringan/Sdg</p>
              <p className="font-mono text-sm font-bold text-amber-500 tabular-nums mt-0.5">
                {rusakRingan + rusakSedang}
              </p>
            </div>
            <div>
              <p className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>Berat</p>
              <p className="font-mono text-sm font-bold text-rose-500 tabular-nums mt-0.5">{rusakBerat}</p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Row 3: Secondary Operational Grid (6 cols Urgent/EKG + 6 cols Kondisi/Thread) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left 6 cols: Perhatian Segera / Live EKG Monitor */}
        <div id="panel-urgent-alerts" className="lg:col-span-6 v32-glass-card rounded-2xl p-5 sm:p-6 flex flex-col">
          <div className={`flex flex-wrap items-center justify-between gap-3 border-b pb-3.5 mb-4 ${isLight ? 'border-slate-200' : 'border-white/10'}`}>
            <div>
              <h2 className={`text-base font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                {leftOpsTab === 'perhatian' ? 'Alat Medis Butuh Perhatian' : 'Live EKG Telemetri'}
              </h2>
              <p className={`text-xs mt-0.5 ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>
                {leftOpsTab === 'perhatian'
                  ? 'Kalibrasi kadaluarsa, rusak berat, atau rekomendasi penarikan'
                  : 'Simulasi sinyal elektrokardiograf kalibrasi unit'}
              </p>
            </div>

            <div
              className={`flex items-center gap-1 rounded-xl p-1 border ${
                isLight ? 'bg-slate-100 border-slate-200' : 'bg-white/[0.04] border-white/10'
              }`}
            >
              <button
                type="button"
                onClick={() => setLeftOpsTab('perhatian')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  leftOpsTab === 'perhatian'
                    ? isLight
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'bg-orange-500/20 text-orange-300'
                    : isLight
                    ? 'text-slate-600 hover:text-slate-900'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Perhatian ({urgentList.length})
              </button>
              <button
                type="button"
                onClick={() => setLeftOpsTab('ekg')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  leftOpsTab === 'ekg'
                    ? isLight
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'bg-orange-500/20 text-orange-300'
                    : isLight
                    ? 'text-slate-600 hover:text-slate-900'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <HeartPulse className="h-3.5 w-3.5" />
                <span>EKG Live</span>
              </button>
            </div>
          </div>

          {leftOpsTab === 'ekg' ? (
            <div className="flex-1 flex flex-col justify-center">
              <EkgMonitor bpm={75} />
            </div>
          ) : urgentList.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-8 text-center">
              <CheckCircle2 className="h-9 w-9 text-emerald-500 mb-2" />
              <p className={`text-sm font-semibold ${isLight ? 'text-slate-800' : 'text-zinc-200'}`}>
                Semua Alat Berfungsi Optimal
              </p>
              <p className="text-xs text-zinc-500 mt-0.5">
                Tidak ada alkes yang membutuhkan penarikan mendesak saat ini.
              </p>
            </div>
          ) : (
            <div className={`divide-y space-y-1 ${isLight ? 'divide-slate-200' : 'divide-white/[0.07]'}`}>
              {urgentList.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm font-semibold truncate ${isLight ? 'text-slate-900' : 'text-white'}`}>
                      {item.namaAlat}
                    </p>
                    <p className="text-xs text-zinc-400 truncate mt-0.5">
                      <span
                        className={`inventaris-room-badge keep-white inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-black uppercase text-white ${getRoomColorPreset(item.ruangan, ruanganList).badgeClass}`}
                      >
                        {item.ruangan}
                      </span>
                      <span aria-hidden="true"> · </span>
                      <span className="font-mono">{item.serialNumber}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="text-rose-400 font-medium">{item.kondisi}</span>
                    </p>
                  </div>

                  {item.keterangan === 'Penarikan Alat' ? (
                    <button
                      type="button"
                      onClick={() => handleBapTrigger(item)}
                      className="v32-accent-btn keep-white shrink-0 rounded-lg bg-red-600 hover:bg-red-500 px-3 py-1.5 text-xs font-semibold text-white transition-colors cursor-pointer"
                    >
                      Buat BAP
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleNav('inventaris')}
                      className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        isLight
                          ? 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                          : 'border-white/10 bg-white/[0.04] text-zinc-200 hover:bg-white/[0.08]'
                      }`}
                    >
                      Detail
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right 6 cols: Distribusi Kondisi Progress Bars / Thread Diskusi */}
        <div id="dashboard-comment-threads" className="lg:col-span-6 v32-glass-card rounded-2xl p-5 sm:p-6 flex flex-col">
          <div className={`flex flex-wrap items-center justify-between gap-3 border-b pb-3.5 mb-4 ${isLight ? 'border-slate-200' : 'border-white/10'}`}>
            <div>
              <h2 className={`text-base font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                {rightOpsTab === 'kondisi' ? 'Distribusi Kondisi Alat' : 'Thread Komunikasi Perbaikan'}
              </h2>
              <p className={`text-xs mt-0.5 ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>
                {rightOpsTab === 'kondisi'
                  ? 'Proporsi fisik dan status operasional inventaris'
                  : 'Diskusi langsung teknisi dan petugas ruangan'}
              </p>
            </div>

            <div
              className={`flex items-center gap-1 rounded-xl p-1 border ${
                isLight ? 'bg-slate-100 border-slate-200' : 'bg-white/[0.04] border-white/10'
              }`}
            >
              <button
                type="button"
                onClick={() => setRightOpsTab('kondisi')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  rightOpsTab === 'kondisi'
                    ? isLight
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'bg-orange-500/20 text-orange-300'
                    : isLight
                    ? 'text-slate-600 hover:text-slate-900'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Kondisi
              </button>
              <button
                type="button"
                onClick={() => setRightOpsTab('thread')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  rightOpsTab === 'thread'
                    ? isLight
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'bg-orange-500/20 text-orange-300'
                    : isLight
                    ? 'text-slate-600 hover:text-slate-900'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Diskusi ({reportsWithComments.length})
              </button>
            </div>
          </div>

          {rightOpsTab === 'kondisi' ? (
            <div className="space-y-4 flex-1 flex flex-col justify-center">
              {kondisiProgressItems.map((row) => {
                const pct = totalAlkes > 0 ? Math.round((row.count / totalAlkes) * 100) : 0;
                return (
                  <div key={row.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className={`flex items-center gap-2 font-medium ${isLight ? 'text-slate-700' : 'text-zinc-200'}`}>
                        <span className={`h-2 w-2 rounded-full ${row.dot}`} />
                        {row.label}
                      </span>
                      <span className={`font-mono font-semibold tabular-nums ${isLight ? 'text-slate-900' : 'text-white'}`}>
                        {row.count} unit ({pct}%)
                      </span>
                    </div>
                    <div className={`h-2 w-full overflow-hidden rounded-full ${isLight ? 'bg-slate-100' : 'bg-white/[0.06]'}`}>
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                        className={`h-full rounded-full bg-gradient-to-r ${row.color}`}
                      />
                    </div>
                  </div>
                );
              })}

              <div className={`pt-2 flex items-center justify-between text-xs border-t ${isLight ? 'border-slate-200' : 'border-white/10'}`}>
                <span className="text-zinc-400">
                  Lihat daftar lengkap seluruh {totalRuanganCount} ruangan
                </span>
                <button
                  type="button"
                  onClick={() => handleNav('inventaris')}
                  className="font-semibold text-orange-500 hover:text-orange-400 flex items-center gap-1 cursor-pointer"
                >
                  <span>Buka Inventaris</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ) : reportsWithComments.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-8 text-center">
              <MessageSquare className="h-9 w-9 text-zinc-500 mb-2 opacity-60" />
              <p className={`text-sm font-semibold ${isLight ? 'text-slate-800' : 'text-zinc-200'}`}>
                Belum Ada Percakapan Thread Aktif
              </p>
              <p className="text-xs text-zinc-500 mt-0.5 max-w-sm">
                Buka menu Form Perbaikan untuk memulai diskusi penanganan kerusakan alat.
              </p>
            </div>
          ) : (
            <div className={`divide-y ${isLight ? 'divide-slate-200' : 'divide-white/[0.07]'}`}>
              {reportsWithComments.slice(0, 4).map((item) => {
                const lastComment = item.comments?.[item.comments.length - 1];
                return (
                  <div
                    key={item.id}
                    onClick={() => {
                      if (onOpenPerbaikanThread) onOpenPerbaikanThread(item);
                      else handleNav('perbaikan');
                    }}
                    className="py-2.5 first:pt-0 last:pb-0 cursor-pointer group flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-xs text-zinc-400">
                        <span className="font-mono font-semibold text-orange-400">{item.nomorSpk}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`inventaris-room-badge keep-white inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-black uppercase text-white ${getRoomColorPreset(item.ruangan, ruanganList).badgeClass}`}
                        >
                          {item.ruangan}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{item.comments?.length || 0} pesan</span>
                      </div>
                      <p className={`text-sm font-semibold truncate group-hover:text-orange-400 transition-colors ${isLight ? 'text-slate-900' : 'text-white'}`}>
                        {item.namaAlat}
                      </p>
                      {lastComment && (
                        <p className="text-xs text-zinc-400 truncate mt-0.5">
                          <span className="font-medium text-zinc-300">{lastComment.senderName}:</span> &ldquo;{lastComment.message}&rdquo;
                        </p>
                      )}
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500 group-hover:text-orange-400 transition-colors" />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Row 3.5: Permintaan Barang Mendesak Summary & Quick Access */}
      <div id="section-dashboard-permintaan-barang" className="v32-glass-card rounded-2xl p-5 sm:p-6">
        <div
          className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4 mb-4 ${
            isLight ? 'border-slate-200' : 'border-white/10'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-600 text-white shadow-md keep-white">
              <ClipboardList className="h-5 w-5" />
            </div>
            <div>
              <h2 className={`text-base font-bold tracking-tight ${isLight ? 'text-slate-900' : 'text-white'}`}>
                Permintaan Kebutuhan Barang / Alkes / Obat (Mendesak)
              </h2>
              <p className={`text-xs mt-0.5 ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>
                Usulan kebutuhan mendesak ruangan & instalasi · {permintaanStats.menunggu} menunggu verifikasi
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              id="btn-dashboard-buat-permintaan"
              type="button"
              onClick={() =>
                onOpenNewPermintaanModal
                  ? onOpenNewPermintaanModal()
                  : handleNav('permintaanBarang')
              }
              className="v32-accent-btn keep-white flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:from-orange-500 hover:to-amber-500 transition-all whitespace-nowrap cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Buat Permintaan</span>
            </button>

            <button
              id="btn-dashboard-lihat-permintaan"
              type="button"
              onClick={() => handleNav('permintaanBarang')}
              className={`flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                isLight
                  ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  : 'border-white/10 bg-white/[0.04] text-zinc-200 hover:bg-white/[0.08]'
              }`}
            >
              <span>Buka Menu Permintaan</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* 4 Summary Metrics Strip */}
        <div
          className={`grid grid-cols-2 sm:grid-cols-4 gap-4 pb-4 mb-4 border-b ${
            isLight ? 'border-slate-200' : 'border-white/10'
          }`}
        >
          <div>
            <p className="text-xs text-zinc-400">Total Usulan</p>
            <p className={`text-xl font-bold font-mono tabular-nums mt-0.5 ${isLight ? 'text-slate-900' : 'text-white'}`}>
              {permintaanStats.total}
            </p>
          </div>
          <div>
            <p className="text-xs text-zinc-400">Urgensi (1) Life Saving</p>
            <p className="text-xl font-bold font-mono text-rose-500 tabular-nums mt-0.5">
              {permintaanStats.urgent}
            </p>
          </div>
          <div>
            <p className="text-xs text-zinc-400">Menunggu Verifikasi</p>
            <p className="text-xl font-bold font-mono text-amber-500 tabular-nums mt-0.5">
              {permintaanStats.menunggu}
            </p>
          </div>
          <div>
            <p className="text-xs text-zinc-400">Terpenuhi / Selesai</p>
            <p className="text-xl font-bold font-mono text-emerald-500 tabular-nums mt-0.5">
              {permintaanStats.selesai}
            </p>
          </div>
        </div>

        {permintaanBarang.length === 0 ? (
          <div className="py-6 text-center space-y-2">
            <p className={`text-sm font-semibold ${isLight ? 'text-slate-800' : 'text-zinc-200'}`}>
              Belum ada usulan permintaan barang mendesak
            </p>
            <p className="text-xs text-zinc-500">
              Klik tombol &ldquo;Buat Permintaan&rdquo; untuk mengisi formulir permintaan barang/alkes/BMHP/obat sesuai format RS PRIMA HUSADA SENGKANG.
            </p>
          </div>
        ) : (
          <div className={`divide-y ${isLight ? 'divide-slate-200' : 'divide-white/[0.07]'}`}>
            {permintaanBarang.slice(0, 5).map((req) => {
              const firstItem = req.items?.[0];
              const extraCount = Math.max(0, (req.items?.length || 0) - 1);
              const topUrgensi = (req.items || []).some((i) => i.urgensi === '1')
                ? '(1) Life Saving'
                : (req.items || []).some((i) => i.urgensi === '2')
                ? '(2) Stok Kosong'
                : '(3) Operasional';

              return (
                <div
                  key={req.id}
                  className="py-2.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`inventaris-room-badge keep-white inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-black uppercase text-white ${getRoomColorPreset(req.unitPengusul, ruanganList).badgeClass}`}
                      >
                        {req.unitPengusul}
                      </span>
                      <span aria-hidden="true" className="text-zinc-500">·</span>
                      <span className="font-mono text-zinc-400 tabular-nums">{req.tanggalUsulan}</span>
                      <span aria-hidden="true" className="text-zinc-500">·</span>
                      <span className="font-mono text-[11px] text-zinc-400">
                        {req.nomorDokumen || 'No. Dok: (Diisi manual)'}
                      </span>
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                          topUrgensi.startsWith('(1)')
                            ? 'bg-red-950/60 text-red-300 border border-red-500/30'
                            : topUrgensi.startsWith('(2)')
                            ? 'bg-amber-950/60 text-amber-300 border border-amber-500/30'
                            : 'bg-orange-950/60 text-orange-300 border border-orange-500/30'
                        }`}
                      >
                        {topUrgensi}
                      </span>
                    </div>
                    <p className={`text-sm font-semibold truncate mt-0.5 ${isLight ? 'text-slate-900' : 'text-white'}`}>
                      {firstItem
                        ? `${firstItem.namaBarang} (${firstItem.jumlah} ${firstItem.satuan})${
                            extraCount > 0 ? ` +${extraCount} item lagi` : ''
                          }`
                        : '-'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-[11px] font-semibold ${
                        req.statusPermintaan === 'Terpenuhi / Selesai'
                          ? 'text-emerald-400'
                          : req.statusPermintaan === 'Ditolak / Ditunda'
                          ? 'text-rose-400'
                          : 'text-amber-400'
                      }`}
                    >
                      {req.statusPermintaan}
                    </span>

                    <button
                      type="button"
                      onClick={() => generatePermintaanBarangPdf(req)}
                      title="Cetak / Unduh PDF Formulir"
                      className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                        isLight
                          ? 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                          : 'border-white/10 bg-white/[0.04] text-zinc-200 hover:bg-white/[0.08]'
                      }`}
                    >
                      <Printer className="h-3 w-3 text-orange-400" />
                      <span>PDF</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Row 4 (Admin & Teknisi): Laporan Kinerja Bulanan IPSRS */}
      {isAdminOrTeknisi && (
        <div id="section-laporan-bulanan" className="v32-glass-card rounded-2xl p-5 sm:p-6">
          {/* Header & Period Controls */}
          <div className={`flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b pb-5 mb-5 ${isLight ? 'border-slate-200' : 'border-white/10'}`}>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-600 text-white shadow-md keep-white">
                <FileSpreadsheet className="h-5 w-5" />
              </div>
              <div>
                <h2 className={`text-base sm:text-lg font-bold tracking-tight ${isLight ? 'text-slate-900' : 'text-white'}`}>
                  Laporan Kinerja Bulanan IPSRS
                </h2>
                <p className={`text-xs mt-0.5 ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>
                  Rekap perbaikan SPK dan pemeliharaan berkala PPM · Periode {namaBulanLabel}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                className={`flex items-center rounded-xl border p-1 ${
                  isLight ? 'border-slate-200 bg-slate-50' : 'border-white/10 bg-white/[0.04]'
                }`}
              >
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer ${isLight ? 'hover:bg-slate-200' : 'hover:bg-white/10'}`}
                  title="Bulan Sebelumnya"
                >
                  ◀
                </button>
                <select
                  value={selMonth}
                  onChange={(e) => setSelectedMonth(`${selYear}-${e.target.value}`)}
                  className="bg-transparent py-1 px-2 text-xs font-semibold focus:outline-none cursor-pointer"
                >
                  {NAMA_BULAN.map((b) => (
                    <option key={b.value} value={b.value} className={isLight ? 'bg-white text-black' : 'bg-zinc-900 text-white'}>
                      {b.label}
                    </option>
                  ))}
                </select>
                <select
                  value={selYear}
                  onChange={(e) => setSelectedMonth(`${e.target.value}-${selMonth}`)}
                  className="bg-transparent py-1 px-2 text-xs font-semibold focus:outline-none cursor-pointer"
                >
                  {availableYears.map((y) => (
                    <option key={y} value={y} className={isLight ? 'bg-white text-black' : 'bg-zinc-900 text-white'}>
                      {y}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer ${isLight ? 'hover:bg-slate-200' : 'hover:bg-white/10'}`}
                  title="Bulan Berikutnya"
                >
                  ▶
                </button>
              </div>

              <button
                type="button"
                onClick={handleJumpToCurrentMonth}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-all cursor-pointer ${
                  isCurrentMonthSelected
                    ? 'border-orange-500/50 bg-orange-500/15 text-orange-400'
                    : isLight
                    ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    : 'border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.08]'
                }`}
              >
                Bulan Ini
              </button>

              <button
                type="button"
                id="btn-print-laporan-bulanan"
                onClick={handlePrintMonthlyPdf}
                className="v32-accent-btn keep-white flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:from-orange-500 hover:to-amber-500 transition-all cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Cetak PDF</span>
              </button>

              <button
                type="button"
                id="btn-export-csv-bulanan"
                onClick={handleExportMonthlyCsv}
                className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-all cursor-pointer ${
                  isLight
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    : 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                }`}
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          {/* 4 Clean Monthly Summary Strip (Hairline grid, no nested card clutter) */}
          <div
            className={`grid grid-cols-2 lg:grid-cols-4 gap-4 pb-5 mb-5 border-b ${
              isLight ? 'border-slate-200' : 'border-white/10'
            }`}
          >
            <div>
              <p className="text-xs text-zinc-400">Total Perbaikan (SPK)</p>
              <p className={`text-2xl font-bold font-mono tabular-nums mt-1 ${isLight ? 'text-slate-900' : 'text-white'}`}>
                {totalPerbaikanBulan}
              </p>
              <p className="text-[11px] text-emerald-400 mt-0.5 tabular-nums">
                {perbaikanSelesaiBulan} selesai ({rasioSelesaiBulan}%) · {perbaikanProsesBulan} proses
              </p>
            </div>
            <div>
              <p className="text-xs text-zinc-400">Pemeliharaan (PPM)</p>
              <p className={`text-2xl font-bold font-mono tabular-nums mt-1 ${isLight ? 'text-slate-900' : 'text-white'}`}>
                {totalPpmBulan}
              </p>
              <p className="text-[11px] text-emerald-400 mt-0.5 tabular-nums">
                {ppmLayakBulan} layak ({rasioLayakPpm}%) · {ppmPerluPerbaikanBulan} servis
              </p>
            </div>
            <div>
              <p className="text-xs text-zinc-400">Estimasi Biaya</p>
              <p className={`text-xl sm:text-2xl font-bold font-mono tabular-nums mt-1 ${isLight ? 'text-slate-900' : 'text-white'}`}>
                Rp {totalBiayaBulan.toLocaleString('id-ID')}
              </p>
              <p className="text-[11px] text-zinc-400 mt-0.5 tabular-nums">
                {totalPerbaikanBulan > 0
                  ? `Rata-rata Rp ${Math.round(totalBiayaBulan / totalPerbaikanBulan).toLocaleString('id-ID')}`
                  : 'Belum ada biaya'}
              </p>
            </div>
            <div>
              <p className="text-xs text-zinc-400">Total Aktivitas Bulanan</p>
              <p className={`text-2xl font-bold font-mono tabular-nums mt-1 ${isLight ? 'text-slate-900' : 'text-white'}`}>
                {totalAktivitas}
              </p>
              <p className="text-[11px] text-zinc-400 mt-0.5">Tindakan teknis tercatat</p>
            </div>
          </div>

          {/* Sub-tabs & Search */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div
              className={`flex flex-wrap items-center gap-1 rounded-xl p-1 border ${
                isLight ? 'bg-slate-100 border-slate-200' : 'bg-white/[0.04] border-white/10'
              }`}
            >
              <button
                type="button"
                onClick={() => setActiveReportTab('perbaikan')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  activeReportTab === 'perbaikan'
                    ? isLight
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'bg-orange-500/20 text-orange-300'
                    : isLight
                    ? 'text-slate-600 hover:text-slate-900'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Perbaikan ({totalPerbaikanBulan})
              </button>
              <button
                type="button"
                onClick={() => setActiveReportTab('pemeliharaan')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  activeReportTab === 'pemeliharaan'
                    ? isLight
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'bg-orange-500/20 text-orange-300'
                    : isLight
                    ? 'text-slate-600 hover:text-slate-900'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Pemeliharaan PPM ({totalPpmBulan})
              </button>
              <button
                type="button"
                onClick={() => setActiveReportTab('permintaanBarang')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  activeReportTab === 'permintaanBarang'
                    ? isLight
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'bg-orange-500/20 text-orange-300'
                    : isLight
                    ? 'text-slate-600 hover:text-slate-900'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Permintaan Barang ({permintaanBulan.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveReportTab('ruangan')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  activeReportTab === 'ruangan'
                    ? isLight
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'bg-orange-500/20 text-orange-300'
                    : isLight
                    ? 'text-slate-600 hover:text-slate-900'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Distribusi Ruangan ({roomActivityMap.length})
              </button>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
              <input
                type="text"
                placeholder="Cari alat, SPK, ruangan..."
                value={reportSearchQuery}
                onChange={(e) => setReportSearchQuery(e.target.value)}
                className={`w-full rounded-xl border py-1.5 pl-8 pr-3 text-xs focus:outline-none ${
                  isLight
                    ? 'border-slate-200 bg-white text-slate-900 placeholder-slate-400 focus:border-orange-500'
                    : 'border-white/10 bg-white/[0.04] text-white placeholder-zinc-500 focus:border-orange-500/50'
                }`}
              />
            </div>
          </div>

          {/* Report Vertical Card Views (Zero Horizontal Scroll) */}
          {activeReportTab === 'perbaikan' && (
            filteredPerbaikanBulan.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <p className={`text-sm font-semibold ${isLight ? 'text-slate-800' : 'text-zinc-200'}`}>
                  Tidak ada laporan perbaikan pada periode {namaBulanLabel}
                </p>
                <p className="text-xs text-zinc-500">
                  Pilih periode bulan lain atau buka menu Form Perbaikan untuk mencatat laporan baru.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredPerbaikanBulan.map((item, idx) => (
                  <div
                    key={item.id}
                    className={`rounded-xl border p-3.5 transition-colors space-y-2 ${
                      isLight
                        ? 'border-slate-200 bg-slate-50/70 hover:bg-slate-100/70'
                        : 'border-white/[0.08] bg-white/[0.02] hover:bg-white/[0.04]'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono text-zinc-500 font-bold">#{idx + 1}</span>
                        <span className="font-mono font-semibold tabular-nums">{item.tanggal}</span>
                        <span className="font-mono text-[11px] font-bold text-orange-400">
                          {item.nomorSpk}
                        </span>
                      </div>
                      <span
                        className={`text-xs font-bold ${
                          item.statusPerbaikan === 'Selesai (Alat Normal)'
                            ? 'text-emerald-400'
                            : item.statusPerbaikan === 'Dalam Proses'
                            ? 'text-amber-400'
                            : 'text-rose-400'
                        }`}
                      >
                        {item.statusPerbaikan}
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className={`text-sm font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                          {item.namaAlat}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-400 mt-0.5">
                          <span
                            className={`inventaris-room-badge keep-white inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-black uppercase text-white ${getRoomColorPreset(item.ruangan, ruanganList).badgeClass}`}
                          >
                            {item.ruangan}
                          </span>
                          <span>· {item.merk} {item.modelType} · Pelapor: {item.pelapor}</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                        <span className="font-mono text-xs font-semibold tabular-nums">
                          {item.biayaEstimasi ? `Rp ${item.biayaEstimasi.toLocaleString('id-ID')}` : '-'}
                        </span>
                        <button
                          type="button"
                          onClick={() => (onOpenPerbaikanThread ? onOpenPerbaikanThread(item) : handleNav('perbaikan'))}
                          className="text-xs font-semibold text-orange-400 hover:text-orange-300 cursor-pointer"
                        >
                          Diskusi ({item.comments?.length || 0})
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}

          {activeReportTab === 'pemeliharaan' && (
            filteredPpmBulan.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <p className={`text-sm font-semibold ${isLight ? 'text-slate-800' : 'text-zinc-200'}`}>
                  Tidak ada riwayat pemeliharaan pada periode {namaBulanLabel}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredPpmBulan.map((item, idx) => (
                  <div
                    key={item.id}
                    className={`rounded-xl border p-3.5 transition-colors space-y-2 ${
                      isLight
                        ? 'border-slate-200 bg-slate-50/70 hover:bg-slate-100/70'
                        : 'border-white/[0.08] bg-white/[0.02] hover:bg-white/[0.04]'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono text-zinc-500 font-bold">#{idx + 1}</span>
                        <span className="font-mono font-semibold tabular-nums">{item.tanggal}</span>
                        <span className="text-zinc-400">· Teknisi: {item.namaTeknisi}</span>
                      </div>
                      <span
                        className={`text-xs font-bold ${
                          item.status === 'layak pakai' ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {item.status === 'layak pakai' ? 'Layak Pakai' : 'Perlu Perbaikan'}
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p className={`text-sm font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                          {item.namaAlat}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-400 mt-0.5">
                          <span
                            className={`inventaris-room-badge keep-white inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-black uppercase text-white ${getRoomColorPreset(item.ruangan, ruanganList).badgeClass}`}
                          >
                            {item.ruangan}
                          </span>
                          <span>· {item.merk}</span>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                        <span className="rounded bg-white/[0.05] px-2 py-0.5">
                          Fisik: {item.kegiatanFisik ? '✓' : '·'}
                        </span>
                        <span className="rounded bg-white/[0.05] px-2 py-0.5">
                          Setting: {item.kegiatanSetting ? '✓' : '·'}
                        </span>
                        <span className="rounded bg-white/[0.05] px-2 py-0.5">
                          Cleaning: {item.kegiatanCleaning ? '✓' : '·'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}

          {activeReportTab === 'permintaanBarang' && (
            filteredPermintaanBulan.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <p className={`text-sm font-semibold ${isLight ? 'text-slate-800' : 'text-zinc-200'}`}>
                  Tidak ada permintaan barang pada periode {namaBulanLabel}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredPermintaanBulan.map((req, idx) => {
                  const summary = (req.items || [])
                    .map((it) => `${it.namaBarang} (${it.jumlah} ${it.satuan})`)
                    .join(', ');
                  const ttdDone = [req.ttdPengusul, req.ttdKepalaBidang, req.ttdVerifikasiStok].filter(Boolean).length;
                  return (
                    <div
                      key={req.id}
                      className={`rounded-xl border p-3.5 transition-colors space-y-2 ${
                        isLight
                          ? 'border-slate-200 bg-slate-50/70 hover:bg-slate-100/70'
                          : 'border-white/[0.08] bg-white/[0.02] hover:bg-white/[0.04]'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono text-zinc-500 font-bold">#{idx + 1}</span>
                          <span className="font-mono font-semibold tabular-nums">{req.tanggalUsulan}</span>
                          <span
                            className={`inventaris-room-badge keep-white inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-black uppercase text-white ${getRoomColorPreset(req.unitPengusul, ruanganList).badgeClass}`}
                          >
                            {req.unitPengusul}
                          </span>
                          <span className="font-mono text-[11px] text-zinc-400">
                            {req.nomorDokumen || '(No. Dok diisi manual)'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-[11px] font-mono text-blue-400">TTD: {ttdDone}/3</span>
                          <span className="font-semibold text-amber-400">{req.statusPermintaan}</span>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <p className={`text-xs leading-relaxed ${isLight ? 'text-slate-800' : 'text-zinc-200'}`}>
                          {summary || '-'}
                        </p>
                        <button
                          type="button"
                          onClick={() => generatePermintaanBarangPdf(req)}
                          className="shrink-0 self-start sm:self-center text-xs font-semibold text-orange-400 hover:text-orange-300 cursor-pointer"
                        >
                          Cetak PDF
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          )}

          {activeReportTab === 'ruangan' && (
            roomActivityMap.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-sm font-semibold text-zinc-400">
                  Belum ada aktivitas ruangan pada periode {namaBulanLabel}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {roomActivityMap.map((r, idx) => (
                  <div
                    key={r.ruangan}
                    className={`rounded-xl border p-3.5 transition-colors space-y-2 ${
                      isLight
                        ? 'border-slate-200 bg-slate-50/70'
                        : 'border-white/[0.08] bg-white/[0.02]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-sm font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                        #{idx + 1} · {r.ruangan}
                      </span>
                      <span className="font-mono text-xs font-bold text-zinc-300 tabular-nums">
                        Total: {r.total}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-xs pt-1 border-t border-white/[0.06]">
                      <div>
                        <p className="text-[10px] text-zinc-400">Perbaikan</p>
                        <p className="font-mono font-bold text-orange-400 tabular-nums">{r.perbaikan}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-zinc-400">PPM</p>
                        <p className="font-mono font-bold text-emerald-400 tabular-nums">{r.ppm}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-zinc-400">Est. Biaya</p>
                        <p className="font-mono font-semibold tabular-nums truncate">
                          {r.biaya > 0 ? `Rp ${r.biaya.toLocaleString('id-ID')}` : '-'}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
};
