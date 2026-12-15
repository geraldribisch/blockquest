import { BLOCKS } from '../assets/blocks';
import { ICON_FOOTPRINTS, ICON_HOUSE } from '../assets/icons';
import { drawSprite } from '../assets/pixelart';
import type { Placed, Structure } from '../game/building';
import { cellKey } from '../game/grid';
import { distanceM, type LatLng } from '../game/geo';
import { h, icon } from './dom';
import { openPanel } from './panel';

/** Small top view picture of a structure. */
function thumbnail(s: Structure, placed: Placed): HTMLCanvasElement {
  const xs = s.cells.map((c) => c.x);
  const ys = s.cells.map((c) => c.y);
  const minX = Math.min(...xs);
  const maxY = Math.max(...ys);
  const w = Math.max(...xs) - minX + 1;
  const hgt = maxY - Math.min(...ys) + 1;
  const n = Math.max(w, hgt);
  const px = Math.max(1, Math.floor(56 / n));
  const canvas = h('canvas', { class: 'thumb pixelated', width: 56, height: 56 });
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.fillStyle = '#7a9a5a';
  ctx.fillRect(0, 0, 56, 56);
  const off = { x: Math.floor((56 - w * px) / 2), y: Math.floor((56 - hgt * px) / 2) };
  const tmp = document.createElement('canvas');
  tmp.width = 16;
  tmp.height = 16;
  const tctx = tmp.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  for (const c of s.cells) {
    const stack = placed[cellKey(c)];
    const top = stack?.blocks[stack.blocks.length - 1];
    if (!top || !BLOCKS[top]) continue;
    tctx.clearRect(0, 0, 16, 16);
    drawSprite(tctx, BLOCKS[top]);
    ctx.drawImage(tmp, off.x + (c.x - minX) * px, off.y + (maxY - c.y) * px, px, px);
  }
  return canvas;
}

function formatDate(t: number): string {
  return new Date(t).toLocaleDateString('de-AT', { day: 'numeric', month: 'numeric', year: 'numeric' });
}

function formatDistance(m: number): string {
  return m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`;
}

/** B4: list "Meine Bauwerke" with place and date; tapping one shows it on the map. */
export function showStructures(
  root: HTMLElement,
  o: { list: Structure[]; placed: Placed; here: LatLng; onShow(s: Structure): void; say(t: string): void },
): void {
  const { body, close } = openPanel(root, { sprite: ICON_HOUSE, title: 'Meine Bauwerke', testId: 'structures', className: 'wide-panel' });
  if (!o.list.length) {
    body.append(h('div', { class: 'empty-note' }, icon(BLOCKS.planks, 48), h('p', {}, 'Noch nichts gebaut. Tippe auf den Hammer und baue!')));
    return;
  }
  body.append(
    h(
      'div',
      { class: 'structure-list' },
      ...o.list.map((s) => {
        const dist = distanceM(o.here, s.center);
        const place = s.label ?? `${s.center.lat.toFixed(4)}, ${s.center.lng.toFixed(4)}`;
        const row = h(
          'button',
          { class: 'structure', type: 'button', 'data-testid': 'structure', 'aria-label': `Bauwerk ${place}, ${formatDate(s.createdAt)}` },
          thumbnail(s, o.placed),
          h(
            'span',
            { class: 'structure-text' },
            h('strong', {}, place),
            h('small', {}, `${formatDate(s.createdAt)} · ${s.blocks} Blöcke`),
          ),
          h('span', { class: 'structure-dist' }, icon(ICON_FOOTPRINTS, 24), formatDistance(dist)),
        );
        row.addEventListener('click', () => {
          close();
          o.say(`Bauwerk ${place}`);
          o.onShow(s);
        });
        return row;
      }),
    ),
  );
}
