import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Crosshair,
  Play,
  RotateCcw,
  Star,
  Zap,
} from 'lucide-react';
import { soundEngine } from '../../game/audio';

export type RedmiGameId =
  | 'gta5'
  | 'freefire'
  | 'mlbb'
  | 'minecraft'
  | 'roblox'
  | 'pubg'
  | 'subway'
  | 'flappy'
  | 'snake'
  | 'tebak';

function saveBest(key: string, val: number) {
  try {
    const prev = Number(localStorage.getItem(key) || '0');
    if (val > prev) localStorage.setItem(key, String(val));
  } catch {
    // ignore
  }
}

function readBest(key: string): number {
  try {
    return Number(localStorage.getItem(key) || '0');
  } catch {
    return 0;
  }
}

// =========================================================================
// 1. GTA 5 MINI (Top-down highway dodge & wanted-star cash run on Canvas)
// =========================================================================
function Gta5MiniGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [cash, setCash] = useState(0);
  const [stars, setStars] = useState(1);
  const [gameOver, setGameOver] = useState(false);
  const [running, setRunning] = useState(false);
  const [best, setBest] = useState(() => readBest('hanif_gta5_best'));

  const stateRef = useRef({
    lane: 1, // 0, 1, 2
    carX: 110,
    speed: 3.4,
    score: 0,
    cash: 0,
    stars: 1,
    roadOffset: 0,
    spawnTimer: 0,
    items: [] as Array<{ lane: number; y: number; kind: 'police' | 'traffic' | 'cash' }>,
    over: false,
  });

  const resetGame = () => {
    soundEngine.playClick();
    stateRef.current = {
      lane: 1,
      carX: 110,
      speed: 3.4,
      score: 0,
      cash: 0,
      stars: 1,
      roadOffset: 0,
      spawnTimer: 0,
      items: [],
      over: false,
    };
    setScore(0);
    setCash(0);
    setStars(1);
    setGameOver(false);
    setRunning(true);
  };

  const moveLane = (delta: number) => {
    if (!running || stateRef.current.over) return;
    stateRef.current.lane = Math.max(0, Math.min(2, stateRef.current.lane + delta));
    soundEngine.playHover();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') moveLane(-1);
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') moveLane(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const W = 220;
    const H = 310;
    const laneX = (l: number) => 46 + l * 64;
    let raf = 0;

    const loop = () => {
      const st = stateRef.current;
      // Draw highway background
      ctx.fillStyle = '#1f2629';
      ctx.fillRect(0, 0, W, H);
      // Shoulders
      ctx.fillStyle = '#2f5d38';
      ctx.fillRect(0, 0, 14, H);
      ctx.fillRect(W - 14, 0, 14, H);
      ctx.fillStyle = '#d4d8dc';
      ctx.fillRect(14, 0, 3, H);
      ctx.fillRect(W - 17, 0, 3, H);

      // Lane dashes
      if (running && !st.over) {
        st.roadOffset = (st.roadOffset + st.speed) % 42;
      }
      ctx.fillStyle = '#f5a623';
      for (let y = -42 + st.roadOffset; y < H; y += 42) {
        ctx.fillRect(77, y, 3, 22);
        ctx.fillRect(141, y, 3, 22);
      }

      if (running && !st.over) {
        st.speed = 3.4 + Math.min(4.2, st.score / 280);
        st.stars = Math.min(5, 1 + Math.floor(st.score / 180));
        st.score += 0.25;
        st.spawnTimer += st.speed;

        if (st.spawnTimer > 68) {
          st.spawnTimer = 0;
          const r = Math.random();
          const lane = Math.floor(Math.random() * 3);
          const kind: 'police' | 'traffic' | 'cash' =
            r < 0.34 ? 'cash' : r < 0.68 ? 'police' : 'traffic';
          st.items.push({ lane, y: -42, kind });
        }

        const targetX = laneX(st.lane);
        st.carX += (targetX - st.carX) * 0.24;

        for (let i = st.items.length - 1; i >= 0; i--) {
          const it = st.items[i];
          it.y += st.speed * (it.kind === 'police' ? 1.12 : 0.96);
          const ix = laneX(it.lane);

          if (Math.abs(it.y - 246) < 28 && Math.abs(ix - st.carX) < 24) {
            if (it.kind === 'cash') {
              st.cash += 500;
              st.score += 20;
              soundEngine.playInteract();
              st.items.splice(i, 1);
              continue;
            } else {
              st.over = true;
              setGameOver(true);
              setRunning(false);
              const finalScore = Math.floor(st.score);
              saveBest('hanif_gta5_best', finalScore);
              setBest((prev) => Math.max(prev, finalScore));
              soundEngine.playLand();
              break;
            }
          }
          if (it.y > H + 46) st.items.splice(i, 1);
        }

        setScore(Math.floor(st.score));
        setCash(st.cash);
        setStars(st.stars);
      }

      // Draw entities
      const flash = Math.floor(Date.now() / 120) % 2 === 0;
      for (const it of st.items) {
        const ix = laneX(it.lane);
        if (it.kind === 'cash') {
          ctx.fillStyle = '#3ea35d';
          ctx.fillRect(ix - 11, it.y - 8, 22, 16);
          ctx.strokeStyle = '#d1fae5';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(ix - 11, it.y - 8, 22, 16);
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 11px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('$', ix, it.y + 4);
        } else {
          // Car body
          ctx.fillStyle = it.kind === 'police' ? '#101417' : '#d97706';
          ctx.fillRect(ix - 15, it.y - 20, 30, 42);
          ctx.fillStyle = it.kind === 'police' ? '#f8fafc' : '#fde68a';
          ctx.fillRect(ix - 12, it.y - 11, 24, 20);
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(ix - 10, it.y - 13, 20, 7);
          if (it.kind === 'police') {
            ctx.fillStyle = flash ? '#ef4444' : '#3b82f6';
            ctx.fillRect(ix - 9, it.y - 3, 9, 4);
            ctx.fillStyle = flash ? '#3b82f6' : '#ef4444';
            ctx.fillRect(ix, it.y - 3, 9, 4);
          }
        }
      }

      // Player Sports Car (GTA green/gold)
      const px = st.carX;
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(px - 16, 224, 32, 46);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(px - 12, 232, 24, 22);
      ctx.fillStyle = '#86efac';
      ctx.fillRect(px - 12, 242, 24, 8);
      // Racing stripe
      ctx.fillStyle = '#f5a623';
      ctx.fillRect(px - 2, 224, 4, 46);
      // Headlights
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(px - 13, 224, 7, 3);
      ctx.fillRect(px + 6, 224, 7, 3);

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running]);

  return (
    <div className="flex h-full flex-col bg-[#0c1215] text-white">
      <div className="flex items-center justify-between border-b border-white/10 bg-[#121a1e] px-2.5 py-1.5">
        <div>
          <div className="font-display text-sm font-extrabold uppercase italic leading-none text-[#4ec271]">
            GTA 5 Mobile
          </div>
          <div className="mt-0.5 flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star
                key={s}
                className={`h-2.5 w-2.5 ${
                  s <= stars ? 'fill-[#f5a623] text-[#f5a623]' : 'text-white/20'
                }`}
              />
            ))}
          </div>
        </div>
        <div className="text-right font-mono text-[10px] leading-tight">
          <div className="font-bold text-[#4ec271]">${cash}</div>
          <div className="text-white/65">Skor {score}</div>
        </div>
      </div>

      <div className="relative flex flex-1 items-center justify-center bg-[#090d0f]">
        <canvas
          ref={canvasRef}
          width={220}
          height={310}
          className="h-[296px] w-[210px] border border-white/15"
        />
        {!running && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/75 p-4 text-center">
            <div className="font-display text-2xl font-extrabold uppercase italic text-[#4ec271]">
              {gameOver ? 'BUSTED!' : 'LOS SANTOS RUN'}
            </div>
            <p className="mt-1 text-[10px] text-white/75">
              Hindari mobil polisi &amp; ambil uang hijau!
            </p>
            <div className="mt-2 font-mono text-[10px] text-[#f5a623]">
              Rekor: {best} {gameOver ? `· Uang: $${cash}` : ''}
            </div>
            <button
              onClick={resetGame}
              className="mt-3 flex items-center gap-1.5 bg-[#3ea35d] px-4 py-1.5 font-display text-sm font-extrabold uppercase tracking-wider text-[#061108]"
            >
              {gameOver ? <RotateCcw className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
              {gameOver ? 'Main Lagi' : 'Mulai'}
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2 border-t border-white/10 bg-[#121a1e] p-2">
        <button
          onClick={() => moveLane(-1)}
          className="flex items-center justify-center gap-1 border border-white/20 bg-white/10 py-2 font-display text-xs font-bold uppercase active:bg-[#3ea35d]"
        >
          <ArrowLeft className="h-4 w-4" /> Kiri
        </button>
        <button
          onClick={() => moveLane(1)}
          className="flex items-center justify-center gap-1 border border-white/20 bg-white/10 py-2 font-display text-xs font-bold uppercase active:bg-[#3ea35d]"
        >
          Kanan <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

// =========================================================================
// 2. FREE FIRE (Reflex Headshot Target Tap)
// =========================================================================
function FreeFireMiniGame() {
  const [playing, setPlaying] = useState(false);
  const [score, setScore] = useState(0);
  const [kills, setKills] = useState(0);
  const [timeLeft, setTimeLeft] = useState(20);
  const [target, setTarget] = useState({ x: 50, y: 50, head: false });

  useEffect(() => {
    if (!playing) return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setPlaying(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [playing]);

  const spawn = () => {
    setTarget({
      x: 16 + Math.random() * 68,
      y: 18 + Math.random() * 64,
      head: Math.random() < 0.35,
    });
  };

  const start = () => {
    soundEngine.playClick();
    setScore(0);
    setKills(0);
    setTimeLeft(20);
    spawn();
    setPlaying(true);
  };

  const hit = () => {
    if (!playing) return;
    soundEngine.playInteract();
    setScore((s) => s + (target.head ? 200 : 100));
    setKills((k) => k + 1);
    spawn();
  };

  return (
    <div className="flex h-full flex-col bg-[#1b140d] text-white">
      <div className="flex items-center justify-between border-b border-orange-500/30 bg-[#2b1f14] px-2.5 py-1.5 text-[10px] font-mono">
        <span className="font-bold text-orange-400">FREE FIRE</span>
        <span>Kills: {kills}</span>
        <span className="text-yellow-300">{timeLeft}s</span>
      </div>
      <div className="relative flex-1 overflow-hidden bg-gradient-to-b from-[#3f6212] via-[#5c4832] to-[#2e241b]">
        {playing ? (
          <button
            onClick={hit}
            style={{ left: `${target.x}%`, top: `${target.y}%` }}
            className={`absolute flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 ${
              target.head
                ? 'border-red-400 bg-red-600/85'
                : 'border-amber-300 bg-amber-600/85'
            } shadow-lg active:scale-90`}
          >
            <Crosshair className="h-6 w-6 text-white" />
          </button>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/65 p-4 text-center">
            <div className="font-display text-2xl font-extrabold uppercase text-orange-400">
              {timeLeft === 0 ? 'BOOYAH!' : 'BERMUDA ZONE'}
            </div>
            <div className="mt-1 text-xs text-white/80">
              Skor: {score} · Kills: {kills}
            </div>
            <button
              onClick={start}
              className="mt-3 bg-orange-500 px-5 py-1.5 font-display text-sm font-extrabold uppercase text-black"
            >
              {timeLeft === 0 ? 'Ulangi' : 'Mulai'}
            </button>
          </div>
        )}
      </div>
      <div className="bg-[#2b1f14] px-3 py-2 text-center text-[10px] text-amber-200/80">
        Target merah = Headshot +200 · Skor {score}
      </div>
    </div>
  );
}

// =========================================================================
// 3. MOBILE LEGENDS (Lane Push Turret)
// =========================================================================
function MlbbMiniGame() {
  const [enemyHp, setEnemyHp] = useState(100);
  const [myHp, setMyHp] = useState(100);
  const [ultReady, setUltReady] = useState(0);
  const [result, setResult] = useState<'none' | 'win' | 'lose'>('none');

  useEffect(() => {
    if (result !== 'none') return;
    const t = window.setInterval(() => {
      setMyHp((hp) => {
        const next = Math.max(0, hp - 4);
        if (next === 0) setResult('lose');
        return next;
      });
    }, 900);
    return () => window.clearInterval(t);
  }, [result]);

  const attack = (dmg: number, ult = false) => {
    if (result !== 'none') return;
    soundEngine.playClick();
    setEnemyHp((hp) => {
      const next = Math.max(0, hp - dmg);
      if (next === 0) {
        soundEngine.playInteract();
        setResult('win');
      }
      return next;
    });
    if (ult) setUltReady(0);
    else setUltReady((u) => Math.min(100, u + 20));
  };

  const reset = () => {
    setEnemyHp(100);
    setMyHp(100);
    setUltReady(0);
    setResult('none');
  };

  return (
    <div className="flex h-full flex-col bg-[#0d192b] text-white">
      <div className="flex items-center justify-between border-b border-sky-400/25 bg-[#122640] px-2.5 py-1.5 text-[10px] font-bold">
        <span className="text-sky-300">MLBB MID LANE</span>
        <span className="text-amber-300">Turret Rush</span>
      </div>
      <div className="relative flex flex-1 flex-col justify-between bg-gradient-to-b from-[#1e3a5f] via-[#1b4332] to-[#0f2942] p-3">
        <div>
          <div className="flex justify-between text-[10px]">
            <span>Turret Musuh</span>
            <span className="text-red-300">{enemyHp}%</span>
          </div>
          <div className="mt-1 h-2.5 w-full bg-black/50">
            <div className="h-full bg-red-500 transition-all" style={{ width: `${enemyHp}%` }} />
          </div>
        </div>

        <div className="my-auto flex flex-col items-center gap-2 text-center">
          {result === 'none' ? (
            <>
              <div className="text-[11px] font-bold text-amber-200">Hancurkan Turret Musuh!</div>
              <button
                onClick={() => attack(5)}
                className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-sky-300 bg-sky-600/80 font-display text-xs font-extrabold uppercase active:scale-90"
              >
                Serang
              </button>
              <button
                disabled={ultReady < 100}
                onClick={() => attack(26, true)}
                className={`flex items-center gap-1 rounded px-3 py-1 text-[10px] font-bold uppercase ${
                  ultReady >= 100
                    ? 'bg-amber-400 text-black'
                    : 'bg-white/10 text-white/40'
                }`}
              >
                <Zap className="h-3 w-3" /> Ultimate ({ultReady}%)
              </button>
            </>
          ) : (
            <div className="bg-black/70 p-4">
              <div
                className={`font-display text-2xl font-extrabold uppercase ${
                  result === 'win' ? 'text-amber-300' : 'text-red-400'
                }`}
              >
                {result === 'win' ? 'VICTORY!' : 'DEFEAT!'}
              </div>
              <button
                onClick={reset}
                className="mt-3 bg-sky-400 px-4 py-1 text-xs font-bold uppercase text-black"
              >
                Main Lagi
              </button>
            </div>
          )}
        </div>

        <div>
          <div className="flex justify-between text-[10px]">
            <span>Base Tim Kamu</span>
            <span className="text-emerald-300">{myHp}%</span>
          </div>
          <div className="mt-1 h-2.5 w-full bg-black/50">
            <div className="h-full bg-emerald-500 transition-all" style={{ width: `${myHp}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// 4. MINECRAFT (8x8 Pixel Block Builder)
// =========================================================================
const MC_BLOCKS = [
  { name: 'Rumput', color: '#4ade80' },
  { name: 'Tanah', color: '#92400e' },
  { name: 'Batu', color: '#94a3b8' },
  { name: 'Kayu', color: '#b45309' },
  { name: 'Air', color: '#38bdf8' },
  { name: 'Bata', color: '#dc2626' },
  { name: 'Emas', color: '#facc15' },
  { name: 'Langit', color: '#7dd3fc' },
];

function MinecraftMiniGame() {
  const [selected, setSelected] = useState(0);
  const [grid, setGrid] = useState<string[]>(() =>
    Array.from({ length: 64 }, (_, i) => (i >= 48 ? '#4ade80' : i >= 56 ? '#92400e' : '#7dd3fc'))
  );

  const paint = (idx: number) => {
    soundEngine.playHover();
    setGrid((prev) => {
      const next = [...prev];
      next[idx] = MC_BLOCKS[selected].color;
      return next;
    });
  };

  return (
    <div className="flex h-full flex-col bg-[#1e241b] text-white">
      <div className="flex items-center justify-between border-b border-white/10 bg-[#2d3828] px-2.5 py-1.5 text-[10px]">
        <span className="font-bold text-lime-300">MINECRAFT 2D</span>
        <button
          onClick={() => setGrid(Array.from({ length: 64 }, () => '#7dd3fc'))}
          className="text-white/70 hover:text-white"
        >
          Reset
        </button>
      </div>
      <div className="grid flex-1 grid-cols-8 gap-0.5 bg-[#121610] p-2">
        {grid.map((c, idx) => (
          <button
            key={idx}
            onClick={() => paint(idx)}
            style={{ backgroundColor: c }}
            className="border border-black/15"
            aria-label={`Blok ${idx + 1}`}
          />
        ))}
      </div>
      <div className="grid grid-cols-4 gap-1 bg-[#2d3828] p-2">
        {MC_BLOCKS.map((b, i) => (
          <button
            key={b.name}
            onClick={() => setSelected(i)}
            className={`flex items-center gap-1 rounded px-1 py-1 text-[9px] font-bold ${
              selected === i ? 'ring-2 ring-white bg-black/40' : 'bg-black/20'
            }`}
          >
            <span className="h-3 w-3 shrink-0" style={{ backgroundColor: b.color }} />
            <span className="truncate">{b.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// =========================================================================
// 5. ROBLOX (Mini Obby Lava Jump)
// =========================================================================
function RobloxMiniGame() {
  const [running, setRunning] = useState(false);
  const [score, setScore] = useState(0);
  const [playerY, setPlayerY] = useState(0);
  const [obsX, setObsX] = useState(100);
  const [dead, setDead] = useState(false);
  const velRef = useRef(0);
  const yRef = useRef(0);
  const obsRef = useRef(100);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      velRef.current -= 2.2;
      yRef.current = Math.max(0, yRef.current + velRef.current);
      obsRef.current -= 3.6;
      if (obsRef.current < -10) {
        obsRef.current = 104;
        setScore((s) => s + 1);
      }
      if (obsRef.current > 10 && obsRef.current < 26 && yRef.current < 24) {
        setRunning(false);
        setDead(true);
        soundEngine.playLand();
        return;
      }
      setPlayerY(yRef.current);
      setObsX(obsRef.current);
    }, 30);
    return () => window.clearInterval(id);
  }, [running]);

  const jump = () => {
    if (!running) {
      yRef.current = 0;
      velRef.current = 0;
      obsRef.current = 100;
      setPlayerY(0);
      setObsX(100);
      setScore(0);
      setDead(false);
      setRunning(true);
      soundEngine.playClick();
      return;
    }
    if (yRef.current <= 1) {
      velRef.current = 16;
      soundEngine.playJump();
    }
  };

  return (
    <div className="flex h-full flex-col bg-[#161922] text-white" onClick={jump}>
      <div className="flex items-center justify-between border-b border-white/10 bg-[#232836] px-2.5 py-1.5 text-[10px]">
        <span className="font-bold text-red-400">ROBLOX OBBY</span>
        <span>Stage: {score}</span>
      </div>
      <div className="relative flex-1 overflow-hidden bg-gradient-to-b from-[#38bdf8] to-[#0284c7]">
        {/* Ground */}
        <div className="absolute inset-x-0 bottom-0 h-14 bg-[#334155] border-t-4 border-[#22c55e]" />
        {/* Player block */}
        <div
          style={{ bottom: `${56 + playerY}px` }}
          className="absolute left-8 h-9 w-7 border-2 border-black bg-[#facc15]"
        >
          <div className="mx-auto mt-1 h-2 w-4 bg-black/80" />
        </div>
        {/* Lava block */}
        <div
          style={{ left: `${obsX}%` }}
          className="absolute bottom-14 h-7 w-7 border border-yellow-300 bg-red-600"
        />
        {!running && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/55 p-3 text-center">
            <div className="font-display text-2xl font-extrabold uppercase text-white">
              {dead ? 'OOF!' : 'LAVA OBBY'}
            </div>
            <div className="mt-1 text-[11px] text-white/85">
              Tap layar untuk lompat! Skor: {score}
            </div>
          </div>
        )}
      </div>
      <button
        onClick={(e) => {
          e.stopPropagation();
          jump();
        }}
        className="bg-red-600 py-2.5 font-display text-sm font-extrabold uppercase tracking-wider"
      >
        {running ? 'LOMPAT!' : dead ? 'COBA LAGI' : 'MULAI OBBY'}
      </button>
    </div>
  );
}

// =========================================================================
// 6. PUBG MOBILE (Supply Drop Aim & Loot)
// =========================================================================
function PubgMiniGame() {
  const [score, setScore] = useState(0);
  const [ammo, setAmmo] = useState(8);
  const [active, setActive] = useState(false);
  const [timeLeft, setTimeLeft] = useState(18);
  const [loot, setLoot] = useState({ x: 50, y: 48, type: 'target' as 'target' | 'medkit' });

  useEffect(() => {
    if (!active) return;
    const t = window.setInterval(() => {
      setTimeLeft((p) => {
        if (p <= 1) {
          setActive(false);
          return 0;
        }
        return p - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [active]);

  const moveLoot = () => {
    setLoot({
      x: 16 + Math.random() * 68,
      y: 16 + Math.random() * 66,
      type: Math.random() < 0.3 ? 'medkit' : 'target',
    });
  };

  const shoot = () => {
    if (!active || ammo <= 0) return;
    setAmmo((a) => a - 1);
    setScore((s) => s + (loot.type === 'medkit' ? 50 : 120));
    soundEngine.playInteract();
    moveLoot();
  };

  const reload = () => {
    soundEngine.playClick();
    setAmmo(8);
  };

  const start = () => {
    soundEngine.playClick();
    setScore(0);
    setAmmo(8);
    setTimeLeft(18);
    moveLoot();
    setActive(true);
  };

  return (
    <div className="flex h-full flex-col bg-[#1b1a14] text-white">
      <div className="flex items-center justify-between bg-[#2d2b1f] px-2.5 py-1.5 text-[10px] font-mono">
        <span className="font-bold text-yellow-400">PUBG MOBILE</span>
        <span>Ammo: {ammo}/8</span>
        <span>{timeLeft}s</span>
      </div>
      <div className="relative flex-1 bg-gradient-to-b from-[#3f4f3c] to-[#273023]">
        {active ? (
          <button
            onClick={shoot}
            style={{ left: `${loot.x}%`, top: `${loot.y}%` }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-1.5 text-[10px] font-bold uppercase ${
              loot.type === 'medkit'
                ? 'bg-emerald-500 text-black'
                : 'rounded-full bg-yellow-400 text-black'
            }`}
          >
            {loot.type === 'medkit' ? '+MED' : 'AIM'}
          </button>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 text-center p-3">
            <div className="font-display text-xl font-extrabold uppercase text-yellow-400">
              {timeLeft === 0 ? 'CHICKEN DINNER!' : 'ERANGEL DROP'}
            </div>
            <div className="mt-1 text-xs">Skor: {score}</div>
            <button onClick={start} className="mt-3 bg-yellow-400 px-4 py-1 text-xs font-bold uppercase text-black">
              Mulai
            </button>
          </div>
        )}
      </div>
      <div className="flex items-center justify-between bg-[#2d2b1f] px-3 py-2 text-[10px]">
        <span>Skor: {score}</span>
        <button onClick={reload} className="bg-white/15 px-3 py-1 font-bold uppercase hover:bg-yellow-400 hover:text-black">
          Reload
        </button>
      </div>
    </div>
  );
}

// =========================================================================
// 7. SUBWAY SURFERS (3-Lane Dodge)
// =========================================================================
function SubwayMiniGame() {
  const [lane, setLane] = useState(1);
  const [running, setRunning] = useState(false);
  const [score, setScore] = useState(0);
  const [trains, setTrains] = useState<Array<{ lane: number; y: number; coin?: boolean }>>([]);
  const [dead, setDead] = useState(false);
  const laneRef = useRef(1);
  laneRef.current = lane;

  useEffect(() => {
    if (!running) return;
    let tick = 0;
    const id = window.setInterval(() => {
      tick++;
      setScore((s) => s + 1);
      setTrains((prev) => {
        const next = prev
          .map((t) => ({ ...t, y: t.y + 8 }))
          .filter((t) => t.y < 108);
        if (tick % 10 === 0) {
          next.push({
            lane: Math.floor(Math.random() * 3),
            y: -12,
            coin: Math.random() < 0.35,
          });
        }
        for (const t of next) {
          if (t.y > 74 && t.y < 94 && t.lane === laneRef.current) {
            if (t.coin) {
              setScore((s) => s + 15);
              t.y = 120;
              soundEngine.playInteract();
            } else {
              setRunning(false);
              setDead(true);
              soundEngine.playLand();
            }
          }
        }
        return next;
      });
    }, 90);
    return () => window.clearInterval(id);
  }, [running]);

  const start = () => {
    soundEngine.playClick();
    setLane(1);
    setScore(0);
    setTrains([]);
    setDead(false);
    setRunning(true);
  };

  return (
    <div className="flex h-full flex-col bg-[#121c2e] text-white">
      <div className="flex items-center justify-between bg-[#1c2b47] px-2.5 py-1.5 text-[10px]">
        <span className="font-bold text-cyan-300">SUBWAY SURFERS</span>
        <span className="text-yellow-300">Skor: {score}</span>
      </div>
      <div className="relative flex-1 overflow-hidden bg-[#1e293b]">
        <div className="grid h-full grid-cols-3">
          {[0, 1, 2].map((l) => (
            <div key={l} className="border-x border-dashed border-white/15" />
          ))}
        </div>
        {trains.map((t, i) => (
          <div
            key={i}
            style={{ left: `${t.lane * 33.33 + 6}%`, top: `${t.y}%` }}
            className={`absolute h-9 w-[21%] ${
              t.coin ? 'rounded-full bg-yellow-400 border-2 border-amber-100 h-6' : 'bg-red-500 border border-white'
            }`}
          />
        ))}
        {/* Runner */}
        <div
          style={{ left: `${lane * 33.33 + 9}%` }}
          className="absolute bottom-5 h-7 w-[15%] rounded bg-cyan-400 border-2 border-white"
        />
        {!running && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 text-center p-3">
            <div className="font-display text-xl font-extrabold uppercase text-cyan-300">
              {dead ? 'TERTABRAK!' : 'MULAI LARI'}
            </div>
            <div className="text-xs mt-1">Skor: {score}</div>
            <button onClick={start} className="mt-3 bg-cyan-400 px-4 py-1 text-xs font-bold uppercase text-black">
              {dead ? 'Ulang' : 'Main'}
            </button>
          </div>
        )}
      </div>
      <div className="grid grid-cols-2 gap-2 bg-[#1c2b47] p-2">
        <button onClick={() => setLane((l) => Math.max(0, l - 1))} className="bg-white/10 py-2 text-xs font-bold">
          ← Kiri
        </button>
        <button onClick={() => setLane((l) => Math.min(2, l + 1))} className="bg-white/10 py-2 text-xs font-bold">
          Kanan →
        </button>
      </div>
    </div>
  );
}

// =========================================================================
// 8. FLAPPY BIRD (Canvas)
// =========================================================================
function FlappyMiniGame() {
  const [score, setScore] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [dead, setDead] = useState(false);
  const [birdY, setBirdY] = useState(120);
  const [pipe, setPipe] = useState({ x: 220, gapY: 90 });
  const ref = useRef({ y: 120, vy: 0, px: 220, gapY: 90, scored: false });

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      const r = ref.current;
      r.vy += 0.9;
      r.y += r.vy;
      r.px -= 3.8;
      if (r.px < -34) {
        r.px = 230;
        r.gapY = 55 + Math.random() * 110;
        r.scored = false;
      }
      if (!r.scored && r.px < 46) {
        r.scored = true;
        setScore((s) => s + 1);
        soundEngine.playInteract();
      }
      const hitPipe = r.px < 72 && r.px > 26 && (r.y < r.gapY || r.y + 18 > r.gapY + 76);
      if (r.y < 0 || r.y > 260 || hitPipe) {
        setPlaying(false);
        setDead(true);
        soundEngine.playLand();
        return;
      }
      setBirdY(r.y);
      setPipe({ x: r.px, gapY: r.gapY });
    }, 30);
    return () => window.clearInterval(id);
  }, [playing]);

  const flap = () => {
    if (!playing) {
      ref.current = { y: 120, vy: -6, px: 220, gapY: 90, scored: false };
      setScore(0);
      setDead(false);
      setBirdY(120);
      setPipe({ x: 220, gapY: 90 });
      setPlaying(true);
      soundEngine.playJump();
      return;
    }
    ref.current.vy = -7.2;
    soundEngine.playJump();
  };

  return (
    <div className="flex h-full flex-col bg-[#0f2b38] text-white" onClick={flap}>
      <div className="flex items-center justify-between bg-[#123d52] px-2.5 py-1.5 text-[10px]">
        <span className="font-bold text-yellow-300">FLAPPY BIRD</span>
        <span>Skor: {score}</span>
      </div>
      <div className="relative h-[280px] flex-1 overflow-hidden bg-gradient-to-b from-[#38bdf8] to-[#bae6fd]">
        <div style={{ left: `${pipe.x}px`, height: `${pipe.gapY}px` }} className="absolute top-0 w-9 border-2 border-[#14532d] bg-[#22c55e]" />
        <div style={{ left: `${pipe.x}px`, top: `${pipe.gapY + 76}px` }} className="absolute bottom-0 w-9 border-2 border-[#14532d] bg-[#22c55e]" />
        <div style={{ top: `${birdY}px` }} className="absolute left-12 h-5 w-6 rounded-full border-2 border-black bg-yellow-400" />
        {!playing && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/55 text-center">
            <div className="font-display text-2xl font-extrabold uppercase text-yellow-300">
              {dead ? 'GAME OVER' : 'TAP TO FLY'}
            </div>
            <div className="text-xs">Skor: {score}</div>
          </div>
        )}
      </div>
      <div className="bg-[#123d52] py-2 text-center text-[11px] font-bold uppercase">
        Tap Layar untuk Terbang
      </div>
    </div>
  );
}

