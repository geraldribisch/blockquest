import type { Sprite } from './pixelart';

/** UI icons, all own pixel art (16×16 colour tables). */

const OUTLINE = '#1e1e1e';

export const ICON_GEAR: Sprite = {
  palette: { K: OUTLINE, L: '#d9d9d9', D: '#8b8b8b' },
  rows: [
    '......KKKK......',
    '..KK..KLLK..KK..',
    '.KLLK.KLLK.KLDK.',
    '.KLLLKKLLKKLDDK.',
    '..KLLLLLLLLDDK..',
    '...KLLLKKLDDK...',
    'KKKKLLK..KDDKKKK',
    'KLLLLK....KDDDDK',
    'KLLLLK....KDDDDK',
    'KKKKLLK..KDDKKKK',
    '...KLLDKKDDDK...',
    '..KLLDDDDDDDDK..',
    '.KLDDKKDDKKDDDK.',
    '.KDDK.KDDK.KDDK.',
    '..KK..KDDK..KK..',
    '......KKKK......',
  ],
};

export const ICON_ARROW_UP: Sprite = {
  palette: { K: OUTLINE, W: '#ffffff' },
  rows: [
    '................',
    '.......KK.......',
    '......KWWK......',
    '.....KWWWWK.....',
    '....KWWWWWWK....',
    '...KWWWWWWWWK...',
    '..KWWWWWWWWWWK..',
    '.KKKKKWWWWKKKKK.',
    '.....KWWWWK.....',
    '.....KWWWWK.....',
    '.....KWWWWK.....',
    '.....KWWWWK.....',
    '.....KWWWWK.....',
    '.....KKKKKK.....',
    '................',
    '................',
  ],
};

export const ICON_PIN: Sprite = {
  palette: { K: OUTLINE, R: '#e04848', W: '#ffffff' },
  rows: [
    '......KKKK......',
    '....KKRRRRKK....',
    '...KRRRRRRRRK...',
    '...KRRRWWRRRK...',
    '..KRRRWWWWRRRK..',
    '..KRRRWWWWRRRK..',
    '...KRRRWWRRRK...',
    '...KRRRRRRRRK...',
    '....KRRRRRRK....',
    '.....KRRRRK.....',
    '.....KRRRRK.....',
    '......KRRK......',
    '......KRRK......',
    '.......KK.......',
    '................',
    '................',
  ],
};

export const ICON_SLIME: Sprite = {
  palette: { K: OUTLINE, G: '#7ccf5a', g: '#4f9a36', L: '#c8f5b0' },
  rows: [
    '................',
    '................',
    '................',
    '......KKKK......',
    '....KKGGGGKK....',
    '...KGGLGGGGGK...',
    '..KGGLLGGGGGGK..',
    '..KGGKKGGKKGGK..',
    '.KGGGKKGGKKGGGK.',
    '.KGGGGGGGGGGGGK.',
    '.KGGGGKKKKGGGGK.',
    '.KGGGGGGGGGGGGK.',
    '.KgGGGGGGGGGGgK.',
    '..KggggggggggK..',
    '...KKKKKKKKKK...',
    '................',
  ],
};

export const ICON_LOCK: Sprite = {
  palette: { K: OUTLINE, S: '#b0b0b0', Y: '#f2c230', y: '#c4931c' },
  rows: [
    '................',
    '.....KKKKKK.....',
    '....KSSSSSSK....',
    '...KSK....KSK...',
    '...KSK....KSK...',
    '...KSK....KSK...',
    '..KKKKKKKKKKKK..',
    '..KYYYYYYYYYYK..',
    '..KYYYYKKYYYYK..',
    '..KYYYYKKYYYYK..',
    '..KYYYYYKYYYYK..',
    '..KyYYYYYYYYyK..',
    '..KyyyyyyyyyyK..',
    '..KKKKKKKKKKKK..',
    '................',
    '................',
  ],
};

export const ICON_CHECK: Sprite = {
  palette: { K: OUTLINE, G: '#5fd35f' },
  rows: [
    '................',
    '................',
    '................',
    '...........KKK..',
    '..........KGGK..',
    '.........KGGK...',
    '........KGGK....',
    '.KKK...KGGK.....',
    '.KGGK.KGGK......',
    '..KGGKGGK.......',
    '...KGGGK........',
    '....KGK.........',
    '.....K..........',
    '................',
    '................',
    '................',
  ],
};

export const ICON_CROSS: Sprite = {
  palette: { K: OUTLINE, R: '#ff5a5a' },
  rows: [
    '................',
    '................',
    '..KKK......KKK..',
    '..KRRK....KRRK..',
    '...KRRK..KRRK...',
    '....KRRKKRRK....',
    '.....KRRRRK.....',
    '......KRRK......',
    '.....KRRRRK.....',
    '....KRRKKRRK....',
    '...KRRK..KRRK...',
    '..KRRK....KRRK..',
    '..KKK......KKK..',
    '................',
    '................',
    '................',
  ],
};

export const ICON_PLAY: Sprite = {
  palette: { K: OUTLINE, G: '#5fd35f' },
  rows: [
    '................',
    '................',
    '...KK...........',
    '...KGKK.........',
    '...KGGGKK.......',
    '...KGGGGGKK.....',
    '...KGGGGGGGKK...',
    '...KGGGGGGGGGK..',
    '...KGGGGGGGGGK..',
    '...KGGGGGGGKK...',
    '...KGGGGGKK.....',
    '...KGGGKK.......',
    '...KGKK.........',
    '...KK...........',
    '................',
    '................',
  ],
};

export const ALL_ICONS: Record<string, Sprite> = {
  gear: ICON_GEAR,
  arrowUp: ICON_ARROW_UP,
  pin: ICON_PIN,
  slime: ICON_SLIME,
  lock: ICON_LOCK,
  check: ICON_CHECK,
  cross: ICON_CROSS,
  play: ICON_PLAY,
};
