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
import { TypewriterText } from './TypewriterText';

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
  dashboard: 'RINGKASAN OPERASIONAL & KESIAPAN ALAT',
  inventaris: 'DATABASE INVENTARIS ALAT KESEHATAN',
  pemeliharaan: 'JADWAL & RIWAYAT PEMELIHARAAN (PPM)',
  perbaikan: 'FORMULIR & TINDAK LANJUT PERBAIKAN',
  permintaanBarang: 'PERMINTAAN BARANG / ALKES MENDESAK',
  beritaAcara: 'ARSIP BERITA ACARA PENARIKAN (BAP)',
  aiChat: 'KONSULTASI TEKNIS AI ELEKTROMEDIS',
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
  theme = 'light',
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
      ? 'PETUGAS'
      : currentTeknisi.namaLengkap.split(' ')[0].toUpperCase();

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

  const todayFormatted = new Date()
    .toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
    .toUpperCase();

  return (
    <header className="sticky top-3 z-40 w-full">
      <div className="nb-yellow-bar px-3.5 sm:px-5 py-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4">
          {/* Zone 1: Mobile Menu Trigger + Neo-Brutalist Greeting & Black Highlight Badge */}
          <div className="flex items-center gap-3 min-w-0 w-full sm:w-auto sm:flex-1">
            {onOpenMobileMenu && (
              <button
                id="btn-mobile-sidebar-toggle"
                type="button"
                onClick={onOpenMobileMenu}
                aria-label="Buka Menu Navigasi"
                className="flex lg:hidden h-10 w-10 shrink-0 items-center justify-center rounded-sm border-2 border-black bg-white text-black shadow-[3px_3px_0_#000] hover:bg-zinc-100 transition-colors cursor-pointer"
              >
                <Menu className="h-5 w-5" />
              </button>
            )}

            <div className="min-w-0 flex-1">
              <p
                className={`font-mono text-[10px] font-extrabold uppercase tracking-widest truncate ${
                  isLight ? 'text-black' : 'text-[#FFE135]'
                }`}
              >
                CONTROL ROOM · {todayFormatted}
              </p>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 sm:gap-2">
                <h1
                  className={`text-sm sm:text-lg font-black uppercase tracking-wide ${
                    isLight ? 'text-black' : 'text-white'
                  }`}
                >
                  <TypewriterText
                    text={`HAI, ${firstName}`}
                    speedMs={38}
                    cursorClassName={isLight ? 'bg-black' : 'bg-[#FFE135]'}
                    keepCursorOnComplete={false}
                  />
                </h1>
                <span className="nb-black-highlight inline-flex items-center px-2 py-0.5 text-[10px] sm:text-xs font-mono font-black uppercase tracking-wide border border-black max-w-full">
                  <TypewriterText
                    text={TAB_TITLES[activeTab]}
                    speedMs={24}
                    delayMs={180}
                    cursorClassName="bg-[#FFE135]"
                    keepCursorOnComplete={true}
                  />
                </span>
              </div>
            </div>
          </div>

          {/* Zone 2 & 3: Search + Crisp Square Utility Actions + Profile */}
          <div className="flex items-center justify-end gap-2 sm:gap-2.5 shrink-0 w-full sm:w-auto">
            {/* Functional Quick Search */}
            <form onSubmit={handleSearchSubmit} className="hidden md:flex relative w-48 lg:w-60">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-black" />
              <input
                id="input-header-quick-search"
                type="text"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="CARI ALAT, RUANG, SN..."
                className="w-full rounded-sm border-2 border-black bg-white py-1.5 pl-8 pr-3 font-mono text-[11px] font-bold uppercase text-black placeholder-zinc-500 shadow-[3px_3px_0_#000] focus:outline-none"
              />
            </form>

            {/* Quick Scan QR */}
            <button
              id="btn-nav-qr-scan"
              type="button"
              onClick={onOpenQrScanner}
              title="Pindai QR / Barcode Alkes"
              className="hidden sm:flex h-9 items-center gap-1.5 rounded-sm border-2 border-black bg-white px-3 font-mono text-[11px] font-extrabold uppercase text-black shadow-[3px_3px_0_#000] hover:bg-[#4DEEEA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <QrCode className="h-3.5 w-3.5 text-black" />
              <span className="hidden xl:inline text-black">SCAN QR</span>
            </button>

            {/* Quick Sync Button */}
            <button
              id="btn-nav-sync-sheets"
              type="button"
              onClick={onOpenSyncModal}
              title="Sinkronisasi Google Spreadsheet & Multi-Device"
              className={`flex h-9 w-9 sm:w-auto sm:px-3 items-center justify-center gap-1.5 rounded-sm border-2 border-black font-mono text-[11px] font-extrabold uppercase text-black shadow-[3px_3px_0_#000] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isSyncing ? 'bg-[#4DEEEA]' : 'bg-white hover:bg-[#4DEEEA]'
              }`}
            >
              <RefreshCw className={`h-3.5 w-3.5 text-black ${isSyncing ? 'animate-spin' : ''}`} />
              <span className="hidden xl:inline text-black">SINKRON</span>
            </button>

            {/* Theme Toggle (Light / Dark) */}
            {toggleTheme && (
              <button
                id="btn-nav-theme-toggle"
                type="button"
                onClick={toggleTheme}
                title={isLight ? 'Beralih ke Mode Gelap' : 'Beralih ke Mode Terang'}
                className="flex h-9 w-9 items-center justify-center rounded-sm border-2 border-black bg-white text-black shadow-[3px_3px_0_#000] hover:bg-[#A78BFA] transition-colors shrink-0 cursor-pointer"
              >
                {isLight ? <Moon className="h-4 w-4 text-black" /> : <Sun className="h-4 w-4 text-black" />}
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
                className="relative flex h-9 w-9 items-center justify-center rounded-sm border-2 border-black bg-white text-black shadow-[3px_3px_0_#000] hover:bg-[#FF5CA8] transition-colors shrink-0 cursor-pointer"
              >
                <Bell className="h-4 w-4 text-black" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-sm border border-black bg-[#FF5CA8] px-1 font-mono text-[10px] font-black text-black tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Dropdown Menu */}
              {showNotifMenu && (
                <div
                  id="notifications-dropdown-menu"
                  className={`absolute right-0 mt-2 w-80 sm:w-96 origin-top-right rounded-sm border-[2.5px] border-black p-3 shadow-[6px_6px_0_#000] z-50 ${
                    isLight ? 'bg-white text-black' : 'bg-zinc-900 text-white border-[#FFE135]'
                  }`}
                >
                  <div
                    className={`flex items-center justify-between border-b-2 pb-2 mb-2 ${
                      isLight ? 'border-black' : 'border-white/20'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <Bell className="h-4 w-4 text-black dark:text-[#FFE135]" />
                      <span className="font-mono text-xs font-black uppercase">PUSAT NOTIFIKASI</span>
                    </div>
                    <span className="text-[11px] font-mono font-bold text-zinc-600 dark:text-zinc-300 tabular-nums">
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
                          className={`rounded-sm border-2 border-black p-2.5 text-xs ${
                            n.type === 'perbaikan'
                              ? 'bg-[#FFE135] text-black'
                              : n.type === 'penarikan_bap'
                              ? 'bg-[#FF5CA8] text-black'
                              : n.type === 'sync'
                              ? 'bg-[#4DEEEA] text-black'
                              : isLight
                              ? 'bg-[#FBFBF8] text-black'
                              : 'bg-zinc-800 text-white'
                          }`}
                        >
                          <div className="flex items-center justify-between font-bold text-[11px] mb-1">
                            <span className="truncate">{n.title}</span>
                            <span className="text-[10px] font-mono tabular-nums shrink-0 ml-2">
                              {new Date(n.timestamp).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          <p className="text-[11px] leading-relaxed">{n.message}</p>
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
                className="flex items-center gap-2 rounded-sm border-2 border-black bg-white p-1 pr-2 text-left text-black shadow-[3px_3px_0_#000] hover:bg-zinc-100 transition-colors cursor-pointer"
              >
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-sm border border-black bg-[#0A0A0A] font-mono font-black text-xs text-[#FFE135]">
                  {currentTeknisi.namaLengkap.charAt(0).toUpperCase()}
                </div>
                <span className="hidden xl:block font-mono text-[11px] font-extrabold uppercase text-black truncate max-w-[110px]">
                  {firstName}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-black" />
              </button>

              {showProfileMenu && (
                <div
                  id="profile-dropdown-popup"
                  className={`absolute right-0 mt-2 w-72 origin-top-right rounded-sm border-[2.5px] border-black p-3.5 shadow-[6px_6px_0_#000] z-50 ${
                    isLight ? 'bg-white text-black' : 'bg-zinc-900 text-white border-[#FFE135]'
                  }`}
                >
                  <div
                    className={`border-b-2 pb-3 ${
                      isLight ? 'border-black' : 'border-white/20'
                    }`}
                  >
                    <p className="font-mono text-[10px] font-extrabold uppercase tracking-wider text-zinc-600 dark:text-[#FFE135]">
                      {currentTeknisi.role === 'admin'
                        ? 'ADMIN · TEKNISI ELEKTROMEDIS'
                        : 'PETUGAS RUANGAN'}
                    </p>
                    <p className="text-sm font-black uppercase mt-0.5">
                      {currentTeknisi.namaLengkap}
                    </p>
                    <p className="text-[11px] mt-1 font-medium text-zinc-600 dark:text-zinc-300">
                      {currentTeknisi.jabatan}
                    </p>
                    {currentTeknisi.email && (
                      <p className="text-[10px] font-mono font-bold mt-1 truncate">
                        {currentTeknisi.email}
                      </p>
                    )}
                  </div>

                  {toggleTheme && (
                    <div
                      className={`py-2 border-b-2 ${
                        isLight ? 'border-black' : 'border-white/20'
                      }`}
                    >
                      <button
                        id="btn-profile-toggle-theme"
                        type="button"
                        onClick={toggleTheme}
                        className={`flex w-full items-center justify-between rounded-sm px-2.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                          isLight ? 'text-black hover:bg-[#FFE135]' : 'text-white hover:bg-white/10'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          {isLight ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4 text-[#FFE135]" />}
                          <span>Tema Tampilan</span>
                        </span>
                        <span className="font-mono text-[11px] font-bold">
                          {isLight ? 'TERANG' : 'GELAP'}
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
                      className="flex w-full items-center gap-2 rounded-sm border-2 border-black bg-[#FF5CA8] px-3 py-2 font-mono text-xs font-black uppercase text-black shadow-[2px_2px_0_#000] hover:bg-pink-400 transition-colors cursor-pointer"
                    >
                      <LogOut className="h-4 w-4 text-black" />
                      <span className="text-black">KELUAR (LOGOUT)</span>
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
