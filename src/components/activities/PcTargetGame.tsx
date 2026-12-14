import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Crosshair, Monitor, RotateCcw, X } from 'lucide-react';
import { sspireAudio } from '../../simulation/audio';

interface TargetNode {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
}

interface PcTargetGameProps {
  stationLabel: string;
  onExit: () => void;
}

const ARENA_W = 640;
const ARENA_H = 360;

function spawnTarget(id: number): TargetNode {
  const palette = ['#39D7E8', '#FFAD66', '#A99BFF'];
  const r = 18 + (id % 3) * 4;
  return {
    id,
    x: 60 + Math.random() * (ARENA_W - 120),
    y: 55 + Math.random() * (ARENA_H - 110),
    vx: (Math.random() > 0.5 ? 1 : -1) * (55 + Math.random() * 75),
    vy: (Math.random() > 0.5 ? 1 : -1) * (40 + Math.random() * 65),
    r,
    color: palette[id % palette.length],
  };
}

export const PcTargetGame: React.FC<PcTargetGameProps> = ({ stationLabel, onExit }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const targetsRef = useRef<TargetNode[]>([spawnTarget(1), spawnTarget(2), spawnTarget(3), spawnTarget(4)]);
  const crosshairRef = useRef({ x: ARENA_W / 2, y: ARENA_H / 2 });
  const keysRef = useRef(new Set<string>());
  const flashRef = useRef<{ x: number; y: number; timer: number; hit: boolean } | null>(null);

  const [score, setScore] = useState(0);
  const [hits, setHits] = useState(0);
  const [shots, setShots] = useState(0);
  const [combo, setCombo] = useState(0);
  const [timeLeft, setTimeLeft] = useState(45);
  const [finished, setFinished] = useState(false);

  const resetMatch = useCallback(() => {
    targetsRef.current = [spawnTarget(1), spawnTarget(2), spawnTarget(3), spawnTarget(4)];
    crosshairRef.current = { x: ARENA_W / 2, y: ARENA_H / 2 };
    setScore(0);
    setHits(0);
    setShots(0);
    setCombo(0);
    setTimeLeft(45);
    setFinished(false);
  }, []);

  const fireAt = useCallback(
    (x: number, y: number) => {
      if (finished) return;
      sspireAudio.playShot();
      setShots((prev) => prev + 1);

      let hitIdx = -1;
      for (let i = 0; i < targetsRef.current.length; i++) {
        const t = targetsRef.current[i];
        if (Math.hypot(t.x - x, t.y - y) <= t.r + 7) {
          hitIdx = i;
          break;
        }
      }

      if (hitIdx >= 0) {
        const nextId = Date.now() + Math.floor(Math.random() * 999);
        targetsRef.current[hitIdx] = spawnTarget(nextId);
        flashRef.current = { x, y, timer: 0.2, hit: true };
        setCombo((prevCombo) => {
          const nextCombo = prevCombo + 1;
          setScore((s) => s + 100 + Math.min(nextCombo - 1, 6) * 25);
          sspireAudio.playLaserHit(nextCombo);
          return nextCombo;
        });
        setHits((h) => h + 1);
      } else {
        flashRef.current = { x, y, timer: 0.16, hit: false };
        setCombo(0);
      }
    },
    [finished]
  );

  // Keyboard aim + Space shoot while sitting at PC
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (
        code === 'KeyW' ||
        code === 'KeyA' ||
        code === 'KeyS' ||
        code === 'KeyD' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight'
      ) {
        keysRef.current.add(code);
      } else if ((code === 'Space' || code === 'Enter') && !e.repeat) {
        e.preventDefault();
        if (finished) {
          resetMatch();
        } else {
          fireAt(crosshairRef.current.x, crosshairRef.current.y);
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [finished, fireAt, resetMatch]);

  // Countdown timer
  useEffect(() => {
    if (finished) return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [finished]);

  // 2D Canvas game loop inside the virtual monitor
  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      // Keyboard crosshair steering
      const keys = keysRef.current;
      const dx =
        (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) -
        (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
      const dy =
        (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) -
        (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0);
      if (dx !== 0 || dy !== 0) {
        crosshairRef.current.x = Math.max(16, Math.min(ARENA_W - 16, crosshairRef.current.x + dx * 320 * dt));
        crosshairRef.current.y = Math.max(16, Math.min(ARENA_H - 16, crosshairRef.current.y + dy * 320 * dt));
      }

      if (!finished) {
        for (const t of targetsRef.current) {
          t.x += t.vx * dt;
          t.y += t.vy * dt;
          if (t.x < t.r + 12 || t.x > ARENA_W - t.r - 12) t.vx *= -1;
          if (t.y < t.r + 12 || t.y > ARENA_H - t.r - 12) t.vy *= -1;
          t.x = Math.max(t.r + 12, Math.min(ARENA_W - t.r - 12, t.x));
          t.y = Math.max(t.r + 12, Math.min(ARENA_H - t.r - 12, t.y));
        }
      }

      if (flashRef.current) {
        flashRef.current.timer -= dt;
        if (flashRef.current.timer <= 0) flashRef.current = null;
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#0d1320';
        ctx.fillRect(0, 0, ARENA_W, ARENA_H);

        // Tactical grid lines
        ctx.strokeStyle = 'rgba(57, 215, 232, 0.08)';
        ctx.lineWidth = 1;
        for (let gx = 40; gx < ARENA_W; gx += 40) {
          ctx.beginPath();
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, ARENA_H);
          ctx.stroke();
        }
        for (let gy = 40; gy < ARENA_H; gy += 40) {
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.lineTo(ARENA_W, gy);
          ctx.stroke();
        }

        // Targets
        for (const t of targetsRef.current) {
          ctx.beginPath();
          ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(17, 23, 34, 0.9)';
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = t.color;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(t.x, t.y, t.r * 0.45, 0, Math.PI * 2);
          ctx.fillStyle = t.color;
          ctx.fill();
        }

        // Hit / miss burst
        if (flashRef.current) {
          ctx.beginPath();
          ctx.arc(flashRef.current.x, flashRef.current.y, flashRef.current.hit ? 28 : 14, 0, Math.PI * 2);
          ctx.strokeStyle = flashRef.current.hit ? '#34d399' : '#f87171';
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }

        // Reticle
        const cx = crosshairRef.current.x;
        const cy = crosshairRef.current.y;
        ctx.strokeStyle = '#ffad66';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, 11, 0, Math.PI * 2);
        ctx.moveTo(cx - 16, cy);
        ctx.lineTo(cx - 6, cy);
        ctx.moveTo(cx + 6, cy);
        ctx.lineTo(cx + 16, cy);
        ctx.moveTo(cx, cy - 16);
        ctx.lineTo(cx, cy - 6);
        ctx.moveTo(cx, cy + 6);
        ctx.lineTo(cx, cy + 16);
        ctx.stroke();
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [finished]);

  const accuracy = shots > 0 ? Math.round((hits / shots) * 100) : 100;

  return (
    <div
      data-testid="pc-minigame-overlay"
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#090d14]/75 p-4"
    >
      <div className="w-full max-w-3xl rounded-2xl border-2 border-[#39d7e8]/45 bg-[#111722] p-4 shadow-2xl">
        {/* Monitor Header */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1a2436] text-[#39d7e8]">
              <Monitor className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-sm font-semibold text-[#f4f6fa]">
                SSPIRE Aim Reflex Trainer · {stationLabel}
              </h2>
              <p className="text-[11px] text-[#9aa5b8]">
                Click targets with Mouse, or steer with WASD / Arrows + Space to shoot
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={resetMatch}
              className="flex items-center gap-1 rounded-lg border border-white/12 bg-[#1a2232] px-2.5 py-1.5 text-xs font-medium text-[#cbd5e1] hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restart</span>
            </button>
            <button
              type="button"
              onClick={onExit}
              className="flex items-center gap-1 rounded-lg border border-[#ffad66]/50 bg-[#242b38] px-3 py-1.5 text-xs font-semibold text-[#ffad66] hover:bg-[#2e3748] hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
              <span>Stand Up (ESC)</span>
            </button>
          </div>
        </div>

        {/* Live Telemetry Strip */}
        <div className="mb-3 grid grid-cols-4 gap-2 text-center">
          <div className="rounded-lg border border-white/10 bg-[#161d2b] py-1.5">
            <div className="text-[10px] uppercase tracking-wider text-[#9aa5b8]">Score</div>
            <div data-testid="pc-game-score" className="font-mono-tabular text-base font-bold text-[#39d7e8]">
              {score}
            </div>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#161d2b] py-1.5">
            <div className="text-[10px] uppercase tracking-wider text-[#9aa5b8]">Accuracy</div>
            <div className="font-mono-tabular text-base font-bold text-[#f4f6fa]">{accuracy}%</div>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#161d2b] py-1.5">
            <div className="text-[10px] uppercase tracking-wider text-[#9aa5b8]">Combo</div>
            <div className="font-mono-tabular text-base font-bold text-[#ffad66]">x{combo}</div>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#161d2b] py-1.5">
            <div className="text-[10px] uppercase tracking-wider text-[#9aa5b8]">Time</div>
            <div className="font-mono-tabular text-base font-bold text-[#a99bff]">{timeLeft}s</div>
          </div>
        </div>

        {/* Monitor Display Screen */}
        <div className="relative overflow-hidden rounded-xl border border-white/15 bg-[#0d1320]">
          <canvas
            ref={canvasRef}
            data-testid="pc-game-canvas"
            width={ARENA_W}
            height={ARENA_H}
            onPointerMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              crosshairRef.current.x = ((e.clientX - rect.left) / rect.width) * ARENA_W;
              crosshairRef.current.y = ((e.clientY - rect.top) / rect.height) * ARENA_H;
            }}
            onPointerDown={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const x = ((e.clientX - rect.left) / rect.width) * ARENA_W;
              const y = ((e.clientY - rect.top) / rect.height) * ARENA_H;
              crosshairRef.current = { x, y };
              fireAt(x, y);
            }}
            className="block aspect-video w-full cursor-crosshair touch-none"
          />

          {finished && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0b101b]/90 p-6 text-center">
              <Crosshair className="mb-2 h-8 w-8 text-[#39d7e8]" />
              <h3 className="font-display text-xl font-bold text-white">Session Complete</h3>
              <p className="mt-1 font-mono-tabular text-sm text-[#cbd5e1]">
                Score {score} · {hits}/{shots} hits ({accuracy}% accuracy)
              </p>
              <div className="mt-4 flex gap-2.5">
                <button
                  type="button"
                  onClick={resetMatch}
                  className="rounded-lg bg-[#39d7e8] px-4 py-2 text-xs font-bold text-[#0b101b] hover:bg-[#5ae0ee]"
                >
                  Play Again
                </button>
                <button
                  type="button"
                  onClick={onExit}
                  className="rounded-lg border border-white/20 bg-[#242b38] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2e3748]"
                >
                  Exit Station
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
