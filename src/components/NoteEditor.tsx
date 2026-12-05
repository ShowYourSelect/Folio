import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  FolderInput,
  Maximize2,
  Minimize2,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  ActiveImageSelection,
  CenterSurroundSection,
  FONT_OPTIONS,
  Folder,
  FontFamilyId,
  ImageFrameStyle,
  ImageLayoutMode,
  Note,
  NoteSection,
  TextSection,
} from '../types/vault';
import {
  buildFigureHtml,
  compressImageFile,
  splitHtmlIntoBalancedSides,
} from '../utils/imageUtils';
import { EditorToolbar } from './EditorToolbar';
import { SmartImageConfig, SmartImageModal } from './SmartImageModal';

interface RichTextBlockProps {
  section: TextSection;
  placeholder?: string;
  onChangeHtml: (sectionId: string, html: string) => void;
  onFocusBlock: (sectionId: string, element: HTMLDivElement) => void;
  onSelectInlineFigure: (sectionId: string, figureEl: HTMLElement) => void;
  onPasteImage: (file: File) => void;
}

const RichTextBlock: React.FC<RichTextBlockProps> = ({
  section,
  placeholder,
  onChangeHtml,
  onFocusBlock,
  onSelectInlineFigure,
  onPasteImage,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const lastExternalHtmlRef = useRef<string>(section.html);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (section.html !== lastExternalHtmlRef.current && el.innerHTML !== section.html) {
      el.innerHTML = section.html;
      lastExternalHtmlRef.current = section.html;
    }
  }, [section.html]);

  useEffect(() => {
    const el = ref.current;
    if (el && el.innerHTML !== section.html) {
      el.innerHTML = section.html;
      lastExternalHtmlRef.current = section.html;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section.id]);

  const handleInput = () => {
    const el = ref.current;
    if (!el) return;
    const html = el.innerHTML;
    lastExternalHtmlRef.current = html;
    onChangeHtml(section.id, html);
  };

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    const figureEl = target?.closest('.folio-smart-figure') as HTMLElement | null;
    if (figureEl) {
      e.preventDefault();
      e.stopPropagation();
      onSelectInlineFigure(section.id, figureEl);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          onPasteImage(file);
          return;
        }
      }
    }
  };

  return (
    <div
      ref={ref}
      contentEditable
      suppressContentEditableWarning
      data-section-id={section.id}
      data-placeholder={placeholder}
      onInput={handleInput}
      onFocus={() => {
        if (ref.current) onFocusBlock(section.id, ref.current);
      }}
      onClick={handleClick}
      onPaste={handlePaste}
      className="folio-prose min-h-[2.5rem] text-stone-800 dark:text-zinc-200"
    />
  );
};

interface EditableSideProps {
  html: string;
  alignRight?: boolean;
  placeholder: string;
  onChange: (html: string) => void;
  onFocusElement: (el: HTMLDivElement) => void;
}

