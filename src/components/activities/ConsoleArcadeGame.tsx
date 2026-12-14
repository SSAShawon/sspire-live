import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Gamepad2, RotateCcw, X } from 'lucide-react';
import { sspireAudio } from '../../simulation/audio';

interface ConsoleArcadeGameProps {
  platform: 'ps5' | 'xbox';
  stationLabel: string;
  onExit: () => void;
}

interface Bullet {
  x: number;
  y: number;
}

interface EnemyOrb {
  id: number;
  x: number;
  y: number;
  vy: number;
  r: number;
  kind: 'hostile' | 'bonus';
}

const W = 620;
const H = 320;

export const ConsoleArcadeGame: React.FC<ConsoleArcadeGameProps> = ({
  platform,
  stationLabel,
  onExit,
}) => {
  const isPs5 = platform === 'ps5';
  const accent = isPs5 ? '#39D7E8' : '#34D399';
  const title = isPs5 ? 'PS5 Starfighter Pulse' : 'Xbox Cyber Interceptor';

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const shipRef = useRef({ x: W / 2, y: H - 42 });
  const keysRef = useRef(new Set<string>());
  const touchDirRef = useRef({ x: 0, y: 0 });
  const bulletsRef = useRef<Bullet[]>([]);
  const enemiesRef = useRef<EnemyOrb[]>([]);
  const spawnTimerRef = useRef(0);

  const [score, setScore] = useState(0);
  const [shields, setShields] = useState(3);
  const [wave, setWave] = useState(1);
  const [gameOver, setGameOver] = useState(false);

  const resetGame = useCallback(() => {
    shipRef.current = { x: W / 2, y: H - 42 };
    bulletsRef.current = [];
    enemiesRef.current = [];
    spawnTimerRef.current = 0;
    setScore(0);
    setShields(3);
    setWave(1);
    setGameOver(false);
  }, []);

  const firePulse = useCallback(() => {
    if (gameOver) {
      resetGame();
      return;
    }
    sspireAudio.playShot();
    bulletsRef.current.push({ x: shipRef.current.x, y: shipRef.current.y - 14 });
  }, [gameOver, resetGame]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === 'KeyW' ||
        e.code === 'KeyA' ||
        e.code === 'KeyS' ||
        e.code === 'KeyD' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight'
      ) {
        keysRef.current.add(e.code);
      } else if ((e.code === 'Space' || e.code === 'KeyJ' || e.code === 'Enter') && !e.repeat) {
        e.preventDefault();
        firePulse();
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
  }, [firePulse]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const keys = keysRef.current;
      const moveX =
        (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) -
        (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) +
        touchDirRef.current.x;
      const moveY =
        (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) -
        (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) +
        touchDirRef.current.y;

      if (!gameOver) {
        shipRef.current.x = Math.max(24, Math.min(W - 24, shipRef.current.x + moveX * 290 * dt));
        shipRef.current.y = Math.max(60, Math.min(H - 26, shipRef.current.y + moveY * 220 * dt));

        // Update bullets
        bulletsRef.current = bulletsRef.current
          .map((b) => ({ x: b.x, y: b.y - 440 * dt }))
          .filter((b) => b.y > -10);

        // Spawn targets
        spawnTimerRef.current -= dt;
        if (spawnTimerRef.current <= 0) {
          spawnTimerRef.current = Math.max(0.42, 0.95 - wave * 0.05);
          enemiesRef.current.push({
            id: Date.now() + Math.random(),
            x: 34 + Math.random() * (W - 68),
            y: -16,
            vy: 85 + wave * 14 + Math.random() * 45,
            r: 14,
            kind: Math.random() < 0.22 ? 'bonus' : 'hostile',
          });
        }

        // Update enemies & collisions
        const survivingEnemies: EnemyOrb[] = [];
        for (const en of enemiesRef.current) {
          en.y += en.vy * dt;

          // Check bullet hits
          let destroyed = false;
          for (let bi = bulletsRef.current.length - 1; bi >= 0; bi--) {
            const b = bulletsRef.current[bi];
            if (Math.hypot(b.x - en.x, b.y - en.y) <= en.r + 7) {
              bulletsRef.current.splice(bi, 1);
              destroyed = true;
              sspireAudio.playLaserHit(wave);
              setScore((prev) => {
                const next = prev + (en.kind === 'bonus' ? 200 : 100);
                setWave(Math.max(1, Math.floor(next / 700) + 1));
                return next;
              });
              break;
            }
          }
          if (destroyed) continue;

          // Ship collision
          if (Math.hypot(shipRef.current.x - en.x, shipRef.current.y - en.y) <= en.r + 14) {
            if (en.kind === 'bonus') {
              sspireAudio.playOrderDing();
              setScore((prev) => prev + 250);
            } else {
              sspireAudio.playExit();
              setShields((prev) => {
                const next = prev - 1;
                if (next <= 0) setGameOver(true);
                return Math.max(0, next);
              });
            }
            continue;
          }

          if (en.y < H + 24) {
            survivingEnemies.push(en);
          }
        }
        enemiesRef.current = survivingEnemies;
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#0c1220';
        ctx.fillRect(0, 0, W, H);

        // Starfield lines
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        for (let i = 0; i < 24; i++) {
          const sx = (i * 97) % W;
          const sy = ((i * 53 + now * 0.06) % H);
          ctx.fillRect(sx, sy, 2, 2);
        }

        // Bullets
        ctx.fillStyle = '#ffad66';
        for (const b of bulletsRef.current) {
          ctx.fillRect(b.x - 2, b.y - 8, 4, 14);
        }

        // Enemies / Bonus orbs
        for (const en of enemiesRef.current) {
          ctx.beginPath();
          ctx.arc(en.x, en.y, en.r, 0, Math.PI * 2);
          ctx.fillStyle = en.kind === 'bonus' ? 'rgba(255, 173, 102, 0.28)' : 'rgba(169, 155, 255, 0.22)';
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = en.kind === 'bonus' ? '#ffad66' : '#a99bff';
          ctx.stroke();
        }

        // Player Ship
        const sx = shipRef.current.x;
        const sy = shipRef.current.y;
        ctx.beginPath();
        ctx.moveTo(sx, sy - 16);
        ctx.lineTo(sx - 14, sy + 12);
        ctx.lineTo(sx, sy + 6);
        ctx.lineTo(sx + 14, sy + 12);
        ctx.closePath();
        ctx.fillStyle = accent;
        ctx.fill();
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [accent, gameOver, wave]);

  return (
    <div
      data-testid="console-minigame-overlay"
      className="pointer-events-none fixed inset-0 z-30 flex items-start justify-center p-4 pt-16 sm:pt-14"
    >
      {/* Positioned in upper 68% so 3D held controller remains clearly visible at bottom of viewport! */}
      <div className="pointer-events-auto w-full max-w-2xl rounded-2xl border-2 border-white/15 bg-[#111722]/96 p-3.5 shadow-2xl">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
          <div className="flex items-center gap-2">
            <Gamepad2 className="h-4 w-4" style={{ color: accent }} />
            <div>
              <h2 className="font-display text-sm font-semibold text-[#f4f6fa]">
                {title} · {stationLabel}
              </h2>
              <p className="text-[11px] text-[#9aa5b8]">
                Controller Active · Move with WASD/Arrows or Pad · Fire with Space/J
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span data-testid="console-game-score" className="font-mono-tabular text-xs font-bold" style={{ color: accent }}>
              SCORE {score}
            </span>
            <span className="font-mono-tabular text-xs text-[#ffad66]">WAVE {wave}</span>
            <span className="font-mono-tabular text-xs text-[#cbd5e1]">SHIELD {shields}</span>
            <button
              type="button"
              onClick={resetGame}
              aria-label="Restart console game"
              className="rounded-md border border-white/12 bg-[#1a2232] p-1.5 text-[#cbd5e1] hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onExit}
              className="flex items-center gap-1 rounded-lg border border-[#ffad66]/50 bg-[#242b38] px-2.5 py-1 text-xs font-semibold text-[#ffad66] hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
              <span>Exit (ESC)</span>
            </button>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-xl border border-white/12 bg-[#0c1220]">
          <canvas
            ref={canvasRef}
            width={W}
            height={H}
            onPointerDown={() => firePulse()}
            className="block aspect-[620/300] w-full touch-none"
          />

          {gameOver && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0c1220]/90 p-4 text-center">
              <h3 className="font-display text-lg font-bold text-white">Game Over</h3>
              <p className="mt-1 font-mono-tabular text-sm text-[#cbd5e1]">
                Final Score: {score} · Wave {wave}
              </p>
              <button
                type="button"
                onClick={resetGame}
                className="mt-3 rounded-lg px-4 py-2 text-xs font-bold text-[#0c1220]"
                style={{ backgroundColor: accent }}
              >
                Play Again
              </button>
            </div>
          )}
        </div>

        {/* Controller-style touch/mouse action bar */}
        <div className="mt-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onPointerDown={() => (touchDirRef.current.x = -1)}
              onPointerUp={() => (touchDirRef.current.x = 0)}
              onPointerLeave={() => (touchDirRef.current.x = 0)}
              className="rounded-lg border border-white/14 bg-[#1a2232] px-3 py-1.5 font-mono text-xs font-semibold text-white active:bg-[#2a364e]"
            >
              ◀ Left
            </button>
            <button
              type="button"
              onPointerDown={() => (touchDirRef.current.x = 1)}
              onPointerUp={() => (touchDirRef.current.x = 0)}
              onPointerLeave={() => (touchDirRef.current.x = 0)}
              className="rounded-lg border border-white/14 bg-[#1a2232] px-3 py-1.5 font-mono text-xs font-semibold text-white active:bg-[#2a364e]"
            >
              Right ▶
            </button>
          </div>
          <button
            type="button"
            data-testid="console-fire-btn"
            onClick={firePulse}
            className="rounded-lg px-4 py-1.5 text-xs font-bold text-[#0c1220]"
            style={{ backgroundColor: accent }}
          >
            FIRE PULSE [Space]
          </button>
        </div>
      </div>
    </div>
  );
};
