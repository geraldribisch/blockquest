/**
 * Pixel art as colour tables: 16 rows of 16 characters, each character
 * is a key in the palette ('.' = transparent). Rendered on a canvas.
 */
export const SPRITE_SIZE = 16;

export interface Sprite {
  palette: Record<string, string>;
  rows: readonly string[];
}

/** Returns a list of problems (empty = valid). Pure, used by unit tests. */
export function validateSprite(s: Sprite): string[] {
  const problems: string[] = [];
  if (s.rows.length !== SPRITE_SIZE) problems.push(`expected ${SPRITE_SIZE} rows, got ${s.rows.length}`);
  s.rows.forEach((row, y) => {
    if (row.length !== SPRITE_SIZE) problems.push(`row ${y}: expected ${SPRITE_SIZE} chars, got ${row.length}`);
    for (const ch of row) {
      if (ch !== '.' && !(ch in s.palette)) problems.push(`row ${y}: unknown colour key '${ch}'`);
    }
  });
  return problems;
}

/** Draws a sprite onto a 2D context at (x, y) with an integer scale. */
export function drawSprite(ctx: CanvasRenderingContext2D, s: Sprite, x = 0, y = 0, scale = 1): void {
  s.rows.forEach((row, py) => {
    for (let px = 0; px < row.length; px++) {
      const ch = row[px];
      if (ch === '.') continue;
      ctx.fillStyle = s.palette[ch];
      ctx.fillRect(x + px * scale, y + py * scale, scale, scale);
    }
  });
}

const urlCache = new WeakMap<Sprite, string>();

/** Renders a sprite at native 16×16 to a PNG data URL (scaled up later with image-rendering: pixelated). */
export function spriteUrl(s: Sprite): string {
  const cached = urlCache.get(s);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = SPRITE_SIZE;
  canvas.height = SPRITE_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  drawSprite(ctx, s);
  const url = canvas.toDataURL('image/png');
  urlCache.set(s, url);
  return url;
}
