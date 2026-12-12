import { PermintaanBarangItem } from '../types';

export type PermintaanSignatureRole = 'pengusul' | 'kepalaBidang' | 'verifikasiStok';

/**
 * Memastikan string tanda tangan digital berformat Data URL base64 yang valid.
 * Mengembalikan string kosong jika belum ditandatangani / dihapus.
 */
export const normalizeSignatureBase64 = (raw?: string): string => {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';

  // Sudah berupa data URL base64 image (PNG/JPEG/WEBP/SVG)
  if (/^data:image\/[a-zA-Z0-9.+-]+;base64,[A-Za-z0-9+/=]+$/.test(trimmed)) {
    return trimmed;
  }

  // Data URL image dengan spasi/newline
  if (trimmed.startsWith('data:image/') && trimmed.includes(';base64,')) {
    return trimmed.replace(/\s+/g, '');
  }

  // Raw base64 string tanpa prefix data:image/png;base64,
  if (/^[A-Za-z0-9+/=]{20,}$/.test(trimmed)) {
    return `data:image/png;base64,${trimmed}`;
  }

  return trimmed;
};

/**
 * Mengecek apakah string berisi data tanda tangan base64 yang valid.
 */
export const isValidBase64Signature = (value?: string): boolean => {
  const normalized = normalizeSignatureBase64(value);
  return normalized.startsWith('data:image/') && normalized.includes(';base64,');
};

/**
 * Mengambil ringkasan metadata dari string tanda tangan base64 untuk tampilan pratinjau.
 */
export const getBase64SignatureStats = (
  base64?: string
): { hasSignature: boolean; sizeKb: number; mimeType: string } => {
  const normalized = normalizeSignatureBase64(base64);
  if (!normalized || !normalized.includes(';base64,')) {
    return { hasSignature: false, sizeKb: 0, mimeType: '-' };
  }
  const [header, payload = ''] = normalized.split(';base64,');
  const mimeType = header.replace('data:', '').toUpperCase() || 'IMAGE/PNG';
  const approxBytes = Math.round((payload.length * 3) / 4);
  const sizeKb = Math.max(0.1, Math.round((approxBytes / 1024) * 10) / 10);
  return { hasSignature: true, sizeKb, mimeType };
};

/**
 * Menyimpan data tanda tangan digital sebagai base64 string ke dalam objek PermintaanBarangItem
 * untuk peran penandatangan tertentu (pengusul, kepalaBidang, atau verifikasiStok).
 */
export const saveDigitalSignatureToPermintaan = (
  item: PermintaanBarangItem,
  role: PermintaanSignatureRole,
  base64Signature: string,
  signerInfo?: { nama?: string; nip?: string }
): PermintaanBarangItem => {
  const cleanBase64 = normalizeSignatureBase64(base64Signature);
  const nowIso = new Date().toISOString();

  const updated: PermintaanBarangItem = {
    ...item,
    updatedAt: nowIso,
  };

  if (role === 'pengusul') {
    updated.ttdPengusul = cleanBase64;
    if (signerInfo?.nama !== undefined) updated.namaPengusul = signerInfo.nama.trim();
    if (signerInfo?.nip !== undefined) updated.nipPengusul = signerInfo.nip.trim();
  } else if (role === 'kepalaBidang') {
    updated.ttdKepalaBidang = cleanBase64;
    if (signerInfo?.nama !== undefined) updated.namaKepalaBidang = signerInfo.nama.trim();
    if (signerInfo?.nip !== undefined) updated.nipKepalaBidang = signerInfo.nip.trim();
  } else if (role === 'verifikasiStok') {
    updated.ttdVerifikasiStok = cleanBase64;
    if (signerInfo?.nama !== undefined) updated.namaVerifikasiStok = signerInfo.nama.trim();
    if (signerInfo?.nip !== undefined) updated.nipVerifikasiStok = signerInfo.nip.trim();
  }

  return updated;
};

/**
 * Menormalkan dan menyimpan seluruh tanda tangan digital (base64 string) + identitas penandatangan
 * ke dalam objek PermintaanBarangItem.
 */
export const applySignaturesToPermintaan = (
  item: PermintaanBarangItem,
  updates: Partial<
    Pick<
      PermintaanBarangItem,
      | 'ttdPengusul'
      | 'ttdKepalaBidang'
      | 'ttdVerifikasiStok'
      | 'namaPengusul'
      | 'nipPengusul'
      | 'namaKepalaBidang'
      | 'nipKepalaBidang'
      | 'namaVerifikasiStok'
      | 'nipVerifikasiStok'
    >
  >
): PermintaanBarangItem => {
  const nowIso = new Date().toISOString();
  return {
    ...item,
    ...(updates.namaPengusul !== undefined ? { namaPengusul: updates.namaPengusul.trim() } : {}),
    ...(updates.nipPengusul !== undefined ? { nipPengusul: updates.nipPengusul.trim() } : {}),
    ...(updates.namaKepalaBidang !== undefined
      ? { namaKepalaBidang: updates.namaKepalaBidang.trim() }
      : {}),
    ...(updates.nipKepalaBidang !== undefined
      ? { nipKepalaBidang: updates.nipKepalaBidang.trim() }
      : {}),
    ...(updates.namaVerifikasiStok !== undefined
      ? { namaVerifikasiStok: updates.namaVerifikasiStok.trim() }
      : {}),
    ...(updates.nipVerifikasiStok !== undefined
      ? { nipVerifikasiStok: updates.nipVerifikasiStok.trim() }
      : {}),
    ttdPengusul: normalizeSignatureBase64(
      updates.ttdPengusul !== undefined ? updates.ttdPengusul : item.ttdPengusul
    ),
    ttdKepalaBidang: normalizeSignatureBase64(
      updates.ttdKepalaBidang !== undefined ? updates.ttdKepalaBidang : item.ttdKepalaBidang
    ),
    ttdVerifikasiStok: normalizeSignatureBase64(
      updates.ttdVerifikasiStok !== undefined ? updates.ttdVerifikasiStok : item.ttdVerifikasiStok
    ),
    updatedAt: nowIso,
  };
};
