import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Car,
  ChevronDown,
  Coffee,
  Compass,
  Dumbbell,
  Gamepad2,
  Hand,
  Maximize2,
  Minimize2,
  Monitor,
  MoveUp,
  Pause,
  Sparkles,
  UtensilsCrossed,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { ZONES, ZoneId } from '../architecture/blueprint';
import { WALKTHROUGH_SPAWNS } from '../architecture/walkthrough';
import { SimulationStateSnapshot, WalkthroughPlayerState } from '../three/SspireScene';

interface WalkthroughHudProps {
  playerState: WalkthroughPlayerState;
  simState: SimulationStateSnapshot;
  onExit: () => void;
  onTeleportZone: (zoneId: ZoneId) => void;
  onJoystickMove: (x: number, y: number) => void;
  onJump: () => void;
  onInteract: () => void;
  onJumpToActivity: (interactableId: string) => void;
  onExitActivity: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
}

const ACTIVITY_MENU_ITEMS = [
  { id: 'PC-01-1', label: 'Room 01 PC Arena (PC-01-1)', group: 'Gaming', icon: Monitor, color: '#39D7E8' },
  { id: 'PC-02-1', label: 'Room 02 Private PC (PC-02-1)', group: 'Gaming', icon: Monitor, color: '#A99BFF' },
  { id: 'PS5-1', label: 'Room 03 PlayStation 5 Pod', group: 'Console', icon: Gamepad2, color: '#39D7E8' },
  { id: 'XBOX-1', label: 'Room 03 Xbox Series X Pod', group: 'Console', icon: Gamepad2, color: '#34D399' },
  { id: 'SIM-01', label: 'Room 04 Racing Simulator', group: 'Sim', icon: Car, color: '#FFAD66' },
  { id: 'VR-01', label: 'Room 05 VR Studio Arena', group: 'VR', icon: Sparkles, color: '#A99BFF' },
  { id: 'gym-treadmill-1', label: 'SSPIRE Fit · Treadmill 01', group: 'Fitness', icon: Dumbbell, color: '#34D399' },
  { id: 'gym-bike-1', label: 'SSPIRE Fit · Exercise Bike', group: 'Fitness', icon: Dumbbell, color: '#34D399' },
  { id: 'gym-dumbbells-1', label: 'SSPIRE Fit · Dumbbell Rack', group: 'Fitness', icon: Dumbbell, color: '#34D399' },
  { id: 'gym-strength-1', label: 'SSPIRE Fit · Cable Strength', group: 'Fitness', icon: Dumbbell, color: '#34D399' },
  { id: 'sspire-eats-counter', label: 'SSPIRE Eats · Order Counter', group: 'Dining', icon: UtensilsCrossed, color: '#FFAD66' },
  { id: 'dining-table-1', label: 'SSPIRE Eats · Dining Table 01', group: 'Dining', icon: Coffee, color: '#FFAD66' },
  { id: 'reception-checkin', label: 'Grand Reception Check-In', group: 'Lounge', icon: Zap, color: '#FFAD66' },
];

