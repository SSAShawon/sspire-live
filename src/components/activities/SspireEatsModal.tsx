import React, { useMemo, useState } from 'react';
import { Coffee, UtensilsCrossed, X } from 'lucide-react';
import { FoodCategory, FoodMenuItem, SSPIRE_EATS_MENU } from '../../simulation/catalog';
import { FoodIllustrationSvg } from './FoodIllustrationSvg';

interface SspireEatsModalProps {
  carriedFood: FoodMenuItem | null;
  onOrderItem: (item: FoodMenuItem) => void;
  onClose: () => void;
}

export const SspireEatsModal: React.FC<SspireEatsModalProps> = ({
  carriedFood,
  onOrderItem,
  onClose,
}) => {
  const [filter, setFilter] = useState<'all' | FoodCategory>('all');

  const items = useMemo(() => {
    if (filter === 'all') return SSPIRE_EATS_MENU;
    return SSPIRE_EATS_MENU.filter((m) => m.category === filter);
  }, [filter]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="SSPIRE Eats Ordering Menu"
      data-testid="sspire-eats-modal"
      className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#090d14]/80 p-4"
    >
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col rounded-2xl border border-[#ffad66]/45 bg-[#111722] shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#241e18] text-[#ffad66]">
              <UtensilsCrossed className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#f4f6fa]">
                SSPIRE Eats Counter
              </h2>
              <p className="text-xs text-[#9aa5b8]">
                Select any fresh meal or beverage to carry to a dining table and enjoy
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1 rounded-lg border border-white/15 bg-[#1a2232] px-3 py-1.5 text-xs font-medium text-[#cbd5e1] hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
            <span>Close (ESC)</span>
          </button>
        </div>

        {/* Category Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-2.5">
          <div className="flex items-center gap-1.5">
            {(
              [
                ['all', `All Items (${SSPIRE_EATS_MENU.length})`],
                ['mains', 'Burgers, Pizza & Meals'],
                ['sides', 'Sides & Snacks'],
                ['drinks', 'Coffee, Juice & Shakes'],
              ] as const
            ).map(([cat, label]) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  filter === cat
                    ? 'bg-[#242b38] text-[#ffad66]'
                    : 'text-[#9aa5b8] hover:bg-white/5 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {carriedFood && (
            <div className="flex items-center gap-1.5 rounded-lg border border-[#39d7e8]/40 bg-[#162231] px-3 py-1 text-xs text-[#39d7e8]">
              <Coffee className="h-3.5 w-3.5" />
              <span>Currently Carrying: {carriedFood.name}</span>
            </div>
          )}
        </div>

        {/* Menu Grid */}
        <div className="sspire-scroll grid grid-cols-1 gap-3 overflow-y-auto p-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <div
              key={item.id}
              data-testid={`menu-item-${item.id}`}
              className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#161d2b] p-3.5 transition-colors hover:border-[#ffad66]/45"
            >
              <div className="flex items-start gap-3">
                <FoodIllustrationSvg kind={item.visualKind} className="h-14 w-14 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-sm font-semibold text-[#f4f6fa]">
                      {item.name}
                    </h3>
                    <span className="font-mono-tabular shrink-0 text-xs font-bold text-[#ffad66]">
                      ${item.price.toFixed(2)}
                    </span>
                  </div>
                  <div className="font-mono-tabular mt-0.5 text-[10px] text-[#39d7e8]">
                    {item.caloriesLabel}
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-[#9aa5b8]">
                    {item.description}
                  </p>
                </div>
              </div>

              <button
                type="button"
                data-testid={`order-btn-${item.id}`}
                onClick={() => onOrderItem(item)}
                className="mt-3 w-full rounded-lg border border-[#ffad66]/55 bg-[#242b38] py-1.5 text-xs font-semibold text-[#ffad66] transition-colors hover:bg-[#ffad66] hover:text-[#111722]"
              >
                Order & Carry Tray
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
