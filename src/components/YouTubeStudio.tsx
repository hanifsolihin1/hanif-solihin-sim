import { useEffect, useState } from 'react';
import {
  Cpu,
  Eye,
  Gamepad2,
  Heart,
  Monitor,
  Play,
  Plus,
  Radio,
  ThumbsUp,
  Trash2,
  TrendingUp,
  Upload,
  Users,
  Video,
} from 'lucide-react';
import { soundEngine } from '../game/audio';

type ContentCategory = 'gaming' | 'limbo';

interface YouTubeVideo {
  id: string;
  title: string;
  category: ContentCategory;
  subject: string;
  views: number;
  likes: number;
  subsGained: number;
  revenueRp: number;
  uploadedAt: string;
  accent: string;
}

interface YouTubeState {
  subscribers: number;
  totalViews: number;
  totalLikes: number;
  earningsRp: number;
  videos: YouTubeVideo[];
}

interface YouTubeStudioProps {
  compact?: boolean;
  onReward?: (xp: number, money: number, title: string, detail: string) => void;
}

const STORAGE_KEY = 'hanif_youtube_v1';

const GAMING_PRESETS = [
  {
    id: 'gta5',
    name: 'GTA 5',
    accent: '#22c55e',
    defaultTitle: 'Main GTA 5 Mode Cerita di HP Redmi 9!',
    lines: [
      'Loading Los Santos Story Mode...',
      'FPS: 48 · Grafis: Normal · Audio: ON',
      'Misi: Jalan-jalan keliling kota & balapan seru!',
      'Rekaman gameplay tersimpan · Siap edit & upload',
    ],
  },
  {
    id: 'minecraft',
    name: 'Minecraft',
    accent: '#84cc16',
    defaultTitle: 'Survival Minecraft Bikin Rumah Adat Gandus',
    lines: [
      'Generating World: Gandus_Survival...',
      'Membuat crafting table & rumah kayu modern',
      'Menghindari creeper saat malam hari!',
      'Rekaman gameplay tersimpan · Siap upload',
    ],
  },
  {
    id: 'freefire',
    name: 'Free Fire',
    accent: '#f97316',
    defaultTitle: 'Push Rank Free Fire Auto Booyah!',
    lines: [
      'Terjun di Bermuda Clock Tower...',
      'Eliminasi: 7 · Damage: 2.410',
      'BOOYAH! Rank naik satu tingkat!',
      'Highlight selesai direkam!',
    ],
  },
  {
    id: 'mlbb',
    name: 'Mobile Legends',
    accent: '#38bdf8',
    defaultTitle: 'Savage Ranked Mobile Legends Bareng Raka',
    lines: [
      'Matchmaking Epic -> Legend...',
      'Teamfight di Lord lane berhasil diamankan',
      'VICTORY · MVP Hanif Solihin!',
      'Replay siap diupload ke YouTube!',
    ],
  },
  {
    id: 'roblox',
    name: 'Roblox',
    accent: '#ef4444',
    defaultTitle: 'Roblox Obby Parkour Bareng Teman SMA',
    lines: [
      'Joining server: Indo Obby Tower...',
      'Checkpoint 14/20 tercapai tanpa jatuh',
      'Finish di puncak menara!',
      'Rekaman selesai!',
    ],
  },
];

