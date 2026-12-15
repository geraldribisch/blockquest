import { spriteUrl, type Sprite } from '../assets/pixelart';

type Attrs = Record<string, string | number | boolean | undefined>;

/** Tiny element builder. */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Attrs = {},
  ...children: (Node | string | null | undefined)[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === false) continue;
    if (k === 'class') el.className = String(v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children) if (c !== null && c !== undefined) el.append(c);
  return el;
}

/** A pixel-art icon as <img>. */
export function icon(sprite: Sprite, size = 32, extraClass = ''): HTMLImageElement {
  return h('img', {
    class: `pixelated icon ${extraClass}`.trim(),
    src: spriteUrl(sprite),
    width: size,
    height: size,
    alt: '',
    draggable: 'false',
  });
}

/** A big icon button (U2: at least 56×56 px). */
export function iconButton(sprite: Sprite, label: string, extraClass = '', size = 32): HTMLButtonElement {
  return h('button', { class: `btn icon-btn ${extraClass}`.trim(), type: 'button', 'aria-label': label, title: label }, icon(sprite, size));
}
