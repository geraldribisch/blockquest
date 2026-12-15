import { ICON_BACKPACK } from '../assets/icons';
import { BACKPACK_SIZE, HOTBAR_SIZE, moveSlot, type Inventory } from '../game/inventory';
import { itemName } from '../game/items';
import type { SaveManager } from '../storage/saveStore';
import { h } from './dom';
import { openPanel } from './panel';
import { slotButton } from './slot';

/**
 * I1/I2: backpack with 27 fields plus the 9 hotbar fields.
 * Tap an item, then tap another field to move it there (equal blocks are stacked).
 */
export function showInventory(root: HTMLElement, save: SaveManager, say: (t: string) => void, click: () => void): void {
  let picked: number | null = null;
  const { body } = openPanel(root, { sprite: ICON_BACKPACK, title: 'Rucksack', testId: 'inventory', className: 'wide-panel' });
  const hotbar = h('div', { class: 'slot-grid', 'data-testid': 'inv-hotbar' });
  const pack = h('div', { class: 'slot-grid', 'data-testid': 'inv-backpack' });
  body.append(hotbar, h('div', { class: 'grid-divider', 'aria-hidden': 'true' }), pack);

  const render = () => {
    const inv: Inventory = save.state.inventory;
    const make = (i: number) => {
      const b = slotButton(inv[i], picked === i ? 'picked' : '');
      b.dataset.index = String(i);
      b.addEventListener('click', () => onTap(i));
      return b;
    };
    hotbar.replaceChildren(...Array.from({ length: HOTBAR_SIZE }, (_, i) => make(i)));
    pack.replaceChildren(...Array.from({ length: BACKPACK_SIZE }, (_, i) => make(HOTBAR_SIZE + i)));
  };

  const onTap = (i: number) => {
    const inv = save.state.inventory;
    click();
    if (picked === null) {
      if (inv[i]) {
        picked = i;
        say(itemName(inv[i]!.id));
      }
    } else if (picked === i) {
      picked = null;
    } else {
      const from = picked;
      save.update((s) => (s.inventory = moveSlot(s.inventory, from, i)));
      picked = null;
    }
    render();
  };
  render();
}
