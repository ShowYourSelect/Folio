import deskPhoto from '../assets/images/editorial_workspace_desk_1796408744909.jpg';
import botanicalPhoto from '../assets/images/botanical_shadow_study_1796408745058.jpg';
import mountainPhoto from '../assets/images/mountain_mist_film_1796408746258.jpg';
import { VaultData } from '../types/vault';
import { buildFigureHtml } from '../utils/imageUtils';

export function createStarterVault(): VaultData {
  const now = Date.now();
  const folderIdeas = 'folder-ideas';
  const folderTravel = 'folder-travel';
  const folderReading = 'folder-reading';

  const leftFigure = buildFigureHtml({
    figureId: 'fig-starter-1',
    src: deskPhoto,
    layout: 'left',
    widthPercent: 44,
    frameStyle: 'rounded',
    caption: 'Утренний рабочий стол и блокнот в льняной обложке',
  });

  const rightFigure = buildFigureHtml({
    figureId: 'fig-starter-2',
    src: mountainPhoto,
    layout: 'right',
    widthPercent: 46,
    frameStyle: 'editorial',
    caption: 'Туман над горным озером на рассвете',
  });

  return {
    version: 1,
    folders: [
      {
        id: folderIdeas,
        name: 'Идеи и эссе',
        accentColor: '#2563EB',
        createdAt: now - 1000 * 60 * 60 * 72,
      },
      {
        id: folderTravel,
        name: 'Путешествия',
        accentColor: '#059669',
        createdAt: now - 1000 * 60 * 60 * 48,
      },
      {
        id: folderReading,
        name: 'Книги и заметки',
        accentColor: '#D97706',
        createdAt: now - 1000 * 60 * 60 * 24,
      },
    ],
    notes: [
      {
        id: 'note-welcome-editorial',
        folderId: folderIdeas,
        title: 'Искусство тихого утра и умная вёрстка заметок',
        defaultFont: 'source-serif',
        defaultSize: 17,
        isFavorite: true,
        createdAt: now - 1000 * 60 * 60 * 12,
        updatedAt: now - 1000 * 60 * 15,
        sections: [
          {
            id: 'sec-intro',
            type: 'text',
            html: `${leftFigure}<p>Хороший блокнот похож на чистый лист бумаги на деревянном столе: ничто не отвлекает от мысли, а каждая деталь под рукой. Здесь вы можете менять <b>шрифт</b>, <b>размер</b> и <span style="color: #2563EB;">цвет выделенного текста</span>, выстраивая ритм страницы так, как хочется именно вам.</p><p>Обратите внимание, как текст естественно обтекает фотографию слева. Нажмите на любой снимок, чтобы мгновенно изменить его ширину от 20% до 100%, добавить подпись или переставить в центр.</p>`,
          },
          {
            id: 'sec-center-surround',
            type: 'center-surround',
            imageSrc: botanicalPhoto,
            imageWidth: 34,
            frameStyle: 'editorial',
            caption: 'Фотография в центре, окружённая текстом с обеих сторон',
            leftHtml:
              '<p>Когда снимок стоит в центре страницы, а текст мягко огибает его слева и справа, заметка превращается в настоящую журнальную статью.</p><p>Обе колонки полностью редактируются: просто кликните по любой части текста и продолжайте писать.</p>',
            rightHtml:
              '<p>Вы можете вставить фотографию через кнопку «Добавить фото», перетащить файл прямо на страницу или нажать Ctrl+V из буфера обмена.</p><p>Мастер размещения сразу предложит выбрать размер и положение кадра.</p>',
          },
          {
            id: 'sec-outro',
            type: 'text',
            html: `${rightFigure}<p>Все ваши папки, тексты и фотографии шифруются локально в браузере по стандарту <b>AES-256-GCM</b>. Даже если сайт размещён в публичном репозитории на GitHub, ни в коде, ни в открытом доступе нет ваших личных записей.</p><p>Для переноса заметок на другое устройство достаточно скачать зашифрованный бэкап <b>.folio</b> в разделе безопасности.</p>`,
          },
        ],
      },
      {
        id: 'note-alpine-plan',
        folderId: folderTravel,
        title: 'Маршрут на выходные: озеро и горный перевал',
        defaultFont: 'manrope',
        defaultSize: 16,
        isFavorite: false,
        createdAt: now - 1000 * 60 * 60 * 36,
        updatedAt: now - 1000 * 60 * 60 * 5,
        sections: [
          {
            id: 'sec-travel-1',
            type: 'text',
            html: '<p>Выезд запланирован на 06:30, чтобы застать утреннюю дымку у пирса. Взять с собой:</p><ul><li>Плёночную камеру и два ролика 400 ISO</li><li>Термос с чаем и тёплую ветровку</li><li>Блокнот для путевых зарисовок</li></ul>',
          },
        ],
      },
      {
        id: 'note-books-list',
        folderId: folderReading,
        title: 'Выписки о минимализме и архитектуре',
        defaultFont: 'lora',
        defaultSize: 17,
        isFavorite: false,
        createdAt: now - 1000 * 60 * 60 * 60,
        updatedAt: now - 1000 * 60 * 60 * 24,
        sections: [
          {
            id: 'sec-books-1',
            type: 'text',
            html: '<p><i>«Совершенство достигается не тогда, когда уже нечего добавить, а тогда, когда уже нечего отнять.»</i></p><p>Чистая структура папок и предсказуемая типографика экономят внимание каждый день.</p>',
          },
        ],
      },
    ],
  };
}

export function createEmptyVault(): VaultData {
  return {
    version: 1,
    folders: [
      {
        id: `folder-${Date.now()}`,
        name: 'Личное',
        accentColor: '#2563EB',
        createdAt: Date.now(),
      },
    ],
    notes: [],
  };
}
