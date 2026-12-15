import { ICON_CROSS, ICON_LOCK, ICON_SLIME } from '../assets/icons';
import { MONSTERS_AVAILABLE } from '../game/monsters';
import type { SaveManager } from '../storage/saveStore';
import { h, icon, iconButton } from './dom';

function toggle(id: string, checked: boolean, disabled: boolean, label: string): HTMLInputElement {
  return h('input', {
    type: 'checkbox',
    role: 'switch',
    class: 'switch',
    id,
    checked,
    disabled,
    'aria-label': label,
  });
}

/** Parents' settings (E2 monster switch, K5 test mode). */
export function showSettings(root: HTMLElement, save: SaveManager, appVersion: string): void {
  const s = save.state.settings;

  // E2: visible, OFF, locked until version 2.
  const monster = toggle('set-monsters', s.monstersEnabled, !MONSTERS_AVAILABLE, 'Monster');
  monster.addEventListener('change', () => save.update((st) => (st.settings.monstersEnabled = monster.checked)));

  const testMode = toggle('set-testmode', s.testMode, false, 'Testmodus');
  testMode.addEventListener('change', () => save.update((st) => (st.settings.testMode = testMode.checked)));

  const close = iconButton(ICON_CROSS, 'Schließen', 'btn-close');

  const panel = h(
    'div',
    { class: 'panel settings-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Einstellungen' },
    h('div', { class: 'panel-head' }, h('h2', {}, 'Einstellungen'), close),
    h(
      'label',
      { class: 'setting locked', for: 'set-monsters', 'data-testid': 'setting-monsters' },
      icon(ICON_SLIME, 40),
      h(
        'span',
        { class: 'setting-text' },
        h('strong', {}, 'Monster'),
        h('small', {}, MONSTERS_AVAILABLE ? '' : 'kommt bald – in Version 2'),
      ),
      MONSTERS_AVAILABLE ? null : icon(ICON_LOCK, 28, 'lock-badge'),
      monster,
    ),
    h(
      'label',
      { class: 'setting', for: 'set-testmode', 'data-testid': 'setting-testmode' },
      h('span', { class: 'setting-emoji', 'aria-hidden': 'true' }, '✥'),
      h(
        'span',
        { class: 'setting-text' },
        h('strong', {}, 'Testmodus'),
        h('small', {}, 'Steuerkreuz statt GPS – zum Ausprobieren am Sofa'),
      ),
      testMode,
    ),
    h(
      'p',
      { class: 'settings-info' },
      `BlockQuest ${appVersion} · Kartendaten © OpenStreetMap-Mitwirkende · Spielstand bleibt nur auf diesem Handy.`,
    ),
  );
  const overlay = h('div', { class: 'overlay', 'data-testid': 'settings' }, panel);
  close.addEventListener('click', () => overlay.remove());
  root.append(overlay);
}
