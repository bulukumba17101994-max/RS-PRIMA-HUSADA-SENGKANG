import React, { useState, useMemo, useEffect } from 'react';
import {
  ClipboardList,
  Plus,
  Search,
  Filter,
  Edit2,
  Trash2,
  Printer,
  Download,
  Eye,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Building2,
  FileSpreadsheet,
  X,
  PlusCircle,
  MinusCircle,
  Package,
  ShieldCheck,
  FileText,
  Sparkles,
  PenTool,
  ZoomIn,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  AlkesItem,
  DAFTAR_RUANGAN,
  DAFTAR_STATUS_PERMINTAAN,
  PermintaanBarangDetailItem,
  PermintaanBarangItem,
  RuanganType,
  StatusPermintaanBarangType,
  Teknisi,
  URGENSI_PERMINTAAN_OPTIONS,
  UrgensiPermintaanType,
} from '../types';
import {
  generatePermintaanBarangPdf,
  generatePermintaanBarangListPdf,
} from '../utils/pdfGenerator';
import { exportToCsv } from '../utils/syncEngine';
import {
  applySignaturesToPermintaan,
  getBase64SignatureStats,
  PermintaanSignatureRole,
  saveDigitalSignatureToPermintaan,
} from '../utils/signatureStorage';
import { AlkesPickerModal } from './AlkesPickerModal';
import { SignaturePad } from './SignaturePad';
import { useRoomColors } from '../utils/roomColors';

interface PermintaanBarangViewProps {
  permintaanBarang: PermintaanBarangItem[];
  inventaris: AlkesItem[];
  currentTeknisi: Teknisi;
  ruanganList?: string[];
  onOpenRuanganModal?: () => void;
  onSavePermintaan: (item: PermintaanBarangItem, isEdit: boolean) => void;
  onDeletePermintaan: (id: string) => void;
  onUpdateStatus?: (
    id: string,
    status: StatusPermintaanBarangType,
    catatan?: string
  ) => void;
  isModalOpen: boolean;
  setIsModalOpen: (open: boolean) => void;
  theme?: 'light' | 'dark';
}

const SATUAN_PRESETS = [
  'Unit',
  'Pcs',
  'Box',
  'Set',
  'Botol',
  'Pack',
  'Roll',
  'Buah',
  'Kit',
  'Ampul',
  'Tube',
  'Lembar',
];

