import { useEffect, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Bug,
  CheckCircle2,
  Cpu,
  Globe,
  HardDrive,
  Laptop,
  Monitor,
  Play,
  PlaySquare,
  Power,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Square,
  Terminal,
  Trash2,
  X,
} from 'lucide-react';
import { soundEngine } from '../game/audio';
import { YouTubeStudio } from './YouTubeStudio';

type LaptopApp = 'desktop' | 'browser' | 'vmware' | 'testos' | 'malware' | 'youtube';

interface LaptopModalProps {
  onClose: () => void;
  onReward?: (xp: number, money: number, title: string, detail: string) => void;
}

const BOOKMARKS = [
  {
    id: 'izzuddin',
    url: 'https://smait-izzuddin.sch.id',
    title: 'SMA IT Izzuddin Gandus',
    desc: 'Portal resmi SMA IT Izzuddin Palembang. Jadwal pelajaran XI IPA 1, info ekskul Robotika & Informatika, serta prestasi siswa.',
    body: 'Selamat datang di portal siswa SMA IT Izzuddin Gandus! Hari ini kelas XI IPA 1 belajar Turunan Fungsi bersama Pak Guru dan praktikum VMware & Keamanan Siber di lab komputer.',
  },
  {
    id: 'wiki',
    url: 'https://id.wikipedia.org/wiki/Virtual_machine',
    title: 'Mesin Virtual (Wikipedia)',
    desc: 'Penjelasan singkat cara kerja hypervisor seperti VMware Player untuk menjalankan sistem operasi secara terisolasi.',
    body: 'Mesin virtual (VM) memungkinkan pengguna menjalankan sistem operasi tamu seperti Ubuntu, Windows 10, atau Android-x86 di dalam OS utama dengan aman tanpa mengubah partisi harddisk asli.',
  },
  {
    id: 'malware',
    url: 'https://sandbox.edu/keamanan-siber',
    title: 'Lab Edukasi Anti-Malware',
    desc: 'Panduan aman mengenali file EICAR, adware, trojan, dan ransomware hanya menggunakan simulasi sandbox.',
    body: 'File uji seperti EICAR-Test.txt adalah standar aman internasional untuk menguji antivirus tanpa bahaya nyata. Selalu lakukan analisis di lingkungan virtual yang terisolasi!',
  },
  {
    id: 'news',
    url: 'https://teknologi.gandus.id',
    title: 'Berita Teknologi Palembang',
    desc: 'Tips merawat laptop pelajar, dual-boot Linux, dan rekomendasi spesifikasi VMware Player untuk praktikum sekolah.',
    body: 'Siswa SMA di Gandus semakin aktif belajar sistem operasi Linux, jaringan komputer, dan keamanan informasi menggunakan laptop harian ber-RAM 8 GB.',
  },
];

const VM_IMAGES = [
  {
    id: 'win10',
    name: 'Windows 10 Pro',
    ram: '4 GB',
    cpu: '2 Core',
    disk: '40 GB',
    accent: '#0ea5e9',
    bg: 'linear-gradient(135deg, #0c4a6e 0%, #0284c7 60%, #082f49 100%)',
    bootLines: [
      'VMware BIOS v6.00... OK',
      'Loading Windows Boot Manager...',
      'Checking virtual NTFS volume (40 GB)... OK',
      'Starting Windows 10 Pro (64-bit)...',
      'Desktop Ready · IP: 192.168.18.14 (NAT)',
    ],
  },
  {
    id: 'ubuntu',
    name: 'Ubuntu 24.04 LTS',
    ram: '2 GB',
    cpu: '2 Core',
    disk: '25 GB',
    accent: '#f97316',
    bg: 'linear-gradient(135deg, #431407 0%, #9a3412 55%, #1e1b4b 100%)',
    bootLines: [
      'GRUB Loading Linux kernel 6.8...',
      '[ OK ] Started systemd-journald',
      '[ OK ] Reached target Network',
      '[ OK ] Started GNOME Display Manager',
      'hanif@ubuntu-vm:~$ siap digunakan!',
    ],
  },
  {
    id: 'winxp',
    name: 'Windows XP Legacy',
    ram: '512 MB',
    cpu: '1 Core',
    disk: '10 GB',
    accent: '#22c55e',
    bg: 'linear-gradient(180deg, #2563eb 0%, #60a5fa 60%, #22c55e 60%, #15803d 100%)',
    bootLines: [
      'PhoenixBIOS 4.0 Release 6.0...',
      'Booting from Virtual IDE0...',
      'Windows XP Professional SP3...',
      'Welcome to Windows XP!',
    ],
  },
  {
    id: 'android',
    name: 'Android-x86 9.0',
    ram: '2 GB',
    cpu: '2 Core',
    disk: '16 GB',
    accent: '#10b981',
    bg: 'linear-gradient(150deg, #064e3b 0%, #10b981 55%, #0f172a 100%)',
    bootLines: [
      'ISOLINUX Android-x86 booting...',
      'Mounting virtual /system & /data...',
      'Starting Zygote runtime...',
      'Android Launcher Ready!',
    ],
  },
];

