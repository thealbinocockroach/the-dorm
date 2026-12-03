import { useEffect, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  DoorOpen,
  Eye,
  Footprints,
  Globe,
  Layers,
  Ruler,
  Square,
  Sun,
  Video,
  X,
} from 'lucide-react';
import {
  CAMERA_PRESETS,
  LightingMood,
  PovMode,
  ROOM_DIMENSIONS,
} from '../scene/roomData';

interface ControlOverlayProps {
  povMode: PovMode;
  onChangePovMode: (mode: PovMode) => void;
  activePresetId: string | null;
  onSelectPreset: (presetId: string) => void;
  cutawayWalls: boolean;
  onToggleCutaway: () => void;
  doorsOpen: boolean;
  onToggleDoors: () => void;
  lightingMood: LightingMood;
  onChangeLighting: (mood: LightingMood) => void;
  showMeasurements: boolean;
  onToggleMeasurements: () => void;
  isRecording: boolean;
  recordingSeconds: number;
  recordingError: string | null;
  onClearRecordingError: () => void;
  onToggleRecording: () => void;
}

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function ControlOverlay({
  povMode,
  onChangePovMode,
  activePresetId,
  onSelectPreset,
  cutawayWalls,
  onToggleCutaway,
  doorsOpen,
  onToggleDoors,
  lightingMood,
  onChangeLighting,
  showMeasurements,
  onToggleMeasurements,
  isRecording,
  recordingSeconds,
  recordingError,
  onClearRecordingError,
  onToggleRecording,
}: ControlOverlayProps) {
  const [dockCollapsed, setDockCollapsed] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-5">
      {/* Top-Left Minimal Spec Header */}
      <header className="flex flex-col items-start gap-2">
        <div className="pointer-events-auto rounded-lg bg-[#16181e]/92 border border-white/10 px-3.5 py-2.5 shadow-lg">
          <h1 className="text-sm sm:text-base font-semibold tracking-tight text-stone-100 whitespace-nowrap">
            Dormitory Room 3D
          </h1>
          <div className="mt-0.5 flex items-center gap-2 text-xs text-stone-400 font-mono-tabular whitespace-nowrap">
            <span>
              {ROOM_DIMENSIONS.length.toFixed(2)}m × {ROOM_DIMENSIONS.width.toFixed(2)}m ×{' '}
              {ROOM_DIMENSIONS.height.toFixed(2)}m
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-sans">
              {povMode === 'firstperson'
                ? 'Drag to look · WASD to walk · Click doors'
                : 'Drag to orbit · WASD to walk · Click doors'}
            </span>
          </div>
        </div>

        {recordingError && (
          <div className="pointer-events-auto flex items-center gap-2 rounded-lg bg-[#2a1719]/95 border border-red-400/35 px-3 py-1.5 text-xs text-red-200 shadow-lg">
            <span>{recordingError}</span>
            <button
              type="button"
              onClick={onClearRecordingError}
              aria-label="Dismiss recording error"
              className="p-0.5 rounded hover:bg-white/10 text-red-200"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </header>

      {/* Bottom Area: Collapsible Unified Bottom Control Dock */}
      <div className="flex flex-col items-center gap-3">
        <div className="pointer-events-auto flex flex-col items-center w-full max-w-[min(1120px,95vw)]">
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="flex items-center gap-1.5 px-3 py-1 rounded-t-lg bg-[#16181e]/94 border border-b-0 border-white/12 text-xs font-medium text-stone-300 hover:text-white transition-colors whitespace-nowrap"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Show Controls (H)</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span>Hide Controls (H)</span>
              </>
            )}
          </button>

          {!dockCollapsed && (
            <div className="w-full rounded-xl bg-[#16181e]/94 border border-white/12 px-3 py-2.5 shadow-2xl flex flex-wrap items-center justify-between gap-2.5">
              {/* Camera Views */}
              <div className="flex items-center gap-1 overflow-x-auto max-w-full">
                <span className="text-[11px] font-medium text-stone-400 pr-1.5 flex items-center gap-1 whitespace-nowrap shrink-0">
                  <Camera className="w-3.5 h-3.5" />
                  <span>View</span>
                </span>
                {CAMERA_PRESETS.map((preset) => {
                  const active = activePresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onSelectPreset(preset.id)}
                      className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#d99b4e] text-[#141518]'
                          : 'bg-white/5 text-stone-300 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <div className="h-5 w-px bg-white/10 hidden lg:block" />

              {/* POV Mode + Lighting + Doors + Video Recording */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {/* 1st Person vs Orbit Toggle */}
                <div className="flex items-center gap-0.5 bg-white/5 p-0.5 rounded-lg border border-white/8">
                  <button
                    type="button"
                    onClick={() => onChangePovMode('firstperson')}
                    className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      povMode === 'firstperson'
                        ? 'bg-[#d99b4e] text-[#141518]'
                        : 'text-stone-300 hover:text-white'
                    }`}
                  >
                    <Footprints className="w-3.5 h-3.5" />
                    <span>1st Person</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangePovMode('orbit')}
                    className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      povMode === 'orbit'
                        ? 'bg-stone-100 text-[#141518]'
                        : 'text-stone-300 hover:text-white'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>Orbit</span>
                  </button>
                </div>

                {/* Lighting Mood */}
                <div className="flex items-center gap-0.5 bg-white/5 p-0.5 rounded-lg border border-white/8">
                  <span className="px-1.5 text-stone-400" aria-hidden="true">
                    <Sun className="w-3.5 h-3.5" />
                  </span>
                  {(['daylight', 'overcast', 'night'] as LightingMood[]).map((mood) => (
                    <button
                      key={mood}
                      type="button"
                      onClick={() => onChangeLighting(mood)}
                      className={`px-2 py-1 rounded-md text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 ${
                        lightingMood === mood
                          ? 'bg-stone-100 text-[#141518]'
                          : 'text-stone-300 hover:text-white'
                      }`}
                    >
                      {mood === 'night' ? 'Night Bulb' : mood}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={onToggleCutaway}
                  disabled={povMode === 'firstperson'}
                  title={
                    povMode === 'firstperson'
                      ? 'Walls stay enclosed in 1st Person view'
                      : 'Toggle Dollhouse Cutaway'
                  }
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                    povMode === 'firstperson'
                      ? 'bg-white/5 border-white/8 text-stone-500 cursor-not-allowed opacity-60'
                      : cutawayWalls
                      ? 'bg-white/12 border-white/25 text-white'
                      : 'bg-white/5 border-white/10 text-stone-300 hover:text-white'
                  }`}
                >
                  {cutawayWalls && povMode === 'orbit' ? (
                    <Layers className="w-3.5 h-3.5" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {povMode === 'firstperson' ? 'Enclosed' : cutawayWalls ? 'Cutaway' : 'Enclosed'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onToggleDoors}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                    doorsOpen
                      ? 'bg-[#d99b4e]/20 border-[#d99b4e]/60 text-[#f2c382]'
                      : 'bg-white/5 border-white/10 text-stone-300 hover:text-white'
                  }`}
                >
                  <DoorOpen className="w-3.5 h-3.5" />
                  <span>{doorsOpen ? 'Close Doors' : 'Open Doors'}</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleMeasurements}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                    showMeasurements
                      ? 'bg-[#d99b4e]/20 border-[#d99b4e]/60 text-[#f2c382]'
                      : 'bg-white/5 border-white/10 text-stone-300 hover:text-white'
                  }`}
                >
                  <Ruler className="w-3.5 h-3.5" />
                  <span>Grid</span>
                </button>

                {/* Clean WebGL Video Recorder */}
                <button
                  type="button"
                  onClick={onToggleRecording}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 font-mono-tabular ${
                    isRecording
                      ? 'bg-[#7a1f24] border-red-400/70 text-red-100 hover:bg-[#8f262c]'
                      : 'bg-white/5 border-white/10 text-stone-200 hover:bg-white/12 hover:text-white'
                  }`}
                >
                  {isRecording ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-current" />
                      <span>Stop {formatDuration(recordingSeconds)}</span>
                    </>
                  ) : (
                    <>
                      <Video className="w-3.5 h-3.5" />
                      <span className="font-sans">Record Video</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