export const WalkthroughHud: React.FC<WalkthroughHudProps> = ({
  playerState,
  simState,
  onExit,
  onTeleportZone,
  onJoystickMove,
  onJump,
  onInteract,
  onJumpToActivity,
  onExitActivity,
  onTogglePause,
  onToggleMute,
}) => {
  const [roomsMenuOpen, setRoomsMenuOpen] = useState(false);
  const [activitiesMenuOpen, setActivitiesMenuOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMobileLayout, setIsMobileLayout] = useState(false);

  // Virtual joystick state
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const joyPointerId = useRef<number | null>(null);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const checkMobile = () => {
      const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
      setIsMobileLayout(coarse || window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.();
      } else {
        await document.exitFullscreen?.();
      }
    } catch {
      // Ignore fullscreen denial inside restricted iframes
    }
  };

  const currentZone = ZONES.find((z) => z.id === playerState.zoneId) ?? ZONES[0];

  const updateJoystickFromClient = (clientX: number, clientY: number) => {
    const base = joyBaseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR && dist > 0) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setJoyKnob({ x: dx, y: dy });
    onJoystickMove(dx / maxR, -dy / maxR);
  };

  const resetJoystick = () => {
    joyPointerId.current = null;
    setJoyKnob({ x: 0, y: 0 });
    onJoystickMove(0, 0);
  };

  const headingDeg = (-playerState.yaw * 180) / Math.PI;
  const isExploring = simState.activity === 'explore';
  const isSofa = simState.activity === 'sofa';

  if (!isExploring && !isSofa) {
    return null;
  }

  return (
    <div
      className="pointer-events-none fixed inset-0 z-20 select-none"
      data-testid="walkthrough-hud"
      data-current-zone={playerState.zoneId}
      data-fp-pos={`${playerState.x.toFixed(2)},${playerState.z.toFixed(2)}`}
      data-fp-yaw={playerState.yaw.toFixed(2)}
    >
      {/* Subtle Center Aim Reticle (explore mode) */}
      {isExploring && (
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border transition-all ${
            simState.nearbyPrompt
              ? 'h-3 w-3 border-[#ffad66] bg-[#ffad66]/45'
              : 'h-1.5 w-1.5 border-white/60 bg-[#39d7e8]/80'
          }`}
        />
      )}

      {/* Non-blocking Event Banner */}
      {simState.lastEventBanner && (
        <div
          data-testid="sim-event-banner"
          className="pointer-events-none fixed top-16 left-1/2 z-30 -translate-x-1/2 rounded-lg border border-[#39d7e8]/45 bg-[#111722]/95 px-4 py-1.5 text-xs font-medium text-[#f4f6fa] shadow-xl whitespace-nowrap"
        >
          {simState.lastEventBanner}
        </div>
      )}

      {/* Contextual Floating Interaction Prompt */}
      {isExploring && simState.nearbyPrompt && (
        <button
          type="button"
          data-testid="interact-prompt"
          onClick={onInteract}
          className="pointer-events-auto fixed bottom-36 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2.5 rounded-xl border border-[#ffad66]/70 bg-[#111722]/96 px-4 py-2 text-xs font-semibold text-[#f4f6fa] shadow-2xl transition-colors hover:border-[#39d7e8] sm:bottom-24"
        >
          <kbd className="rounded border border-[#ffad66]/60 bg-[#242b38] px-2 py-0.5 font-mono text-[11px] font-bold text-[#ffad66]">
            E
          </kbd>
          <span>Press E to {simState.nearbyPrompt.promptText}</span>
        </button>
      )}

      {/* Top Overlay Bar */}
      <div className="flex flex-wrap items-start justify-between gap-2 px-3 py-3 sm:gap-3 sm:px-5 sm:py-4">
        {/* Top-Left: WALKTHROUGH MODE Indicator + Current Zone + Carried Tray */}
        <div className="pointer-events-auto flex flex-col gap-1.5">
          <div className="rounded-lg border border-[#39d7e8]/30 bg-[#111722]/92 px-3 py-2 shadow-lg sm:px-3.5 sm:py-2.5">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#39d7e8]" aria-hidden="true" />
              <span className="font-mono-tabular text-[10px] font-semibold tracking-widest text-[#39d7e8] sm:text-[11px]">
                WALKTHROUGH MODE
              </span>
            </div>
            <div className="mt-0.5 flex items-baseline gap-2 sm:mt-1">
              <span
                className="font-mono-tabular text-xs font-medium"
                style={{ color: currentZone.accentColor }}
              >
                {currentZone.code}
              </span>
              <span className="font-display text-xs font-semibold text-[#f4f6fa] sm:text-sm">
                {currentZone.name}
              </span>
            </div>
          </div>

          {simState.carriedFood && (
            <div
              data-testid="carried-food-badge"
              className="flex items-center gap-2 rounded-lg border border-[#ffad66]/55 bg-[#1b1a18]/94 px-3 py-1.5 text-xs font-medium text-[#ffad66] shadow-md"
            >
              <Coffee className="h-3.5 w-3.5 shrink-0" />
              <span>Carrying: {simState.carriedFood.name} (go to a Dining Table)</span>
            </div>
          )}
        </div>

        {/* Top-Right: Activities + Rooms + Audio + Pause + Fullscreen + Overview */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 sm:gap-2">
          {/* Quick-Launch Activities Menu */}
          <div className="relative">
            <button
              type="button"
              data-testid="activities-menu-btn"
              onClick={() => {
                setActivitiesMenuOpen((prev) => !prev);
                setRoomsMenuOpen(false);
              }}
              aria-expanded={activitiesMenuOpen}
              className="flex items-center gap-1 rounded-lg border border-[#39d7e8]/45 bg-[#162231]/95 px-2.5 py-1.5 text-xs font-semibold text-[#39d7e8] transition-colors hover:border-[#39d7e8] hover:text-white whitespace-nowrap sm:gap-1.5 sm:px-3 sm:py-2"
            >
              <Zap className="h-3.5 w-3.5" />
              <span>Activities</span>
              <ChevronDown className="h-3.5 w-3.5" />
            </button>

            {activitiesMenuOpen && (
              <div
                role="menu"
                aria-label="Interactive SSPIRE activities"
                className="sspire-scroll absolute left-0 mt-2 max-h-[65vh] w-72 overflow-y-auto rounded-xl border border-white/14 bg-[#161d2b]/98 p-1.5 shadow-2xl sm:left-auto sm:right-0"
              >
                {ACTIVITY_MENU_ITEMS.map((entry) => {
                  const Icon = entry.icon;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      role="menuitem"
                      data-testid={`activity-jump-${entry.id}`}
                      onClick={() => {
                        setActivitiesMenuOpen(false);
                        onJumpToActivity(entry.id);
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#cbd5e1] transition-colors hover:bg-white/8 hover:text-white"
                    >
                      <span className="flex items-center gap-2">
                        <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: entry.color }} />
                        <span>{entry.label}</span>
                      </span>
                      <span className="text-[10px] text-[#9aa5b8]">{entry.group}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Room Navigation Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setRoomsMenuOpen((prev) => !prev);
                setActivitiesMenuOpen(false);
              }}
              aria-expanded={roomsMenuOpen}
              className="flex items-center gap-1 rounded-lg border border-white/12 bg-[#161d2b]/94 px-2.5 py-1.5 text-xs font-medium text-[#f4f6fa] transition-colors hover:border-[#39d7e8]/55 hover:text-[#39d7e8] whitespace-nowrap sm:gap-1.5 sm:px-3 sm:py-2"
            >
              <Compass className="h-3.5 w-3.5 text-[#39d7e8]" />
              <span>Rooms</span>
              <ChevronDown className="h-3.5 w-3.5 text-[#9aa5b8]" />
            </button>

            {roomsMenuOpen && (
              <div
                role="menu"
                aria-label="Walkthrough room navigation"
                className="sspire-scroll absolute left-0 mt-2 max-h-[62vh] w-64 overflow-y-auto rounded-xl border border-white/14 bg-[#161d2b]/98 p-1.5 shadow-2xl sm:left-auto sm:right-0"
              >
                {WALKTHROUGH_SPAWNS.map((sp) => {
                  const active = playerState.zoneId === sp.zoneId;
                  return (
                    <button
                      key={sp.zoneId}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onTeleportZone(sp.zoneId);
                        setRoomsMenuOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
                        active
                          ? 'bg-[#242b38] text-[#39d7e8]'
                          : 'text-[#cbd5e1] hover:bg-white/6 hover:text-white'
                      }`}
                    >
                      <span>{sp.label}</span>
                      {active && <span className="text-[10px] text-[#ffad66]">Here</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Audio Mute Toggle */}
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={simState.muted ? 'Unmute audio' : 'Mute audio'}
            className="flex items-center gap-1 rounded-lg border border-white/12 bg-[#161d2b]/94 px-2 py-1.5 text-xs font-medium text-[#cbd5e1] transition-colors hover:text-white sm:px-2.5 sm:py-2"
          >
            {simState.muted ? (
              <VolumeX className="h-3.5 w-3.5 text-[#f87171]" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-[#39d7e8]" />
            )}
          </button>

          {/* Pause Button */}
          <button
            type="button"
            onClick={onTogglePause}
            aria-label="Pause simulation"
            className="flex items-center gap-1 rounded-lg border border-white/12 bg-[#161d2b]/94 px-2 py-1.5 text-xs font-medium text-[#cbd5e1] transition-colors hover:text-white sm:px-2.5 sm:py-2"
          >
            <Pause className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Pause</span>
          </button>

          {/* Fullscreen Toggle */}
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="hidden items-center gap-1.5 rounded-lg border border-white/12 bg-[#161d2b]/94 px-3 py-2 text-xs font-medium text-[#cbd5e1] transition-colors hover:border-white/30 hover:text-white whitespace-nowrap sm:flex"
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            <span>{isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}</span>
          </button>

          {/* Return to Architectural Overview */}
          <button
            type="button"
            onClick={onExit}
            className="flex items-center gap-1 rounded-lg border border-[#ffad66]/50 bg-[#242b38]/96 px-2.5 py-1.5 text-xs font-semibold text-[#ffad66] transition-colors hover:bg-[#2d3646] hover:text-white whitespace-nowrap sm:gap-1.5 sm:px-3.5 sm:py-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="sm:hidden">Overview</span>
            <span className="hidden sm:inline">Architectural Overview</span>
          </button>
        </div>
      </div>

      {/* Lounge Sofa Seated Pill */}
      {isSofa && (
        <div className="pointer-events-auto fixed bottom-6 left-1/2 z-30 flex -translate-x-1/2 items-center gap-3 rounded-xl border border-[#39d7e8]/45 bg-[#111722]/94 px-4 py-2.5 shadow-2xl">
          <span className="text-xs font-medium text-[#f4f6fa]">
            Seated on {simState.activeItem?.label ?? 'Lounge Sofa'}
          </span>
          <button
            type="button"
            onClick={onExitActivity}
            className="rounded-lg bg-[#ffad66] px-3 py-1 text-xs font-bold text-[#111722]"
          >
            Stand Up (ESC)
          </button>
        </div>
      )}

      {/* Bottom Controls & Minimap */}
      {isExploring && (
        <div className="pointer-events-none fixed inset-x-0 bottom-4 flex items-end justify-between gap-3 px-4 sm:px-5">
          {/* Bottom-Left: Mobile Virtual Joystick OR Desktop Movement Instructions */}
          {isMobileLayout ? (
            <div className="pointer-events-auto flex items-end gap-3">
              <div
                ref={joyBaseRef}
                role="application"
                aria-label="Movement virtual joystick"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  joyPointerId.current = e.pointerId;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  updateJoystickFromClient(e.clientX, e.clientY);
                }}
                onPointerMove={(e) => {
                  if (joyPointerId.current !== e.pointerId) return;
                  updateJoystickFromClient(e.clientX, e.clientY);
                }}
                onPointerUp={(e) => {
                  if (joyPointerId.current !== e.pointerId) return;
                  e.currentTarget.releasePointerCapture(e.pointerId);
                  resetJoystick();
                }}
                onPointerCancel={resetJoystick}
                className="relative flex h-28 w-28 touch-none items-center justify-center rounded-full border border-white/20 bg-[#111722]/86 shadow-xl"
              >
                <div className="pointer-events-none absolute inset-3 rounded-full border border-white/10" />
                <div
                  style={{
                    transform: `translate3d(${joyKnob.x}px, ${joyKnob.y}px, 0)`,
                  }}
                  className="pointer-events-none h-11 w-11 rounded-full border border-[#39d7e8]/70 bg-[#242b38] shadow-md"
                />
              </div>

              <div className="flex flex-col gap-2">
                {simState.nearbyPrompt && (
                  <button
                    type="button"
                    data-testid="mobile-interact-btn"
                    onClick={onInteract}
                    aria-label="Interact"
                    className="flex h-11 items-center justify-center gap-1 rounded-full border border-[#ffad66] bg-[#242b38] px-3 text-xs font-bold text-[#ffad66] active:bg-[#333c4d]"
                  >
                    <Hand className="h-4 w-4" />
                    <span>Use</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onJump}
                  aria-label="Jump"
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-[#161d2b]/90 text-[#f4f6fa] active:bg-[#242b38]"
                >
                  <MoveUp className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="pointer-events-auto rounded-lg border border-white/12 bg-[#111722]/92 px-3.5 py-2.5 text-[11px] text-[#cbd5e1] shadow-lg">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>
                  <kbd className="rounded border border-white/20 bg-[#242b38] px-1.5 py-0.5 font-mono text-[10px] text-[#f4f6fa]">
                    W A S D
                  </kbd>{' '}
                  Move
                </span>
                <span>
                  <kbd className="rounded border border-white/20 bg-[#242b38] px-1.5 py-0.5 font-mono text-[10px] text-[#f4f6fa]">
                    Mouse / Drag
                  </kbd>{' '}
                  Look
                </span>
                <span>
                  <kbd className="rounded border border-white/20 bg-[#242b38] px-1.5 py-0.5 font-mono text-[10px] text-[#f4f6fa]">
                    Shift
                  </kbd>{' '}
                  Run
                </span>
                <span>
                  <kbd className="rounded border border-white/20 bg-[#242b38] px-1.5 py-0.5 font-mono text-[10px] text-[#f4f6fa]">
                    Space
                  </kbd>{' '}
                  Jump
                </span>
                <span>
                  <kbd className="rounded border border-[#ffad66]/50 bg-[#242b38] px-1.5 py-0.5 font-mono text-[10px] text-[#ffad66]">
                    E
                  </kbd>{' '}
                  Interact
                </span>
                <span>
                  <kbd className="rounded border border-white/20 bg-[#242b38] px-1.5 py-0.5 font-mono text-[10px] text-[#39d7e8]">
                    P
                  </kbd>{' '}
                  Pause
                </span>
                <span>
                  <kbd className="rounded border border-white/20 bg-[#242b38] px-1.5 py-0.5 font-mono text-[10px] text-[#ffad66]">
                    ESC
                  </kbd>{' '}
                  Exit
                </span>
              </div>
              <div className="mt-1 text-[10px] text-[#9aa5b8]">
                {playerState.pointerLocked
                  ? 'Mouse look locked · Approach any station, door, switch, gym machine, or counter and press E'
                  : 'Drag to look or click scene for mouse lock · Use Activities menu to jump directly'}
              </div>
            </div>
          )}

          {/* Bottom-Right: Compact Interactive Floorplan Minimap */}
          <div
            aria-label="SSPIRE architectural minimap"
            className="pointer-events-auto rounded-xl border border-white/14 bg-[#111722]/94 p-2 shadow-2xl"
          >
            <div className="mb-1 flex items-center justify-between px-1 text-[10px] font-medium text-[#9aa5b8]">
              <span>FLOORPLAN</span>
              <span className="font-mono-tabular text-[#39d7e8]">{currentZone.code}</span>
            </div>
            <svg
              viewBox="-18.6 -13.6 37.2 30.8"
              className="h-[104px] w-[126px] sm:h-[146px] sm:w-[178px]"
            >
              <rect
                x={-18}
                y={-13}
                width={36}
                height={25}
                fill="#161d2b"
                stroke="rgba(255,255,255,0.22)"
                strokeWidth={0.25}
              />
              <rect
                x={-18}
                y={12}
                width={36}
                height={4.8}
                fill="#1b2333"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth={0.18}
              />

              {ZONES.filter((z) => z.id !== 'hallways' && z.id !== 'entrance').map((z) => {
                const w = z.bounds.xMax - z.bounds.xMin;
                const h = z.bounds.zMax - z.bounds.zMin;
                const isCurrent = playerState.zoneId === z.id;
                return (
                  <g
                    key={z.id}
                    onClick={() => onTeleportZone(z.id)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={z.bounds.xMin}
                      y={z.bounds.zMin}
                      width={w}
                      height={h}
                      fill={isCurrent ? 'rgba(57,215,232,0.22)' : 'rgba(36,43,56,0.65)'}
                      stroke={isCurrent ? '#39d7e8' : 'rgba(255,255,255,0.18)'}
                      strokeWidth={isCurrent ? 0.28 : 0.16}
                    />
                    <text
                      x={z.bounds.xMin + w / 2}
                      y={z.bounds.zMin + h / 2 + 0.45}
                      textAnchor="middle"
                      fontSize={1.35}
                      fill={isCurrent ? '#f4f6fa' : '#9aa5b8'}
                      fontFamily="monospace"
                    >
                      {z.code}
                    </text>
                  </g>
                );
              })}

              <g transform={`translate(${playerState.x}, ${playerState.z}) rotate(${headingDeg})`}>
                <polygon
                  points="0,0 -2.1,-4.2 2.1,-4.2"
                  fill="rgba(57,215,232,0.28)"
                />
                <circle r={0.7} fill="#ffad66" stroke="#111722" strokeWidth={0.25} />
              </g>
            </svg>
          </div>
        </div>
      )}
    </div>
  );
};
