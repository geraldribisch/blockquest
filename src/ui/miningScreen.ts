import { BLOCKS, crackSprite } from '../assets/blocks';
import { ICON_CROSS, ICON_STAR } from '../assets/icons';
import { spriteUrl } from '../assets/pixelart';
import { itemName } from '../game/items';
import { crackStage } from '../game/mining';
import { h, icon, iconButton } from './dom';

export interface MiningOptions {
  item: string;
  rare: boolean;
  tapsTotal: number;
  tapsDone: number;
  toolId: string | null;
  /** Called on every tap; return false to ignore the tap (e.g. speed lock). */
  onTap(): boolean;
  /** Called when the block breaks. */
  onDone(): void;
  /** Called when the screen is closed early; progress is kept (no time pressure, U3). */
  onClose(tapsDone: number): void;
}

/** R5: mining mini game – tap the big block several times, cracks appear. */
export function showMining(root: HTMLElement, o: MiningOptions): void {
  let done = o.tapsDone;
  const block = h('img', { class: 'mine-block pixelated', src: spriteUrl(BLOCKS[o.item]), alt: '', draggable: 'false' });
  const cracks = h('img', { class: 'mine-cracks pixelated', alt: '', draggable: 'false' });
  const target = h(
    'button',
    { class: 'mine-target', type: 'button', 'aria-label': `${itemName(o.item)} abbauen`, 'data-testid': 'mine-target' },
    block,
    cracks,
  );
  const dots = h('div', { class: 'mine-dots', 'aria-hidden': 'true' });
  const close = iconButton(ICON_CROSS, 'Schließen', 'btn-close');
  const tool = o.toolId ? icon(BLOCKS[o.toolId], 48, 'mine-tool') : null;

  const render = () => {
    const stage = crackStage(done, o.tapsTotal);
    cracks.src = spriteUrl(crackSprite(stage));
    cracks.hidden = stage === 0;
    target.dataset.taps = String(done);
    target.dataset.total = String(o.tapsTotal);
    dots.replaceChildren(
      ...Array.from({ length: o.tapsTotal }, (_, i) => h('span', { class: `dot${i < done ? ' on' : ''}` })),
    );
  };

  const overlay = h(
    'div',
    { class: `overlay mine-overlay${o.rare ? ' rare' : ''}`, 'data-testid': 'mining' },
    h(
      'div',
      { class: 'mine-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': `${itemName(o.item)} abbauen` },
      h('div', { class: 'mine-head' }, o.rare ? icon(ICON_STAR, 40, 'mine-star') : h('span'), close),
      target,
      dots,
      h('div', { class: 'mine-info' }, tool),
    ),
  );

  let finished = false;
  target.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (finished || !o.onTap()) return;
    done++;
    target.classList.remove('hit');
    void target.offsetWidth;
    target.classList.add('hit');
    render();
    if (done >= o.tapsTotal) {
      finished = true;
      target.classList.add('broken');
      window.setTimeout(() => {
        overlay.remove();
        o.onDone();
      }, 280);
    }
  });
  // keyboard users
  target.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') target.dispatchEvent(new PointerEvent('pointerdown'));
  });
  close.addEventListener('click', () => {
    overlay.remove();
    o.onClose(done);
  });
  render();
  root.append(overlay);
}

/** R7: celebration for a rare find, otherwise a short "+1". */
export function showFind(root: HTMLElement, item: string, rare: boolean): void {
  const el = h(
    'div',
    { class: `find${rare ? ' find-rare' : ''}`, 'data-testid': rare ? 'find-rare' : 'find', 'aria-hidden': 'true' },
    rare ? h('div', { class: 'burst' }, ...Array.from({ length: 12 }, (_, i) => h('span', { class: `ray r${i}` }))) : null,
    icon(BLOCKS[item], rare ? 112 : 72, 'find-icon'),
    h('span', { class: 'find-plus' }, '+1'),
  );
  root.append(el);
  window.setTimeout(() => el.remove(), rare ? 2200 : 1100);
}
