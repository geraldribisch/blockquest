import type { Sprite } from './pixelart';

/** The player figure: a young explorer with an orange cap (own design). */
export const FIGURE: Sprite = {
  palette: {
    K: '#2b1d14', // outline
    C: '#e8742a', // cap
    c: '#b4521a', // cap brim
    W: '#fff4d6', // cap badge
    H: '#6b4423', // hair
    S: '#f2c29b', // skin
    s: '#d99b74', // skin shade
    E: '#1d1d2b', // eyes
    B: '#8d5a2b', // backpack straps
    G: '#4caf50', // shirt
    g: '#2e7d32', // shirt shade
    P: '#3b5ba5', // trousers
    p: '#2a4178', // trousers shade
    O: '#4a3426', // shoes
  },
  rows: [
    '....KKKKKKKK....',
    '...KCCCCCCCCK...',
    '...KCCWCCCCCK...',
    '..KcccccccccccK.',
    '...KHSSSSSSHK...',
    '...KSESSSSESK...',
    '...KSSSSSSSSK...',
    '...KsSSKKSSsK...',
    '....KssssssK....',
    '...KBGGGGGGBK...',
    '..KSBGGGGGGBSK..',
    '..KSgGGGGGGgSK..',
    '...KPPPPPPPPK...',
    '...KPPpKKpPPK...',
    '...KOOK..KOOK...',
    '...KKKK..KKKK...',
  ],
};
