import { ICON_CLOUD, ICON_CROSS, ICON_DOWNLOAD, ICON_LOCK, ICON_MOUTH, ICON_RESET, ICON_SLIME, ICON_SPEAKER, ICON_UPLOAD } from '../assets/icons';
import { backupFileName, exportJson, importJson } from '../game/backup';
import { createSave, type Settings } from '../game/saveState';
import { MONSTERS_AVAILABLE } from '../game/monsters';
import type { SaveManager } from '../storage/saveStore';
import { h, icon, iconButton } from './dom';
import type { Sprite } from '../assets/pixelart';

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

function switchRow(
  save: SaveManager,
  key: keyof Settings,
  o: { id: string; label: string; hint: string; sprite?: Sprite; emoji?: string },
): HTMLElement {
  const input = toggle(o.id, save.state.settings[key], false, o.label);
  input.addEventListener('change', () => save.update((st) => (st.settings[key] = input.checked)));
  return h(
    'label',
    { class: 'setting', for: o.id, 'data-testid': `setting-${o.id.slice(4)}` },
    o.sprite ? icon(o.sprite, 40) : h('span', { class: 'setting-emoji', 'aria-hidden': 'true' }, o.emoji ?? ''),
    h('span', { class: 'setting-text' }, h('strong', {}, o.label), h('small', {}, o.hint)),
    input,
  );
}

function actionButton(sprite: Sprite, label: string, testId: string, extra = ''): HTMLButtonElement {
  return h(
    'button',
    { class: `btn action-btn ${extra}`.trim(), type: 'button', 'data-testid': testId },
    icon(sprite, 32),
    h('span', {}, label),
  );
}

/** E4: "really reset?" – an extra confirmation, nothing is deleted by a single tap. */
function confirmReset(root: HTMLElement, onYes: () => void): void {
  const no = actionButton(ICON_CROSS, 'Nein, behalten', 'reset-no');
  const yes = actionButton(ICON_RESET, 'Ja, alles löschen', 'reset-yes', 'danger');
  const overlay = h(
    'div',
    { class: 'overlay overlay-top', 'data-testid': 'reset-confirm' },
    h(
      'div',
      { class: 'panel', role: 'alertdialog', 'aria-modal': 'true', 'aria-label': 'Spielstand zurücksetzen' },
      h('h2', {}, 'Wirklich alles löschen?'),
      h('p', { class: 'settings-info' }, 'Rucksack, Bauwerke und Kisten werden gelöscht. Tipp: vorher „Sichern“.'),
      h('div', { class: 'action-row' }, no, yes),
    ),
  );
  no.addEventListener('click', () => overlay.remove());
  yes.addEventListener('click', () => {
    overlay.remove();
    onYes();
  });
  root.append(overlay);
}

