import { BLOCKS } from '../assets/blocks';
import { TOOL_DURABILITY, itemName } from '../game/items';
import type { Slot } from '../game/inventory';
import { h, icon } from './dom';

/** I1: one inventory field with block picture and number. */
export function slotButton(slot: Slot | null, extraClass = ''): HTMLButtonElement {
  const label = slot ? `${itemName(slot.id)}${slot.count > 1 ? ` ${slot.count}` : ''}` : 'Leeres Feld';
  const b = h('button', { class: `slot ${extraClass}`.trim(), type: 'button', 'aria-label': label });
  if (slot) {
    b.dataset.item = slot.id;
    b.append(icon(BLOCKS[slot.id], 40, 'slot-icon'));
    if (slot.count > 1) b.append(h('span', { class: 'slot-count' }, String(slot.count)));
    if (slot.dur !== undefined) {
      const pct = Math.max(0, Math.min(1, slot.dur / TOOL_DURABILITY));
      const bar = h('span', { class: 'slot-dur' }, h('span', { class: 'slot-dur-fill' }));
      const fill = bar.firstElementChild as HTMLElement;
      fill.style.width = `${Math.round(pct * 100)}%`;
      fill.style.background = pct > 0.5 ? '#5fd35f' : pct > 0.2 ? '#ffd83d' : '#ff6a4a';
      b.append(bar);
    }
  } else {
    b.classList.add('empty');
  }
  return b;
}

/** Small item picture with a count, e.g. in recipes. */
export function itemChip(id: string, count: number, ok = true): HTMLElement {
  return h(
    'span',
    { class: `item-chip${ok ? '' : ' missing'}`, 'data-item': id, title: itemName(id) },
    icon(BLOCKS[id], 36),
    count > 1 ? h('span', { class: 'chip-count' }, String(count)) : null,
  );
}
