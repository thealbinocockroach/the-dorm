/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useState } from 'react';
import { ControlOverlay } from './components/ControlOverlay';
import { RoomViewport } from './components/RoomViewport';
import { LightingMood } from './scene/roomData';

export default function App() {
  const [activePreset, setActivePreset] = useState<{ id: string; nonce: number } | null>({
    id: 'overview',
    nonce: 0,
  });
  const [selectedHotspotId, setSelectedHotspotId] = useState<string | null>(null);
  const [cutawayWalls, setCutawayWalls] = useState(true);
  const [lightingMood, setLightingMood] = useState<LightingMood>('daylight');
  const [showMeasurements, setShowMeasurements] = useState(false);
  const [showHotspots, setShowHotspots] = useState(true);

  const handleSelectPreset = useCallback((id: string) => {
    setSelectedHotspotId(null);
    setActivePreset((prev) => ({ id, nonce: (prev?.nonce ?? 0) + 1 }));
  }, []);

  const handleUserOrbitStart = useCallback(() => {
    setActivePreset(null);
  }, []);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#111317]">
      <RoomViewport
        activePreset={activePreset}
        selectedHotspotId={selectedHotspotId}
        onSelectHotspot={setSelectedHotspotId}
        cutawayWalls={cutawayWalls}
        lightingMood={lightingMood}
        showMeasurements={showMeasurements}
        showHotspots={showHotspots}
        onUserOrbitStart={handleUserOrbitStart}
      />
      <ControlOverlay
        activePresetId={activePreset?.id ?? null}
        onSelectPreset={handleSelectPreset}
        selectedHotspotId={selectedHotspotId}
        onSelectHotspot={setSelectedHotspotId}
        cutawayWalls={cutawayWalls}
        onToggleCutaway={() => setCutawayWalls((v) => !v)}
        lightingMood={lightingMood}
        onChangeLighting={setLightingMood}
        showMeasurements={showMeasurements}
        onToggleMeasurements={() => setShowMeasurements((v) => !v)}
        showHotspots={showHotspots}
        onToggleHotspots={() => setShowHotspots((v) => !v)}
      />
    </main>
  );
}
