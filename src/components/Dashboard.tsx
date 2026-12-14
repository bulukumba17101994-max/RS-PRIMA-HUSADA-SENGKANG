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
  Cell,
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
import { TypewriterText } from './TypewriterText';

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
  tag: string;
  title: string;
  value: string | number;
  trendText: string;
  trendPositive?: boolean;
  icon: React.FC<{ className?: string }>;
  bgClass: string;
  onClick?: () => void;
  delay?: number;
  isLight: boolean;
}

const NB_BAR_PALETTE = ['#FFE135', '#FF5CA8', '#4DEEEA', '#A78BFA', '#FB923C'];

const StatCard: React.FC<StatCardProps> = ({
  id,
  tag,
  title,
  value,
  trendText,
  trendPositive = true,
  icon: Icon,
  bgClass,
  onClick,
  delay = 0,
  isLight,
}) => (
  <motion.div
    id={id}
    initial={{ opacity: 0, y: 14 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.25, delay, ease: [0.16, 1, 0.3, 1] }}
    onClick={onClick}
    className={`rounded-sm border-[2.5px] border-black p-4 sm:p-5 cursor-pointer transition-transform duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 ${
      isLight
        ? `${bgClass} shadow-[5px_5px_0_#000] hover:shadow-[7px_7px_0_#000]`
        : `${bgClass} shadow-[5px_5px_0_#ffe135] hover:shadow-[7px_7px_0_#ffe135]`
    }`}
  >
    <div className="flex items-start justify-between gap-2">
      <span className="nb-tag-black inline-flex items-center px-2 py-0.5 font-mono text-[10px] font-black uppercase tracking-wider">
        <span className="nb-tag-accent">{tag}</span>
      </span>
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border-2 border-black bg-white text-black shadow-[2px_2px_0_#000]">
        <Icon className="h-4 w-4 text-black" />
      </div>
    </div>

    <div className="mt-3">
      <p className="font-mono text-[11px] font-extrabold uppercase tracking-wider text-black">
        {title}
      </p>
      <div className="mt-1 text-3xl sm:text-4xl font-black font-mono tabular-nums tracking-tight text-black">
        {value}
      </div>
    </div>

    <div className="mt-3.5 flex items-center gap-2">
      <span className="nb-tag-black inline-flex items-center gap-1 px-2 py-0.5 font-mono text-[10px] font-black uppercase tracking-wide">
        <ArrowUpRight className={`h-3 w-3 shrink-0 ${trendPositive ? 'nb-tag-green' : 'nb-tag-pink'}`} />
        <span className={trendPositive ? 'nb-tag-green' : 'nb-tag-pink'}>
          {trendPositive ? 'OPTIMAL' : 'CEK'}
        </span>
      </span>
      <span className="font-mono text-[10px] font-bold uppercase text-black truncate">
        {trendText}
      </span>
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
    { label: 'Kondisi Baik (Layak Pakai)', count: baikAlkes, colorHex: '#4DEEEA', swatch: 'bg-[#4DEEEA]' },
    { label: 'Rusak Ringan', count: rusakRingan, colorHex: '#FFE135', swatch: 'bg-[#FFE135]' },
    { label: 'Rusak Sedang', count: rusakSedang, colorHex: '#A78BFA', swatch: 'bg-[#A78BFA]' },
    { label: 'Rusak Berat / Afkir', count: rusakBerat, colorHex: '#FF5CA8', swatch: 'bg-[#FF5CA8]' },
  ];

  return (
    <div id="dashboard-view" className="space-y-5 pb-12">
      {/* Compact Workspace Action Strip */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h2 className={`text-lg sm:text-xl font-black uppercase tracking-tight ${isLight ? 'text-black' : 'text-white'}`}>
            <TypewriterText
              text="RINGKASAN DASHBOARD"
              speedMs={42}
              cursorClassName={isLight ? 'bg-black' : 'bg-[#FFE135]'}
              keepCursorOnComplete={true}
            />
          </h2>
          <p className={`font-mono text-[11px] font-bold mt-0.5 ${isLight ? 'text-zinc-700' : 'text-zinc-300'}`}>
            <TypewriterText
              text={`RS PRIMA HUSADA SENGKANG · ${totalRuanganCount} Ruangan Terdaftar · Monitoring Inventaris, PPM & Kalibrasi`}
              speedMs={20}
              delayMs={450}
              showCursor={false}
            />
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            id="btn-quick-scan-qr"
            type="button"
            onClick={onOpenQrScanner}
            className="nb-btn-yellow flex items-center gap-1.5 px-3.5 py-2 font-mono text-[11px] uppercase tracking-wide whitespace-nowrap shrink-0 cursor-pointer"
          >
            <QrCode className="h-3.5 w-3.5 text-black" />
            <span>SCAN QR</span>
          </button>

          <button
            id="btn-quick-add-alkes"
            type="button"
            onClick={onOpenNewAlkesModal}
            className={`flex items-center gap-1.5 rounded-sm border-2 px-3.5 py-2 font-mono text-[11px] font-extrabold uppercase tracking-wide transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              isLight
                ? 'border-black bg-white text-black shadow-[3px_3px_0_#000] hover:bg-[#4DEEEA]'
                : 'border-white/40 bg-zinc-900 text-white shadow-[3px_3px_0_#000] hover:border-[#FFE135]'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>+ INPUT ALKES</span>
          </button>

          {isAdminOrTeknisi && onOpenRuanganModal && (
            <button
              id="btn-quick-kelola-ruangan"
              type="button"
              onClick={onOpenRuanganModal}
              className={`flex items-center gap-1.5 rounded-sm border-2 px-3.5 py-2 font-mono text-[11px] font-extrabold uppercase tracking-wide transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                isLight
                  ? 'border-black bg-white text-black shadow-[3px_3px_0_#000] hover:bg-[#FFE135]'
                  : 'border-white/40 bg-zinc-900 text-[#FFE135] shadow-[3px_3px_0_#000] hover:border-[#FFE135]'
              }`}
            >
              <Building2 className="h-3.5 w-3.5" />
              <span>KELOLA RUANGAN</span>
            </button>
          )}

          <button
            id="btn-quick-add-ppm"
            type="button"
            onClick={onOpenNewPpmModal}
            className={`flex items-center gap-1.5 rounded-sm border-2 px-3.5 py-2 font-mono text-[11px] font-extrabold uppercase tracking-wide transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              isLight
                ? 'border-black bg-white text-black shadow-[3px_3px_0_#000] hover:bg-[#4DEEEA]'
                : 'border-white/40 bg-zinc-900 text-white shadow-[3px_3px_0_#000] hover:border-[#4DEEEA]'
            }`}
          >
            <FileCheck2 className="h-3.5 w-3.5" />
            <span>+ LEMBAR PPM</span>
          </button>

          <button
            id="btn-quick-add-permintaan"
            type="button"
            onClick={() =>
              onOpenNewPermintaanModal ? onOpenNewPermintaanModal() : handleNav('permintaanBarang')
            }
            className={`flex items-center gap-1.5 rounded-sm border-2 px-3.5 py-2 font-mono text-[11px] font-extrabold uppercase tracking-wide transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              isLight
                ? 'border-black bg-white text-black shadow-[3px_3px_0_#000] hover:bg-[#FF5CA8]'
                : 'border-white/40 bg-zinc-900 text-white shadow-[3px_3px_0_#000] hover:border-[#FF5CA8]'
            }`}
          >
            <ClipboardList className="h-3.5 w-3.5" />
            <span>+ PERMINTAAN</span>
          </button>

          <button
            id="btn-quick-open-ai"
            type="button"
            onClick={() => handleNav('aiChat')}
            className={`flex items-center gap-1.5 rounded-sm border-2 px-3.5 py-2 font-mono text-[11px] font-extrabold uppercase tracking-wide transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              isLight
                ? 'border-black bg-white text-black shadow-[3px_3px_0_#000] hover:bg-[#A78BFA]'
                : 'border-white/40 bg-zinc-900 text-white shadow-[3px_3px_0_#000] hover:border-[#A78BFA]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>AI ELEKTROMEDIS</span>
          </button>
        </div>
      </div>

      {/* Row 1: 4-Column Neo-Brutalist Colored KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          id="kpi-total-alkes"
          tag="01 / INVENTARIS"
          title="TOTAL INVENTARIS"
          value={totalAlkes.toLocaleString('id-ID')}
          trendText={`${totalRuanganCount} RUANGAN`}
          trendPositive
          icon={Layers}
          bgClass="bg-[#FFE135]"
          onClick={() => handleNav('inventaris')}
          delay={0}
          isLight={isLight}
        />

        <StatCard
          id="kpi-siap-pakai"
          tag="02 / SIAP PAKAI"
          title="KONDISI BAIK"
          value={baikAlkes.toLocaleString('id-ID')}
          trendText={`${persenBaik}% KELAIKAN`}
          trendPositive
          icon={CheckCircle2}
          bgClass="bg-[#4DEEEA]"
          onClick={() => handleNav('inventaris')}
          delay={0.05}
          isLight={isLight}
        />

        <StatCard
          id="kpi-terkalibrasi"
          tag="03 / KALIBRASI"
          title="TERKALIBRASI VALID"
          value={terkalibrasi.toLocaleString('id-ID')}
          trendText={`${perluKalibrasi} PERLU KALIBRASI`}
          trendPositive={perluKalibrasi === 0}
          icon={ShieldCheck}
          bgClass="bg-[#FF5CA8]"
          onClick={() => handleNav('inventaris')}
          delay={0.1}
          isLight={isLight}
        />

        <StatCard
          id="kpi-penarikan"
          tag="04 / PERBAIKAN"
          title="PERBAIKAN & BAP"
          value={(perbaikanAktifCount + penarikanAlatCount).toLocaleString('id-ID')}
          trendText={`${(beritaAcara || []).length} BERITA ACARA`}
          trendPositive={perbaikanAktifCount + penarikanAlatCount === 0}
          icon={Wrench}
          bgClass="bg-[#A78BFA]"
          onClick={() => handleNav(penarikanAlatCount > 0 ? 'beritaAcara' : 'perbaikan')}
          delay={0.15}
          isLight={isLight}
        />
      </div>

      {/* Row 2: Main Analytics Split (8 cols Performance Bar Chart + 4 cols Overview Circular Gauge) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left 8 Columns: Performance Bar Chart */}
        <motion.div
          id="chart-bar-ruangan"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.12 }}
          className="lg:col-span-8 v32-glass-card overflow-hidden flex flex-col justify-between"
        >
          {/* Solid Black Neo-Brutalist Panel Header */}
          <div className="nb-panel-header px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="h-3 w-3 shrink-0 bg-[#FFE135] inline-block" aria-hidden="true" />
              <div className="min-w-0">
                <h2 className="font-mono text-xs sm:text-sm font-black uppercase tracking-wider truncate">
                  {perfChartMode === 'inventaris'
                    ? 'PERFORMA SEBARAN ALAT / TOP 10 RUANG'
                    : `AKTIVITAS PPM & PERBAIKAN / ${namaBulanLabel.toUpperCase()}`}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-1.5 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setPerfChartMode('inventaris')}
                className={`px-2.5 py-1 rounded-sm border font-mono text-[11px] font-black uppercase transition-colors whitespace-nowrap cursor-pointer ${
                  perfChartMode === 'inventaris'
                    ? 'nb-panel-pill-active bg-white text-black border-white'
                    : 'bg-zinc-900 text-white border-white/25 hover:border-[#FFE135]'
                }`}
              >
                SEBARAN ALKES
              </button>
              <button
                type="button"
                onClick={() => setPerfChartMode('aktivitas')}
                className={`px-2.5 py-1 rounded-sm border font-mono text-[11px] font-black uppercase transition-colors whitespace-nowrap cursor-pointer ${
                  perfChartMode === 'aktivitas'
                    ? 'nb-panel-pill-active bg-white text-black border-white'
                    : 'bg-zinc-900 text-white border-white/25 hover:border-[#FFE135]'
                }`}
              >
                AKTIVITAS BULAN
              </button>
            </div>
          </div>

          <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
            {activePerformanceData.length === 0 ? (
              <div className="h-64 sm:h-72 w-full flex flex-col items-center justify-center text-center px-4">
                <div className="flex items-end gap-2 h-24 mb-4" aria-hidden="true">
                  {[
                    { h: '40%', bg: 'bg-[#FFE135]' },
                    { h: '70%', bg: 'bg-[#FF5CA8]' },
                    { h: '52%', bg: 'bg-[#4DEEEA]' },
                    { h: '86%', bg: 'bg-[#A78BFA]' },
                    { h: '64%', bg: 'bg-[#FFE135]' },
                    { h: '45%', bg: 'bg-[#4DEEEA]' },
                  ].map((bar, i) => (
                    <div
                      key={i}
                      className={`w-6 sm:w-8 border-2 border-black ${bar.bg} opacity-45`}
                      style={{ height: bar.h }}
                    />
                  ))}
                </div>
                <p className={`font-mono text-xs sm:text-sm font-black uppercase tracking-wide ${isLight ? 'text-black' : 'text-white'}`}>
                  BELUM ADA DATA ALAT KESEHATAN TERDAFTAR
                </p>
                <p className={`font-mono text-[11px] mt-1 max-w-md ${isLight ? 'text-zinc-700' : 'text-zinc-400'}`}>
                  Tambahkan data inventaris alkes atau sinkronkan dari Google Spreadsheet untuk menampilkan grafik sebaran ruangan.
                </p>
                <button
                  type="button"
                  onClick={onOpenNewAlkesModal}
                  className="nb-btn-yellow mt-4 flex items-center gap-1.5 px-3.5 py-2 font-mono text-[11px] uppercase cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5 text-black" />
                  <span>TAMBAH ALKES PERTAMA</span>
                </button>
              </div>
            ) : (
            <div className="h-64 sm:h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activePerformanceData} margin={{ top: 22, right: 8, left: -16, bottom: 28 }}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke={isLight ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.1)'}
                  />
                  <XAxis
                    dataKey="name"
                    stroke={isLight ? '#000000' : '#a1a1aa'}
                    fontSize={10}
                    interval={0}
                    tickLine={false}
                    axisLine={{ stroke: isLight ? '#000000' : '#52525b', strokeWidth: 2 }}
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
                            fill={isLight ? '#000000' : '#FFE135'}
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
                    stroke={isLight ? '#000000' : '#a1a1aa'}
                    fontSize={11}
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={{ stroke: isLight ? '#000000' : '#52525b', strokeWidth: 2 }}
                  />
                  <RechartsTooltip
                    cursor={{ fill: isLight ? 'rgba(255, 225, 53, 0.2)' : 'rgba(255,255,255,0.06)' }}
                    contentStyle={{
                      backgroundColor: isLight ? '#ffffff' : '#18181b',
                      borderColor: '#000000',
                      borderWidth: '2px',
                      borderRadius: '4px',
                      fontSize: '12px',
                      fontWeight: 700,
                      color: isLight ? '#000000' : '#ffffff',
                      boxShadow: '4px 4px 0 #000000',
                    }}
                    itemStyle={{ color: isLight ? '#000000' : '#ffffff' }}
                  />
                  <Bar
                    dataKey="primary"
                    name={perfChartMode === 'inventaris' ? 'Jumlah Alkes' : 'Pemeliharaan (PPM)'}
                    radius={[0, 0, 0, 0]}
                    maxBarSize={36}
                    stroke="#000000"
                    strokeWidth={2}
                    className="cursor-pointer"
                    onClick={(barData: any) => {
                      const roomName = barData?.name || barData?.payload?.name;
                      if (roomName) handleRoomClick(String(roomName));
                    }}
                  >
                    {activePerformanceData.map((_, idx) => (
                      <Cell
                        key={`cell-primary-${idx}`}
                        fill={NB_BAR_PALETTE[idx % NB_BAR_PALETTE.length]}
                        stroke="#000000"
                        strokeWidth={2}
                      />
                    ))}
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
                            fill={isLight ? '#000000' : '#FFE135'}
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
                      fill="#4DEEEA"
                      stroke="#000000"
                      strokeWidth={2}
                      radius={[0, 0, 0, 0]}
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
                              fill={isLight ? '#000000' : '#4DEEEA'}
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
            )}

            {/* Live Ruangan & Jumlah Alat Chips */}
            {activePerformanceData.length > 0 && (
              <div
                className={`mt-3 pt-3 border-t-2 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 ${
                  isLight ? 'border-black' : 'border-white/15'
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
                      className={`room-chip-dim-bright group flex items-center justify-between gap-2 rounded-sm border-2 px-2.5 py-1.5 text-left cursor-pointer ${
                        isLight
                          ? 'bg-[#FBFBF8] border-black hover:bg-[#FFE135]'
                          : 'bg-zinc-900 border-white/30 hover:border-[#FFE135]'
                      }`}
                      title={`Klik untuk membuka ${
                        perfChartMode === 'inventaris' ? 'Inventaris Alkes' : 'Pemeliharaan PPM'
                      } ruang ${row.name} (${totalCount})`}
                    >
                      <span
                        style={delayStyle}
                        className={`inventaris-room-badge keep-white room-name-dim-bright inline-flex items-center rounded-sm border px-1.5 py-0.5 text-[10px] font-black uppercase text-white truncate max-w-[68%] ${roomPreset.badgeClass}`}
                      >
                        {row.name}
                      </span>
                      <span
                        style={delayStyle}
                        className={`room-count-dim-bright font-mono text-xs font-black tabular-nums shrink-0 ${
                          isLight ? 'text-black' : 'text-[#FFE135]'
                        }`}
                      >
                        {totalCount}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </motion.div>

        {/* Right 4 Columns: Circular Ring Overview Gauge */}
        <motion.div
          id="chart-donut-kondisi"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.16 }}
          className="lg:col-span-4 v32-glass-card overflow-hidden flex flex-col justify-between"
        >
          <div className="nb-panel-header px-4 sm:px-5 py-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="h-3 w-3 shrink-0 bg-[#4DEEEA] inline-block" aria-hidden="true" />
              <h2 className="font-mono text-xs sm:text-sm font-black uppercase tracking-wider truncate">
                OVERVIEW KESIAPAN
              </h2>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setOverviewMode('kesiapan')}
                className={`px-2 py-1 rounded-sm border font-mono text-[10px] font-black uppercase transition-colors cursor-pointer ${
                  overviewMode === 'kesiapan'
                    ? 'nb-panel-pill-active bg-white text-black border-white'
                    : 'bg-zinc-900 text-white border-white/25 hover:border-[#FFE135]'
                }`}
              >
                SIAP
              </button>
              <button
                type="button"
                onClick={() => setOverviewMode('kalibrasi')}
                className={`px-2 py-1 rounded-sm border font-mono text-[10px] font-black uppercase transition-colors cursor-pointer ${
                  overviewMode === 'kalibrasi'
                    ? 'nb-panel-pill-active bg-white text-black border-white'
                    : 'bg-zinc-900 text-white border-white/25 hover:border-[#FFE135]'
                }`}
              >
                KALIBRASI
              </button>
            </div>
          </div>

          <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
            {/* Centered SVG Radial Gauge */}
            <div className="my-3 flex items-center justify-center">
              <div className="relative flex h-44 w-44 items-center justify-center">
                <svg className="h-full w-full -rotate-90" viewBox="0 0 160 160">
                  {/* Track */}
                  <circle
                    cx="80"
                    cy="80"
                    r={radius}
                    fill="none"
                    stroke={isLight ? '#e4e4e7' : 'rgba(255,255,255,0.12)'}
                    strokeWidth="16"
                  />
                  {/* Progress */}
                  <motion.circle
                    cx="80"
                    cy="80"
                    r={radius}
                    fill="none"
                    stroke={overviewMode === 'kesiapan' ? '#FFE135' : '#4DEEEA'}
                    strokeWidth="16"
                    strokeLinecap="butt"
                    strokeDasharray={circumference}
                    initial={{ strokeDashoffset: circumference }}
                    animate={{ strokeDashoffset }}
                    transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                  />
                </svg>

                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className={`font-mono text-3xl font-black tabular-nums ${isLight ? 'text-black' : 'text-white'}`}>
                    {activeGaugePercent}%
                  </span>
                  <span className={`font-mono text-[10px] font-bold uppercase mt-0.5 tabular-nums ${isLight ? 'text-zinc-700' : 'text-zinc-300'}`}>
                    {overviewMode === 'kesiapan' ? `${baikAlkes} / ${totalAlkes}` : `${terkalibrasi} / ${totalAlkes}`} UNIT
                  </span>
                </div>
              </div>
            </div>

            {/* Clean 3-column Neo-Brutalist Summary Footer */}
            <div className="grid grid-cols-3 gap-2 pt-3 border-t-2 border-black dark:border-white/20 text-center">
              <div className="rounded-sm border-2 border-black bg-[#4DEEEA] p-2">
                <p className="font-mono text-[10px] font-black uppercase text-black">BAIK</p>
                <p className="font-mono text-sm font-black text-black tabular-nums mt-0.5">{baikAlkes}</p>
              </div>
              <div className="rounded-sm border-2 border-black bg-[#FFE135] p-2">
                <p className="font-mono text-[10px] font-black uppercase text-black">RINGAN/SDG</p>
                <p className="font-mono text-sm font-black text-black tabular-nums mt-0.5">
                  {rusakRingan + rusakSedang}
                </p>
              </div>
              <div className="rounded-sm border-2 border-black bg-[#FF5CA8] p-2">
                <p className="font-mono text-[10px] font-black uppercase text-black">BERAT</p>
                <p className="font-mono text-sm font-black text-black tabular-nums mt-0.5">{rusakBerat}</p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Row 3: Secondary Operational Grid (6 cols Urgent/EKG + 6 cols Kondisi/Thread) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left 6 cols: Perhatian Segera / Live EKG Monitor */}
        <div id="panel-urgent-alerts" className="lg:col-span-6 v32-glass-card overflow-hidden flex flex-col">
          <div className="nb-panel-header px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="h-3 w-3 shrink-0 bg-[#FF5CA8] inline-block" aria-hidden="true" />
              <h2 className="font-mono text-xs sm:text-sm font-black uppercase tracking-wider truncate">
                {leftOpsTab === 'perhatian' ? 'ALAT BUTUH PERHATIAN' : 'LIVE EKG TELEMETRI'}
              </h2>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setLeftOpsTab('perhatian')}
                className={`px-2.5 py-1 rounded-sm border font-mono text-[10px] font-black uppercase transition-colors cursor-pointer ${
                  leftOpsTab === 'perhatian'
                    ? 'nb-panel-pill-active bg-white text-black border-white'
                    : 'bg-zinc-900 text-white border-white/25 hover:border-[#FFE135]'
                }`}
              >
                PERHATIAN ({urgentList.length})
              </button>
              <button
                type="button"
                onClick={() => setLeftOpsTab('ekg')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-sm border font-mono text-[10px] font-black uppercase transition-colors cursor-pointer ${
                  leftOpsTab === 'ekg'
                    ? 'nb-panel-pill-active bg-white text-black border-white'
                    : 'bg-zinc-900 text-white border-white/25 hover:border-[#FFE135]'
                }`}
              >
                <HeartPulse className="h-3 w-3" />
                <span>EKG LIVE</span>
              </button>
            </div>
          </div>

          <div className="p-4 sm:p-5 flex-1 flex flex-col">
            {leftOpsTab === 'ekg' ? (
              <div className="flex-1 flex flex-col justify-center">
                <EkgMonitor bpm={75} />
              </div>
            ) : urgentList.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center py-8 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-sm border-2 border-black bg-[#4DEEEA] text-black shadow-[3px_3px_0_#000] mb-3">
                  <CheckCircle2 className="h-6 w-6 text-black" />
                </div>
                <p className={`text-sm font-black uppercase ${isLight ? 'text-black' : 'text-white'}`}>
                  Semua Alat Berfungsi Optimal
                </p>
                <p className="font-mono text-xs text-zinc-600 dark:text-zinc-400 mt-1">
                  Tidak ada alkes yang membutuhkan penarikan mendesak saat ini.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {urgentList.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between gap-3 rounded-sm border-2 p-2.5 ${
                      isLight ? 'border-black bg-[#FBFBF8]' : 'border-white/25 bg-zinc-900'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className={`text-sm font-black truncate ${isLight ? 'text-black' : 'text-white'}`}>
                        {item.namaAlat}
                      </p>
                      <p className="text-xs text-zinc-600 dark:text-zinc-300 truncate mt-0.5">
                        <span
                          className={`inventaris-room-badge keep-white inline-flex items-center rounded-sm border px-1.5 py-0.5 text-[10px] font-black uppercase text-white ${getRoomColorPreset(item.ruangan, ruanganList).badgeClass}`}
                        >
                          {item.ruangan}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono">{item.serialNumber}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-bold text-rose-600 dark:text-[#FF5CA8]">{item.kondisi}</span>
                      </p>
                    </div>

                    {item.keterangan === 'Penarikan Alat' ? (
                      <button
                        type="button"
                        onClick={() => handleBapTrigger(item)}
                        className="shrink-0 rounded-sm border-2 border-black bg-[#FF5CA8] px-3 py-1.5 font-mono text-[11px] font-black uppercase text-black shadow-[2px_2px_0_#000] hover:bg-pink-400 cursor-pointer"
                      >
                        BUAT BAP
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleNav('inventaris')}
                        className={`shrink-0 rounded-sm border-2 px-3 py-1.5 font-mono text-[11px] font-black uppercase transition-colors cursor-pointer ${
                          isLight
                            ? 'border-black bg-white text-black shadow-[2px_2px_0_#000] hover:bg-[#FFE135]'
                            : 'border-white/30 bg-zinc-800 text-white hover:border-[#FFE135]'
                        }`}
                      >
                        DETAIL
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right 6 cols: Distribusi Kondisi Progress Bars / Thread Diskusi (Matches Traffic Sources Rows) */}
        <div id="dashboard-comment-threads" className="lg:col-span-6 v32-glass-card overflow-hidden flex flex-col">
          <div className="nb-panel-header px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="h-3 w-3 shrink-0 bg-[#FFE135] inline-block" aria-hidden="true" />
              <h2 className="font-mono text-xs sm:text-sm font-black uppercase tracking-wider truncate">
                {rightOpsTab === 'kondisi' ? 'DISTRIBUSI KONDISI ALAT' : 'THREAD KOMUNIKASI'}
              </h2>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setRightOpsTab('kondisi')}
                className={`px-2.5 py-1 rounded-sm border font-mono text-[10px] font-black uppercase transition-colors cursor-pointer ${
                  rightOpsTab === 'kondisi'
                    ? 'nb-panel-pill-active bg-white text-black border-white'
                    : 'bg-zinc-900 text-white border-white/25 hover:border-[#FFE135]'
                }`}
              >
                KONDISI
              </button>
              <button
                type="button"
                onClick={() => setRightOpsTab('thread')}
                className={`px-2.5 py-1 rounded-sm border font-mono text-[10px] font-black uppercase transition-colors cursor-pointer ${
                  rightOpsTab === 'thread'
                    ? 'nb-panel-pill-active bg-white text-black border-white'
                    : 'bg-zinc-900 text-white border-white/25 hover:border-[#FFE135]'
                }`}
              >
                DISKUSI ({reportsWithComments.length})
              </button>
            </div>
          </div>

          <div className="p-4 sm:p-5 flex-1 flex flex-col">
            {rightOpsTab === 'kondisi' ? (
              <div className="space-y-3 flex-1 flex flex-col justify-center">
                {kondisiProgressItems.map((row) => {
                  const pct = totalAlkes > 0 ? Math.round((row.count / totalAlkes) * 100) : 0;
                  return (
                    <div
                      key={row.label}
                      className={`rounded-sm border-2 p-2.5 space-y-1.5 ${
                        isLight ? 'border-black bg-[#FBFBF8]' : 'border-white/25 bg-zinc-900'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className={`flex items-center gap-2 font-mono font-extrabold uppercase text-[11px] ${isLight ? 'text-black' : 'text-white'}`}>
                          <span className={`h-3.5 w-3.5 shrink-0 border-2 border-black ${row.swatch}`} />
                          {row.label}
                        </span>
                        <span className={`font-mono font-black tabular-nums ${isLight ? 'text-black' : 'text-[#FFE135]'}`}>
                          {row.count} UNIT ({pct}%)
                        </span>
                      </div>
                      <div className={`h-2.5 w-full overflow-hidden border border-black ${isLight ? 'bg-white' : 'bg-zinc-800'}`}>
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                          className="h-full"
                          style={{ backgroundColor: row.colorHex }}
                        />
                      </div>
                    </div>
                  );
                })}

                <div className={`pt-2 flex items-center justify-between text-xs border-t-2 ${isLight ? 'border-black' : 'border-white/20'}`}>
                  <span className="font-mono text-[11px] font-bold text-zinc-600 dark:text-zinc-300">
                    TOTAL {totalRuanganCount} RUANGAN TERDAFTAR
                  </span>
                  <button
                    type="button"
                    onClick={() => handleNav('inventaris')}
                    className="font-mono text-xs font-black uppercase text-black dark:text-[#FFE135] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <span>BUKA INVENTARIS</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ) : reportsWithComments.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center py-8 text-center">
                <MessageSquare className="h-9 w-9 text-zinc-500 mb-2" />
                <p className={`text-sm font-black uppercase ${isLight ? 'text-black' : 'text-white'}`}>
                  Belum Ada Percakapan Thread Aktif
                </p>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5 max-w-sm">
                  Buka menu Form Perbaikan untuk memulai diskusi penanganan kerusakan alat.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {reportsWithComments.slice(0, 4).map((item) => {
                  const lastComment = item.comments?.[item.comments.length - 1];
                  return (
                    <div
                      key={item.id}
                      onClick={() => {
                        if (onOpenPerbaikanThread) onOpenPerbaikanThread(item);
                        else handleNav('perbaikan');
                      }}
                      className={`rounded-sm border-2 p-2.5 cursor-pointer group flex items-center justify-between gap-3 transition-colors ${
                        isLight
                          ? 'border-black bg-[#FBFBF8] hover:bg-[#FFE135]'
                          : 'border-white/25 bg-zinc-900 hover:border-[#FFE135]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-mono font-black text-black dark:text-[#FFE135]">{item.nomorSpk}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={`inventaris-room-badge keep-white inline-flex items-center rounded-sm border px-1.5 py-0.5 text-[10px] font-black uppercase text-white ${getRoomColorPreset(item.ruangan, ruanganList).badgeClass}`}
                          >
                            {item.ruangan}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-[11px] font-bold tabular-nums">{item.comments?.length || 0} pesan</span>
                        </div>
                        <p className={`text-sm font-black truncate ${isLight ? 'text-black' : 'text-white'}`}>
                          {item.namaAlat}
                        </p>
                        {lastComment && (
                          <p className="text-xs text-zinc-600 dark:text-zinc-300 truncate mt-0.5">
                            <span className="font-bold">{lastComment.senderName}:</span> &ldquo;{lastComment.message}&rdquo;
                          </p>
                        )}
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-black dark:text-white" />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Row 3.5: Permintaan Barang Mendesak Summary & Quick Access */}
      <div id="section-dashboard-permintaan-barang" className="v32-glass-card overflow-hidden">
        <div className="nb-panel-header px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="h-3 w-3 shrink-0 bg-[#A78BFA] inline-block" aria-hidden="true" />
            <div className="min-w-0">
              <h2 className="font-mono text-xs sm:text-sm font-black uppercase tracking-wider truncate">
                PERMINTAAN BARANG / ALKES / OBAT (MENDESAK)
              </h2>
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
              className="nb-btn-yellow flex items-center gap-1.5 px-3 py-1.5 font-mono text-[11px] uppercase whitespace-nowrap cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 text-black" />
              <span>BUAT PERMINTAAN</span>
            </button>

            <button
              id="btn-dashboard-lihat-permintaan"
              type="button"
              onClick={() => handleNav('permintaanBarang')}
              className="flex items-center gap-1 rounded-sm border border-white/30 bg-zinc-900 px-3 py-1.5 font-mono text-[11px] font-bold uppercase text-white hover:border-[#FFE135] transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>BUKA MENU</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
        <div className="p-4 sm:p-5">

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
      </div>

      {/* Row 4 (Admin & Teknisi): Laporan Kinerja Bulanan IPSRS */}
      {isAdminOrTeknisi && (
        <div id="section-laporan-bulanan" className="v32-glass-card overflow-hidden">
          {/* Solid Black Panel Header */}
          <div className="nb-panel-header px-4 sm:px-5 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="h-3 w-3 shrink-0 bg-[#FFE135] inline-block" aria-hidden="true" />
              <h2 className="font-mono text-xs sm:text-sm font-black uppercase tracking-wider truncate">
                LAPORAN KINERJA BULANAN IPSRS / {namaBulanLabel.toUpperCase()}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center rounded-sm border border-white/40 bg-zinc-900 p-0.5 text-white">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  className="rounded-sm px-2.5 py-1 text-xs font-bold text-white hover:bg-[#FFE135] hover:text-black cursor-pointer"
                  title="Bulan Sebelumnya"
                >
                  ◀
                </button>
                <select
                  value={selMonth}
                  onChange={(e) => setSelectedMonth(`${selYear}-${e.target.value}`)}
                  className="bg-white text-black rounded-sm py-1 px-2 text-xs font-bold focus:outline-none cursor-pointer mx-0.5"
                >
                  {NAMA_BULAN.map((b) => (
                    <option key={b.value} value={b.value} className="bg-white text-black">
                      {b.label}
                    </option>
                  ))}
                </select>
                <select
                  value={selYear}
                  onChange={(e) => setSelectedMonth(`${e.target.value}-${selMonth}`)}
                  className="bg-white text-black rounded-sm py-1 px-2 text-xs font-bold focus:outline-none cursor-pointer mx-0.5"
                >
                  {availableYears.map((y) => (
                    <option key={y} value={y} className="bg-white text-black">
                      {y}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  className="rounded-sm px-2.5 py-1 text-xs font-bold text-white hover:bg-[#FFE135] hover:text-black cursor-pointer"
                  title="Bulan Berikutnya"
                >
                  ▶
                </button>
              </div>

              <button
                type="button"
                onClick={handleJumpToCurrentMonth}
                className={`rounded-sm border px-2.5 py-1.5 font-mono text-[11px] font-black uppercase transition-all cursor-pointer ${
                  isCurrentMonthSelected
                    ? 'nb-panel-pill-active bg-white text-black border-white'
                    : 'bg-zinc-900 text-white border-white/30 hover:border-[#FFE135]'
                }`}
              >
                BULAN INI
              </button>

              <button
                type="button"
                id="btn-print-laporan-bulanan"
                onClick={handlePrintMonthlyPdf}
                className="nb-btn-yellow flex items-center gap-1.5 px-3 py-1.5 font-mono text-[11px] uppercase cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5 text-black" />
                <span>CETAK PDF</span>
              </button>

              <button
                type="button"
                id="btn-export-csv-bulanan"
                onClick={handleExportMonthlyCsv}
                className="flex items-center gap-1.5 rounded-sm border border-[#4DEEEA] bg-[#4DEEEA] px-3 py-1.5 font-mono text-[11px] font-black uppercase text-black hover:bg-cyan-300 transition-all cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-black" />
                <span className="text-black">EXPORT CSV</span>
              </button>
            </div>
          </div>

          <div className="p-4 sm:p-5">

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
        </div>
      )}
    </div>
  );
};
