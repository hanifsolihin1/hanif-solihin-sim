import { useEffect, useRef, useState } from 'react';
import {
  BatteryCharging,
  Calculator,
  Camera,
  ChevronLeft,
  Circle,
  Clock,
  Crosshair,
  Flame,
  Gamepad2,
  Home,
  Image as ImageIcon,
  Map as MapIcon,
  MessageCircle,
  Music,
  Pause,
  Phone,
  Play,
  PlaySquare,
  Plus,
  RotateCcw,
  School,
  Send,
  Settings,
  Shield,
  SkipBack,
  SkipForward,
  Square,
  StickyNote,
  Swords,
  Trash2,
  Volume2,
  VolumeX,
  Wifi,
  X,
} from 'lucide-react';
import { GameMode, HudSnapshot } from '../game/types';
import { soundEngine } from '../game/audio';
import { RedmiGameId, RedmiGameView } from './redmi/RedmiGames';
import { YouTubeStudio } from './YouTubeStudio';

type RedmiAppId =
  | 'telepon'
  | 'whatsapp'
  | 'youtube'
  | 'kamera'
  | 'galeri'
  | 'catatan'
  | 'kalkulator'
  | 'jam'
  | 'musik'
  | 'peta'
  | 'pengaturan';

interface RedmiPhoneProps {
  hud: HudSnapshot | null;
  currentMode: GameMode;
  muted: boolean;
  onToggleMute: () => void;
  onSwitchMode: (mode: GameMode) => void;
  onReward?: (xp: number, money: number, title: string, detail: string) => void;
  onClose: () => void;
}

const WALLPAPERS = [
  { id: 'hanif', label: 'Hanif SMA', style: 'url(/assets/aistudio/background_title_screen_534dcda2.jpg) center/cover' },
  { id: 'miui', label: 'Sunset Purple', style: 'linear-gradient(155deg, #2e1065 0%, #6d28d9 42%, #0f172a 100%)' },
  { id: 'gta', label: 'Nusantara Green', style: 'linear-gradient(160deg, #052e16 0%, #15803d 55%, #090d0f 100%)' },
  { id: 'ocean', label: 'Ocean Blue', style: 'linear-gradient(160deg, #0c4a6e 0%, #0284c7 50%, #0f172a 100%)' },
];

const BASE_GALLERY = [
  { id: 'g1', title: 'Hanif Solihin', src: '/assets/aistudio/karakter_hanif_solihin_8304174d.png' },
  { id: 'g2', title: 'Halaman Sekolah', src: '/assets/aistudio/background_title_screen_534dcda2.jpg' },
  { id: 'g3', title: 'Mode Rumah', src: '/src/assets/images/mode_rumah_card_1798639765195.jpg' },
  { id: 'g4', title: 'Mode Sekolah', src: '/src/assets/images/mode_sekolah_card_1798639765064.jpg' },
  { id: 'g5', title: 'Key Art GTA', src: '/src/assets/images/gta_title_hero_1798639765131.jpg' },
];

const APPS_META: Array<{ id: RedmiAppId; name: string; bg: string; icon: typeof Phone }> = [
  { id: 'youtube', name: 'YouTube', bg: 'bg-red-600', icon: PlaySquare },
  { id: 'telepon', name: 'Telepon', bg: 'bg-emerald-500', icon: Phone },
  { id: 'whatsapp', name: 'WhatsApp', bg: 'bg-green-600', icon: MessageCircle },
  { id: 'kamera', name: 'Kamera', bg: 'bg-slate-600', icon: Camera },
  { id: 'galeri', name: 'Galeri', bg: 'bg-amber-500', icon: ImageIcon },
  { id: 'catatan', name: 'Catatan', bg: 'bg-yellow-500', icon: StickyNote },
  { id: 'kalkulator', name: 'Kalkulator', bg: 'bg-orange-500', icon: Calculator },
  { id: 'jam', name: 'Jam', bg: 'bg-indigo-500', icon: Clock },
  { id: 'musik', name: 'Musik', bg: 'bg-pink-500', icon: Music },
  { id: 'peta', name: 'Peta', bg: 'bg-sky-500', icon: MapIcon },
  { id: 'pengaturan', name: 'Pengaturan', bg: 'bg-zinc-600', icon: Settings },
];

