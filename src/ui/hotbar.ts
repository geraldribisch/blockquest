import { ICON_BACKPACK } from '../assets/icons';
import { HOTBAR_SIZE, type Inventory } from '../game/inventory';
import { h, iconButton } from './dom';
import { slotButton } from './slot';

/**
 * I2: hotbar with 9 fields at the bottom of the screen, the selected one is highlighted.
 * 9 × 56 px does not fit a 412 px wide phone, so it has two rows (5 + 4) plus the backpack button (U2).
 */
export class Hotbar {
  readonly el = h('div', { class: 'hotbar', 'data-testid': 'hotbar' });
  readonly backpack = iconButton(ICON_BACKPACK, 'Rucksack', 'btn-backpack', 40);

  constructor(private onSelect: (i: number) => void, onBackpack: () => void) {
    this.backpack.addEventListener('click', onBackpack);
  }

  render(inv: Inventory, selected: number): void {
    const slots = [];
    for (let i = 0; i < HOTBAR_SIZE; i++) {
      const b = slotButton(inv[i], i === selected ? 'selected' : '');
      b.dataset.index = String(i);
      b.setAttribute('aria-pressed', String(i === selected));
      b.addEventListener('click', () => this.onSelect(i));
      slots.push(b);
    }
    this.el.replaceChildren(...slots, this.backpack);
  }

  flash(i: number): void {
    const b = this.el.querySelector<HTMLElement>(`.slot[data-index="${i}"]`);
    if (!b) return;
    b.classList.remove('pop');
    void b.offsetWidth;
    b.classList.add('pop');
  }
}