const EditableSide: React.FC<EditableSideProps> = ({
  html,
  alignRight = false,
  placeholder,
  onChange,
  onFocusElement,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const lastHtmlRef = useRef<string>(html);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (html !== lastHtmlRef.current && el.innerHTML !== html) {
      el.innerHTML = html;
      lastHtmlRef.current = html;
    }
  }, [html]);

  useEffect(() => {
    const el = ref.current;
    if (el && el.innerHTML !== html) {
      el.innerHTML = html;
      lastHtmlRef.current = html;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={ref}
      contentEditable
      suppressContentEditableWarning
      data-placeholder={placeholder}
      onInput={() => {
        if (!ref.current) return;
        const val = ref.current.innerHTML;
        lastHtmlRef.current = val;
        onChange(val);
      }}
      onFocus={() => {
        if (ref.current) onFocusElement(ref.current);
      }}
      className={`folio-prose min-h-[4rem] text-stone-800 dark:text-zinc-200 ${
        alignRight ? 'md:text-right' : 'text-left'
      }`}
    />
  );
};

interface NoteEditorProps {
  note: Note | null;
  folders: Folder[];
  focusMode: boolean;
  onToggleFocusMode: () => void;
  onUpdateNote: (updated: Note) => void;
  onDeleteNote: (note: Note) => void;
  onCreateNote: () => void;
  onBackMobile?: () => void;
}

export const NoteEditor: React.FC<NoteEditorProps> = ({
  note,
  folders,
  focusMode,
  onToggleFocusMode,
  onUpdateNote,
  onDeleteNote,
  onCreateNote,
  onBackMobile,
}) => {
  const activeEditableRef = useRef<HTMLDivElement | null>(null);
  const activeSectionIdRef = useRef<string | null>(null);
  const savedRangeRef = useRef<Range | null>(null);

  const [pendingUploadSrc, setPendingUploadSrc] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<ActiveImageSelection | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedImage(null);
    setPendingUploadSrc(null);
    setUploadError(null);
    activeEditableRef.current = null;
    savedRangeRef.current = null;
    activeSectionIdRef.current = note?.sections[0]?.id ?? null;
  }, [note?.id]);

  useEffect(() => {
    const handleSelectionChange = () => {
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0) return;
      const range = sel.getRangeAt(0);
      if (activeEditableRef.current?.contains(range.commonAncestorContainer)) {
        savedRangeRef.current = range.cloneRange();
      }
    };
    document.addEventListener('selectionchange', handleSelectionChange);
    return () => document.removeEventListener('selectionchange', handleSelectionChange);
  }, []);

  if (!note) {
    return (
      <main className="flex-1 flex flex-col items-center justify-center p-8 bg-white dark:bg-[#121318] text-center">
        <div className="max-w-sm space-y-4">
          <h2
            className="text-2xl font-semibold text-stone-900 dark:text-zinc-100"
            style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
          >
            Чистый лист готов
          </h2>
          <p className="text-sm text-stone-500 dark:text-zinc-400 leading-relaxed">
            Выберите заметку слева или создайте новую страницу — вы сможете настроить шрифт, цвет текста и расположение фотографий.
          </p>
          <button
            type="button"
            onClick={onCreateNote}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Создать заметку</span>
          </button>
        </div>
      </main>
    );
  }

  const fontOption =
    FONT_OPTIONS.find((f) => f.id === note.defaultFont) ?? FONT_OPTIONS[0];

  const updateSections = (nextSections: NoteSection[]) => {
    onUpdateNote({
      ...note,
      sections: nextSections,
      updatedAt: Date.now(),
    });
  };

  const handleSectionHtmlChange = (sectionId: string, html: string) => {
    const next = note.sections.map((s) =>
      s.id === sectionId && s.type === 'text' ? { ...s, html } : s
    );
    updateSections(next);
  };

  const handleCenterSurroundChange = (
    sectionId: string,
    patch: Partial<CenterSurroundSection>
  ) => {
    const next = note.sections.map((s) =>
      s.id === sectionId && s.type === 'center-surround' ? { ...s, ...patch } : s
    );
    updateSections(next);
  };

  const saveCurrentSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      if (activeEditableRef.current?.contains(range.commonAncestorContainer)) {
        savedRangeRef.current = range.cloneRange();
      }
    }
  };

  const applyInlineStyleToSelection = (styles: Partial<CSSStyleDeclaration>): boolean => {
    const sel = window.getSelection();
    let range: Range | null = null;

    if (
      sel &&
      sel.rangeCount > 0 &&
      !sel.isCollapsed &&
      activeEditableRef.current?.contains(sel.getRangeAt(0).commonAncestorContainer)
    ) {
      range = sel.getRangeAt(0);
    } else if (
      savedRangeRef.current &&
      !savedRangeRef.current.collapsed &&
      activeEditableRef.current?.contains(savedRangeRef.current.commonAncestorContainer)
    ) {
      range = savedRangeRef.current.cloneRange();
    }

    if (!range) {
      return false;
    }

    const span = document.createElement('span');
    Object.assign(span.style, styles);

    try {
      const extracted = range.extractContents();
      span.appendChild(extracted);
      range.insertNode(span);
      const newRange = document.createRange();
      newRange.selectNodeContents(span);
      savedRangeRef.current = newRange.cloneRange();
      if (sel) {
        sel.removeAllRanges();
        sel.addRange(newRange);
      }
    } catch {
      return false;
    }

    if (activeEditableRef.current) {
      const secId = activeEditableRef.current.dataset.sectionId;
      if (secId) {
        handleSectionHtmlChange(secId, activeEditableRef.current.innerHTML);
      } else {
        activeEditableRef.current.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }
    return true;
  };

  const handleFontChange = (fontId: FontFamilyId) => {
    const chosen = FONT_OPTIONS.find((f) => f.id === fontId);
    if (!chosen) return;
    const appliedToSelection = applyInlineStyleToSelection({
      fontFamily: chosen.cssFamily,
    });
    if (!appliedToSelection) {
      onUpdateNote({
        ...note,
        defaultFont: fontId,
        updatedAt: Date.now(),
      });
    }
  };

  const handleSizeChange = (size: number) => {
    const appliedToSelection = applyInlineStyleToSelection({
      fontSize: `${size}px`,
    });
    if (!appliedToSelection) {
      onUpdateNote({
        ...note,
        defaultSize: size,
        updatedAt: Date.now(),
      });
    }
  };

  const handleColorChange = (color: string) => {
    if (color === 'inherit') {
      applyInlineStyleToSelection({ color: '' });
      return;
    }
    const applied = applyInlineStyleToSelection({ color });
    if (!applied && activeEditableRef.current) {
      activeEditableRef.current.focus();
      document.execCommand('foreColor', false, color);
      activeEditableRef.current.dispatchEvent(new Event('input', { bubbles: true }));
    }
  };

  const handleExecCommand = (command: string, value?: string) => {
    if (!activeEditableRef.current) {
      const firstEditable = document.querySelector<HTMLDivElement>(
        `[data-section-id="${note.sections[0]?.id}"]`
      );
      if (firstEditable) {
        firstEditable.focus();
        activeEditableRef.current = firstEditable;
      }
    }
    if (!activeEditableRef.current) return;
    activeEditableRef.current.focus();
    document.execCommand(command, false, value);
    activeEditableRef.current.dispatchEvent(new Event('input', { bubbles: true }));
  };

  const handleFileChosen = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setUploadError('Пожалуйста, выберите файл изображения (JPG, PNG, WebP).');
      return;
    }
    setUploadError(null);
    saveCurrentSelection();
    try {
      const compressed = await compressImageFile(file);
      setPendingUploadSrc(compressed);
    } catch {
      setUploadError('Не удалось обработать изображение. Попробуйте другой файл.');
    }
  };

  const handleConfirmSmartInsert = (config: SmartImageConfig) => {
    if (!pendingUploadSrc) return;
    const src = pendingUploadSrc;
    setPendingUploadSrc(null);

    if (config.layout === 'center-surround') {
      const targetId = activeSectionIdRef.current;
      const targetIdx = note.sections.findIndex((s) => s.id === targetId);
      const insertAt = targetIdx >= 0 ? targetIdx : note.sections.length - 1;
      const targetSec = note.sections[insertAt];

      let leftHtml = '<p>Напишите текст слева от фотографии...</p>';
      let rightHtml = '<p>И продолжите повествование справа от неё.</p>';

      if (targetSec && targetSec.type === 'text') {
        const hasFigure = targetSec.html.includes('folio-smart-figure');
        if (!hasFigure && targetSec.html.trim()) {
          const split = splitHtmlIntoBalancedSides(targetSec.html);
          leftHtml = split.leftHtml;
          rightHtml = split.rightHtml;
        }
      }

      const newSurround: CenterSurroundSection = {
        id: `sec-surround-${Date.now()}`,
        type: 'center-surround',
        imageSrc: src,
        imageWidth: config.widthPercent,
        frameStyle: config.frameStyle,
        caption: config.caption,
        leftHtml,
        rightHtml,
      };

      const trailingText: TextSection = {
        id: `sec-text-${Date.now() + 1}`,
        type: 'text',
        html: '<p></p>',
      };

      const nextSections = [...note.sections];
      if (targetSec && targetSec.type === 'text' && !targetSec.html.includes('folio-smart-figure')) {
        nextSections.splice(insertAt, 1, newSurround, trailingText);
      } else {
        nextSections.push(newSurround, trailingText);
      }
      updateSections(nextSections);
      return;
    }

    // Inline layout: left, right, center-block, full
    const figureId = `fig-${Date.now()}`;
    const figureHtml = buildFigureHtml({
      figureId,
      src,
      layout: config.layout,
      widthPercent: config.widthPercent,
      frameStyle: config.frameStyle,
      caption: config.caption,
    });

    const targetTextSection =
      note.sections.find(
        (s) => s.id === activeSectionIdRef.current && s.type === 'text'
      ) ||
      note.sections.find((s) => s.type === 'text');

    if (!targetTextSection || targetTextSection.type !== 'text') {
      const newTextSec: TextSection = {
        id: `sec-text-${Date.now()}`,
        type: 'text',
        html: `${figureHtml}<p>Продолжите текст рядом с фотографией...</p>`,
      };
      updateSections([...note.sections, newTextSec]);
      return;
    }

    const domBlock = document.querySelector<HTMLDivElement>(
      `[data-section-id="${targetTextSection.id}"]`
    );

    if (domBlock) {
      domBlock.focus();
      const sel = window.getSelection();
      if (savedRangeRef.current && domBlock.contains(savedRangeRef.current.commonAncestorContainer)) {
        sel?.removeAllRanges();
        sel?.addRange(savedRangeRef.current);
      }

      // Insert at top of current block if float-left/right so text wraps neatly beside it, or at cursor
      if (config.layout === 'left' || config.layout === 'right') {
        const temp = document.createElement('div');
        temp.innerHTML = figureHtml;
        const figNode = temp.firstElementChild;
        if (figNode) {
          if (sel && sel.rangeCount > 0 && domBlock.contains(sel.anchorNode)) {
            const range = sel.getRangeAt(0);
            range.collapse(true);
            range.insertNode(figNode);
          } else {
            domBlock.insertBefore(figNode, domBlock.firstChild);
          }
          if (!domBlock.textContent?.trim()) {
            const p = document.createElement('p');
            p.textContent = 'Напишите текст рядом с фотографией...';
            domBlock.appendChild(p);
          }
          handleSectionHtmlChange(targetTextSection.id, domBlock.innerHTML);
          return;
        }
      }

      document.execCommand('insertHTML', false, `${figureHtml}<p><br></p>`);
      handleSectionHtmlChange(targetTextSection.id, domBlock.innerHTML);
    } else {
      handleSectionHtmlChange(
        targetTextSection.id,
        `${figureHtml}${targetTextSection.html}`
      );
    }
  };

  const handleSelectInlineFigure = (sectionId: string, figureEl: HTMLElement) => {
    const figureId = figureEl.dataset.figureId || '';
    const layout = (figureEl.dataset.layout as ImageLayoutMode) || 'left';
    const widthPercent = Number(figureEl.dataset.width || '45');
    const frameStyle = (figureEl.dataset.frame as ImageFrameStyle) || 'rounded';
    const caption = figureEl.dataset.caption || '';
    const imgEl = figureEl.querySelector('img');
    const src = imgEl?.getAttribute('src') || '';

    setSelectedImage({
      sectionId,
      kind: 'inline',
      figureId,
      src,
      layout,
      widthPercent,
      frameStyle,
      caption,
    });
  };

  const updateSelectedImage = (patch: Partial<ActiveImageSelection>) => {
    if (!selectedImage) return;
    const nextSel: ActiveImageSelection = { ...selectedImage, ...patch };

    // Case 1: Switching inline figure TO center-surround
    if (selectedImage.kind === 'inline' && patch.layout === 'center-surround') {
      const secIdx = note.sections.findIndex((s) => s.id === selectedImage.sectionId);
      const sec = note.sections[secIdx];
      if (sec && sec.type === 'text') {
        const container = document.createElement('div');
        container.innerHTML = sec.html;
        const fig = container.querySelector(
          `[data-figure-id="${selectedImage.figureId}"]`
        );
        fig?.remove();
        const remainingHtml = container.innerHTML;
        const { leftHtml, rightHtml } = splitHtmlIntoBalancedSides(remainingHtml);

        const surroundSec: CenterSurroundSection = {
          id: `sec-surround-${Date.now()}`,
          type: 'center-surround',
          imageSrc: nextSel.src,
          imageWidth: Math.min(50, Math.max(24, nextSel.widthPercent > 52 ? 36 : nextSel.widthPercent)),
          frameStyle: nextSel.frameStyle,
          caption: nextSel.caption,
          leftHtml,
          rightHtml,
        };

        const trailing: TextSection = {
          id: `sec-text-${Date.now() + 1}`,
          type: 'text',
          html: '<p></p>',
        };

        const nextSections = [...note.sections];
        nextSections.splice(secIdx, 1, surroundSec, trailing);
        updateSections(nextSections);
        setSelectedImage({
          ...nextSel,
          sectionId: surroundSec.id,
          kind: 'center-surround',
          figureId: undefined,
          widthPercent: surroundSec.imageWidth,
        });
      }
      return;
    }

    // Case 2: Switching center-surround TO inline layout (left/right/center-block/full)
    if (
      selectedImage.kind === 'center-surround' &&
      patch.layout &&
      patch.layout !== 'center-surround'
    ) {
      const secIdx = note.sections.findIndex((s) => s.id === selectedImage.sectionId);
      const sec = note.sections[secIdx];
      if (sec && sec.type === 'center-surround') {
        const figureId = `fig-${Date.now()}`;
        const width = patch.layout === 'full' ? 100 : Math.max(25, nextSel.widthPercent);
        const figureHtml = buildFigureHtml({
          figureId,
          src: sec.imageSrc,
          layout: patch.layout,
          widthPercent: width,
          frameStyle: nextSel.frameStyle,
          caption: nextSel.caption,
        });
        const mergedText = `${figureHtml}${sec.leftHtml}${sec.rightHtml}`;
        const textSec: TextSection = {
          id: `sec-text-${Date.now()}`,
          type: 'text',
          html: mergedText,
        };
        const nextSections = [...note.sections];
        nextSections.splice(secIdx, 1, textSec);
        updateSections(nextSections);
        setSelectedImage({
          ...nextSel,
          sectionId: textSec.id,
          kind: 'inline',
          figureId,
          widthPercent: width,
        });
      }
      return;
    }

    // Case 3: Updating center-surround properties in place
    if (selectedImage.kind === 'center-surround') {
      setSelectedImage(nextSel);
      handleCenterSurroundChange(selectedImage.sectionId, {
        imageWidth: nextSel.widthPercent,
        frameStyle: nextSel.frameStyle,
        caption: nextSel.caption,
      });
      return;
    }

    // Case 4: Updating inline figure properties in place
    setSelectedImage(nextSel);
    const sec = note.sections.find((s) => s.id === selectedImage.sectionId);
    if (sec && sec.type === 'text' && selectedImage.figureId) {
      const container = document.createElement('div');
      container.innerHTML = sec.html;
      const fig = container.querySelector(
        `[data-figure-id="${selectedImage.figureId}"]`
      );
      if (fig) {
        const replacement = document.createElement('div');
        replacement.innerHTML = buildFigureHtml({
          figureId: selectedImage.figureId,
          src: nextSel.src,
          layout: nextSel.layout as Exclude<ImageLayoutMode, 'center-surround'>,
          widthPercent: nextSel.widthPercent,
          frameStyle: nextSel.frameStyle,
          caption: nextSel.caption,
        });
        if (replacement.firstElementChild) {
          fig.replaceWith(replacement.firstElementChild);
          handleSectionHtmlChange(sec.id, container.innerHTML);
        }
      }
    }
  };

  const handleRemoveSelectedImage = () => {
    if (!selectedImage) return;
    if (selectedImage.kind === 'center-surround') {
      const secIdx = note.sections.findIndex((s) => s.id === selectedImage.sectionId);
      const sec = note.sections[secIdx];
      if (sec && sec.type === 'center-surround') {
        const merged = `${sec.leftHtml}${sec.rightHtml}`;
        const nextSections = [...note.sections];
        nextSections.splice(secIdx, 1, {
          id: `sec-text-${Date.now()}`,
          type: 'text',
          html: merged,
        });
        updateSections(nextSections);
      }
    } else if (selectedImage.figureId) {
      const sec = note.sections.find((s) => s.id === selectedImage.sectionId);
      if (sec && sec.type === 'text') {
        const container = document.createElement('div');
        container.innerHTML = sec.html;
        container
          .querySelector(`[data-figure-id="${selectedImage.figureId}"]`)
          ?.remove();
        handleSectionHtmlChange(sec.id, container.innerHTML);
      }
    }
    setSelectedImage(null);
  };

  const handleRebalanceCenterSurround = (sec: CenterSurroundSection) => {
    const combined = `${sec.leftHtml} ${sec.rightHtml}`;
    const { leftHtml, rightHtml } = splitHtmlIntoBalancedSides(combined);
    handleCenterSurroundChange(sec.id, { leftHtml, rightHtml });
  };

  const formattedUpdateTime = new Date(note.updatedAt).toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <main
      className="flex-1 flex flex-col h-full min-w-0 bg-white dark:bg-[#121318] relative"
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files')) {
          e.preventDefault();
          setIsDraggingFile(true);
        }
      }}
      onDragLeave={() => setIsDraggingFile(false)}
      onDrop={(e) => {
        setIsDraggingFile(false);
        const file = e.dataTransfer.files?.[0];
        if (file && file.type.startsWith('image/')) {
          e.preventDefault();
          handleFileChosen(file);
        }
      }}
    >
      {/* Top contextual workspace bar */}
      <div className="px-4 sm:px-6 py-3 border-b border-stone-200/80 dark:border-zinc-800/80 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          {onBackMobile && (
            <button
              type="button"
              onClick={onBackMobile}
              className="md:hidden p-1.5 -ml-1 rounded-lg text-stone-500 hover:text-stone-900 dark:text-zinc-400 dark:hover:text-zinc-100"
              aria-label="К списку заметок"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <div className="flex items-center gap-1.5 text-xs text-stone-500 dark:text-zinc-400 min-w-0">
            <FolderInput className="w-3.5 h-3.5 shrink-0" />
            <select
              value={note.folderId ?? ''}
              onChange={(e) =>
                onUpdateNote({
                  ...note,
                  folderId: e.target.value || null,
                  updatedAt: Date.now(),
                })
              }
              aria-label="Папка заметки"
              className="bg-transparent font-medium text-stone-700 dark:text-zinc-300 focus:outline-none cursor-pointer truncate max-w-[170px]"
            >
              <option value="" className="bg-white dark:bg-[#16181E]">
                Без папки
              </option>
              {folders.map((folder) => (
                <option
                  key={folder.id}
                  value={folder.id}
                  className="bg-white dark:bg-[#16181E]"
                >
                  {folder.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() =>
              onUpdateNote({
                ...note,
                isFavorite: !note.isFavorite,
                updatedAt: Date.now(),
              })
            }
            className={`p-2 rounded-lg transition-colors ${
              note.isFavorite
                ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/30'
                : 'text-stone-400 hover:text-amber-500 hover:bg-stone-100 dark:hover:bg-zinc-800'
            }`}
            title={note.isFavorite ? 'Убрать из избранного' : 'В избранное'}
            aria-label="Избранное"
          >
            <Star
              className="w-4 h-4"
              fill={note.isFavorite ? 'currentColor' : 'none'}
            />
          </button>

          <button
            type="button"
            onClick={onToggleFocusMode}
            className="hidden md:inline-flex p-2 rounded-lg text-stone-500 hover:text-stone-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors"
            title={focusMode ? 'Показать панели' : 'Режим фокуса'}
            aria-label="Режим фокуса"
          >
            {focusMode ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onDeleteNote(note)}
            className="p-2 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
            title="Удалить заметку"
            aria-label="Удалить заметку"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Rich formatting toolbar */}
      <EditorToolbar
        currentFont={note.defaultFont}
        currentSize={note.defaultSize}
        onFontChange={handleFontChange}
        onSizeChange={handleSizeChange}
        onColorChange={handleColorChange}
        onExecCommand={handleExecCommand}
        onPickImageFile={handleFileChosen}
      />

      {uploadError && (
        <div className="px-6 py-2 bg-red-50 dark:bg-red-950/40 border-b border-red-200 dark:border-red-900/60 flex items-center justify-between text-xs text-red-700 dark:text-red-300">
          <span>{uploadError}</span>
          <button
            type="button"
            onClick={() => setUploadError(null)}
            className="p-1 hover:opacity-75"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Floating Image Inspector when a photo is clicked */}
      {selectedImage && (
        <div className="px-4 sm:px-6 py-2.5 bg-stone-100/95 dark:bg-[#191B23] border-b border-stone-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-700 dark:text-zinc-200 mr-1">
              <SlidersHorizontal className="w-3.5 h-3.5 text-blue-600" />
              <span>Фото:</span>
            </span>

            {(
              [
                { id: 'left', label: 'Слева' },
                { id: 'center-surround', label: 'В центре (текст вокруг)' },
                { id: 'right', label: 'Справа' },
                { id: 'center-block', label: 'По центру' },
                { id: 'full', label: '100%' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => updateSelectedImage({ layout: opt.id })}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  selectedImage.layout === opt.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-white dark:bg-[#111216] text-stone-600 dark:text-zinc-300 border border-stone-200 dark:border-zinc-700 hover:border-stone-300'
                }`}
              >
                {opt.label}
              </button>
            ))}

            {selectedImage.layout !== 'full' && (
              <div className="flex items-center gap-2 ml-2 pl-2 border-l border-stone-300 dark:border-zinc-700">
                <input
                  type="range"
                  min={selectedImage.layout === 'center-surround' ? 24 : 20}
                  max={selectedImage.layout === 'center-surround' ? 50 : 95}
                  value={selectedImage.widthPercent}
                  onChange={(e) =>
                    updateSelectedImage({ widthPercent: Number(e.target.value) })
                  }
                  className="w-24 accent-blue-600 cursor-pointer"
                  aria-label="Ширина фото"
                />
                <span className="text-xs font-mono tabular-nums text-stone-600 dark:text-zinc-300 w-9">
                  {selectedImage.widthPercent}%
                </span>
              </div>
            )}

            <input
              type="text"
              value={selectedImage.caption}
              onChange={(e) => updateSelectedImage({ caption: e.target.value })}
              placeholder="Подпись..."
              className="px-2.5 py-1 text-xs rounded-md bg-white dark:bg-[#111216] border border-stone-200 dark:border-zinc-700 text-stone-800 dark:text-zinc-200 w-36 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRemoveSelectedImage}
              className="px-2.5 py-1 text-xs font-medium rounded-md text-red-600 hover:bg-red-100/70 dark:hover:bg-red-950/40 transition-colors whitespace-nowrap"
            >
              Удалить фото
            </button>
            <button
              type="button"
              onClick={() => setSelectedImage(null)}
              className="p-1 rounded-md text-stone-400 hover:text-stone-700 dark:hover:text-zinc-200"
              aria-label="Закрыть настройки фото"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Document scroll canvas */}
      <div
        className="flex-1 overflow-y-auto px-5 sm:px-10 lg:px-14 py-8 sm:py-10"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            setSelectedImage(null);
          }
        }}
      >
        <div className="max-w-[780px] mx-auto space-y-6">
          {/* Note title & metadata */}
          <header className="space-y-2 pb-4 border-b border-stone-200/70 dark:border-zinc-800/70">
            <input
              type="text"
              value={note.title}
              onChange={(e) =>
                onUpdateNote({
                  ...note,
                  title: e.target.value,
                  updatedAt: Date.now(),
                })
              }
              placeholder="Заголовок заметки..."
              className="w-full bg-transparent text-2xl sm:text-3xl font-bold tracking-tight text-stone-900 dark:text-zinc-100 placeholder:text-stone-300 dark:placeholder:text-zinc-700 focus:outline-none"
              style={{ fontFamily: fontOption.cssFamily }}
            />
            <div className="flex items-center gap-2 text-xs text-stone-400 dark:text-zinc-500 tabular-nums">
              <span>Изменено {formattedUpdateTime}</span>
              <span aria-hidden="true">·</span>
              <span>{fontOption.label}</span>
              <span aria-hidden="true">·</span>
              <span>{note.defaultSize} px</span>
            </div>
          </header>

          {/* Sections canvas */}
          <div
            className="space-y-6"
            style={{
              fontFamily: fontOption.cssFamily,
              fontSize: `${note.defaultSize}px`,
            }}
          >
            {note.sections.map((section, idx) => {
              if (section.type === 'text') {
                return (
                  <RichTextBlock
                    key={section.id}
                    section={section}
                    placeholder={
                      idx === 0
                        ? 'Начните писать здесь... Или перетащите фото прямо на лист.'
                        : 'Продолжите текст...'
                    }
                    onChangeHtml={handleSectionHtmlChange}
                    onFocusBlock={(secId, el) => {
                      activeSectionIdRef.current = secId;
                      activeEditableRef.current = el;
                    }}
                    onSelectInlineFigure={handleSelectInlineFigure}
                    onPasteImage={handleFileChosen}
                  />
                );
              }

              // Center-Surround Editorial Block
              const isSelected =
                selectedImage?.kind === 'center-surround' &&
                selectedImage.sectionId === section.id;

              const radiusClass =
                section.frameStyle === 'clean'
                  ? 'rounded-none'
                  : section.frameStyle === 'editorial'
                  ? 'rounded-lg'
                  : 'rounded-xl';

              return (
                <div
                  key={section.id}
                  className={`relative my-6 py-2 transition-colors ${
                    isSelected
                      ? 'ring-2 ring-blue-500/40 rounded-xl px-2 -mx-2'
                      : ''
                  }`}
                >
                  <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-5 md:gap-6 items-start">
                    <EditableSide
                      html={section.leftHtml}
                      alignRight
                      placeholder="Текст слева от фото..."
                      onChange={(leftHtml) =>
                        handleCenterSurroundChange(section.id, { leftHtml })
                      }
                      onFocusElement={(el) => {
                        activeEditableRef.current = el;
                        activeSectionIdRef.current = section.id;
                      }}
                    />

                    <figure
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedImage({
                          sectionId: section.id,
                          kind: 'center-surround',
                          src: section.imageSrc,
                          layout: 'center-surround',
                          widthPercent: section.imageWidth,
                          frameStyle: section.frameStyle,
                          caption: section.caption,
                        });
                      }}
                      className={`group relative mx-auto cursor-pointer shrink-0 ${
                        section.frameStyle === 'editorial'
                          ? 'p-2.5 bg-white dark:bg-[#191B22] border border-stone-200 dark:border-zinc-800 shadow-sm'
                          : ''
                      } ${radiusClass} ${
                        isSelected ? 'ring-2 ring-blue-600' : ''
                      }`}
                      style={{
                        width: `clamp(150px, ${section.imageWidth}vw, ${Math.round(
                          7.2 * section.imageWidth
                        )}px)`,
                        maxWidth: '100%',
                      }}
                    >
                      <img
                        src={section.imageSrc}
                        alt={section.caption || 'Центральное фото'}
                        className={`w-full h-auto object-cover ${radiusClass}`}
                        referrerPolicy="no-referrer"
                      />
                      {section.caption && (
                        <figcaption className="mt-2 text-xs text-stone-500 dark:text-zinc-400 text-center leading-snug">
                          {section.caption}
                        </figcaption>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRebalanceCenterSurround(section);
                        }}
                        title="Равномерно распределить текст слева и справа"
                        className="opacity-0 group-hover:opacity-100 transition-opacity absolute top-2 right-2 p-1.5 rounded-md bg-black/65 text-white text-[11px]"
                        aria-label="Выровнять текст вокруг фото"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                      </button>
                    </figure>

                    <EditableSide
                      html={section.rightHtml}
                      placeholder="Текст справа от фото..."
                      onChange={(rightHtml) =>
                        handleCenterSurroundChange(section.id, { rightHtml })
                      }
                      onFocusElement={(el) => {
                        activeEditableRef.current = el;
                        activeSectionIdRef.current = section.id;
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Drag & drop overlay */}
      {isDraggingFile && (
        <div className="absolute inset-0 z-30 bg-blue-600/10 backdrop-blur-[2px] border-2 border-dashed border-blue-600 flex items-center justify-center pointer-events-none">
          <div className="px-6 py-4 rounded-2xl bg-white dark:bg-[#16181E] shadow-xl text-sm font-medium text-stone-900 dark:text-zinc-100">
            Отпустите фотографию, чтобы выбрать её размер и место на странице
          </div>
        </div>
      )}

      {/* Smart Image Placement Modal */}
      <SmartImageModal
        open={Boolean(pendingUploadSrc)}
        imageSrc={pendingUploadSrc || ''}
        onConfirm={handleConfirmSmartInsert}
        onCancel={() => setPendingUploadSrc(null)}
      />
    </main>
  );
};