// =========================================================================
// 9. SNAKE
// =========================================================================
function SnakeMiniGame() {
  const SIZE = 10;
  const [snake, setSnake] = useState<Array<[number, number]>>([[4, 4]]);
  const [dir, setDir] = useState<[number, number]>([1, 0]);
  const [apple, setApple] = useState<[number, number]>([7, 5]);
  const [running, setRunning] = useState(false);
  const [dead, setDead] = useState(false);
  const dirRef = useRef(dir);
  dirRef.current = dir;
  const appleRef = useRef(apple);
  appleRef.current = apple;

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSnake((prev) => {
        const head: [number, number] = [
          (prev[0][0] + dirRef.current[0] + SIZE) % SIZE,
          (prev[0][1] + dirRef.current[1] + SIZE) % SIZE,
        ];
        if (prev.some(([x, y]) => x === head[0] && y === head[1])) {
          setRunning(false);
          setDead(true);
          return prev;
        }
        const next = [head, ...prev];
        if (head[0] === appleRef.current[0] && head[1] === appleRef.current[1]) {
          soundEngine.playInteract();
          setApple([Math.floor(Math.random() * SIZE), Math.floor(Math.random() * SIZE)]);
          return next;
        }
        next.pop();
        return next;
      });
    }, 180);
    return () => window.clearInterval(id);
  }, [running]);

  const start = () => {
    soundEngine.playClick();
    setSnake([[4, 4]]);
    setDir([1, 0]);
    setApple([7, 5]);
    setDead(false);
    setRunning(true);
  };

  return (
    <div className="flex h-full flex-col bg-[#0d1f12] text-white">
      <div className="flex items-center justify-between bg-[#15331d] px-2.5 py-1.5 text-[10px]">
        <span className="font-bold text-emerald-300">SNAKE</span>
        <span>Skor: {snake.length - 1}</span>
      </div>
      <div className="relative flex flex-1 items-center justify-center p-2">
        <div className="grid grid-cols-10 gap-0.5 bg-black/50 p-1">
          {Array.from({ length: SIZE * SIZE }, (_, idx) => {
            const x = idx % SIZE;
            const y = Math.floor(idx / SIZE);
            const isSnake = snake.some(([sx, sy]) => sx === x && sy === y);
            const isApple = apple[0] === x && apple[1] === y;
            return (
              <div
                key={idx}
                className={`h-4 w-4 ${
                  isSnake ? 'bg-emerald-400' : isApple ? 'rounded-full bg-red-500' : 'bg-white/5'
                }`}
              />
            );
          })}
        </div>
        {!running && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 text-center">
            <div className="font-display text-xl font-extrabold uppercase text-emerald-400">
              {dead ? 'NABRAK!' : 'SNAKE KLASIK'}
            </div>
            <button onClick={start} className="mt-2 bg-emerald-500 px-4 py-1 text-xs font-bold uppercase text-black">
              Mulai
            </button>
          </div>
        )}
      </div>
      <div className="grid grid-cols-3 gap-1 bg-[#15331d] p-2 text-xs">
        <div />
        <button onClick={() => setDir([0, -1])} className="bg-white/10 py-1.5 font-bold">↑</button>
        <div />
        <button onClick={() => setDir([-1, 0])} className="bg-white/10 py-1.5 font-bold">←</button>
        <button onClick={() => setDir([0, 1])} className="bg-white/10 py-1.5 font-bold">↓</button>
        <button onClick={() => setDir([1, 0])} className="bg-white/10 py-1.5 font-bold">→</button>
      </div>
    </div>
  );
}

