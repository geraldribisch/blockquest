import { describe, expect, it } from 'vitest';
import { FIGURE } from '../../src/assets/figure';
import { ALL_ICONS } from '../../src/assets/icons';
import { validateSprite } from '../../src/assets/pixelart';

describe('pixel art colour tables', () => {
  it('figure is a valid 16×16 sprite', () => {
    expect(validateSprite(FIGURE)).toEqual([]);
  });

  for (const [name, sprite] of Object.entries(ALL_ICONS)) {
    it(`icon "${name}" is a valid 16×16 sprite`, () => {
      expect(validateSprite(sprite)).toEqual([]);
    });
  }

  it('palette colours are valid hex colours', () => {
    for (const s of [FIGURE, ...Object.values(ALL_ICONS)]) {
      for (const c of Object.values(s.palette)) expect(c).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });
});
