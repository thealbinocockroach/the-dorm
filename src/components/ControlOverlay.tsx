import { useEffect, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Eye,
  Images,
  Layers,
  MapPin,
  Ruler,
  Sun,
  X,
} from 'lucide-react';
import {
  CAMERA_PRESETS,
  LightingMood,
  REFERENCE_GALLERY,
  ROOM_DIMENSIONS,
  ROOM_HOTSPOTS,
} from '../scene/roomData';

interface ControlOverlayProps {
  activePresetId: string | null;
  onSelectPreset: (presetId: string) => void;
  selectedHotspotId: string | null;
  onSelectHotspot: (hotspotId: string | null) => void;
  cutawayWalls: boolean;
  onToggleCutaway: () => void;
  lightingMood: LightingMood;
  onChangeLighting: (mood: LightingMood) => void;
  showMeasurements: boolean;
  onToggleMeasurements: () => void;
  showHotspots: boolean;
  onToggleHotspots: () => void;
}

export function ControlOverlay({
  activePresetId,
  onSelectPreset,
  selectedHotspotId,
  onSelectHotspot,
  cutawayWalls,
  onToggleCutaway,
  lightingMood,
  onChangeLighting,
  showMeasurements,
  onToggleMeasurements,
  showHotspots,
  onToggleHotspots,
}: ControlOverlayProps) {
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);

  const selectedHotspot = selectedHotspotId
    ? ROOM_HOTSPOTS.find((h) => h.id === selectedHotspotId) ?? null
    : null;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (galleryOpen) setGalleryOpen(false);
        else if (selectedHotspotId) onSelectHotspot(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [galleryOpen, selectedHotspotId, onSelectHotspot]);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-5">
      {/* Top-Left Minimal Spec Header */}
      <header className="flex items-start justify-between gap-4">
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
            <span className="font-sans">Drag to orbit · WASD to walk</span>
          </div>
        </div>
      </header>

      {/* Bottom Area: Optional Inspector / Gallery + Collapsible Bottom Dock */}
      <div className="flex flex-col items-center gap-3">
        {/* Selected Hotspot Architectural Note Card (only shown on click) */}
        {selectedHotspot && !galleryOpen && (
          <aside className="pointer-events-auto w-full max-w-xl rounded-xl bg-[#16181e]/96 border border-white/12 p-3.5 shadow-2xl flex items-start gap-3.5">
            <img
              src={selectedHotspot.photoPath}
              alt={selectedHotspot.title}
              referrerPolicy="no-referrer"
              className="w-24 h-20 object-cover rounded-lg border border-white/10 shrink-0 bg-stone-800"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-stone-100 leading-snug">
                    {selectedHotspot.title}
                  </h2>
                  <p className="text-xs text-stone-400 font-mono-tabular mt-0.5">
                    {selectedHotspot.subtitle} · {selectedHotspot.dimensions}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectHotspot(null)}
                  aria-label="Close detail"
                  className="p-1.5 rounded-md text-stone-400 hover:text-stone-100 hover:bg-white/10 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="mt-1.5 text-xs text-stone-300 leading-relaxed">
                {selectedHotspot.description}
              </p>
            </div>
          </aside>
        )}

        {/* Reference Photos Modal Strip (opened on user request) */}
        {galleryOpen && (
          <section className="pointer-events-auto w-full max-w-3xl rounded-xl bg-[#16181e]/96 border border-white/12 p-4 shadow-2xl">
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-white/10">
              <div>
                <h2 className="text-sm font-semibold text-stone-100">
                  Source Reference Photographs
                </h2>
                <p className="text-xs text-stone-400">
                  {REFERENCE_GALLERY[activePhotoIdx].title} · Photo {activePhotoIdx + 1} of{' '}
                  {REFERENCE_GALLERY.length}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGalleryOpen(false)}
                className="px-2.5 py-1.5 rounded-md text-xs font-medium text-stone-300 hover:text-white hover:bg-white/10 transition-colors flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" />
                <span>Close</span>
              </button>
            </div>
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-[1fr_220px] gap-3 items-stretch">
              <div className="rounded-lg overflow-hidden bg-black/50 border border-white/10 flex items-center justify-center max-h-60">
                <img
                  src={REFERENCE_GALLERY[activePhotoIdx].path}
                  alt={REFERENCE_GALLERY[activePhotoIdx].title}
                  referrerPolicy="no-referrer"
                  className="w-full h-60 object-contain"
                />
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-2 gap-1.5 max-h-60 overflow-y-auto pr-1">
                {REFERENCE_GALLERY.map((item, idx) => (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => setActivePhotoIdx(idx)}
                    className={`rounded-md overflow-hidden border text-left transition-colors ${
                      idx === activePhotoIdx
                        ? 'border-[#d99b4e] ring-1 ring-[#d99b4e]'
                        : 'border-white/10 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={item.path}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-14 object-cover bg-stone-800"
                    />
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Collapsible Unified Bottom Control Dock */}
        <div className="pointer-events-auto flex flex-col items-center w-full max-w-[min(940px,94vw)]">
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

              {/* Lighting Mood + Scene Modes */}
              <div className="flex items-center gap-1.5 flex-wrap">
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
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                    cutawayWalls
                      ? 'bg-white/12 border-white/25 text-white'
                      : 'bg-white/5 border-white/10 text-stone-300 hover:text-white'
                  }`}
                >
                  {cutawayWalls ? <Layers className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{cutawayWalls ? 'Cutaway' : 'Enclosed'}</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleHotspots}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                    showHotspots
                      ? 'bg-[#d99b4e]/20 border-[#d99b4e]/60 text-[#f2c382]'
                      : 'bg-white/5 border-white/10 text-stone-300 hover:text-white'
                  }`}
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Pins</span>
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

                <button
                  type="button"
                  onClick={() => setGalleryOpen((prev) => !prev)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                    galleryOpen
                      ? 'bg-stone-100 border-stone-100 text-[#141518]'
                      : 'bg-white/5 border-white/10 text-stone-300 hover:text-white'
                  }`}
                >
                  <Images className="w-3.5 h-3.5" />
                  <span>Photos</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
