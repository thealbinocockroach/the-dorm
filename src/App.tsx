/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useState } from 'react';
import { ControlOverlay } from './components/ControlOverlay';
import { RoomViewport } from './components/RoomViewport';
import { CAMERA_PRESETS, LightingMood, PovMode } from './scene/roomData';

export default function App() {
  const [povMode, setPovMode] = useState<PovMode>('firstperson');
  const [activePreset, setActivePreset] = useState<{ id: string; nonce: number } | null>({
    id: 'door',
    nonce: 0,
  });
  const [cutawayWalls, setCutawayWalls] = useState(true);
  const [lightingMood, setLightingMood] = useState<LightingMood>('daylight');
  const [showMeasurements, setShowMeasurements] = useState(false);
  const [doorsOpen, setDoorsOpen] = useState(false);
  const [doorsCommand, setDoorsCommand] = useState<{ open: boolean; nonce: number }>({
    open: false,
    nonce: 0,
  });

  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordingError, setRecordingError] = useState<string | null>(null);
  const [recordingCommand, setRecordingCommand] = useState<{
    action: 'start' | 'stop';
    nonce: number;
  }>({ action: 'stop', nonce: 0 });

  const handleSelectPreset = useCallback((id: string) => {
    const preset = CAMERA_PRESETS.find((p) => p.id === id);
    if (preset) {
      setPovMode(preset.eyeLevel ? 'firstperson' : 'orbit');
    }
    setActivePreset((prev) => ({ id, nonce: (prev?.nonce ?? 0) + 1 }));
  }, []);

  const handleChangePovMode = useCallback((mode: PovMode) => {
    setPovMode(mode);
    setActivePreset(null);
  }, []);

  const handleUserCameraInput = useCallback(() => {
    setActivePreset(null);
  }, []);

  const handleToggleDoors = useCallback(() => {
    setDoorsOpen((prevOpen) => {
      const next = !prevOpen;
      setDoorsCommand((cmd) => ({ open: next, nonce: cmd.nonce + 1 }));
      return next;
    });
  }, []);

  const handleToggleRecording = useCallback(() => {
    setRecordingError(null);
    setRecordingCommand((prev) => ({
      action: isRecording ? 'stop' : 'start',
      nonce: prev.nonce + 1,
    }));
  }, [isRecording]);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#111317]">
      <RoomViewport
        povMode={povMode}
        activePreset={activePreset}
        cutawayWalls={cutawayWalls}
        lightingMood={lightingMood}
        showMeasurements={showMeasurements}
        doorsCommand={doorsCommand}
        onDoorsStateChange={setDoorsOpen}
        onUserCameraInput={handleUserCameraInput}
        recordingCommand={recordingCommand}
        onRecordingStateChange={setIsRecording}
        onRecordingSecondsChange={setRecordingSeconds}
        onRecordingError={setRecordingError}
      />
      <ControlOverlay
        povMode={povMode}
        onChangePovMode={handleChangePovMode}
        activePresetId={activePreset?.id ?? null}
        onSelectPreset={handleSelectPreset}
        cutawayWalls={cutawayWalls}
        onToggleCutaway={() => setCutawayWalls((v) => !v)}
        doorsOpen={doorsOpen}
        onToggleDoors={handleToggleDoors}
        lightingMood={lightingMood}
        onChangeLighting={setLightingMood}
        showMeasurements={showMeasurements}
        onToggleMeasurements={() => setShowMeasurements((v) => !v)}
        isRecording={isRecording}
        recordingSeconds={recordingSeconds}
        recordingError={recordingError}
        onClearRecordingError={() => setRecordingError(null)}
        onToggleRecording={handleToggleRecording}
      />
    </main>
  );
}
