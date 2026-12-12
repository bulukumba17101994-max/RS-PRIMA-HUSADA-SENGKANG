import { useEffect, useState } from 'react';
import { ROOM_COLORS_EVENT as ISOLATED_ROOM_COLORS_EVENT, STORAGE_KEYS } from './appStorage';

export interface RoomColorPreset {
  id: string;
  label: string;
  badgeClass: string;
  swatchClass: string;
  dotClass: string;
}

export const ROOM_COLORS_STORAGE_KEY = STORAGE_KEYS.ROOM_COLORS;
export const ROOM_COLORS_EVENT = ISOLATED_ROOM_COLORS_EVENT;

/**
 * 36 kurasi warna latar belakang unik yang kontras tinggi dengan teks putih.
 * Setiap ruangan standar (29 ruangan RS PRIMA HUSADA SENGKANG) memiliki warna bawaan berbeda,
 * dan ruangan tambahan/custom otomatis mendapat warna unik serta dapat dikustomisasi.
 */
export const ROOM_COLOR_PRESETS: RoomColorPreset[] = [
  {
    id: 'crimson-red',
    label: 'Merah Crimson',
    badgeClass: 'bg-gradient-to-r from-red-600 to-rose-700 border-red-400/75',
    swatchClass: 'bg-gradient-to-br from-red-500 to-rose-700',
    dotClass: 'bg-red-500',
  },
  {
    id: 'rose-pink',
    label: 'Mawar Cerah',
    badgeClass: 'bg-gradient-to-r from-rose-500 to-pink-700 border-rose-300/75',
    swatchClass: 'bg-gradient-to-br from-rose-500 to-pink-700',
    dotClass: 'bg-rose-500',
  },
  {
    id: 'indigo-royal',
    label: 'Indigo Royal',
    badgeClass: 'bg-gradient-to-r from-indigo-600 to-blue-700 border-indigo-400/75',
    swatchClass: 'bg-gradient-to-br from-indigo-500 to-blue-700',
    dotClass: 'bg-indigo-500',
  },
  {
    id: 'cobalt-blue',
    label: 'Biru Kobalt',
    badgeClass: 'bg-gradient-to-r from-blue-600 to-indigo-700 border-blue-400/75',
    swatchClass: 'bg-gradient-to-br from-blue-500 to-indigo-700',
    dotClass: 'bg-blue-500',
  },
  {
    id: 'fuchsia-bloom',
    label: 'Fuchsia Tulip',
    badgeClass: 'bg-gradient-to-r from-fuchsia-600 to-purple-700 border-fuchsia-400/75',
    swatchClass: 'bg-gradient-to-br from-fuchsia-500 to-purple-700',
    dotClass: 'bg-fuchsia-500',
  },
  {
    id: 'emerald-vivid',
    label: 'Zamrud Bedah',
    badgeClass: 'bg-gradient-to-r from-emerald-600 to-green-700 border-emerald-400/75',
    swatchClass: 'bg-gradient-to-br from-emerald-500 to-green-700',
    dotClass: 'bg-emerald-500',
  },
  {
    id: 'burnt-orange',
    label: 'Oranye Intensif',
    badgeClass: 'bg-gradient-to-r from-orange-600 to-red-600 border-orange-400/75',
    swatchClass: 'bg-gradient-to-br from-orange-500 to-red-600',
    dotClass: 'bg-orange-500',
  },
  {
    id: 'amber-gold',
    label: 'Kuning Emas',
    badgeClass: 'bg-gradient-to-r from-amber-600 to-orange-700 border-amber-400/75',
    swatchClass: 'bg-gradient-to-br from-amber-500 to-orange-700',
    dotClass: 'bg-amber-500',
  },
  {
    id: 'sky-cyan',
    label: 'Biru Langit',
    badgeClass: 'bg-gradient-to-r from-sky-600 to-cyan-700 border-sky-400/75',
    swatchClass: 'bg-gradient-to-br from-sky-500 to-cyan-700',
    dotClass: 'bg-sky-500',
  },
  {
    id: 'violet-neon',
    label: 'Ungu Violet',
    badgeClass: 'bg-gradient-to-r from-violet-600 to-purple-700 border-violet-400/75',
    swatchClass: 'bg-gradient-to-br from-violet-500 to-purple-700',
    dotClass: 'bg-violet-500',
  },
  {
    id: 'ochre-cempaka',
    label: 'Ochre Hangat',
    badgeClass: 'bg-gradient-to-r from-yellow-600 to-amber-700 border-yellow-400/75',
    swatchClass: 'bg-gradient-to-br from-yellow-500 to-amber-700',
    dotClass: 'bg-yellow-500',
  },
  {
    id: 'teal-sterile',
    label: 'Teal Steril',
    badgeClass: 'bg-gradient-to-r from-teal-600 to-cyan-800 border-teal-400/75',
    swatchClass: 'bg-gradient-to-br from-teal-500 to-cyan-800',
    dotClass: 'bg-teal-500',
  },
  {
    id: 'magenta-melati',
    label: 'Magenta Melati',
    badgeClass: 'bg-gradient-to-r from-pink-600 to-rose-700 border-pink-400/75',
    swatchClass: 'bg-gradient-to-br from-pink-500 to-rose-700',
    dotClass: 'bg-pink-500',
  },
  {
    id: 'wine-bdrs',
    label: 'Merah Marun',
    badgeClass: 'bg-gradient-to-r from-red-700 to-rose-900 border-red-400/75',
    swatchClass: 'bg-gradient-to-br from-red-700 to-rose-900',
    dotClass: 'bg-red-700',
  },
  {
    id: 'turquoise-lab',
    label: 'Turquoise Lab',
    badgeClass: 'bg-gradient-to-r from-cyan-600 to-teal-700 border-cyan-400/75',
    swatchClass: 'bg-gradient-to-br from-cyan-500 to-teal-700',
    dotClass: 'bg-cyan-500',
  },
  {
    id: 'lime-seruni',
    label: 'Hijau Limau',
    badgeClass: 'bg-gradient-to-r from-lime-600 to-green-700 border-lime-400/75',
    swatchClass: 'bg-gradient-to-br from-lime-500 to-green-700',
    dotClass: 'bg-lime-500',
  },
  {
    id: 'orchid-anggrek',
    label: 'Ungu Anggrek',
    badgeClass: 'bg-gradient-to-r from-purple-600 to-fuchsia-700 border-purple-400/75',
    swatchClass: 'bg-gradient-to-br from-purple-500 to-fuchsia-700',
    dotClass: 'bg-purple-500',
  },
  {
    id: 'jade-edelweis',
    label: 'Hijau Giok',
    badgeClass: 'bg-gradient-to-r from-emerald-500 to-teal-700 border-emerald-300/75',
    swatchClass: 'bg-gradient-to-br from-emerald-500 to-teal-700',
    dotClass: 'bg-emerald-400',
  },
  {
    id: 'forest-apotik',
    label: 'Hijau Hutan',
    badgeClass: 'bg-gradient-to-r from-green-600 to-emerald-800 border-green-400/75',
    swatchClass: 'bg-gradient-to-br from-green-600 to-emerald-800',
    dotClass: 'bg-green-600',
  },
  {
    id: 'plum-jiwa',
    label: 'Ungu Plum',
    badgeClass: 'bg-gradient-to-r from-purple-700 to-indigo-800 border-purple-400/75',
    swatchClass: 'bg-gradient-to-br from-purple-700 to-indigo-800',
    dotClass: 'bg-purple-700',
  },
  {
    id: 'tangerine-gizi',
    label: 'Jeruk Mandarin',
    badgeClass: 'bg-gradient-to-r from-orange-500 to-amber-600 border-orange-300/75',
    swatchClass: 'bg-gradient-to-br from-orange-500 to-amber-600',
    dotClass: 'bg-orange-400',
  },
  {
    id: 'azure-syaraf',
    label: 'Biru Azure',
    badgeClass: 'bg-gradient-to-r from-blue-600 to-sky-700 border-blue-400/75',
    swatchClass: 'bg-gradient-to-br from-blue-600 to-sky-700',
    dotClass: 'bg-blue-600',
  },
  {
    id: 'deep-teal',
    label: 'Teal Dalam',
    badgeClass: 'bg-gradient-to-r from-teal-700 to-emerald-800 border-teal-400/75',
    swatchClass: 'bg-gradient-to-br from-teal-700 to-emerald-800',
    dotClass: 'bg-teal-700',
  },
  {
    id: 'coral-anak',
    label: 'Koral Ceria',
    badgeClass: 'bg-gradient-to-r from-rose-600 to-orange-600 border-rose-400/75',
    swatchClass: 'bg-gradient-to-br from-rose-600 to-orange-600',
    dotClass: 'bg-rose-600',
  },
  {
    id: 'berry-obgyn',
    label: 'Berry Obgyn',
    badgeClass: 'bg-gradient-to-r from-pink-600 to-purple-700 border-pink-400/75',
    swatchClass: 'bg-gradient-to-br from-pink-600 to-purple-700',
    dotClass: 'bg-pink-600',
  },
  {
    id: 'ocean-mata',
    label: 'Biru Samudra',
    badgeClass: 'bg-gradient-to-r from-cyan-700 to-blue-800 border-cyan-400/75',
    swatchClass: 'bg-gradient-to-br from-cyan-700 to-blue-800',
    dotClass: 'bg-cyan-700',
  },
  {
    id: 'steel-bedah',
    label: 'Biru Baja',
    badgeClass: 'bg-gradient-to-r from-slate-600 to-blue-800 border-slate-400/75',
    swatchClass: 'bg-gradient-to-br from-slate-600 to-blue-800',
    dotClass: 'bg-slate-600',
  },
  {
    id: 'bronze-umum',
    label: 'Perunggu Hangat',
    badgeClass: 'bg-gradient-to-r from-amber-700 to-stone-800 border-amber-500/75',
    swatchClass: 'bg-gradient-to-br from-amber-700 to-stone-800',
    dotClass: 'bg-amber-700',
  },
  {
    id: 'lavender-gigi',
    label: 'Lavender Gigi',
    badgeClass: 'bg-gradient-to-r from-indigo-500 to-violet-700 border-indigo-300/75',
    swatchClass: 'bg-gradient-to-br from-indigo-500 to-violet-700',
    dotClass: 'bg-indigo-400',
  },
  {
    id: 'sapphire-night',
    label: 'Safir Gelap',
    badgeClass: 'bg-gradient-to-r from-blue-700 to-slate-900 border-blue-400/75',
    swatchClass: 'bg-gradient-to-br from-blue-700 to-slate-900',
    dotClass: 'bg-blue-700',
  },
  {
    id: 'ruby-fuchsia',
    label: 'Rubi Magenta',
    badgeClass: 'bg-gradient-to-r from-rose-700 to-fuchsia-800 border-rose-400/75',
    swatchClass: 'bg-gradient-to-br from-rose-700 to-fuchsia-800',
    dotClass: 'bg-rose-700',
  },
  {
    id: 'olive-moss',
    label: 'Hijau Zaitun',
    badgeClass: 'bg-gradient-to-r from-lime-700 to-emerald-800 border-lime-400/75',
    swatchClass: 'bg-gradient-to-br from-lime-700 to-emerald-800',
    dotClass: 'bg-lime-700',
  },
  {
    id: 'espresso-copper',
    label: 'Tembaga Espresso',
    badgeClass: 'bg-gradient-to-r from-stone-600 to-amber-800 border-stone-400/75',
    swatchClass: 'bg-gradient-to-br from-stone-600 to-amber-800',
    dotClass: 'bg-stone-600',
  },
  {
    id: 'charcoal-steel',
    label: 'Abu Metalik',
    badgeClass: 'bg-gradient-to-r from-zinc-700 to-slate-800 border-zinc-400/75',
    swatchClass: 'bg-gradient-to-br from-zinc-700 to-slate-800',
    dotClass: 'bg-zinc-600',
  },
  {
    id: 'vermilion-sunset',
    label: 'Merah Senja',
    badgeClass: 'bg-gradient-to-r from-red-600 to-orange-600 border-red-400/75',
    swatchClass: 'bg-gradient-to-br from-red-600 to-orange-600',
    dotClass: 'bg-red-600',
  },
  {
    id: 'peacock-teal',
    label: 'Merak Biru-Hijau',
    badgeClass: 'bg-gradient-to-r from-sky-700 to-teal-800 border-sky-400/75',
    swatchClass: 'bg-gradient-to-br from-sky-700 to-teal-800',
    dotClass: 'bg-sky-700',
  },
];

