import { EncryptedEnvelope, VaultData } from '../types/vault';

const PBKDF2_ITERATIONS = 310000;

export class InvalidPasswordError extends Error {
  constructor(message = 'Неверный мастер-пароль или повреждённые данные') {
    super(message);
    this.name = 'InvalidPasswordError';
  }
}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function fromBase64(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

export async function deriveAesKey(
  password: string,
  salt: Uint8Array,
  iterations = PBKDF2_ITERATIONS
): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: toArrayBuffer(salt),
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    {
      name: 'AES-GCM',
      length: 256,
    },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function createVaultSession(
  data: VaultData,
  password: string
): Promise<{ key: CryptoKey; saltBase64: string; envelope: EncryptedEnvelope }> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await deriveAesKey(password, salt, PBKDF2_ITERATIONS);
  const saltBase64 = toBase64(salt);
  const envelope = await encryptWithKey(data, key, saltBase64);
  return { key, saltBase64, envelope };
}

export async function encryptWithKey(
  data: VaultData,
  key: CryptoKey,
  saltBase64: string
): Promise<EncryptedEnvelope> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoder = new TextEncoder();
  const plaintext = encoder.encode(JSON.stringify(data));

  const encryptedBuffer = await crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv: toArrayBuffer(iv),
    },
    key,
    plaintext
  );

  return {
    version: 1,
    kdf: 'PBKDF2-SHA256',
    iterations: PBKDF2_ITERATIONS,
    cipher: 'AES-256-GCM',
    salt: saltBase64,
    iv: toBase64(iv),
    ciphertext: toBase64(new Uint8Array(encryptedBuffer)),
    updatedAt: Date.now(),
  };
}

export async function decryptVaultEnvelope(
  envelope: EncryptedEnvelope,
  password: string
): Promise<{ data: VaultData; key: CryptoKey; saltBase64: string }> {
  if (
    !envelope ||
    envelope.version !== 1 ||
    envelope.cipher !== 'AES-256-GCM' ||
    !envelope.salt ||
    !envelope.iv ||
    !envelope.ciphertext
  ) {
    throw new InvalidPasswordError('Некорректный формат зашифрованного файла');
  }

  const salt = fromBase64(envelope.salt);
  const iv = fromBase64(envelope.iv);
  const ciphertext = fromBase64(envelope.ciphertext);
  const iterations = envelope.iterations || PBKDF2_ITERATIONS;

  const key = await deriveAesKey(password, salt, iterations);

  try {
    const decryptedBuffer = await crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: toArrayBuffer(iv),
      },
      key,
      toArrayBuffer(ciphertext)
    );

    const decoder = new TextDecoder();
    const jsonString = decoder.decode(decryptedBuffer);
    const parsed = JSON.parse(jsonString) as VaultData;

    if (!Array.isArray(parsed.folders) || !Array.isArray(parsed.notes)) {
      throw new InvalidPasswordError('Структура данных повреждена');
    }

    return {
      data: parsed,
      key,
      saltBase64: envelope.salt,
    };
  } catch (err) {
    if (err instanceof InvalidPasswordError) {
      throw err;
    }
    throw new InvalidPasswordError('Неверный мастер-пароль');
  }
}

export function evaluatePasswordStrength(password: string): {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
} {
  if (!password) return { score: 0, label: 'Введите пароль' };
  let score = 0;
  if (password.length >= 6) score++;
  if (password.length >= 10) score++;
  if (/[A-ZА-Я]/.test(password) && /[a-zа-я]/.test(password)) score++;
  if (/[0-9]/.test(password) && /[^A-Za-zА-Яа-я0-9]/.test(password)) score++;

  const clamped = Math.min(4, Math.max(1, score)) as 1 | 2 | 3 | 4;
  const labels: Record<1 | 2 | 3 | 4, string> = {
    1: 'Слабый пароль',
    2: 'Средний пароль',
    3: 'Надёжный пароль',
    4: 'Отличная защита',
  };
  return { score: clamped, label: labels[clamped] };
}