const GAMES_META: Array<{ id: RedmiGameId; name: string; bg: string; badge: string; icon: typeof Gamepad2 }> = [
  { id: 'gta5', name: 'GTA 5', bg: 'bg-gradient-to-br from-emerald-600 to-amber-500', badge: 'V', icon: Gamepad2 },
  { id: 'freefire', name: 'Free Fire', bg: 'bg-gradient-to-br from-orange-500 to-red-600', badge: 'FF', icon: Flame },
  { id: 'mlbb', name: 'Mobile Legends', bg: 'bg-gradient-to-br from-sky-500 to-blue-700', badge: 'ML', icon: Swords },
  { id: 'minecraft', name: 'Minecraft', bg: 'bg-gradient-to-br from-lime-600 to-stone-700', badge: 'MC', icon: Square },
  { id: 'roblox', name: 'Roblox', bg: 'bg-gradient-to-br from-red-600 to-zinc-800', badge: 'RBX', icon: Gamepad2 },
  { id: 'pubg', name: 'PUBG Mobile', bg: 'bg-gradient-to-br from-yellow-500 to-amber-800', badge: 'PG', icon: Crosshair },
  { id: 'subway', name: 'Subway Surfers', bg: 'bg-gradient-to-br from-cyan-500 to-indigo-600', badge: 'SS', icon: Shield },
  { id: 'flappy', name: 'Flappy Bird', bg: 'bg-gradient-to-br from-sky-400 to-green-500', badge: 'FB', icon: Play },
  { id: 'snake', name: 'Snake', bg: 'bg-gradient-to-br from-emerald-500 to-green-800', badge: 'SN', icon: Gamepad2 },
  { id: 'tebak', name: 'Tebak Angka', bg: 'bg-gradient-to-br from-purple-500 to-fuchsia-700', badge: '?', icon: Calculator },
];

const CONTACTS = [
  { name: 'Ibu', num: '0812-3456-7890' },
  { name: 'Bapak', num: '0813-9876-5432' },
  { name: 'Raka XI IPA 1', num: '0856-1122-3344' },
  { name: 'Siti Bendahara', num: '0878-5566-7788' },
  { name: 'Wali Kelas', num: '0821-4455-6677' },
];

const TRACKS = [
  { title: 'Sore di Nusantara', artist: 'Hanif Chill', notes: [261.63, 329.63, 392.0, 329.63] },
  { title: 'Santai Teras No.17', artist: 'Lo-Fi Rumah', notes: [293.66, 349.23, 440.0, 392.0] },
  { title: 'Los Santos Beat', artist: 'West Coast', notes: [196.0, 233.08, 293.66, 261.63] },
];

