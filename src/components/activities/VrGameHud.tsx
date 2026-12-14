import React from 'react';
import { Crosshair, RotateCcw, Sparkles, X } from 'lucide-react';
import { VrGameState } from '../../simulation/minigames';

interface VrGameHudProps {
  vrState: VrGameState;
  onFireLaser: () => void;
  onExit: () => void;
}

export const VrGameHud: React.FC<VrGameHudProps> = ({ vrState, onFireLaser, onExit }) => {
  const accuracy = vrState.shots > 0 ? Math.round((vrState.hits / vrState.shots) * 100) : 100;

  return (
    <div
      data-testid="vr-game-hud"
      className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-4"
    >
      {/* VR Visor Aim Crosshair */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
      >
        <div className="flex h-8 w-8 items-center justify-center rounded-full border border-[#a99bff]/75">
          <div className="h-1.5 w-1.5 rounded-full bg-[#39d7e8]" />
        </div>
      </div>

      {/* Top Visor Telemetry */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="pointer-events-auto rounded-xl border border-[#a99bff]/45 bg-[#111722]/92 px-3.5 py-2.5 shadow-lg">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#a99bff]" />
            <span className="font-display text-sm font-semibold text-[#f4f6fa]">
              SSPIRE Cyber-Dome VR Arena
            </span>
          </div>
          <div className="font-mono-tabular mt-1 flex items-center gap-3 text-xs text-[#cbd5e1]">
            <span>
              SCORE <strong data-testid="vr-score" className="text-[#39d7e8]">{vrState.score}</strong>
            </span>
            <span className="text-[#ffad66]">COMBO x{vrState.combo}</span>
            <span>ACC {accuracy}%</span>
            <span className="text-[#a99bff]">{vrState.timeRemaining.toFixed(1)}s</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onExit}
          className="pointer-events-auto flex items-center gap-1 rounded-lg border border-[#ffad66]/50 bg-[#242b38]/95 px-3 py-2 text-xs font-semibold text-[#ffad66] hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
          <span>Remove VR Headset (ESC)</span>
        </button>
      </div>

      {/* Round Finished Modal */}
      {vrState.finished && (
        <div className="pointer-events-auto mx-auto rounded-2xl border border-[#a99bff]/55 bg-[#111722]/96 px-6 py-4 text-center shadow-2xl">
          <Crosshair className="mx-auto mb-2 h-7 w-7 text-[#a99bff]" />
          <h3 className="font-display text-lg font-bold text-white">VR Round Complete</h3>
          <p className="mt-1 font-mono-tabular text-xs text-[#cbd5e1]">
            Score {vrState.score} · {vrState.hits}/{vrState.shots} targets ({accuracy}%)
          </p>
          <button
            type="button"
            onClick={onFireLaser}
            className="mt-3 flex items-center gap-1.5 mx-auto rounded-lg bg-[#a99bff] px-4 py-2 text-xs font-bold text-[#111722]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Play Again</span>
          </button>
        </div>
      )}

      {/* Bottom Controls & Mobile Laser Trigger */}
      <div className="flex items-end justify-between gap-3">
        <div className="pointer-events-auto rounded-lg border border-white/12 bg-[#111722]/90 px-3 py-2 text-[11px] text-[#cbd5e1]">
          Drag / Mouse to Look · <strong className="text-[#39d7e8]">Click or Space</strong> to Fire Laser ·{' '}
          <strong className="text-[#ffad66]">WASD</strong> Room-Scale Step
        </div>

        <button
          type="button"
          data-testid="vr-fire-btn"
          onClick={onFireLaser}
          className="pointer-events-auto rounded-xl border border-[#39d7e8]/60 bg-[#1a2838]/95 px-4 py-2.5 text-xs font-bold text-[#39d7e8] hover:bg-[#24374d]"
        >
          FIRE LASER [Space]
        </button>
      </div>
    </div>
  );
};
