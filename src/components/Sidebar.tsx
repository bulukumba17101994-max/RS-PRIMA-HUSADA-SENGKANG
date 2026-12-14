import React from 'react';
import {
  Activity,
  Layers,
  FileCheck2,
  Wrench,
  FileText,
  Bot,
  QrCode,
  RefreshCw,
  Building2,
  LogOut,
  X,
  TrendingUp,
  ClipboardList,
} from 'lucide-react';
import { TabMenuType, Teknisi } from '../types';

interface SidebarProps {
  activeTab: TabMenuType;
  setActiveTab: (tab: TabMenuType) => void;
  currentTeknisi: Teknisi;
  onLogout: () => void;
  onOpenQrScanner: () => void;
  onOpenSyncModal: () => void;
  onOpenRuanganModal?: () => void;
  isSyncing?: boolean;
  totalAlkes: number;
  baikAlkes: number;
  totalRuangan: number;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  currentTeknisi,
  onLogout,
  onOpenQrScanner,
  onOpenSyncModal,
  onOpenRuanganModal,
  isSyncing = false,
  totalAlkes,
  baikAlkes,
  totalRuangan,
  isMobileOpen,
  onCloseMobile,
}) => {
  const isAdminOrTeknisi =
    currentTeknisi.role === 'admin' ||
    (currentTeknisi.role as string) === 'teknisi' ||
    currentTeknisi.username !== 'user';

  const persenBaik = totalAlkes > 0 ? Math.round((baikAlkes / totalAlkes) * 100) : 0;

  const navItems: Array<{ id: TabMenuType; label: string; icon: React.FC<{ className?: string }> }> = [
    { id: 'dashboard', label: 'DASHBOARD', icon: Activity },
    { id: 'inventaris', label: 'INVENTARIS ALKES', icon: Layers },
    { id: 'pemeliharaan', label: 'PEMELIHARAAN PPM', icon: FileCheck2 },
    { id: 'perbaikan', label: 'FORM PERBAIKAN', icon: Wrench },
    { id: 'permintaanBarang', label: 'PERMINTAAN BARANG', icon: ClipboardList },
    { id: 'beritaAcara', label: 'BERITA ACARA (BAP)', icon: FileText },
    { id: 'aiChat', label: 'AI ELEKTROMEDIS', icon: Bot },
  ];

  const handleSelectTab = (tab: TabMenuType) => {
    setActiveTab(tab);
    onCloseMobile();
  };

  const initials = currentTeknisi.namaLengkap
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join('');

  const sidebarContent = (
    <aside className="v32-sidebar flex h-full w-64 flex-col justify-between p-4 text-white select-none">
      {/* Top Section: Brand + Navigation */}
      <div className="space-y-5 overflow-y-auto pr-0.5">
        {/* Neo-Brutalist Brand Lockup */}
        <button
          id="brand-logo-button"
          type="button"
          onClick={() => handleSelectTab('dashboard')}
          className="flex w-full items-center gap-3 rounded-sm px-1 py-1 text-left transition-opacity hover:opacity-90 cursor-pointer"
        >
          <div className="nb-yellow-badge flex h-11 w-11 shrink-0 items-center justify-center rounded-sm bg-[#FFE135] border-2 border-black shadow-[2px_2px_0_#ffffff] font-black text-base text-black">
            S!
          </div>
          <div className="min-w-0">
            <span className="block text-base font-black uppercase tracking-wider text-white whitespace-nowrap">
              SIM-ALKES
            </span>
            <span className="nb-sidebar-yellow-text block text-[10px] font-mono font-bold uppercase tracking-wider leading-tight text-[#FFE135]">
              RS PRIMA HUSADA SENGKANG
            </span>
          </div>
        </button>

        {/* Primary Menu */}
        <div className="border-t border-white/15 pt-4">
          <p className="v32-sidebar-subtle px-1 mb-2.5 font-mono text-[10px] font-bold uppercase tracking-widest text-zinc-400">
            MAIN MENU
          </p>
          <nav className="space-y-1.5" aria-label="Navigasi Utama">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  id={`nav-tab-${item.id}`}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  className={`group flex w-full items-center justify-between gap-2 rounded-sm px-3 py-2.5 text-[11px] font-mono font-extrabold tracking-wide transition-all duration-150 whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'nb-sidebar-active bg-[#FFE135] text-black border-2 border-[#FFE135] shadow-[3px_3px_0_#ffffff]'
                      : 'text-white border-[1.5px] border-white/20 hover:border-[#FFE135] hover:bg-white/[0.06]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`h-4 w-4 shrink-0 transition-colors ${
                        isActive ? 'text-black' : 'text-zinc-300 group-hover:text-[#FFE135]'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {isActive && (
                    <span className="h-2 w-2 shrink-0 bg-black inline-block" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Quick Actions Section */}
        <div className="border-t border-white/15 pt-4">
          <p className="v32-sidebar-subtle px-1 mb-2.5 font-mono text-[10px] font-bold uppercase tracking-widest text-zinc-400">
            WORKSPACE
          </p>
          <div className="space-y-1.5">
            <button
              id="btn-sidebar-qr-scan"
              type="button"
              onClick={() => {
                onCloseMobile();
                onOpenQrScanner();
              }}
              className="flex w-full items-center gap-2.5 rounded-sm border-[1.5px] border-white/20 px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-wide text-white hover:border-[#FFE135] hover:bg-white/[0.06] transition-colors whitespace-nowrap cursor-pointer"
            >
              <QrCode className="h-4 w-4 shrink-0 text-[#FFE135]" />
              <span>SCAN QR ALKES</span>
            </button>

            <button
              id="btn-sidebar-sync-sheets"
              type="button"
              onClick={() => {
                onCloseMobile();
                onOpenSyncModal();
              }}
              className="flex w-full items-center gap-2.5 rounded-sm border-[1.5px] border-white/20 px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-wide text-white hover:border-[#4DEEEA] hover:bg-white/[0.06] transition-colors whitespace-nowrap cursor-pointer"
            >
              <RefreshCw
                className={`h-4 w-4 shrink-0 text-[#4DEEEA] ${isSyncing ? 'animate-spin' : ''}`}
              />
              <span>{isSyncing ? 'MENYINKRONKAN...' : 'SINKRON SHEET'}</span>
            </button>

            {isAdminOrTeknisi && onOpenRuanganModal && (
              <button
                id="btn-sidebar-kelola-ruangan"
                type="button"
                onClick={() => {
                  onCloseMobile();
                  onOpenRuanganModal();
                }}
                className="flex w-full items-center gap-2.5 rounded-sm border-[1.5px] border-white/20 px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-wide text-white hover:border-[#FF5CA8] hover:bg-white/[0.06] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Building2 className="h-4 w-4 shrink-0 text-[#FF5CA8]" />
                <span>KELOLA RUANGAN</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Section: Mini Summary Metric Card + User Footer */}
      <div className="mt-4 space-y-3 pt-3 border-t border-white/15">
        {/* Mini Live Summary Card */}
        <div className="rounded-sm bg-[#121212] border-[1.5px] border-white/25 p-3">
          <div className="flex items-center justify-between text-[10px] font-mono uppercase text-zinc-300">
            <span className="v32-sidebar-muted font-bold">TOTAL ASET MEDIS</span>
            <span className="flex items-center gap-0.5 font-extrabold text-emerald-400 tabular-nums">
              <TrendingUp className="h-3 w-3" />
              {persenBaik}% BAIK
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-mono text-xl font-black text-white tabular-nums">
              {totalAlkes.toLocaleString('id-ID')}
            </span>
            <span className="v32-sidebar-subtle font-mono text-[10px] font-bold uppercase text-zinc-400 tabular-nums">
              {totalRuangan} RUANGAN
            </span>
          </div>
          {/* Mini 7-bar Neo-Brutalist color indicator */}
          <div className="mt-2.5 flex items-end gap-1 h-5" aria-hidden="true">
            {[45, 70, 55, 85, 65, 92, Math.max(25, persenBaik)].map((val, idx) => {
              const barColors = ['bg-[#FFE135]', 'bg-[#FF5CA8]', 'bg-[#4DEEEA]', 'bg-[#A78BFA]', 'bg-[#FFE135]', 'bg-[#4DEEEA]', 'bg-[#FFE135]'];
              return (
                <div
                  key={idx}
                  className={`flex-1 border border-black ${barColors[idx % barColors.length]}`}
                  style={{ height: `${val}%` }}
                />
              );
            })}
          </div>
        </div>

        {/* User Row & Logout (Matches "AK | AHMAD KHAN | ADMIN") */}
        <div className="flex items-center justify-between gap-2 rounded-sm border-[1.5px] border-white/25 bg-[#121212] p-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="nb-yellow-badge flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-[#FFE135] border border-black font-mono font-black text-xs text-black">
              {initials || 'SA'}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-black uppercase tracking-wide text-white truncate">
                {currentTeknisi.namaLengkap.split(' ')[0]}
              </p>
              <p className="v32-sidebar-subtle font-mono text-[10px] font-bold uppercase text-zinc-400 truncate">
                {currentTeknisi.role === 'admin' ? 'ADMIN IPSRS' : 'PETUGAS UNIT'}
              </p>
            </div>
          </div>

          <button
            id="btn-sidebar-logout"
            type="button"
            onClick={onLogout}
            title="Keluar dari Aplikasi"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-white/25 bg-[#1f1f23] text-zinc-200 hover:bg-[#FF5CA8] hover:text-black hover:border-black transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Sticky Floating Sidebar */}
      <div className="hidden lg:block shrink-0">
        <div className="sticky top-4 h-[calc(100vh-2rem)]">{sidebarContent}</div>
      </div>

      {/* Mobile Drawer Overlay */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/75"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full p-3">
            {sidebarContent}
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Tutup Menu"
              className="ml-2 flex h-10 w-10 items-center justify-center rounded-sm bg-[#FFE135] text-black border-2 border-black shadow-[3px_3px_0_#000]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}
    </>
  );
};
