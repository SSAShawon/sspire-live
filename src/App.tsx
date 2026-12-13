import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Footprints,
  Layers,
  ListChecks,
  RotateCcw,
} from 'lucide-react';
import {
  CAMERA_PRESETS,
  CameraPresetId,
  ViewMode,
  ZONES,
  ZoneId,
  getTotalEquipmentSummary,
  getZoneAreaSqM,
  getZoneDimensionsLabel,
} from './architecture/blueprint';
import { ScheduleModal } from './components/ScheduleModal';
import { WalkthroughHud } from './components/WalkthroughHud';
import { ProjectedLabel, SspireSceneController, WalkthroughPlayerState } from './three/SspireScene';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<SspireSceneController | null>(null);

  const [viewMode, setViewMode] = useState<ViewMode>('cutaway');
  const [activePreset, setActivePreset] = useState<CameraPresetId>('overview');
  const [selectedZoneId, setSelectedZoneId] = useState<ZoneId | null>(null);
  const [showCeiling, setShowCeiling] = useState(false);
  const [showLabels, setShowLabels] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [labels, setLabels] = useState<ProjectedLabel[]>([]);
  const [webglError, setWebglError] = useState<string | null>(null);
  const preWalkthroughModeRef = useRef<Exclude<ViewMode, 'walkthrough'>>('cutaway');
  const [walkthroughState, setWalkthroughState] = useState<WalkthroughPlayerState>({
    x: 0,
    z: 14.1,
    yaw: 0,
    zoneId: 'entrance',
    pointerLocked: false,
  });

  const summary = useMemo(() => getTotalEquipmentSummary(), []);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const controller = new SspireSceneController(mount, {
      onZoneSelect: (zoneId) => {
        setSelectedZoneId(zoneId);
      },
      onLabelsUpdate: (nextLabels) => {
        setLabels(nextLabels);
      },
      onWalkthroughUpdate: (nextState) => {
        setWalkthroughState(nextState);
      },
      onWalkthroughExit: () => {
        setViewMode(preWalkthroughModeRef.current);
      },
      onWebglError: (msg) => {
        setWebglError(msg);
      },
    });
    controllerRef.current = controller;

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'Escape') {
        setScheduleOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleViewModeChange = (mode: ViewMode) => {
    if (mode === 'walkthrough') {
      handleEnterWalkthrough();
      return;
    }
    setViewMode(mode);
    setActivePreset(mode === 'exterior' ? 'exterior' : mode === 'floorplan' ? 'floorplan' : 'overview');
    controllerRef.current?.setViewMode(mode);
  };

  const handleEnterWalkthrough = () => {
    if (viewMode !== 'walkthrough') {
      preWalkthroughModeRef.current = viewMode;
    }
    setScheduleOpen(false);
    setViewMode('walkthrough');
    controllerRef.current?.enterWalkthrough('entrance');
  };

  const handleExitWalkthrough = () => {
    setViewMode(preWalkthroughModeRef.current);
    controllerRef.current?.exitWalkthrough();
  };

  const handlePresetClick = (presetId: CameraPresetId) => {
    const preset = CAMERA_PRESETS.find((p) => p.id === presetId);
    setActivePreset(presetId);
    if (preset?.viewModeHint) {
      setViewMode(preset.viewModeHint);
    }
    controllerRef.current?.goToPreset(presetId);
  };

  const handleZoneFocus = (zoneId: ZoneId) => {
    const matchingPreset = CAMERA_PRESETS.find((p) => p.zoneId === zoneId);
    if (matchingPreset) {
      handlePresetClick(matchingPreset.id);
    } else {
      setViewMode('cutaway');
      controllerRef.current?.selectZone(zoneId, true);
    }
  };

  const handleCeilingToggle = () => {
    const next = !showCeiling;
    setShowCeiling(next);
    controllerRef.current?.setShowCeiling(next);
  };

  const handleLabelsToggle = () => {
    const next = !showLabels;
    setShowLabels(next);
    controllerRef.current?.setShowLabels(next);
  };

  const selectedZone = useMemo(
    () => ZONES.find((z) => z.id === selectedZoneId) ?? null,
    [selectedZoneId]
  );

  const zoneEquipmentText = useMemo(() => {
    if (!selectedZone) return '';
    const eq = selectedZone.equipment;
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
    if (eq.strengthMachines) parts.push(`${eq.strengthMachines} Strength Rig · Dumbbell Rack & Bench`);
    return parts.join(' · ');
  }, [selectedZone]);

  return (
    <main
      className="relative h-screen w-screen overflow-hidden bg-[#111722]"
      data-view-mode={viewMode}
      data-selected-zone={selectedZoneId ?? 'none'}
      data-active-preset={activePreset}
    >
      {/* Dedicated WebGL Mount Container */}
      <div
        ref={canvasMountRef}
        data-testid="sspire-3d-canvas"
        className="absolute inset-0 h-full w-full touch-none"
      />

      {/* WebGL Error Fallback */}
      {webglError && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#111722] p-6 text-center">
          <div className="max-w-md rounded-xl border border-white/12 bg-[#161d2b] p-6">
            <h2 className="font-display text-lg font-semibold text-[#f4f6fa]">3D Viewport Unavailable</h2>
            <p className="mt-2 text-sm text-[#9aa5b8]">{webglError}</p>
          </div>
        </div>
      )}

      {/* First-Person Walkthrough HUD */}
      {viewMode === 'walkthrough' && !webglError && (
        <WalkthroughHud
          playerState={walkthroughState}
          onExit={handleExitWalkthrough}
          onTeleportZone={(zoneId) => controllerRef.current?.teleportWalkthroughTo(zoneId)}
          onJoystickMove={(x, y) => controllerRef.current?.setVirtualJoystick(x, y)}
          onJump={() => controllerRef.current?.triggerWalkthroughJump()}
        />
      )}

      {/* Projected 3D Architectural Zone Labels */}
      {viewMode !== 'walkthrough' && showLabels && !webglError && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {labels
            .filter(
              (lbl) =>
                activePreset === 'overview' ||
                activePreset === 'floorplan' ||
                activePreset === 'exterior' ||
                lbl.id === selectedZoneId
            )
            .map((lbl) =>
              lbl.visible ? (
                <button
                  key={lbl.id}
                  type="button"
                  onClick={() => handleZoneFocus(lbl.id)}
                  aria-label={`Inspect ${lbl.shortName}`}
                  style={{
                    transform: `translate3d(${Math.round(lbl.x)}px, ${Math.round(lbl.y)}px, 0) translate(-50%, -50%)`,
                  }}
                  className={`pointer-events-auto absolute top-0 left-0 flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    selectedZoneId === lbl.id
                      ? 'border-[#39d7e8] bg-[#111722]/95 text-[#f4f6fa]'
                      : 'border-white/14 bg-[#161d2b]/88 text-[#cbd5e1] hover:border-white/35 hover:text-white'
                  }`}
                >
                  <span
                    className="font-mono-tabular text-[10px]"
                    style={{ color: lbl.accentColor }}
                  >
                    {lbl.code}
                  </span>
                  <span>{lbl.shortName}</span>
                </button>
              ) : null
            )}
        </div>
      )}

      {/* Top Overlay Header (Architectural Overview Mode) */}
      {viewMode !== 'walkthrough' && (
      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-wrap items-start justify-between gap-4 px-5 py-4">
        {/* Top-Left Minimal Architectural Lockup */}
        <div className="pointer-events-auto rounded-lg border border-white/10 bg-[#161d2b]/92 px-4 py-2.5">
          <div className="flex items-baseline gap-3">
            <h1 className="font-display text-lg font-bold tracking-wider text-[#f4f6fa]">
              SSPIRE
            </h1>
            <span className="text-xs text-[#9aa5b8]">
              Architectural 3D Masterplan
            </span>
          </div>
          <div className="font-mono-tabular mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#9aa5b8]">
            <span>36m × 25m (900 m²)</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#39d7e8]">{summary.totalPcs} PCs</span>
            <span aria-hidden="true">·</span>
            <span>{summary.ps5} PS5 / {summary.xbox} Xbox</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#ffad66]">{summary.racingSims} Racing</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#a99bff]">{summary.vrSetups} VR</span>
          </div>
        </div>

        {/* Top-Right View Controls */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleEnterWalkthrough}
            className="flex items-center gap-1.5 rounded-lg border border-[#39d7e8]/60 bg-[#1a2838] px-3.5 py-2 text-xs font-semibold text-[#39d7e8] shadow-md transition-colors hover:border-[#39d7e8] hover:bg-[#213347] hover:text-white whitespace-nowrap shrink-0"
          >
            <Footprints className="h-3.5 w-3.5" />
            <span>Explore SSPIRE</span>
          </button>

          <div
            className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#161d2b]/92 p-1"
            role="group"
            aria-label="Architectural view mode"
          >
            {(
              [
                ['cutaway', 'Cutaway'],
                ['exterior', 'Exterior'],
                ['floorplan', 'Floor Plan'],
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => handleViewModeChange(mode)}
                aria-pressed={viewMode === mode}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === mode
                    ? 'bg-[#242b38] text-[#39d7e8]'
                    : 'text-[#cbd5e1] hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {viewMode === 'cutaway' && (
            <button
              type="button"
              onClick={handleCeilingToggle}
              aria-pressed={showCeiling}
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                showCeiling
                  ? 'border-[#ffad66]/50 bg-[#242b38] text-[#ffad66]'
                  : 'border-white/10 bg-[#161d2b]/92 text-[#cbd5e1] hover:text-white'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Ceiling</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleLabelsToggle}
            aria-pressed={showLabels}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              showLabels
                ? 'border-[#39d7e8]/45 bg-[#242b38] text-[#39d7e8]'
                : 'border-white/10 bg-[#161d2b]/92 text-[#cbd5e1] hover:text-white'
            }`}
          >
            {showLabels ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            <span>Labels</span>
          </button>

          <button
            type="button"
            onClick={() => setScheduleOpen(true)}
            className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#161d2b]/92 px-3 py-2 text-xs font-medium text-[#f4f6fa] transition-colors hover:border-[#ffad66]/60 hover:text-[#ffad66] whitespace-nowrap shrink-0"
          >
            <ListChecks className="h-3.5 w-3.5" />
            <span>Schedule</span>
          </button>
        </div>
      </header>
      )}

      {/* Collapsible Unified Bottom Control Dock (Architectural Overview Mode) */}
      {viewMode !== 'walkthrough' && (
      <div
        className={`pointer-events-none fixed inset-x-0 bottom-4 z-20 flex flex-col items-center px-3 transition-transform duration-300 ease-out ${
          dockCollapsed ? 'translate-y-[calc(100%-36px)]' : 'translate-y-0'
        }`}
      >
        {/* Collapse / Expand Toggle Handle */}
        <button
          type="button"
          onClick={() => setDockCollapsed((prev) => !prev)}
          aria-expanded={!dockCollapsed}
          className="pointer-events-auto mb-1.5 flex items-center gap-1.5 rounded-md border border-white/12 bg-[#161d2b]/95 px-3 py-1 text-[11px] font-medium text-[#cbd5e1] transition-colors hover:text-white"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" />
              <span>Show Controls</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" />
              <span>Hide Controls</span>
            </>
          )}
        </button>

        {/* Main Dock Surface */}
        <div className="pointer-events-auto w-full max-w-[1220px] rounded-xl border border-white/12 bg-[#161d2b]/95 p-2.5 shadow-2xl">
          {/* Active Zone Architectural Detail Strip (only when a room/zone is selected) */}
          {selectedZone && (
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-2 pb-2">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span
                    className="font-mono-tabular text-xs font-medium"
                    style={{ color: selectedZone.accentColor }}
                  >
                    {selectedZone.code}
                  </span>
                  <span className="font-display text-sm font-semibold text-[#f4f6fa]">
                    {selectedZone.name}
                  </span>
                  <span className="font-mono-tabular text-xs text-[#9aa5b8]">
                    {getZoneDimensionsLabel(selectedZone)} · {getZoneAreaSqM(selectedZone)} m²
                  </span>
                  {zoneEquipmentText && (
                    <span className="text-xs font-medium text-[#39d7e8]">
                      · {zoneEquipmentText}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 truncate text-xs text-[#9aa5b8]">
                  {selectedZone.description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handlePresetClick('overview')}
                className="flex items-center gap-1 rounded-md border border-white/12 bg-[#242b38] px-2.5 py-1.5 text-xs font-medium text-[#cbd5e1] transition-colors hover:text-white whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset View</span>
              </button>
            </div>
          )}

          {/* Room & Camera Preset Strip */}
          <nav
            aria-label="Room and architectural camera presets"
            className="sspire-scroll flex items-center gap-1 overflow-x-auto pb-0.5"
          >
            {CAMERA_PRESETS.map((preset) => {
              const isActive = activePreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handlePresetClick(preset.id)}
                  aria-pressed={isActive}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-[#242b38] text-[#ffad66]'
                      : 'text-[#cbd5e1] hover:bg-white/5 hover:text-white'
                  }`}
                >
                  {preset.shortLabel}
                </button>
              );
            })}
          </nav>
        </div>
      </div>
      )}

      {/* Architectural Program & Equipment Schedule Dialog */}
      <ScheduleModal
        open={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
        onSelectZone={(zoneId) => handleZoneFocus(zoneId)}
      />
    </main>
  );
}
