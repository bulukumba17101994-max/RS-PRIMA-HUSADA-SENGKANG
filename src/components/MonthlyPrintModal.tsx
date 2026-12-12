import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, FileSpreadsheet, Printer, X, CheckCircle2, AlertTriangle, Building2, PenTool, Info } from 'lucide-react';
import {
  NAMA_BULAN_OPTIONS,
  formatPeriodFileSlug,
  formatPeriodLabel,
  getCurrentMonthYear,
} from '../utils/periodFilter';
import { SignaturePad } from './SignaturePad';
import { normalizeSignatureBase64 } from '../utils/signatureStorage';
import { STORAGE_KEYS } from '../utils/appStorage';

export interface MonthlyPrintSignaturePayload {
  namaTeknisi?: string;
  ttdTeknisi?: string;
  namaKepalaRuangan?: string;
  ttdKepalaRuangan?: string;
}

interface RoomSignatureDraft {
  namaKepalaRuangan: string;
  ttdKepalaRuangan: string;
  ttdTeknisi: string;
}

const ROOM_SIGNATURE_STORAGE_KEY = STORAGE_KEYS.ROOM_SIGNATURES;

const loadSavedRoomSignatures = (): Record<string, RoomSignatureDraft> => {
  try {
    const raw = localStorage.getItem(ROOM_SIGNATURE_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

interface MonthlyPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle: string;
  itemUnitLabel: string;
  accentColor: 'emerald' | 'red';
  ruanganList: string[];
  availableYears: string[];
  initialBulan: string;
  initialTahun: string;
  initialRuangan: string;
  getMatchingCount: (bulan: string, tahun: string, ruangan: string) => number;
  onPrintPdf: (
    bulan: string,
    tahun: string,
    ruangan: string,
    periodeLabel: string,
    fileSlug: string,
    signatures?: MonthlyPrintSignaturePayload
  ) => void;
  onExportCsv?: (bulan: string, tahun: string, ruangan: string) => void;
  isLight?: boolean;
  enableRoomSignatures?: boolean;
  defaultTeknisiName?: string;
  disableTeknisiSignature?: boolean;
}

export const MonthlyPrintModal: React.FC<MonthlyPrintModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  itemUnitLabel,
  accentColor,
  ruanganList,
  availableYears,
  initialBulan,
  initialTahun,
  initialRuangan,
  getMatchingCount,
  onPrintPdf,
  onExportCsv,
  isLight = false,
  enableRoomSignatures = false,
  defaultTeknisiName = '',
  disableTeknisiSignature = false,
}) => {
  const { bulan: currBulan, tahun: currTahun } = getCurrentMonthYear();
  const [printBulan, setPrintBulan] = useState<string>(currBulan);
  const [printTahun, setPrintTahun] = useState<string>(currTahun);
  const [printRuangan, setPrintRuangan] = useState<string>(initialRuangan || 'SEMUA');
  const [roomSignaturesMap, setRoomSignaturesMap] = useState<Record<string, RoomSignatureDraft>>(() =>
    loadSavedRoomSignatures()
  );

  useEffect(() => {
    if (isOpen) {
      const defaults = getCurrentMonthYear();
      const hasMainPeriod = initialBulan !== 'SEMUA' || initialTahun !== 'SEMUA';
      setPrintBulan(hasMainPeriod ? initialBulan : defaults.bulan);
      setPrintTahun(hasMainPeriod ? initialTahun : defaults.tahun);
      setPrintRuangan(initialRuangan || 'SEMUA');
    }
  }, [isOpen, initialBulan, initialTahun, initialRuangan]);

  const matchingCount = useMemo(
    () => getMatchingCount(printBulan, printTahun, printRuangan),
    [getMatchingCount, printBulan, printTahun, printRuangan]
  );

  if (!isOpen) return null;

  const periodeLabel = formatPeriodLabel(printBulan, printTahun);
  const fileSlug = formatPeriodFileSlug(printBulan, printTahun);

  const handleSetCurrentMonth = () => {
    const now = getCurrentMonthYear();
    setPrintBulan(now.bulan);
    setPrintTahun(now.tahun);
  };

  const handleSetLastMonth = () => {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    setPrintBulan(String(d.getMonth() + 1).padStart(2, '0'));
    setPrintTahun(String(d.getFullYear()));
  };

  const handleSetThisYear = () => {
    setPrintBulan('SEMUA');
    setPrintTahun(String(new Date().getFullYear()));
  };

  const handleSetAllPeriods = () => {
    setPrintBulan('SEMUA');
    setPrintTahun('SEMUA');
  };

  const currentRoomDraft: RoomSignatureDraft =
    (printRuangan !== 'SEMUA' && roomSignaturesMap[printRuangan]) || {
      namaKepalaRuangan: '',
      ttdKepalaRuangan: '',
      ttdTeknisi: '',
    };

  const updateCurrentRoomDraft = (patch: Partial<RoomSignatureDraft>) => {
    if (printRuangan === 'SEMUA') return;
    setRoomSignaturesMap((prev) => {
      const existing = prev[printRuangan] || {
        namaKepalaRuangan: '',
        ttdKepalaRuangan: '',
        ttdTeknisi: '',
      };
      const next = {
        ...prev,
        [printRuangan]: { ...existing, ...patch },
      };
      try {
        localStorage.setItem(ROOM_SIGNATURE_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      return next;
    });
  };

  const isEmerald = accentColor === 'emerald';
  const showPerRoomSignaturePads = enableRoomSignatures && printRuangan !== 'SEMUA';

  return (
    <div
      id="modal-cetak-laporan-bulanan"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto"
    >
      <div
        className={`relative w-full ${
          enableRoomSignatures ? 'max-w-2xl' : 'max-w-lg'
        } rounded-3xl border p-6 shadow-2xl my-8 ${
          isLight
            ? 'bg-white border-slate-300 text-slate-900'
            : isEmerald
            ? 'bg-zinc-900 border-emerald-800/80 text-white'
            : 'bg-zinc-900 border-red-800/80 text-white'
        }`}
      >
        {/* Header */}
        <div
          className={`flex items-start justify-between gap-3 border-b pb-4 mb-5 ${
            isLight ? 'border-slate-200' : 'border-zinc-800'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border ${
                isEmerald
                  ? 'bg-emerald-950/80 text-emerald-400 border-emerald-700'
                  : 'bg-red-950/80 text-red-400 border-red-700'
              }`}
            >
              <Printer className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-black">{title}</h3>
              <p className={`text-xs mt-0.5 ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>
                {subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`rounded-xl border p-1.5 cursor-pointer ${
              isLight
                ? 'border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                : 'border-zinc-800 text-zinc-400 hover:text-white'
            }`}
            title="Tutup Menu Cetak"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Quick Period Presets */}
        <div className="space-y-4">
          <div>
            <p
              className={`text-[11px] font-bold uppercase tracking-wider mb-2 ${
                isLight ? 'text-slate-600' : 'text-zinc-400'
              }`}
            >
              Pintasan Periode Cepat:
            </p>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={handleSetCurrentMonth}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  printBulan === currBulan && printTahun === currTahun
                    ? isEmerald
                      ? 'bg-emerald-600 border-emerald-500 text-white keep-white'
                      : 'bg-red-600 border-red-500 text-white keep-white'
                    : isLight
                    ? 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
                    : 'bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700'
                }`}
              >
                Bulan Ini
              </button>
              <button
                type="button"
                onClick={handleSetLastMonth}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  isLight
                    ? 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
                    : 'bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700'
                }`}
              >
                Bulan Lalu
              </button>
              <button
                type="button"
                onClick={handleSetThisYear}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  printBulan === 'SEMUA' && printTahun === currTahun
                    ? isEmerald
                      ? 'bg-emerald-600 border-emerald-500 text-white keep-white'
                      : 'bg-red-600 border-red-500 text-white keep-white'
                    : isLight
                    ? 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
                    : 'bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700'
                }`}
              >
                Sepanjang Tahun {currTahun}
              </button>
              <button
                type="button"
                onClick={handleSetAllPeriods}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  printBulan === 'SEMUA' && printTahun === 'SEMUA'
                    ? isEmerald
                      ? 'bg-emerald-600 border-emerald-500 text-white keep-white'
                      : 'bg-red-600 border-red-500 text-white keep-white'
                    : isLight
                    ? 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
                    : 'bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700'
                }`}
              >
                Semua Data
              </button>
            </div>
          </div>

          {/* Month & Year Selectors */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider mb-1.5">
                <Calendar className="h-3.5 w-3.5 text-amber-400" />
                <span>Filter Bulan</span>
              </label>
              <select
                id="select-print-bulan"
                value={printBulan}
                onChange={(e) => setPrintBulan(e.target.value)}
                className={`w-full rounded-xl border py-2.5 px-3 text-xs font-semibold focus:outline-none ${
                  isLight
                    ? 'border-slate-300 bg-white text-black'
                    : 'border-zinc-700 bg-zinc-950 text-white'
                }`}
              >
                <option value="SEMUA">Semua Bulan (1 Tahun Penuh)</option>
                {NAMA_BULAN_OPTIONS.map((b) => (
                  <option key={b.value} value={b.value}>
                    {b.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider mb-1.5">
                <Calendar className="h-3.5 w-3.5 text-amber-400" />
                <span>Filter Tahun</span>
              </label>
              <select
                id="select-print-tahun"
                value={printTahun}
                onChange={(e) => setPrintTahun(e.target.value)}
                className={`w-full rounded-xl border py-2.5 px-3 text-xs font-semibold focus:outline-none ${
                  isLight
                    ? 'border-slate-300 bg-white text-black'
                    : 'border-zinc-700 bg-zinc-950 text-white'
                }`}
              >
                <option value="SEMUA">Semua Tahun</option>
                {availableYears.map((y) => (
                  <option key={y} value={y}>
                    Tahun {y}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Room Selector */}
          <div>
            <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider mb-1.5">
              <Building2 className="h-3.5 w-3.5 text-amber-400" />
              <span>Filter Ruangan / Unit Kerja</span>
            </label>
            <select
              id="select-print-ruangan"
              value={printRuangan}
              onChange={(e) => setPrintRuangan(e.target.value)}
              className={`w-full rounded-xl border py-2.5 px-3 text-xs font-semibold focus:outline-none ${
                isLight
                  ? 'border-slate-300 bg-white text-black'
                  : 'border-zinc-700 bg-zinc-950 text-white'
              }`}
            >
              <option value="SEMUA">Semua Ruangan ({ruanganList.length} Ruangan)</option>
              {ruanganList.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          {/* Live Summary Banner */}
          <div
            className={`rounded-2xl border p-3.5 flex items-center justify-between gap-3 ${
              matchingCount > 0
                ? isLight
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                  : 'bg-emerald-950/40 border-emerald-800/80 text-emerald-200'
                : isLight
                ? 'bg-amber-50 border-amber-300 text-amber-950'
                : 'bg-amber-950/40 border-amber-800/80 text-amber-200'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {matchingCount > 0 ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
              )}
              <div className="text-xs">
                <p className="font-black">
                  Periode: {periodeLabel}
                  {printRuangan !== 'SEMUA' ? ` • ${printRuangan}` : ''}
                </p>
                <p className="opacity-85 mt-0.5">
                  {matchingCount > 0
                    ? `Ditemukan ${matchingCount} ${itemUnitLabel} yang siap dicetak sebagai laporan.`
                    : `Belum ada ${itemUnitLabel} pada periode ini (PDF tetap dapat dicetak sebagai laporan nihil).`}
                </p>
              </div>
            </div>
            <span className="font-mono text-lg font-black shrink-0 tabular-nums">
              {matchingCount}
            </span>
          </div>

          {/* Tanda Tangan Digital Khusus Cetak Laporan Bulanan Per Ruangan */}
          {enableRoomSignatures && (
            showPerRoomSignaturePads ? (
              <div
                className={`rounded-2xl border p-4 space-y-3 ${
                  isLight
                    ? 'border-emerald-300 bg-emerald-50/60 text-slate-900'
                    : 'border-emerald-900/60 bg-zinc-950/80 text-white'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-emerald-500">
                    <PenTool className="h-4 w-4" />
                    <span>Tanda Tangan Digital Laporan Bulanan ({printRuangan})</span>
                  </label>
                  <span className={`text-[10px] ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>
                    Otomatis tercetak di PDF Laporan Bulanan Per Ruangan
                  </span>
                </div>

                <div>
                  <label
                    className={`block text-[11px] font-bold mb-1 ${
                      isLight ? 'text-slate-700' : 'text-zinc-300'
                    }`}
                  >
                    Nama Kepala / Petugas Ruangan ({printRuangan})
                  </label>
                  <input
                    type="text"
                    value={currentRoomDraft.namaKepalaRuangan}
                    onChange={(e) => updateCurrentRoomDraft({ namaKepalaRuangan: e.target.value })}
                    placeholder={`Contoh: Ns. Kepala Ruangan ${printRuangan}`}
                    className={`w-full rounded-xl border py-2 px-3 text-xs focus:border-emerald-500 focus:outline-none ${
                      isLight
                        ? 'border-slate-300 bg-white text-black placeholder-slate-400'
                        : 'border-zinc-700 bg-zinc-950 text-white placeholder-zinc-500'
                    }`}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <SignaturePad
                    label="TTD Kepala / Petugas Ruangan"
                    roleTitle={`Unit Kerja: ${printRuangan}`}
                    signerName={currentRoomDraft.namaKepalaRuangan || `Kepala / Petugas ${printRuangan}`}
                    value={currentRoomDraft.ttdKepalaRuangan}
                    onChange={(dataUrl) => updateCurrentRoomDraft({ ttdKepalaRuangan: dataUrl })}
                    footerNote={`TTD Petugas ${printRuangan} RS PRIMA HUSADA SENGKANG`}
                  />

                  <SignaturePad
                    label="TTD Teknisi Elektromedis"
                    roleTitle="Pelaksana PPM (IPSRS)"
                    signerName={defaultTeknisiName || 'Teknisi Elektromedis'}
                    value={currentRoomDraft.ttdTeknisi}
                    disabled={disableTeknisiSignature}
                    onChange={(dataUrl) => updateCurrentRoomDraft({ ttdTeknisi: dataUrl })}
                    footerNote="TTD Teknisi Elektromedis RS PRIMA HUSADA SENGKANG"
                  />
                </div>
              </div>
            ) : (
              <div
                className={`rounded-2xl border p-3 text-xs flex items-start gap-2.5 ${
                  isLight
                    ? 'border-slate-200 bg-slate-50 text-slate-700'
                    : 'border-zinc-800 bg-zinc-950/60 text-zinc-300'
                }`}
              >
                <Info className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">TTD Digital Per Ruangan:</span> Pilih salah satu ruangan pada{' '}
                  <strong>Filter Ruangan / Unit Kerja</strong> di atas untuk menampilkan area tanda tangan digital Kepala Ruangan &amp; Teknisi Elektromedis pada laporan bulanan.
                </div>
              </div>
            )
          )}

          {/* Footer Actions */}
          <div
            className={`flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-3 border-t ${
              isLight ? 'border-slate-200' : 'border-zinc-800'
            }`}
          >
            <button
              type="button"
              onClick={onClose}
              className={`rounded-xl border px-4 py-2.5 text-xs font-bold cursor-pointer ${
                isLight
                  ? 'border-slate-300 bg-slate-100 text-slate-800 hover:bg-slate-200'
                  : 'border-zinc-700 bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
              }`}
            >
              Batal
            </button>

            {onExportCsv && (
              <button
                type="button"
                id="btn-modal-export-csv-periode"
                onClick={() => onExportCsv(printBulan, printTahun, printRuangan)}
                className={`flex items-center justify-center gap-1.5 rounded-xl border px-4 py-2.5 text-xs font-bold cursor-pointer ${
                  isLight
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                    : 'border-emerald-800 bg-emerald-950/70 text-emerald-300 hover:bg-emerald-900/70'
                }`}
              >
                <FileSpreadsheet className="h-4 w-4" />
                <span>Export CSV</span>
              </button>
            )}

            <button
              type="button"
              id="btn-modal-cetak-pdf-bulanan"
              onClick={() => {
                const sigPayload: MonthlyPrintSignaturePayload | undefined = showPerRoomSignaturePads
                  ? {
                      namaTeknisi: defaultTeknisiName || undefined,
                      ttdTeknisi: normalizeSignatureBase64(currentRoomDraft.ttdTeknisi) || undefined,
                      namaKepalaRuangan: currentRoomDraft.namaKepalaRuangan.trim() || undefined,
                      ttdKepalaRuangan: normalizeSignatureBase64(currentRoomDraft.ttdKepalaRuangan) || undefined,
                    }
                  : undefined;
                onPrintPdf(printBulan, printTahun, printRuangan, periodeLabel, fileSlug, sigPayload);
                onClose();
              }}
              className={`keep-white flex items-center justify-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-black text-white shadow-lg cursor-pointer transition-all active:scale-95 ${
                isEmerald
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600'
                  : 'bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-500 hover:to-orange-500'
              }`}
            >
              <Printer className="h-4 w-4" />
              <span>Cetak PDF Laporan</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
