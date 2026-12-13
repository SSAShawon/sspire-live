import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  Compass,
  Maximize2,
  Minimize2,
  MoveUp,
} from 'lucide-react';
import { ZONES, ZoneId } from '../architecture/blueprint';
import { WALKTHROUGH_SPAWNS } from '../architecture/walkthrough';
import { WalkthroughPlayerState } from '../three/SspireScene';

interface WalkthroughHudProps {
  playerState: WalkthroughPlayerState;
  onExit: () => void;
  onTeleportZone: (zoneId: ZoneId) => void;
  onJoystickMove: (x: number, y: number) => void;
  onJump: () => void;
}

export const WalkthroughHud: React.FC<WalkthroughHudProps> = ({
  playerState,
  onExit,
  onTeleportZone,
  onJoystickMove,
  onJump,
}) => {
  const [roomsMenuOpen, setRoomsMenuOpen] = useState(false);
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

  return (
    <div
      className="pointer-events-none fixed inset-0 z-20 select-none"
      data-testid="walkthrough-hud"
      data-current-zone={playerState.zoneId}
      data-fp-pos={`${playerState.x.toFixed(2)},${playerState.z.toFixed(2)}`}
      data-fp-yaw={playerState.yaw.toFixed(2)}
    >
      {/* Subtle Center Aim Reticle */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/60 bg-[#39d7e8]/80"
      />

      {/* Top Overlay Bar */}
      <div className="flex flex-wrap items-start justify-between gap-3 px-4 py-3.5 sm:px-5 sm:py-4">
        {/* Top-Left: WALKTHROUGH MODE Indicator + Current Zone */}
        <div className="pointer-events-auto rounded-lg border border-[#39d7e8]/30 bg-[#111722]/92 px-3.5 py-2.5 shadow-lg">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#39d7e8]" aria-hidden="true" />
            <span className="font-mono-tabular text-[11px] font-semibold tracking-widest text-[#39d7e8]">
              WALKTHROUGH MODE
            </span>
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span
              className="font-mono-tabular text-xs font-medium"
              style={{ color: currentZone.accentColor }}
            >
              {currentZone.code}
            </span>
            <span className="font-display text-sm font-semibold text-[#f4f6fa]">
              {currentZone.name}
            </span>
          </div>
        </div>

        {/* Top-Right: Room Navigation Menu + Fullscreen + Architectural Overview */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          {/* Room Navigation Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setRoomsMenuOpen((prev) => !prev)}
              aria-expanded={roomsMenuOpen}
              className="flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#161d2b]/94 px-3 py-2 text-xs font-medium text-[#f4f6fa] transition-colors hover:border-[#39d7e8]/55 hover:text-[#39d7e8] whitespace-nowrap"
            >
              <Compass className="h-3.5 w-3.5 text-[#39d7e8]" />
              <span>Rooms</span>
              <ChevronDown className="h-3.5 w-3.5 text-[#9aa5b8]" />
            </button>

            {roomsMenuOpen && (
              <div
                role="menu"
                aria-label="Walkthrough room navigation"
                className="sspire-scroll absolute right-0 mt-2 max-h-[62vh] w-64 overflow-y-auto rounded-xl border border-white/14 bg-[#161d2b]/98 p-1.5 shadow-2xl"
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

          {/* Fullscreen Toggle */}
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#161d2b]/94 px-3 py-2 text-xs font-medium text-[#cbd5e1] transition-colors hover:border-white/30 hover:text-white whitespace-nowrap"
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}</span>
          </button>

          {/* Return to Architectural Overview */}
          <button
            type="button"
            onClick={onExit}
            className="flex items-center gap-1.5 rounded-lg border border-[#ffad66]/50 bg-[#242b38]/96 px-3.5 py-2 text-xs font-semibold text-[#ffad66] transition-colors hover:bg-[#2d3646] hover:text-white whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Architectural Overview</span>
          </button>
        </div>
      </div>

      {/* Bottom Controls & Minimap */}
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
              <button
                type="button"
                onClick={onJump}
                aria-label="Jump"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-[#161d2b]/90 text-[#f4f6fa] active:bg-[#242b38]"
              >
                <MoveUp className="h-4 w-4" />
              </button>
              <span className="rounded bg-[#111722]/88 px-2 py-0.5 text-[10px] text-[#9aa5b8]">
                Drag view to look
              </span>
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
                Sprint
              </span>
              <span>
                <kbd className="rounded border border-white/20 bg-[#242b38] px-1.5 py-0.5 font-mono text-[10px] text-[#f4f6fa]">
                  Space
                </kbd>{' '}
                Jump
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
                ? 'Mouse look locked · Press ESC to unlock cursor or ESC again to exit'
                : 'Drag anywhere on the scene to look around, or click scene for mouse lock'}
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
            {/* Building outer footprint */}
            <rect
              x={-18}
              y={-13}
              width={36}
              height={25}
              fill="#161d2b"
              stroke="rgba(255,255,255,0.22)"
              strokeWidth={0.25}
            />
            {/* Arrival plaza */}
            <rect
              x={-18}
              y={12}
              width={36}
              height={4.8}
              fill="#1b2333"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth={0.18}
            />

            {/* Room Zones */}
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

            {/* Player View Cone & Position Marker */}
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
    </div>
  );
};
