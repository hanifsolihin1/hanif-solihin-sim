/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Home,
  Info,
  Pause,
  Play,
  RotateCcw,
  School,
  Settings,
  Smartphone,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { createGameEngine, GameEngineHandle } from './game/engine';
import { soundEngine } from './game/audio';
import {
  DEFAULT_SETTINGS,
  GameMode,
  GameScreen,
  GameSettings,
  HudSnapshot,
} from './game/types';
import { Minimap } from './components/Minimap';
import { CreditsModal, SettingsModal } from './components/Modals';
import { TouchControls } from './components/TouchControls';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RedmiPhone } from './components/RedmiPhone';
import { LaptopModal } from './components/LaptopModal';
import { SchoolLessonModal } from './components/SchoolLessonModal';

const STORAGE_KEY = 'hanif_solihin_settings_v1';

const HERO_ART = '/assets/aistudio/background_title_screen_534dcda2.jpg';
const RUMAH_ART = '/src/assets/images/mode_rumah_card_1798639765195.jpg';
const SEKOLAH_ART = '/src/assets/images/mode_sekolah_card_1798639765064.jpg';

function loadSavedSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GameEngineHandle | null>(null);

  const [screen, setScreen] = useState<GameScreen>('title');
  const [selectedMode, setSelectedMode] = useState<GameMode>('sekolah');
  const [settings, setSettings] = useState<GameSettings>(() => loadSavedSettings());
  const [showSettings, setShowSettings] = useState(false);
  const [showCredits, setShowCredits] = useState(false);
  const [paused, setPaused] = useState(false);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [laptopOpen, setLaptopOpen] = useState(false);
  const [lessonOpen, setLessonOpen] = useState(false);
  const [showMissions, setShowMissions] = useState(true);
  const [webglError, setWebglError] = useState(false);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [imgFallback, setImgFallback] = useState<Record<string, boolean>>({});
  const [downloadingHtml, setDownloadingHtml] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');

  const downloadSingleHtml = async () => {
    soundEngine.playClick();
    if (downloadingHtml === 'loading') return;
    setDownloadingHtml('loading');
    try {
      const res = await fetch('/hanif-solihin-simulator.html');
      if (!res.ok) throw new Error('Gagal mengunduh file');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Hanif-Solihin-Simulator.html';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      setDownloadingHtml('done');
      window.setTimeout(() => setDownloadingHtml('idle'), 2500);
    } catch {
      setDownloadingHtml('error');
      window.setTimeout(() => setDownloadingHtml('idle'), 3000);
    }
  };

  const ensureEngine = (initialMode: GameMode): GameEngineHandle | null => {
    if (engineRef.current) return engineRef.current;
    const el = canvasMountRef.current;
    if (!el) return null;

    try {
      const handle = createGameEngine(
        el,
        initialMode,
        settings,
        (snapshot) => {
          setHud(snapshot);
        },
        () => {
          setWebglError(true);
        },
        (interactId) => {
          if (interactId === 'home_laptop') {
            setPhoneOpen(false);
            setLaptopOpen(true);
          } else if (interactId === 'school_class') {
            setPhoneOpen(false);
            setLessonOpen(true);
          }
        }
      );
      engineRef.current = handle;
      return handle;
    } catch (err) {
      console.error('Failed to initialize 3D engine:', err);
      setWebglError(true);
      return null;
    }
  };

  // Cleanup Three.js engine on unmount
  useEffect(() => {
    return () => {
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  // Sync settings to engine & localStorage
  useEffect(() => {
    engineRef.current?.setSettings(settings);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  // Sync active/paused/phone flags to engine
  useEffect(() => {
    engineRef.current?.setActive(screen === 'playing');
    engineRef.current?.setPaused(paused || showSettings || showCredits || phoneOpen || laptopOpen || lessonOpen);
    engineRef.current?.setHoldingPhone(phoneOpen);
  }, [screen, paused, showSettings, showCredits, phoneOpen, laptopOpen, lessonOpen]);

  // Global ESC pause & P Redmi 9 shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');
      if (e.key === 'Escape') {
        if (showSettings) {
          setShowSettings(false);
        } else if (showCredits) {
          setShowCredits(false);
        } else if (laptopOpen) {
          soundEngine.playClick();
          setLaptopOpen(false);
        } else if (lessonOpen) {
          soundEngine.playClick();
          setLessonOpen(false);
        } else if (phoneOpen) {
          soundEngine.playClick();
          setPhoneOpen(false);
        } else if (screen === 'playing') {
          soundEngine.playClick();
          setPaused((p) => !p);
        } else if (screen === 'modes') {
          soundEngine.playClick();
          setScreen('title');
        }
      } else if ((e.key === 'p' || e.key === 'P') && !isTyping && screen === 'playing' && !paused && !showSettings && !showCredits && !laptopOpen && !lessonOpen) {
        soundEngine.playClick();
        setPhoneOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, showSettings, showCredits, phoneOpen, laptopOpen, lessonOpen, paused]);

  const startMode = (mode: GameMode) => {
    soundEngine.unlock();
    soundEngine.playModeEnter();
    setSelectedMode(mode);
    setPaused(false);
    setPhoneOpen(false);
    setLaptopOpen(false);
    setLessonOpen(false);
    setWebglError(false);
    setScreen('loading');
    window.setTimeout(() => {
      const existing = engineRef.current;
      if (existing) {
        existing.loadMode(mode);
      } else {
        ensureEngine(mode);
      }
      window.setTimeout(() => {
        setScreen('playing');
      }, 420);
    }, 80);
  };

  const formatRupiah = (amount: number) => {
    return `Rp ${amount.toLocaleString('id-ID')}`;
  };

  const completedCount = hud ? hud.missions.filter((m) => m.done).length : 0;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#090d0f] text-white">
      {/* Dedicated Isolated WebGL 3D Canvas */}
      <div ref={canvasMountRef} className="fixed inset-0 z-0 h-full w-full" />

      {webglError && screen === 'playing' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0d1316] p-6 text-center">
          <div className="max-w-md border border-white/15 bg-[#141c20] p-6">
            <h2 className="font-display text-3xl font-extrabold uppercase">WebGL Tidak Tersedia</h2>
            <p className="mt-2 text-sm text-white/70">
              Perangkat atau browser ini belum mendukung rendering 3D WebGL.
            </p>
            <button
              onClick={() => setScreen('title')}
              className="mt-5 bg-[#3ea35d] px-6 py-2 font-display text-lg font-bold uppercase text-white"
            >
              Kembali
            </button>
          </div>
        </div>
      )}

      {/* =================================================================
          1. GTA-5 STYLE TITLE SCREEN
         ================================================================= */}
      {screen === 'title' && (
        <div className="fixed inset-0 z-30 flex flex-col justify-between overflow-hidden bg-[#090d0f]">
          {/* Animated Key Art Backdrop using user's photo on the right */}
          <div className="absolute inset-0 overflow-hidden bg-[#0a1118]">
            {!imgFallback.hero ? (
              <>
                {/* Soft full-bleed blurred fill for widescreen 16:9 */}
                <img
                  src={HERO_ART}
                  alt=""
                  aria-hidden="true"
                  className="h-full w-full scale-110 object-cover object-center opacity-45 blur-md"
                />
                {/* Crisp portrait showcase aligned right */}
                <img
                  src={HERO_ART}
                  alt="Hanif Solihin Simulator Key Art"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFallback((prev) => ({ ...prev, hero: true }))}
                  className="animate-ken-burns absolute inset-y-0 right-0 h-full w-full object-contain object-right-bottom md:w-[68%] md:object-cover md:object-[50%_20%] md:[mask-image:linear-gradient(to_right,transparent_0%,black_24%)]"
                />
              </>
            ) : (
              <div className="h-full w-full bg-gradient-to-br from-[#2d4a36] via-[#1b2b27] to-[#7c4d24]" />
            )}
            {/* Measured cinematic contrast scrims */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#070a0c]/95 via-[#070a0c]/70 via-40% to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#070a0c]/88 via-transparent to-[#070a0c]/40" />
          </div>

          {/* Top Bar */}
          <div className="relative z-10 flex items-center justify-between px-6 py-5 md:px-12">
            <div className="flex items-center gap-3">
              <div className="h-7 w-1.5 bg-[#3ea35d]" />
              <span className="font-display text-lg font-bold uppercase tracking-[0.22em] text-white/90 gta-text-shadow">
                Edisi Indonesia 3D
              </span>
            </div>
            <div className="flex items-center gap-4 text-xs font-medium tracking-wider text-white/75 gta-text-shadow">
              <span>Mode Rumah</span>
              <span aria-hidden="true">·</span>
              <span>Mode Sekolah</span>
            </div>
          </div>

          {/* Main Left-Aligned GTA-5 Title & Menu Buttons */}
          <div className="relative z-10 flex flex-1 flex-col justify-center px-6 md:px-12 lg:px-16">
            <div className="max-w-xl">
              {/* Stacked GTA-5 Title Lockup */}
              <div className="mb-8">
                <div className="mb-2 inline-block bg-[#3ea35d] px-3 py-0.5 font-display text-sm font-extrabold uppercase italic tracking-[0.18em] text-[#08120b]">
                  3D Life Simulator
                </div>
                <h1 className="font-display text-6xl font-extrabold uppercase italic leading-[0.88] tracking-tight text-white gta-title-stroke sm:text-7xl md:text-8xl">
                  Hanif Solihin
                </h1>
                <div className="mt-1 flex items-center gap-3">
                  <span className="font-display text-4xl font-extrabold uppercase italic tracking-[0.06em] text-[#f5a623] gta-title-stroke sm:text-5xl md:text-6xl">
                    Simulator
                  </span>
                </div>
                <p className="mt-4 max-w-md text-sm leading-relaxed text-white/85 gta-text-shadow sm:text-base">
                  Jelajahi Perumahan Griya Tanjung Wahid Gandus dengan kaos bebas dan SMA IT Izzuddin berseragam putih abu-abu lengkap dengan lalu lintas &amp; siswa lalu lalang.
                </p>
              </div>

              {/* Exact Required Primary Title Menu: PLAY / SETTINGS / CREDITS */}
              <div className="flex max-w-xs flex-col gap-3">
                <button
                  onMouseEnter={() => soundEngine.playHover()}
                  onClick={() => {
                    soundEngine.unlock();
                    soundEngine.playClick();
                    setScreen('modes');
                  }}
                  className="group flex items-center justify-between border-2 border-[#3ea35d] bg-[#3ea35d] px-7 py-3.5 text-left text-[#07110a] shadow-[0_10px_28px_rgba(0,0,0,0.45)] transition-transform duration-150 hover:translate-x-1.5 hover:bg-[#4ec271] active:scale-[0.99] gta-skew"
                >
                  <span className="gta-unskew font-display text-3xl font-extrabold uppercase italic tracking-wider">
                    Play
                  </span>
                  <Play className="gta-unskew h-6 w-6 fill-current transition-transform group-hover:translate-x-0.5" />
                </button>

                <button
                  onMouseEnter={() => soundEngine.playHover()}
                  onClick={() => {
                    soundEngine.unlock();
                    soundEngine.playClick();
                    setShowSettings(true);
                  }}
                  className="group flex items-center justify-between border border-white/25 bg-[#0e1518]/88 px-7 py-3 text-left text-white transition-all duration-150 hover:translate-x-1.5 hover:border-[#f5a623] hover:bg-[#192328] gta-skew"
                >
                  <span className="gta-unskew font-display text-2xl font-bold uppercase italic tracking-wider">
                    Settings
                  </span>
                  <Settings className="gta-unskew h-5 w-5 text-white/80 group-hover:text-[#f5a623]" />
                </button>

                <button
                  onMouseEnter={() => soundEngine.playHover()}
                  onClick={() => {
                    soundEngine.unlock();
                    soundEngine.playClick();
                    setShowCredits(true);
                  }}
                  className="group flex items-center justify-between border border-white/25 bg-[#0e1518]/88 px-7 py-3 text-left text-white transition-all duration-150 hover:translate-x-1.5 hover:border-white hover:bg-[#192328] gta-skew"
                >
                  <span className="gta-unskew font-display text-2xl font-bold uppercase italic tracking-wider">
                    Credits
                  </span>
                  <Info className="gta-unskew h-5 w-5 text-white/80 group-hover:text-white" />
                </button>
              </div>
            </div>
          </div>

          {/* Bottom Strip: Quick Mode Launchers & Controls Hint */}
          <div className="relative z-10 flex flex-wrap items-end justify-between gap-4 border-t border-white/10 bg-[#070a0c]/75 px-6 py-4 md:px-12">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-semibold uppercase tracking-widest text-white/55">
                Akses Cepat:
              </span>
              <button
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => startMode('rumah')}
                className="flex items-center gap-2 border border-white/20 bg-white/10 px-4 py-1.5 font-display text-base font-bold uppercase tracking-wider text-white transition-colors hover:border-[#3ea35d] hover:bg-[#3ea35d] hover:text-[#07110a]"
              >
                <Home className="h-4 w-4" />
                Mode Rumah
              </button>
              <button
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => startMode('sekolah')}
                className="flex items-center gap-2 border border-white/20 bg-white/10 px-4 py-1.5 font-display text-base font-bold uppercase tracking-wider text-white transition-colors hover:border-[#f5a623] hover:bg-[#f5a623] hover:text-[#140e02]"
              >
                <School className="h-4 w-4" />
                Mode Sekolah
              </button>
              {typeof window !== 'undefined' &&
                window.location.protocol !== 'file:' &&
                !(window as unknown as { __HANIF_STANDALONE__?: boolean }).__HANIF_STANDALONE__ && (
                  <button
                    onMouseEnter={() => soundEngine.playHover()}
                    onClick={downloadSingleHtml}
                    className="flex items-center gap-2 border border-[#3ea35d] bg-[#3ea35d]/25 px-4 py-1.5 font-display text-base font-bold uppercase tracking-wider text-[#9cf0b5] transition-colors hover:bg-[#3ea35d] hover:text-[#07110a]"
                  >
                    <Download className="h-4 w-4" />
                    {downloadingHtml === 'loading'
                      ? 'Menyiapkan...'
                      : downloadingHtml === 'done'
                      ? 'Terunduh!'
                      : downloadingHtml === 'error'
                      ? 'Coba Lagi'
                      : 'Unduh 1 File HTML'}
                  </button>
                )}
              <PWAInstallButton />
            </div>
            <div className="text-xs text-white/60">
              WASD Jalan · Shift Lari · Space Lompat · E Interaksi · Drag Mouse Kamera
            </div>
          </div>
        </div>
      )}

      {/* =================================================================
          2. MODE SELECTION SCREEN (MODE RUMAH & MODE SEKOLAH)
         ================================================================= */}
      {screen === 'modes' && (
        <div className="fixed inset-0 z-30 flex flex-col justify-between bg-[#090d0f]">
          <div className="absolute inset-0 bg-gradient-to-br from-[#0e1916] via-[#090d0f] to-[#1a140d]" />

          <div className="relative z-10 flex items-center justify-between border-b border-white/10 px-6 py-5 md:px-12">
            <div>
              <h2 className="font-display text-4xl font-extrabold uppercase italic tracking-wide text-white">
                Pilih Mode Permainan
              </h2>
              <p className="text-xs text-white/65">
                Pakaian karakter Hanif Solihin otomatis menyesuaikan lokasi
              </p>
            </div>
            <button
              onClick={() => {
                soundEngine.playClick();
                setScreen('title');
              }}
              className="border border-white/25 px-5 py-2 font-display text-lg font-bold uppercase tracking-wider text-white transition-colors hover:bg-white hover:text-[#090d0f]"
            >
              Kembali
            </button>
          </div>

          <div className="relative z-10 mx-auto grid w-full max-w-5xl flex-1 grid-cols-1 items-center gap-6 px-6 py-8 md:grid-cols-2">
            {/* MODE RUMAH CARD */}
            <button
              onMouseEnter={() => soundEngine.playHover()}
              onClick={() => startMode('rumah')}
              className="group relative flex flex-col overflow-hidden border-2 border-white/15 bg-[#11191a] text-left shadow-[0_18px_44px_rgba(0,0,0,0.65)] transition-all duration-200 hover:-translate-y-1 hover:border-[#3ea35d]"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#1e2e24]">
                {!imgFallback.rumah ? (
                  <img
                    src={RUMAH_ART}
                    alt="Mode Rumah Hanif Solihin"
                    referrerPolicy="no-referrer"
                    onError={() => setImgFallback((prev) => ({ ...prev, rumah: true }))}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#2b5239] to-[#17261e]">
                    <Home className="h-16 w-16 text-white/40" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#11191a] via-transparent to-transparent" />
              </div>
              <div className="flex flex-col gap-2 p-6">
                <div className="flex items-center justify-between">
                  <span className="font-display text-3xl font-extrabold uppercase italic tracking-wide text-white group-hover:text-[#4ec271]">
                    Mode Rumah
                  </span>
                  <Home className="h-6 w-6 text-[#3ea35d]" />
                </div>
                <p className="text-sm text-white/75">
                  Hanif mengenakan <strong className="text-white">kaos bebas</strong> di Perumahan Griya Tanjung Wahid Gandus. Main laptop (Browser, VMware, Test OS, Lab Sandbox), siram tanaman, dan cek motor matic.
                </p>
                <div className="mt-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#4ec271]">
                  <span>Mulai di Teras Rumah</span>
                  <span aria-hidden="true">→</span>
                </div>
              </div>
            </button>

            {/* MODE SEKOLAH CARD */}
            <button
              onMouseEnter={() => soundEngine.playHover()}
              onClick={() => startMode('sekolah')}
              className="group relative flex flex-col overflow-hidden border-2 border-white/15 bg-[#11191a] text-left shadow-[0_18px_44px_rgba(0,0,0,0.65)] transition-all duration-200 hover:-translate-y-1 hover:border-[#f5a623]"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#212b30]">
                {!imgFallback.sekolah ? (
                  <img
                    src={SEKOLAH_ART}
                    alt="Mode Sekolah Hanif Solihin"
                    referrerPolicy="no-referrer"
                    onError={() => setImgFallback((prev) => ({ ...prev, sekolah: true }))}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#34495e] to-[#1a252f]">
                    <School className="h-16 w-16 text-white/40" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#11191a] via-transparent to-transparent" />
              </div>
              <div className="flex flex-col gap-2 p-6">
                <div className="flex items-center justify-between">
                  <span className="font-display text-3xl font-extrabold uppercase italic tracking-wide text-white group-hover:text-[#f5a623]">
                    Mode Sekolah
                  </span>
                  <School className="h-6 w-6 text-[#f5a623]" />
                </div>
                <p className="text-sm text-white/75">
                  Hanif mengenakan <strong className="text-white">seragam SMA putih abu-abu</strong> di SMA IT Izzuddin. Belajar bersama guru di kelas, sapa siswa lalu lalang, hormat bendera, basket, dan jajan kantin.
                </p>
                <div className="mt-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#f5a623]">
                  <span>Mulai di Gerbang Sekolah</span>
                  <span aria-hidden="true">→</span>
                </div>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* =================================================================
          3. BRIEF GTA-5 STYLE LOADING TRANSITION
         ================================================================= */}
      {screen === 'loading' && (
        <div className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#090d0f]">
          <img
            src={selectedMode === 'rumah' ? RUMAH_ART : SEKOLAH_ART}
            alt="Memuat Dunia"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-black/55" />
          <div className="relative z-10 flex flex-col items-center gap-4 text-center px-6">
            <span className="font-display text-lg font-bold uppercase tracking-[0.28em] text-[#f5a623]">
              Memuat Lokasi
            </span>
            <h2 className="font-display text-6xl font-extrabold uppercase italic tracking-wide text-white gta-title-stroke">
              {selectedMode === 'rumah' ? 'Mode Rumah' : 'Mode Sekolah'}
            </h2>
            <p className="text-sm text-white/80">
              {selectedMode === 'rumah'
                ? 'Menyiapkan kostum kaos bebas & Perumahan Griya Tanjung Wahid Gandus...'
                : 'Menyiapkan seragam putih abu-abu & SMA IT Izzuddin...'}
            </p>
            <div className="mt-2 h-1.5 w-64 overflow-hidden bg-white/15">
              <div className="h-full w-full bg-[#3ea35d]" />
            </div>
          </div>
        </div>
      )}

      {/* =================================================================
          4. LIVE 3D GAMEPLAY HUD (GTA-5 STYLE, ZERO BACKDROP BLUR)
         ================================================================= */}
      {screen === 'playing' && hud && (
        <>
          {/* Top-Left Compact Mission Tracker */}
          <div className="pointer-events-auto fixed top-4 left-4 z-20 max-w-[260px]">
            <button
              onClick={() => setShowMissions((v) => !v)}
              className="flex w-full items-center justify-between gap-4 border border-white/15 bg-[#090d0f]/86 px-3.5 py-2 text-left text-white transition-colors hover:bg-[#141c20]"
            >
              <span className="font-display text-base font-bold uppercase tracking-wider">
                Aktivitas ({completedCount}/{hud.missions.length})
              </span>
              {showMissions ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            {showMissions && (
              <div className="flex flex-col gap-1.5 border-x border-b border-white/15 bg-[#090d0f]/82 px-3.5 py-2.5 text-xs">
                {hud.missions.map((m) => (
                  <div
                    key={m.id}
                    className={`flex items-center gap-2 ${
                      m.done ? 'text-white/45 line-through' : 'text-white/90'
                    }`}
                  >
                    <span
                      className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center border ${
                        m.done
                          ? 'border-[#3ea35d] bg-[#3ea35d] text-[#07110a]'
                          : 'border-white/35'
                      }`}
                    >
                      {m.done && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                    </span>
                    <span className="truncate">{m.title}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Top-Right GTA-5 Cash, Level, Mode & Time */}
          <div className="pointer-events-none fixed top-4 right-4 z-20 flex flex-col items-end gap-0.5 text-right gta-text-shadow">
            <div className="font-display text-4xl font-extrabold leading-none tracking-wide text-[#4ec271] tabular-nums">
              {formatRupiah(hud.money)}
            </div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/95">
              <span>{hud.mode === 'rumah' ? 'Mode Rumah' : 'Mode Sekolah'}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#f5a623]">Lv. {hud.level}</span>
            </div>
            <div className="font-mono text-xs text-white/80 tabular-nums">
              {hud.dayClock} · {hud.timeLabel}
            </div>
            {hud.mode === 'sekolah' && hud.basketballScore > 0 && (
              <div className="mt-1 font-display text-sm font-bold uppercase tracking-wider text-[#f97316]">
                Skor Basket: {hud.basketballScore}
              </div>
            )}
          </div>

          {/* Center-Top Activity Toast Banner */}
          {hud.activeToast && (
            <div
              key={hud.activeToast.id}
              className="pointer-events-none fixed top-5 left-1/2 z-20 -translate-x-1/2 border border-white/15 bg-[#090d0f]/90 px-5 py-2.5 text-center shadow-[0_12px_32px_rgba(0,0,0,0.65)]"
            >
              <div
                className="font-display text-lg font-extrabold uppercase tracking-wider"
                style={{ color: hud.activeToast.accent }}
              >
                {hud.activeToast.title}
              </div>
              <div className="max-w-sm text-xs text-white/90">{hud.activeToast.detail}</div>
            </div>
          )}

          {/* Bottom-Center Interaction Prompt */}
          {hud.nearbyInteract && !paused && (
            <button
              onClick={() => engineRef.current?.triggerInteract()}
              className="pointer-events-auto fixed bottom-24 left-1/2 z-20 flex -translate-x-1/2 items-center gap-3 border-2 border-[#f5a623] bg-[#090d0f]/92 px-5 py-2.5 text-white shadow-[0_10px_28px_rgba(0,0,0,0.65)] transition-transform hover:scale-[1.03] md:bottom-8"
            >
              <span className="flex h-7 w-7 items-center justify-center bg-[#f5a623] font-display text-lg font-extrabold text-[#140e02]">
                E
              </span>
              <div className="flex flex-col text-left leading-tight">
                <span className="font-display text-lg font-bold uppercase tracking-wide">
                  {hud.nearbyInteract.actionText}
                </span>
                <span className="text-[11px] text-white/65">{hud.nearbyInteract.label}</span>
              </div>
            </button>
          )}

          {/* Bottom-Left GTA-5 Mini-Map Radar (desktop/tablet) */}
          <div className="fixed bottom-4 left-4 z-20 hidden md:block">
            <Minimap hud={hud} />
          </div>

          {/* Bottom-Right Compact Utility Controls */}
          <div className="pointer-events-auto fixed bottom-4 right-4 z-20 hidden items-center gap-2 md:flex">
            <button
              onClick={() => {
                soundEngine.playClick();
                setPhoneOpen((v) => !v);
              }}
              className={`flex h-10 items-center gap-2 border px-3.5 font-display text-sm font-bold uppercase tracking-wider transition-colors ${
                phoneOpen
                  ? 'border-[#a855f7] bg-[#6d28d9] text-white'
                  : 'border-white/20 bg-[#090d0f]/86 text-white hover:border-[#a855f7] hover:text-[#d8b4fe]'
              }`}
              title="Buka HP Redmi 9 (P)"
            >
              <Smartphone className="h-4 w-4" />
              HP Redmi 9
            </button>
            <button
              onClick={() => startMode(hud.mode === 'rumah' ? 'sekolah' : 'rumah')}
              className="flex h-10 items-center gap-2 border border-white/20 bg-[#090d0f]/86 px-3.5 font-display text-sm font-bold uppercase tracking-wider text-white transition-colors hover:border-[#f5a623] hover:text-[#f5a623]"
              title="Pindah Mode"
            >
              {hud.mode === 'rumah' ? <School className="h-4 w-4" /> : <Home className="h-4 w-4" />}
              {hud.mode === 'rumah' ? 'Ke Sekolah' : 'Ke Rumah'}
            </button>
            <button
              onClick={() => engineRef.current?.toggleCameraMode()}
              className="flex h-10 w-10 items-center justify-center border border-white/20 bg-[#090d0f]/86 text-white/90 transition-colors hover:bg-white hover:text-[#090d0f]"
              title="Ganti Jarak Kamera (C)"
              aria-label="Ganti Kamera"
            >
              <Camera className="h-4 w-4" />
            </button>
            <button
              onClick={() => {
                soundEngine.unlock();
                setSettings((s) => ({ ...s, muted: !s.muted }));
              }}
              className="flex h-10 w-10 items-center justify-center border border-white/20 bg-[#090d0f]/86 text-white/90 transition-colors hover:bg-white hover:text-[#090d0f]"
              title="Suara"
              aria-label="Suara"
            >
              {settings.muted ? <VolumeX className="h-4 w-4 text-red-400" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              onClick={() => {
                soundEngine.playClick();
                setPaused(true);
              }}
              className="flex h-10 w-10 items-center justify-center border border-white/20 bg-[#090d0f]/86 text-white/90 transition-colors hover:bg-[#f5a623] hover:text-[#140e02]"
              title="Pause (ESC)"
              aria-label="Pause"
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>

          {/* Mobile Pause & Redmi 9 Top Buttons */}
          <div className="pointer-events-auto fixed top-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 md:hidden">
            <button
              onClick={() => {
                soundEngine.playClick();
                setPhoneOpen((v) => !v);
              }}
              className={`flex h-9 items-center gap-1.5 border px-2.5 font-display text-xs font-bold uppercase tracking-wider text-white ${
                phoneOpen ? 'border-[#a855f7] bg-[#6d28d9]' : 'border-white/20 bg-[#090d0f]/86'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              HP
            </button>
            <button
              onClick={() => {
                soundEngine.playClick();
                setPaused(true);
              }}
              className="flex h-9 items-center gap-1.5 border border-white/20 bg-[#090d0f]/86 px-3 font-display text-xs font-bold uppercase tracking-wider text-white"
            >
              <Pause className="h-3.5 w-3.5" />
              Menu
            </button>
          </div>

          {/* Interactive Redmi 9 Phone Overlay */}
          {phoneOpen && !paused && !showSettings && !showCredits && (
            <RedmiPhone
              hud={hud}
              currentMode={hud.mode}
              muted={settings.muted}
              onToggleMute={() => {
                soundEngine.unlock();
                setSettings((s) => ({ ...s, muted: !s.muted }));
              }}
              onSwitchMode={(m) => startMode(m)}
              onReward={(xp, money, title, detail) =>
                engineRef.current?.grantReward(xp, money, title, detail)
              }
              onClose={() => {
                soundEngine.playClick();
                setPhoneOpen(false);
              }}
            />
          )}

          {/* Touch Controls on mobile viewports */}
          {!phoneOpen && !laptopOpen && !lessonOpen && (
            <TouchControls
              onMove={(x, y, sprint) => engineRef.current?.setTouchMove(x, y, sprint)}
              onJump={() => engineRef.current?.triggerJump()}
              onInteract={() => engineRef.current?.triggerInteract()}
              hasNearby={Boolean(hud.nearbyInteract)}
            />
          )}

          {/* Bedroom Laptop Desktop Modal (Browser, VMware Player, Test OS, Malware Sandbox) */}
          {laptopOpen && (
            <LaptopModal
              onClose={() => {
                soundEngine.playClick();
                setLaptopOpen(false);
              }}
              onReward={(xp, money, title, detail) =>
                engineRef.current?.grantReward(xp, money, title, detail)
              }
            />
          )}

          {/* Classroom Learning Modal with Pak Guru */}
          {lessonOpen && (
            <SchoolLessonModal
              onClose={() => {
                soundEngine.playClick();
                setLessonOpen(false);
              }}
              onComplete={(xp, money, title, detail) =>
                engineRef.current?.grantReward(xp, money, title, detail)
              }
            />
          )}
        </>
      )}

      {/* =================================================================
          5. PAUSE OVERLAY (ESC)
         ================================================================= */}
      {screen === 'playing' && paused && !showSettings && !showCredits && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/76 p-4">
          <div className="w-full max-w-sm border border-white/15 bg-[#0e1417] text-white shadow-[0_24px_64px_rgba(0,0,0,0.85)]">
            <div className="border-b border-white/10 bg-[#151e22] px-6 py-4">
              <h2 className="font-display text-3xl font-extrabold uppercase italic tracking-wide">
                Paused
              </h2>
              <p className="text-xs text-white/60">
                Hanif Solihin Simulator · {selectedMode === 'rumah' ? 'Mode Rumah' : 'Mode Sekolah'}
              </p>
            </div>
            <div className="flex flex-col gap-2.5 p-6">
              <button
                onClick={() => {
                  soundEngine.playClick();
                  setPaused(false);
                }}
                className="flex items-center justify-between bg-[#3ea35d] px-5 py-3 font-display text-xl font-extrabold uppercase tracking-wider text-[#07110a] hover:bg-[#4ec271]"
              >
                <span>Lanjutkan</span>
                <Play className="h-5 w-5 fill-current" />
              </button>
              <button
                onClick={() => startMode(selectedMode === 'rumah' ? 'sekolah' : 'rumah')}
                className="flex items-center justify-between border border-white/15 bg-[#161f24] px-5 py-2.5 font-display text-lg font-bold uppercase tracking-wider hover:border-[#f5a623]"
              >
                <span>{selectedMode === 'rumah' ? 'Pindah ke Mode Sekolah' : 'Pindah ke Mode Rumah'}</span>
                {selectedMode === 'rumah' ? <School className="h-4 w-4 text-[#f5a623]" /> : <Home className="h-4 w-4 text-[#3ea35d]" />}
              </button>
              <button
                onClick={() => {
                  soundEngine.playClick();
                  setShowSettings(true);
                }}
                className="flex items-center justify-between border border-white/15 bg-[#161f24] px-5 py-2.5 font-display text-lg font-bold uppercase tracking-wider hover:border-white"
              >
                <span>Settings</span>
                <Settings className="h-4 w-4" />
              </button>
              <button
                onClick={() => {
                  soundEngine.playClick();
                  engineRef.current?.resetStats();
                  setPaused(false);
                }}
                className="flex items-center justify-between border border-white/15 bg-[#161f24] px-5 py-2.5 font-display text-lg font-bold uppercase tracking-wider text-white/85 hover:border-white"
              >
                <span>Ulang Misi</span>
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                onClick={() => {
                  soundEngine.playClick();
                  setPaused(false);
                  setPhoneOpen(false);
                  setScreen('title');
                }}
                className="mt-1 border border-red-400/35 bg-red-500/10 px-5 py-2.5 font-display text-lg font-bold uppercase tracking-wider text-red-200 hover:bg-red-500/25"
              >
                Kembali ke Title Screen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================
          6. MODALS (SETTINGS & CREDITS)
         ================================================================= */}
      {showSettings && (
        <SettingsModal
          settings={settings}
          onChange={setSettings}
          onClose={() => setShowSettings(false)}
        />
      )}

      {showCredits && <CreditsModal onClose={() => setShowCredits(false)} />}
    </div>
  );
}