const MALWARE_SAMPLES = [
  {
    id: 'eicar',
    name: 'EICAR-Test.txt',
    risk: 'Uji Standar',
    cpuPeak: 32,
    color: '#38bdf8',
    log: [
      '[INFO] Menjalankan file uji aman EICAR di Sandbox...',
      '[SCAN] Deteksi signature: EICAR-Standard-Antivirus-Test-File',
      '[ACTION] Tidak ada kerusakan nyata. Sistem tetap terisolasi.',
    ],
  },
  {
    id: 'adware',
    name: 'Sim-Adware.mock',
    risk: 'Rendah (Simulasi)',
    cpuPeak: 58,
    color: '#f59e0b',
    log: [
      '[SIM] Pop-up iklan palsu mencoba muncul (diblokir sandbox).',
      '[PROC] Percobaan ubah homepage browser palsu terdeteksi.',
      '[DEFENSE] Izin jaringan sandbox diputus otomatis.',
    ],
  },
  {
    id: 'trojan',
    name: 'Sim-Trojan.mock',
    risk: 'Tinggi (Simulasi)',
    cpuPeak: 82,
    color: '#f97316',
    log: [
      '[SIM] Proses palsu mencoba membuka port 4444 (dummy).',
      '[SCAN] Heuristik mendeteksi perilaku mencurigakan!',
      '[GUARD] Koneksi keluar diblokir oleh firewall virtual.',
    ],
  },
  {
    id: 'ransom',
    name: 'Sim-Ransom.mock',
    risk: 'Kritis (Simulasi)',
    cpuPeak: 94,
    color: '#ef4444',
    log: [
      '[SIM] Mencoba mengenkripsi file dummy di /sandbox/temp/...',
      '[ALERT] Deteksi aktivitas tulis massal tiruan!',
      '[ROLLBACK] Snapshot VMware siap memulihkan data aman.',
    ],
  },
];

