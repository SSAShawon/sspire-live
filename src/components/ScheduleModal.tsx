import React from 'react';
import { X } from 'lucide-react';
import {
  BUILDING_DIMENSIONS,
  ZONES,
  ZoneId,
  getTotalEquipmentSummary,
  getZoneAreaSqM,
  getZoneDimensionsLabel,
} from '../architecture/blueprint';

interface ScheduleModalProps {
  open: boolean;
  onClose: () => void;
  onSelectZone: (zoneId: ZoneId) => void;
}

export const ScheduleModal: React.FC<ScheduleModalProps> = ({
  open,
  onClose,
  onSelectZone,
}) => {
  if (!open) return null;

  const summary = getTotalEquipmentSummary();

  const formatEquipment = (eq: (typeof ZONES)[number]['equipment']) => {
    const parts: string[] = [];
    if (eq.gamingPcs) parts.push(`${eq.gamingPcs} Gaming PCs`);
    if (eq.ps5) parts.push(`${eq.ps5} PS5`);
    if (eq.xbox) parts.push(`${eq.xbox} Xbox`);
    if (eq.racingSims) parts.push(`${eq.racingSims} Racing Sims`);
    if (eq.vrSetups) parts.push(`${eq.vrSetups} VR Setup`);
    if (eq.diningSeats) parts.push(`${eq.diningSeats} Dining Seats`);
    if (eq.loungeSeats) parts.push(`${eq.loungeSeats} Lounge Seats`);
    if (eq.workstations) parts.push(`${eq.workstations} Workstations`);
    if (eq.treadmills) parts.push(`${eq.treadmills} Treadmills`);
    if (eq.exerciseBikes) parts.push(`${eq.exerciseBikes} Exercise Bike`);
    if (eq.strengthMachines) parts.push(`${eq.strengthMachines} Cable Strength Rig · Dumbbell Rack & Bench`);
    return parts.length > 0 ? parts.join(' · ') : 'Architectural / Utility';
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#0b1018]/80 p-4 md:p-8"
      role="dialog"
      aria-modal="true"
      aria-labelledby="schedule-dialog-title"
    >
      <div className="flex max-h-[86vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-white/12 bg-[#161d2b] text-[#f4f6fa] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div>
            <h2 id="schedule-dialog-title" className="font-display text-xl font-semibold tracking-tight">
              SSPIRE Architectural Program &amp; Equipment Schedule
            </h2>
            <p className="mt-1 text-xs text-[#9aa5b8]">
              Single-level commercial footprint · {BUILDING_DIMENSIONS.width}m × {BUILDING_DIMENSIONS.depth}m ({BUILDING_DIMENSIONS.width * BUILDING_DIMENSIONS.depth} m²) · Clear ceiling {BUILDING_DIMENSIONS.interiorClearHeight}m
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close architectural schedule"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#242b38] text-[#f4f6fa] transition-colors hover:bg-[#2e3748] focus-visible:outline-2 focus-visible:outline-[#39d7e8]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Strict Equipment Audit Summary Strip */}
        <div className="grid grid-cols-2 gap-3 border-b border-white/10 bg-[#111722] px-6 py-4 sm:grid-cols-5">
          <div>
            <div className="text-[11px] text-[#9aa5b8]">Total Gaming PCs</div>
            <div className="font-mono-tabular mt-0.5 text-lg font-medium text-[#39d7e8]">
              {summary.totalPcs} <span className="text-xs text-[#9aa5b8]">(10 + 5)</span>
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#9aa5b8]">PlayStation 5</div>
            <div className="font-mono-tabular mt-0.5 text-lg font-medium text-[#39d7e8]">
              {summary.ps5} Pods
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#9aa5b8]">Xbox Series X</div>
            <div className="font-mono-tabular mt-0.5 text-lg font-medium text-[#ffad66]">
              {summary.xbox} Pods
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#9aa5b8]">Racing Simulators</div>
            <div className="font-mono-tabular mt-0.5 text-lg font-medium text-[#ffad66]">
              {summary.racingSims} Rigs
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#9aa5b8]">VR Free-Roam</div>
            <div className="font-mono-tabular mt-0.5 text-lg font-medium text-[#a99bff]">
              {summary.vrSetups} Studio
            </div>
          </div>
        </div>

        <div className="sspire-scroll flex-1 overflow-y-auto px-6 py-4">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs font-medium text-[#9aa5b8]">
                <th className="py-2.5 pr-3">Zone</th>
                <th className="py-2.5 pr-3">Dimensions</th>
                <th className="py-2.5 pr-3">Area</th>
                <th className="py-2.5 pr-3">Program &amp; Equipment</th>
                <th className="py-2.5 text-right">View</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6">
              {ZONES.map((zone) => (
                <tr key={zone.id} className="hover:bg-white/[0.03]">
                  <td className="py-3 pr-3 font-medium text-[#f4f6fa]">
                    <span className="font-mono-tabular mr-2 text-xs text-[#9aa5b8]">{zone.code}</span>
                    {zone.name}
                  </td>
                  <td className="font-mono-tabular py-3 pr-3 text-xs text-[#cbd5e1] whitespace-nowrap">
                    {getZoneDimensionsLabel(zone)}
                  </td>
                  <td className="font-mono-tabular py-3 pr-3 text-xs text-[#cbd5e1] whitespace-nowrap">
                    {getZoneAreaSqM(zone)} m²
                  </td>
                  <td className="py-3 pr-3 text-xs text-[#9aa5b8]">
                    {formatEquipment(zone.equipment)}
                  </td>
                  <td className="py-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectZone(zone.id);
                        onClose();
                      }}
                      className="rounded-md border border-white/12 bg-[#242b38] px-3 py-1.5 text-xs font-medium text-[#f4f6fa] transition-colors hover:border-[#39d7e8]/60 hover:text-[#39d7e8] whitespace-nowrap"
                    >
                      Focus
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-5 rounded-lg border border-white/10 bg-[#111722] p-4 text-xs leading-relaxed text-[#9aa5b8]">
            <div className="font-medium text-[#f4f6fa]">Assumed Architectural Dimensions &amp; Clearances</div>
            <p className="mt-1.5">
              Footprint: 36.0m × 25.0m (900 m²) plus 5.0m south arrival plaza. Clear interior ceiling height: 4.2m (5.0m exterior parapet; 2.65m cutaway section plane). Primary circulation concourse and central gaming spine are 3.0m wide; service corridor is 1.6m wide. PC stations are spaced at 1.8m–1.85m center-to-center pitch with 2.4m central arena aisle. Console pods maintain 2.05m–2.3m screen viewing distance; Room 05 provides an unobstructed 4.0m × 4.2m padded VR movement arena.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
