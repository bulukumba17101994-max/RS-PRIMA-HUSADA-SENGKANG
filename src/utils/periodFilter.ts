import { normalizeDateString } from './syncEngine';

export const NAMA_BULAN_OPTIONS = [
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

export const getCurrentMonthYear = () => {
  const now = new Date();
  return {
    bulan: String(now.getMonth() + 1).padStart(2, '0'),
    tahun: String(now.getFullYear()),
  };
};

export const getAvailableYearsFromDates = (dates: Array<string | undefined>): string[] => {
  const currentYear = new Date().getFullYear();
  const yearsSet = new Set<string>([
    String(currentYear - 2),
    String(currentYear - 1),
    String(currentYear),
    String(currentYear + 1),
  ]);

  dates.forEach((rawDate) => {
    const normalized = normalizeDateString(rawDate);
    if (normalized && /^\d{4}-\d{2}-\d{2}$/.test(normalized)) {
      yearsSet.add(normalized.slice(0, 4));
    }
  });

  return Array.from(yearsSet).sort((a, b) => Number(b) - Number(a));
};

export const matchesMonthYear = (
  rawDate: string | undefined,
  filterBulan: string,
  filterTahun: string
): boolean => {
  if (filterBulan === 'SEMUA' && filterTahun === 'SEMUA') return true;
  const normalized = normalizeDateString(rawDate);
  if (!normalized || !/^\d{4}-\d{2}-\d{2}$/.test(normalized)) return false;

  const year = normalized.slice(0, 4);
  const month = normalized.slice(5, 7);

  const matchYear = filterTahun === 'SEMUA' || year === filterTahun;
  const matchMonth = filterBulan === 'SEMUA' || month === filterBulan;
  return matchYear && matchMonth;
};

export const formatPeriodLabel = (bulan: string, tahun: string): string => {
  const bulanName = NAMA_BULAN_OPTIONS.find((b) => b.value === bulan)?.label;
  if (bulan !== 'SEMUA' && tahun !== 'SEMUA') {
    return `${bulanName || bulan} ${tahun}`;
  }
  if (bulan !== 'SEMUA') {
    return `Bulan ${bulanName || bulan} (Semua Tahun)`;
  }
  if (tahun !== 'SEMUA') {
    return `Tahun ${tahun} (Semua Bulan)`;
  }
  return 'Semua Periode';
};

export const formatPeriodFileSlug = (bulan: string, tahun: string): string => {
  if (bulan !== 'SEMUA' && tahun !== 'SEMUA') {
    return `${tahun}-${bulan}`;
  }
  if (tahun !== 'SEMUA') {
    return `${tahun}`;
  }
  if (bulan !== 'SEMUA') {
    return `bulan-${bulan}`;
  }
  return new Date().toISOString().slice(0, 10);
};
