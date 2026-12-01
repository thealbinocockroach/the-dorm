export type LightingMood = 'daylight' | 'overcast' | 'night';

export interface CameraPreset {
  id: string;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

export interface RoomHotspot {
  id: string;
  title: string;
  subtitle: string;
  dimensions: string;
  description: string;
  anchor: [number, number, number];
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  photoPath: string;
}

export const ROOM_DIMENSIONS = {
  width: 3.16, // X: -1.58 (left/window/door wall) to +1.58 (right/desk/bunk wall)
  length: 5.56, // Z: -2.78 (back wall) to +2.78 (front wall)
  height: 2.75, // Y: 0 (cement floor) to 2.75 (ceiling panels)
  wallThickness: 0.16,
} as const;

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'overview',
    label: 'Overview',
    position: [-3.95, 3.25, 3.85],
    target: [0.1, 0.95, 0.05],
  },
  {
    id: 'door',
    label: 'Entry Door',
    position: [-1.1, 1.55, -0.75],
    target: [0.65, 1.1, 1.35],
  },
  {
    id: 'desk1',
    label: 'Study Desk',
    position: [-0.25, 1.48, 0.72],
    target: [1.32, 0.95, 0.78],
  },
  {
    id: 'window',
    label: 'Window',
    position: [0.95, 1.48, 0.78],
    target: [-1.35, 1.32, 1.52],
  },
  {
    id: 'bunks',
    label: 'Bunk Beds',
    position: [-1.15, 1.65, 0.45],
    target: [0.95, 1.0, -1.6],
  },
  {
    id: 'topdown',
    label: 'Floor Plan',
    position: [0.0, 6.9, 0.05],
    target: [0.0, 0.0, 0.0],
  },
];