const PRESET_BY_ID: Record<string, RoomColorPreset> = ROOM_COLOR_PRESETS.reduce(
  (acc, preset) => {
    acc[preset.id] = preset;
    return acc;
  },
  {} as Record<string, RoomColorPreset>
);

export const DEFAULT_ROOM_COLOR_MAP: Record<string, string> = {
  IGD: 'crimson-red',
  'IGD MATERNAL': 'rose-pink',
  RADIOLOGI: 'indigo-royal',
  'RADIOLOGI IGD': 'cobalt-blue',
  'PERAWATAN TULIP': 'fuchsia-bloom',
  OK: 'emerald-vivid',
  ICU: 'burnt-orange',
  HCU: 'amber-gold',
  NICU: 'sky-cyan',
  PICU: 'violet-neon',
  'PERAWATAN CEMPAKA': 'ochre-cempaka',
  CSSD: 'teal-sterile',
  'PERAWATAN MELATI': 'magenta-melati',
  BDRS: 'wine-bdrs',
  LABORATORIUM: 'turquoise-lab',
  'PERAWATAN SERUNI': 'lime-seruni',
  'PERAWATAN ANGGREK': 'orchid-anggrek',
  'PERAWATAN EDELWEIS': 'jade-edelweis',
  APOTIK: 'forest-apotik',
  'POLI JIWA': 'plum-jiwa',
  'POLI GIZI': 'tangerine-gizi',
  'POLI SYARAF': 'azure-syaraf',
  'POLI INTERNA': 'deep-teal',
  'POLI ANAK': 'coral-anak',
  'POLI OBGYN': 'berry-obgyn',
  'POLI MATA': 'ocean-mata',
  'POLI BEDAH': 'steel-bedah',
  'POLI UMUM': 'bronze-umum',
  'POLI GIGI': 'lavender-gigi',
};

