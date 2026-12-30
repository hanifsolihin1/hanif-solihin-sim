import { Volume2, VolumeX, X } from 'lucide-react';
import { GameSettings, GraphicsQuality, TimeOfDay } from '../game/types';
import { soundEngine } from '../game/audio';

interface SettingsModalProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onClose: () => void;
}

export function SettingsModal({ settings, onChange, onClose }: SettingsModalProps) {
  const update = <K extends keyof GameSettings>(key: K, val: GameSettings[K]) => {
    soundEngine.playClick();
    onChange({ ...settings, [key]: val });
  };

  const times: { value: TimeOfDay; label: string }[] = [
    { value: 'pagi', label: 'Pagi' },
    { value: 'siang', label: 'Siang' },
    { value: 'sore', label: 'Sore' },
    { value: 'malam', label: 'Malam' },
  ];

  const qualities: { value: GraphicsQuality; label: string }[] = [
    { value: 'low', label: 'Rendah' },
    { value: 'medium', label: 'Sedang' },
    { value: 'high', label: 'HD' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-xl border border-white/15 bg-[#0e1417] text-white shadow-[0_24px_64px_rgba(0,0,0,0.8)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#151e22] px-6 py-4">
          <div>
            <h2 className="font-display text-3xl font-extrabold uppercase italic tracking-wide text-white">
              Settings
            </h2>
            <p className="text-xs text-white/60">Grafis, audio, kamera, dan waktu permainan</p>
          </div>
          <button
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="flex h-10 w-10 items-center justify-center border border-white/15 text-white/80 transition-colors hover:bg-white hover:text-[#0e1417]"
            aria-label="Tutup Pengaturan"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex flex-col gap-5 p-6 text-sm">
          {/* Graphics Quality */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-white/90">Kualitas Grafis & Bayangan</span>
              <span className="font-mono text-xs text-[#f5a623] uppercase">{settings.graphics}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {qualities.map((q) => (
                <button
                  key={q.value}
                  onClick={() => update('graphics', q.value)}
                  className={`py-2.5 font-display text-base font-bold uppercase tracking-wider transition-colors ${
                    settings.graphics === q.value
                      ? 'bg-[#3ea35d] text-[#07110a]'
                      : 'border border-white/15 bg-[#161f24] text-white/80 hover:bg-white/10'
                  }`}
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>

          {/* Time of Day */}
          <div className="flex flex-col gap-2">
            <span className="font-semibold text-white/90">Waktu / Suasana Langit</span>
            <div className="grid grid-cols-4 gap-2">
              {times.map((t) => (
                <button
                  key={t.value}
                  onClick={() => update('timeOfDay', t.value)}
                  className={`py-2 font-display text-base font-bold uppercase tracking-wider transition-colors ${
                    settings.timeOfDay === t.value
                      ? 'bg-[#f5a623] text-[#140e02]'
                      : 'border border-white/15 bg-[#161f24] text-white/80 hover:bg-white/10'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Audio controls */}
          <div className="flex flex-col gap-3 border-t border-white/10 pt-4">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-white/90">Suara Game (Audio)</span>
              <button
                onClick={() => update('muted', !settings.muted)}
                className={`flex items-center gap-2 px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors ${
                  settings.muted
                    ? 'bg-red-500/20 text-red-300 border border-red-400/40'
                    : 'bg-[#3ea35d]/20 text-[#7be09b] border border-[#3ea35d]/50'
                }`}
              >
                {settings.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                {settings.muted ? 'Mati' : 'Aktif'}
              </button>
            </div>

            <label className="flex flex-col gap-1.5">
              <div className="flex justify-between text-xs text-white/70">
                <span>Volume Efek (SFX)</span>
                <span className="font-mono tabular-nums">{Math.round(settings.sfxVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.sfxVolume}
                onChange={(e) => onChange({ ...settings, sfxVolume: Number(e.target.value) })}
                className="accent-[#3ea35d]"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <div className="flex justify-between text-xs text-white/70">
                <span>Volume Suasana Alam</span>
                <span className="font-mono tabular-nums">{Math.round(settings.ambienceVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.ambienceVolume}
                onChange={(e) => onChange({ ...settings, ambienceVolume: Number(e.target.value) })}
                className="accent-[#3ea35d]"
              />
            </label>
          </div>

          {/* Camera */}
          <div className="flex flex-col gap-3 border-t border-white/10 pt-4">
            <label className="flex flex-col gap-1.5">
              <div className="flex justify-between text-xs text-white/70">
                <span>Sensitivitas Kamera</span>
                <span className="font-mono tabular-nums">{settings.sensitivity.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min={0.4}
                max={2.0}
                step={0.1}
                value={settings.sensitivity}
                onChange={(e) => onChange({ ...settings, sensitivity: Number(e.target.value) })}
                className="accent-[#f5a623]"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer pt-1">
              <span className="text-sm text-white/85">Balik Sumbu Vertikal Kamera (Invert Y)</span>
              <input
                type="checkbox"
                checked={settings.invertY}
                onChange={(e) => update('invertY', e.target.checked)}
                className="h-4 w-4 accent-[#f5a623]"
              />
            </label>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-white/10 bg-[#151e22] px-6 py-3.5">
          <button
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="bg-white px-7 py-2 font-display text-lg font-extrabold uppercase tracking-wider text-[#0a0f12] transition-colors hover:bg-[#3ea35d] hover:text-white"
          >
            Simpan & Kembali
          </button>
        </div>
      </div>
    </div>
  );
}

interface CreditsModalProps {
  onClose: () => void;
}

export function CreditsModal({ onClose }: CreditsModalProps) {
  const entries = [
    { role: 'Judul Permainan', name: 'Hanif Solihin Simulator' },
    { role: 'Tokoh Utama', name: 'Hanif Solihin' },
    { role: 'Latar Dunia 3D', name: 'Perumahan Griya Tanjung Wahid Gandus & SMA IT Izzuddin' },
    { role: 'Tekstur & Grafis', name: 'Procedural HD Indonesian Textures & Three.js WebGL' },
    { role: 'Kostum Karakter', name: 'Seragam SMA Putih Abu-Abu & Kaos Bebas Rumah' },
    { role: 'Audio & Efek', name: 'Web Audio API Synthesizer' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-4">
      <div className="w-full max-w-lg border border-white/15 bg-[#0e1417] text-white shadow-[0_24px_64px_rgba(0,0,0,0.85)]">
        <div className="flex items-center justify-between border-b border-white/10 bg-[#151e22] px-6 py-4">
          <div>
            <h2 className="font-display text-3xl font-extrabold uppercase italic tracking-wide">
              Credits
            </h2>
            <p className="text-xs text-white/60">Hanif Solihin Simulator · Edisi Indonesia</p>
          </div>
          <button
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="flex h-10 w-10 items-center justify-center border border-white/15 text-white/80 transition-colors hover:bg-white hover:text-[#0e1417]"
            aria-label="Tutup Credits"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-col divide-y divide-white/10 px-6 py-3">
          {entries.map((item) => (
            <div key={item.role} className="flex flex-col gap-0.5 py-3">
              <span className="text-[11px] font-semibold uppercase tracking-widest text-[#f5a623]">
                {item.role}
              </span>
              <span className="font-display text-xl font-bold tracking-wide text-white">
                {item.name}
              </span>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between border-t border-white/10 bg-[#151e22] px-6 py-3.5">
          <span className="text-xs text-white/50">Terima kasih sudah bermain!</span>
          <button
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="bg-white px-7 py-2 font-display text-lg font-extrabold uppercase tracking-wider text-[#0a0f12] transition-colors hover:bg-[#f5a623]"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
