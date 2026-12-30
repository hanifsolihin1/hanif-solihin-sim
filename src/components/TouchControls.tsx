import { useRef, useState } from 'react';
import { ArrowUp, Hand } from 'lucide-react';

interface TouchControlsProps {
  onMove: (x: number, y: number, sprint: boolean) => void;
  onJump: () => void;
  onInteract: () => void;
  hasNearby: boolean;
}

export function TouchControls({ onMove, onJump, onInteract, hasNearby }: TouchControlsProps) {
  const padRef = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const activeId = useRef<number | null>(null);

  const handleStart = (e: React.PointerEvent) => {
    activeId.current = e.pointerId;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    updateStick(e.clientX, e.clientY);
  };

  const handleMove = (e: React.PointerEvent) => {
    if (activeId.current !== e.pointerId) return;
    updateStick(e.clientX, e.clientY);
  };

  const handleEnd = (e: React.PointerEvent) => {
    if (activeId.current !== e.pointerId) return;
    activeId.current = null;
    setKnob({ x: 0, y: 0 });
    onMove(0, 0, false);
  };

  const updateStick = (cx: number, cy: number) => {
    const rect = padRef.current?.getBoundingClientRect();
    if (!rect) return;
    const maxR = rect.width * 0.38;
    const dx = cx - (rect.left + rect.width / 2);
    const dy = cy - (rect.top + rect.height / 2);
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const angle = Math.atan2(dy, dx);
    const nx = Math.cos(angle) * clamped;
    const ny = Math.sin(angle) * clamped;
    setKnob({ x: nx, y: ny });
    onMove(nx / maxR, ny / maxR, dist > maxR * 0.88);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-20 flex items-end justify-between px-4 md:hidden">
      {/* Left Virtual Joystick */}
      <div
        ref={padRef}
        onPointerDown={handleStart}
        onPointerMove={handleMove}
        onPointerUp={handleEnd}
        onPointerCancel={handleEnd}
        className="pointer-events-auto relative flex h-28 w-28 touch-none items-center justify-center rounded-full border-2 border-white/25 bg-black/50"
      >
        <div
          className="h-12 w-12 rounded-full bg-white/80 shadow-lg"
          style={{ transform: `translate3d(${knob.x}px, ${knob.y}px, 0)` }}
        />
      </div>

      {/* Right Action Buttons */}
      <div className="pointer-events-auto flex items-center gap-3">
        {hasNearby && (
          <button
            onClick={onInteract}
            className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#f5a623] bg-[#f5a623]/90 text-[#120d03] shadow-lg active:scale-95"
            aria-label="Interaksi"
          >
            <Hand className="h-6 w-6" />
          </button>
        )}
        <button
          onClick={onJump}
          className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-white/30 bg-black/60 text-white shadow-lg active:scale-95"
          aria-label="Lompat"
        >
          <ArrowUp className="h-6 w-6" />
        </button>
      </div>
    </div>
  );
}
