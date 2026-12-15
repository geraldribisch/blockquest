import L from 'leaflet';
import { BLOCKS } from '../assets/blocks';
import { drawSprite } from '../assets/pixelart';
import type { Placed } from '../game/building';
import { buildCellBounds, buildCellOf, parseCellKey } from '../game/grid';
import type { LatLng } from '../game/geo';

const spriteCanvas = new Map<string, HTMLCanvasElement>();
function spriteCanvasFor(id: string): HTMLCanvasElement | null {
  const s = BLOCKS[id];
  if (!s) return null;
  let c = spriteCanvas.get(id);
  if (!c) {
    c = document.createElement('canvas');
    c.width = 16;
    c.height = 16;
    const ctx = c.getContext('2d');
    if (ctx) drawSprite(ctx, s);
    spriteCanvas.set(id, c);
  }
  return c;
}

/**
 * B2: placed blocks drawn from above at their real size (3 m grid) on canvas tiles.
 * In build mode the 3 m grid and the 35 m reach are drawn as well.
 */
export class BuildLayer extends L.GridLayer {
  private placed: Placed = {};
  private buildMode = false;
  private center: LatLng | null = null;

  setData(placed: Placed): void {
    this.placed = placed;
    this.redraw();
  }

  setBuildMode(on: boolean, center: LatLng | null): void {
    this.buildMode = on;
    this.center = center;
    this.redraw();
  }

  protected createTile(coords: L.Coords): HTMLElement {
    const size = this.getTileSize();
    const tile = document.createElement('canvas');
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    tile.width = size.x * ratio;
    tile.height = size.y * ratio;
    tile.style.width = `${size.x}px`;
    tile.style.height = `${size.y}px`;
    const ctx = tile.getContext('2d');
    if (!ctx) return tile;
    ctx.scale(ratio, ratio);
    ctx.imageSmoothingEnabled = false;
    const map = this._map;
    const nwPoint = coords.scaleBy(size);
    const zoom = coords.z;
    const project = (lat: number, lng: number) => map.project([lat, lng], zoom).subtract(nwPoint);

    const nw = map.unproject(nwPoint, zoom);
    const se = map.unproject(nwPoint.add(size), zoom);

    if (this.buildMode && this.center) this.drawGrid(ctx, nw, se, project);

    const entries = Object.entries(this.placed)
      .map(([k, s]) => ({ c: parseCellKey(k), s }))
      .filter((e) => e.c !== null)
      .sort((a, b) => b.c!.y - a.c!.y); // north first, so southern stacks overlap them
    for (const { c, s } of entries) {
      const b = buildCellBounds(c!);
      if (b.north < se.lat || b.south > nw.lat || b.east < nw.lng || b.west > se.lng) continue;
      const p1 = project(b.north, b.west);
      const p2 = project(b.south, b.east);
      const w = p2.x - p1.x;
      const h = p2.y - p1.y;
      const height = s.blocks.length;
      const top = s.blocks[height - 1];
      const lift = Math.min(height - 1, 6) * Math.max(1, w / 16); // stacks look a bit raised
      if (height > 1) {
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fillRect(p1.x + lift * 0.5, p1.y + lift * 0.5, w, h);
      }
      const sc = spriteCanvasFor(top);
      if (sc) ctx.drawImage(sc, p1.x, p1.y - lift, w, h);
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.lineWidth = Math.max(0.5, w / 32);
      ctx.strokeRect(p1.x, p1.y - lift, w, h);
      if (height > 1 && w >= 20) {
        const fs = Math.max(11, Math.round(w * 0.42));
        ctx.font = `900 ${fs}px system-ui, sans-serif`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.lineWidth = Math.max(2, fs / 5);
        ctx.strokeStyle = '#1e1e1e';
        ctx.fillStyle = '#ffffff';
        const tx = p1.x + w - 2;
        const ty = p1.y - lift + h - 1;
        ctx.strokeText(String(height), tx, ty);
        ctx.fillText(String(height), tx, ty);
      }
    }
    return tile;
  }

  private drawGrid(
    ctx: CanvasRenderingContext2D,
    nw: L.LatLng,
    se: L.LatLng,
    project: (lat: number, lng: number) => L.Point,
  ): void {
    const c0 = buildCellOf({ lat: se.lat, lng: nw.lng });
    const c1 = buildCellOf({ lat: nw.lat, lng: se.lng });
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = c0.x; x <= c1.x + 1; x++) {
      const b = buildCellBounds({ x, y: c0.y });
      const p = project(nw.lat, b.west);
      ctx.moveTo(Math.round(p.x) + 0.5, 0);
      ctx.lineTo(Math.round(p.x) + 0.5, 4096);
    }
    for (let y = c0.y; y <= c1.y + 1; y++) {
      const b = buildCellBounds({ x: c0.x, y });
      const p = project(b.south, nw.lng);
      ctx.moveTo(0, Math.round(p.y) + 0.5);
      ctx.lineTo(4096, Math.round(p.y) + 0.5);
    }
    ctx.stroke();
  }
}
