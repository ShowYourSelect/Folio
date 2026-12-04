import React, { useState } from 'react';
import {
  FileText,
  Folder as FolderIcon,
  FolderPlus,
  Inbox,
  Lock,
  Moon,
  Pencil,
  ShieldCheck,
  Star,
  Sun,
  Trash2,
  Check,
  X,
} from 'lucide-react';
import { Folder, Note, SmartFilter } from '../types/vault';

const FOLDER_COLORS = [
  '#2563EB',
  '#059669',
  '#D97706',
  '#DC2626',
  '#7C3AED',
  '#52525B',
];

interface SidebarProps {
  folders: Folder[];
  notes: Note[];
  selectedFilter: SmartFilter | string;
  onSelectFilter: (filter: SmartFilter | string) => void;
  onCreateFolder: (name: string, accentColor: string) => void;
  onRenameFolder: (folderId: string, newName: string) => void;
  onDeleteFolder: (folder: Folder) => void;
  onDropNoteToFolder: (noteId: string, folderId: string | null) => void;
  onOpenSecurity: () => void;
  onLockVault: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  isDemoMode: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  folders,
  notes,
  selectedFilter,
  onSelectFilter,
  onCreateFolder,
  onRenameFolder,
  onDeleteFolder,
  onDropNoteToFolder,
  onOpenSecurity,
  onLockVault,
  theme,
  onToggleTheme,
  isDemoMode,
  mobileOpen,
  onCloseMobile,
}) => {
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderColor, setNewFolderColor] = useState(FOLDER_COLORS[0]);
  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [dragOverTarget, setDragOverTarget] = useState<string | null>(null);

  const totalCount = notes.length;
  const favoritesCount = notes.filter((n) => n.isFavorite).length;
  const uncategorizedCount = notes.filter((n) => !n.folderId).length;

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newFolderName.trim();
    if (!trimmed) return;
    onCreateFolder(trimmed, newFolderColor);
    setNewFolderName('');
    setCreatingFolder(false);
  };

  const handleRenameSubmit = (folderId: string) => {
    const trimmed = editingName.trim();
    if (trimmed) {
      onRenameFolder(folderId, trimmed);
    }
    setEditingFolderId(null);
  };

  const handleDragOver = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverTarget !== targetId) {
      setDragOverTarget(targetId);
    }
  };

  const handleDrop = (e: React.DragEvent, folderId: string | null) => {
    e.preventDefault();
    setDragOverTarget(null);
    const noteId = e.dataTransfer.getData('text/folio-note-id');
    if (noteId) {
      onDropNoteToFolder(noteId, folderId);
    }
  };

  const content = (
    <aside className="flex flex-col h-full w-[264px] shrink-0 bg-[#F4F3EF] dark:bg-[#111216] border-r border-stone-200/90 dark:border-zinc-800/90 select-none">
      {/* Brand header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-stone-200/80 dark:border-zinc-800/80">
        <span
          className="text-xl font-semibold tracking-tight text-stone-900 dark:text-zinc-100 whitespace-nowrap shrink-0"
          style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
        >
          Folio
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onToggleTheme}
            className="p-2 rounded-lg text-stone-500 hover:text-stone-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-stone-200/60 dark:hover:bg-zinc-800/70 transition-colors"
            title={theme === 'light' ? 'Тёмная тема' : 'Светлая тема'}
            aria-label={theme === 'light' ? 'Включить тёмную тему' : 'Включить светлую тему'}
          >
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onLockVault}
            className="p-2 rounded-lg text-stone-500 hover:text-stone-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-stone-200/60 dark:hover:bg-zinc-800/70 transition-colors"
            title={isDemoMode ? 'Выйти из демо-режима' : 'Заблокировать блокнот (Ctrl+L)'}
            aria-label="Заблокировать блокнот"
          >
            <Lock className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Navigation scroll area */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {/* Smart collections */}
        <div className="space-y-0.5">
          <button
            type="button"
            onClick={() => {
              onSelectFilter('all');
              onCloseMobile();
            }}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors ${
              selectedFilter === 'all'
                ? 'bg-white dark:bg-[#1B1D24] text-stone-900 dark:text-zinc-100 font-medium shadow-xs'
                : 'text-stone-600 dark:text-zinc-400 hover:bg-stone-200/50 dark:hover:bg-zinc-800/50 hover:text-stone-900 dark:hover:text-zinc-200'
            }`}
          >
            <span className="flex items-center gap-2.5 truncate">
              <FileText className="w-4 h-4 shrink-0 text-stone-500 dark:text-zinc-400" />
              <span className="truncate">Все заметки</span>
            </span>
            <span className="text-xs tabular-nums text-stone-400 dark:text-zinc-500 ml-2">
              {totalCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectFilter('favorites');
              onCloseMobile();
            }}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors ${
              selectedFilter === 'favorites'
                ? 'bg-white dark:bg-[#1B1D24] text-stone-900 dark:text-zinc-100 font-medium shadow-xs'
                : 'text-stone-600 dark:text-zinc-400 hover:bg-stone-200/50 dark:hover:bg-zinc-800/50 hover:text-stone-900 dark:hover:text-zinc-200'
            }`}
          >
            <span className="flex items-center gap-2.5 truncate">
              <Star className="w-4 h-4 shrink-0 text-amber-500" />
              <span className="truncate">Избранное</span>
            </span>
            <span className="text-xs tabular-nums text-stone-400 dark:text-zinc-500 ml-2">
              {favoritesCount}
            </span>
          </button>

          <button
            type="button"
            onDragOver={(e) => handleDragOver(e, 'uncategorized')}
            onDragLeave={() => setDragOverTarget(null)}
            onDrop={(e) => handleDrop(e, null)}
            onClick={() => {
              onSelectFilter('uncategorized');
              onCloseMobile();
            }}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors ${
              dragOverTarget === 'uncategorized'
                ? 'ring-2 ring-blue-500 bg-blue-50/70 dark:bg-blue-950/30'
                : selectedFilter === 'uncategorized'
                ? 'bg-white dark:bg-[#1B1D24] text-stone-900 dark:text-zinc-100 font-medium shadow-xs'
                : 'text-stone-600 dark:text-zinc-400 hover:bg-stone-200/50 dark:hover:bg-zinc-800/50 hover:text-stone-900 dark:hover:text-zinc-200'
            }`}
          >
            <span className="flex items-center gap-2.5 truncate">
              <Inbox className="w-4 h-4 shrink-0 text-stone-500 dark:text-zinc-400" />
              <span className="truncate">Без папки</span>
            </span>
            <span className="text-xs tabular-nums text-stone-400 dark:text-zinc-500 ml-2">
              {uncategorizedCount}
            </span>
          </button>
        </div>

        {/* Folders section */}
        <div>
          <div className="flex items-center justify-between px-3 mb-2">
            <span className="text-xs font-semibold text-stone-500 dark:text-zinc-400 tracking-wide">
              Папки
            </span>
            <button
              type="button"
              onClick={() => setCreatingFolder((prev) => !prev)}
              className="p-1.5 rounded-md text-stone-500 hover:text-stone-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-stone-200/60 dark:hover:bg-zinc-800/70 transition-colors"
              title="Создать папку"
              aria-label="Создать папку"
            >
              <FolderPlus className="w-4 h-4" />
            </button>
          </div>

          {creatingFolder && (
            <form
              onSubmit={handleCreateSubmit}
              className="mb-2 p-2.5 rounded-xl bg-white dark:bg-[#181A20] border border-stone-200 dark:border-zinc-800 space-y-2.5"
            >
              <input
                type="text"
                autoFocus
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Название папки..."
                className="w-full px-2.5 py-1.5 text-sm rounded-lg bg-stone-50 dark:bg-[#111216] border border-stone-200 dark:border-zinc-700 text-stone-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-600/40"
              />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  {FOLDER_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setNewFolderColor(color)}
                      className={`w-4 h-4 rounded-full transition-transform ${
                        newFolderColor === color
                          ? 'scale-110 ring-2 ring-offset-2 ring-stone-400 dark:ring-offset-[#181A20]'
                          : 'opacity-75 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: color }}
                      aria-label={`Выбрать цвет ${color}`}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setCreatingFolder(false);
                      setNewFolderName('');
                    }}
                    className="p-1 rounded-md text-stone-400 hover:text-stone-700 dark:hover:text-zinc-200"
                    aria-label="Отмена"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="submit"
                    className="px-2.5 py-1 text-xs font-medium rounded-md bg-blue-600 hover:bg-blue-700 text-white whitespace-nowrap shrink-0"
                  >
                    Создать
                  </button>
                </div>
              </div>
            </form>
          )}

          <div className="space-y-0.5">
            {folders.length === 0 ? (
              <p className="px-3 py-2 text-xs text-stone-400 dark:text-zinc-500">
                Папок пока нет
              </p>
            ) : (
              folders.map((folder) => {
                const count = notes.filter((n) => n.folderId === folder.id).length;
                const isSelected = selectedFilter === folder.id;
                const isEditing = editingFolderId === folder.id;

                if (isEditing) {
                  return (
                    <div
                      key={folder.id}
                      className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-white dark:bg-[#181A20] border border-stone-200 dark:border-zinc-700"
                    >
                      <input
                        type="text"
                        autoFocus
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleRenameSubmit(folder.id);
                          if (e.key === 'Escape') setEditingFolderId(null);
                        }}
                        className="flex-1 min-w-0 text-sm bg-transparent text-stone-900 dark:text-zinc-100 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleRenameSubmit(folder.id)}
                        className="p-1 text-blue-600 hover:text-blue-700"
                        aria-label="Сохранить имя папки"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                }

                return (
                  <div
                    key={folder.id}
                    onDragOver={(e) => handleDragOver(e, folder.id)}
                    onDragLeave={() => setDragOverTarget(null)}
                    onDrop={(e) => handleDrop(e, folder.id)}
                    className={`group flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors ${
                      dragOverTarget === folder.id
                        ? 'ring-2 ring-blue-500 bg-blue-50/70 dark:bg-blue-950/30'
                        : isSelected
                        ? 'bg-white dark:bg-[#1B1D24] text-stone-900 dark:text-zinc-100 font-medium shadow-xs'
                        : 'text-stone-600 dark:text-zinc-400 hover:bg-stone-200/50 dark:hover:bg-zinc-800/50 hover:text-stone-900 dark:hover:text-zinc-200'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectFilter(folder.id);
                        onCloseMobile();
                      }}
                      className="flex items-center gap-2.5 flex-1 min-w-0 text-left"
                    >
                      <FolderIcon
                        className="w-4 h-4 shrink-0"
                        style={{ color: folder.accentColor }}
                      />
                      <span className="truncate">{folder.name}</span>
                    </button>

                    <div className="flex items-center gap-1 ml-2 shrink-0">
                      <div className="hidden group-hover:flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingFolderId(folder.id);
                            setEditingName(folder.name);
                          }}
                          className="p-1 rounded text-stone-400 hover:text-stone-700 dark:hover:text-zinc-200"
                          title="Переименовать"
                          aria-label={`Переименовать папку ${folder.name}`}
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteFolder(folder);
                          }}
                          className="p-1 rounded text-stone-400 hover:text-red-600"
                          title="Удалить папку"
                          aria-label={`Удалить папку ${folder.name}`}
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="text-xs tabular-nums text-stone-400 dark:text-zinc-500 group-hover:hidden">
                        {count}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Bottom security / lock bar */}
      <div className="p-3 border-t border-stone-200/80 dark:border-zinc-800/80 space-y-1">
        <button
          type="button"
          onClick={() => {
            onOpenSecurity();
            onCloseMobile();
          }}
          className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm text-stone-700 dark:text-zinc-300 hover:bg-stone-200/60 dark:hover:bg-zinc-800/60 transition-colors"
        >
          <span className="flex items-center gap-2.5 truncate">
            <ShieldCheck className="w-4 h-4 shrink-0 text-blue-600 dark:text-blue-400" />
            <span className="truncate">
              {isDemoMode ? 'Задать пароль' : 'Защита и бэкап'}
            </span>
          </span>
        </button>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block h-full shrink-0">{content}</div>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden flex bg-black/40 backdrop-blur-[1px]"
          onClick={onCloseMobile}
        >
          <div className="h-full" onClick={(e) => e.stopPropagation()}>
            {content}
          </div>
        </div>
      )}
    </>
  );
};
