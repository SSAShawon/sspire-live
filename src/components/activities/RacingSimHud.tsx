import React from 'react';
import { Flag, RotateCcw, X } from 'lucide-react';
import { RACING_TRACK, RacingInput, RacingState, sampleRacingCircuit } from '../../simulation/minigames';

interface RacingSimHudProps {
  racingState: RacingState;
  stationLabel: string;
  onTouchControl: (key: keyof RacingInput, pressed: boolean) => void;
  onReset: () => void;
  onExit: () => void;
}

function formatLapTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(2)}`;
}

export const RacingSimHud: React.FC<RacingSimHudProps> = ({
  racingState,
  stationLabel,
  onTouchControl,
  onReset,
  onExit,
}) => {
  const kmh = Math.round(Math.abs(racingState.speed) * 3.6);
  const rpmPct = Math.min(100, Math.round(((racingState.rpm - 1200) / 7200) * 100));
  const aiPose = sampleRacingCircuit(racingState.aiProgress);

  return (
    <div
      data-testid="racing-sim-hud"
      className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-4"
    >
      {/* Top Bar: Race Status + Track Map + Exit */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="pointer-events-auto rounded-xl border border-[#ffad66]/45 bg-[#111722]/92 px-3.5 py-2.5 shadow-lg">
          <div className="flex items-center gap-2">
            <Flag className="h-4 w-4 text-[#ffad66]" />
            <span className="font-display text-sm font-semibold text-[#f4f6fa]">
              SSPIRE Circuit · {stationLabel}
            </span>
          </div>
          <div className="font-mono-tabular mt-1 flex items-center gap-3 text-xs text-[#cbd5e1]">
            <span>
              LAP <strong className="text-[#39d7e8]">{racingState.lap}/{racingState.totalLaps}</strong>
            </span>
            <span>TIME {formatLapTime(racingState.lapTime)}</span>
            {racingState.bestLapTime !== null && (
              <span className="text-[#ffad66]">BEST {formatLapTime(racingState.bestLapTime)}</span>
            )}
          </div>
          {racingState.offTrack && (
            <div className="mt-1 text-[11px] font-semibold text-[#fbbf24]">
              OFF TRACK — STEER BACK TO ASPHALT
            </div>
          )}
        </div>

        <div className="pointer-events-auto flex items-start gap-2">
          {/* Compact Track Minimap */}
          <div className="rounded-xl border border-white/14 bg-[#111722]/92 p-2">
            <svg viewBox="-42 -78 84 156" className="h-24 w-16">
              <rect
                x={-RACING_TRACK.turnRadiusX}
                y={-(RACING_TRACK.straightHalfZ + RACING_TRACK.turnRadiusX)}
                width={RACING_TRACK.turnRadiusX * 2}
                height={(RACING_TRACK.straightHalfZ + RACING_TRACK.turnRadiusX) * 2}
                rx={RACING_TRACK.turnRadiusX}
                fill="none"
                stroke="#475569"
                strokeWidth="7"
              />
              {/* AI Pace Car */}
              <circle cx={aiPose.x} cy={aiPose.z} r="4.2" fill="#39d7e8" />
              {/* Player Car */}
              <circle cx={racingState.x} cy={racingState.z} r="5" fill="#ffad66" stroke="#111722" strokeWidth="1.5" />
            </svg>
          </div>

          <button
            type="button"
            onClick={onReset}
            className="flex items-center gap-1 rounded-lg border border-white/15 bg-[#161d2b]/95 px-3 py-2 text-xs font-medium text-[#cbd5e1] hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={onExit}
            className="flex items-center gap-1 rounded-lg border border-[#ffad66]/50 bg-[#242b38]/95 px-3 py-2 text-xs font-semibold text-[#ffad66] hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
            <span>Exit Cockpit (ESC)</span>
          </button>
        </div>
      </div>

      {/* Finished Banner */}
      {racingState.finished && (
        <div className="pointer-events-auto mx-auto rounded-2xl border border-[#39d7e8]/60 bg-[#111722]/95 px-6 py-4 text-center shadow-2xl">
          <div className="font-display text-lg font-bold text-[#39d7e8]">CHECKERED FLAG</div>
          <p className="mt-1 font-mono-tabular text-xs text-[#cbd5e1]">
            Best Lap: {racingState.bestLapTime ? formatLapTime(racingState.bestLapTime) : '--'}
          </p>
          <button
            type="button"
            onClick={onReset}
            className="mt-3 rounded-lg bg-[#ffad66] px-4 py-1.5 text-xs font-bold text-[#111722]"
          >
            Race Again
          </button>
        </div>
      )}

      {/* Bottom Telemetry + Touch Driving Pedals */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        {/* Touch Steering Left / Right */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onPointerDown={() => onTouchControl('steerLeft', true)}
            onPointerUp={() => onTouchControl('steerLeft', false)}
            onPointerLeave={() => onTouchControl('steerLeft', false)}
            className="rounded-xl border border-white/16 bg-[#161d2b]/92 px-3.5 py-2.5 text-xs font-semibold text-white active:bg-[#2a364e]"
          >
            ◀ A
          </button>
          <button
            type="button"
            onPointerDown={() => onTouchControl('steerRight', true)}
            onPointerUp={() => onTouchControl('steerRight', false)}
            onPointerLeave={() => onTouchControl('steerRight', false)}
            className="rounded-xl border border-white/16 bg-[#161d2b]/92 px-3.5 py-2.5 text-xs font-semibold text-white active:bg-[#2a364e]"
          >
            D ▶
          </button>
        </div>

        {/* Center-Bottom Digital Speedometer */}
        <div className="pointer-events-auto min-w-[230px] rounded-xl border border-white/14 bg-[#111722]/94 px-4 py-2.5 shadow-xl">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <span data-testid="racing-speed-kmh" className="font-mono-tabular text-2xl font-bold text-[#f4f6fa]">
                {kmh}
              </span>
              <span className="ml-1 text-[11px] text-[#9aa5b8]">KM/H</span>
            </div>
            <div className="font-mono-tabular text-sm font-bold text-[#ffad66]">
              GEAR {racingState.gear === -1 ? 'R' : racingState.gear}
            </div>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#1f293b]">
            <div
              className="h-full transition-all duration-75"
              style={{
                width: `${rpmPct}%`,
                backgroundColor: rpmPct > 80 ? '#ef4444' : '#39d7e8',
              }}
            />
          </div>
          <div className="mt-1 text-[10px] text-[#9aa5b8]">
            W Accelerate · S Brake/Reverse · A/D Steer · Space Handbrake
          </div>
        </div>

        {/* Touch Gas / Brake / Drift */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onPointerDown={() => onTouchControl('handbrake', true)}
            onPointerUp={() => onTouchControl('handbrake', false)}
            onPointerLeave={() => onTouchControl('handbrake', false)}
            className="rounded-xl border border-[#a99bff]/45 bg-[#161d2b]/92 px-3 py-2.5 text-xs font-semibold text-[#a99bff] active:bg-[#2a364e]"
          >
            Drift
          </button>
          <button
            type="button"
            onPointerDown={() => onTouchControl('brake', true)}
            onPointerUp={() => onTouchControl('brake', false)}
            onPointerLeave={() => onTouchControl('brake', false)}
            className="rounded-xl border border-[#f87171]/45 bg-[#161d2b]/92 px-3 py-2.5 text-xs font-semibold text-[#f87171] active:bg-[#2a364e]"
          >
            Brake [S]
          </button>
          <button
            type="button"
            onPointerDown={() => onTouchControl('throttle', true)}
            onPointerUp={() => onTouchControl('throttle', false)}
            onPointerLeave={() => onTouchControl('throttle', false)}
            className="rounded-xl border border-[#39d7e8]/60 bg-[#18293a]/95 px-3.5 py-2.5 text-xs font-bold text-[#39d7e8] active:bg-[#223b54]"
          >
            Gas [W]
          </button>
        </div>
      </div>
    </div>
  );
};
