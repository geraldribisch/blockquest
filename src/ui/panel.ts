import type { Sprite } from '../assets/pixelart';
import { ICON_CROSS } from '../assets/icons';
import { h, icon, iconButton } from './dom';

/** A modal panel with a big symbol, a title and a close button. Returns the overlay and the body. */
export function openPanel(
  root: HTMLElement,
  o: { sprite: Sprite; title: string; testId: string; className?: string; onClose?: () => void },
): { overlay: HTMLElement; body: HTMLElement; close: () => void } {
  const closeBtn = iconButton(ICON_CROSS, 'Schließen', 'btn-close');
  const body = h('div', { class: 'panel-body' });
  const panel = h(
    'div',
    { class: `panel ${o.className ?? ''}`.trim(), role: 'dialog', 'aria-modal': 'true', 'aria-label': o.title },
    h('div', { class: 'panel-head' }, h('div', { class: 'panel-title' }, icon(o.sprite, 40), h('h2', {}, o.title)), closeBtn),
    body,
  );
  const overlay = h('div', { class: 'overlay', 'data-testid': o.testId }, panel);
  const close = () => {
    overlay.remove();
    o.onClose?.();
  };
  closeBtn.addEventListener('click', close);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close();
  });
  root.append(overlay);
  return { overlay, body, close };
}
