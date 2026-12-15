import type { Sprite } from '../assets/pixelart';
import { h, icon } from './dom';
import type { Speaker } from './speech';

/**
 * U1: short hints with a big symbol; the text is shown and read aloud.
 * Hints are friendly and never punish (U3).
 */
export class Hints {
  readonly el = h('div', { class: 'hint', role: 'status', 'aria-live': 'polite', 'data-testid': 'hint', hidden: true });
  private timer: number | null = null;

  constructor(private speaker: Speaker) {}

  show(sprite: Sprite, text: string, kind: 'info' | 'warn' | 'good' = 'info', ms = 2600): void {
    this.el.className = `hint hint-${kind}`;
    this.el.dataset.kind = kind;
    this.el.replaceChildren(icon(sprite, 40), h('span', {}, text));
    this.el.hidden = false;
    this.el.classList.remove('hint-in');
    void this.el.offsetWidth;
    this.el.classList.add('hint-in');
    this.speaker.say(text);
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = window.setTimeout(() => {
      this.el.hidden = true;
      this.timer = null;
    }, ms);
  }
}