const createEmptyDetailRow = (): PermintaanBarangDetailItem => ({
  id: `ROW-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  namaBarang: '',
  spesifikasiMerk: '',
  jumlah: 1,
  satuan: 'Unit',
  urgensi: '1',
});

export const PermintaanBarangView: React.FC<PermintaanBarangViewProps> = ({
  permintaanBarang = [],
  inventaris = [],
  currentTeknisi,
  ruanganList = [],
  onOpenRuanganModal,
  onSavePermintaan,
  onDeletePermintaan,
  onUpdateStatus,
  isModalOpen,
  setIsModalOpen,
  theme,
}) => {
  const isLight =
    theme === 'light' ||
    (typeof document !== 'undefined' && document.documentElement.classList.contains('light'));

  const activeRuanganList = ruanganList.length > 0 ? ruanganList : DAFTAR_RUANGAN;
  const { getPreset: getRoomColorPreset } = useRoomColors();

  const isAdminOrTeknisi =
    currentTeknisi.role === 'admin' ||
    (currentTeknisi.role as string) === 'teknisi' ||
    currentTeknisi.username !== 'user';

  // Filters & search
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRuangan, setFilterRuangan] = useState('SEMUA');
  const [filterUrgensi, setFilterUrgensi] = useState<'SEMUA' | UrgensiPermintaanType>('SEMUA');
  const [filterStatus, setFilterStatus] = useState('SEMUA');

  // Modals & action states
  const [editingItem, setEditingItem] = useState<PermintaanBarangItem | null>(null);
  const [previewItem, setPreviewItem] = useState<PermintaanBarangItem | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string>('');

  // Dedicated TTD Digital modal & Detail Signature Preview states
  const [ttdDraft, setTtdDraft] = useState<PermintaanBarangItem | null>(null);
  const [ttdSaveNotice, setTtdSaveNotice] = useState<string>('');
  const [showSignaturePreviewPanel, setShowSignaturePreviewPanel] = useState<boolean>(true);
  const [zoomedSignatureRole, setZoomedSignatureRole] = useState<PermintaanSignatureRole | null>(
    null
  );

  // Alkes Picker state mapped to a specific detail row index
  const [pickerRowIndex, setPickerRowIndex] = useState<number | null>(null);

  // Quick status note in preview modal
  const [previewStatusNote, setPreviewStatusNote] = useState('');

  // Form State
  const [formState, setFormState] = useState<{
    id: string;
    nomorDokumen: string;
    unitPengusul: RuanganType;
    tanggalUsulan: string;
    items: PermintaanBarangDetailItem[];
    justifikasiUnit: string;
    namaPengusul: string;
    nipPengusul: string;
    namaKepalaBidang: string;
    nipKepalaBidang: string;
    namaVerifikasiStok: string;
    nipVerifikasiStok: string;
    ttdPengusul: string;
    ttdKepalaBidang: string;
    ttdVerifikasiStok: string;
    statusPermintaan: StatusPermintaanBarangType;
    catatanVerifikasi: string;
  }>({
    id: '',
    nomorDokumen: '',
    unitPengusul: activeRuanganList[0] || 'IGD',
    tanggalUsulan: new Date().toISOString().slice(0, 10),
    items: [createEmptyDetailRow()],
    justifikasiUnit: '',
    namaPengusul: '',
    nipPengusul: '',
    namaKepalaBidang: '',
    nipKepalaBidang: '',
    namaVerifikasiStok: '',
    nipVerifikasiStok: '',
    ttdPengusul: '',
    ttdKepalaBidang: '',
    ttdVerifikasiStok: '',
    statusPermintaan: 'Menunggu Verifikasi',
    catatanVerifikasi: '',
  });

  // Reset form helper when opening fresh create modal via parent trigger
  const initNewForm = () => {
    setEditingItem(null);
    setFormError('');
    setFormState({
      id: `FPB-${Date.now().toString().slice(-6)}`,
      nomorDokumen: '',
      unitPengusul: activeRuanganList[0] || 'IGD',
      tanggalUsulan: new Date().toISOString().slice(0, 10),
      items: [createEmptyDetailRow()],
      justifikasiUnit: '',
      namaPengusul:
        currentTeknisi.role === 'user'
          ? ''
          : `${currentTeknisi.namaLengkap}${currentTeknisi.gelar ? `, ${currentTeknisi.gelar}` : ''}`,
      nipPengusul: '',
      namaKepalaBidang: '',
      nipKepalaBidang: '',
      namaVerifikasiStok: '',
      nipVerifikasiStok: '',
      ttdPengusul: '',
      ttdKepalaBidang: '',
      ttdVerifikasiStok: '',
      statusPermintaan: 'Menunggu Verifikasi',
      catatanVerifikasi: '',
    });
  };

  useEffect(() => {
    if (isModalOpen && !editingItem && !formState.id) {
      initNewForm();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isModalOpen]);

  const handleOpenAddModal = () => {
    initNewForm();
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (item: PermintaanBarangItem) => {
    setEditingItem(item);
    setFormError('');
    setFormState({
      id: item.id,
      nomorDokumen: item.nomorDokumen || '',
      unitPengusul: item.unitPengusul || activeRuanganList[0] || 'IGD',
      tanggalUsulan: item.tanggalUsulan || new Date().toISOString().slice(0, 10),
      items:
        item.items && item.items.length > 0
          ? item.items.map((row) => ({ ...row }))
          : [createEmptyDetailRow()],
      justifikasiUnit: item.justifikasiUnit || '',
      namaPengusul: item.namaPengusul || '',
      nipPengusul: item.nipPengusul || '',
      namaKepalaBidang: item.namaKepalaBidang || '',
      nipKepalaBidang: item.nipKepalaBidang || '',
      namaVerifikasiStok: item.namaVerifikasiStok || '',
      nipVerifikasiStok: item.nipVerifikasiStok || '',
      ttdPengusul: item.ttdPengusul || '',
      ttdKepalaBidang: item.ttdKepalaBidang || '',
      ttdVerifikasiStok: item.ttdVerifikasiStok || '',
      statusPermintaan: item.statusPermintaan || 'Menunggu Verifikasi',
      catatanVerifikasi: item.catatanVerifikasi || '',
    });
    setIsModalOpen(true);
  };

  const getTtdCount = (item?: PermintaanBarangItem | null) => {
    if (!item) return 0;
    return [item.ttdPengusul, item.ttdKepalaBidang, item.ttdVerifikasiStok].filter(Boolean).length;
  };

  /**
   * Menyimpan tanda tangan digital (base64 string) untuk satu pihak ke dalam objek PermintaanBarangItem.
   */
  const handleSaveSignatureBase64 = (
    item: PermintaanBarangItem,
    role: PermintaanSignatureRole,
    base64Signature: string,
    signerInfo?: { nama?: string; nip?: string }
  ) => {
    const updatedItem = saveDigitalSignatureToPermintaan(item, role, base64Signature, signerInfo);
    onSavePermintaan(updatedItem, true);
    if (previewItem && previewItem.id === updatedItem.id) {
      setPreviewItem(updatedItem);
    }
    if (ttdDraft && ttdDraft.id === updatedItem.id) {
      setTtdDraft(updatedItem);
    }
    return updatedItem;
  };

  const handleOpenTtdModal = (item?: PermintaanBarangItem) => {
    const target = item || filteredList[0] || permintaanBarang[0];
    if (!target) {
      handleOpenAddModal();
      return;
    }
    setTtdSaveNotice('');
    setTtdDraft({ ...target });
  };

  const handleSaveTtdModal = (openPreviewAfter = false) => {
    if (!ttdDraft) return;
    const updatedItem = applySignaturesToPermintaan(ttdDraft, {
      namaPengusul: ttdDraft.namaPengusul,
      nipPengusul: ttdDraft.nipPengusul,
      namaKepalaBidang: ttdDraft.namaKepalaBidang,
      nipKepalaBidang: ttdDraft.nipKepalaBidang,
      namaVerifikasiStok: ttdDraft.namaVerifikasiStok,
      nipVerifikasiStok: ttdDraft.nipVerifikasiStok,
      ttdPengusul: ttdDraft.ttdPengusul,
      ttdKepalaBidang: ttdDraft.ttdKepalaBidang,
      ttdVerifikasiStok: ttdDraft.ttdVerifikasiStok,
    });
    onSavePermintaan(updatedItem, true);
    if (previewItem && previewItem.id === updatedItem.id) {
      setPreviewItem(updatedItem);
    }
    if (openPreviewAfter) {
      setTtdDraft(null);
      setPreviewItem(updatedItem);
    } else {
      setTtdSaveNotice('Tanda tangan digital (base64) berhasil disimpan ke dokumen & disinkronkan.');
      setTimeout(() => {
        setTtdSaveNotice('');
        setTtdDraft(null);
      }, 900);
    }
  };

  // Keep preview item in sync with latest state
  const activePreviewItem = useMemo(() => {
    if (!previewItem) return null;
    return permintaanBarang.find((p) => p.id === previewItem.id) || previewItem;
  }, [previewItem, permintaanBarang]);

  useEffect(() => {
    if (activePreviewItem) {
      setPreviewStatusNote(activePreviewItem.catatanVerifikasi || '');
    }
  }, [activePreviewItem?.id]);

  // Row manipulation handlers
  const handleAddItemRow = () => {
    setFormState((prev) => ({
      ...prev,
      items: [...prev.items, createEmptyDetailRow()],
    }));
  };

  const handleRemoveItemRow = (idx: number) => {
    setFormState((prev) => {
      if (prev.items.length <= 1) return prev;
      return {
        ...prev,
        items: prev.items.filter((_, i) => i !== idx),
      };
    });
  };

  const handleUpdateItemRow = (
    idx: number,
    field: keyof PermintaanBarangDetailItem,
    value: string | number
  ) => {
    setFormState((prev) => ({
      ...prev,
      items: prev.items.map((row, i) => (i === idx ? { ...row, [field]: value } : row)),
    }));
  };

  const handleSelectAlkesForRow = (alkesId: string) => {
    if (pickerRowIndex === null) return;
    const alkes = inventaris.find((a) => a.id === alkesId);
    if (!alkes) return;
    const spec = [alkes.merk, alkes.modelType].filter(Boolean).join(' / ');
    setFormState((prev) => ({
      ...prev,
      unitPengusul: alkes.ruangan || prev.unitPengusul,
      items: prev.items.map((row, i) =>
        i === pickerRowIndex
          ? {
              ...row,
              namaBarang: alkes.namaAlat,
              spesifikasiMerk: spec || '-',
            }
          : row
      ),
    }));
    setPickerRowIndex(null);
  };

  // Submit Create/Edit Form
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const validItems = formState.items.filter((row) => row.namaBarang.trim() !== '');
    if (validItems.length === 0) {
      setFormError('Minimal harus mengisi 1 baris Nama Barang / Alkes / BMHP / Obat.');
      return;
    }

    if (!formState.unitPengusul.trim()) {
      setFormError('Unit Pengusul (Ruangan/Instalasi) wajib dipilih.');
      return;
    }

    if (!formState.justifikasiUnit.trim()) {
      setFormError('II. Justifikasi Unit (Alasan Mendesak) wajib diisi.');
      return;
    }

    const nowIso = new Date().toISOString();
    const baseItem: PermintaanBarangItem = {
      id: formState.id || `FPB-${Date.now().toString().slice(-6)}`,
      nomorDokumen: formState.nomorDokumen.trim(),
      unitPengusul: formState.unitPengusul,
      tanggalUsulan: formState.tanggalUsulan || new Date().toISOString().slice(0, 10),
      items: validItems.map((row) => ({
        ...row,
        namaBarang: row.namaBarang.trim(),
        spesifikasiMerk: row.spesifikasiMerk.trim() || '-',
        jumlah: Math.max(1, Number(row.jumlah) || 1),
        satuan: row.satuan.trim() || 'Unit',
        urgensi: row.urgensi || '1',
      })),
      justifikasiUnit: formState.justifikasiUnit.trim(),
      namaPengusul: formState.namaPengusul.trim(),
      nipPengusul: formState.nipPengusul.trim(),
      namaKepalaBidang: formState.namaKepalaBidang.trim(),
      nipKepalaBidang: formState.nipKepalaBidang.trim(),
      namaVerifikasiStok: formState.namaVerifikasiStok.trim(),
      nipVerifikasiStok: formState.nipVerifikasiStok.trim(),
      statusPermintaan: formState.statusPermintaan || 'Menunggu Verifikasi',
      catatanVerifikasi: formState.catatanVerifikasi.trim(),
      createdBy: editingItem?.createdBy || currentTeknisi.namaLengkap,
      createdAt: editingItem?.createdAt || nowIso,
      updatedAt: nowIso,
    };

    const payload = applySignaturesToPermintaan(baseItem, {
      ttdPengusul: formState.ttdPengusul,
      ttdKepalaBidang: formState.ttdKepalaBidang,
      ttdVerifikasiStok: formState.ttdVerifikasiStok,
    });

    onSavePermintaan(payload, Boolean(editingItem));
    setIsModalOpen(false);
    setEditingItem(null);
  };

  // Filtered Data
  const filteredList = useMemo(() => {
    return permintaanBarang.filter((req) => {
      if (filterRuangan !== 'SEMUA' && req.unitPengusul !== filterRuangan) return false;
      if (filterStatus !== 'SEMUA' && req.statusPermintaan !== filterStatus) return false;
      if (filterUrgensi !== 'SEMUA') {
        const hasUrgensi = (req.items || []).some((it) => it.urgensi === filterUrgensi);
        if (!hasUrgensi) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchHeader =
          (req.nomorDokumen || '').toLowerCase().includes(q) ||
          (req.unitPengusul || '').toLowerCase().includes(q) ||
          (req.justifikasiUnit || '').toLowerCase().includes(q) ||
          (req.namaPengusul || '').toLowerCase().includes(q);
        const matchItems = (req.items || []).some(
          (it) =>
            (it.namaBarang || '').toLowerCase().includes(q) ||
            (it.spesifikasiMerk || '').toLowerCase().includes(q)
        );
        if (!matchHeader && !matchItems) return false;
      }
      return true;
    });
  }, [permintaanBarang, filterRuangan, filterStatus, filterUrgensi, searchQuery]);

  // Summary Metrics
  const stats = useMemo(() => {
    const total = permintaanBarang.length;
    const lifeSaving = permintaanBarang.filter((req) =>
      (req.items || []).some((it) => it.urgensi === '1')
    ).length;
    const menunggu = permintaanBarang.filter(
      (req) => req.statusPermintaan === 'Menunggu Verifikasi'
    ).length;
    const selesai = permintaanBarang.filter(
      (req) => req.statusPermintaan === 'Terpenuhi / Selesai'
    ).length;
    return { total, lifeSaving, menunggu, selesai };
  }, [permintaanBarang]);

  // CSV Export Handler
  const handleExportCsv = () => {
    exportToCsv('permintaanBarang', filteredList);
  };

  const getUrgencyBadge = (code: UrgensiPermintaanType) => {
    if (code === '1') {
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-red-500/40 bg-red-950/60 px-2 py-0.5 text-[10px] font-bold text-red-300">
          (1) Life Saving
        </span>
      );
    }
    if (code === '2') {
      return (
        <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-950/60 px-2 py-0.5 text-[10px] font-bold text-amber-300">
          (2) Stok Kosong
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-orange-500/40 bg-orange-950/60 px-2 py-0.5 text-[10px] font-bold text-orange-300">
        (3) Operasional
      </span>
    );
  };

  const getStatusBadge = (status: StatusPermintaanBarangType) => {
    switch (status) {
      case 'Terpenuhi / Selesai':
        return (
          <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-950/60 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
            <CheckCircle2 className="h-3 w-3" />
            {status}
          </span>
        );
      case 'Disetujui Kepala Bidang':
      case 'Diproses Pengadaan':
        return (
          <span className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/40 bg-cyan-950/60 px-2.5 py-1 text-[11px] font-bold text-cyan-300">
            <ShieldCheck className="h-3 w-3" />
            {status}
          </span>
        );
      case 'Diverifikasi Stok':
        return (
          <span className="inline-flex items-center gap-1 rounded-lg border border-blue-500/40 bg-blue-950/60 px-2.5 py-1 text-[11px] font-bold text-blue-300">
            <Package className="h-3 w-3" />
            {status}
          </span>
        );
      case 'Ditolak / Ditunda':
        return (
          <span className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 bg-red-950/60 px-2.5 py-1 text-[11px] font-bold text-red-300">
            <AlertTriangle className="h-3 w-3" />
            {status}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-950/60 px-2.5 py-1 text-[11px] font-bold text-amber-300">
            <Clock className="h-3 w-3" />
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Strip */}
      <div className="v32-glass-card rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-orange-600 to-amber-600 text-white shadow-lg shadow-orange-950/40">
              <ClipboardList className="h-5 w-5" />
            </div>
            <div>
              <h2
                className={`text-base sm:text-lg font-extrabold tracking-tight ${
                  isLight ? 'text-slate-900' : 'text-white'
                }`}
              >
                Formulir Permintaan Kebutuhan Barang / Alkes / Obat (Mendesak)
              </h2>
              <p className={`text-xs mt-0.5 ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>
                Usulan kebutuhan mendesak ruangan/instalasi RS PRIMA HUSADA SENGKANG · Sinkronisasi real-time & cetak format resmi A4
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isAdminOrTeknisi && onOpenRuanganModal && (
              <button
                id="btn-permintaan-kelola-ruangan"
                type="button"
                onClick={onOpenRuanganModal}
                className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isLight
                    ? 'border-slate-200 bg-slate-100 text-slate-800 hover:bg-slate-200'
                    : 'border-white/10 bg-white/[0.05] text-zinc-200 hover:bg-white/[0.1]'
                }`}
              >
                <Building2 className="h-3.5 w-3.5 text-amber-500" />
                <span>Kelola Ruangan</span>
              </button>
            )}

            <button
              id="btn-permintaan-export-csv"
              type="button"
              onClick={handleExportCsv}
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isLight
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                  : 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
              }`}
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>

            <button
              id="btn-permintaan-rekap-pdf"
              type="button"
              onClick={() => generatePermintaanBarangListPdf(filteredList)}
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isLight
                  ? 'border-slate-200 bg-slate-100 text-slate-800 hover:bg-slate-200'
                  : 'border-white/10 bg-white/[0.05] text-zinc-200 hover:bg-white/[0.1]'
              }`}
            >
              <Printer className="h-3.5 w-3.5 text-orange-500" />
              <span>Cetak Rekap PDF</span>
            </button>

            <button
              id="btn-permintaan-ttd-digital"
              type="button"
              onClick={() => handleOpenTtdModal()}
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isLight
                  ? 'border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100'
                  : 'border-blue-500/30 bg-blue-500/15 text-blue-300 hover:bg-blue-500/25'
              }`}
            >
              <PenTool className="h-3.5 w-3.5" />
              <span>TTD Digital</span>
            </button>

            <button
              id="btn-buat-permintaan-barang"
              type="button"
              onClick={handleOpenAddModal}
              className="v32-accent-btn keep-white flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-orange-950/40 hover:from-orange-500 hover:to-amber-500 transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Buat Permintaan Barang</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4 Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="v32-glass-card rounded-2xl p-4">
          <p className={`text-xs font-semibold ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>
            Total Usulan Masuk
          </p>
          <p className="mt-1.5 font-mono text-2xl font-extrabold tabular-nums">
            {stats.total}
          </p>
          <p className={`mt-1 text-[11px] ${isLight ? 'text-slate-500' : 'text-zinc-500'}`}>
            Dokumen permintaan barang
          </p>
        </div>

        <div className="v32-glass-card rounded-2xl p-4">
          <p className={`text-xs font-semibold ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>
            Urgensi (1) Life Saving
          </p>
          <p className="mt-1.5 font-mono text-2xl font-extrabold text-red-500 tabular-nums">
            {stats.lifeSaving}
          </p>
          <p className={`mt-1 text-[11px] ${isLight ? 'text-slate-500' : 'text-zinc-500'}`}>
            Prioritas sangat segera
          </p>
        </div>

        <div className="v32-glass-card rounded-2xl p-4">
          <p className={`text-xs font-semibold ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>
            Menunggu Verifikasi
          </p>
          <p className="mt-1.5 font-mono text-2xl font-extrabold text-amber-500 tabular-nums">
            {stats.menunggu}
          </p>
          <p className={`mt-1 text-[11px] ${isLight ? 'text-slate-500' : 'text-zinc-500'}`}>
            Belum diverifikasi aset/bidang
          </p>
        </div>

        <div className="v32-glass-card rounded-2xl p-4">
          <p className={`text-xs font-semibold ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>
            Terpenuhi / Selesai
          </p>
          <p className="mt-1.5 font-mono text-2xl font-extrabold text-emerald-500 tabular-nums">
            {stats.selesai}
          </p>
          <p className={`mt-1 text-[11px] ${isLight ? 'text-slate-500' : 'text-zinc-500'}`}>
            Sudah diterima unit pengusul
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="v32-glass-card rounded-2xl p-3.5">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <div className="md:col-span-5 relative">
            <Search
              className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 ${
                isLight ? 'text-slate-400' : 'text-zinc-400'
              }`}
            />
            <input
              id="input-search-permintaan"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nomor dokumen, barang/alkes/obat, merk, ruangan..."
              className={`w-full rounded-xl border py-2 pl-9 pr-3 text-xs focus:outline-none ${
                isLight
                  ? 'border-slate-200 bg-white text-slate-900 placeholder-slate-400 focus:border-orange-500'
                  : 'border-white/10 bg-black/30 text-white placeholder-zinc-500 focus:border-orange-500'
              }`}
            />
          </div>

          <div className="md:col-span-3">
            <select
              id="select-filter-ruangan-permintaan"
              value={filterRuangan}
              onChange={(e) => setFilterRuangan(e.target.value)}
              className={`w-full rounded-xl border px-3 py-2 text-xs focus:outline-none ${
                isLight
                  ? 'border-slate-200 bg-white text-slate-900'
                  : 'border-white/10 bg-zinc-900 text-white'
              }`}
            >
              <option value="SEMUA">Semua Ruangan / Instalasi</option>
              {activeRuanganList.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              id="select-filter-urgensi-permintaan"
              value={filterUrgensi}
              onChange={(e) =>
                setFilterUrgensi(e.target.value as 'SEMUA' | UrgensiPermintaanType)
              }
              className={`w-full rounded-xl border px-3 py-2 text-xs focus:outline-none ${
                isLight
                  ? 'border-slate-200 bg-white text-slate-900'
                  : 'border-white/10 bg-zinc-900 text-white'
              }`}
            >
              <option value="SEMUA">Semua Urgensi</option>
              <option value="1">(1) Sangat Segera / Life Saving</option>
              <option value="2">(2) Stok Kosong / Hampir Habis</option>
              <option value="3">(3) Operasional Terganggu</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              id="select-filter-status-permintaan"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className={`w-full rounded-xl border px-3 py-2 text-xs focus:outline-none ${
                isLight
                  ? 'border-slate-200 bg-white text-slate-900'
                  : 'border-white/10 bg-zinc-900 text-white'
              }`}
            >
              <option value="SEMUA">Semua Status</option>
              {DAFTAR_STATUS_PERMINTAAN.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main List */}
      <div className="v32-glass-card rounded-2xl overflow-hidden">
        {filteredList.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500/15 text-orange-500 border border-orange-500/25">
              <ClipboardList className="h-6 w-6" />
            </div>
            <h3 className={`text-sm font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>
              {permintaanBarang.length === 0
                ? 'Belum Ada Formulir Permintaan Barang'
                : 'Tidak Ada Data Sesuai Filter'}
            </h3>
            <p className={`mt-1 text-xs max-w-md mx-auto ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>
              {permintaanBarang.length === 0
                ? 'Klik tombol "Buat Permintaan Barang" untuk membuat formulir permintaan kebutuhan barang/alkes/BMHP/obat mendesak sesuai format resmi RS PRIMA HUSADA SENGKANG.'
                : 'Coba ubah kata kunci pencarian atau pilih filter ruangan/urgensi lainnya.'}
            </p>
            {permintaanBarang.length === 0 && (
              <button
                type="button"
                onClick={handleOpenAddModal}
                className="v32-accent-btn keep-white mt-4 inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 px-4 py-2 text-xs font-bold text-white shadow-md cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Buat Permintaan Sekarang</span>
              </button>
            )}
          </div>
        ) : (
          <div id="list-permintaan-barang" className="p-3 sm:p-4 space-y-3.5">
            {filteredList.map((req, index) => {
              const items = req.items || [];
              const urgencies = Array.from(new Set(items.map((i) => i.urgensi))).sort();
              const ttdCount = getTtdCount(req);

              return (
                <div
                  key={req.id}
                  className={`rounded-2xl border p-4 sm:p-5 transition-all space-y-3.5 ${
                    isLight
                      ? 'border-slate-200 bg-white hover:border-orange-300 shadow-xs'
                      : 'border-white/10 bg-white/[0.02] hover:border-orange-500/35 hover:bg-white/[0.035]'
                  }`}
                >
                  {/* Card Top Header: Index, Unit, Dokumen, Tanggal & Status */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex h-6 min-w-[24px] items-center justify-center rounded-lg px-1.5 font-mono text-[11px] font-bold ${
                            isLight
                              ? 'bg-slate-100 text-slate-700'
                              : 'bg-white/[0.06] text-zinc-300'
                          }`}
                        >
                          #{index + 1}
                        </span>

                        <span
                          className={`inventaris-room-badge keep-white inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-black uppercase tracking-wide text-white ${getRoomColorPreset(req.unitPengusul, activeRuanganList).badgeClass}`}
                        >
                          <Building2 className="h-3 w-3 shrink-0" />
                          <strong>{req.unitPengusul}</strong>
                        </span>

                        <span
                          className={`font-mono text-[11px] tabular-nums px-2 py-0.5 rounded-md ${
                            isLight ? 'bg-slate-100 text-slate-700' : 'bg-white/[0.04] text-zinc-300'
                          }`}
                        >
                          {req.tanggalUsulan}
                        </span>

                        {urgencies.map((u) => (
                          <React.Fragment key={u}>{getUrgencyBadge(u)}</React.Fragment>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                        {req.nomorDokumen ? (
                          <span className="font-mono font-extrabold text-orange-500">
                            No. Dok: {req.nomorDokumen}
                          </span>
                        ) : (
                          <span
                            className={`text-[11px] italic font-medium ${
                              isLight ? 'text-slate-500' : 'text-zinc-400'
                            }`}
                          >
                            No. Dokumen: (Diisi manual setelah cetak)
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {getStatusBadge(req.statusPermintaan)}
                      <button
                        type="button"
                        onClick={() => handleOpenTtdModal(req)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                          ttdCount === 3
                            ? isLight
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : 'border-emerald-500/40 bg-emerald-950/50 text-emerald-300 hover:bg-emerald-900/60'
                            : ttdCount > 0
                              ? isLight
                                ? 'border-blue-300 bg-blue-50 text-blue-700 hover:bg-blue-100'
                                : 'border-blue-500/40 bg-blue-950/50 text-blue-300 hover:bg-blue-900/60'
                              : isLight
                                ? 'border-slate-300 bg-slate-100 text-slate-600 hover:bg-slate-200'
                                : 'border-white/10 bg-white/[0.04] text-zinc-400 hover:bg-white/[0.08]'
                        }`}
                      >
                        <PenTool className="h-3 w-3" />
                        <span>TTD Digital: {ttdCount}/3</span>
                      </button>
                    </div>
                  </div>

                  {/* Section I: Daftar Kebutuhan (Vertical Stacked Items) */}
                  <div
                    className={`rounded-xl border p-3 space-y-2 ${
                      isLight
                        ? 'border-slate-200/80 bg-slate-50/70'
                        : 'border-white/[0.07] bg-black/25'
                    }`}
                  >
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-orange-500">
                      I. Daftar Kebutuhan ({items.length} Item)
                    </p>
                    {items.length === 0 ? (
                      <p className="text-xs text-zinc-500">-</p>
                    ) : (
                      <div className="space-y-1.5">
                        {items.map((it, itemIdx) => (
                          <div
                            key={it.id || itemIdx}
                            className={`flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 rounded-lg px-2.5 py-2 text-xs ${
                              isLight ? 'bg-white border border-slate-200/70' : 'bg-white/[0.03]'
                            }`}
                          >
                            <div className="min-w-0">
                              <span className="font-mono text-[11px] text-orange-400 font-bold mr-1.5">
                                {itemIdx + 1}.
                              </span>
                              <span
                                className={`font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}
                              >
                                {it.namaBarang}
                              </span>
                              {it.spesifikasiMerk && it.spesifikasiMerk !== '-' && (
                                <span
                                  className={`ml-1.5 text-[11px] ${
                                    isLight ? 'text-slate-600' : 'text-zinc-400'
                                  }`}
                                >
                                  ({it.spesifikasiMerk})
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span
                                className={`font-mono font-bold tabular-nums text-xs ${
                                  isLight ? 'text-slate-800' : 'text-zinc-200'
                                }`}
                              >
                                {it.jumlah} {it.satuan}
                              </span>
                              {getUrgencyBadge(it.urgensi)}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Section II & III: Justifikasi & Persetujuan (Vertical Stack) */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div
                      className={`rounded-xl border p-3 space-y-1 ${
                        isLight
                          ? 'border-slate-200/80 bg-slate-50/50'
                          : 'border-white/[0.07] bg-white/[0.015]'
                      }`}
                    >
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-orange-500">
                        II. Justifikasi Unit (Alasan Mendesak)
                      </p>
                      <p
                        className={`text-xs leading-relaxed whitespace-pre-wrap ${
                          isLight ? 'text-slate-700' : 'text-zinc-300'
                        }`}
                      >
                        {req.justifikasiUnit || '-'}
                      </p>
                      {req.catatanVerifikasi && (
                        <p
                          className={`pt-1 text-[11px] italic ${
                            isLight ? 'text-slate-500' : 'text-zinc-400'
                          }`}
                        >
                          Catatan Verifikasi: {req.catatanVerifikasi}
                        </p>
                      )}
                    </div>

                    <div
                      className={`rounded-xl border p-3 space-y-1.5 ${
                        isLight
                          ? 'border-slate-200/80 bg-slate-50/50'
                          : 'border-white/[0.07] bg-white/[0.015]'
                      }`}
                    >
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-orange-500">
                        III. Persetujuan &amp; Status TTD Digital
                      </p>
                      <div className="space-y-1 text-[11px]">
                        <div className="flex items-center justify-between gap-2">
                          <span className={isLight ? 'text-slate-600' : 'text-zinc-400'}>
                            Pengusul: <strong className={isLight ? 'text-slate-900' : 'text-zinc-200'}>{req.namaPengusul || '-'}</strong>
                          </span>
                          <span className={req.ttdPengusul ? 'text-emerald-400 font-bold' : 'text-zinc-500'}>
                            {req.ttdPengusul ? '✓ TTD' : 'Belum TTD'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className={isLight ? 'text-slate-600' : 'text-zinc-400'}>
                            Kepala Bidang: <strong className={isLight ? 'text-slate-900' : 'text-zinc-200'}>{req.namaKepalaBidang || '-'}</strong>
                          </span>
                          <span className={req.ttdKepalaBidang ? 'text-emerald-400 font-bold' : 'text-zinc-500'}>
                            {req.ttdKepalaBidang ? '✓ TTD' : 'Belum TTD'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className={isLight ? 'text-slate-600' : 'text-zinc-400'}>
                            Aset/Farmasi: <strong className={isLight ? 'text-slate-900' : 'text-zinc-200'}>{req.namaVerifikasiStok || '-'}</strong>
                          </span>
                          <span className={req.ttdVerifikasiStok ? 'text-emerald-400 font-bold' : 'text-zinc-500'}>
                            {req.ttdVerifikasiStok ? '✓ TTD' : 'Belum TTD'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer Action Bar */}
                  <div
                    className={`flex flex-wrap items-center justify-between gap-2 pt-3 border-t ${
                      isLight ? 'border-slate-200' : 'border-white/10'
                    }`}
                  >
                    <span
                      className={`text-[11px] font-mono ${
                        isLight ? 'text-slate-500' : 'text-zinc-500'
                      }`}
                    >
                      ID: {req.id}
                    </span>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleOpenTtdModal(req)}
                        title="Buka Menu Tanda Tangan Digital (TTD Elektronik)"
                        className={`flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                          isLight
                            ? 'border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100'
                            : 'border-blue-500/30 bg-blue-500/10 text-blue-300 hover:bg-blue-500/20'
                        }`}
                      >
                        <PenTool className="h-3.5 w-3.5" />
                        <span>TTD Digital</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPreviewItem(req)}
                        title="Lihat Detail & Pratinjau Format Resmi A4"
                        className={`flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                          isLight
                            ? 'border-slate-200 bg-slate-100 text-slate-800 hover:bg-slate-200'
                            : 'border-white/10 bg-white/[0.05] text-zinc-200 hover:bg-white/[0.1]'
                        }`}
                      >
                        <Eye className="h-3.5 w-3.5 text-orange-400" />
                        <span>Lihat Detail</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => generatePermintaanBarangPdf(req)}
                        title="Cetak / Download PDF Formulir"
                        className={`flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                          isLight
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                            : 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                        }`}
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>PDF</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(req)}
                        title="Edit Formulir"
                        className={`flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                          isLight
                            ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                            : 'border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.1]'
                        }`}
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Edit</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeleteConfirmId(req.id)}
                        title="Hapus Formulir"
                        className="flex items-center gap-1 rounded-xl border border-red-500/30 bg-red-950/40 px-2.5 py-1.5 text-xs font-semibold text-red-400 hover:bg-red-950/70 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Hapus</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Urgency Legend Footer Strip */}
      <div className="v32-glass-card rounded-2xl px-4 py-3 text-xs flex flex-wrap items-center gap-x-5 gap-y-2">
        <span className="font-bold italic text-orange-500">*Keterangan Urgensi:</span>
        {URGENSI_PERMINTAAN_OPTIONS.map((opt) => (
          <span key={opt.code} className={isLight ? 'text-slate-700' : 'text-zinc-300'}>
            <strong>({opt.code})</strong> {opt.label.replace(/^\(\d+\)\s*/, '')}
          </span>
        ))}
      </div>

      {/* ==========================================================================
          CREATE / EDIT FORM MODAL
          ========================================================================== */}
      {isModalOpen && (
        <div
          id="modal-permintaan-barang"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4"
        >
          <div
            id="modal-content-permintaan-barang"
            className="flex flex-col w-full max-w-4xl max-h-[92vh] rounded-2xl border border-zinc-700 bg-zinc-950 shadow-2xl overflow-hidden"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-zinc-800 bg-gradient-to-r from-red-950 via-red-900 to-orange-950 px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white">
                  <ClipboardList className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-white">
                    {editingItem
                      ? 'Edit Formulir Permintaan Barang (Mendesak)'
                      : 'Buat Formulir Permintaan Barang (Mendesak)'}
                  </h3>
                  <p className="text-[11px] text-red-100/80">
                    FORMULIR PERMINTAAN KEBUTUHAN BARANG/ALKES/OBAT (MENDESAK) · RS PRIMA HUSADA SENGKANG
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsModalOpen(false);
                  setEditingItem(null);
                }}
                className="rounded-xl p-2 text-white/80 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Form Body */}
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
              {formError && (
                <div className="flex items-center gap-2 rounded-xl border border-red-500/50 bg-red-950/60 px-4 py-3 text-xs font-semibold text-red-200">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-red-400" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Header Metadata: Nomor Dokumen, Unit Pengusul, Tanggal Usulan */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Nomor Dokumen (Opsional)
                  </label>
                  <input
                    id="input-fpb-nomor-dokumen"
                    type="text"
                    value={formState.nomorDokumen}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, nomorDokumen: e.target.value }))
                    }
                    placeholder="Kosongkan untuk diisi manual setelah dicetak"
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-mono text-white focus:border-orange-500 focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                      Unit Pengusul (Ruangan/Instalasi)
                    </label>
                    {isAdminOrTeknisi && onOpenRuanganModal && (
                      <button
                        type="button"
                        onClick={onOpenRuanganModal}
                        className="text-[10px] font-bold text-amber-400 hover:underline cursor-pointer"
                      >
                        + Kelola Ruangan
                      </button>
                    )}
                  </div>
                  <select
                    id="select-fpb-unit-pengusul"
                    value={formState.unitPengusul}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, unitPengusul: e.target.value }))
                    }
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-semibold text-white focus:border-orange-500 focus:outline-none"
                  >
                    {activeRuanganList.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Tanggal Usulan
                  </label>
                  <input
                    id="input-fpb-tanggal-usulan"
                    type="date"
                    value={formState.tanggalUsulan}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, tanggalUsulan: e.target.value }))
                    }
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-mono text-white focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* I. DAFTAR KEBUTUHAN */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs sm:text-sm font-extrabold uppercase tracking-wide text-orange-400">
                      I. Daftar Kebutuhan
                    </h4>
                    <p className="text-[11px] text-zinc-400">
                      Tambahkan barang / alkes / BMHP / obat yang dibutuhkan beserta spesifikasi, jumlah, satuan & tingkat urgensi.
                    </p>
                  </div>
                  <button
                    id="btn-fpb-add-row"
                    type="button"
                    onClick={handleAddItemRow}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-orange-500/40 bg-orange-500/15 px-3 py-1.5 text-xs font-bold text-orange-300 hover:bg-orange-500/25 transition-colors cursor-pointer"
                  >
                    <PlusCircle className="h-3.5 w-3.5" />
                    <span>Tambah Baris Barang</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {formState.items.map((row, idx) => (
                    <div
                      key={row.id}
                      className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-400 font-mono">
                          Baris #{idx + 1}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setPickerRowIndex(idx)}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-950/50 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-950/80 transition-colors cursor-pointer"
                          >
                            <Sparkles className="h-3 w-3" />
                            <span>Ambil dari Inventaris Alkes</span>
                          </button>

                          {formState.items.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveItemRow(idx)}
                              title="Hapus Baris"
                              className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 bg-red-950/40 px-2 py-1 text-[11px] font-semibold text-red-400 hover:bg-red-950/70 transition-colors cursor-pointer"
                            >
                              <MinusCircle className="h-3.5 w-3.5" />
                              <span>Hapus</span>
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                        <div className="sm:col-span-4">
                          <label className="block text-[10px] font-bold text-zinc-400 mb-1">
                            Nama Barang/Alkes/BMHP/Obat *
                          </label>
                          <input
                            type="text"
                            required
                            value={row.namaBarang}
                            onChange={(e) =>
                              handleUpdateItemRow(idx, 'namaBarang', e.target.value)
                            }
                            placeholder="Contoh: Sensor SpO2 Pasien Monitor"
                            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-white focus:border-orange-500 focus:outline-none"
                          />
                        </div>

                        <div className="sm:col-span-3">
                          <label className="block text-[10px] font-bold text-zinc-400 mb-1">
                            Spesifikasi / Merk
                          </label>
                          <input
                            type="text"
                            value={row.spesifikasiMerk}
                            onChange={(e) =>
                              handleUpdateItemRow(idx, 'spesifikasiMerk', e.target.value)
                            }
                            placeholder="Contoh: Mindray / Dewasa 6-pin"
                            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-white focus:border-orange-500 focus:outline-none"
                          />
                        </div>

                        <div className="sm:col-span-1">
                          <label className="block text-[10px] font-bold text-zinc-400 mb-1">
                            Jumlah *
                          </label>
                          <input
                            type="number"
                            min={1}
                            required
                            value={row.jumlah}
                            onChange={(e) =>
                              handleUpdateItemRow(
                                idx,
                                'jumlah',
                                Math.max(1, parseInt(e.target.value, 10) || 1)
                              )
                            }
                            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-xs text-center font-mono text-white focus:border-orange-500 focus:outline-none"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-[10px] font-bold text-zinc-400 mb-1">
                            Satuan *
                          </label>
                          <input
                            type="text"
                            list={`satuan-list-${row.id}`}
                            required
                            value={row.satuan}
                            onChange={(e) =>
                              handleUpdateItemRow(idx, 'satuan', e.target.value)
                            }
                            placeholder="Unit / Pcs / Box"
                            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-white focus:border-orange-500 focus:outline-none"
                          />
                          <datalist id={`satuan-list-${row.id}`}>
                            {SATUAN_PRESETS.map((sat) => (
                              <option key={sat} value={sat} />
                            ))}
                          </datalist>
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-[10px] font-bold text-zinc-400 mb-1">
                            Urgensi *
                          </label>
                          <select
                            value={row.urgensi}
                            onChange={(e) =>
                              handleUpdateItemRow(
                                idx,
                                'urgensi',
                                e.target.value as UrgensiPermintaanType
                              )
                            }
                            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-xs font-semibold text-white focus:border-orange-500 focus:outline-none"
                          >
                            {URGENSI_PERMINTAAN_OPTIONS.map((opt) => (
                              <option key={opt.code} value={opt.code}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <p className="text-[11px] italic text-zinc-400">
                  *Keterangan Urgensi: (1) Sangat Segera/Life Saving, (2) Stok Kosong/Hampir Habis, (3) Operasional Terganggu.
                </p>
              </div>

              {/* II. JUSTIFIKASI UNIT */}
              <div className="space-y-2">
                <label className="block text-xs sm:text-sm font-extrabold uppercase tracking-wide text-orange-400">
                  II. Justifikasi Unit (Alasan Mendesak) *
                </label>
                <textarea
                  id="textarea-fpb-justifikasi"
                  rows={3}
                  required
                  value={formState.justifikasiUnit}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, justifikasiUnit: e.target.value }))
                  }
                  placeholder="Jelaskan alasan mendesak kebutuhan barang/alkes/obat di unit (misal: alat ICU membutuhkan sensor cadangan segera karena stok unit habis dan berdampak pada pemantauan pasien kritis)..."
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-xs text-white placeholder-zinc-500 focus:border-orange-500 focus:outline-none"
                />
              </div>

              {/* III. PERSETUJUAN (3 Tanda Tangan) */}
              <div className="space-y-3">
                <h4 className="text-xs sm:text-sm font-extrabold uppercase tracking-wide text-orange-400">
                  III. Persetujuan (Penandatangan Dokumen)
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {/* Column 1: Pengusul */}
                  <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-3 space-y-2">
                    <p className="text-[11px] font-bold text-zinc-200">
                      1. Pengusul (Kepala Unit/Ruangan)
                    </p>
                    <div>
                      <label className="block text-[10px] text-zinc-400 mb-1">Nama Lengkap</label>
                      <input
                        type="text"
                        value={formState.namaPengusul}
                        onChange={(e) =>
                          setFormState((prev) => ({ ...prev, namaPengusul: e.target.value }))
                        }
                        placeholder="Nama Kepala Unit / Pengusul"
                        className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-white focus:border-orange-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Column 2: Kepala Bidang */}
                  <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-3 space-y-2">
                    <p className="text-[11px] font-bold text-zinc-200">
                      2. Mengetahui (Kepala Bidang/Bagian)
                    </p>
                    <div>
                      <label className="block text-[10px] text-zinc-400 mb-1">Nama Lengkap</label>
                      <input
                        type="text"
                        value={formState.namaKepalaBidang}
                        onChange={(e) =>
                          setFormState((prev) => ({
                            ...prev,
                            namaKepalaBidang: e.target.value,
                          }))
                        }
                        placeholder="Nama Kepala Bidang / Bagian"
                        className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-white focus:border-orange-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Column 3: Verifikasi Stok */}
                  <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-3 space-y-2">
                    <p className="text-[11px] font-bold text-zinc-200">
                      3. Verifikasi Stok (Aset/Farmasi)
                    </p>
                    <div>
                      <label className="block text-[10px] text-zinc-400 mb-1">Nama Lengkap</label>
                      <input
                        type="text"
                        value={formState.namaVerifikasiStok}
                        onChange={(e) =>
                          setFormState((prev) => ({
                            ...prev,
                            namaVerifikasiStok: e.target.value,
                          }))
                        }
                        placeholder="Nama Petugas Aset / Farmasi"
                        className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-white focus:border-orange-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Area Tanda Tangan Digital (Signature Pads) */}
                <div className="pt-2 border-t border-zinc-800/80">
                  <p className="text-[11px] font-bold text-zinc-300 mb-2 flex items-center gap-1.5">
                    <PenTool className="h-3.5 w-3.5 text-blue-400" />
                    <span>Tanda Tangan Digital (TTD Elektronik):</span>
                    <span className="text-[10px] font-normal text-zinc-400 italic">
                      (Otomatis tampil pada pratinjau A4 & dokumen cetak PDF resmi)
                    </span>
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <SignaturePad
                      label="TTD Pengusul"
                      roleTitle="Kepala Unit/Ruangan"
                      signerName={formState.namaPengusul}
                      value={formState.ttdPengusul}
                      onChange={(dataUrl) =>
                        setFormState((prev) => ({ ...prev, ttdPengusul: dataUrl }))
                      }
                      footerNote="Area TTD Digital Permintaan Barang RS PRIMA HUSADA SENGKANG"
                    />
                    <SignaturePad
                      label="TTD Kepala Bidang"
                      roleTitle="Mengetahui (Kepala Bidang/Bagian)"
                      signerName={formState.namaKepalaBidang}
                      value={formState.ttdKepalaBidang}
                      onChange={(dataUrl) =>
                        setFormState((prev) => ({ ...prev, ttdKepalaBidang: dataUrl }))
                      }
                      footerNote="Area TTD Digital Permintaan Barang RS PRIMA HUSADA SENGKANG"
                    />
                    <SignaturePad
                      label="TTD Verifikasi Stok"
                      roleTitle="Verifikasi Stok (Aset/Farmasi)"
                      signerName={formState.namaVerifikasiStok}
                      value={formState.ttdVerifikasiStok}
                      onChange={(dataUrl) =>
                        setFormState((prev) => ({ ...prev, ttdVerifikasiStok: dataUrl }))
                      }
                      footerNote="Area TTD Digital Permintaan Barang RS PRIMA HUSADA SENGKANG"
                    />
                  </div>
                </div>
              </div>

              {/* Status & Verification Notes (Admin/Teknisi editable) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Status Tindak Lanjut Permintaan
                  </label>
                  <select
                    value={formState.statusPermintaan}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        statusPermintaan: e.target.value as StatusPermintaanBarangType,
                      }))
                    }
                    disabled={!isAdminOrTeknisi && Boolean(editingItem)}
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-semibold text-white focus:border-orange-500 focus:outline-none disabled:opacity-60"
                  >
                    {DAFTAR_STATUS_PERMINTAAN.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Catatan Verifikasi / Pengadaan
                  </label>
                  <input
                    type="text"
                    value={formState.catatanVerifikasi}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, catatanVerifikasi: e.target.value }))
                    }
                    placeholder="Contoh: Stok gudang kosong, diajukan ke Pejabat Pengadaan"
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    setEditingItem(null);
                  }}
                  className="rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2 text-xs font-bold text-zinc-200 hover:bg-zinc-700 transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  id="btn-submit-permintaan-barang"
                  type="submit"
                  className="v32-accent-btn keep-white inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 px-5 py-2 text-xs font-bold text-white shadow-lg hover:from-orange-500 hover:to-amber-500 transition-all cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{editingItem ? 'Simpan Perubahan' : 'Simpan & Kirim Usulan'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==========================================================================
          OFFICIAL A4 FORM PREVIEW MODAL (EXACT MATCH WITH ATTACHED PDF)
          ========================================================================== */}
      {activePreviewItem && (
        <div
          id="modal-preview-permintaan-barang"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4"
        >
          <div className="flex flex-col w-full max-w-4xl max-h-[92vh] rounded-2xl border border-zinc-700 bg-zinc-950 shadow-2xl overflow-hidden">
            {/* Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 bg-zinc-900 px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <FileText className="h-5 w-5 text-orange-500" />
                <div>
                  <h3 className="text-sm font-extrabold text-white">
                    Pratinjau Formulir Resmi — {activePreviewItem.nomorDokumen || activePreviewItem.unitPengusul}
                  </h3>
                  <p className="text-[11px] text-zinc-400">
                    Unit Pengusul: {activePreviewItem.unitPengusul} · Status:{' '}
                    {activePreviewItem.statusPermintaan}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenTtdModal(activePreviewItem)}
                  className="keep-white inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white shadow-md hover:bg-blue-500 transition-all cursor-pointer"
                >
                  <PenTool className="h-3.5 w-3.5" />
                  <span>TTD Digital ({getTtdCount(activePreviewItem)}/3)</span>
                </button>
                <button
                  type="button"
                  onClick={() => generatePermintaanBarangPdf(activePreviewItem)}
                  className="v32-accent-btn keep-white inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 px-3.5 py-2 text-xs font-bold text-white shadow-md hover:from-orange-500 hover:to-amber-500 transition-all cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Cetak / Unduh PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="rounded-xl p-2 text-zinc-400 hover:bg-zinc-800 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Admin Quick Status Update Strip */}
            {isAdminOrTeknisi && onUpdateStatus && (
              <div className="border-b border-zinc-800 bg-zinc-900/60 px-5 py-2.5 flex flex-wrap items-center gap-2 text-xs">
                <span className="font-bold text-zinc-300">Verifikasi Cepat:</span>
                <select
                  value={activePreviewItem.statusPermintaan}
                  onChange={(e) =>
                    onUpdateStatus(
                      activePreviewItem.id,
                      e.target.value as StatusPermintaanBarangType,
                      previewStatusNote
                    )
                  }
                  className="rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-xs font-semibold text-white"
                >
                  {DAFTAR_STATUS_PERMINTAAN.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={previewStatusNote}
                  onChange={(e) => setPreviewStatusNote(e.target.value)}
                  placeholder="Catatan verifikasi..."
                  className="flex-1 min-w-[180px] rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    onUpdateStatus(
                      activePreviewItem.id,
                      activePreviewItem.statusPermintaan,
                      previewStatusNote
                    )
                  }
                  className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-bold text-white hover:bg-emerald-500 cursor-pointer"
                >
                  Simpan Catatan
                </button>
              </div>
            )}

            {/* Dedicated Signature Preview Panel: Kepala Bidang/Bagian & Aset/Farmasi */}
            <div
              id="panel-pratinjau-ttd-detail"
              className="border-b border-zinc-800 bg-zinc-900/80 px-5 py-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setShowSignaturePreviewPanel((prev) => !prev)}
                  className="flex items-center gap-2 text-xs font-extrabold text-white cursor-pointer"
                >
                  <ShieldCheck className="h-4 w-4 text-blue-400" />
                  <span>
                    Pratinjau Tanda Tangan Persetujuan (Kepala Bidang/Bagian &amp; Aset/Farmasi)
                  </span>
                  {showSignaturePreviewPanel ? (
                    <ChevronUp className="h-3.5 w-3.5 text-zinc-400" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
                  )}
                </button>

                <div className="flex items-center gap-2 text-[11px]">
                  <span
                    className={`rounded-md border px-2 py-0.5 font-bold ${
                      activePreviewItem.ttdKepalaBidang
                        ? 'border-emerald-500/40 bg-emerald-950/60 text-emerald-300'
                        : 'border-amber-500/40 bg-amber-950/50 text-amber-300'
                    }`}
                  >
                    Kabid: {activePreviewItem.ttdKepalaBidang ? 'Tertanda' : 'Belum TTD'}
                  </span>
                  <span
                    className={`rounded-md border px-2 py-0.5 font-bold ${
                      activePreviewItem.ttdVerifikasiStok
                        ? 'border-emerald-500/40 bg-emerald-950/60 text-emerald-300'
                        : 'border-amber-500/40 bg-amber-950/50 text-amber-300'
                    }`}
                  >
                    Aset/Farmasi: {activePreviewItem.ttdVerifikasiStok ? 'Tertanda' : 'Belum TTD'}
                  </span>
                </div>
              </div>

              {showSignaturePreviewPanel && (
                <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
                  {/* Card 1: Kepala Bidang / Bagian */}
                  {(() => {
                    const kabidStats = getBase64SignatureStats(activePreviewItem.ttdKepalaBidang);
                    return (
                      <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-3 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[11px] font-extrabold text-orange-400 uppercase tracking-wide">
                              Mengetahui — Kepala Bidang / Bagian
                            </p>
                            <p className="text-xs font-bold text-white truncate mt-0.5">
                              {activePreviewItem.namaKepalaBidang || 'Nama belum diisi'}
                            </p>
                          </div>
                          {kabidStats.hasSignature ? (
                            <span className="shrink-0 inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-950/70 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                              <ShieldCheck className="h-3 w-3" />
                              <span>Base64 ({kabidStats.sizeKb} KB)</span>
                            </span>
                          ) : (
                            <span className="shrink-0 rounded-md border border-amber-500/30 bg-amber-950/50 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                              Belum TTD
                            </span>
                          )}
                        </div>

                        {/* Signature Image Preview Box */}
                        <div className="rounded-lg border border-zinc-700 bg-white h-20 flex items-center justify-center p-2 relative overflow-hidden">
                          {kabidStats.hasSignature && activePreviewItem.ttdKepalaBidang ? (
                            <img
                              src={activePreviewItem.ttdKepalaBidang}
                              alt="Pratinjau TTD Kepala Bidang/Bagian"
                              className="max-h-16 max-w-full object-contain"
                            />
                          ) : (
                            <span className="text-[11px] italic text-zinc-400">
                              Belum ada tanda tangan Kepala Bidang/Bagian
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <button
                            type="button"
                            disabled={!kabidStats.hasSignature}
                            onClick={() => setZoomedSignatureRole('kepalaBidang')}
                            className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-800 px-2.5 py-1.5 text-[11px] font-bold text-zinc-200 hover:bg-zinc-700 disabled:opacity-40 cursor-pointer"
                          >
                            <ZoomIn className="h-3.5 w-3.5 text-blue-400" />
                            <span>Perbesar Pratinjau</span>
                          </button>

                          <div className="flex items-center gap-1.5">
                            {kabidStats.hasSignature && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleSaveSignatureBase64(activePreviewItem, 'kepalaBidang', '')
                                }
                                title="Hapus TTD Kepala Bidang/Bagian"
                                className="rounded-lg border border-red-500/30 bg-red-950/40 px-2 py-1.5 text-[11px] font-bold text-red-300 hover:bg-red-950/70 cursor-pointer"
                              >
                                Hapus
                              </button>
                            )}
                            <SignaturePad
                              label="TTD Kepala Bidang/Bagian"
                              roleTitle="Mengetahui (Kepala Bidang/Bagian)"
                              signerName={activePreviewItem.namaKepalaBidang}
                              value={activePreviewItem.ttdKepalaBidang}
                              onChange={(dataUrl) =>
                                handleSaveSignatureBase64(activePreviewItem, 'kepalaBidang', dataUrl)
                              }
                              footerNote="Area TTD Digital Kepala Bidang/Bagian RS PRIMA HUSADA SENGKANG"
                              compactTriggerOnly
                              compactTriggerLabel={kabidStats.hasSignature ? 'Ubah TTD' : 'Tanda Tangani'}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Card 2: Verifikasi Stok (Aset / Farmasi) */}
                  {(() => {
                    const asetStats = getBase64SignatureStats(activePreviewItem.ttdVerifikasiStok);
                    return (
                      <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-3 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[11px] font-extrabold text-orange-400 uppercase tracking-wide">
                              Verifikasi Stok — Aset / Farmasi
                            </p>
                            <p className="text-xs font-bold text-white truncate mt-0.5">
                              {activePreviewItem.namaVerifikasiStok || 'Nama belum diisi'}
                            </p>
                          </div>
                          {asetStats.hasSignature ? (
                            <span className="shrink-0 inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-950/70 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                              <ShieldCheck className="h-3 w-3" />
                              <span>Base64 ({asetStats.sizeKb} KB)</span>
                            </span>
                          ) : (
                            <span className="shrink-0 rounded-md border border-amber-500/30 bg-amber-950/50 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                              Belum TTD
                            </span>
                          )}
                        </div>

                        {/* Signature Image Preview Box */}
                        <div className="rounded-lg border border-zinc-700 bg-white h-20 flex items-center justify-center p-2 relative overflow-hidden">
                          {asetStats.hasSignature && activePreviewItem.ttdVerifikasiStok ? (
                            <img
                              src={activePreviewItem.ttdVerifikasiStok}
                              alt="Pratinjau TTD Verifikasi Stok Aset/Farmasi"
                              className="max-h-16 max-w-full object-contain"
                            />
                          ) : (
                            <span className="text-[11px] italic text-zinc-400">
                              Belum ada tanda tangan Aset/Farmasi
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <button
                            type="button"
                            disabled={!asetStats.hasSignature}
                            onClick={() => setZoomedSignatureRole('verifikasiStok')}
                            className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-800 px-2.5 py-1.5 text-[11px] font-bold text-zinc-200 hover:bg-zinc-700 disabled:opacity-40 cursor-pointer"
                          >
                            <ZoomIn className="h-3.5 w-3.5 text-blue-400" />
                            <span>Perbesar Pratinjau</span>
                          </button>

                          <div className="flex items-center gap-1.5">
                            {asetStats.hasSignature && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleSaveSignatureBase64(activePreviewItem, 'verifikasiStok', '')
                                }
                                title="Hapus TTD Aset/Farmasi"
                                className="rounded-lg border border-red-500/30 bg-red-950/40 px-2 py-1.5 text-[11px] font-bold text-red-300 hover:bg-red-950/70 cursor-pointer"
                              >
                                Hapus
                              </button>
                            )}
                            <SignaturePad
                              label="TTD Aset / Farmasi"
                              roleTitle="Verifikasi Stok (Aset/Farmasi)"
                              signerName={activePreviewItem.namaVerifikasiStok}
                              value={activePreviewItem.ttdVerifikasiStok}
                              onChange={(dataUrl) =>
                                handleSaveSignatureBase64(activePreviewItem, 'verifikasiStok', dataUrl)
                              }
                              footerNote="Area TTD Digital Verifikasi Stok (Aset/Farmasi) RS PRIMA HUSADA SENGKANG"
                              compactTriggerOnly
                              compactTriggerLabel={asetStats.hasSignature ? 'Ubah TTD' : 'Tanda Tangani'}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>

            {/* Printable Paper Preview */}
            <div className="flex-1 overflow-y-auto bg-zinc-900/90 p-4 sm:p-6">
              <div className="mx-auto max-w-[790px] rounded-sm bg-white p-6 sm:p-10 text-black shadow-2xl font-sans">
                {/* Kop Surat */}
                <div className="pb-2 text-center">
                  <p className="text-lg font-extrabold uppercase tracking-wide text-black">
                    RS PRIMA HUSADA SENGKANG
                  </p>
                </div>

                {/* Title */}
                <div className="mt-4 text-center">
                  <h4 className="text-sm font-extrabold uppercase tracking-wide underline underline-offset-4 text-black">
                    FORMULIR PERMINTAAN KEBUTUHAN BARANG/ALKES/OBAT (MENDESAK)
                  </h4>
                  <p className="mt-1.5 text-xs font-semibold text-black">
                    Nomor Dokumen: {activePreviewItem.nomorDokumen || '..................................................'}
                  </p>
                </div>

                {/* Unit & Tanggal */}
                <div className="mt-5 space-y-1 text-xs font-bold text-black">
                  <p>
                    UNIT PENGUSUL : Ruangan/Instalasi : {activePreviewItem.unitPengusul}
                  </p>
                  <p>
                    TANGGAL USULAN :{' '}
                    {activePreviewItem.tanggalUsulan
                      ? new Date(activePreviewItem.tanggalUsulan).toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })
                      : '-'}
                  </p>
                </div>

                {/* Section I: Daftar Kebutuhan */}
                <div className="mt-5">
                  <h5 className="text-xs font-extrabold uppercase text-black mb-2">
                    I. &nbsp; DAFTAR KEBUTUHAN
                  </h5>

                  {/* Mobile Vertical Stacked Items (Zero Horizontal Scroll) */}
                  <div className="sm:hidden space-y-2">
                    {(activePreviewItem.items || []).map((row, idx) => (
                      <div key={row.id || idx} className="border border-black p-2.5 text-xs space-y-1 bg-white">
                        <div className="flex items-center justify-between gap-2 font-bold">
                          <span>{idx + 1}. {row.namaBarang}</span>
                          <span className="border border-black px-1.5 py-0.5 text-[10px]">
                            Urgensi ({row.urgensi})
                          </span>
                        </div>
                        <div className="text-[11px] text-neutral-700">
                          Spesifikasi/Merk: {row.spesifikasiMerk || '-'}
                        </div>
                        <div className="text-[11px] font-semibold">
                          Jumlah: {row.jumlah} {row.satuan}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop Official A4 Table */}
                  <table className="hidden sm:table w-full border-collapse border border-black text-xs text-black">
                    <thead>
                      <tr className="bg-neutral-100 text-center font-bold">
                        <th className="border border-black px-2 py-1.5 w-10">No.</th>
                        <th className="border border-black px-2 py-1.5">
                          Nama Barang/Alkes/BMHP/Obat
                        </th>
                        <th className="border border-black px-2 py-1.5">Spesifikasi/Merk</th>
                        <th className="border border-black px-2 py-1.5 w-16">Jumlah</th>
                        <th className="border border-black px-2 py-1.5 w-20">Satuan</th>
                        <th className="border border-black px-2 py-1.5 w-20">Urgensi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Array.from({
                        length: Math.max(10, (activePreviewItem.items || []).length),
                      }).map((_, idx) => {
                        const row = activePreviewItem.items?.[idx];
                        return (
                          <tr key={idx} className="h-7">
                            <td className="border border-black px-2 py-1 text-center font-mono">
                              {row ? idx + 1 : ''}
                            </td>
                            <td className="border border-black px-2 py-1 font-medium">
                              {row ? row.namaBarang : ''}
                            </td>
                            <td className="border border-black px-2 py-1">
                              {row ? row.spesifikasiMerk : ''}
                            </td>
                            <td className="border border-black px-2 py-1 text-center font-mono">
                              {row ? row.jumlah : ''}
                            </td>
                            <td className="border border-black px-2 py-1 text-center">
                              {row ? row.satuan : ''}
                            </td>
                            <td className="border border-black px-2 py-1 text-center font-bold">
                              {row ? `(${row.urgensi})` : ''}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  <p className="mt-2 text-[11px] italic text-neutral-800">
                    *Keterangan Urgensi: (1) Sangat Segera/Life Saving, (2) Stok Kosong/Hampir
                    Habis, (3) Operasional Terganggu.
                  </p>
                </div>

                {/* Section II: Justifikasi Unit */}
                <div className="mt-5">
                  <h5 className="text-xs font-extrabold uppercase text-black mb-1.5">
                    II. &nbsp; JUSTIFIKASI UNIT (Alasan Mendesak)
                  </h5>
                  <div className="min-h-[64px] border border-neutral-500 p-2.5 text-xs leading-relaxed text-black whitespace-pre-wrap">
                    {activePreviewItem.justifikasiUnit || '-'}
                  </div>
                </div>

                {/* Section III: Persetujuan */}
                <div className="mt-6">
                  <h5 className="text-xs font-extrabold uppercase text-black mb-3">
                    III. PERSETUJUAN
                  </h5>
                  <div className="grid grid-cols-3 gap-4 text-center text-xs text-black">
                    <div>
                      <p className="leading-snug">
                        Pengusul (Kepala
                        <br />
                        Unit/Ruangan)
                      </p>
                      <div className="h-16 flex items-center justify-center my-0.5">
                        {activePreviewItem.ttdPengusul ? (
                          <img
                            src={activePreviewItem.ttdPengusul}
                            alt="TTD Pengusul"
                            className="max-h-14 max-w-[140px] object-contain"
                          />
                        ) : null}
                      </div>
                      <p className="font-bold">
                        ( {activePreviewItem.namaPengusul || '..............................'} )
                      </p>
                    </div>

                    <div>
                      <p className="leading-snug">
                        Mengetahui, (Kepala
                        <br />
                        Bidang/Bagian)
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          activePreviewItem.ttdKepalaBidang
                            ? setZoomedSignatureRole('kepalaBidang')
                            : handleOpenTtdModal(activePreviewItem)
                        }
                        title={
                          activePreviewItem.ttdKepalaBidang
                            ? 'Klik untuk memperbesar pratinjau tanda tangan Kepala Bidang/Bagian'
                            : 'Klik untuk menambahkan tanda tangan digital Kepala Bidang/Bagian'
                        }
                        className="w-full h-16 flex items-center justify-center my-0.5 rounded border border-transparent hover:border-blue-400/60 hover:bg-blue-50/40 transition-colors cursor-pointer"
                      >
                        {activePreviewItem.ttdKepalaBidang ? (
                          <img
                            src={activePreviewItem.ttdKepalaBidang}
                            alt="TTD Kepala Bidang"
                            className="max-h-14 max-w-[140px] object-contain"
                          />
                        ) : (
                          <span className="text-[10px] italic text-neutral-400">
                            (Klik untuk TTD)
                          </span>
                        )}
                      </button>
                      <p className="font-bold">
                        ( {activePreviewItem.namaKepalaBidang || '..............................'} )
                      </p>
                    </div>

                    <div>
                      <p className="leading-snug">
                        Verifikasi Stok,
                        <br />
                        (Aset/Farmasi)
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          activePreviewItem.ttdVerifikasiStok
                            ? setZoomedSignatureRole('verifikasiStok')
                            : handleOpenTtdModal(activePreviewItem)
                        }
                        title={
                          activePreviewItem.ttdVerifikasiStok
                            ? 'Klik untuk memperbesar pratinjau tanda tangan Aset/Farmasi'
                            : 'Klik untuk menambahkan tanda tangan digital Aset/Farmasi'
                        }
                        className="w-full h-16 flex items-center justify-center my-0.5 rounded border border-transparent hover:border-blue-400/60 hover:bg-blue-50/40 transition-colors cursor-pointer"
                      >
                        {activePreviewItem.ttdVerifikasiStok ? (
                          <img
                            src={activePreviewItem.ttdVerifikasiStok}
                            alt="TTD Verifikasi Stok"
                            className="max-h-14 max-w-[140px] object-contain"
                          />
                        ) : (
                          <span className="text-[10px] italic text-neutral-400">
                            (Klik untuk TTD)
                          </span>
                        )}
                      </button>
                      <p className="font-bold">
                        ( {activePreviewItem.namaVerifikasiStok || '..............................'} )
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==========================================================================
          ZOOMED SIGNATURE PREVIEW MODAL (KEPALA BIDANG & ASET/FARMASI)
          ========================================================================== */}
      {activePreviewItem && zoomedSignatureRole && (() => {
        const roleMeta =
          zoomedSignatureRole === 'kepalaBidang'
            ? {
                title: 'Mengetahui — Kepala Bidang / Bagian',
                nama: activePreviewItem.namaKepalaBidang || '-',
                dataUrl: activePreviewItem.ttdKepalaBidang || '',
              }
            : zoomedSignatureRole === 'verifikasiStok'
              ? {
                  title: 'Verifikasi Stok — Aset / Farmasi',
                  nama: activePreviewItem.namaVerifikasiStok || '-',
                  dataUrl: activePreviewItem.ttdVerifikasiStok || '',
                }
              : {
                  title: 'Pengusul — Kepala Unit / Ruangan',
                  nama: activePreviewItem.namaPengusul || '-',
                  dataUrl: activePreviewItem.ttdPengusul || '',
                };
        const sigStats = getBase64SignatureStats(roleMeta.dataUrl);

        return (
          <div
            id="modal-zoom-ttd-detail"
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 backdrop-blur-sm p-4"
          >
            <div className="w-full max-w-lg rounded-2xl border border-zinc-700 bg-zinc-950 p-5 shadow-2xl space-y-4">
              <div className="flex items-start justify-between gap-3 border-b border-zinc-800 pb-3">
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-orange-400">
                    Pratinjau Tanda Tangan Digital
                  </p>
                  <h4 className="text-sm font-extrabold text-white mt-0.5">{roleMeta.title}</h4>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {roleMeta.nama}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setZoomedSignatureRole(null)}
                  className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="rounded-xl border-2 border-zinc-700 bg-white p-4 h-56 flex items-center justify-center">
                {roleMeta.dataUrl ? (
                  <img
                    src={roleMeta.dataUrl}
                    alt={`Pratinjau ${roleMeta.title}`}
                    className="max-h-full max-w-full object-contain"
                  />
                ) : (
                  <p className="text-xs italic text-zinc-500">
                    Belum ada data tanda tangan digital
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] rounded-xl border border-zinc-800 bg-zinc-900/70 px-3.5 py-2.5">
                <div className="flex items-center gap-1.5 text-emerald-300 font-bold">
                  <ShieldCheck className="h-4 w-4" />
                  <span>
                    {sigStats.hasSignature
                      ? `Tersimpan sebagai Base64 (${sigStats.mimeType} · ${sigStats.sizeKb} KB)`
                      : 'Belum ditandatangani'}
                  </span>
                </div>
                <span className="font-mono text-zinc-400">
                  Unit: {activePreviewItem.unitPengusul}
                </span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setZoomedSignatureRole(null);
                    handleOpenTtdModal(activePreviewItem);
                  }}
                  className="keep-white inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-500 cursor-pointer"
                >
                  <PenTool className="h-3.5 w-3.5" />
                  <span>Ubah / Tanda Tangani Ulang</span>
                </button>
                <button
                  type="button"
                  onClick={() => setZoomedSignatureRole(null)}
                  className="rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2 text-xs font-bold text-zinc-200 hover:bg-zinc-700 cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ==========================================================================
          DEDICATED MENU TTD DIGITAL MODAL (SIGN & UPDATE ANY TIME)
          ========================================================================== */}
      {ttdDraft && (
        <div
          id="modal-ttd-permintaan-barang"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4"
        >
          <div className="flex flex-col w-full max-w-4xl max-h-[92vh] rounded-2xl border border-zinc-700 bg-zinc-950 shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-zinc-800 bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/20 text-blue-300 border border-blue-400/30">
                  <PenTool className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-white">
                    Menu Tanda Tangan Digital (TTD Elektronik) — Permintaan Barang
                  </h3>
                  <p className="text-[11px] text-blue-200/80">
                    Unit: {ttdDraft.unitPengusul} · Tanggal: {ttdDraft.tanggalUsulan} · Status TTD:{' '}
                    {getTtdCount(ttdDraft)}/3 Pihak Tertanda
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTtdDraft(null)}
                className="rounded-xl p-2 text-white/80 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
              {/* Document selector if there are multiple requests */}
              {permintaanBarang.length > 1 && (
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <label className="text-xs font-bold text-zinc-300 shrink-0">
                    Pilih Dokumen Permintaan:
                  </label>
                  <select
                    value={ttdDraft.id}
                    onChange={(e) => {
                      const next = permintaanBarang.find((p) => p.id === e.target.value);
                      if (next) {
                        setTtdSaveNotice('');
                        setTtdDraft({ ...next });
                      }
                    }}
                    className="flex-1 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-semibold text-white focus:border-blue-500 focus:outline-none"
                  >
                    {permintaanBarang.map((docItem) => (
                      <option key={docItem.id} value={docItem.id}>
                        {docItem.unitPengusul} · {docItem.tanggalUsulan} ·{' '}
                        {docItem.nomorDokumen || 'Tanpa No. Dokumen'} ({getTtdCount(docItem)}/3 TTD)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Summary of requested items */}
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 px-4 py-3 text-xs text-zinc-300 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-orange-400">Item Diusulkan: </span>
                  {(ttdDraft.items || [])
                    .map((it) => `${it.namaBarang} (${it.jumlah} ${it.satuan})`)
                    .join(', ') || '-'}
                </div>
                <span className="font-mono text-[11px] text-zinc-400">
                  No. Dok: {ttdDraft.nomorDokumen || 'Diisi manual setelah cetak'}
                </span>
              </div>

              {ttdSaveNotice && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/60 px-4 py-2.5 text-xs font-bold text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{ttdSaveNotice}</span>
                </div>
              )}

              {/* 3 Signer Cards with Name and SignaturePad */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* 1. Pengusul */}
                <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3.5 space-y-3">
                  <div>
                    <p className="text-xs font-extrabold text-orange-400">
                      1. Pengusul (Kepala Unit/Ruangan)
                    </p>
                    <p className="text-[10px] text-zinc-400">Penanggung jawab usulan ruangan</p>
                  </div>
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={ttdDraft.namaPengusul}
                      onChange={(e) =>
                        setTtdDraft((prev) => (prev ? { ...prev, namaPengusul: e.target.value } : prev))
                      }
                      placeholder="Nama Lengkap Pengusul"
                      className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <SignaturePad
                    label="TTD Pengusul"
                    roleTitle="Kepala Unit/Ruangan"
                    signerName={ttdDraft.namaPengusul}
                    value={ttdDraft.ttdPengusul}
                    onChange={(dataUrl) =>
                      setTtdDraft((prev) => (prev ? { ...prev, ttdPengusul: dataUrl } : prev))
                    }
                    footerNote="Area TTD Digital Permintaan Barang RS PRIMA HUSADA SENGKANG"
                  />
                </div>

                {/* 2. Kepala Bidang */}
                <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3.5 space-y-3">
                  <div>
                    <p className="text-xs font-extrabold text-orange-400">
                      2. Mengetahui (Kepala Bidang/Bagian)
                    </p>
                    <p className="text-[10px] text-zinc-400">Persetujuan pimpinan bidang terkait</p>
                  </div>
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={ttdDraft.namaKepalaBidang}
                      onChange={(e) =>
                        setTtdDraft((prev) =>
                          prev ? { ...prev, namaKepalaBidang: e.target.value } : prev
                        )
                      }
                      placeholder="Nama Lengkap Kepala Bidang"
                      className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <SignaturePad
                    label="TTD Kepala Bidang"
                    roleTitle="Mengetahui (Kepala Bidang)"
                    signerName={ttdDraft.namaKepalaBidang}
                    value={ttdDraft.ttdKepalaBidang}
                    onChange={(dataUrl) =>
                      setTtdDraft((prev) => (prev ? { ...prev, ttdKepalaBidang: dataUrl } : prev))
                    }
                    footerNote="Area TTD Digital Permintaan Barang RS PRIMA HUSADA SENGKANG"
                  />
                </div>

                {/* 3. Verifikasi Stok */}
                <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3.5 space-y-3">
                  <div>
                    <p className="text-xs font-extrabold text-orange-400">
                      3. Verifikasi Stok (Aset/Farmasi)
                    </p>
                    <p className="text-[10px] text-zinc-400">Petugas verifikasi persediaan gudang</p>
                  </div>
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={ttdDraft.namaVerifikasiStok}
                      onChange={(e) =>
                        setTtdDraft((prev) =>
                          prev ? { ...prev, namaVerifikasiStok: e.target.value } : prev
                        )
                      }
                      placeholder="Nama Petugas Aset / Farmasi"
                      className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <SignaturePad
                    label="TTD Verifikasi Stok"
                    roleTitle="Petugas Aset / Farmasi"
                    signerName={ttdDraft.namaVerifikasiStok}
                    value={ttdDraft.ttdVerifikasiStok}
                    onChange={(dataUrl) =>
                      setTtdDraft((prev) => (prev ? { ...prev, ttdVerifikasiStok: dataUrl } : prev))
                    }
                    footerNote="Area TTD Digital Permintaan Barang RS PRIMA HUSADA SENGKANG"
                  />
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-zinc-800 bg-zinc-900/80 px-5 py-3.5">
              <p className="text-[11px] text-zinc-400">
                Goresan tanda tangan otomatis tersimpan ke formulir A4 dan file PDF saat dicetak.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTtdDraft(null)}
                  className="rounded-xl border border-zinc-700 bg-zinc-800 px-3.5 py-2 text-xs font-bold text-zinc-200 hover:bg-zinc-700 cursor-pointer"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveTtdModal(true)}
                  className="keep-white inline-flex items-center gap-1.5 rounded-xl bg-zinc-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-zinc-600 cursor-pointer"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Simpan &amp; Pratinjau A4</span>
                </button>
                <button
                  id="btn-simpan-ttd-permintaan"
                  type="button"
                  onClick={() => handleSaveTtdModal(false)}
                  className="v32-accent-btn keep-white inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-lg hover:from-blue-500 hover:to-indigo-500 cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Simpan TTD Digital</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==========================================================================
          DELETE CONFIRMATION MODAL (No window.confirm)
          ========================================================================== */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-red-500/40 bg-zinc-950 p-5 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-500/15 text-red-400">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-extrabold text-white">
                  Hapus Formulir Permintaan Barang?
                </h4>
                <p className="mt-1 text-xs text-zinc-400 leading-relaxed">
                  Dokumen permintaan ini akan dihapus permanen dari perangkat, server lokal, dan Google Spreadsheet saat sinkronisasi.
                </p>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmId(null)}
                className="rounded-xl border border-zinc-700 bg-zinc-800 px-3.5 py-2 text-xs font-bold text-zinc-200 hover:bg-zinc-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeletePermintaan(deleteConfirmId);
                  setDeleteConfirmId(null);
                }}
                className="keep-white rounded-xl bg-red-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-red-500 cursor-pointer"
              >
                Ya, Hapus Permanen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==========================================================================
          ALKES PICKER MODAL (Prefill Row from Database)
          ========================================================================== */}
      <AlkesPickerModal
        isOpen={pickerRowIndex !== null}
        onClose={() => setPickerRowIndex(null)}
        inventaris={inventaris}
        currentRuangan={formState.unitPengusul}
        selectedAlkesId=""
        onSelectAlkes={handleSelectAlkesForRow}
        accentColor="orange"
      />
    </div>
  );
};
