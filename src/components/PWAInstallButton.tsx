import { useState } from 'react';
import { Check, Copy, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { soundEngine } from '../game/audio';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copied, setCopied] = useState(false);

  // Hide inside standalone single-file HTML or already-installed fullscreen app
  if (
    typeof window !== 'undefined' &&
    (window.location.protocol === 'file:' ||
      (window as unknown as { __HANIF_STANDALONE__?: boolean }).__HANIF_STANDALONE__ ||
      isInstalled)
  ) {
    return null;
  }

  const appUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/` : '';

  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(appUrl);
      setCopied(true);
      soundEngine.playClick();
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleClick = () => {
    soundEngine.playClick();
    if (isInstallable) {
      install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        onMouseEnter={() => soundEngine.playHover()}
        onClick={handleClick}
        className="flex items-center gap-2 border border-[#f5a623]/60 bg-[#f5a623]/15 px-4 py-1.5 font-display text-base font-bold uppercase tracking-wider text-[#ffd17a] transition-colors hover:bg-[#f5a623] hover:text-[#140e02]"
      >
        <Smartphone className="h-4 w-4" />
        {isInstallable ? 'Install App' : 'Jadi APK'}
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-4 text-left">
          <div className="w-full max-w-lg border border-white/15 bg-[#0e1417] text-white shadow-[0_24px_64px_rgba(0,0,0,0.85)]">
            <div className="flex items-center justify-between border-b border-white/10 bg-[#151e22] px-6 py-4">
              <div>
                <h3 className="font-display text-2xl font-extrabold uppercase italic tracking-wide">
                  Install Android / Buat APK
                </h3>
                <p className="text-xs text-white/60">
                  Game ini sudah siap PWA fullscreen untuk dijadikan aplikasi Android
                </p>
              </div>
              <button
                onClick={() => {
                  soundEngine.playClick();
                  setShowGuide(false);
                }}
                className="flex h-9 w-9 items-center justify-center border border-white/15 text-white/80 hover:bg-white hover:text-[#0e1417]"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-col gap-4 p-6 text-sm text-white/85">
              {isIOS ? (
                <div className="space-y-1.5">
                  <div className="font-bold text-[#f5a623]">Di iPhone / iPad (Safari):</div>
                  <p className="text-white/75">
                    1. Tekan ikon <strong>Share</strong> di bilah Safari.<br />
                    2. Pilih <strong>Add to Home Screen</strong> agar tampil seperti aplikasi penuh.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="font-bold text-[#4ec271]">
                    Opsi 1 — Install Langsung di Android (Gratis & Cepat):
                  </div>
                  <p className="text-xs leading-relaxed text-white/75">
                    Buka URL game di Chrome Android, ketuk menu titik tiga (⋮) lalu pilih{' '}
                    <strong className="text-white">Tambahkan ke layar utama / Install app</strong>. Game akan berjalan layar penuh tanpa bilah browser.
                  </p>
                </div>
              )}

              <div className="space-y-2 border-t border-white/10 pt-4">
                <div className="font-bold text-[#f5a623]">
                  Opsi 2 — Unduh File .APK via PWABuilder:
                </div>
                <p className="text-xs leading-relaxed text-white/75">
                  1. Salin URL game di bawah ini (pastikan memakai URL publik/Share).<br />
                  2. Buka <strong className="text-white">pwabuilder.com</strong> lalu tempel URL tersebut.<br />
                  3. Pilih <strong className="text-white">Package for stores → Android → Generate Package</strong> untuk mengunduh file <strong className="text-white">.apk</strong> siap pasang.
                </p>

                <div className="mt-2 flex items-center gap-2 border border-white/15 bg-[#151e22] p-2">
                  <input
                    type="text"
                    readOnly
                    value={appUrl}
                    className="w-full bg-transparent font-mono text-xs text-white/85 outline-none"
                  />
                  <button
                    onClick={copyUrl}
                    className="flex shrink-0 items-center gap-1.5 bg-[#3ea35d] px-3 py-1.5 text-xs font-bold uppercase text-[#07110a] hover:bg-[#4ec271]"
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'Disalin' : 'Salin'}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end border-t border-white/10 bg-[#151e22] px-6 py-3">
              <button
                onClick={() => {
                  soundEngine.playClick();
                  setShowGuide(false);
                }}
                className="bg-white px-6 py-1.5 font-display text-lg font-extrabold uppercase tracking-wider text-[#090d0f] hover:bg-[#f5a623]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
