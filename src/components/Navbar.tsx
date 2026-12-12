import React, { useState } from 'react';
import {
  Bell,
  LogOut,
  ChevronDown,
  Sun,
  Moon,
  Menu,
  Search,
  QrCode,
  RefreshCw,
} from 'lucide-react';
import { Teknisi, NotificationItem, TabMenuType } from '../types';

interface NavbarProps {
  activeTab: TabMenuType;
  setActiveTab: (tab: TabMenuType) => void;
  currentTeknisi: Teknisi;
  onLogout: () => void;
  onOpenQrScanner: () => void;
  onOpenSyncModal: () => void;
  notifications: NotificationItem[];
  onOpenNotifications: () => void;
  isSyncing?: boolean;
  theme?: 'light' | 'dark';
  toggleTheme?: () => void;
  onOpenMobileMenu?: () => void;
  onQuickSearch?: (query: string) => void;
}

const TAB_TITLES: Record<TabMenuType, string> = {
  dashboard: 'Ringkasan Operasional & Kesiapan Alat',
  inventaris: 'Database Inventaris Alat Kesehatan',
  pemeliharaan: 'Jadwal & Riwayat Pemeliharaan Berkala (PPM)',
  perbaikan: 'Formulir & Tindak Lanjut Perbaikan Alkes',
  permintaanBarang: 'Formulir Permintaan Kebutuhan Barang / Alkes (Mendesak)',
  beritaAcara: 'Arsip Berita Acara Penarikan Alat (BAP)',
  aiChat: 'Konsultasi Teknis AI Elektromedis',
};

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  currentTeknisi,
  onLogout,
  onOpenQrScanner,
  onOpenSyncModal,
  notifications = [],
  onOpenNotifications,
  isSyncing = false,
  theme = 'dark',
  toggleTheme,
  onOpenMobileMenu,
  onQuickSearch,
}) => {
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');

  const unreadCount = (notifications || []).filter((n) => !n?.isRead).length;
  const isLight = theme === 'light';
  const firstName =
    currentTeknisi.username === 'user'
      ? 'Petugas Ruangan'
      : currentTeknisi.namaLengkap.split(' ')[0];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickQuery.trim();
    if (!trimmed) return;
    if (onQuickSearch) {
      onQuickSearch(trimmed);
    } else {
      setActiveTab('inventaris');
    }
  };

  return (
    <header className="sticky top-3 z-40 w-full">
      <div className="v32-glass-card rounded-2xl px-4 sm:px-5 py-2.5 sm:py-3">
        <div className="flex items-center justify-between gap-4">
          {/* Zone 1: Mobile Menu Trigger + Greeting & Context */}
          <div className="flex items-center gap-3 min-w-0">
            {onOpenMobileMenu && (
              <button
                id="btn-mobile-sidebar-toggle"
                type="button"
                onClick={onOpenMobileMenu}
                aria-label="Buka Menu Navigasi"
                className={`flex lg:hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                  isLight
                    ? 'border-slate-200 bg-slate-100 text-slate-800 hover:bg-slate-200'
                    : 'border-white/10 bg-white/5 text-white hover:bg-white/10'
                }`}
              >
                <Menu className="h-5 w-5" />
              </button>
            )}

            <div className="min-w-0">
              <h1
                className={`text-sm sm:text-base font-bold tracking-tight truncate ${
                  isLight ? 'text-slate-900' : 'text-white'
                }`}
              >
                Hi, {firstName}. Selamat datang kembali
              </h1>
              <p
                className={`text-[11px] sm:text-xs truncate ${
                  isLight ? 'text-slate-500' : 'text-zinc-400'
                }`}
              >
                {TAB_TITLES[activeTab]}
              </p>
            </div>
          </div>

          {/* Zone 2 & 3: Quick Search + Compact Utility Actions + Profile */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Functional Quick Search (Jumps to Inventaris with Filter) */}
            <form onSubmit={handleSearchSubmit} className="hidden md:flex relative w-52 lg:w-64">
              <Search
                className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 ${
                  isLight ? 'text-slate-400' : 'text-zinc-400'
                }`}
              />
              <input
                id="input-header-quick-search"
                type="text"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="Cari alat, ruangan, SN..."
                className={`w-full rounded-xl border py-2 pl-8 pr-3 text-xs transition-colors focus:outline-none ${
                  isLight
                    ? 'border-slate-200 bg-slate-50 text-slate-900 placeholder-slate-400 focus:border-orange-500 focus:bg-white'
                    : 'border-white/10 bg-white/[0.04] text-white placeholder-zinc-500 focus:border-orange-500/60 focus:bg-white/[0.07]'
                }`}
              />
            </form>

            {/* Quick Scan QR */}
            <button
              id="btn-nav-qr-scan"
              type="button"
              onClick={onOpenQrScanner}
              title="Pindai QR / Barcode Alkes"
              className={`hidden sm:flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                isLight
                  ? 'border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100'
                  : 'border-orange-500/25 bg-orange-500/10 text-orange-300 hover:bg-orange-500/20'
              }`}
            >
              <QrCode className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">Scan QR</span>
            </button>

            {/* Quick Sync Button */}
            <button
              id="btn-nav-sync-sheets"
              type="button"
              onClick={onOpenSyncModal}
              title="Sinkronisasi Google Spreadsheet & Multi-Device"
              className={`flex h-9 w-9 sm:w-auto sm:px-3 items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                isSyncing
                  ? isLight
                    ? 'border-emerald-400 bg-emerald-50 text-emerald-700'
                    : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : isLight
                  ? 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  : 'border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.08] hover:text-white'
              }`}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${
                  isSyncing ? 'animate-spin text-emerald-500' : 'text-emerald-500'
                }`}
              />
              <span className="hidden xl:inline">Sinkron</span>
            </button>

            {/* Theme Toggle (Light / Dark) */}
            {toggleTheme && (
              <button
                id="btn-nav-theme-toggle"
                type="button"
                onClick={toggleTheme}
                title={isLight ? 'Beralih ke Mode Gelap' : 'Beralih ke Mode Terang'}
                className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-all shrink-0 cursor-pointer ${
                  isLight
                    ? 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    : 'border-white/10 bg-white/[0.04] text-amber-300 hover:bg-white/[0.08]'
                }`}
              >
                {isLight ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              </button>
            )}

            {/* Notification Bell */}
            <div className="relative">
              <button
                id="btn-nav-notifications"
                type="button"
                onClick={() => {
                  setShowNotifMenu(!showNotifMenu);
                  setShowProfileMenu(false);
                  if (onOpenNotifications) onOpenNotifications();
                }}
                title="Notifikasi & Peringatan Sistem"
                className={`relative flex h-9 w-9 items-center justify-center rounded-xl border transition-all shrink-0 cursor-pointer ${
                  isLight
                    ? 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    : 'border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-orange-600 px-1 text-[10px] font-bold text-white tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Dropdown Menu */}
              {showNotifMenu && (
                <div
                  id="notifications-dropdown-menu"
                  className={`absolute right-0 mt-2 w-80 sm:w-96 origin-top-right rounded-2xl border p-3 shadow-2xl z-50 ${
                    isLight
                      ? 'border-slate-200 bg-white text-slate-900 shadow-slate-400/20'
                      : 'border-white/10 bg-[#171210]/95 text-white backdrop-blur-xl'
                  }`}
                >
                  <div
                    className={`flex items-center justify-between border-b pb-2 mb-2 ${
                      isLight ? 'border-slate-200' : 'border-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <Bell className="h-4 w-4 text-orange-500" />
                      <span className="text-xs font-bold">Pusat Notifikasi</span>
                    </div>
                    <span className="text-[11px] font-mono text-zinc-400 tabular-nums">
                      {notifications.length} riwayat
                    </span>
                  </div>

                  <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                    {notifications.length === 0 ? (
                      <div className="py-6 text-center text-xs text-zinc-500">
                        Belum ada notifikasi baru.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`rounded-xl border p-2.5 text-xs ${
                            n.type === 'perbaikan'
                              ? isLight
                                ? 'border-orange-200 bg-orange-50 text-orange-950'
                                : 'border-orange-500/30 bg-orange-950/30 text-orange-200'
                              : n.type === 'penarikan_bap'
                              ? isLight
                                ? 'border-red-200 bg-red-50 text-red-950'
                                : 'border-red-500/30 bg-red-950/30 text-red-200'
                              : n.type === 'sync'
                              ? isLight
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                                : 'border-emerald-500/30 bg-emerald-950/30 text-emerald-200'
                              : isLight
                              ? 'border-slate-200 bg-slate-50 text-slate-800'
                              : 'border-white/10 bg-white/[0.03] text-zinc-300'
                          }`}
                        >
                          <div className="flex items-center justify-between font-semibold text-[11px] mb-1">
                            <span className="truncate">{n.title}</span>
                            <span className="text-[10px] font-mono text-zinc-400 tabular-nums shrink-0 ml-2">
                              {new Date(n.timestamp).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          <p className="text-[11px] leading-relaxed opacity-90">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Dropdown */}
            <div className="relative">
              <button
                id="btn-nav-profile-menu"
                type="button"
                onClick={() => {
                  setShowProfileMenu(!showProfileMenu);
                  setShowNotifMenu(false);
                }}
                className={`flex items-center gap-2 rounded-xl border p-1 pr-2 transition-all text-left cursor-pointer ${
                  isLight
                    ? 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800'
                    : 'border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-zinc-200'
                }`}
              >
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-bold text-xs text-white ${currentTeknisi.avatarColor}`}
                >
                  {currentTeknisi.namaLengkap.charAt(0)}
                </div>
                <span className="hidden xl:block text-xs font-semibold truncate max-w-[110px]">
                  {firstName}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
              </button>

              {showProfileMenu && (
                <div
                  id="profile-dropdown-popup"
                  className={`absolute right-0 mt-2 w-72 origin-top-right rounded-2xl border p-3.5 shadow-2xl z-50 ${
                    isLight
                      ? 'border-slate-200 bg-white text-slate-800 shadow-slate-300/30'
                      : 'border-white/10 bg-[#171210]/95 text-zinc-100 backdrop-blur-xl'
                  }`}
                >
                  <div
                    className={`border-b pb-3 ${
                      isLight ? 'border-slate-200' : 'border-white/10'
                    }`}
                  >
                    <p className="text-[11px] font-semibold text-orange-500">
                      {currentTeknisi.role === 'admin'
                        ? 'Admin · Teknisi Elektromedis'
                        : 'Petugas Ruangan'}
                    </p>
                    <p
                      className={`text-sm font-bold mt-0.5 ${
                        isLight ? 'text-slate-900' : 'text-white'
                      }`}
                    >
                      {currentTeknisi.namaLengkap}
                    </p>
                    <p className="text-[11px] mt-1 text-zinc-400">{currentTeknisi.jabatan}</p>
                    {currentTeknisi.email && (
                      <p className="text-[10px] text-orange-400 font-mono mt-1 truncate">
                        {currentTeknisi.email}
                      </p>
                    )}
                  </div>

                  {toggleTheme && (
                    <div
                      className={`py-2 border-b ${
                        isLight ? 'border-slate-200' : 'border-white/10'
                      }`}
                    >
                      <button
                        id="btn-profile-toggle-theme"
                        type="button"
                        onClick={toggleTheme}
                        className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                          isLight ? 'text-slate-700 hover:bg-slate-100' : 'text-zinc-300 hover:bg-white/5'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          {isLight ? (
                            <Sun className="h-4 w-4 text-amber-500" />
                          ) : (
                            <Moon className="h-4 w-4 text-orange-400" />
                          )}
                          <span>Tema Tampilan</span>
                        </span>
                        <span className="text-[11px] text-zinc-400">
                          {isLight ? 'Mode Terang' : 'Mode Gelap'}
                        </span>
                      </button>
                    </div>
                  )}

                  <div className="pt-2">
                    <button
                      id="btn-logout"
                      type="button"
                      onClick={() => {
                        setShowProfileMenu(false);
                        onLogout();
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Keluar (Logout)</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
