import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  KeyRound,
  Lock,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { EncryptedEnvelope } from '../types/vault';

interface SecurityModalProps {
  open: boolean;
  isDemoMode: boolean;
  autoLockMinutes: number;
  onChangeAutoLock: (minutes: number) => void;
  onExportBackup: () => Promise<void>;
  onImportBackup: (envelope: EncryptedEnvelope, password: string) => Promise<void>;
  onChangePassword: (oldPassword: string, newPassword: string) => Promise<void>;
  onConvertDemoToVault: (password: string) => Promise<void>;
  onLockNow: () => void;
  onClose: () => void;
}

export const SecurityModal: React.FC<SecurityModalProps> = ({
  open,
  isDemoMode,
  autoLockMinutes,
  onChangeAutoLock,
  onExportBackup,
  onImportBackup,
  onChangePassword,
  onConvertDemoToVault,
  onLockNow,
  onClose,
}) => {
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [pendingImport, setPendingImport] = useState<EncryptedEnvelope | null>(null);
  const [importPass, setImportPass] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setOldPass('');
    setNewPass('');
    setConfirmPass('');
    setStatusMsg(null);
    setErrorMsg(null);
    setPendingImport(null);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);

    if (newPass.length < 4) {
      setErrorMsg('Новый пароль должен содержать минимум 4 символа');
      return;
    }
    if (newPass !== confirmPass) {
      setErrorMsg('Новые пароли не совпадают');
      return;
    }

    setBusy(true);
    try {
      if (isDemoMode) {
        await onConvertDemoToVault(newPass);
        setStatusMsg('Демо-заметки сохранены в зашифрованный сейф!');
      } else {
        await onChangePassword(oldPass, newPass);
        setStatusMsg('Мастер-пароль успешно обновлён, хранилище перешифровано.');
      }
      setOldPass('');
      setNewPass('');
      setConfirmPass('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Не удалось обновить пароль'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleFilePick = async (file: File) => {
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as EncryptedEnvelope;
      if (parsed.version !== 1 || parsed.cipher !== 'AES-256-GCM') {
        setErrorMsg('Некорректный формат файла .folio');
        return;
      }
      setPendingImport(parsed);
      setImportPass('');
    } catch {
      setErrorMsg('Не удалось прочитать файл');
    }
  };

  const handleConfirmImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingImport) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await onImportBackup(pendingImport, importPass);
      setPendingImport(null);
      setImportPass('');
      setStatusMsg('Резервная копия успешно восстановлена.');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Неверный пароль резервной копии'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="security-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#14151A] border border-stone-200 dark:border-zinc-800 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-stone-200 dark:border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h2
              id="security-modal-title"
              className="text-lg font-semibold text-stone-900 dark:text-zinc-100 tracking-tight"
            >
              Защита заметок и резервные копии
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-800"
            aria-label="Закрыть"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* How GitHub protection works */}
          <div className="p-4 rounded-xl bg-stone-50 dark:bg-[#191B22] border border-stone-200/80 dark:border-zinc-800 space-y-2 text-xs text-stone-600 dark:text-zinc-400 leading-relaxed">
            <div className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
              Почему ваши заметки недоступны посторонним на GitHub
            </div>
            <p>
              Публичный репозиторий GitHub Pages содержит только пустой интерфейс приложения. Все папки, тексты и фотографии шифруются прямо в вашем браузере алгоритмом <strong>AES-256-GCM</strong> с ключом на базе <strong>PBKDF2 (310 000 итераций)</strong>.
            </p>
            <p>
              Мастер-пароль нигде не сохраняется — без него любой посетитель вашего сайта увидит только экран входа.
            </p>
          </div>

          {/* Backup export/import */}
          {!isDemoMode && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
                Портативный зашифрованный бэкап (.folio)
              </h3>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={async () => {
                    setErrorMsg(null);
                    await onExportBackup();
                    setStatusMsg('Зашифрованный файл .folio скачан.');
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-stone-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-stone-800 dark:hover:bg-zinc-200 transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Скачать зашифрованный бэкап</span>
                </button>

                <input
                  ref={fileRef}
                  type="file"
                  accept=".folio,application/json"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFilePick(f);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border border-stone-300 dark:border-zinc-700 text-stone-700 dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Импортировать .folio</span>
                </button>
              </div>

              {pendingImport && (
                <form
                  onSubmit={handleConfirmImport}
                  className="mt-3 p-4 rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/50 dark:bg-blue-950/20 flex flex-wrap items-end gap-3"
                >
                  <div className="flex-1 min-w-[200px]">
                    <label className="block text-xs font-medium text-stone-700 dark:text-zinc-300 mb-1">
                      Пароль для импортируемого бэкапа
                    </label>
                    <input
                      type="password"
                      value={importPass}
                      onChange={(e) => setImportPass(e.target.value)}
                      placeholder="Введите пароль файла..."
                      className="w-full px-3 py-1.5 text-sm rounded-lg bg-white dark:bg-[#14151A] border border-stone-200 dark:border-zinc-700"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white whitespace-nowrap"
                  >
                    Расшифровать и заменить
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Auto-lock & Instant lock */}
          {!isDemoMode && (
            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-stone-200 dark:border-zinc-800">
              <div>
                <div className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
                  Автоблокировка при бездействии
                </div>
                <div className="text-xs text-stone-500 dark:text-zinc-400">
                  Очищает ключ из памяти, если вы отошли от экрана
                </div>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={autoLockMinutes}
                  onChange={(e) => onChangeAutoLock(Number(e.target.value))}
                  aria-label="Таймер автоблокировки"
                  className="px-3 py-1.5 text-xs font-medium rounded-lg bg-stone-50 dark:bg-[#1B1D24] border border-stone-200 dark:border-zinc-700"
                >
                  <option value={5}>Через 5 минут</option>
                  <option value={15}>Через 15 минут</option>
                  <option value={30}>Через 30 минут</option>
                  <option value={0}>Отключена</option>
                </select>
                <button
                  type="button"
                  onClick={onLockNow}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-stone-300 dark:border-zinc-700 hover:bg-stone-100 dark:hover:bg-zinc-800 whitespace-nowrap"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Заблокировать</span>
                </button>
              </div>
            </div>
          )}

          {/* Change password or Save Demo with password */}
          <form
            onSubmit={handlePasswordSubmit}
            className="pt-4 border-t border-stone-200 dark:border-zinc-800 space-y-3"
          >
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-stone-500" />
              <h3 className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
                {isDemoMode
                  ? 'Задать мастер-пароль и сохранить заметки'
                  : 'Сменить мастер-пароль'}
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {!isDemoMode && (
                <input
                  type="password"
                  value={oldPass}
                  onChange={(e) => setOldPass(e.target.value)}
                  placeholder="Текущий пароль"
                  className="px-3 py-2 text-sm rounded-lg bg-stone-50 dark:bg-[#1B1D24] border border-stone-200 dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
                />
              )}
              <input
                type="password"
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                placeholder="Новый пароль"
                className="px-3 py-2 text-sm rounded-lg bg-stone-50 dark:bg-[#1B1D24] border border-stone-200 dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
              />
              <input
                type="password"
                value={confirmPass}
                onChange={(e) => setConfirmPass(e.target.value)}
                placeholder="Повторите новый"
                className="px-3 py-2 text-sm rounded-lg bg-stone-50 dark:bg-[#1B1D24] border border-stone-200 dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
              />
            </div>

            {errorMsg && (
              <p className="text-xs text-red-600 dark:text-red-400">{errorMsg}</p>
            )}
            {statusMsg && (
              <p className="text-xs text-emerald-600 dark:text-emerald-400">
                {statusMsg}
              </p>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white transition-colors whitespace-nowrap"
              >
                {busy
                  ? 'Шифрование...'
                  : isDemoMode
                  ? 'Зашифровать и сохранить'
                  : 'Обновить пароль'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
