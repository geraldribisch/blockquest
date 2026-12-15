import { BLOCKS } from '../assets/blocks';
import { transfer, type Inventory } from '../game/inventory';
import { h } from './dom';
import { openPanel } from './panel';
import { slotButton } from './slot';

/** Chest (27 fields): tapping a stack moves it between chest and backpack. Nothing is lost. */
export function showChest(
  root: HTMLElement,
  o: {
    get(): { chest: Inventory; inv: Inventory };
    set(chest: Inventory, inv: Inventory): void;
    click(): void;
  },
): void {
  const { body } = openPanel(root, { sprite: BLOCKS.chest, title: 'Kiste', testId: 'chest', className: 'wide-panel' });
  const chestGrid = h('div', { class: 'slot-grid', 'data-testid': 'chest-slots' });
  const invGrid = h('div', { class: 'slot-grid', 'data-testid': 'chest-inventory' });
  body.append(chestGrid, h('div', { class: 'grid-divider down', 'aria-hidden': 'true' }), invGrid);

  const render = () => {
    const { chest, inv } = o.get();
    chestGrid.replaceChildren(
      ...chest.map((s, i) => {
        const b = slotButton(s);
        b.addEventListener('click', () => {
          const r = transfer(chest, i, inv);
          o.set(r.src, r.dst);
          o.click();
          render();
        });
        return b;
      }),
    );
    invGrid.replaceChildren(
      ...inv.map((s, i) => {
        const b = slotButton(s);
        b.addEventListener('click', () => {
          const r = transfer(inv, i, chest);
          o.set(r.dst, r.src);
          o.click();
          render();
        });
        return b;
      }),
    );
  };
  render();
}
