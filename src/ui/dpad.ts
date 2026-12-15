import { ICON_ARROW_UP } from '../assets/icons';
import type { Direction } from '../game/movement';
import { h, icon } from './dom';

const LABELS: Record<Direction, string> = { up: 'Nach oben', down: 'Nach unten', left: 'Nach links', right: 'Nach rechts' };
const REPEAT_MS = 200;

/** K5: virtual d-pad for test mode. Holding a button keeps walking. */
export function createDpad(onStep: (d: Direction) => void): HTMLElement {
  const pad = h('div', { class: 'dpad', 'data-testid': 'dpad' });
  for (const dir of ['up', 'left', 'right', 'down'] as Direction[]) {
    const b = h('button', { class: `btn dpad-btn dpad-${dir}`, type: 'button', 'aria-label': LABELS[dir] }, icon(ICON_ARROW_UP, 32, `rot-${dir}`));
    let timer: number | null = null;
    const stop = () => {
      if (timer !== null) clearInterval(timer);
      timer = null;
    };
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      b.setPointerCapture?.(e.pointerId);
      onStep(dir);
      stop();
      timer = window.setInterval(() => onStep(dir), REPEAT_MS);
    });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, stop);
    // Keyboard / screen reader activation
    b.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') onStep(dir);
    });
    pad.append(b);
  }
  return pad;
}
