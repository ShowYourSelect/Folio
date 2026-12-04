import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Menu, ShieldAlert } from 'lucide-react';
import { ConfirmModal } from './components/ConfirmModal';
import { LockScreen } from './components/LockScreen';
import { NoteEditor } from './components/NoteEditor';
import { NoteList } from './components/NoteList';
import { SecurityModal } from './components/SecurityModal';
import { Sidebar } from './components/Sidebar';
import { createEmptyVault, createStarterVault } from './data/demoVault';
import {
  EncryptedEnvelope,
  Folder,
  Note,
  SmartFilter,
  SortMode,
  VaultData,
} from './types/vault';
import {
  createVaultSession,
  decryptVaultEnvelope,
  encryptWithKey,
} from './utils/crypto';
import { getNotePlainSnippet } from './utils/imageUtils';
import {
  clearEncryptedVault,
  downloadEncryptedBackup,
  getAutoLockMinutes,
  getSavedTheme,
  loadEncryptedEnvelope,
  saveAutoLockMinutes,
  saveEncryptedEnvelope,
  saveThemePref,
} from './utils/storage';

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => getSavedTheme());
  const [initializing, setInitializing] = useState(true);
  const [hasExistingVault, setHasExistingVault] = useState(false);

  // Active unlocked session (held strictly in RAM)
  const [vault, setVault] = useState<VaultData | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const sessionKeyRef = useRef<CryptoKey | null>(null);
  const sessionSaltRef = useRef<string | null>(null);

  // Navigation & workspace state
  const [selectedFilter, setSelectedFilter] = useState<SmartFilter | string>('all');
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('updated-desc');
  const [focusMode, setFocusMode] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [mobileView, setMobileView] = useState<'list' | 'editor'>('list');

  // Modals & security preferences
  const [securityOpen, setSecurityOpen] = useState(false);
  const [autoLockMinutes, setAutoLockMinutes] = useState(() => getAutoLockMinutes());
  const [folderToDelete, setFolderToDelete] = useState<Folder | null>(null);
  const [noteToDelete, setNoteToDelete] = useState<Note | null>(null);

  const saveTimerRef = useRef<number | null>(null);

  // Apply light/dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveThemePref(theme);
  }, [theme]);

  // Check IndexedDB for existing encrypted vault on mount
  useEffect(() => {
    let cancelled = false;
    loadEncryptedEnvelope().then((env) => {
      if (cancelled) return;
      setHasExistingVault(Boolean(env));
      setInitializing(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const lockVaultImmediately = useCallback(() => {
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    sessionKeyRef.current = null;
    sessionSaltRef.current = null;
    setVault(null);
    setIsDemoMode(false);
    setSelectedNoteId(null);
    setSecurityOpen(false);
    setFocusMode(false);
  }, []);

  // Keyboard shortcut Ctrl/Cmd + L to lock vault
  useEffect(() => {
    if (!vault) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        lockVaultImmediately();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [vault, lockVaultImmediately]);

  // Auto-lock inactivity timer
  useEffect(() => {
    if (!vault || isDemoMode || autoLockMinutes <= 0) return;

    let timeoutId: number;
    const resetTimer = () => {
      window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(() => {
        lockVaultImmediately();
      }, autoLockMinutes * 60 * 1000);
    };

    resetTimer();
    const events = ['pointerdown', 'keydown', 'mousemove', 'scroll'];
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));
    return () => {
      window.clearTimeout(timeoutId);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [vault, isDemoMode, autoLockMinutes, lockVaultImmediately]);

  // Persist encrypted vault whenever vault changes
  const scheduleEncryptedSave = useCallback(
    (nextVault: VaultData) => {
      if (isDemoMode || !sessionKeyRef.current || !sessionSaltRef.current) return;
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);

      const key = sessionKeyRef.current;
      const salt = sessionSaltRef.current;

      saveTimerRef.current = window.setTimeout(async () => {
        try {
          const envelope = await encryptWithKey(nextVault, key, salt);
          await saveEncryptedEnvelope(envelope);
          setHasExistingVault(true);
        } catch {
          // ignore transient storage errors
        }
      }, 220);
    },
    [isDemoMode]
  );

  const commitVaultUpdate = useCallback(
    (updater: (prev: VaultData) => VaultData) => {
      setVault((prev) => {
        if (!prev) return prev;
        const next = updater(prev);
        scheduleEncryptedSave(next);
        return next;
      });
    },
    [scheduleEncryptedSave]
  );

  // Auth & Vault Lifecycle Handlers
  const handleUnlock = async (password: string) => {
    const envelope = await loadEncryptedEnvelope();
    if (!envelope) {
      setHasExistingVault(false);
      throw new Error('Локальный сейф не найден');
    }
    const { data, key, saltBase64 } = await decryptVaultEnvelope(envelope, password);
    sessionKeyRef.current = key;
    sessionSaltRef.current = saltBase64;
    setIsDemoMode(false);
    setVault(data);
    setSelectedFilter('all');
    setSelectedNoteId(data.notes[0]?.id ?? null);
  };

  const handleCreateVault = async (password: string, withStarterSample: boolean) => {
    const initialData = withStarterSample
      ? createStarterVault()
      : createEmptyVault();
    const { key, saltBase64, envelope } = await createVaultSession(
      initialData,
      password
    );
    await saveEncryptedEnvelope(envelope);
    sessionKeyRef.current = key;
    sessionSaltRef.current = saltBase64;
    setHasExistingVault(true);
    setIsDemoMode(false);
    setVault(initialData);
    setSelectedFilter('all');
    setSelectedNoteId(initialData.notes[0]?.id ?? null);
  };

  const handleImportEnvelope = async (
    envelope: EncryptedEnvelope,
    password: string
  ) => {
    const { data, key, saltBase64 } = await decryptVaultEnvelope(envelope, password);
    await saveEncryptedEnvelope(envelope);
    sessionKeyRef.current = key;
    sessionSaltRef.current = saltBase64;
    setHasExistingVault(true);
    setIsDemoMode(false);
    setVault(data);
    setSelectedFilter('all');
    setSelectedNoteId(data.notes[0]?.id ?? null);
  };

  const handleResetVault = async () => {
    await clearEncryptedVault();
    setHasExistingVault(false);
    lockVaultImmediately();
  };

  const handleEnterDemo = () => {
    const demo = createStarterVault();
    sessionKeyRef.current = null;
    sessionSaltRef.current = null;
    setIsDemoMode(true);
    setVault(demo);
    setSelectedFilter('all');
    setSelectedNoteId(demo.notes[0]?.id ?? null);
  };

  const handleExportBackup = async () => {
    if (!vault || !sessionKeyRef.current || !sessionSaltRef.current) return;
    const envelope = await encryptWithKey(
      vault,
      sessionKeyRef.current,
      sessionSaltRef.current
    );
    await saveEncryptedEnvelope(envelope);
    downloadEncryptedBackup(envelope);
  };

  const handleChangePassword = async (oldPassword: string, newPassword: string) => {
    const currentEnv = await loadEncryptedEnvelope();
    if (!currentEnv) throw new Error('Хранилище не найдено');
    await decryptVaultEnvelope(currentEnv, oldPassword);
    if (!vault) throw new Error('Нет активной сессии');

    const { key, saltBase64, envelope } = await createVaultSession(
      vault,
      newPassword
    );
    await saveEncryptedEnvelope(envelope);
    sessionKeyRef.current = key;
    sessionSaltRef.current = saltBase64;
  };

  const handleConvertDemoToVault = async (password: string) => {
    if (!vault) return;
    const { key, saltBase64, envelope } = await createVaultSession(vault, password);
    await saveEncryptedEnvelope(envelope);
    sessionKeyRef.current = key;
    sessionSaltRef.current = saltBase64;
    setHasExistingVault(true);
    setIsDemoMode(false);
  };

  // Folder & Note Operations
  const handleCreateFolder = (name: string, accentColor: string) => {
    const newFolder: Folder = {
      id: `folder-${Date.now()}`,
      name,
      accentColor,
      createdAt: Date.now(),
    };
    commitVaultUpdate((prev) => ({
      ...prev,
      folders: [...prev.folders, newFolder],
    }));
    setSelectedFilter(newFolder.id);
  };

  const handleRenameFolder = (folderId: string, newName: string) => {
    commitVaultUpdate((prev) => ({
      ...prev,
      folders: prev.folders.map((f) =>
        f.id === folderId ? { ...f, name: newName } : f
      ),
    }));
  };

  const handleConfirmDeleteFolder = () => {
    if (!folderToDelete) return;
    const targetId = folderToDelete.id;
    commitVaultUpdate((prev) => ({
      ...prev,
      folders: prev.folders.filter((f) => f.id !== targetId),
      notes: prev.notes.map((n) =>
        n.folderId === targetId ? { ...n, folderId: null } : n
      ),
    }));
    if (selectedFilter === targetId) {
      setSelectedFilter('all');
    }
    setFolderToDelete(null);
  };

  const handleCreateNote = () => {
    const folderId =
      selectedFilter !== 'all' &&
      selectedFilter !== 'favorites' &&
      selectedFilter !== 'uncategorized'
        ? selectedFilter
        : null;

    const now = Date.now();
    const newNote: Note = {
      id: `note-${now}`,
      folderId,
      title: '',
      defaultFont: 'manrope',
      defaultSize: 16,
      isFavorite: selectedFilter === 'favorites',
      createdAt: now,
      updatedAt: now,
      sections: [
        {
          id: `sec-${now}`,
          type: 'text',
          html: '',
        },
      ],
    };

    commitVaultUpdate((prev) => ({
      ...prev,
      notes: [newNote, ...prev.notes],
    }));
    setSelectedNoteId(newNote.id);
    setMobileView('editor');
  };

  const handleUpdateNote = (updated: Note) => {
    commitVaultUpdate((prev) => ({
      ...prev,
      notes: prev.notes.map((n) => (n.id === updated.id ? updated : n)),
    }));
  };

  const handleToggleFavorite = (noteId: string) => {
    commitVaultUpdate((prev) => ({
      ...prev,
      notes: prev.notes.map((n) =>
        n.id === noteId
          ? { ...n, isFavorite: !n.isFavorite, updatedAt: Date.now() }
          : n
      ),
    }));
  };

  const handleMoveNoteToFolder = (noteId: string, folderId: string | null) => {
    commitVaultUpdate((prev) => ({
      ...prev,
      notes: prev.notes.map((n) =>
        n.id === noteId ? { ...n, folderId, updatedAt: Date.now() } : n
      ),
    }));
  };

  const handleConfirmDeleteNote = () => {
    if (!noteToDelete) return;
    const delId = noteToDelete.id;
    let nextId: string | null = null;
    commitVaultUpdate((prev) => {
      const remaining = prev.notes.filter((n) => n.id !== delId);
      if (selectedNoteId === delId) {
        nextId = remaining[0]?.id ?? null;
      } else {
        nextId = selectedNoteId;
      }
      return { ...prev, notes: remaining };
    });
    setSelectedNoteId(nextId);
    setNoteToDelete(null);
    setMobileView('list');
  };

  // Filtered & sorted notes
  const { visibleNotes, currentCollectionTitle } = useMemo(() => {
    if (!vault) {
      return { visibleNotes: [], currentCollectionTitle: 'Все заметки' };
    }

    let title = 'Все заметки';
    let filtered = vault.notes;

    if (selectedFilter === 'favorites') {
      title = 'Избранное';
      filtered = filtered.filter((n) => n.isFavorite);
    } else if (selectedFilter === 'uncategorized') {
      title = 'Без папки';
      filtered = filtered.filter((n) => !n.folderId);
    } else if (selectedFilter !== 'all') {
      const folder = vault.folders.find((f) => f.id === selectedFilter);
      title = folder ? folder.name : 'Папка';
      filtered = filtered.filter((n) => n.folderId === selectedFilter);
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      filtered = filtered.filter(
        (n) =>
          n.title.toLowerCase().includes(q) ||
          getNotePlainSnippet(n).toLowerCase().includes(q)
      );
    }

    const sorted = [...filtered].sort((a, b) => {
      if (sortMode === 'updated-desc') return b.updatedAt - a.updatedAt;
      if (sortMode === 'created-desc') return b.createdAt - a.createdAt;
      if (sortMode === 'title-asc') {
        return (a.title || 'Без названия').localeCompare(
          b.title || 'Без названия',
          'ru'
        );
      }
      if (sortMode === 'favorites-first') {
        if (a.isFavorite !== b.isFavorite) return a.isFavorite ? -1 : 1;
        return b.updatedAt - a.updatedAt;
      }
      return 0;
    });

    return { visibleNotes: sorted, currentCollectionTitle: title };
  }, [vault, selectedFilter, searchQuery, sortMode]);

  const activeNote = useMemo(
    () => vault?.notes.find((n) => n.id === selectedNoteId) ?? null,
    [vault, selectedNoteId]
  );

  if (initializing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF9F6] dark:bg-[#0D0E11] text-stone-500 dark:text-zinc-400 text-sm">
        Инициализация...
      </div>
    );
  }

  if (!vault) {
    return (
      <LockScreen
        hasExistingVault={hasExistingVault}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
        onUnlock={handleUnlock}
        onCreateVault={handleCreateVault}
        onImportEnvelope={handleImportEnvelope}
        onResetVault={handleResetVault}
        onEnterDemo={handleEnterDemo}
      />
    );
  }

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#FAF9F6] dark:bg-[#0D0E11] text-stone-900 dark:text-zinc-100">
      {/* Compact Demo Banner if user is testing Demo Mode */}
      {isDemoMode && (
        <div className="px-4 py-1.5 bg-blue-600 text-white text-xs flex items-center justify-between gap-3 shrink-0">
          <span className="flex items-center gap-2 truncate">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              Демо-режим: изменения не сохраняются после закрытия вкладки.
            </span>
          </span>
          <button
            type="button"
            onClick={() => setSecurityOpen(true)}
            className="px-2.5 py-1 rounded bg-white/15 hover:bg-white/25 font-medium whitespace-nowrap shrink-0 transition-colors"
          >
            Задать пароль и сохранить
          </button>
        </div>
      )}

      {/* Mobile Header (only on < lg when in list view) */}
      <div className="lg:hidden flex items-center justify-between px-4 py-2.5 border-b border-stone-200 dark:border-zinc-800 bg-[#F4F3EF] dark:bg-[#111216] shrink-0">
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(true)}
          className="inline-flex items-center gap-2 text-sm font-medium text-stone-800 dark:text-zinc-200"
        >
          <Menu className="w-4 h-4" />
          <span>Папки</span>
        </button>
        <span
          className="text-lg font-semibold tracking-tight"
          style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
        >
          Folio
        </span>
      </div>

      {/* Main 3-pane workspace */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {!focusMode && (
          <Sidebar
            folders={vault.folders}
            notes={vault.notes}
            selectedFilter={selectedFilter}
            onSelectFilter={(filter) => {
              setSelectedFilter(filter);
              setMobileView('list');
            }}
            onCreateFolder={handleCreateFolder}
            onRenameFolder={handleRenameFolder}
            onDeleteFolder={(folder) => setFolderToDelete(folder)}
            onDropNoteToFolder={handleMoveNoteToFolder}
            onOpenSecurity={() => setSecurityOpen(true)}
            onLockVault={lockVaultImmediately}
            theme={theme}
            onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
            isDemoMode={isDemoMode}
            mobileOpen={mobileSidebarOpen}
            onCloseMobile={() => setMobileSidebarOpen(false)}
          />
        )}

        {!focusMode && (
          <div
            className={`${
              mobileView === 'list' ? 'flex' : 'hidden md:flex'
            } w-full md:w-auto h-full shrink-0`}
          >
            <NoteList
              title={currentCollectionTitle}
              notes={visibleNotes}
              folders={vault.folders}
              selectedNoteId={selectedNoteId}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              sortMode={sortMode}
              onSortChange={setSortMode}
              onSelectNote={(id) => {
                setSelectedNoteId(id);
                setMobileView('editor');
              }}
              onCreateNote={handleCreateNote}
              onToggleFavorite={handleToggleFavorite}
              showFolderLabel={
                selectedFilter === 'all' || selectedFilter === 'favorites'
              }
            />
          </div>
        )}

        <div
          className={`${
            mobileView === 'editor' || focusMode ? 'flex' : 'hidden md:flex'
          } flex-1 min-w-0 h-full`}
        >
          <NoteEditor
            note={activeNote}
            folders={vault.folders}
            focusMode={focusMode}
            onToggleFocusMode={() => setFocusMode((f) => !f)}
            onUpdateNote={handleUpdateNote}
            onDeleteNote={(note) => setNoteToDelete(note)}
            onCreateNote={handleCreateNote}
            onBackMobile={() => setMobileView('list')}
          />
        </div>
      </div>

      {/* Security & Backup Modal */}
      <SecurityModal
        open={securityOpen}
        isDemoMode={isDemoMode}
        autoLockMinutes={autoLockMinutes}
        onChangeAutoLock={(mins) => {
          setAutoLockMinutes(mins);
          saveAutoLockMinutes(mins);
        }}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportEnvelope}
        onChangePassword={handleChangePassword}
        onConvertDemoToVault={handleConvertDemoToVault}
        onLockNow={lockVaultImmediately}
        onClose={() => setSecurityOpen(false)}
      />

      {/* Delete Folder Confirmation */}
      <ConfirmModal
        open={Boolean(folderToDelete)}
        title={`Удалить папку «${folderToDelete?.name ?? ''}»?`}
        description="Папка будет удалена, а все заметки из неё аккуратно перейдут в раздел «Без папки» и не потеряются."
        confirmLabel="Удалить папку"
        destructive
        onConfirm={handleConfirmDeleteFolder}
        onCancel={() => setFolderToDelete(null)}
      />

      {/* Delete Note Confirmation */}
      <ConfirmModal
        open={Boolean(noteToDelete)}
        title="Удалить эту заметку?"
        description={`Заметка «${
          noteToDelete?.title.trim() || 'Без названия'
        }» будет удалена без возможности восстановления.`}
        confirmLabel="Удалить"
        destructive
        onConfirm={handleConfirmDeleteNote}
        onCancel={() => setNoteToDelete(null)}
      />
    </div>
  );
}
