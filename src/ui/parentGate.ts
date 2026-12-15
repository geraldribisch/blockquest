import { ICON_CHECK, ICON_CROSS } from '../assets/icons';
import { checkAnswer, createTask, taskText, type MathTask } from '../game/parentGate';
import { h, iconButton } from './dom';

/**
 * E1: parents' area is only reachable after solving a multiplication task.
 * A wrong answer just shows a new task – no penalty (U3).
 */
export function showParentGate(root: HTMLElement, onSuccess: () => void): void {
  let task: MathTask = createTask();
  let input = '';

  const question = h('div', { class: 'gate-question', 'data-testid': 'gate-question' });
  const display = h('div', { class: 'gate-display', 'data-testid': 'gate-display', 'aria-live': 'polite' });
  const render = () => {
    question.textContent = `${taskText(task)} = ?`;
    display.textContent = input || ' ';
  };

  const close = iconButton(ICON_CROSS, 'Schließen', 'btn-close');
  const ok = iconButton(ICON_CHECK, 'Bestätigen', 'btn-ok');
  const pad = h('div', { class: 'numpad' });
  for (const d of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0']) {
    const b = h('button', { class: 'btn num-btn', type: 'button', 'aria-label': d === '⌫' ? 'Löschen' : d }, d);
    b.addEventListener('click', () => {
      if (d === '⌫') input = input.slice(0, -1);
      else if (input.length < 3) input += d;
      render();
    });
    pad.append(b);
  }
  pad.append(ok);

  const panel = h(
    'div',
    { class: 'panel gate-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Elternbereich' },
    h('div', { class: 'panel-head' }, h('h2', {}, 'Elternbereich'), close),
    h('p', { class: 'gate-hint' }, 'Nur für Erwachsene: Bitte rechnen.'),
    question,
    display,
    pad,
  );
  const overlay = h('div', { class: 'overlay', 'data-testid': 'parent-gate' }, panel);

  close.addEventListener('click', () => overlay.remove());
  ok.addEventListener('click', () => {
    if (checkAnswer(task, input)) {
      overlay.remove();
      onSuccess();
      return;
    }
    panel.classList.remove('shake');
    void panel.offsetWidth;
    panel.classList.add('shake');
    task = createTask();
    input = '';
    render();
  });

  render();
  root.append(overlay);
}