const normalizeRoomKey = (roomName: string): string =>
  String(roomName || '').trim().toUpperCase();

const hashString = (str: string): number => {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
};

export const loadRoomCustomColors = (): Record<string, string> => {
  try {
    const raw = localStorage.getItem(ROOM_COLORS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed;
    }
  } catch (e) {}
  return {};
};

export const saveRoomCustomColors = (map: Record<string, string>) => {
  try {
    localStorage.setItem(ROOM_COLORS_STORAGE_KEY, JSON.stringify(map));
    window.dispatchEvent(new CustomEvent(ROOM_COLORS_EVENT, { detail: map }));
  } catch (e) {}
};

export const setRoomCustomColor = (roomName: string, presetId: string) => {
  const key = normalizeRoomKey(roomName);
  if (!key || !PRESET_BY_ID[presetId]) return;
  const current = loadRoomCustomColors();
  const next = { ...current, [key]: presetId };
  saveRoomCustomColors(next);
};

export const resetRoomCustomColor = (roomName: string) => {
  const key = normalizeRoomKey(roomName);
  if (!key) return;
  const current = loadRoomCustomColors();
  if (key in current) {
    const next = { ...current };
    delete next[key];
    saveRoomCustomColors(next);
  }
};

export const resetAllRoomCustomColors = () => {
  saveRoomCustomColors({});
};

