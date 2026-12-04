import { ImageFrameStyle, ImageLayoutMode, Note } from '../types/vault';

export async function compressImageFile(file: File, maxDimension = 1600): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Не удалось прочитать изображение'));
    reader.onload = () => {
      const result = reader.result as string;
      const img = new Image();
      img.onerror = () => reject(new Error('Повреждённый формат изображения'));
      img.onload = () => {
        let { width, height } = img;
        if (width <= maxDimension && height <= maxDimension && file.size < 450_000) {
          resolve(result);
          return;
        }
        const ratio = Math.min(maxDimension / width, maxDimension / height, 1);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/webp', 0.85);
        resolve(compressed.startsWith('data:image/webp') ? compressed : canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export function buildFigureHtml(params: {
  figureId: string;
  src: string;
  layout: Exclude<ImageLayoutMode, 'center-surround'>;
  widthPercent: number;
  frameStyle: ImageFrameStyle;
  caption: string;
}): string {
  const { figureId, src, layout, widthPercent, frameStyle, caption } = params;
  const safeWidth = layout === 'full' ? 100 : Math.min(100, Math.max(20, widthPercent));
  const radiusClass =
    frameStyle === 'clean'
      ? 'rounded-none'
      : frameStyle === 'rounded'
      ? 'rounded-xl'
      : 'rounded-lg';

  const frameWrapperClass =
    frameStyle === 'editorial'
      ? 'p-2.5 bg-white dark:bg-[#191B22] border border-stone-200 dark:border-zinc-800 shadow-sm'
      : '';

  const escapedCaption = escapeHtml(caption.trim());
  const captionHtml = escapedCaption
    ? `<figcaption class="mt-2 text-xs text-stone-500 dark:text-zinc-400 text-center leading-snug">${escapedCaption}</figcaption>`
    : '';

  return `<figure class="folio-smart-figure group cursor-pointer ${frameWrapperClass} ${radiusClass}" contenteditable="false" data-figure-id="${figureId}" data-layout="${layout}" data-width="${safeWidth}" data-frame="${frameStyle}" data-caption="${escapedCaption}" style="width: ${safeWidth}%;"><img src="${src}" alt="${escapedCaption || 'Вставленное фото'}" class="w-full h-auto object-cover ${radiusClass}" referrerpolicy="no-referrer" />${captionHtml}</figure>`;
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function stripHtmlToPlainText(html: string): string {
  if (!html) return '';
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  tmp.querySelectorAll('figure, figcaption').forEach((el) => el.remove());
  return (tmp.textContent || tmp.innerText || '').replace(/\s+/g, ' ').trim();
}

export function splitHtmlIntoBalancedSides(html: string): {
  leftHtml: string;
  rightHtml: string;
} {
  const plain = stripHtmlToPlainText(html);
  if (!plain) {
    return {
      leftHtml: '<p>Напишите текст слева от фотографии...</p>',
      rightHtml: '<p>И продолжите мысль справа от неё.</p>',
    };
  }
  const words = plain.split(' ');
  if (words.length <= 2) {
    return {
      leftHtml: `<p>${escapeHtml(plain)}</p>`,
      rightHtml: '<p>Продолжите текст справа от снимка...</p>',
    };
  }
  const mid = Math.ceil(words.length / 2);
  const leftText = words.slice(0, mid).join(' ');
  const rightText = words.slice(mid).join(' ');
  return {
    leftHtml: `<p>${escapeHtml(leftText)}</p>`,
    rightHtml: `<p>${escapeHtml(rightText)}</p>`,
  };
}

export function getNotePlainSnippet(note: Note): string {
  const parts = note.sections
    .map((sec) => {
      if (sec.type === 'text') return stripHtmlToPlainText(sec.html);
      return `${stripHtmlToPlainText(sec.leftHtml)} ${stripHtmlToPlainText(sec.rightHtml)}`.trim();
    })
    .filter(Boolean);
  const combined = parts.join(' ').trim();
  return combined || 'Пустая заметка';
}

export function countNoteWords(note: Note): number {
  const snippet = getNotePlainSnippet(note);
  if (snippet === 'Пустая заметка') return 0;
  return snippet.split(/\s+/).filter(Boolean).length;
}
