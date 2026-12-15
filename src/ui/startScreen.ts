import { FIGURE } from '../assets/figure';
import { ICON_PLAY } from '../assets/icons';
import { h, icon, iconButton } from './dom';

/** Title screen with one big play button (also gives the user gesture needed for audio later). */
export function showStartScreen(root: HTMLElement, onPlay: () => void): void {
  const play = iconButton(ICON_PLAY, 'Spielen', 'btn-play', 64);
  const screen = h(
    'div',
    { class: 'start-screen', 'data-testid': 'start-screen' },
    h('h1', { class: 'logo' }, 'BlockQuest'),
    icon(FIGURE, 160, 'start-figure'),
    play,
  );
  play.addEventListener('click', () => {
    screen.remove();
    onPlay();
  });
  root.append(screen);
}
