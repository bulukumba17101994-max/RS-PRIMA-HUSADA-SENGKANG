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
  ChevronRight,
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
    { id: 'dashboard', label: 'Dashboard', icon: Activity },
    { id: 'inventaris', label: 'Inventaris Alkes', icon: Layers },
    { id: 'pemeliharaan', label: 'Pemeliharaan (PPM)', icon: FileCheck2 },
    { id: 'perbaikan', label: 'Form Perbaikan', icon: Wrench },
    { id: 'permintaanBarang', label: 'Permintaan Barang', icon: ClipboardList },
    { id: 'beritaAcara', label: 'Berita Acara (BAP)', icon: FileText },
    { id: 'aiChat', label: 'AI Elektromedis', icon: Bot },
  ];

  const handleSelectTab = (tab: TabMenuType) => {
    setActiveTab(tab);
    onCloseMobile();
  };

  const sidebarContent = (
    <aside className="v32-sidebar flex h-full w-64 flex-col justify-between rounded-2xl p-4 text-white select-none">
      {/* Top Section: Brand + Navigation */}
      <div className="space-y-5 overflow-y-auto pr-0.5">
        {/* Brand Lockup */}
        <button
          id="brand-logo-button"
          type="button"
          onClick={() => handleSelectTab('dashboard')}
          className="flex w-full items-center gap-3 rounded-xl px-1.5 py-1 text-left transition-opacity hover:opacity-90 cursor-pointer"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-600 p-1.5 shadow-lg shadow-orange-950/50">
            <img
              src="/logo-app.svg"
              alt="Logo SIM-ALKES"
              className="h-full w-full object-contain brightness-110"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="min-w-0">
            <span className="block text-base font-extrabold tracking-tight text-white whitespace-nowrap">
              SIM-ALKES
            </span>
            <span className="v32-sidebar-muted block text-[10px] font-medium leading-tight text-white/75">
              RS PRIMA HUSADA SENGKANG
            </span>
          </div>
        </button>

        {/* Primary Menu */}
        <div>
          <p className="v32-sidebar-subtle px-2.5 mb-2 text-[11px] font-semibold tracking-wide text-white/45">
            Menu Utama
          </p>
          <nav className="space-y-1" aria-label="Navigasi Utama">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  id={`nav-tab-${item.id}`}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  className={`group flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition-all duration-150 whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-orange-500/25 via-amber-500/15 to-transparent text-white border border-orange-400/35 shadow-sm'
                      : 'text-white/70 hover:bg-white/[0.06] hover:text-white border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`h-4 w-4 shrink-0 transition-colors ${
                        isActive ? 'text-orange-400' : 'text-white/60 group-hover:text-white'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {isActive && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-orange-400" />}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Quick Actions Section */}
        <div className="border-t border-white/10 pt-4">
          <p className="v32-sidebar-subtle px-2.5 mb-2 text-[11px] font-semibold tracking-wide text-white/45">
            Utilitas Cepat
          </p>
          <div className="space-y-1">
            <button
              id="btn-sidebar-qr-scan"
              type="button"
              onClick={() => {
                onCloseMobile();
                onOpenQrScanner();
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-white/75 hover:bg-white/[0.06] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              <QrCode className="h-4 w-4 shrink-0 text-orange-400" />
              <span>Scan QR Alkes</span>
            </button>

            <button
              id="btn-sidebar-sync-sheets"
              type="button"
              onClick={() => {
                onCloseMobile();
                onOpenSyncModal();
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-white/75 hover:bg-white/[0.06] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              <RefreshCw
                className={`h-4 w-4 shrink-0 text-emerald-400 ${isSyncing ? 'animate-spin' : ''}`}
              />
              <span>{isSyncing ? 'Menyinkronkan...' : 'Sinkronisasi Sheet'}</span>
            </button>

            {isAdminOrTeknisi && onOpenRuanganModal && (
              <button
                id="btn-sidebar-kelola-ruangan"
                type="button"
                onClick={() => {
                  onCloseMobile();
                  onOpenRuanganModal();
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-white/75 hover:bg-white/[0.06] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
              >
                <Building2 className="h-4 w-4 shrink-0 text-amber-400" />
                <span>Kelola Ruangan</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Section: Mini Summary Metric Card + User Footer */}
      <div className="mt-4 space-y-3 pt-3 border-t border-white/10">
        {/* Mini Live Summary Card (inspired by V32 bottom sidebar widget) */}
        <div className="rounded-xl bg-black/30 border border-white/10 p-3">
          <div className="flex items-center justify-between text-[11px] text-white/65">
            <span className="v32-sidebar-muted font-medium">Total Aset Medis</span>
            <span className="flex items-center gap-0.5 font-semibold text-emerald-400 tabular-nums">
              <TrendingUp className="h-3 w-3" />
              {persenBaik}% Baik
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-mono text-xl font-bold text-white tabular-nums">
              {totalAlkes.toLocaleString('id-ID')}
            </span>
            <span className="v32-sidebar-subtle text-[11px] text-white/55 tabular-nums">
              {totalRuangan} Ruangan
            </span>
          </div>
          {/* Mini 7-bar orange indicator */}
          <div className="mt-2.5 flex items-end gap-1 h-5" aria-hidden="true">
            {[45, 70, 55, 85, 65, 92, Math.max(25, persenBaik)].map((val, idx) => (
              <div
                key={idx}
                className="flex-1 rounded-sm bg-gradient-to-t from-orange-600/70 to-amber-400"
                style={{ height: `${val}%` }}
              />
            ))}
          </div>
        </div>

        {/* User Row & Logout */}
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-bold text-xs text-white ${currentTeknisi.avatarColor}`}
            >
              {currentTeknisi.namaLengkap.charAt(0)}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">
                {currentTeknisi.namaLengkap.split(' ')[0]}
              </p>
              <p className="v32-sidebar-subtle text-[10px] text-white/55 truncate">
                {currentTeknisi.role === 'admin' ? 'Admin IPSRS' : 'Petugas Ruangan'}
              </p>
            </div>
          </div>

          <button
            id="btn-sidebar-logout"
            type="button"
            onClick={onLogout}
            title="Keluar dari Aplikasi"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/5 text-white/70 hover:bg-red-500/20 hover:text-red-300 transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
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
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full p-3">
            {sidebarContent}
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Tutup Menu"
              className="ml-2 flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-900/90 text-white border border-white/15"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}
    </>
  );
};
