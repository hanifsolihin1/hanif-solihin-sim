import { HudSnapshot } from '../game/types';

interface MinimapProps {
  hud: HudSnapshot;
}

export function Minimap({ hud }: MinimapProps) {
  const mapW = 196;
  const mapH = 128;
  const scale = hud.mode === 'rumah' ? 4.4 : 3.6;

  // World coord relative to player mapped onto radar canvas
  const toScreen = (wx: number, wz: number) => {
    const dx = wx - hud.playerX;
    const dz = wz - hud.playerZ;
    const cos = Math.cos(hud.cameraYaw);
    const sin = Math.sin(hud.cameraYaw);
    const rx = dx * cos - dz * sin;
    const rz = dx * sin + dz * cos;
    return {
      sx: mapW / 2 + rx * scale,
      sy: mapH / 2 + rz * scale,
    };
  };

  // Relative arrow rotation
  const arrowDeg = ((-hud.playerYaw + hud.cameraYaw) * 180) / Math.PI + 180;

  return (
    <div className="pointer-events-none select-none flex flex-col gap-1.5">
      {/* GTA-5 Rectangular Radar */}
      <div
        className="relative overflow-hidden border-2 border-[#0b0e10] bg-[#141d1c] shadow-[0_6px_22px_rgba(0,0,0,0.65)]"
        style={{ width: mapW, height: mapH }}
      >
        <svg width={mapW} height={mapH} className="block">
          {/* World terrain base */}
          <rect x={0} y={0} width={mapW} height={mapH} fill="#1f2e24" />

          {/* Subtle rotated footprints */}
          <g
            transform={`translate(${mapW / 2}, ${mapH / 2}) rotate(${
              (hud.cameraYaw * 180) / Math.PI
            }) scale(${scale}) translate(${-hud.playerX}, ${-hud.playerZ})`}
          >
            {hud.mapRects.map((r, i) => (
              <rect
                key={i}
                x={r.x - r.w / 2}
                y={r.z - r.d / 2}
                width={r.w}
                height={r.d}
                fill={r.color}
                stroke="rgba(0,0,0,0.35)"
                strokeWidth={0.25}
              />
            ))}
          </g>

          {/* Objective blips */}
          {hud.blips.map((b) => {
            const p = toScreen(b.x, b.z);
            const cx = Math.max(8, Math.min(mapW - 8, p.sx));
            const cy = Math.max(8, Math.min(mapH - 8, p.sy));
            return (
              <g key={b.id}>
                <circle
                  cx={cx}
                  cy={cy}
                  r={b.done ? 3.2 : 4.6}
                  fill={b.done ? '#94a3b8' : b.color}
                  stroke="#090d0f"
                  strokeWidth={1.6}
                  opacity={b.done ? 0.65 : 1}
                />
              </g>
            );
          })}

          {/* Center Player Arrow */}
          <g transform={`translate(${mapW / 2}, ${mapH / 2}) rotate(${arrowDeg})`}>
            <polygon
              points="0,-7.5 5.5,6 0,3.2 -5.5,6"
              fill="#f8fafc"
              stroke="#090d0f"
              strokeWidth={1.6}
            />
          </g>
        </svg>

        {/* North indicator */}
        <span className="absolute top-1 left-1.5 font-display text-[11px] font-bold tracking-wider text-white/85 gta-text-shadow">
          U
        </span>
        <span className="absolute bottom-1 right-1.5 font-display text-[10px] font-bold uppercase tracking-widest text-white/75 gta-text-shadow">
          {hud.mode === 'rumah' ? 'RUMAH' : 'SEKOLAH'}
        </span>
      </div>

      {/* GTA-5 Dual Energy & Mood Bars directly beneath Radar */}
      <div className="grid grid-cols-2 gap-1" style={{ width: mapW }}>
        <div className="h-2.5 bg-[#090d0f] p-[1.5px]">
          <div
            className="h-full bg-[#3ea35d] transition-all duration-200"
            style={{ width: `${hud.energy}%` }}
            title="Tenaga"
          />
        </div>
        <div className="h-2.5 bg-[#090d0f] p-[1.5px]">
          <div
            className="h-full bg-[#3898d4] transition-all duration-200"
            style={{ width: `${hud.mood}%` }}
            title="Mood"
          />
        </div>
      </div>
      <div className="flex items-center justify-between px-0.5 text-[10px] font-semibold tracking-wider text-white/85 gta-text-shadow" style={{ width: mapW }}>
        <span>TENAGA {hud.energy}%</span>
        <span>MOOD {hud.mood}%</span>
      </div>
    </div>
  );
}