export function LaptopModal({ onClose, onReward }: LaptopModalProps) {
  const [app, setApp] = useState<LaptopApp>('desktop');
  const [timeStr, setTimeStr] = useState('19:45');

  // Browser state
  const [urlInput, setUrlInput] = useState(BOOKMARKS[0].url);
  const [activeSite, setActiveSite] = useState(BOOKMARKS[0]);
  const [searchQuery, setSearchQuery] = useState('');

  // VMware state
  const [vmId, setVmId] = useState(VM_IMAGES[0].id);
  const [vmStatus, setVmStatus] = useState<'off' | 'booting' | 'on'>('off');
  const [bootLog, setBootLog] = useState<string[]>([]);

  // Test OS state
  const [cpuLoad, setCpuLoad] = useState(14);
  const [ramLoad, setRamLoad] = useState(38);
  const [diskSpeed, setDiskSpeed] = useState(520);
  const [osTesting, setOsTesting] = useState(false);
  const [osTestDone, setOsTestDone] = useState(false);

  // Malware Sandbox state (100% harmless educational simulation)
  const [selectedSample, setSelectedSample] = useState(MALWARE_SAMPLES[0].id);
  const [sandboxRunning, setSandboxRunning] = useState(false);
  const [sandboxCpu, setSandboxCpu] = useState(6);
  const [sandboxInfected, setSandboxInfected] = useState(false);
  const [sandboxLogs, setSandboxLogs] = useState<string[]>([
    '[READY] Sandbox terisolasi aktif · Mode Edukasi Aman.',
  ]);

  const currentVm = VM_IMAGES.find((v) => v.id === vmId) || VM_IMAGES[0];
  const currentSample = MALWARE_SAMPLES.find((s) => s.id === selectedSample) || MALWARE_SAMPLES[0];

  useEffect(() => {
    const update = () => {
      const d = new Date();
      setTimeStr(
        `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
      );
    };
    update();
    const t = window.setInterval(update, 15000);
    return () => window.clearInterval(t);
  }, []);

  const powerOnVm = () => {
    soundEngine.playClick();
    setVmStatus('booting');
    setBootLog([]);
    currentVm.bootLines.forEach((line, idx) => {
      window.setTimeout(() => {
        setBootLog((prev) => [...prev, line]);
        if (idx === currentVm.bootLines.length - 1) {
          setVmStatus('on');
          soundEngine.playInteract();
        }
      }, 360 * (idx + 1));
    });
  };

  const powerOffVm = () => {
    soundEngine.playClick();
    setVmStatus('off');
    setBootLog([]);
  };

  const runOsBenchmark = () => {
    if (osTesting) return;
    soundEngine.playClick();
    setOsTesting(true);
    setOsTestDone(false);
    let step = 0;
    const id = window.setInterval(() => {
      step++;
      setCpuLoad(Math.min(98, 25 + step * 18));
      setRamLoad(Math.min(89, 42 + step * 10));
      setDiskSpeed(480 + Math.floor(Math.random() * 680));
      if (step >= 5) {
        window.clearInterval(id);
        setOsTesting(false);
        setOsTestDone(true);
        setCpuLoad(22);
        soundEngine.playInteract();
        onReward?.(25, 0, 'Test OS Selesai', 'Benchmark OS & hardware berjalan stabil! XP +25');
      }
    }, 320);
  };

  const runMalwareSim = () => {
    if (sandboxRunning) return;
    soundEngine.playClick();
    setSandboxRunning(true);
    setSandboxInfected(false);
    setSandboxLogs([`[INIT] Memuat sampel tiruan ${currentSample.name}...`]);
    setSandboxCpu(currentSample.cpuPeak);
    currentSample.log.forEach((line, idx) => {
      window.setTimeout(() => {
        setSandboxLogs((prev) => [...prev, line]);
        if (idx === currentSample.log.length - 1) {
          setSandboxRunning(false);
          setSandboxInfected(true);
          soundEngine.playHorn();
        }
      }, 420 * (idx + 1));
    });
  };

  const cleanSandbox = () => {
    soundEngine.playInteract();
    setSandboxInfected(false);
    setSandboxCpu(6);
    setSandboxLogs((prev) => [
      ...prev,
      `[CLEAN] ${currentSample.name} berhasil dikarantina & snapshot dipulihkan!`,
    ]);
    onReward?.(30, 5000, 'Sandbox Bersih', 'Analisis aman selesai! +30 XP, +Rp5.000');
  };

  const filteredBookmarks = BOOKMARKS.filter(
    (b) =>
      b.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.desc.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 md:p-6">
      <div className="flex h-[90vh] max-h-[640px] w-full max-w-4xl flex-col overflow-hidden rounded-xl border-4 border-[#333c48] bg-[#0b1016] text-white shadow-[0_30px_90px_rgba(0,0,0,0.9)]">
        {/* Laptop Top Bezel */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#151b23] px-4 py-2">
          <div className="flex items-center gap-2">
            <Laptop className="h-4 w-4 text-[#38bdf8]" />
            <span className="font-display text-base font-bold uppercase tracking-wider">
              HanifBook Laptop · Windows &amp; Lab VM
            </span>
          </div>
          <div className="flex items-center gap-2">
            {app !== 'desktop' && (
              <button
                onClick={() => {
                  soundEngine.playClick();
                  setApp('desktop');
                }}
                className="flex items-center gap-1 rounded bg-white/10 px-2.5 py-1 text-xs font-semibold hover:bg-white/20"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Desktop
              </button>
            )}
            <button
              onClick={onClose}
              className="flex h-7 w-7 items-center justify-center rounded bg-red-500/20 text-red-300 hover:bg-red-500 hover:text-white"
              aria-label="Tutup Laptop"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Main Screen Workspace */}
        <div className="relative flex-1 overflow-y-auto bg-gradient-to-br from-[#0f172a] via-[#132a46] to-[#0a3636]">
          {app === 'desktop' && (
            <div className="flex h-full flex-col justify-between p-5">
              <div>
                <div className="mb-4 text-xs text-white/65">
                  Perumahan Griya Tanjung Wahid Gandus · Pilih aplikasi untuk dimainkan:
                </div>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
                  {[
                    { id: 'youtube' as const, name: 'YouTube Studio', sub: 'Gaming & Limbo PC Emulator', icon: PlaySquare, color: 'bg-red-600' },
                    { id: 'browser' as const, name: 'Browser', sub: 'Web & Portal Sekolah', icon: Globe, color: 'bg-sky-500' },
                    { id: 'vmware' as const, name: 'VMware Player', sub: 'Jalankan OS Virtual', icon: Monitor, color: 'bg-amber-500' },
                    { id: 'testos' as const, name: 'Test OS', sub: 'Benchmark & Hardware', icon: Cpu, color: 'bg-emerald-500' },
                    { id: 'malware' as const, name: 'Malware Lab', sub: 'Sandbox Simulasi Aman', icon: Bug, color: 'bg-rose-500' },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          soundEngine.playClick();
                          setApp(item.id);
                        }}
                        className="flex flex-col items-center gap-2 rounded-lg border border-white/15 bg-black/40 p-4 text-center transition-colors hover:border-white/45 hover:bg-black/60"
                      >
                        <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${item.color} shadow-lg`}>
                          <Icon className="h-6 w-6 text-white" />
                        </div>
                        <div className="font-display text-lg font-bold uppercase tracking-wide">
                          {item.name}
                        </div>
                        <div className="text-[11px] text-white/65">{item.sub}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-lg border border-emerald-400/25 bg-black/45 p-3 text-xs text-white/80">
                <span className="font-bold text-emerald-300">Tips:</span> Buka <strong>VMware Player</strong> untuk boot Windows/Linux virtual, atau gunakan <strong>Malware Lab</strong> (100% simulasi aman) untuk belajar antivirus.
              </div>
            </div>
          )}

          {/* 1. BROWSER */}
          {app === 'browser' && (
            <div className="flex h-full flex-col bg-[#0f172a]">
              <div className="flex flex-wrap items-center gap-2 border-b border-white/10 bg-[#1e293b] p-2.5">
                <div className="flex flex-1 items-center gap-2 rounded bg-[#0b1016] px-3 py-1.5 text-xs">
                  <Globe className="h-3.5 w-3.5 text-sky-400" />
                  <input
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    className="flex-1 bg-transparent text-white outline-none"
                    aria-label="URL Browser"
                  />
                </div>
                <div className="flex items-center gap-1 rounded bg-[#0b1016] px-2.5 py-1.5 text-xs">
                  <Search className="h-3.5 w-3.5 text-white/50" />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari artikel..."
                    className="w-28 bg-transparent text-white outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 border-b border-white/10 bg-[#162032] px-3 py-2">
                {filteredBookmarks.map((b) => (
                  <button
                    key={b.id}
                    onClick={() => {
                      soundEngine.playClick();
                      setActiveSite(b);
                      setUrlInput(b.url);
                    }}
                    className={`rounded px-2.5 py-1 text-[11px] font-semibold ${
                      activeSite.id === b.id ? 'bg-sky-500 text-black' : 'bg-white/10 text-white/80 hover:bg-white/20'
                    }`}
                  >
                    {b.title}
                  </button>
                ))}
              </div>

              <div className="flex-1 overflow-y-auto p-5">
                <div className="mx-auto max-w-2xl rounded-lg border border-white/10 bg-[#162032] p-5">
                  <div className="text-[11px] font-mono text-sky-300">{activeSite.url}</div>
                  <h3 className="mt-1 font-display text-2xl font-extrabold text-white">
                    {activeSite.title}
                  </h3>
                  <p className="mt-2 text-sm text-white/75">{activeSite.desc}</p>
                  <div className="mt-4 border-t border-white/10 pt-4 text-sm leading-relaxed text-white/90">
                    {activeSite.body}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. VMWARE PLAYER */}
          {app === 'vmware' && (
            <div className="grid h-full grid-cols-1 bg-[#12161c] md:grid-cols-[240px_1fr]">
              <div className="flex flex-col border-b border-white/10 bg-[#181e27] p-3 md:border-r md:border-b-0">
                <div className="mb-2 text-xs font-bold uppercase tracking-wider text-amber-400">
                  VMware Player · Library
                </div>
                <div className="space-y-1.5">
                  {VM_IMAGES.map((vm) => (
                    <button
                      key={vm.id}
                      onClick={() => {
                        soundEngine.playClick();
                        setVmId(vm.id);
                        setVmStatus('off');
                        setBootLog([]);
                      }}
                      className={`w-full rounded border p-2.5 text-left text-xs transition-colors ${
                        vmId === vm.id
                          ? 'border-amber-400 bg-amber-500/15 text-white'
                          : 'border-white/10 bg-black/25 text-white/75 hover:bg-black/45'
                      }`}
                    >
                      <div className="font-bold">{vm.name}</div>
                      <div className="mt-0.5 text-[10px] text-white/60">
                        {vm.ram} RAM · {vm.cpu} · {vm.disk}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-display text-xl font-bold uppercase">{currentVm.name}</div>
                    <div className="text-[11px] text-white/60">
                      Status:{' '}
                      <span
                        className={
                          vmStatus === 'on'
                            ? 'text-emerald-400 font-bold'
                            : vmStatus === 'booting'
                            ? 'text-amber-300 font-bold'
                            : 'text-white/50'
                        }
                      >
                        {vmStatus === 'on' ? 'Powered On' : vmStatus === 'booting' ? 'Booting...' : 'Powered Off'}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {vmStatus === 'off' ? (
                      <button
                        onClick={powerOnVm}
                        className="flex items-center gap-1.5 rounded bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-black hover:bg-emerald-400"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" /> Power On
                      </button>
                    ) : (
                      <>
                        <button
                          onClick={powerOnVm}
                          className="flex items-center gap-1 rounded bg-amber-500/20 px-3 py-1.5 text-xs font-bold text-amber-300 hover:bg-amber-500/35"
                        >
                          <RefreshCw className="h-3.5 w-3.5" /> Restart
                        </button>
                        <button
                          onClick={powerOffVm}
                          className="flex items-center gap-1 rounded bg-red-500/20 px-3 py-1.5 text-xs font-bold text-red-300 hover:bg-red-500/35"
                        >
                          <Power className="h-3.5 w-3.5" /> Power Off
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div
                  style={{ background: vmStatus === 'on' ? currentVm.bg : '#05070a' }}
                  className="flex flex-1 flex-col rounded-lg border border-white/15 p-4 font-mono text-xs"
                >
                  {vmStatus === 'off' && (
                    <div className="m-auto text-center text-white/50">
                      <Monitor className="mx-auto mb-2 h-10 w-10 opacity-45" />
                      <div>Mesin virtual mati. Klik <strong>Power On</strong> untuk menjalankan {currentVm.name}.</div>
                    </div>
                  )}
                  {vmStatus === 'booting' && (
                    <div className="space-y-1.5 text-emerald-300">
                      <div className="flex items-center gap-2 text-amber-300">
                        <Terminal className="h-4 w-4" /> Virtual BIOS Boot Sequence...
                      </div>
                      {bootLog.map((l, i) => (
                        <div key={i}>{l}</div>
                      ))}
                    </div>
                  )}
                  {vmStatus === 'on' && (
                    <div className="flex h-full flex-col justify-between">
                      <div className="flex items-center justify-between rounded bg-black/45 px-3 py-1.5 text-[11px]">
                        <span>{currentVm.name} (Virtual Guest)</span>
                        <span className="text-emerald-300">NAT Connected</span>
                      </div>
                      <div className="my-auto grid grid-cols-3 gap-3 text-center">
                        <div className="rounded bg-black/45 p-3">
                          <Terminal className="mx-auto h-5 w-5 text-emerald-300" />
                          <div className="mt-1 text-[10px]">Terminal</div>
                        </div>
                        <div className="rounded bg-black/45 p-3">
                          <HardDrive className="mx-auto h-5 w-5 text-sky-300" />
                          <div className="mt-1 text-[10px]">Disk {currentVm.disk}</div>
                        </div>
                        <div className="rounded bg-black/45 p-3">
                          <ShieldCheck className="mx-auto h-5 w-5 text-amber-300" />
                          <div className="mt-1 text-[10px]">Snapshot OK</div>
                        </div>
                      </div>
                      <div className="rounded bg-black/55 px-3 py-1.5 text-[10px] text-white/80">
                        {currentVm.bootLines[currentVm.bootLines.length - 1]}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 3. TEST OS */}
          {app === 'testos' && (
            <div className="flex h-full flex-col gap-4 bg-[#0f1419] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-2xl font-bold uppercase text-emerald-400">
                    Test OS &amp; System Diagnostic
                  </h3>
                  <p className="text-xs text-white/65">
                    Uji kestabilan CPU, RAM, dan kecepatan disk virtual laptop Hanif
                  </p>
                </div>
                <button
                  onClick={runOsBenchmark}
                  disabled={osTesting}
                  className="flex items-center gap-2 rounded bg-emerald-500 px-4 py-2 text-xs font-bold text-black hover:bg-emerald-400 disabled:opacity-50"
                >
                  <Activity className="h-4 w-4" />
                  {osTesting ? 'Menguji...' : 'Jalankan Benchmark'}
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-lg border border-white/10 bg-black/40 p-4">
                  <div className="text-xs text-white/60">Penggunaan CPU</div>
                  <div className="mt-1 font-mono text-2xl font-bold text-sky-400">{cpuLoad}%</div>
                  <div className="mt-2 h-2 bg-white/10">
                    <div className="h-full bg-sky-400 transition-all" style={{ width: `${cpuLoad}%` }} />
                  </div>
                </div>
                <div className="rounded-lg border border-white/10 bg-black/40 p-4">
                  <div className="text-xs text-white/60">Penggunaan RAM</div>
                  <div className="mt-1 font-mono text-2xl font-bold text-amber-400">{ramLoad}%</div>
                  <div className="mt-2 h-2 bg-white/10">
                    <div className="h-full bg-amber-400 transition-all" style={{ width: `${ramLoad}%` }} />
                  </div>
                </div>
                <div className="rounded-lg border border-white/10 bg-black/40 p-4">
                  <div className="text-xs text-white/60">Kecepatan SSD</div>
                  <div className="mt-1 font-mono text-2xl font-bold text-emerald-400">{diskSpeed} MB/s</div>
                  <div className="mt-2 text-[10px] text-white/55">NVMe Virtual Bus</div>
                </div>
              </div>

              <div className="rounded-lg border border-white/10 bg-black/35 p-4 font-mono text-xs text-white/80 space-y-1">
                <div>OS Host: HanifOS 1.0 · x86_64</div>
                <div>CPU Virtual: Quad-Core 3.20 GHz</div>
                <div>Memori: 8192 MB DDR4</div>
                {osTestDone && (
                  <div className="pt-2 flex items-center gap-1.5 text-emerald-400 font-bold">
                    <CheckCircle2 className="h-4 w-4" /> Semua tes hardware &amp; OS LULUS!
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 4. TESTING MALWARE (SAFE EDUCATIONAL SANDBOX) */}
          {app === 'malware' && (
            <div className="flex h-full flex-col gap-3 bg-[#150f12] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-rose-500/35 bg-rose-950/40 px-3 py-2">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="h-5 w-5 text-rose-400" />
                  <div>
                    <div className="font-display text-lg font-bold uppercase leading-none text-rose-300">
                      Testing Malware · Sandbox Edukasi
                    </div>
                    <div className="text-[10px] text-white/70">
                      100% simulasi aman (tanpa kode berbahaya asli) untuk belajar analisis antivirus
                    </div>
                  </div>
                </div>
                <span className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${sandboxInfected ? 'bg-red-500 text-white' : 'bg-emerald-500 text-black'}`}>
                  {sandboxInfected ? 'Perlu Karantina' : 'Aman'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {MALWARE_SAMPLES.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => {
                      soundEngine.playClick();
                      setSelectedSample(s.id);
                    }}
                    className={`rounded border p-2.5 text-left text-[11px] ${
                      selectedSample === s.id
                        ? 'border-rose-400 bg-rose-500/20 text-white'
                        : 'border-white/10 bg-black/35 text-white/75 hover:bg-black/55'
                    }`}
                  >
                    <div className="font-mono font-bold">{s.name}</div>
                    <div className="mt-0.5 text-[10px]" style={{ color: s.color }}>
                      {s.risk}
                    </div>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={runMalwareSim}
                  disabled={sandboxRunning}
                  className="flex items-center gap-1.5 rounded bg-rose-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-rose-500 disabled:opacity-50"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  {sandboxRunning ? 'Menganalisis...' : 'Jalankan Simulasi'}
                </button>
                <button
                  onClick={cleanSandbox}
                  className="flex items-center gap-1.5 rounded bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Karantina &amp; Bersihkan
                </button>
                <div className="ml-auto flex items-center gap-2 text-xs font-mono">
                  <span>CPU Sandbox:</span>
                  <span className={sandboxCpu > 65 ? 'text-red-400 font-bold' : 'text-emerald-400 font-bold'}>
                    {sandboxCpu}%
                  </span>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto rounded border border-white/10 bg-black/70 p-3 font-mono text-[11px] space-y-1 text-emerald-300">
                {sandboxLogs.map((l, idx) => (
                  <div
                    key={idx}
                    className={
                      l.startsWith('[ALERT]')
                        ? 'text-red-400 font-bold'
                        : l.startsWith('[SIM]') || l.startsWith('[PROC]')
                        ? 'text-amber-300'
                        : l.startsWith('[CLEAN]')
                        ? 'text-emerald-400 font-bold'
                        : 'text-sky-200'
                    }
                  >
                    {l}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5. YOUTUBE STUDIO (GAMING & LIMBO PC EMULATOR) */}
          {app === 'youtube' && (
            <div className="h-full">
              <YouTubeStudio onReward={onReward} />
            </div>
          )}
        </div>

        {/* Bottom Windows-style Taskbar */}
        <div className="flex h-10 items-center justify-between border-t border-white/10 bg-[#0b1016] px-3 text-xs">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setApp('desktop')}
              className="flex items-center gap-1 rounded bg-sky-500/20 px-2.5 py-1 text-sky-300 hover:bg-sky-500/35"
            >
              <Square className="h-3 w-3 fill-current" /> Start
            </button>
            <button onClick={() => setApp('browser')} className="rounded px-2 py-1 text-white/70 hover:bg-white/10">
              Browser
            </button>
            <button onClick={() => setApp('vmware')} className="rounded px-2 py-1 text-white/70 hover:bg-white/10">
              VMware
            </button>
            <button onClick={() => setApp('testos')} className="rounded px-2 py-1 text-white/70 hover:bg-white/10">
              Test OS
            </button>
            <button onClick={() => setApp('youtube')} className="rounded px-2 py-1 text-red-300 hover:bg-red-500/20">
              YouTube
            </button>
            <button onClick={() => setApp('malware')} className="rounded px-2 py-1 text-white/70 hover:bg-white/10">
              Lab
            </button>
          </div>
          <div className="font-mono text-[11px] text-white/70">{timeStr}</div>
        </div>
      </div>
    </div>
  );
}
