export type LightingMood = 'daylight' | 'overcast' | 'night';

export type PovMode = 'firstperson' | 'orbit';

export interface CameraPreset {
  id: string;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
  eyeLevel?: boolean;
}

export const ROOM_DIMENSIONS = {
  width: 3.16, // X: -1.58 (left/window/door wall) to +1.58 (right/desk/bunk wall)
  length: 5.56, // Z: -2.78 (back wall) to +2.78 (front wall)
  height: 2.75, // Y: 0 (cement floor) to 2.75 (ceiling panels)
  wallThickness: 0.16,
} as const;

export const EYE_HEIGHT = 1.58;

export const FIRST_PERSON_SPAWN = {
  position: [-0.95, EYE_HEIGHT, -0.45] as [number, number, number],
  target: [0.65, 1.32, 0.72] as [number, number, number],
};

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'overview',
    label: 'Overview',
    position: [-3.95, 3.25, 3.85],
    target: [0.1, 0.95, 0.05],
  },
  {
    id: 'facade',
    label: 'Exterior',
    position: [-5.35, 2.08, 2.65],
    target: [-1.42, 0.72, -0.55],
  },
  {
    id: 'topdown',
    label: 'Floor Plan',
    position: [0.0, 6.9, 0.05],
    target: [0.0, 0.0, 0.0],
  },
];