export const ROOM_HOTSPOTS: RoomHotspot[] = [
  {
    id: 'bunk1',
    title: 'Front Bunk Bed',
    subtitle: 'Double-tier steel frame',
    dimensions: '1.94 × 0.94 × 1.68 m',
    description:
      'Dark steel bunk against the front wall with Ethio Foam floral mattresses, pink floral lower sheet, turquoise blanket, yellow upper pillow, and a wall-plugged phone charger.',
    anchor: [0.62, 1.45, 2.26],
    cameraPos: [-0.55, 1.72, 0.65],
    cameraTarget: [0.62, 1.05, 2.25],
    photoPath: '/assets/aistudio/16867_12446f4e.jpg',
  },
  {
    id: 'bunk2',
    title: 'Back Corner Bunk',
    subtitle: 'Rear sleeping bay',
    dimensions: '1.94 × 0.94 × 1.68 m',
    description:
      'Rear steel bunk bed along the right wall with cream-and-burgundy damask mattresses, twin patterned pillows, a water bottle, and a wooden rod taped to the front upright.',
    anchor: [1.1, 1.45, -1.78],
    cameraPos: [-0.85, 1.55, -0.75],
    cameraTarget: [1.08, 1.05, -1.78],
    photoPath: '/assets/aistudio/16872_bd0db2cb.jpg',
  },
  {
    id: 'locker1',
    title: 'Teal Steel Locker',
    subtitle: 'Right-wall double cabinet',
    dimensions: '0.88 × 0.50 × 1.82 m',
    description:
      'Tall emerald-teal painted steel wardrobe standing between the main study desk and rear bunk, topped with a dusty steel lid and small rolled paper.',
    anchor: [1.28, 1.62, -0.25],
    cameraPos: [-0.75, 1.5, 0.85],
    cameraTarget: [1.28, 1.15, -0.25],
    photoPath: '/assets/aistudio/16883_c7fe3a4b.jpg',
  },
  {
    id: 'desk1',
    title: 'Main Study Desk',
    subtitle: 'Laptop, books & twin chairs',
    dimensions: '1.12 × 0.66 × 0.75 m',
    description:
      'Honey-laminate table holding a red cloth, sticker-covered white laptop, paperback stack with pens, two mismatched study chairs, and pencil sketches on the plaster wall above.',
    anchor: [1.15, 0.92, 0.8],
    cameraPos: [-0.35, 1.52, 0.78],
    cameraTarget: [1.22, 0.92, 0.8],
    photoPath: '/assets/aistudio/16861_53cc210b.jpg',
  },
  {
    id: 'window',
    title: 'Casement Window',
    subtitle: '4-pane frosted steel frame',
    dimensions: '1.26 × 1.36 m opening',
    description:
      'Recessed four-pane steel window with textured frosted glass lower lights and an outward-tilted top awning sash admitting bright daylight over the west desk.',
    anchor: [-1.48, 1.58, 1.52],
    cameraPos: [0.85, 1.5, 0.95],
    cameraTarget: [-1.45, 1.45, 1.52],
    photoPath: '/assets/aistudio/16843_5ab588fc.jpg',
  },
  {
    id: 'desk2',
    title: 'Window Desk & Pack',
    subtitle: 'West-wall study station',
    dimensions: '1.08 × 0.64 × 0.75 m',
    description:
      'Matching honey-ochre desk tucked beneath the window sill carrying a light-blue canvas backpack with yellow lining and a dark ink stain along the wall edge.',
    anchor: [-1.22, 0.88, 0.98],
    cameraPos: [0.65, 1.48, 0.52],
    cameraTarget: [-1.22, 0.82, 0.98],
    photoPath: '/assets/aistudio/16869_688c3ae2.jpg',
  },
  {
    id: 'door',
    title: 'Ribbed Steel Door',
    subtitle: 'Entry with louvered transom',
    dimensions: '0.90 × 2.05 m + 0.56 m transom',
    description:
      'Dark charcoal ribbed steel door framed beside the structural column, crowned by golden-yellow ventilation louvers and bright corridor light seeping beneath the threshold.',
    anchor: [-1.48, 1.25, -0.82],
    cameraPos: [0.75, 1.42, -0.78],
    cameraTarget: [-1.45, 1.25, -0.82],
    photoPath: '/assets/aistudio/16906_967c5670.jpg',
  },
  {
    id: 'clothesline',
    title: 'Clothesline & Light',
    subtitle: 'Diagonal cord & DIY diffuser',
    dimensions: '3.25 m span @ 1.62 m high',
    description:
      'Twisted yellow-and-black cord strung diagonally across the center of the room with a white shirt draped over it beneath the paper-shaded ceiling fluorescent batten.',
    anchor: [-0.15, 1.72, 0.05],
    cameraPos: [0.95, 1.68, 1.55],
    cameraTarget: [-0.25, 1.55, -0.25],
    photoPath: '/assets/aistudio/16841_3cd2d4f5.jpg',
  },
];

export const REFERENCE_GALLERY = [
  { title: 'Wide View Toward Back Wall', path: '/assets/aistudio/16841_3cd2d4f5.jpg' },
  { title: 'Teal Locker & Bunk #1', path: '/assets/aistudio/16883_c7fe3a4b.jpg' },
  { title: 'Desk #1 & Wall Sketches', path: '/assets/aistudio/16861_53cc210b.jpg' },
  { title: 'Wall Drawings Close-Up', path: '/assets/aistudio/16888_b08e4600.jpg' },
  { title: 'Window & Locker #2', path: '/assets/aistudio/16843_5ab588fc.jpg' },
  { title: 'Window & Backpack Desk', path: '/assets/aistudio/16840_e12d7102.jpg' },
  { title: 'Top Bunk Overhead View', path: '/assets/aistudio/16851_653de3cc.jpg' },
  { title: 'Lower Bunk Pink Sheet', path: '/assets/aistudio/16867_12446f4e.jpg' },
  { title: 'Back Bunk #2 & Code', path: '/assets/aistudio/16872_bd0db2cb.jpg' },
  { title: 'Back Chairs & Socket', path: '/assets/aistudio/16882_166ae321.jpg' },
  { title: 'Steel Entry Door', path: '/assets/aistudio/16906_967c5670.jpg' },
  { title: 'Ceiling Fixture & Paper', path: '/assets/aistudio/16913_0c74a18e.jpg' },
];
