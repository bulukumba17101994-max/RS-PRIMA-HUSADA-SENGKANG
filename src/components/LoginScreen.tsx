import React, { useState } from 'react';
import { Shield, Lock, User, Activity, CheckCircle2, AlertTriangle, Sun, Moon, ArrowRight } from 'lucide-react';
import { DAFTAR_TEKNISI, Teknisi } from '../types';
import { unlockAudio } from '../utils/soundAlerts';
import { requestNotificationPermission } from '../utils/notificationService';
import { TypewriterText } from './TypewriterText';

interface LoginScreenProps {
  onLoginSuccess: (teknisi: Teknisi) => void;
  theme?: 'light' | 'dark';
  toggleTheme?: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onLoginSuccess,
  theme = 'light',
  toggleTheme,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const isLight = theme === 'light';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsLoading(true);

    unlockAudio();
    requestNotificationPermission().catch(() => {});

    setTimeout(() => {
      const cleanUser = username.trim().toLowerCase();
      const cleanPass = password.trim();

      const user = DAFTAR_TEKNISI[cleanUser];
      if (user && (cleanPass === cleanUser || (cleanUser === 'user' && cleanPass === 'user'))) {
        onLoginSuccess(user);
      } else {
        setErrorMsg('Username atau Password salah. Silakan periksa kembali kredensial Anda.');
        setIsLoading(false);
      }
    }, 400);
  };

  return (
    <div
      id="login-screen-wrapper"
      className={`min-h-screen w-full flex items-center justify-center p-4 sm:p-6 transition-colors relative ${
        isLight ? 'text-black' : 'text-zinc-100'
      }`}
      style={{
        backgroundColor: isLight ? '#FBFBF8' : '#101010',
        backgroundImage: isLight
          ? 'linear-gradient(to right, rgba(0,0,0,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,0,0,0.06) 1px, transparent 1px)'
          : 'linear-gradient(to right, rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.05) 1px, transparent 1px)',
        backgroundSize: '28px 28px',
      }}
    >
      {/* Decorative Neo-Brutalist Corner Blocks */}
      <div className="pointer-events-none fixed top-0 right-0 h-28 w-28 bg-[#FFE135] border-l-[3px] border-b-[3px] border-black hidden md:block" />
      <div className="pointer-events-none fixed bottom-0 left-0 h-20 w-20 bg-[#4DEEEA] border-r-[3px] border-t-[3px] border-black hidden md:block" />

      {/* Theme Toggle Button in Corner */}
      {toggleTheme && (
        <div className="absolute top-4 right-4 z-20">
          <button
            id="btn-login-theme-toggle"
            type="button"
            onClick={toggleTheme}
            title={isLight ? 'Ganti ke Mode Gelap' : 'Ganti ke Mode Terang'}
            className={`flex items-center gap-2 rounded-sm border-2 border-black px-3.5 py-2 font-mono text-xs font-extrabold uppercase shadow-[3px_3px_0_#000] transition-all cursor-pointer ${
              isLight
                ? 'bg-white text-black hover:bg-[#FFE135]'
                : 'bg-zinc-900 text-[#FFE135] border-[#FFE135] hover:bg-zinc-800'
            }`}
          >
            {isLight ? (
              <>
                <Moon className="h-4 w-4 text-black" />
                <span>MODE GELAP</span>
              </>
            ) : (
              <>
                <Sun className="h-4 w-4 text-[#FFE135]" />
                <span>MODE TERANG</span>
              </>
            )}
          </button>
        </div>
      )}

      <div className="relative w-full max-w-md z-10">
        {/* Main Neo-Brutalist Card */}
        <div
          id="login-card"
          className={`overflow-hidden rounded-sm border-[3px] transition-all ${
            isLight
              ? 'border-black bg-white shadow-[8px_8px_0_#000]'
              : 'border-[#FFE135] bg-zinc-900 shadow-[8px_8px_0_#000]'
          }`}
        >
          {/* Neo-Brutalist Electric Yellow Header Banner */}
          <div className="relative bg-[#FFE135] p-6 text-center text-black border-b-[3px] border-black">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-sm bg-[#0A0A0A] border-2 border-black shadow-[4px_4px_0_#000]">
              <Activity className="h-8 w-8 text-[#FFE135]" />
            </div>

            <div className="nb-black-highlight inline-flex items-center gap-1.5 rounded-sm bg-black px-3 py-1 font-mono text-[10px] font-black text-[#FFE135] uppercase tracking-widest border border-black mb-2">
              <span className="h-2 w-2 bg-[#FFE135] inline-block" />
              IPSRS ELEKTROMEDIS & PELAYANAN
            </div>

            <h1 className="text-lg sm:text-xl font-black uppercase tracking-tight text-black min-h-[1.75rem]">
              <TypewriterText
                text="SIM-ALKES RS PRIMA HUSADA SENGKANG"
                speedMs={34}
                cursorClassName="bg-black"
                keepCursorOnComplete={false}
              />
            </h1>
            <p className="font-mono text-[11px] text-black font-bold mt-1.5 min-h-[1.15rem]">
              <TypewriterText
                phrases={[
                  'Sengkang, Sulawesi Selatan',
                  'Sistem Informasi Manajemen Elektromedis',
                  'Inventaris, PPM & Kalibrasi Terpadu',
                ]}
                speedMs={38}
                deleteSpeedMs={20}
                pauseMs={2200}
                delayMs={900}
                loop={true}
                keepCursorOnComplete={true}
                cursorClassName="bg-black"
              />
            </p>
          </div>

          <div className="p-6">
            {/* Error Message */}
            {errorMsg && (
              <div
                id="login-error-alert"
                className="mb-4 flex items-center gap-2 rounded-sm border-2 border-black bg-[#FF5CA8] p-3 text-xs font-bold text-black shadow-[3px_3px_0_#000]"
              >
                <AlertTriangle className="h-4 w-4 shrink-0 text-black" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="input-username"
                  className={`block font-mono text-xs font-extrabold uppercase tracking-wider mb-1.5 ${
                    isLight ? 'text-black' : 'text-white'
                  }`}
                >
                  Username
                </label>
                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-black dark:text-zinc-300">
                    <User className="h-4 w-4" />
                  </div>
                  <input
                    id="input-username"
                    type="text"
                    required
                    autoFocus
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Masukkan username"
                    className={`w-full rounded-sm border-2 py-2.5 pl-10 pr-3 text-sm font-bold focus:outline-none ${
                      isLight
                        ? 'border-black bg-white text-black placeholder-zinc-500 shadow-[3px_3px_0_#000]'
                        : 'border-white/40 bg-zinc-950 text-white placeholder-zinc-500 focus:border-[#FFE135]'
                    }`}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="input-password"
                  className={`block font-mono text-xs font-extrabold uppercase tracking-wider mb-1.5 ${
                    isLight ? 'text-black' : 'text-white'
                  }`}
                >
                  Password
                </label>
                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-black dark:text-zinc-300">
                    <Lock className="h-4 w-4" />
                  </div>
                  <input
                    id="input-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password"
                    className={`w-full rounded-sm border-2 py-2.5 pl-10 pr-3 text-sm font-bold focus:outline-none ${
                      isLight
                        ? 'border-black bg-white text-black placeholder-zinc-500 shadow-[3px_3px_0_#000]'
                        : 'border-white/40 bg-zinc-950 text-white placeholder-zinc-500 focus:border-[#FFE135]'
                    }`}
                  />
                </div>
              </div>

              <button
                id="btn-submit-login"
                type="submit"
                disabled={isLoading}
                className="nb-btn-yellow mt-2 flex w-full items-center justify-center gap-2 py-3 text-sm uppercase tracking-wide disabled:opacity-50 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Activity className="h-4 w-4 animate-spin text-black" />
                    <span>MEMVERIFIKASI AKSES...</span>
                  </>
                ) : (
                  <>
                    <Shield className="h-4 w-4 text-black" />
                    <span>MASUK KE SISTEM</span>
                    <ArrowRight className="h-4 w-4 text-black" />
                  </>
                )}
              </button>
            </form>

            {/* Hospital Security Badge */}
            <div
              className={`mt-6 flex items-center justify-center gap-2 border-t-2 pt-4 font-mono text-[10px] font-bold uppercase ${
                isLight ? 'border-black text-black' : 'border-white/20 text-zinc-400'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-[#4DEEEA]" />
              <span>TERENKRIPSI · RS PRIMA HUSADA SENGKANG</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginScreen;