export const renameRoomCustomColor = (oldName: string, newName: string) => {
  const oldKey = normalizeRoomKey(oldName);
  const newKey = normalizeRoomKey(newName);
  if (!oldKey || !newKey || oldKey === newKey) return;
  const current = loadRoomCustomColors();
  const existingPreset = current[oldKey] || DEFAULT_ROOM_COLOR_MAP[oldKey];
  const next = { ...current };
  delete next[oldKey];
  if (existingPreset) {
    next[newKey] = existingPreset;
  }
  saveRoomCustomColors(next);
};

export const deleteRoomCustomColor = (roomName: string) => {
  const key = normalizeRoomKey(roomName);
  if (!key) return;
  const current = loadRoomCustomColors();
  if (key in current) {
    const next = { ...current };
    delete next[key];
    saveRoomCustomColors(next);
  }
};

export const getRoomColorPreset = (
  roomName: string,
  customMap?: Record<string, string>,
  allRooms?: string[]
): RoomColorPreset => {
  const key = normalizeRoomKey(roomName);
  const activeMap = customMap ?? loadRoomCustomColors();

  const customPresetId = activeMap[key];
  if (customPresetId && PRESET_BY_ID[customPresetId]) {
    return PRESET_BY_ID[customPresetId];
  }

  const defaultPresetId = DEFAULT_ROOM_COLOR_MAP[key];
  if (defaultPresetId && PRESET_BY_ID[defaultPresetId]) {
    return PRESET_BY_ID[defaultPresetId];
  }

  if (!key) {
    return ROOM_COLOR_PRESETS[0];
  }

  // Untuk ruangan custom baru: pilih warna unik yang belum terpakai ruangan lain bila tersedia
  if (allRooms && allRooms.length > 0) {
    const usedIds = new Set<string>();
    const customRooms: string[] = [];
    for (const r of allRooms) {
      const rKey = normalizeRoomKey(r);
      const mapped = activeMap[rKey] || DEFAULT_ROOM_COLOR_MAP[rKey];
      if (mapped && PRESET_BY_ID[mapped]) {
        usedIds.add(mapped);
      } else if (rKey) {
        customRooms.push(rKey);
      }
    }
    const availablePresets = ROOM_COLOR_PRESETS.filter((p) => !usedIds.has(p.id));
    const customIdx = customRooms.indexOf(key);
    if (availablePresets.length > 0 && customIdx !== -1) {
      return availablePresets[customIdx % availablePresets.length];
    }
  }

  const idx = hashString(key) % ROOM_COLOR_PRESETS.length;
  return ROOM_COLOR_PRESETS[idx];
};

export const useRoomColors = () => {
  const [customColors, setCustomColors] = useState<Record<string, string>>(() =>
    loadRoomCustomColors()
  );

  useEffect(() => {
    const handleUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<Record<string, string>>;
      if (customEvent.detail) {
        setCustomColors(customEvent.detail);
      } else {
        setCustomColors(loadRoomCustomColors());
      }
    };

    const handleStorage = (e: StorageEvent) => {
      if (e.key === ROOM_COLORS_STORAGE_KEY) {
        setCustomColors(loadRoomCustomColors());
      }
    };

    window.addEventListener(ROOM_COLORS_EVENT, handleUpdate);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(ROOM_COLORS_EVENT, handleUpdate);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const getPreset = (roomName: string, allRooms?: string[]) =>
    getRoomColorPreset(roomName, customColors, allRooms);

  return {
    customColors,
    getPreset,
    setRoomColor: setRoomCustomColor,
    resetRoomColor: resetRoomCustomColor,
    resetAllRoomColors: resetAllRoomCustomColors,
  };
};
