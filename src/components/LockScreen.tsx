import React, { useRef, useState } from 'react';
import {
  Eye,
  EyeOff,
  FileUp,
  KeyRound,
  Lock,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { EncryptedEnvelope } from '../types/vault';
import { evaluatePasswordStrength } from '../utils/crypto';
import { ConfirmModal } from './ConfirmModal';

interface LockScreenProps {
  hasExistingVault: boolean;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onUnlock: (password: string) => Promise<void>;
  onCreateVault: (password: string, withStarterSample: boolean) => Promise<void>;
  onImportEnvelope: (envelope: EncryptedEnvelope, password: string) => Promise<void>;
  onResetVault: () => Promise<void>;
  onEnterDemo: () => void;
}

export const LockScreen: React.FC<LockScreenProps> = ({
  hasExistingVault,
  theme,
  onToggleTheme,
  onUnlock,
  onCreateVault,
  onImportEnvelope,
  onResetVault,
  onEnterDemo,
}) => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [withStarter, setWithStarter] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);

  const [pendingImportEnvelope, setPendingImportEnvelope] =
    useState<EncryptedEnvelope | null>(null);
  const [importPassword, setImportPassword] = useState('');
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const strength = evaluatePasswordStrength(password);

  const handleKeyEvent = (e: React.KeyboardEvent) => {
    setCapsLockOn(e.getModifierState('CapsLock'));
  };

  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) {
      setError('Введите мастер-пароль');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onUnlock(password);
      setPassword('');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Неверный мастер-пароль'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 4) {
      setError('Пароль должен содержать минимум 4 символа');
      return;
    }
    if (password !== confirmPassword) {
      setError('Пароли не совпадают');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onCreateVault(password, withStarter);
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Не удалось создать хранилище'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleFileSelected = async (file: File) => {
    setError(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as EncryptedEnvelope;
      if (parsed.version !== 1 || parsed.cipher !== 'AES-256-GCM') {
        setError('Файл не является корректной резервной копией .folio');
        return;
      }
      setPendingImportEnvelope(parsed);
      setImportPassword('');
    } catch {
      setError('Не удалось прочитать файл резервной копии');
    }
  };

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingImportEnvelope) return;
    setBusy(true);
    setError(null);
    try {
      await onImportEnvelope(pendingImportEnvelope, importPassword);
      setPendingImportEnvelope(null);
      setImportPassword('');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Неверный пароль для этого бэкапа'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col bg-[#FAF9F6] dark:bg-[#0D0E11] text-stone-900 dark:text-zinc-100">
      {/* Minimal Top Bar */}
      <header className="w-full max-w-5xl mx-auto px-6 py-5 flex items-center justify-between gap-8">
        <span
          className="text-2xl font-semibold tracking-tight whitespace-nowrap shrink-0"
          style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
        >
          Folio
        </span>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            className="p-2 rounded-lg text-stone-500 hover:text-stone-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-stone-200/60 dark:hover:bg-zinc-800/70 transition-colors"
            aria-label={theme === 'light' ? 'Тёмная тема' : 'Светлая тема'}
          >
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
          {!hasExistingVault && (
            <button
              type="button"
              onClick={onEnterDemo}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-stone-300 dark:border-zinc-700 text-stone-700 dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
            >
              Демо-режим
            </button>
          )}
        </div>
      </header>

      <input
        ref={fileInputRef}
        type="file"
        accept=".folio,application/json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFileSelected(f);
          e.target.value = '';
        }}
      />

      <main className="flex-1 flex items-center justify-center px-6 py-8">
        {pendingImportEnvelope ? (
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#14151A] border border-stone-200 dark:border-zinc-800 p-7 shadow-sm space-y-5">
            <div>
              <h1 className="text-xl font-semibold tracking-tight">
                Расшифровать резервную копию
              </h1>
              <p className="mt-1.5 text-sm text-stone-500 dark:text-zinc-400">
                Введите мастер-пароль, которым был зашифрован этот файл .folio.
              </p>
            </div>

            <form onSubmit={handleImportSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="import-pass"
                  className="block text-xs font-semibold text-stone-600 dark:text-zinc-300 mb-1.5"
                >
                  Мастер-пароль бэкапа
                </label>
                <input
                  id="import-pass"
                  type="password"
                  autoFocus
                  value={importPassword}
                  onChange={(e) => setImportPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-stone-50 dark:bg-[#1B1D24] border border-stone-200 dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-blue-600/40"
                />
              </div>

              {error && (
                <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
              )}

              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setPendingImportEnvelope(null);
                    setError(null);
                  }}
                  className="px-4 py-2 text-sm font-medium rounded-lg text-stone-600 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800 whitespace-nowrap"
                >
                  Назад
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white whitespace-nowrap"
                >
                  {busy ? 'Расшифровка...' : 'Импортировать'}
                </button>
              </div>
            </form>
          </div>
        ) : hasExistingVault ? (
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#14151A] border border-stone-200 dark:border-zinc-800 p-7 shadow-sm space-y-6">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-100 dark:border-blue-900/50 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl font-semibold tracking-tight">
                  Сейф заблокирован
                </h1>
                <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">
                  Локальное шифрование AES-256-GCM
                </p>
              </div>
            </div>

            <form onSubmit={handleUnlockSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="unlock-password"
                  className="block text-xs font-semibold text-stone-600 dark:text-zinc-300 mb-1.5"
                >
                  Мастер-пароль
                </label>
                <div className="relative">
                  <input
                    id="unlock-password"
                    type={showPassword ? 'text' : 'password'}
                    autoFocus
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyUp={handleKeyEvent}
                    onKeyDown={handleKeyEvent}
                    placeholder="Введите пароль..."
                    className="w-full pl-3.5 pr-10 py-2.5 text-sm rounded-xl bg-stone-50 dark:bg-[#1B1D24] border border-stone-200 dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-blue-600/40"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="p-1.5 text-stone-400 hover:text-stone-700 dark:hover:text-zinc-200 absolute right-2 top-1/2 -translate-y-1/2"
                    aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
                {capsLockOn && (
                  <p className="mt-1.5 text-xs text-amber-600 dark:text-amber-400">
                    Включён Caps Lock
                  </p>
                )}
              </div>

              {error && (
                <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 px-4 text-sm font-medium rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white transition-colors whitespace-nowrap"
              >
                {busy ? 'Расшифровка...' : 'Открыть блокнот'}
              </button>
            </form>

            <div className="pt-4 border-t border-stone-200/80 dark:border-zinc-800/80 flex items-center justify-between gap-3 text-xs">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-100 whitespace-nowrap"
              >
                <FileUp className="w-3.5 h-3.5" />
                <span>Импорт .folio</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmResetOpen(true)}
                className="text-stone-400 hover:text-red-600 transition-colors whitespace-nowrap"
              >
                Сбросить сейф
              </button>
            </div>
          </div>
        ) : (
          <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Editorial overview */}
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-blue-600 dark:text-blue-400">
                <ShieldCheck className="w-4 h-4" />
                <span>Zero-Knowledge шифрование для публичного GitHub</span>
              </div>

              <h1
                className="text-3xl sm:text-4xl font-semibold tracking-tight leading-[1.15] text-balance"
                style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
              >
                Приватный блокнот, который можно смело размещать на GitHub
              </h1>

              <p className="text-sm sm:text-base text-stone-600 dark:text-zinc-400 leading-relaxed">
                Создавайте папки, оформляйте текст шрифтами и цветами, вставляйте фотографии с обтеканием слева, справа или в центре страницы.
              </p>

              <div className="pt-2 space-y-3 border-t border-stone-200 dark:border-zinc-800 text-xs sm:text-sm text-stone-600 dark:text-zinc-400">
                <p>
                  <strong className="font-semibold text-stone-900 dark:text-zinc-200">
                    Никаких заметок в коде:
                  </strong>{' '}
                  публичный репозиторий содержит только интерфейс приложения.
                </p>
                <p>
                  <strong className="font-semibold text-stone-900 dark:text-zinc-200">
                    AES-256-GCM в браузере:
                  </strong>{' '}
                  все записи и фото шифруются вашим мастер-паролем и хранятся локально.
                </p>
                <p>
                  <strong className="font-semibold text-stone-900 dark:text-zinc-200">
                    Портативный бэкап .folio:
                  </strong>{' '}
                  переносите зашифрованный архив на любые устройства.
                </p>
              </div>
            </div>

            {/* Setup vault card */}
            <div className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#14151A] border border-stone-200 dark:border-zinc-800 p-6 sm:p-7 shadow-sm space-y-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-100 dark:border-blue-900/50 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold tracking-tight">
                    Создать личный сейф
                  </h2>
                  <p className="text-xs text-stone-500 dark:text-zinc-400">
                    Пароль не сохраняется — запомните его надёжно
                  </p>
                </div>
              </div>

              <form onSubmit={handleCreateSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="setup-pass"
                    className="block text-xs font-semibold text-stone-600 dark:text-zinc-300 mb-1.5"
                  >
                    Мастер-пароль
                  </label>
                  <div className="relative">
                    <input
                      id="setup-pass"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onKeyUp={handleKeyEvent}
                      placeholder="Придумайте надёжный пароль..."
                      className="w-full pl-3.5 pr-10 py-2.5 text-sm rounded-xl bg-stone-50 dark:bg-[#1B1D24] border border-stone-200 dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-blue-600/40"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="p-1.5 text-stone-400 hover:text-stone-700 dark:hover:text-zinc-200 absolute right-2 top-1/2 -translate-y-1/2"
                      aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  {password && (
                    <div className="mt-2 space-y-1">
                      <div className="grid grid-cols-4 gap-1.5">
                        {[1, 2, 3, 4].map((step) => (
                          <div
                            key={step}
                            className={`h-1 rounded-full transition-colors ${
                              strength.score >= step
                                ? strength.score <= 1
                                  ? 'bg-red-500'
                                  : strength.score === 2
                                  ? 'bg-amber-500'
                                  : 'bg-emerald-500'
                                : 'bg-stone-200 dark:bg-zinc-800'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="block text-[11px] text-stone-500 dark:text-zinc-400">
                        {strength.label}
                      </span>
                    </div>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="setup-confirm"
                    className="block text-xs font-semibold text-stone-600 dark:text-zinc-300 mb-1.5"
                  >
                    Повторите пароль
                  </label>
                  <input
                    id="setup-confirm"
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Повторите мастер-пароль..."
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-stone-50 dark:bg-[#1B1D24] border border-stone-200 dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-blue-600/40"
                  />
                </div>

                <label className="flex items-center gap-2.5 text-xs text-stone-600 dark:text-zinc-400 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={withStarter}
                    onChange={(e) => setWithStarter(e.target.checked)}
                    className="rounded border-stone-300 accent-blue-600"
                  />
                  <span>Добавить пример заметки с умным обтеканием фото</span>
                </label>

                {error && (
                  <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-2.5 px-4 text-sm font-medium rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white transition-colors whitespace-nowrap"
                >
                  {busy ? 'Создание сейфа...' : 'Создать защищённый блокнот'}
                </button>
              </form>

              <div className="pt-4 border-t border-stone-200/80 dark:border-zinc-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-100 whitespace-nowrap"
                >
                  <FileUp className="w-3.5 h-3.5" />
                  <span>Восстановить из .folio</span>
                </button>
                <button
                  type="button"
                  onClick={onEnterDemo}
                  className="text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
                >
                  Попробовать без пароля →
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      <ConfirmModal
        open={confirmResetOpen}
        title="Сбросить локальный сейф?"
        description="Все зашифрованные заметки и папки в этом браузере будут безвозвратно удалены. Если у вас есть резервная копия .folio, вы сможете импортировать её позже."
        confirmLabel="Удалить сейф"
        destructive
        onConfirm={async () => {
          setConfirmResetOpen(false);
          await onResetVault();
          setPassword('');
          setError(null);
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </div>
  );
};
