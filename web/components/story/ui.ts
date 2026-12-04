import type { Lang } from '@/stories/types';

const UI = {
  mn: {
    open: 'Нээх', scroll: 'Доош гүйлгээрэй', soundOn: 'Дууг асаах', soundOff: 'Дууг хаах', replay: 'Эхнээс нь үзэх',
    days: 'өдөр', hours: 'цаг', minutes: 'минут', seconds: 'секунд', close: 'Хаах', openPhoto: 'Зургийг томруулах',
    tapStar: 'Од дээр дарж тэр дурсамжийг уншаарай.', nowPlaying: 'Одоо эгшиглэж буй'
  },
  en: {
    open: 'Open', scroll: 'Scroll slowly', soundOn: 'Turn sound on', soundOff: 'Turn sound off', replay: 'Watch from the start',
    days: 'days', hours: 'hours', minutes: 'minutes', seconds: 'seconds', close: 'Close', openPhoto: 'Open photo',
    tapStar: 'Tap a star to read that memory.', nowPlaying: 'Now playing'
  }
};
export const ui = (lang: Lang) => UI[lang];
