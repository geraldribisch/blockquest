import L from 'leaflet';
import { BLOCKS } from '../assets/blocks';
import { ICON_STAR } from '../assets/icons';
import { spriteUrl } from '../assets/pixelart';
import type { Resource } from '../game/spawn';

/** Size of a resource block on the map (px). */
const SIZE = 44;
/** U2: the tap area is bigger than the picture (at least 56 px). */
const HIT = 56;

/** R1/R4: resource blocks as tappable markers on the map. */
export class ResourceLayer {
  private markers = new Map<string, { marker: L.Marker; res: Resource }>();
  private group = L.layerGroup();

  constructor(
    private map: L.Map,
    private onTap: (res: Resource) => void,
  ) {
    this.group.addTo(map);
  }

  /** Shows exactly the given resources (adds new markers, removes old ones). */
  sync(resources: Resource[]): void {
    const wanted = new Map(resources.map((r) => [r.key, r]));
    for (const [key, m] of this.markers) {
      const r = wanted.get(key);
      if (!r || r.item !== m.res.item || r.pos.lat !== m.res.pos.lat) {
        this.group.removeLayer(m.marker);
        this.markers.delete(key);
      }
    }
    for (const r of resources) if (!this.markers.has(r.key)) this.add(r);
  }

  private add(r: Resource): void {
    const sparkle = r.rare ? `<img class="rare-sparkle pixelated" alt="" src="${spriteUrl(ICON_STAR)}">` : '';
    const marker = L.marker([r.pos.lat, r.pos.lng], {
      icon: L.divIcon({
        className: `resource-marker${r.rare ? ' rare' : ''}`,
        html: `<div class="resource-shadow"></div><img class="resource-sprite pixelated" alt="" src="${spriteUrl(BLOCKS[r.item])}" width="${SIZE}" height="${SIZE}">${sparkle}`,
        iconSize: [HIT, HIT],
        iconAnchor: [HIT / 2, HIT / 2],
      }),
      keyboard: false,
      bubblingMouseEvents: false,
    });
    marker.on('click', () => this.onTap(r));
    marker.on('add', () => {
      const el = marker.getElement();
      if (!el) return;
      el.dataset.key = r.key;
      el.dataset.item = r.item;
      el.dataset.lat = String(r.pos.lat);
      el.dataset.lng = String(r.pos.lng);
      el.setAttribute('role', 'button');
      el.setAttribute('aria-label', r.item);
    });
    marker.addTo(this.group);
    this.markers.set(r.key, { marker, res: r });
  }

  /** R4: too far away – the block wobbles. */
  wobble(key: string): void {
    const el = this.markers.get(key)?.marker.getElement();
    if (!el) return;
    el.classList.remove('wobble');
    void el.offsetWidth;
    el.classList.add('wobble');
  }

  remove(key: string): void {
    const m = this.markers.get(key);
    if (!m) return;
    this.group.removeLayer(m.marker);
    this.markers.delete(key);
  }

  setInteractive(on: boolean): void {
    this.map.getContainer().classList.toggle('resources-passive', !on);
  }
}
