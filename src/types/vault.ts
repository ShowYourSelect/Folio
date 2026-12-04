export type ImageLayoutMode =
  | 'left'
  | 'right'
  | 'center-surround'
  | 'center-block'
  | 'full';

export type ImageFrameStyle = 'clean' | 'rounded' | 'editorial';

export type FontFamilyId =
  | 'manrope'
  | 'source-serif'
  | 'lora'
  | 'cormorant'
  | 'playfair'
  | 'jetbrains';

export interface FontOption {
  id: FontFamilyId;
  label: string;
  cssFamily: string;
  category: string;
}

export const FONT_OPTIONS: FontOption[] = [
  {
    id: 'manrope',
    label: 'Manrope',
    cssFamily: "'Manrope', sans-serif",
    category: 'Гротеск',
  },
  {
    id: 'source-serif',
    label: 'Source Serif 4',
    cssFamily: "'Source Serif 4', Georgia, serif",
    category: 'Книжный',
  },
  {
    id: 'lora',
    label: 'Lora',
    cssFamily: "'Lora', Georgia, serif",
    category: 'Литературный',
  },
  {
    id: 'cormorant',
    label: 'Cormorant Garamond',
    cssFamily: "'Cormorant Garamond', Georgia, serif",
    category: 'Редакционный',
  },
  {
    id: 'playfair',
    label: 'Playfair Display',
    cssFamily: "'Playfair Display', Georgia, serif",
    category: 'Журнальный',
  },
  {
    id: 'jetbrains',
    label: 'JetBrains Mono',
    cssFamily: "'JetBrains Mono', monospace",
    category: 'Моно',
  },
];

export const TEXT_SIZE_OPTIONS = [13, 14, 16, 18, 20, 24, 30, 36];

export const TEXT_COLOR_PRESETS = [
  { label: 'По умолчанию', value: 'inherit' },
  { label: 'Графит', value: '#18181B' },
  { label: 'Серый камень', value: '#52525B' },
  { label: 'Кобальт', value: '#2563EB' },
  { label: 'Изумруд', value: '#059669' },
  { label: 'Охра', value: '#D97706' },
  { label: 'Киноварь', value: '#DC2626' },
  { label: 'Слива', value: '#7C3AED' },
  { label: 'Слоновая кость', value: '#F4F4F0' },
];

export interface TextSection {
  id: string;
  type: 'text';
  html: string;
}

export interface CenterSurroundSection {
  id: string;
  type: 'center-surround';
  imageSrc: string;
  imageWidth: number;
  frameStyle: ImageFrameStyle;
  caption: string;
  leftHtml: string;
  rightHtml: string;
}

export type NoteSection = TextSection | CenterSurroundSection;

export interface Folder {
  id: string;
  name: string;
  accentColor: string;
  createdAt: number;
}

export interface Note {
  id: string;
  folderId: string | null;
  title: string;
  sections: NoteSection[];
  defaultFont: FontFamilyId;
  defaultSize: number;
  isFavorite: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface VaultData {
  folders: Folder[];
  notes: Note[];
  version: number;
}

export interface EncryptedEnvelope {
  version: 1;
  kdf: 'PBKDF2-SHA256';
  iterations: number;
  cipher: 'AES-256-GCM';
  salt: string;
  iv: string;
  ciphertext: string;
  updatedAt: number;
}

export type SmartFilter = 'all' | 'favorites' | 'uncategorized';

export type SortMode = 'updated-desc' | 'created-desc' | 'title-asc' | 'favorites-first';

export interface ActiveImageSelection {
  sectionId: string;
  kind: 'inline' | 'center-surround';
  figureId?: string;
  src: string;
  layout: ImageLayoutMode;
  widthPercent: number;
  frameStyle: ImageFrameStyle;
  caption: string;
}
