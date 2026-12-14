import React from 'react';
import { BadgeCheck, Car, Dumbbell, Gamepad2, Monitor, Sparkles, UtensilsCrossed, X } from 'lucide-react';

interface ReceptionCheckInModalProps {
  checkedIn: boolean;
  onJumpToActivity: (interactableId: string) => void;
  onClose: () => void;
}

const QUICK_LAUNCH = [
  { id: 'PC-01-1', label: 'Room 01 PC Arena (PC-01-1)', icon: Monitor, color: '#39D7E8' },
  { id: 'PC-02-1', label: 'Room 02 Private PC (PC-02-1)', icon: Monitor, color: '#A99BFF' },
  { id: 'PS5-1', label: 'Room 03 PlayStation 5 Pod', icon: Gamepad2, color: '#39D7E8' },
  { id: 'XBOX-1', label: 'Room 03 Xbox Series X Pod', icon: Gamepad2, color: '#34D399' },
  { id: 'SIM-01', label: 'Room 04 Racing Simulator', icon: Car, color: '#FFAD66' },
  { id: 'VR-01', label: 'Room 05 VR Studio Arena', icon: Sparkles, color: '#A99BFF' },
  { id: 'gym-treadmill-1', label: 'SSPIRE Fit Treadmill', icon: Dumbbell, color: '#34D399' },
  { id: 'sspire-eats-counter', label: 'SSPIRE Eats Menu Counter', icon: UtensilsCrossed, color: '#FFAD66' },
];

export const ReceptionCheckInModal: React.FC<ReceptionCheckInModalProps> = ({
  checkedIn,
  onJumpToActivity,
  onClose,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="SSPIRE Reception Guest Pass"
      data-testid="reception-modal"
      className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#090d14]/78 p-4"
    >
      <div className="w-full max-w-xl rounded-2xl border border-[#ffad66]/45 bg-[#111722] p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#251f19] text-[#ffad66]">
              <BadgeCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#f4f6fa]">
                Welcome to SSPIRE
              </h2>
              <p className="text-xs text-[#39d7e8]">
                {checkedIn ? 'VIP All-Access Lounge Pass Active · Explore Freely' : 'Guest Check-In'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/15 bg-[#1a2232] px-2.5 py-1.5 text-xs text-[#cbd5e1] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-[#cbd5e1]">
          Walk up to any PC, PlayStation 5, Xbox, Racing Cockpit, VR Rig, SSPIRE Fit Gym machine,
          SSPIRE Eats Counter, room door, or wall light switch and press <strong className="text-[#ffad66]">E</strong> to interact — or jump straight into an activity below:
        </p>

        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {QUICK_LAUNCH.map((entry) => {
            const Icon = entry.icon;
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => onJumpToActivity(entry.id)}
                className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#161d2b] px-3 py-2.5 text-left text-xs font-medium text-[#f4f6fa] transition-colors hover:border-[#39d7e8]/55 hover:bg-[#1e283b]"
              >
                <Icon className="h-4 w-4 shrink-0" style={{ color: entry.color }} />
                <span>{entry.label}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#39d7e8] px-4 py-2 text-xs font-bold text-[#111722]"
          >
            Continue Exploring (ESC)
          </button>
        </div>
      </div>
    </div>
  );
};
