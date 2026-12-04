import React, { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { ImageFrameStyle, ImageLayoutMode } from '../types/vault';

export interface SmartImageConfig {
  layout: ImageLayoutMode;
  widthPercent: number;
  frameStyle: ImageFrameStyle;
  caption: string;
}

interface SmartImageModalProps {
  open: boolean;
  imageSrc: string;
  initialConfig?: Partial<SmartImageConfig>;
  onConfirm: (config: SmartImageConfig) => void;
  onCancel: () => void;
}

const LAYOUT_OPTIONS: Array<{
  id: ImageLayoutMode;
  label: string;
  hint: string;
  defaultWidth: number;
}> = [
  {
    id: 'left',
    label: 'Слева',
    hint: 'Текст обтекает справа',
    defaultWidth: 42,
  },
  {
    id: 'center-surround',
    label: 'В центре (вокруг текст)',
    hint: 'Текст слева и справа от фото',
    defaultWidth: 34,
  },
  {
    id: 'right',
    label: 'Справа',
    hint: 'Текст обтекает слева',
    defaultWidth: 42,
  },
  {
    id: 'center-block',
    label: 'По центру (блоком)',
    hint: 'Отдельно между абзацами',
    defaultWidth: 65,
  },
  {
    id: 'full',
    label: 'На всю ширину',
    hint: 'Широкий журнальный кадр',
    defaultWidth: 100,
  },
];

const LayoutMiniIcon: React.FC<{ mode: ImageLayoutMode; active: boolean }> = ({
  mode,
  active,
}) => {
  const accent = active ? '#2563EB' : 'currentColor';
  const line = active ? 'rgba(37, 99, 235, 0.35)' : 'rgba(120, 120, 115, 0.35)';

  if (mode === 'left') {
    return (
      <svg viewBox="0 0 48 32" className="w-11 h-7 shrink-0">
        <rect x="2" y="3" width="18" height="16" rx="2" fill={accent} />
        <rect x="24" y="4" width="22" height="3" rx="1.5" fill={line} />
        <rect x="24" y="10" width="20" height="3" rx="1.5" fill={line} />
        <rect x="24" y="16" width="22" height="3" rx="1.5" fill={line} />
        <rect x="2" y="23" width="44" height="3" rx="1.5" fill={line} />
      </svg>
    );
  }
  if (mode === 'right') {
    return (
      <svg viewBox="0 0 48 32" className="w-11 h-7 shrink-0">
        <rect x="28" y="3" width="18" height="16" rx="2" fill={accent} />
        <rect x="2" y="4" width="22" height="3" rx="1.5" fill={line} />
        <rect x="2" y="10" width="20" height="3" rx="1.5" fill={line} />
        <rect x="2" y="16" width="22" height="3" rx="1.5" fill={line} />
        <rect x="2" y="23" width="44" height="3" rx="1.5" fill={line} />
      </svg>
    );
  }
  if (mode === 'center-surround') {
    return (
      <svg viewBox="0 0 48 32" className="w-11 h-7 shrink-0">
        <rect x="16" y="4" width="16" height="18" rx="2" fill={accent} />
        <rect x="2" y="5" width="11" height="3" rx="1.5" fill={line} />
        <rect x="2" y="11" width="11" height="3" rx="1.5" fill={line} />
        <rect x="2" y="17" width="11" height="3" rx="1.5" fill={line} />
        <rect x="35" y="5" width="11" height="3" rx="1.5" fill={line} />
        <rect x="35" y="11" width="11" height="3" rx="1.5" fill={line} />
        <rect x="35" y="17" width="11" height="3" rx="1.5" fill={line} />
        <rect x="2" y="25" width="44" height="3" rx="1.5" fill={line} />
      </svg>
    );
  }
  if (mode === 'center-block') {
    return (
      <svg viewBox="0 0 48 32" className="w-11 h-7 shrink-0">
        <rect x="11" y="7" width="26" height="15" rx="2" fill={accent} />
        <rect x="2" y="2" width="44" height="2.5" rx="1.2" fill={line} />
        <rect x="2" y="26" width="44" height="2.5" rx="1.2" fill={line} />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 48 32" className="w-11 h-7 shrink-0">
      <rect x="2" y="7" width="44" height="15" rx="2" fill={accent} />
      <rect x="2" y="2" width="38" height="2.5" rx="1.2" fill={line} />
      <rect x="2" y="26" width="44" height="2.5" rx="1.2" fill={line} />
    </svg>
  );
};

export const SmartImageModal: React.FC<SmartImageModalProps> = ({
  open,
  imageSrc,
  initialConfig,
  onConfirm,
  onCancel,
}) => {
  const [layout, setLayout] = useState<ImageLayoutMode>(
    initialConfig?.layout ?? 'left'
  );
  const [widthPercent, setWidthPercent] = useState<number>(
    initialConfig?.widthPercent ?? 42
  );
  const [frameStyle, setFrameStyle] = useState<ImageFrameStyle>(
    initialConfig?.frameStyle ?? 'rounded'
  );
  const [caption, setCaption] = useState<string>(initialConfig?.caption ?? '');

  useEffect(() => {
    if (!open) return;
    setLayout(initialConfig?.layout ?? 'left');
    setWidthPercent(initialConfig?.widthPercent ?? 42);
    setFrameStyle(initialConfig?.frameStyle ?? 'rounded');
    setCaption(initialConfig?.caption ?? '');
  }, [open, initialConfig]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onCancel]);

  if (!open) return null;

  const minWidth = layout === 'center-surround' ? 24 : 20;
  const maxWidth = layout === 'center-surround' ? 52 : 100;
  const clampedWidth =
    layout === 'full'
      ? 100
      : Math.min(maxWidth, Math.max(minWidth, widthPercent));

  const handleLayoutSelect = (mode: ImageLayoutMode) => {
    setLayout(mode);
    const opt = LAYOUT_OPTIONS.find((o) => o.id === mode);
    if (opt) setWidthPercent(opt.defaultWidth);
  };

  const sizePresets =
    layout === 'center-surround'
      ? [
          { label: 'Компактно', value: 26 },
          { label: 'Сбалансировано', value: 36 },
          { label: 'Крупно', value: 46 },
        ]
      : [
          { label: 'S · 25%', value: 25 },
          { label: 'M · 42%', value: 42 },
          { label: 'L · 65%', value: 65 },
          { label: 'XL · 90%', value: 90 },
        ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="smart-image-title"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#14151A] border border-stone-200 dark:border-zinc-800 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200 dark:border-zinc-800">
          <div>
            <h3
              id="smart-image-title"
              className="text-lg font-semibold text-stone-900 dark:text-zinc-100 tracking-tight"
            >
              Размещение фотографии
            </h3>
            <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">
              Выберите размер, положение на странице и способ обтекания текстом
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-2 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors"
            aria-label="Закрыть"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Controls column */}
          <div className="lg:col-span-7 space-y-5">
            {/* Layout selector */}
            <div>
              <span className="block text-xs font-semibold text-stone-600 dark:text-zinc-300 mb-2.5">
                Расположение и обтекание текстом
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {LAYOUT_OPTIONS.map((opt) => {
                  const active = layout === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleLayoutSelect(opt.id)}
                      className={`flex items-center gap-3 p-2.5 rounded-xl border text-left transition-all ${
                        active
                          ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30 text-stone-900 dark:text-zinc-100'
                          : 'border-stone-200 dark:border-zinc-800 hover:border-stone-300 dark:hover:border-zinc-700 text-stone-600 dark:text-zinc-400'
                      }`}
                    >
                      <LayoutMiniIcon mode={opt.id} active={active} />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">
                          {opt.label}
                        </div>
                        <div className="text-[11px] opacity-75 truncate">
                          {opt.hint}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Size slider & presets */}
            {layout !== 'full' && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-stone-600 dark:text-zinc-300">
                    Размер кадра
                  </span>
                  <span className="text-xs font-mono tabular-nums text-blue-600 dark:text-blue-400 font-medium">
                    {clampedWidth}% ширины
                  </span>
                </div>
                <input
                  type="range"
                  min={minWidth}
                  max={maxWidth}
                  value={clampedWidth}
                  onChange={(e) => setWidthPercent(Number(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {sizePresets.map((preset) => (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => setWidthPercent(preset.value)}
                      className={`px-2.5 py-1 text-xs rounded-md border transition-colors whitespace-nowrap ${
                        Math.abs(clampedWidth - preset.value) <= 2
                          ? 'border-blue-600 bg-blue-600 text-white'
                          : 'border-stone-200 dark:border-zinc-700 text-stone-600 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Frame style */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="block text-xs font-semibold text-stone-600 dark:text-zinc-300 mb-2">
                  Стиль рамки
                </span>
                <div className="flex items-center gap-1 p-1 rounded-lg bg-stone-100 dark:bg-[#1B1D24]">
                  {(
                    [
                      { id: 'clean', label: 'Чёткий' },
                      { id: 'rounded', label: 'Мягкий' },
                      { id: 'editorial', label: 'Рамка' },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setFrameStyle(st.id)}
                      className={`flex-1 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        frameStyle === st.id
                          ? 'bg-white dark:bg-[#272A34] text-stone-900 dark:text-zinc-100 shadow-xs'
                          : 'text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-200'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="smart-image-caption"
                  className="block text-xs font-semibold text-stone-600 dark:text-zinc-300 mb-2"
                >
                  Подпись к фото
                </label>
                <input
                  id="smart-image-caption"
                  type="text"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Необязательно..."
                  className="w-full px-3 py-1.5 text-sm rounded-lg bg-stone-50 dark:bg-[#1B1D24] border border-stone-200 dark:border-zinc-700 text-stone-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
                />
              </div>
            </div>
          </div>

          {/* Live page preview */}
          <div className="lg:col-span-5 flex flex-col">
            <span className="block text-xs font-semibold text-stone-600 dark:text-zinc-300 mb-2.5">
              Предпросмотр на странице
            </span>
            <div className="flex-1 rounded-xl border border-stone-200 dark:border-zinc-800 bg-[#FAF9F6] dark:bg-[#0D0E11] p-4 overflow-hidden text-[11px] leading-relaxed text-stone-500 dark:text-zinc-400">
              {layout === 'center-surround' ? (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-[1fr_auto_1fr] gap-2.5 items-start">
                    <p className="text-right">
                      Мысли мягко обрамляют центральный кадр с левой стороны, сохраняя ритм строки.
                    </p>
                    <div
                      className={`mx-auto shrink-0 ${
                        frameStyle === 'editorial'
                          ? 'p-1.5 bg-white dark:bg-[#191B22] border border-stone-200 dark:border-zinc-700 shadow-xs'
                          : ''
                      } ${frameStyle === 'clean' ? '' : 'rounded-lg'}`}
                      style={{ width: `${Math.max(56, clampedWidth * 1.9)}px` }}
                    >
                      <img
                        src={imageSrc}
                        alt="Предпросмотр"
                        className={`w-full h-auto object-cover ${
                          frameStyle === 'clean' ? '' : 'rounded-md'
                        }`}
                        referrerPolicy="no-referrer"
                      />
                      {caption.trim() && (
                        <p className="mt-1 text-[9px] text-center text-stone-400 truncate">
                          {caption}
                        </p>
                      )}
                    </div>
                    <p>
                      А справа текст естественно продолжает повествование без визуальных разрывов.
                    </p>
                  </div>
                  <p>
                    Ниже основной поток текста продолжается во всю ширину листа заметки.
                  </p>
                </div>
              ) : (
                <div className="after:content-[''] after:block after:clear-both">
                  <div
                    className={`${
                      layout === 'left'
                        ? 'float-left mr-3 mb-2'
                        : layout === 'right'
                        ? 'float-right ml-3 mb-2'
                        : 'mx-auto mb-3'
                    } ${
                      frameStyle === 'editorial'
                        ? 'p-1.5 bg-white dark:bg-[#191B22] border border-stone-200 dark:border-zinc-700 shadow-xs'
                        : ''
                    } ${frameStyle === 'clean' ? '' : 'rounded-lg'}`}
                    style={{
                      width: layout === 'full' ? '100%' : `${clampedWidth}%`,
                    }}
                  >
                    <img
                      src={imageSrc}
                      alt="Предпросмотр"
                      className={`w-full h-auto object-cover ${
                        frameStyle === 'clean' ? '' : 'rounded-md'
                      }`}
                      referrerPolicy="no-referrer"
                    />
                    {caption.trim() && (
                      <p className="mt-1 text-[9px] text-center text-stone-400 truncate">
                        {caption}
                      </p>
                    )}
                  </div>
                  <p>
                    Чистый абзац вашего текста мгновенно подстраивается под выбранную ширину и положение фотографии. Вы можете продолжать печатать прямо рядом с изображением или ниже него — всё перестраивается автоматически.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-stone-200 dark:border-zinc-800 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium rounded-lg text-stone-600 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
          >
            Отмена
          </button>
          <button
            type="button"
            onClick={() =>
              onConfirm({
                layout,
                widthPercent: clampedWidth,
                frameStyle,
                caption,
              })
            }
            className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Check className="w-4 h-4" />
            <span>Вставить в заметку</span>
          </button>
        </div>
      </div>
    </div>
  );
};