// =========================================================================
// 10. TEBAK ANGKA (1-100 Indonesian)
// =========================================================================
function TebakAngkaMiniGame() {
  const [target, setTarget] = useState(() => 1 + Math.floor(Math.random() * 100));
  const [input, setInput] = useState('');
  const [tries, setTries] = useState(0);
  const [msg, setMsg] = useState('Tebak angka 1 sampai 100!');
  const [won, setWon] = useState(false);

  const check = () => {
    const n = Number(input);
    if (!n || n < 1 || n > 100) {
      setMsg('Masukkan angka 1–100');
      return;
    }
    soundEngine.playClick();
    setTries((t) => t + 1);
    if (n === target) {
      setMsg(`BENAR! Angkanya ${target} (${tries + 1}x tebak)`);
      setWon(true);
      soundEngine.playInteract();
    } else if (n < target) {
      setMsg('Terlalu kecil! Coba lebih besar.');
    } else {
      setMsg('Terlalu besar! Coba lebih kecil.');
    }
    setInput('');
  };

  const reset = () => {
    setTarget(1 + Math.floor(Math.random() * 100));
    setTries(0);
    setInput('');
    setWon(false);
    setMsg('Tebak angka 1 sampai 100!');
  };

  return (
    <div className="flex h-full flex-col bg-[#1b1630] p-4 text-center text-white">
      <div className="font-display text-xl font-extrabold uppercase text-purple-300">
        Tebak Angka
      </div>
      <div className="mt-2 rounded bg-white/10 p-3 text-xs text-white/90">{msg}</div>
      <div className="mt-2 text-[11px] text-white/60">Percobaan: {tries}</div>
      {!won ? (
        <div className="mt-4 flex flex-col gap-2">
          <input
            type="number"
            min={1}
            max={100}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && check()}
            placeholder="Ketik angka..."
            className="w-full rounded border border-white/25 bg-black/40 px-3 py-2 text-center text-sm text-white outline-none"
          />
          <button onClick={check} className="rounded bg-purple-500 py-2 font-display text-sm font-bold uppercase text-white">
            Cek Tebakan
          </button>
        </div>
      ) : (
        <button onClick={reset} className="mt-4 rounded bg-emerald-500 py-2 font-display text-sm font-bold uppercase text-black">
          Main Lagi
        </button>
      )}
    </div>
  );
}

export function RedmiGameView({ gameId }: { gameId: RedmiGameId }) {
  switch (gameId) {
    case 'gta5':
      return <Gta5MiniGame />;
    case 'freefire':
      return <FreeFireMiniGame />;
    case 'mlbb':
      return <MlbbMiniGame />;
    case 'minecraft':
      return <MinecraftMiniGame />;
    case 'roblox':
      return <RobloxMiniGame />;
    case 'pubg':
      return <PubgMiniGame />;
    case 'subway':
      return <SubwayMiniGame />;
    case 'flappy':
      return <FlappyMiniGame />;
    case 'snake':
      return <SnakeMiniGame />;
    case 'tebak':
      return <TebakAngkaMiniGame />;
  }
}