const LIMBO_PRESETS = [
  {
    id: 'winxp',
    name: 'Windows XP SP3',
    accent: '#3b82f6',
    ram: '512 MB',
    cpu: '1 Core (QEMU)',
    defaultTitle: 'Boot Windows XP di Limbo PC Emulator HP!',
    lines: [
      'Limbo x86 Emulator v6.0.1 starting...',
      'QEMU BIOS: Booting from winxp_sp3.qcow2',
      'Allocating 512 MB RAM · CPU: Core2Duo',
      'Windows XP Professional logo muncul... SUCCESS!',
      'Desktop Bliss berhasil tampil di layar!',
    ],
  },
  {
    id: 'win7',
    name: 'Windows 7 Tiny',
    accent: '#0ea5e9',
    ram: '1024 MB',
    cpu: '2 Core (QEMU)',
    defaultTitle: 'Test Windows 7 Tiny Pakai Limbo PC Emulator',
    lines: [
      'Limbo x86 Emulator: Loading win7_tiny.img...',
      'Checking virtual IDE disk... OK',
      'Starting Windows 7 Aero Lite...',
      'RAM usage: 412 / 1024 MB · Boot 42 detik!',
      'Desktop siap direkam untuk konten!',
    ],
  },
  {
    id: 'puppy',
    name: 'Puppy Linux',
    accent: '#a855f7',
    ram: '256 MB',
    cpu: '1 Core (QEMU)',
    defaultTitle: 'Install Puppy Linux Ringan di Limbo Emulator',
    lines: [
      'ISOLINUX booting Puppy Linux kernel...',
      'Loading puppy.sfs into RAM (256 MB)...',
      'Starting Xorg desktop environment...',
      'Super ringan! Lancar jaya 60 FPS!',
      'Rekaman emulator tersimpan!',
    ],
  },
  {
    id: 'android_x86',
    name: 'Android-x86',
    accent: '#10b981',
    ram: '1536 MB',
    cpu: '2 Core (QEMU)',
    defaultTitle: 'Simulasi Android-x86 di Limbo PC Emulator',
    lines: [
      'Booting GRUB Android-x86 9.0-r2...',
      'Mounting virtual /system & /data...',
      'Initializing Zygote & SurfaceFlinger...',
      'Android-x86 Homescreen Ready!',
      'Konten review emulator selesai direkam!',
    ],
  },
];

const INITIAL_STATE: YouTubeState = {
  subscribers: 1240,
  totalViews: 18450,
  totalLikes: 2130,
  earningsRp: 45000,
  videos: [
    {
      id: 'init_1',
      title: 'Boot Windows XP di Limbo PC Emulator HP!',
      category: 'limbo',
      subject: 'Windows XP SP3',
      views: 11200,
      likes: 1340,
      subsGained: 480,
      revenueRp: 25000,
      uploadedAt: 'Kemarin',
      accent: '#3b82f6',
    },
    {
      id: 'init_2',
      title: 'Main GTA 5 Santai Habis Pulang Sekolah',
      category: 'gaming',
      subject: 'GTA 5',
      views: 7250,
      likes: 790,
      subsGained: 310,
      revenueRp: 20000,
      uploadedAt: '3 hari lalu',
      accent: '#22c55e',
    },
  ],
};

function loadYouTubeState(): YouTubeState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<YouTubeState>;
    if (typeof parsed.subscribers !== 'number' || !Array.isArray(parsed.videos)) {
      return INITIAL_STATE;
    }
    return {
      subscribers: parsed.subscribers,
      totalViews: parsed.totalViews ?? 0,
      totalLikes: parsed.totalLikes ?? 0,
      earningsRp: parsed.earningsRp ?? 0,
      videos: parsed.videos,
    };
  } catch {
    return INITIAL_STATE;
  }
}

