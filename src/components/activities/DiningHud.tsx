import React from 'react';
import { Utensils, X } from 'lucide-react';
import { FoodMenuItem } from '../../simulation/catalog';
import { FoodIllustrationSvg } from './FoodIllustrationSvg';

interface DiningHudProps {
  tableLabel: string;
  carriedFood: FoodMenuItem | null;
  bites: number;
  totalBites: number;
  onTakeBite: () => void;
  onStandUp: () => void;
}

export const DiningHud: React.FC<DiningHudProps> = ({
  tableLabel,
  carriedFood,
  bites,
  totalBites,
  onTakeBite,
  onStandUp,
}) => {
  const progressPct = Math.round((bites / totalBites) * 100);

  return (
    <div
      data-testid="dining-hud"
      className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-end p-4 pb-20 sm:pb-6"
    >
      <div className="pointer-events-auto mx-auto flex w-full max-w-lg flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#ffad66]/45 bg-[#111722]/94 p-4 shadow-2xl">
        <div className="flex items-center gap-3">
          {carriedFood ? (
            <FoodIllustrationSvg kind={carriedFood.visualKind} className="h-12 w-12 shrink-0" />
          ) : (
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1e2636] text-[#ffad66]">
              <Utensils className="h-5 w-5" />
            </div>
          )}

          <div>
            <div className="font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-[#ffad66]">
              SSPIRE EATS · {tableLabel}
            </div>
            {carriedFood ? (
              <>
                <div className="font-display text-sm font-semibold text-[#f4f6fa]">
                  Enjoying {carriedFood.name}
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <div className="h-1.5 w-28 overflow-hidden rounded-full bg-[#1e293b]">
                    <div
                      className="h-full bg-[#39d7e8] transition-all"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <span data-testid="dining-bite-count" className="font-mono-tabular text-[11px] text-[#cbd5e1]">
                    {bites}/{totalBites}
                  </span>
                </div>
              </>
            ) : (
              <div className="text-xs text-[#9aa5b8]">
                Relaxing at the dining table · Order food at the SSPIRE Eats counter anytime
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {carriedFood && bites < totalBites && (
            <button
              type="button"
              data-testid="take-bite-btn"
              onClick={onTakeBite}
              className="rounded-lg bg-[#ffad66] px-3.5 py-2 text-xs font-bold text-[#111722] hover:bg-[#ffc088]"
            >
              Take Bite / Sip [Space]
            </button>
          )}
          <button
            type="button"
            onClick={onStandUp}
            className="flex items-center gap-1 rounded-lg border border-white/15 bg-[#1a2232] px-3 py-2 text-xs font-semibold text-[#cbd5e1] hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
            <span>Stand Up (ESC)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
