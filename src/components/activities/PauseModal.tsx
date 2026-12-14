import React from 'react';
import { ArrowLeft, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { ActiveActivityType } from '../../three/SspireScene';

interface PauseModalProps {
  activity: ActiveActivityType;
  muted: boolean;
  onResume: () => void;
  onToggleMute: () => void;
  onExitActivity: () => void;
  onExitWalkthrough: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  activity,
  muted,
  onResume,
  onToggleMute,
  onExitActivity,
  onExitWalkthrough,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Simulation Paused"
      data-testid="pause-modal"
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#090d14]/82 p-4"
    >
      <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#111722] p-5 shadow-2xl">
        <div className="flex items-center gap-2.5 border-b border-white/10 pb-3">
          <Pause className="h-5 w-5 text-[#ffad66]" />
          <div>
            <h2 className="font-display text-lg font-bold text-[#f4f6fa]">Simulation Paused</h2>
            <p className="text-xs text-[#9aa5b8]">Press P or ESC to resume</p>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#39d7e8] py-2.5 text-xs font-bold text-[#111722] hover:bg-[#5fe2f0]"
          >
            <Play className="h-4 w-4" />
            <span>Resume Simulation</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#161d2b] py-2.5 text-xs font-semibold text-[#f4f6fa] hover:bg-[#1e273a]"
          >
            {muted ? <VolumeX className="h-4 w-4 text-[#f87171]" /> : <Volume2 className="h-4 w-4 text-[#39d7e8]" />}
            <span>{muted ? 'Unmute Audio' : 'Mute Audio'}</span>
          </button>

          {activity !== 'explore' && (
            <button
              type="button"
              onClick={onExitActivity}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#ffad66]/45 bg-[#242b38] py-2.5 text-xs font-semibold text-[#ffad66] hover:text-white"
            >
              <span>Return to Walkthrough Exploration</span>
            </button>
          )}

          <button
            type="button"
            onClick={onExitWalkthrough}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/12 bg-[#161d2b] py-2.5 text-xs font-medium text-[#cbd5e1] hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Exit to Architectural Overview</span>
          </button>
        </div>
      </div>
    </div>
  );
};