/** Parents' settings: E2 monster switch, K5 test mode, E3 sound and speech, E4 backup. */
export function showSettings(
  root: HTMLElement,
  save: SaveManager,
  appVersion: string,
  onReplaced: () => void,
  mapInfo = '',
  probe: ((onLine: (line: string) => void) => Promise<void>) | null = null,
): void {
  const s = save.state.settings;

  // E2: visible, OFF, locked until version 2.
  const monster = toggle('set-monsters', s.monstersEnabled, !MONSTERS_AVAILABLE, 'Monster');
  monster.addEventListener('change', () => save.update((st) => (st.settings.monstersEnabled = monster.checked)));

  const close = iconButton(ICON_CROSS, 'Schließen', 'btn-close');
  const status = h('p', { class: 'backup-status', role: 'status', 'data-testid': 'backup-status' });

  // E4: export / import / reset
  const exportBtn = actionButton(ICON_DOWNLOAD, 'Sichern', 'btn-export');
  const importBtn = actionButton(ICON_UPLOAD, 'Laden', 'btn-import');
  const resetBtn = actionButton(ICON_RESET, 'Neu beginnen', 'btn-reset', 'danger');
  const file = h('input', { type: 'file', accept: 'application/json,.json', hidden: true, 'data-testid': 'import-file' });

  exportBtn.addEventListener('click', () => {
    const now = Date.now();
    const blob = new Blob([exportJson(save.state, now)], { type: 'application/json' });
    const a = h('a', { href: URL.createObjectURL(blob), download: backupFileName(now) });
    document.body.append(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    status.textContent = 'Spielstand gesichert.';
  });
  importBtn.addEventListener('click', () => file.click());
  file.addEventListener('change', async () => {
    const f = file.files?.[0];
    if (!f) return;
    const r = importJson(await f.text(), Date.now());
    file.value = '';
    if (!r.ok) {
      status.textContent =
        r.reason === 'newer' ? 'Diese Datei ist von einer neueren BlockQuest-Version.' : 'Das ist keine BlockQuest-Sicherung.';
      return;
    }
    save.replace(r.save);
    status.textContent = 'Spielstand geladen.';
    onReplaced();
  });
  resetBtn.addEventListener('click', () =>
    confirmReset(root, () => {
      const fresh = createSave(Date.now());
      fresh.settings = { ...save.state.settings };
      fresh.player.position = { ...save.state.player.position };
      save.replace(fresh);
      status.textContent = 'Neues Spiel gestartet.';
      onReplaced();
    }),
  );

  // Map-service test for debugging outdoors (one request at a time, then 60 s pause).
  const probeBtn = actionButton(ICON_CLOUD, 'Kartendienst testen', 'btn-probe');
  const copyBtn = actionButton(ICON_DOWNLOAD, 'Ergebnis kopieren', 'btn-probe-copy');
  copyBtn.hidden = true;
  const probeOut = h('ol', { class: 'probe-out', 'data-testid': 'probe-out', 'aria-live': 'polite' });
  const lines: string[] = [];
  const addLine = (line: string) => {
    lines.push(line);
    probeOut.append(h('li', {}, line));
  };
  probeBtn.addEventListener('click', async () => {
    if (!probe) return;
    probeBtn.disabled = true;
    copyBtn.hidden = true;
    lines.length = 0;
    probeOut.replaceChildren();
    if (mapInfo) addLine(mapInfo);
    try {
      await probe(addLine);
      addLine('Test fertig.');
    } finally {
      copyBtn.hidden = false;
      window.setTimeout(() => (probeBtn.disabled = false), 60_000);
    }
  });
  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      status.textContent = 'Ergebnis kopiert – zum Einfügen lange drücken.';
    } catch {
      status.textContent = 'Kopieren nicht möglich – bitte Bildschirmfoto machen.';
    }
  });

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
    switchRow(save, 'sound', { id: 'set-sound', label: 'Ton', hint: 'Klänge beim Abbauen und Bauen', sprite: ICON_SPEAKER }),
    switchRow(save, 'speech', { id: 'set-speech', label: 'Vorlesen', hint: 'Hinweise mit der Sprachausgabe des Handys', sprite: ICON_MOUTH }),
    switchRow(save, 'testMode', { id: 'set-testmode', label: 'Testmodus', hint: 'Steuerkreuz statt GPS – zum Ausprobieren am Sofa', emoji: '✥' }),
    h('h3', { class: 'settings-sub' }, 'Spielstand'),
    h('div', { class: 'action-row' }, exportBtn, importBtn),
    h('div', { class: 'action-row' }, resetBtn),
    file,
    status,
    mapInfo ? h('p', { class: 'settings-info map-info', 'data-testid': 'map-info' }, mapInfo) : null,
    probe ? h('h3', { class: 'settings-sub' }, 'Kartendienst') : null,
    probe ? h('div', { class: 'action-row' }, probeBtn) : null,
    probe ? probeOut : null,
    probe ? h('div', { class: 'action-row' }, copyBtn) : null,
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