function formatShort(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)} jt`;
  if (num >= 10_000) return `${(num / 1_000).toFixed(1)} rb`;
  return num.toLocaleString('id-ID');
}

export function YouTubeStudio({ compact = false, onReward }: YouTubeStudioProps) {
  const [state, setState] = useState<YouTubeState>(() => loadYouTubeState());
  const [tab, setTab] = useState<'create' | 'channel'>('create');
  const [category, setCategory] = useState<ContentCategory>('gaming');
  const [presetId, setPresetId] = useState<string>(GAMING_PRESETS[0].id);
  const [customTitle, setCustomTitle] = useState<string>(GAMING_PRESETS[0].defaultTitle);
  const [phase, setPhase] = useState<'idle' | 'recording' | 'uploading' | 'done'>('idle');
  const [progress, setProgress] = useState(0);
  const [consoleLines, setConsoleLines] = useState<string[]>([]);
  const [lastUploaded, setLastUploaded] = useState<YouTubeVideo | null>(null);
  const [watchingVideo, setWatchingVideo] = useState<YouTubeVideo | null>(null);

  const presets = category === 'gaming' ? GAMING_PRESETS : LIMBO_PRESETS;
  const activePreset = presets.find((p) => p.id === presetId) ?? presets[0];

  // Save to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  // Passive live subscriber & views ticker while app is open
  useEffect(() => {
    const id = window.setInterval(() => {
      setState((prev) => {
        if (prev.videos.length === 0) return prev;
        const boostSubs = Math.max(1, Math.floor(prev.videos.length * 0.6 + Math.random() * 4));
        const boostViews = Math.floor(8 + Math.random() * 24) * Math.min(prev.videos.length, 5);
        const boostLikes = Math.max(1, Math.floor(boostViews * 0.14));
        return {
          ...prev,
          subscribers: prev.subscribers + boostSubs,
          totalViews: prev.totalViews + boostViews,
          totalLikes: prev.totalLikes + boostLikes,
        };
      });
    }, 3200);
    return () => window.clearInterval(id);
  }, []);

  const switchCategory = (next: ContentCategory) => {
    soundEngine.playClick();
    setCategory(next);
    const list = next === 'gaming' ? GAMING_PRESETS : LIMBO_PRESETS;
    setPresetId(list[0].id);
    setCustomTitle(list[0].defaultTitle);
    setPhase('idle');
    setProgress(0);
    setConsoleLines([]);
  };

  const pickPreset = (id: string) => {
    soundEngine.playClick();
    const list = category === 'gaming' ? GAMING_PRESETS : LIMBO_PRESETS;
    const found = list.find((p) => p.id === id);
    if (!found) return;
    setPresetId(found.id);
    setCustomTitle(found.defaultTitle);
    setPhase('idle');
    setProgress(0);
    setConsoleLines([]);
  };

  const startRecordAndUpload = () => {
    if (phase === 'recording' || phase === 'uploading') return;
    soundEngine.playClick();
    setPhase('recording');
    setProgress(0);
    setConsoleLines([]);
    setLastUploaded(null);

    const lines = activePreset.lines;
    let step = 0;

    const recTimer = window.setInterval(() => {
      step++;
      const pct = Math.min(100, Math.round((step / lines.length) * 100));
      setProgress(pct);
      setConsoleLines((prev) => [...prev, lines[step - 1]]);

      if (step >= lines.length) {
        window.clearInterval(recTimer);
        setPhase('uploading');
        setProgress(15);

        let upPct = 15;
        const upTimer = window.setInterval(() => {
          upPct += 25;
          if (upPct >= 100) {
            window.clearInterval(upTimer);
            setProgress(100);

            const isLimbo = category === 'limbo';
            const viralFactor = 1 + Math.random() * 1.4;
            const subsGained = Math.round((isLimbo ? 240 : 180) * viralFactor);
            const views = Math.round((isLimbo ? 3400 : 2600) * viralFactor);
            const likes = Math.round(views * (0.14 + Math.random() * 0.08));
            const revenueRp = Math.round((isLimbo ? 18000 : 14000) * viralFactor);

            const video: YouTubeVideo = {
              id: `vid_${Date.now()}`,
              title: customTitle.trim() || activePreset.defaultTitle,
              category,
              subject: activePreset.name,
              views,
              likes,
              subsGained,
              revenueRp,
              uploadedAt: 'Baru saja',
              accent: activePreset.accent,
            };

            setState((prev) => ({
              subscribers: prev.subscribers + subsGained,
              totalViews: prev.totalViews + views,
              totalLikes: prev.totalLikes + likes,
              earningsRp: prev.earningsRp + revenueRp,
              videos: [video, ...prev.videos],
            }));
            setLastUploaded(video);
            setPhase('done');
            soundEngine.playInteract();
            onReward?.(
              35,
              revenueRp,
              'Video YouTube Tayang!',
              `+${subsGained} Subs · +${views.toLocaleString('id-ID')} Views · +Rp ${revenueRp.toLocaleString('id-ID')}`
            );
          } else {
            setProgress(upPct);
          }
        }, 280);
      }
    }, 380);
  };

  const deleteVideo = (id: string) => {
    soundEngine.playClick();
    setState((prev) => ({
      ...prev,
      videos: prev.videos.filter((v) => v.id !== id),
    }));
    if (watchingVideo?.id === id) setWatchingVideo(null);
  };

  const likeVideo = (id: string) => {
    soundEngine.playHover();
    setState((prev) => ({
      ...prev,
      totalLikes: prev.totalLikes + 1,
      videos: prev.videos.map((v) => (v.id === id ? { ...v, likes: v.likes + 1 } : v)),
    }));
  };

  return (
    <div className="flex h-full flex-col bg-[#0f0f0f] text-white">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 bg-[#1a1a1a] px-3 py-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <div className="flex h-6 w-7 shrink-0 items-center justify-center rounded-md bg-red-600">
            <Play className="h-3.5 w-3.5 fill-white text-white" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-xs font-extrabold tracking-tight">
              YouTube Studio
            </div>
            {!compact && (
              <div className="text-[10px] text-white/60">
                Channel: Hanif Solihin · Gaming &amp; Limbo PC Emulator
              </div>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1 rounded bg-red-600/20 px-2 py-0.5 text-[10px] font-bold text-red-300 tabular-nums shrink-0">
          <Users className="h-3 w-3" />
          {formatShort(state.subscribers)}
        </div>
      </div>

      {/* Live Subscriber Stats Strip */}
      <div className={`grid border-b border-white/10 bg-[#141414] ${compact ? 'grid-cols-3 text-[9px]' : 'grid-cols-4 text-[11px]'} gap-1 px-2.5 py-2`}>
        <div className="rounded bg-white/5 px-2 py-1">
          <div className="flex items-center gap-1 text-white/55">
            <Users className="h-2.5 w-2.5 text-red-400" /> Subs
          </div>
          <div className="font-mono font-bold text-red-300 tabular-nums">
            {state.subscribers.toLocaleString('id-ID')}
          </div>
        </div>
        <div className="rounded bg-white/5 px-2 py-1">
          <div className="flex items-center gap-1 text-white/55">
            <Eye className="h-2.5 w-2.5 text-sky-400" /> Views
          </div>
          <div className="font-mono font-bold text-sky-300 tabular-nums">
            {formatShort(state.totalViews)}
          </div>
        </div>
        <div className="rounded bg-white/5 px-2 py-1">
          <div className="flex items-center gap-1 text-white/55">
            <TrendingUp className="h-2.5 w-2.5 text-emerald-400" /> Rp
          </div>
          <div className="font-mono font-bold text-emerald-300 tabular-nums">
            {formatShort(state.earningsRp)}
          </div>
        </div>
        {!compact && (
          <div className="rounded bg-white/5 px-2 py-1">
            <div className="flex items-center gap-1 text-white/55">
              <ThumbsUp className="h-2.5 w-2.5 text-amber-400" /> Likes
            </div>
            <div className="font-mono font-bold text-amber-300 tabular-nums">
              {formatShort(state.totalLikes)}
            </div>
          </div>
        )}
      </div>

      {/* Main Tabs: Buat Konten vs Channel */}
      <div className="grid grid-cols-2 border-b border-white/10 bg-[#171717] text-[11px] font-bold">
        <button
          onClick={() => setTab('create')}
          className={`flex items-center justify-center gap-1.5 py-1.5 ${
            tab === 'create' ? 'border-b-2 border-red-500 text-white' : 'text-white/55 hover:text-white/80'
          }`}
        >
          <Plus className="h-3.5 w-3.5" /> Buat Konten
        </button>
        <button
          onClick={() => setTab('channel')}
          className={`flex items-center justify-center gap-1.5 py-1.5 ${
            tab === 'channel' ? 'border-b-2 border-red-500 text-white' : 'text-white/55 hover:text-white/80'
          }`}
        >
          <Video className="h-3.5 w-3.5" /> Video ({state.videos.length})
        </button>
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5">
        {tab === 'create' ? (
          <>
            {/* Content Category Toggle */}
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => switchCategory('gaming')}
                className={`flex items-center justify-center gap-1.5 rounded-lg border py-1.5 text-[11px] font-bold transition-colors ${
                  category === 'gaming'
                    ? 'border-emerald-400 bg-emerald-600/25 text-emerald-200'
                    : 'border-white/10 bg-white/5 text-white/70'
                }`}
              >
                <Gamepad2 className="h-3.5 w-3.5" />
                Gaming
              </button>
              <button
                onClick={() => switchCategory('limbo')}
                className={`flex items-center justify-center gap-1.5 rounded-lg border py-1.5 text-[11px] font-bold transition-colors ${
                  category === 'limbo'
                    ? 'border-sky-400 bg-sky-600/25 text-sky-200'
                    : 'border-white/10 bg-white/5 text-white/70'
                }`}
              >
                <Cpu className="h-3.5 w-3.5" />
                Limbo PC Emulator
              </button>
            </div>

            {/* Game / OS Selector */}
            <div className="flex flex-wrap gap-1.5">
              {presets.map((p) => (
                <button
                  key={p.id}
                  onClick={() => pickPreset(p.id)}
                  className={`rounded-md border px-2 py-1 text-[10px] font-semibold transition-colors ${
                    presetId === p.id
                      ? 'border-white bg-white/20 text-white'
                      : 'border-white/10 bg-white/5 text-white/70 hover:bg-white/10'
                  }`}
                >
                  {p.name}
                </button>
              ))}
            </div>

            {/* Live Recording Preview Screen */}
            <div
              className="rounded-lg border border-white/15 bg-black p-2.5 font-mono text-[10px]"
              style={{ borderColor: phase === 'recording' ? '#ef4444' : `${activePreset.accent}66` }}
            >
              <div className="mb-1.5 flex items-center justify-between text-[9px]">
                <span className="flex items-center gap-1 font-bold uppercase" style={{ color: activePreset.accent }}>
                  {category === 'limbo' ? <Monitor className="h-3 w-3" /> : <Gamepad2 className="h-3 w-3" />}
                  {category === 'limbo' ? `Limbo QEMU · ${activePreset.name}` : `Game Capture · ${activePreset.name}`}
                </span>
                {phase === 'recording' && (
                  <span className="flex items-center gap-1 text-red-400 font-bold">
                    <Radio className="h-3 w-3 animate-pulse" /> REC
                  </span>
                )}
                {phase === 'uploading' && (
                  <span className="text-amber-300 font-bold">UPLOAD {progress}%</span>
                )}
                {phase === 'done' && (
                  <span className="text-emerald-400 font-bold">TAYANG!</span>
                )}
              </div>

              <div className="min-h-[68px] space-y-0.5 text-emerald-300/95">
                {consoleLines.length === 0 ? (
                  <div className="text-white/50">
                    {category === 'limbo'
                      ? `Siap boot ${activePreset.name} di Limbo PC Emulator dan rekam konten.`
                      : `Siap merekam gameplay ${activePreset.name} untuk channel YouTube Hanif.`}
                  </div>
                ) : (
                  consoleLines.map((line, idx) => <div key={idx}>{line}</div>)
                )}
              </div>

              {(phase === 'recording' || phase === 'uploading') && (
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded bg-white/10">
                  <div
                    className={`h-full transition-all ${phase === 'uploading' ? 'bg-amber-400' : 'bg-red-500'}`}
                    style={{ width: `${progress}%` }}
                  />
                </div>
              )}
            </div>

            {/* Video Title Input */}
            <div>
              <label className="mb-1 block text-[10px] font-semibold text-white/65">
                Judul Video YouTube
              </label>
              <input
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                className="w-full rounded border border-white/15 bg-[#1b1b1b] px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-red-500"
                placeholder="Masukkan judul konten..."
              />
            </div>

            {/* Action Button */}
            <button
              onClick={startRecordAndUpload}
              disabled={phase === 'recording' || phase === 'uploading'}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-red-600 py-2 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-red-500 disabled:opacity-50"
            >
              {phase === 'recording' ? (
                <>Merekam {category === 'limbo' ? 'Emulator' : 'Game'}...</>
              ) : phase === 'uploading' ? (
                <>Mengupload ke YouTube ({progress}%)...</>
              ) : (
                <>
                  <Upload className="h-3.5 w-3.5" /> Rekam &amp; Upload Konten
                </>
              )}
            </button>

            {lastUploaded && phase === 'done' && (
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/40 p-2 text-[10px] text-emerald-200">
                <div className="font-bold">Konten berhasil tayang!</div>
                <div>
                  +{lastUploaded.subsGained} Subscriber · +{lastUploaded.views.toLocaleString('id-ID')} Views · +Rp{' '}
                  {lastUploaded.revenueRp.toLocaleString('id-ID')}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="space-y-2">
            {watchingVideo && (
              <div className="rounded-lg border border-white/15 bg-black p-2.5">
                <div className="flex items-center justify-between text-[10px] text-white/60">
                  <span style={{ color: watchingVideo.accent }} className="font-bold uppercase">
                    {watchingVideo.category === 'limbo' ? 'Limbo PC Emulator' : 'Gaming'} · {watchingVideo.subject}
                  </span>
                  <button onClick={() => setWatchingVideo(null)} className="text-white/70 hover:text-white">
                    Tutup
                  </button>
                </div>
                <div className="mt-1 text-xs font-bold">{watchingVideo.title}</div>
                <div className="mt-1.5 flex items-center gap-3 text-[10px] text-white/70">
                  <span>{watchingVideo.views.toLocaleString('id-ID')} views</span>
                  <span>+{watchingVideo.subsGained} subs</span>
                  <span className="text-emerald-300">Rp {watchingVideo.revenueRp.toLocaleString('id-ID')}</span>
                </div>
              </div>
            )}

            {state.videos.length === 0 ? (
              <div className="py-8 text-center text-xs text-white/50">
                Belum ada video. Yuk bikin konten gaming atau Limbo PC Emulator!
              </div>
            ) : (
              state.videos.map((v) => (
                <div
                  key={v.id}
                  className="flex flex-col gap-1 rounded-lg border border-white/10 bg-[#181818] p-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      onClick={() => {
                        soundEngine.playClick();
                        setWatchingVideo(v);
                      }}
                      className="text-left text-[11px] font-bold leading-snug text-white hover:text-red-300"
                    >
                      {v.title}
                    </button>
                    <button
                      onClick={() => deleteVideo(v.id)}
                      className="text-white/35 hover:text-red-400"
                      aria-label="Hapus video"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[9px] text-white/60">
                    <span className="font-bold uppercase" style={{ color: v.accent }}>
                      {v.category === 'limbo' ? 'Limbo' : 'Game'} · {v.subject}
                    </span>
                    <span>{formatShort(v.views)} views</span>
                    <span>+{v.subsGained} subs</span>
                    <span>{v.uploadedAt}</span>
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-[10px]">
                    <button
                      onClick={() => likeVideo(v.id)}
                      className="flex items-center gap-1 rounded bg-white/10 px-2 py-0.5 hover:bg-red-600/40"
                    >
                      <Heart className="h-2.5 w-2.5 text-red-400" /> {v.likes.toLocaleString('id-ID')}
                    </button>
                    <span className="ml-auto font-mono text-emerald-300">
                      Rp {v.revenueRp.toLocaleString('id-ID')}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