export function RedmiPhone({
  hud,
  currentMode,
  muted,
  onToggleMute,
  onSwitchMode,
  onReward,
  onClose,
}: RedmiPhoneProps) {
  const [activeTab, setActiveTab] = useState<'apps' | 'games'>('apps');
  const [openApp, setOpenApp] = useState<RedmiAppId | null>(null);
  const [openGame, setOpenGame] = useState<RedmiGameId | null>(null);
  const [wallpaper, setWallpaper] = useState(0);
  const [brightness, setBrightness] = useState(100);
  const [clockText, setClockText] = useState('07:30');

  // App states
  const [dial, setDial] = useState('');
  const [calling, setCalling] = useState<string | null>(null);

  const [chatTarget, setChatTarget] = useState<'grup' | 'raka' | 'ibu'>('grup');
  const [chatInput, setChatInput] = useState('');
  const [chats, setChats] = useState<Record<string, Array<{ from: string; text: string }>>>({
    grup: [
      { from: 'Raka', text: 'Woy Hanif, main basket jam istirahat gak?' },
      { from: 'Siti', text: 'Jangan lupa bawa uang kas ya ges!' },
    ],
    raka: [{ from: 'Raka', text: 'Bro mabar GTA 5 di Redmi 9 lo yuk!' }],
    ibu: [{ from: 'Ibu', text: 'Pulang sekolah jangan lupa beli es teh ya nak.' }],
  });

  const [photos, setPhotos] = useState(BASE_GALLERY);
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
  const [shutterFlash, setShutterFlash] = useState(false);

  const [notes, setNotes] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('hanif_redmi9_notes_v1');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return ['PR Matematika hal. 42', 'Beli bensin motor matic'];
  });
  const [noteInput, setNoteInput] = useState('');

  const [calcExpr, setCalcExpr] = useState('0');

  const [swMs, setSwMs] = useState(0);
  const [swRun, setSwRun] = useState(false);

  const [trackIdx, setTrackIdx] = useState(0);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const synthCtxRef = useRef<AudioContext | null>(null);

  // Live clock
  useEffect(() => {
    const update = () => {
      const d = new Date();
      setClockText(
        `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
      );
    };
    update();
    const id = window.setInterval(update, 15000);
    return () => window.clearInterval(id);
  }, []);

  // Stopwatch
  useEffect(() => {
    if (!swRun) return;
    const id = window.setInterval(() => setSwMs((m) => m + 100), 100);
    return () => window.clearInterval(id);
  }, [swRun]);

  // Persist notes
  useEffect(() => {
    try {
      localStorage.setItem('hanif_redmi9_notes_v1', JSON.stringify(notes));
    } catch {
      // ignore
    }
  }, [notes]);

  // Simple Web Audio API music loop
  useEffect(() => {
    if (!musicPlaying || muted) return;
    let step = 0;
    const id = window.setInterval(() => {
      try {
        if (!synthCtxRef.current) {
          const AC =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          if (!AC) return;
          synthCtxRef.current = new AC();
        }
        const ctx = synthCtxRef.current;
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const note = TRACKS[trackIdx].notes[step % TRACKS[trackIdx].notes.length];
        osc.frequency.setValueAtTime(note, now);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.36);
        step++;
      } catch {
        // ignore
      }
    }, 420);
    return () => window.clearInterval(id);
  }, [musicPlaying, trackIdx, muted]);

  const goHome = () => {
    soundEngine.playClick();
    setOpenApp(null);
    setOpenGame(null);
    setCalling(null);
    setSelectedPhoto(null);
  };

  const handleBack = () => {
    if (selectedPhoto) {
      setSelectedPhoto(null);
    } else if (calling) {
      setCalling(null);
    } else if (openApp || openGame) {
      goHome();
    } else {
      onClose();
    }
  };

  const sendChat = () => {
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    soundEngine.playClick();
    setChats((prev) => ({
      ...prev,
      [chatTarget]: [...prev[chatTarget], { from: 'Hanif', text: trimmed }],
    }));
    setChatInput('');
  };

  const takeSnapshot = () => {
    soundEngine.playClick();
    setShutterFlash(true);
    window.setTimeout(() => setShutterFlash(false), 180);
    const src =
      currentMode === 'rumah'
        ? '/src/assets/images/mode_rumah_card_1798639765195.jpg'
        : '/assets/aistudio/background_title_screen_534dcda2.jpg';
    setPhotos((prev) => [
      { id: `snap_${Date.now()}`, title: `Foto ${clockText}`, src },
      ...prev,
    ]);
  };

  const pressCalc = (key: string) => {
    soundEngine.playHover();
    if (key === 'C') return setCalcExpr('0');
    if (key === '⌫') return setCalcExpr((p) => (p.length <= 1 ? '0' : p.slice(0, -1)));
    if (key === '=') {
      try {
        const clean = calcExpr.replace(/×/g, '*').replace(/÷/g, '/');
        if (!/^[0-9+\-*/.() ]+$/.test(clean)) return setCalcExpr('Error');
        const val = Function(`"use strict";return (${clean})`)();
        setCalcExpr(String(Number(val.toFixed(4))));
      } catch {
        setCalcExpr('Error');
      }
      return;
    }
    setCalcExpr((p) => (p === '0' || p === 'Error' ? key : p + key));
  };

  const renderAppContent = () => {
    switch (openApp) {
      case 'youtube':
        return <YouTubeStudio compact onReward={onReward} />;

      case 'telepon':
        return (
          <div className="flex h-full flex-col bg-[#0f172a] text-white">
            <div className="bg-emerald-700 px-3 py-2 text-xs font-bold">Telepon · Redmi 9</div>
            {calling ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 p-4 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-600">
                  <Phone className="h-8 w-8" />
                </div>
                <div>
                  <div className="text-base font-bold">{calling}</div>
                  <div className="text-xs text-emerald-300">Memanggil...</div>
                </div>
                <button
                  onClick={() => setCalling(null)}
                  className="rounded-full bg-red-600 px-6 py-2 text-xs font-bold"
                >
                  Tutup
                </button>
              </div>
            ) : (
              <div className="flex flex-1 flex-col justify-between p-2.5">
                <div className="space-y-1.5 overflow-y-auto max-h-36">
                  {CONTACTS.map((c) => (
                    <button
                      key={c.name}
                      onClick={() => setCalling(c.name)}
                      className="flex w-full items-center justify-between rounded bg-white/10 px-2.5 py-1.5 text-left text-[11px] hover:bg-emerald-600/40"
                    >
                      <span className="font-semibold">{c.name}</span>
                      <span className="text-[10px] text-white/60">{c.num}</span>
                    </button>
                  ))}
                </div>
                <div>
                  <div className="mb-2 min-h-[26px] rounded bg-black/40 px-2 py-1 text-center font-mono text-sm">
                    {dial || 'Ketik nomor...'}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((k) => (
                      <button
                        key={k}
                        onClick={() => setDial((d) => d + k)}
                        className="rounded bg-white/10 py-1.5 text-xs font-bold active:bg-white/25"
                      >
                        {k}
                      </button>
                    ))}
                  </div>
                  <div className="mt-2 flex gap-2">
                    <button
                      onClick={() => dial && setCalling(dial)}
                      className="flex-1 rounded bg-emerald-500 py-1.5 text-xs font-bold text-black"
                    >
                      Panggil
                    </button>
                    <button
                      onClick={() => setDial((d) => d.slice(0, -1))}
                      className="rounded bg-white/15 px-3 text-xs"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        );

      case 'whatsapp':
        return (
          <div className="flex h-full flex-col bg-[#0b141a] text-white">
            <div className="bg-[#075e54] px-3 py-2 text-xs font-bold">WhatsApp</div>
            <div className="flex border-b border-white/10 bg-[#121b22] text-[10px]">
              {(
                [
                  ['grup', 'XI IPA 1'],
                  ['raka', 'Raka'],
                  ['ibu', 'Ibu'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setChatTarget(id)}
                  className={`flex-1 py-1.5 font-bold ${
                    chatTarget === id ? 'border-b-2 border-emerald-400 text-emerald-300' : 'text-white/60'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex-1 space-y-2 overflow-y-auto p-2.5">
              {chats[chatTarget].map((m, i) => (
                <div
                  key={i}
                  className={`max-w-[85%] rounded-lg px-2.5 py-1.5 text-[11px] ${
                    m.from === 'Hanif' ? 'ml-auto bg-[#005c4b]' : 'bg-[#202c33]'
                  }`}
                >
                  {m.from !== 'Hanif' && (
                    <div className="text-[9px] font-bold text-emerald-300">{m.from}</div>
                  )}
                  <div>{m.text}</div>
                </div>
              ))}
            </div>
            <div className="flex gap-1.5 bg-[#1f2c34] p-2">
              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && sendChat()}
                placeholder="Ketik pesan..."
                className="flex-1 rounded bg-black/35 px-2 py-1 text-[11px] text-white outline-none"
              />
              <button onClick={sendChat} className="rounded bg-emerald-500 p-1.5 text-black">
                <Send className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        );

      case 'kamera':
        return (
          <div className="flex h-full flex-col bg-black text-white">
            <div className="flex items-center justify-between px-3 py-1.5 text-[10px]">
              <span>MIUI Kamera</span>
              <span className="text-amber-300">HDR · AI</span>
            </div>
            <div className="relative flex-1 overflow-hidden">
              <img
                src={
                  currentMode === 'rumah'
                    ? '/src/assets/images/mode_rumah_card_1798639765195.jpg'
                    : '/assets/aistudio/background_title_screen_534dcda2.jpg'
                }
                alt="Viewfinder"
                className="h-full w-full object-cover"
              />
              {shutterFlash && <div className="absolute inset-0 bg-white/90" />}
              <div className="pointer-events-none absolute inset-0 border border-white/25 grid grid-cols-3 grid-rows-3">
                {Array.from({ length: 9 }).map((_, i) => (
                  <div key={i} className="border border-white/10" />
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between bg-[#111] px-6 py-3">
              <button
                onClick={() => setOpenApp('galeri')}
                className="flex h-9 w-9 items-center justify-center rounded border border-white/30 bg-white/10"
              >
                <ImageIcon className="h-4 w-4" />
              </button>
              <button
                onClick={takeSnapshot}
                className="flex h-12 w-12 items-center justify-center rounded-full border-4 border-white bg-white/20 active:scale-90"
                aria-label="Ambil Foto"
              >
                <Circle className="h-8 w-8 fill-white text-white" />
              </button>
              <span className="text-[10px] text-white/60">13MP</span>
            </div>
          </div>
        );

      case 'galeri':
        return (
          <div className="flex h-full flex-col bg-[#121212] text-white">
            <div className="bg-[#1e1e1e] px-3 py-2 text-xs font-bold">
              Galeri ({photos.length} Foto)
            </div>
            {selectedPhoto ? (
              <div className="flex flex-1 flex-col items-center justify-center bg-black p-2">
                <img src={selectedPhoto} alt="Preview" className="max-h-72 w-full object-contain" />
                <button
                  onClick={() => setSelectedPhoto(null)}
                  className="mt-3 rounded bg-white/15 px-4 py-1 text-xs"
                >
                  Tutup
                </button>
              </div>
            ) : (
              <div className="grid flex-1 grid-cols-2 gap-1.5 overflow-y-auto p-2">
                {photos.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setSelectedPhoto(p.src)}
                    className="overflow-hidden rounded border border-white/10 bg-[#1e1e1e] text-left"
                  >
                    <img src={p.src} alt={p.title} className="h-24 w-full object-cover" />
                    <div className="truncate px-1.5 py-1 text-[10px]">{p.title}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        );

      case 'catatan':
        return (
          <div className="flex h-full flex-col bg-[#1f1c12] text-white">
            <div className="bg-amber-600 px-3 py-2 text-xs font-bold text-black">Catatan</div>
            <div className="flex gap-1.5 p-2">
              <input
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && noteInput.trim()) {
                    setNotes((n) => [noteInput.trim(), ...n]);
                    setNoteInput('');
                  }
                }}
                placeholder="Tambah catatan..."
                className="flex-1 rounded bg-black/40 px-2 py-1 text-[11px] outline-none"
              />
              <button
                onClick={() => {
                  if (!noteInput.trim()) return;
                  setNotes((n) => [noteInput.trim(), ...n]);
                  setNoteInput('');
                }}
                className="rounded bg-amber-500 p-1.5 text-black"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="flex-1 space-y-1.5 overflow-y-auto px-2 pb-2">
              {notes.map((n, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between gap-2 rounded bg-amber-500/15 px-2.5 py-2 text-[11px]"
                >
                  <span className="break-words">{n}</span>
                  <button
                    onClick={() => setNotes((prev) => prev.filter((_, idx) => idx !== i))}
                    className="text-red-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        );

      case 'kalkulator':
        return (
          <div className="flex h-full flex-col bg-[#111315] text-white">
            <div className="bg-[#1b1f24] px-3 py-2 text-xs font-bold text-orange-400">Kalkulator</div>
            <div className="flex flex-1 items-end justify-end px-3 pb-3 font-mono text-2xl break-all">
              {calcExpr}
            </div>
            <div className="grid grid-cols-4 gap-1.5 bg-[#191d22] p-2.5">
              {['C', '⌫', '÷', '×', '7', '8', '9', '-', '4', '5', '6', '+', '1', '2', '3', '=', '0', '.'].map((k) => (
                <button
                  key={k}
                  onClick={() => pressCalc(k)}
                  className={`rounded py-2.5 text-xs font-bold ${
                    k === '='
                      ? 'bg-orange-500 text-black'
                      : k === '0'
                      ? 'col-span-2 bg-white/10'
                      : ['÷', '×', '-', '+', 'C', '⌫'].includes(k)
                      ? 'bg-white/20 text-orange-300'
                      : 'bg-white/10'
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>
          </div>
        );

      case 'jam':
        return (
          <div className="flex h-full flex-col items-center justify-center gap-4 bg-[#0f1326] p-4 text-center text-white">
            <div>
              <div className="text-[10px] uppercase tracking-widest text-indigo-300">WIB · Nusantara</div>
              <div className="font-mono text-4xl font-bold">{clockText}</div>
            </div>
            <div className="w-full rounded bg-white/10 p-3">
              <div className="text-[10px] text-white/70">Stopwatch</div>
              <div className="mt-1 font-mono text-2xl font-bold text-indigo-300">
                {(swMs / 1000).toFixed(1)}s
              </div>
              <div className="mt-3 flex justify-center gap-2">
                <button
                  onClick={() => setSwRun((v) => !v)}
                  className="rounded bg-indigo-500 px-4 py-1 text-xs font-bold"
                >
                  {swRun ? 'Pause' : 'Start'}
                </button>
                <button
                  onClick={() => {
                    setSwRun(false);
                    setSwMs(0);
                  }}
                  className="rounded bg-white/15 px-3 py-1 text-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        );

      case 'musik':
        return (
          <div className="flex h-full flex-col items-center justify-center gap-4 bg-gradient-to-b from-[#3b0764] to-[#0f172a] p-4 text-center text-white">
            <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-pink-400/50 bg-pink-600/30">
              <Music className="h-10 w-10 text-pink-200" />
            </div>
            <div>
              <div className="text-sm font-bold">{TRACKS[trackIdx].title}</div>
              <div className="text-[11px] text-pink-200/75">{TRACKS[trackIdx].artist}</div>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={() => setTrackIdx((i) => (i - 1 + TRACKS.length) % TRACKS.length)}
                className="rounded-full bg-white/10 p-2"
              >
                <SkipBack className="h-4 w-4" />
              </button>
              <button
                onClick={() => setMusicPlaying((p) => !p)}
                className="rounded-full bg-pink-500 p-3 text-black"
              >
                {musicPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 fill-current" />}
              </button>
              <button
                onClick={() => setTrackIdx((i) => (i + 1) % TRACKS.length)}
                className="rounded-full bg-white/10 p-2"
              >
                <SkipForward className="h-4 w-4" />
              </button>
            </div>
            {muted && <div className="text-[10px] text-amber-300">Suara sedang dibisukan</div>}
          </div>
        );

      case 'peta':
        return (
          <div className="flex h-full flex-col bg-[#0d1a26] p-3 text-white">
            <div className="text-xs font-bold text-sky-300">Peta Nusantara GPS</div>
            <div className="mt-2 rounded border border-sky-400/30 bg-sky-500/10 p-3 text-[11px] space-y-1">
              <div>
                Lokasi:{' '}
                <strong className="text-amber-300">
                  {currentMode === 'rumah' ? 'Perumahan Griya Tanjung Wahid Gandus' : 'SMA IT Izzuddin'}
                </strong>
              </div>
              <div>
                Posisi: X {hud ? hud.playerX.toFixed(1) : '0'} · Z {hud ? hud.playerZ.toFixed(1) : '0'}
              </div>
              <div>Uang: Rp {hud ? hud.money.toLocaleString('id-ID') : '0'}</div>
            </div>
            <div className="mt-3 space-y-2">
              <button
                onClick={() => {
                  onSwitchMode('rumah');
                  onClose();
                }}
                className="flex w-full items-center justify-center gap-2 rounded bg-emerald-600 py-2 text-xs font-bold"
              >
                <Home className="h-4 w-4" /> Pergi ke Mode Rumah
              </button>
              <button
                onClick={() => {
                  onSwitchMode('sekolah');
                  onClose();
                }}
                className="flex w-full items-center justify-center gap-2 rounded bg-amber-500 py-2 text-xs font-bold text-black"
              >
                <School className="h-4 w-4" /> Pergi ke Mode Sekolah
              </button>
            </div>
          </div>
        );

      case 'pengaturan':
        return (
          <div className="flex h-full flex-col bg-[#141416] p-3 text-white space-y-3 overflow-y-auto">
            <div className="text-xs font-bold">Pengaturan Redmi 9</div>
            <div className="rounded bg-white/10 p-2.5 text-[10px] space-y-0.5">
              <div className="font-bold text-purple-300">Xiaomi Redmi 9</div>
              <div>MIUI 12.5 · MediaTek Helio G80</div>
              <div>RAM 4 GB · Penyimpanan 64 GB</div>
            </div>
            <div>
              <div className="text-[10px] text-white/70 mb-1">Kecerahan Layar ({brightness}%)</div>
              <input
                type="range"
                min={50}
                max={100}
                value={brightness}
                onChange={(e) => setBrightness(Number(e.target.value))}
                className="w-full"
              />
            </div>
            <div>
              <div className="text-[10px] text-white/70 mb-1.5">Wallpaper</div>
              <div className="grid grid-cols-2 gap-1.5">
                {WALLPAPERS.map((w, idx) => (
                  <button
                    key={w.id}
                    onClick={() => setWallpaper(idx)}
                    style={{ background: w.style }}
                    className={`h-12 rounded border text-[10px] font-bold shadow ${
                      wallpaper === idx ? 'border-white ring-1 ring-white' : 'border-white/20'
                    }`}
                  >
                    {w.label}
                  </button>
                ))}
              </div>
            </div>
            <button
              onClick={onToggleMute}
              className="flex w-full items-center justify-between rounded bg-white/10 px-3 py-2 text-[11px]"
            >
              <span>Audio HP &amp; Game</span>
              {muted ? <VolumeX className="h-4 w-4 text-red-400" /> : <Volume2 className="h-4 w-4 text-emerald-400" />}
            </button>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="pointer-events-auto fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2 md:bottom-16">
      {/* Hardware shell: Redmi 9 Sunset Purple / Carbon Grey */}
      <div className="relative flex w-[274px] flex-col overflow-hidden rounded-[30px] border-[4px] border-[#3b354d] bg-[#0b0d10] shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
        {/* Top MIUI Waterdrop Notch + Status Bar */}
        <div className="relative flex h-7 items-center justify-between bg-[#090b0e] px-3.5 text-[10px] text-white/90">
          <span className="font-mono font-bold">{clockText}</span>
          {/* Waterdrop Notch */}
          <div className="flex h-4 w-12 items-center justify-center rounded-b-xl bg-[#050608]">
            <div className="h-2 w-2 rounded-full border border-slate-700 bg-slate-900" />
          </div>
          <div className="flex items-center gap-1">
            <span className="text-[9px] font-bold">4G+</span>
            <Wifi className="h-3 w-3" />
            <BatteryCharging className="h-3.5 w-3.5 text-emerald-400" />
            <button
              onClick={onClose}
              className="ml-0.5 rounded-full bg-white/10 p-0.5 hover:bg-red-500"
              aria-label="Tutup HP"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* Screen Area */}
        <div
          style={{
            background: WALLPAPERS[wallpaper].style,
            filter: `brightness(${brightness}%)`,
          }}
          className="relative h-[408px] w-full overflow-hidden"
        >
          {openGame ? (
            <RedmiGameView gameId={openGame} />
          ) : openApp ? (
            renderAppContent()
          ) : (
            <div className="flex h-full flex-col justify-between bg-black/42 p-3">
              {/* Clock Widget */}
              <div className="flex items-end justify-between text-white drop-shadow">
                <div>
                  <div className="font-mono text-2xl font-bold leading-none">{clockText}</div>
                  <div className="text-[10px] text-white/80">
                    Redmi 9 · {currentMode === 'rumah' ? 'Mode Rumah' : 'Mode Sekolah'}
                  </div>
                </div>
                <div className="text-right text-[10px] text-amber-300 font-bold">29°C</div>
              </div>

              {/* Tab Switcher: 10 Apps / 10 Games */}
              <div className="my-2 grid grid-cols-2 gap-1 rounded-lg bg-black/55 p-1 text-[11px] font-bold">
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    setActiveTab('apps');
                  }}
                  className={`rounded-md py-1 transition-colors ${
                    activeTab === 'apps' ? 'bg-white text-black' : 'text-white/75'
                  }`}
                >
                  {APPS_META.length} Apps
                </button>
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    setActiveTab('games');
                  }}
                  className={`rounded-md py-1 transition-colors ${
                    activeTab === 'games' ? 'bg-[#3ea35d] text-black' : 'text-white/75'
                  }`}
                >
                  10 Games
                </button>
              </div>

              {/* Icon Grid */}
              {activeTab === 'apps' ? (
                <div className="grid flex-1 grid-cols-3 content-start gap-x-2 gap-y-2.5 overflow-y-auto py-1">
                  {APPS_META.map((app) => {
                    const Icon = app.icon;
                    return (
                      <button
                        key={app.id}
                        onClick={() => {
                          soundEngine.playClick();
                          setOpenApp(app.id);
                        }}
                        className="flex flex-col items-center gap-1 text-white active:scale-90"
                      >
                        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${app.bg} shadow-md`}>
                          <Icon className="h-5 w-5 text-white" />
                        </div>
                        <span className="max-w-full truncate text-[9px] font-medium drop-shadow">
                          {app.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="grid flex-1 grid-cols-3 content-start gap-x-2 gap-y-2.5 overflow-y-auto py-1">
                  {GAMES_META.map((g) => (
                    <button
                      key={g.id}
                      onClick={() => {
                        soundEngine.playClick();
                        setOpenGame(g.id);
                      }}
                      className="flex flex-col items-center gap-1 text-white active:scale-90"
                    >
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-xl ${g.bg} font-display text-sm font-extrabold tracking-tight text-white shadow-md ring-1 ring-white/25`}
                      >
                        {g.badge}
                      </div>
                      <span className="max-w-full truncate text-[9px] font-medium drop-shadow">
                        {g.name}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {/* Bottom Dock */}
              <div className="mt-2 flex items-center justify-around rounded-2xl bg-black/55 px-2 py-2">
                <button
                  onClick={() => setOpenApp('telepon')}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 text-white"
                  aria-label="Telepon"
                >
                  <Phone className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setOpenApp('whatsapp')}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-green-600 text-white"
                  aria-label="WhatsApp"
                >
                  <MessageCircle className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setOpenGame('gta5')}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-amber-500 font-display text-xs font-extrabold text-black"
                  aria-label="GTA 5"
                >
                  V
                </button>
                <button
                  onClick={() => setOpenApp('youtube')}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-600 text-white"
                  aria-label="YouTube Studio"
                >
                  <PlaySquare className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Bottom 3-Button MIUI Navigation Bar + Chin */}
        <div className="flex h-8 items-center justify-around bg-[#090b0e] text-white/75">
          <button
            onClick={handleBack}
            className="flex h-full flex-1 items-center justify-center hover:text-white"
            aria-label="Kembali"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={goHome}
            className="flex h-full flex-1 items-center justify-center hover:text-white"
            aria-label="Home HP"
          >
            <Circle className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => {
              soundEngine.playClick();
              setOpenApp(null);
              setOpenGame(null);
              setActiveTab((t) => (t === 'apps' ? 'games' : 'apps'));
            }}
            className="flex h-full flex-1 items-center justify-center hover:text-white"
            aria-label="Ganti Apps/Games"
          >
            <Square className="h-3 w-3" />
          </button>
        </div>
        <div className="bg-[#090b0e] pb-1.5 text-center text-[8px] font-semibold tracking-[0.22em] text-white/40 uppercase">
          Redmi
        </div>
      </div>
    </div>
  );
}
