import React, { useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  ChevronDown,
  ImagePlus,
  Italic,
  List,
  ListOrdered,
  Palette,
  Strikethrough,
  Underline,
} from 'lucide-react';
import {
  FONT_OPTIONS,
  FontFamilyId,
  TEXT_COLOR_PRESETS,
  TEXT_SIZE_OPTIONS,
} from '../types/vault';

interface EditorToolbarProps {
  currentFont: FontFamilyId;
  currentSize: number;
  onFontChange: (fontId: FontFamilyId) => void;
  onSizeChange: (size: number) => void;
  onColorChange: (color: string) => void;
  onExecCommand: (command: string, value?: string) => void;
  onPickImageFile: (file: File) => void;
}

export const EditorToolbar: React.FC<EditorToolbarProps> = ({
  currentFont,
  currentSize,
  onFontChange,
  onSizeChange,
  onColorChange,
  onExecCommand,
  onPickImageFile,
}) => {
  const [colorMenuOpen, setColorMenuOpen] = useState(false);
  const [activeColor, setActiveColor] = useState('#2563EB');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const preserveFocusMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
  };

  return (
    <div className="px-4 sm:px-6 py-2 border-b border-stone-200/80 dark:border-zinc-800/80 bg-[#FAF9F6]/95 dark:bg-[#0D0E11]/95 backdrop-blur-sm flex items-center gap-1.5 overflow-x-auto">
      {/* Font family selector */}
      <div className="relative shrink-0">
        <select
          value={currentFont}
          onChange={(e) => onFontChange(e.target.value as FontFamilyId)}
          aria-label="Шрифт текста"
          title="Шрифт (для выделения или всей заметки)"
          className="appearance-none pl-2.5 pr-7 py-1.5 text-xs font-medium rounded-lg bg-white dark:bg-[#16181E] border border-stone-200 dark:border-zinc-800 text-stone-800 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-blue-600/30 cursor-pointer"
        >
          {FONT_OPTIONS.map((font) => (
            <option
              key={font.id}
              value={font.id}
              style={{ fontFamily: font.cssFamily }}
              className="bg-white dark:bg-[#16181E]"
            >
              {font.label}
            </option>
          ))}
        </select>
        <ChevronDown className="w-3.5 h-3.5 text-stone-400 pointer-events-none absolute right-2 top-1/2 -translate-y-1/2" />
      </div>

      {/* Text size selector */}
      <div className="relative shrink-0">
        <select
          value={currentSize}
          onChange={(e) => onSizeChange(Number(e.target.value))}
          aria-label="Размер текста"
          title="Размер текста в пикселях"
          className="appearance-none pl-2.5 pr-6 py-1.5 text-xs font-medium tabular-nums rounded-lg bg-white dark:bg-[#16181E] border border-stone-200 dark:border-zinc-800 text-stone-800 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-blue-600/30 cursor-pointer"
        >
          {TEXT_SIZE_OPTIONS.map((size) => (
            <option key={size} value={size} className="bg-white dark:bg-[#16181E]">
              {size} px
            </option>
          ))}
        </select>
        <ChevronDown className="w-3.5 h-3.5 text-stone-400 pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2" />
      </div>

      {/* Color picker popover */}
      <div className="relative shrink-0">
        <button
          type="button"
          onMouseDown={preserveFocusMouseDown}
          onClick={() => setColorMenuOpen((prev) => !prev)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#16181E] border border-stone-200 dark:border-zinc-800 text-xs font-medium text-stone-700 dark:text-zinc-200 hover:bg-stone-50 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap"
          title="Цвет текста"
        >
          <Palette className="w-3.5 h-3.5" />
          <span
            className="w-2.5 h-2.5 rounded-full border border-stone-300 dark:border-zinc-600"
            style={{ backgroundColor: activeColor === 'inherit' ? '#71717A' : activeColor }}
          />
        </button>

        {colorMenuOpen && (
          <div
            className="fixed sm:absolute left-4 sm:left-0 mt-1.5 z-40 w-56 p-3 rounded-xl bg-white dark:bg-[#181A20] border border-stone-200 dark:border-zinc-800 shadow-lg space-y-2.5"
            onMouseLeave={() => setColorMenuOpen(false)}
          >
            <div className="text-[11px] font-semibold text-stone-500 dark:text-zinc-400">
              Цвет выделенного текста
            </div>
            <div className="grid grid-cols-5 gap-2">
              {TEXT_COLOR_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  onMouseDown={preserveFocusMouseDown}
                  onClick={() => {
                    setActiveColor(preset.value);
                    onColorChange(preset.value);
                    setColorMenuOpen(false);
                  }}
                  title={preset.label}
                  className="w-7 h-7 rounded-full border border-stone-300 dark:border-zinc-600 flex items-center justify-center hover:scale-105 transition-transform"
                  style={{
                    backgroundColor:
                      preset.value === 'inherit' ? 'transparent' : preset.value,
                  }}
                >
                  {preset.value === 'inherit' && (
                    <span className="text-[10px] font-semibold text-stone-500">
                      А
                    </span>
                  )}
                </button>
              ))}
              <label
                title="Свой цвет"
                className="w-7 h-7 rounded-full border border-dashed border-stone-400 dark:border-zinc-500 flex items-center justify-center cursor-pointer text-[10px] font-bold text-stone-500 hover:border-blue-500"
              >
                +
                <input
                  type="color"
                  className="sr-only"
                  onChange={(e) => {
                    setActiveColor(e.target.value);
                    onColorChange(e.target.value);
                  }}
                />
              </label>
            </div>
          </div>
        )}
      </div>

      <div className="w-px h-5 bg-stone-200 dark:bg-zinc-800 mx-1 shrink-0" />

      {/* Headings */}
      <div className="flex items-center gap-0.5 shrink-0">
        <button
          type="button"
          onMouseDown={preserveFocusMouseDown}
          onClick={() => onExecCommand('formatBlock', 'h1')}
          className="px-2 py-1.5 rounded-md text-xs font-semibold text-stone-600 dark:text-zinc-300 hover:bg-stone-200/70 dark:hover:bg-zinc-800 transition-colors"
          title="Крупный заголовок"
        >
          H1
        </button>
        <button
          type="button"
          onMouseDown={preserveFocusMouseDown}
          onClick={() => onExecCommand('formatBlock', 'h2')}
          className="px-2 py-1.5 rounded-md text-xs font-semibold text-stone-600 dark:text-zinc-300 hover:bg-stone-200/70 dark:hover:bg-zinc-800 transition-colors"
          title="Подзаголовок"
        >
          H2
        </button>
        <button
          type="button"
          onMouseDown={preserveFocusMouseDown}
          onClick={() => onExecCommand('formatBlock', 'p')}
          className="px-2 py-1.5 rounded-md text-xs font-medium text-stone-500 dark:text-zinc-400 hover:bg-stone-200/70 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap"
          title="Обычный абзац"
        >
          Текст
        </button>
      </div>

      <div className="w-px h-5 bg-stone-200 dark:bg-zinc-800 mx-1 shrink-0" />

      {/* Inline styles */}
      <div className="flex items-center gap-0.5 shrink-0">
        <button
          type="button"
          onMouseDown={preserveFocusMouseDown}
          onClick={() => onExecCommand('bold')}
          className="p-1.5 rounded-md text-stone-600 dark:text-zinc-300 hover:bg-stone-200/70 dark:hover:bg-zinc-800 transition-colors"
          title="Жирный (Ctrl+B)"
          aria-label="Жирный"
        >
          <Bold className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onMouseDown={preserveFocusMouseDown}
          onClick={() => onExecCommand('italic')}
          className="p-1.5 rounded-md text-stone-600 dark:text-zinc-300 hover:bg-stone-200/70 dark:hover:bg-zinc-800 transition-colors"
          title="Курсив (Ctrl+I)"
          aria-label="Курсив"
        >
          <Italic className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onMouseDown={preserveFocusMouseDown}
          onClick={() => onExecCommand('underline')}
          className="p-1.5 rounded-md text-stone-600 dark:text-zinc-300 hover:bg-stone-200/70 dark:hover:bg-zinc-800 transition-colors"
          title="Подчёркнутый (Ctrl+U)"
          aria-label="Подчёркнутый"
        >
          <Underline className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onMouseDown={preserveFocusMouseDown}
          onClick={() => onExecCommand('strikeThrough')}
          className="p-1.5 rounded-md text-stone-600 dark:text-zinc-300 hover:bg-stone-200/70 dark:hover:bg-zinc-800 transition-colors"
          title="Зачёркнутый"
          aria-label="Зачёркнутый"
        >
          <Strikethrough className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="w-px h-5 bg-stone-200 dark:bg-zinc-800 mx-1 shrink-0" />

      {/* Lists & alignment */}
      <div className="flex items-center gap-0.5 shrink-0">
        <button
          type="button"
          onMouseDown={preserveFocusMouseDown}
          onClick={() => onExecCommand('insertUnorderedList')}
          className="p-1.5 rounded-md text-stone-600 dark:text-zinc-300 hover:bg-stone-200/70 dark:hover:bg-zinc-800 transition-colors"
          title="Маркированный список"
          aria-label="Маркированный список"
        >
          <List className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onMouseDown={preserveFocusMouseDown}
          onClick={() => onExecCommand('insertOrderedList')}
          className="p-1.5 rounded-md text-stone-600 dark:text-zinc-300 hover:bg-stone-200/70 dark:hover:bg-zinc-800 transition-colors"
          title="Нумерованный список"
          aria-label="Нумерованный список"
        >
          <ListOrdered className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onMouseDown={preserveFocusMouseDown}
          onClick={() => onExecCommand('justifyLeft')}
          className="p-1.5 rounded-md text-stone-600 dark:text-zinc-300 hover:bg-stone-200/70 dark:hover:bg-zinc-800 transition-colors"
          title="По левому краю"
          aria-label="По левому краю"
        >
          <AlignLeft className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onMouseDown={preserveFocusMouseDown}
          onClick={() => onExecCommand('justifyCenter')}
          className="p-1.5 rounded-md text-stone-600 dark:text-zinc-300 hover:bg-stone-200/70 dark:hover:bg-zinc-800 transition-colors"
          title="По центру"
          aria-label="По центру"
        >
          <AlignCenter className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onMouseDown={preserveFocusMouseDown}
          onClick={() => onExecCommand('justifyRight')}
          className="p-1.5 rounded-md text-stone-600 dark:text-zinc-300 hover:bg-stone-200/70 dark:hover:bg-zinc-800 transition-colors"
          title="По правому краю"
          aria-label="По правому краю"
        >
          <AlignRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex-1 min-w-2" />

      {/* Smart photo insertion */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onPickImageFile(file);
          e.target.value = '';
        }}
      />
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-stone-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-stone-800 dark:hover:bg-zinc-200 transition-colors whitespace-nowrap shrink-0"
      >
        <ImagePlus className="w-3.5 h-3.5" />
        <span>Добавить фото</span>
      </button>
    </div>
  );
};
