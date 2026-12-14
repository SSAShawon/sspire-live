import React from 'react';
import { Dumbbell, Flame, Minus, Play, Plus, Square, Timer, X } from 'lucide-react';
import { GymSessionState } from '../../simulation/minigames';

interface GymWorkoutHudProps {
  session: GymSessionState;
  onTriggerAction: () => void;
  onAdjustLevel: (delta: number) => void;
  onExit: () => void;
}

function formatDuration(seconds: number): string {
  const s = Math.floor(seconds);
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${rem < 10 ? '0' : ''}${rem}`;
}

export const GymWorkoutHud: React.FC<GymWorkoutHudProps> = ({
  session,
  onTriggerAction,
  onAdjustLevel,
  onExit,
}) => {
  const isCardio = session.kind === 'treadmill' || session.kind === 'bike';

  return (
    <div
      data-testid="gym-workout-hud"
      className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-4"
    >
      {/* Top Workout Telemetry Panel */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="pointer-events-auto w-full max-w-md rounded-2xl border border-[#34d399]/40 bg-[#111722]/94 p-4 shadow-2xl">
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
            <div className="flex items-center gap-2">
              <Dumbbell className="h-4 w-4 text-[#34d399]" />
              <div>
                <div className="font-mono-tabular text-[10px] font-semibold tracking-wider text-[#34d399]">
                  SSPIRE FIT GYM
                </div>
                <h2 className="font-display text-sm font-semibold text-[#f4f6fa]">
                  {session.equipmentName}
                </h2>
              </div>
            </div>
            <span className="rounded-md border border-white/10 bg-[#182232] px-2 py-0.5 text-[10px] font-semibold text-[#cbd5e1]">
              {session.active ? 'ACTIVE' : 'READY'}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg border border-white/10 bg-[#161d2b] p-2">
              <div className="flex items-center justify-center gap-1 text-[10px] text-[#9aa5b8]">
                <Timer className="h-3 w-3 text-[#39d7e8]" />
                <span>DURATION</span>
              </div>
              <div className="font-mono-tabular mt-0.5 text-base font-bold text-[#f4f6fa]">
                {formatDuration(session.elapsedSeconds)}
              </div>
            </div>

            <div className="rounded-lg border border-white/10 bg-[#161d2b] p-2">
              <div className="text-[10px] text-[#9aa5b8]">
                {isCardio ? 'DISTANCE' : 'REPS'}
              </div>
              <div data-testid="gym-reps-value" className="font-mono-tabular mt-0.5 text-base font-bold text-[#39d7e8]">
                {isCardio ? `${Math.round(session.distanceMeters)} m` : session.reps}
              </div>
            </div>

            <div className="rounded-lg border border-white/10 bg-[#161d2b] p-2">
              <div className="flex items-center justify-center gap-1 text-[10px] text-[#9aa5b8]">
                <Flame className="h-3 w-3 text-[#ffad66]" />
                <span>EST. KCAL</span>
              </div>
              <div data-testid="gym-calories-value" className="font-mono-tabular mt-0.5 text-base font-bold text-[#ffad66]">
                {session.calories.toFixed(1)}
              </div>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onAdjustLevel(-1)}
                aria-label="Decrease intensity"
                className="rounded-lg border border-white/14 bg-[#1a2232] p-2 text-[#cbd5e1] hover:text-white"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="font-mono-tabular px-2 text-xs text-[#cbd5e1]">
                {isCardio ? `${session.speedKmh.toFixed(1)} km/h` : `Level ${session.resistanceLevel}`}
              </span>
              <button
                type="button"
                onClick={() => onAdjustLevel(1)}
                aria-label="Increase intensity"
                className="rounded-lg border border-white/14 bg-[#1a2232] p-2 text-[#cbd5e1] hover:text-white"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              data-testid="gym-action-btn"
              onClick={onTriggerAction}
              className="flex items-center gap-1.5 rounded-lg bg-[#34d399] px-3.5 py-2 text-xs font-bold text-[#0b1512] hover:bg-[#4ae3aa]"
            >
              {isCardio ? (
                session.active ? (
                  <>
                    <Square className="h-3.5 w-3.5" />
                    <span>Pause [Space]</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    <span>Resume [Space]</span>
                  </>
                )
              ) : (
                <>
                  <Dumbbell className="h-3.5 w-3.5" />
                  <span>Perform Rep [Space]</span>
                </>
              )}
            </button>
          </div>
          <p className="mt-2 text-[10px] text-[#9aa5b8]">
            Illustrative fitness session telemetry for simulation feedback.
          </p>
        </div>

        <button
          type="button"
          onClick={onExit}
          className="pointer-events-auto flex items-center gap-1 rounded-lg border border-[#ffad66]/50 bg-[#242b38]/95 px-3 py-2 text-xs font-semibold text-[#ffad66] hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
          <span>Finish Workout (ESC)</span>
        </button>
      </div>
    </div>
  );
};
