import React from 'react';
import { ArrowUpDown, Plus, Search, Star } from 'lucide-react';
import { Folder, Note, SortMode } from '../types/vault';
import { countNoteWords, getNotePlainSnippet } from '../utils/imageUtils';

interface NoteListProps {
  title: string;
  notes: Note[];
  folders: Folder[];
  selectedNoteId: string | null;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  sortMode: SortMode;
  onSortChange: (mode: SortMode) => void;
  onSelectNote: (noteId: string) => void;
  onCreateNote: () => void;
  onToggleFavorite: (noteId: string) => void;
  showFolderLabel: boolean;
}

function formatRelativeDate(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  const sameDay =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  if (sameDay) {
    return date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  }
  return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
}

export const NoteList: React.FC<NoteListProps> = ({
  title,
  notes,
  folders,
  selectedNoteId,
  searchQuery,
  onSearchChange,
  sortMode,
  onSortChange,
  onSelectNote,
  onCreateNote,
  onToggleFavorite,
  showFolderLabel,
}) => {
  const folderMap = new Map(folders.map((f) => [f.id, f]));

  return (
    <section className="flex flex-col h-full w-full md:w-[296px] shrink-0 bg-[#FAF9F6] dark:bg-[#0D0E11] border-r border-stone-200/90 dark:border-zinc-800/90">
      {/* Header */}
      <div className="px-4 pt-4 pb-3 border-b border-stone-200/80 dark:border-zinc-800/80 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-stone-900 dark:text-zinc-100 truncate tracking-tight">
              {title}
            </h2>
            <p className="text-xs text-stone-500 dark:text-zinc-400 tabular-nums mt-0.5">
              {notes.length}{' '}
              {notes.length === 1
                ? 'заметка'
                : notes.length >= 2 && notes.length <= 4
                ? 'заметки'
                : 'заметок'}
            </p>
          </div>
          <button
            type="button"
            onClick={onCreateNote}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors whitespace-nowrap shrink-0"
            title="Новая заметка"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Новая</span>
          </button>
        </div>

        {/* Search & Sort */}
        <div className="space-y-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-stone-400 dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Поиск по заметкам..."
              className="w-full pl-8 pr-3 py-1.5 text-sm rounded-lg bg-white dark:bg-[#15171C] border border-stone-200 dark:border-zinc-800 text-stone-900 dark:text-zinc-100 placeholder:text-stone-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
            />
          </div>

          <div className="flex items-center justify-between gap-2 text-xs text-stone-500 dark:text-zinc-400">
            <span className="flex items-center gap-1.5 shrink-0">
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>Сортировка</span>
            </span>
            <select
              value={sortMode}
              onChange={(e) => onSortChange(e.target.value as SortMode)}
              aria-label="Сортировка заметок"
              className="bg-transparent text-xs font-medium text-stone-700 dark:text-zinc-300 focus:outline-none cursor-pointer text-right"
            >
              <option value="updated-desc" className="bg-white dark:bg-[#15171C]">
                Сначала изменённые
              </option>
              <option value="created-desc" className="bg-white dark:bg-[#15171C]">
                Сначала новые
              </option>
              <option value="title-asc" className="bg-white dark:bg-[#15171C]">
                По алфавиту
              </option>
              <option value="favorites-first" className="bg-white dark:bg-[#15171C]">
                Сначала избранные
              </option>
            </select>
          </div>
        </div>
      </div>

      {/* Note items */}
      <div className="flex-1 overflow-y-auto divide-y divide-stone-200/60 dark:divide-zinc-800/60">
        {notes.length === 0 ? (
          <div className="px-6 py-12 text-center space-y-3">
            <p className="text-sm text-stone-500 dark:text-zinc-400">
              {searchQuery
                ? 'По вашему запросу ничего не найдено'
                : 'В этом разделе пока нет заметок'}
            </p>
            {!searchQuery && (
              <button
                type="button"
                onClick={onCreateNote}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg border border-stone-300 dark:border-zinc-700 text-stone-700 dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Создать первую заметку</span>
              </button>
            )}
          </div>
        ) : (
          notes.map((note) => {
            const isActive = note.id === selectedNoteId;
            const snippet = getNotePlainSnippet(note);
            const wordCount = countNoteWords(note);
            const folder = note.folderId ? folderMap.get(note.folderId) : undefined;

            return (
              <div
                key={note.id}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('text/folio-note-id', note.id);
                  e.dataTransfer.effectAllowed = 'move';
                }}
                onClick={() => onSelectNote(note.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectNote(note.id);
                  }
                }}
                className={`group px-4 py-3.5 cursor-pointer transition-colors ${
                  isActive
                    ? 'bg-white dark:bg-[#16181E]'
                    : 'hover:bg-stone-100/80 dark:hover:bg-[#131419]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <h3
                    className={`text-sm font-semibold truncate ${
                      isActive
                        ? 'text-blue-700 dark:text-blue-400'
                        : 'text-stone-900 dark:text-zinc-100'
                    }`}
                  >
                    {note.title.trim() || 'Без названия'}
                  </h3>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(note.id);
                    }}
                    className={`p-1 -mr-1 rounded transition-opacity ${
                      note.isFavorite
                        ? 'text-amber-500 opacity-100'
                        : 'text-stone-300 dark:text-zinc-600 opacity-0 group-hover:opacity-100 hover:text-amber-500'
                    }`}
                    title={note.isFavorite ? 'Убрать из избранного' : 'В избранное'}
                    aria-label={note.isFavorite ? 'Убрать из избранного' : 'В избранное'}
                  >
                    <Star
                      className="w-3.5 h-3.5"
                      fill={note.isFavorite ? 'currentColor' : 'none'}
                    />
                  </button>
                </div>

                <p className="mt-1 text-xs text-stone-500 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                  {snippet}
                </p>

                <div className="mt-2 flex items-center gap-1.5 text-[11px] text-stone-400 dark:text-zinc-500 tabular-nums truncate">
                  <span>{formatRelativeDate(note.updatedAt)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{wordCount} сл.</span>
                  {showFolderLabel && folder && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="truncate text-stone-500 dark:text-zinc-400">
                        {folder.name}
                      </span>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};
