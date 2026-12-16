import { BLOCKS } from '../assets/blocks';
import {
  ICON_BACKPACK, ICON_BATTERY, ICON_BOOK, ICON_CAR, ICON_CLOUD, ICON_CROSS, ICON_FOOTPRINTS, ICON_GEAR, ICON_HAMMER,
  ICON_HOUSE, ICON_PIN, ICON_STAR, ICON_TARGET,
} from '../assets/icons';
import {
  canPlaceAt, chestIsEmpty, inReach, placeBlock, stationsNear, structures, takeTopBlock, topBlock,
} from '../game/building';
import { craft, unlockedRecipes, type Recipe } from '../game/crafting';
import type { Fix, LatLng } from '../game/geo';
import { distanceM } from '../game/geo';
import { filterFix, initialGpsFilterState, type GpsFilterState } from '../game/gpsFilter';
import {
  areaOf, areaOfCell, areasNear, buildCellCenter, buildCellOf, cellKey, parseCellKey, resourceCellsIn, type Cell,
} from '../game/grid';
import { addItem, CHEST_SIZE, emptyInventory, isFullFor, transfer, wearTool, type Inventory } from '../game/inventory';
import { isPlaceable, itemName } from '../game/items';
import { bestToolSlot, tapsNeeded } from '../game/mining';
import { step, virtualFix, type Direction } from '../game/movement';
import { dayKey, isDepleted, pruneDepleted, rollResource, type Resource } from '../game/spawn';
import { tooFast, trimSamples, type TimedPos } from '../game/speed';
import { nearRoad, placeName } from '../game/terrain';
import { BuildLayer } from '../map/buildLayer';
import { GameMap } from '../map/gameMap';
import { GpsSource, type GpsError } from '../map/gps';
import { AreaLoader } from '../map/overpass';
import { ResourceLayer } from '../map/resourceLayer';
import { ScreenKeeper } from '../map/wakeLock';
import { probeHeader, runProbe } from '../map/overpassProbe';
import type { SaveManager } from '../storage/saveStore';
import { showChest } from './chestScreen';
import { createDpad } from './dpad';
import { h, icon, iconButton } from './dom';
import { Hints } from './hints';
import { Hotbar } from './hotbar';
import { showInventory } from './inventoryScreen';
import { showFind, showMining } from './miningScreen';
import { showParentGate } from './parentGate';
import { showRecipes } from './recipeScreen';
import { showSettings } from './settingsScreen';
import { SoundBoard, type SoundName } from './sound';
import { Speaker } from './speech';
import { showStructures } from './structuresScreen';

type Mode = 'gps' | 'test';

/** Neighbour areas are loaded when the figure is closer than this to an area edge (m). */
const AREA_PREFETCH_M = 200;

/** Wires map, GPS, resources, inventory, crafting and building together. */
export class App {
  private map!: GameMap;
  private resources!: ResourceLayer;
  private build!: BuildLayer;
  private gps: GpsSource;
  private keeper = new ScreenKeeper();
  private filter: GpsFilterState = initialGpsFilterState;
  private gpsError: GpsError | null = null;
  private mode: Mode | null = null;
  private position: LatLng;
  private samples: TimedPos[] = [];
  private miningProgress = new Map<string, number>();
  private loader: AreaLoader;
  private batteryLow = false;

  readonly speaker: Speaker;
  readonly sound: SoundBoard;
  private hints: Hints;
  private hotbar: Hotbar;

  private statusChip = h('div', { class: 'status-chip', role: 'status', 'data-testid': 'gps-status', hidden: true });
  private areaChip = h('div', { class: 'status-chip icon-chip', 'data-testid': 'area-status', hidden: true });
  private speedChip = h('div', { class: 'status-chip speed-chip', 'data-testid': 'speed-lock', hidden: true });
  private batteryChip = h('div', { class: 'status-chip icon-chip', 'data-testid': 'battery-low', hidden: true });
  private testBadge = h('div', { class: 'test-badge', 'data-testid': 'test-badge', hidden: true }, 'TEST');
  private dpad: HTMLElement;
  private bookBtn = iconButton(ICON_BOOK, 'Rezepte', 'btn-book', 40);
  private buildBtn = iconButton(ICON_HAMMER, 'Bauen', 'btn-build', 40);
  private houseBtn = iconButton(ICON_HOUSE, 'Meine Bauwerke', 'btn-structures', 40);
  private backBtn = iconButton(ICON_TARGET, 'Zurück zur Figur', 'btn-back', 40);

  constructor(
    private root: HTMLElement,
    private save: SaveManager,
    private appVersion: string,
  ) {
    this.position = { ...save.state.player.position };
    this.gps = new GpsSource({ onFix: (f) => this.onGpsFix(f), onError: (e) => this.onGpsError(e) });
    this.dpad = createDpad((d) => this.onDpad(d));
    this.speaker = new Speaker(() => this.save.state.settings.speech);
    this.sound = new SoundBoard(() => this.save.state.settings.sound);
    this.hints = new Hints(this.speaker);
    this.hotbar = new Hotbar(
      (i) => this.selectSlot(i),
      () => this.openInventory(),
    );
    this.loader = new AreaLoader(() => {
      this.refreshResources();
      this.renderAreaStatus();
    });
  }

  start(): void {
    const mapEl = h('div', { id: 'map', 'data-testid': 'map' });
    const gear = iconButton(ICON_GEAR, 'Elternbereich', 'btn-parents');
    gear.addEventListener('click', () =>
      showParentGate(this.root, () => showSettings(this.root, this.save, this.appVersion, () => this.onSaveReplaced(), this.mapInfo(), (onLine) =>
          this.probeMapService(onLine),
        )),
    );
    this.bookBtn.addEventListener('click', () => this.openRecipes());
    this.buildBtn.addEventListener('click', () => this.toggleBuild());
    this.houseBtn.addEventListener('click', () => this.openStructures());
    this.backBtn.addEventListener('click', () => {
      this.sound.play('click');
      this.map.stopShowing();
      this.backBtn.hidden = true;
      this.refreshResources();
    });
    this.backBtn.hidden = true;

    const hud = h(
      'div',
      { class: 'hud' },
      h(
        'div',
        { class: 'hud-top' },
        h('div', { class: 'hud-left' }, this.statusChip, this.areaChip, this.speedChip, this.batteryChip, this.testBadge, this.hints.el),
        h('div', { class: 'hud-right' }, gear, this.bookBtn, this.buildBtn, this.houseBtn, this.backBtn),
      ),
      h('div', { class: 'hud-bottom' }, this.dpad, this.hotbar.el),
    );
    this.root.append(mapEl, hud);

    this.map = new GameMap(mapEl, this.position, {
      onTap: (p) => this.onMapTap(p),
      onLongPress: (p) => this.onLongPress(p),
      onViewChange: () => this.refreshResources(),
    });
    this.build = new BuildLayer({ tileSize: 256, zIndex: 350, updateWhenIdle: false });
    this.build.addTo(this.map.map);
    this.resources = new ResourceLayer(this.map.map, (r) => this.onResourceTap(r));
    window.addEventListener('resize', () => this.map.invalidateSize());
    void this.keeper.enable(); // K4

    this.save.onChange((s) => this.applyMode(s.settings.testMode ? 'test' : 'gps'));
    this.applyMode(this.save.state.settings.testMode ? 'test' : 'gps');

    this.save.update((s) => (s.depleted = pruneDepleted(s.depleted, Date.now())));
    this.renderInventory();
    this.build.setData(this.save.state.placed);
    this.needAreas();
    this.refreshResources();
    this.watchBattery();

    // R6/R8: respawns and the speed lock depend on time, not only on movement.
    window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      this.renderSpeed();
      this.refreshResources();
    }, 5000);

    const flush = () => void this.save.flush();
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        flush();
        this.gps.stop(); // N2: no GPS while the app is in the background
      } else if (this.mode === 'gps') {
        this.gps.start();
      }
    });
    window.addEventListener('pagehide', flush);
    document.documentElement.dataset.ready = 'true';
  }

  // ---------------------------------------------------------------------------
  // Position
  // ---------------------------------------------------------------------------

  private applyMode(mode: Mode): void {
    if (mode === this.mode) return;
    this.mode = mode;
    document.documentElement.dataset.mode = mode;
    this.dpad.hidden = mode !== 'test';
    this.testBadge.hidden = mode !== 'test';
    this.samples = [];
    if (mode === 'test') {
      this.gps.stop();
      this.gpsError = null;
      this.map.setSearching(false);
    } else {
      this.filter = initialGpsFilterState;
      this.gps.start();
    }
    this.renderStatus();
    this.refreshResources();
  }

  private onGpsFix(fix: Fix): void {
    if (this.mode !== 'gps') return;
    this.gpsError = null;
    const r = filterFix(this.filter, fix);
    this.filter = r.state;
    if (r.verdict === 'accepted') this.moveTo(fix, fix.time);
    this.renderStatus();
  }

  private onGpsError(err: GpsError): void {
    if (this.mode !== 'gps') return;
    // Timeouts/"unavailable" are normal while searching; only show real blockers.
    this.gpsError = err === 'unavailable' ? null : err;
    this.renderStatus();
  }

  private onDpad(dir: Direction): void {
    if (this.mode !== 'test') return;
    const now = Date.now();
    this.moveTo(virtualFix(step(this.position, dir), now), now);
  }

  private moveTo(p: LatLng, time: number): void {
    const facingLeft = p.lng < this.position.lng ? true : p.lng > this.position.lng ? false : undefined;
    this.position = { lat: p.lat, lng: p.lng };
    this.map.setPlayer(this.position, facingLeft);
    this.save.update((s) => (s.player.position = { ...this.position }));
    // R8: the d-pad counts as movement as well, so the lock can be tried out at home.
    this.samples = trimSamples([...this.samples, { ...this.position, time }], time);
    this.renderSpeed();
    this.needAreas();
    this.refreshResources();
  }

  /** K3: "Suche GPS …" while there is no accurate fix. */
  private renderStatus(): void {
    const chip = this.statusChip;
    let text: string | null = null;
    if (this.mode === 'gps') {
      if (this.gpsError === 'denied') text = 'Standort nicht erlaubt';
      else if (this.gpsError === 'unsupported') text = 'Kein GPS verfügbar';
      else if (this.filter.status === 'searching') text = 'Suche GPS …';
    }
    chip.hidden = text === null;
    chip.replaceChildren(...(text ? [icon(ICON_PIN, 24, 'pulse'), h('span', {}, text)] : []));
    document.documentElement.dataset.gps = this.mode === 'gps' ? (text ? 'searching' : 'ok') : 'off';
    this.map.setSearching(this.mode === 'gps' && text !== null);
  }

  // ---------------------------------------------------------------------------
  // Areas and resources (R1–R3, R6, N6)
  // ---------------------------------------------------------------------------

  private needAreas(): void {
    this.loader.need(areasNear(this.position, AREA_PREFETCH_M));
    this.renderAreaStatus();
  }

  /** Parents' map-service test; the game's own queries wait meanwhile and 30 s after it. */
  private async probeMapService(onLine: (line: string) => void): Promise<void> {
    onLine(probeHeader(this.appVersion));
    this.loader.holdOff(5 * 60_000);
    try {
      await runProbe(this.position, onLine);
    } finally {
      this.loader.holdOff(30_000, true);
    }
  }

  /** One line about the map data for the parents' area (helps to find problems outdoors). */
  private mapInfo(): string {
    const r = this.loader.report;
    const time = (t: number) => new Date(t).toLocaleTimeString('de-AT', { hour: '2-digit', minute: '2-digit' });
    const parts: string[] = [];
    if (r.lastOkAt) parts.push(`zuletzt geladen ${time(r.lastOkAt)}`);
    if (r.lastProblem && (!r.lastOkAt || r.lastProblem.at > r.lastOkAt))
      parts.push(`Problem ${time(r.lastProblem.at)}: ${r.lastProblem.reason} (${r.lastProblem.host})`);
    const own = this.loader.status(cellKey(areaOf(this.position)));
    if (!parts.length) parts.push(own === 'ready' ? 'aus dem Speicher' : 'noch nicht geladen');
    if (own === 'failed') parts.push('Ersatz-Rohstoffe aktiv');
    return `Kartendaten: ${parts.join(' · ')}`;
  }

  private renderAreaStatus(): void {
    const own = cellKey(areaOf(this.position));
    const st = this.loader.status(own);
    this.areaChip.hidden = st === 'ready';
    this.areaChip.dataset.state = st;
    // 'failed': the game goes on with standard resources; the text is for the parents.
    const text = st === 'loading' ? 'Lade Gegend …' : navigator.onLine ? 'Ohne Kartendaten' : 'Kein Netz';
    this.areaChip.replaceChildren(icon(ICON_CLOUD, 28, st === 'loading' ? 'pulse' : ''), h('span', {}, text));
  }

  private currentResources(): Resource[] {
    const now = Date.now();
    const day = dayKey(now);
    const out: Resource[] = [];
    const depleted = this.save.state.depleted;
    for (const cell of resourceCellsIn(this.map.viewBounds())) {
      const key = cellKey(cell);
      if (isDepleted(depleted, key, now)) continue;
      const ak = cellKey(areaOfCell(cell));
      const geo = this.loader.get(ak);
      // Map data could not be loaded (server down, no network): standard resources instead,
      // so the game stays playable (risk table: "Standard-Rohstoffe als Rückfall").
      const fallback = !geo && this.loader.status(ak) === 'failed';
      const r = rollResource(cell, day, geo, fallback);
      if (r) out.push(r);
    }
    return out;
  }

  private refreshResources(): void {
    if (!this.resources) return;
    this.resources.sync(this.currentResources());
  }

  private onResourceTap(r: Resource): void {
    if (this.map.isBuildMode) return;
    // R4: only within 35 m.
    if (!inReach(this.position, r.pos)) {
      this.resources.wobble(r.key);
      this.sound.play('nope');
      this.hints.show(ICON_FOOTPRINTS, 'Zu weit weg – geh näher hin!', 'info');
      return;
    }
    // R8: no mining in a car or tram.
    if (this.isTooFast()) return this.speedHint();
    // I3: full backpack – the block stays where it is, nothing is lost.
    if (isFullFor(this.save.state.inventory, r.item)) return this.fullHint();
    this.startMining(r);
  }

  private isTooFast(): boolean {
    return tooFast(this.samples, Date.now());
  }

  private speedHint(): void {
    this.sound.play('nope');
    this.hints.show(ICON_CAR, 'Im Auto wird nicht gesammelt', 'warn');
    this.renderSpeed();
  }

  private fullHint(): void {
    this.sound.play('nope');
    this.hints.show(ICON_BACKPACK, 'Rucksack voll', 'warn');
    this.hotbar.backpack.classList.remove('shake');
    void this.hotbar.backpack.offsetWidth;
    this.hotbar.backpack.classList.add('shake');
  }

  private renderSpeed(): void {
    const fast = this.isTooFast();
    this.speedChip.hidden = !fast;
    if (fast && !this.speedChip.firstChild) this.speedChip.append(icon(ICON_CAR, 32), icon(ICON_CROSS, 24));
    document.documentElement.dataset.speedLock = fast ? 'on' : 'off';
  }

  private startMining(r: Resource): void {
    const toolSlot = bestToolSlot(this.save.state.inventory, r.item);
    const toolId = toolSlot === null ? null : this.save.state.inventory[toolSlot]!.id;
    const total = tapsNeeded(r.item, toolId);
    this.sound.play('open');
    this.speaker.say(itemName(r.item));
    showMining(this.root, {
      item: r.item,
      rare: r.rare,
      tapsTotal: total,
      tapsDone: Math.min(this.miningProgress.get(r.key) ?? 0, total - 1),
      toolId,
      onTap: () => {
        if (this.isTooFast()) {
          this.speedHint();
          return false;
        }
        this.sound.play('tap');
        return true;
      },
      onClose: (done) => this.miningProgress.set(r.key, done),
      onDone: () => this.finishMining(r, toolId),
    });
  }

  private finishMining(r: Resource, toolId: string | null): void {
    this.miningProgress.delete(r.key);
    if (!this.addItems(r.item, 1)) return this.fullHint(); // cannot happen normally; the block stays
    this.save.update((s) => {
      s.depleted[r.key] = Date.now();
      if (toolId) {
        const slot = s.inventory.findIndex((x) => x?.id === toolId);
        if (slot >= 0) {
          const w = wearTool(s.inventory, slot);
          s.inventory = w.inv;
          if (w.broke) window.setTimeout(() => this.hints.show(BLOCKS[toolId], `${itemName(toolId)} ist verbraucht`, 'info'), 900);
        }
      }
    });
    this.resources.remove(r.key);
    this.renderInventory();
    this.sound.play('break');
    window.setTimeout(() => this.sound.play(r.rare ? 'rare' : 'pickup'), 120);
    showFind(this.root, r.item, r.rare);
    if (r.rare) this.hints.show(ICON_STAR, `Super! ${itemName(r.item)} gefunden!`, 'good');
    else this.speaker.say(itemName(r.item));
  }

  // ---------------------------------------------------------------------------
  // Inventory (I1–I3)
  // ---------------------------------------------------------------------------

  /** Adds items and remembers them as found (C4). Returns false (and changes nothing) if they do not fit. */
  private addItems(id: string, n: number): boolean {
    const r = addItem(this.save.state.inventory, id, n);
    if (r.rest > 0) return false;
    const before = unlockedRecipes(new Set(this.save.state.discovered)).length;
    this.save.update((s) => {
      s.inventory = r.inv;
      if (!s.discovered.includes(id)) s.discovered.push(id);
    });
    if (unlockedRecipes(new Set(this.save.state.discovered)).length > before) {
      this.bookBtn.classList.add('badge');
    }
    return true;
  }

  private renderInventory(): void {
    this.hotbar.render(this.save.state.inventory, this.save.state.selected);
  }

  private selectSlot(i: number): void {
    this.sound.play('click');
    this.save.update((s) => (s.selected = i));
    this.renderInventory();
    const slot = this.save.state.inventory[i];
    if (slot) this.speaker.say(itemName(slot.id));
  }

  private openInventory(): void {
    this.sound.play('open');
    this.speaker.say('Rucksack');
    showInventory(this.root, this.save, (t) => this.speaker.say(t), () => this.sound.play('click'));
    this.observeClose('inventory', () => this.renderInventory());
  }

  /** Runs `after` once the overlay with the given test id is closed. */
  private observeClose(testId: string, after: () => void): void {
    const obs = new MutationObserver(() => {
      if (!this.root.querySelector(`[data-testid="${testId}"]`)) {
        obs.disconnect();
        after();
      }
    });
    obs.observe(this.root, { childList: true });
  }

  // ---------------------------------------------------------------------------
  // Crafting (C1–C4)
  // ---------------------------------------------------------------------------

  private openRecipes(): void {
    this.sound.play('open');
    this.speaker.say('Rezepte');
    this.bookBtn.classList.remove('badge');
    showRecipes(this.root, {
      recipes: () => unlockedRecipes(new Set(this.save.state.discovered)),
      inventory: () => this.save.state.inventory,
      stations: () => stationsNear(this.save.state.placed, this.position),
      craft: (r) => this.craftRecipe(r),
      say: (t) => this.speaker.say(t),
      sound: (n: SoundName) => this.sound.play(n),
    });
    this.observeClose('recipes', () => this.renderInventory());
  }

  private craftRecipe(r: Recipe): boolean {
    const out = craft(r, this.save.state.inventory, stationsNear(this.save.state.placed, this.position));
    if (!out) return false;
    this.save.update((s) => {
      s.inventory = out;
      if (!s.discovered.includes(r.result)) s.discovered.push(r.result);
    });
    this.renderInventory();
    return true;
  }

  // ---------------------------------------------------------------------------
  // Building (B1–B4) and chests
  // ---------------------------------------------------------------------------

  private toggleBuild(): void {
    const on = !this.map.isBuildMode;
    this.backBtn.hidden = true;
    this.map.setBuildMode(on);
    this.build.setBuildMode(on, on ? this.position : null);
    this.resources.setInteractive(!on);
    this.buildBtn.classList.toggle('active', on);
    this.buildBtn.setAttribute('aria-pressed', String(on));
    this.sound.play('click');
    if (on) {
      const sel = this.save.state.inventory[this.save.state.selected];
      this.speaker.say(sel && isPlaceable(sel.id) ? `Bauen mit ${itemName(sel.id)}` : 'Bauen. Wähle unten einen Block.');
    }
    this.refreshResources();
  }

  /** Finds the stack the child most likely meant (blocks are small at street zoom). */
  private placedNear(p: LatLng): Cell | null {
    const exact = buildCellOf(p);
    if (this.save.state.placed[cellKey(exact)]) return exact;
    if (this.map.isBuildMode) return null;
    const tol = Math.max(4, this.map.metresPerPixel() * 20);
    let best: { c: Cell; d: number } | null = null;
    for (const key of Object.keys(this.save.state.placed)) {
      const c = parseCellKey(key);
      if (!c) continue;
      const d = distanceM(p, buildCellCenter(c));
      if (d <= tol && (!best || d < best.d)) best = { c, d };
    }
    return best?.c ?? null;
  }

  private onMapTap(p: LatLng): void {
    const placedCell = this.placedNear(p);
    const top = placedCell ? topBlock(this.save.state.placed, placedCell) : null;
    if (top === 'chest' && placedCell) return this.openChest(placedCell);
    if (!this.map.isBuildMode) {
      if ((top === 'workbench' || top === 'furnace') && placedCell && inReach(this.position, buildCellCenter(placedCell)))
        this.openRecipes();
      return;
    }
    this.placeAt(p);
  }

  /** B1: places the selected hotbar block on the 3 m grid within 35 m. */
  private placeAt(p: LatLng): void {
    const s = this.save.state;
    const slot = s.inventory[s.selected];
    if (!slot || !isPlaceable(slot.id)) {
      this.sound.play('nope');
      this.hotbar.flash(s.selected);
      this.hints.show(BLOCKS.dirt, 'Wähle unten einen Block', 'info');
      return;
    }
    const cell = buildCellOf(p);
    const center = buildCellCenter(cell);
    if (!inReach(this.position, center)) {
      this.sound.play('nope');
      this.hints.show(ICON_FOOTPRINTS, 'Zu weit weg – geh näher hin!', 'info');
      return;
    }
    const geo = this.loader.get(cellKey(areaOf(center)));
    if (geo && nearRoad(geo, center)) {
      this.sound.play('nope');
      this.hints.show(ICON_CAR, 'Nicht auf der Straße bauen', 'info');
      return;
    }
    if (!canPlaceAt(s.placed, this.position, center)) {
      this.sound.play('nope');
      return;
    }
    const label = geo ? placeName(geo, center) ?? undefined : undefined;
    const id = slot.id;
    this.save.update((st) => {
      const sl = st.inventory[st.selected]!;
      sl.count -= 1;
      if (sl.count <= 0) st.inventory[st.selected] = null;
      st.placed = placeBlock(st.placed, cell, id, Date.now(), label);
      if (id === 'chest') st.chests[cellKey(cell)] ??= emptyInventory(CHEST_SIZE);
    });
    this.sound.play('place');
    this.build.setData(this.save.state.placed);
    this.renderInventory();
  }

  /** B3: long press takes the top block back into the backpack. */
  private onLongPress(p: LatLng): void {
    const cell = this.placedNear(p);
    if (!cell) return;
    if (!inReach(this.position, buildCellCenter(cell))) {
      this.sound.play('nope');
      this.hints.show(ICON_FOOTPRINTS, 'Zu weit weg – geh näher hin!', 'info');
      return;
    }
    const key = cellKey(cell);
    const top = topBlock(this.save.state.placed, cell);
    if (!top) return;
    let inv: Inventory = this.save.state.inventory;
    let chest = this.save.state.chests[key];
    if (top === 'chest' && !chestIsEmpty(chest)) {
      // Nothing gets lost: the chest content goes into the backpack first.
      for (let i = 0; i < chest!.length; i++) ({ src: chest, dst: inv } = transfer(chest!, i, inv));
      if (!chestIsEmpty(chest)) return this.fullHint();
    }
    const add = addItem(inv, top, 1);
    if (add.rest > 0) return this.fullHint();
    const taken = takeTopBlock(this.save.state.placed, cell)!;
    this.save.update((s) => {
      s.inventory = add.inv;
      s.placed = taken.placed;
      if (top === 'chest') delete s.chests[key];
      else if (chest) s.chests[key] = chest;
    });
    this.sound.play('remove');
    navigator.vibrate?.(30);
    this.build.setData(this.save.state.placed);
    this.renderInventory();
    this.speaker.say(itemName(top));
  }

  private openChest(cell: Cell): void {
    if (!inReach(this.position, buildCellCenter(cell))) {
      this.sound.play('nope');
      this.hints.show(ICON_FOOTPRINTS, 'Zu weit weg – geh näher hin!', 'info');
      return;
    }
    const key = cellKey(cell);
    this.sound.play('open');
    this.speaker.say('Kiste');
    showChest(this.root, {
      get: () => ({ chest: this.save.state.chests[key] ?? emptyInventory(CHEST_SIZE), inv: this.save.state.inventory }),
      set: (chest, inv) =>
        this.save.update((s) => {
          s.chests[key] = chest;
          s.inventory = inv;
          for (const sl of inv) if (sl && !s.discovered.includes(sl.id)) s.discovered.push(sl.id);
        }),
      click: () => this.sound.play('click'),
    });
    this.observeClose('chest', () => this.renderInventory());
  }

  private openStructures(): void {
    this.sound.play('open');
    this.speaker.say('Meine Bauwerke');
    showStructures(this.root, {
      list: structures(this.save.state.placed),
      placed: this.save.state.placed,
      here: this.position,
      say: (t) => this.speaker.say(t),
      onShow: (s) => {
        if (this.map.isBuildMode) this.toggleBuild();
        this.map.showPlace(s.center);
        this.backBtn.hidden = false;
        this.refreshResources();
      },
    });
  }

  // ---------------------------------------------------------------------------
  // Misc
  // ---------------------------------------------------------------------------

  /** E4: after import/reset everything is redrawn from the new save. */
  private onSaveReplaced(): void {
    this.position = { ...this.save.state.player.position };
    this.map.setPlayer(this.position);
    this.miningProgress.clear();
    this.renderInventory();
    this.build.setData(this.save.state.placed);
    this.refreshResources();
  }

  /** Risk table: hint when the battery is below 20 %. */
  private watchBattery(): void {
    const nav = navigator as Navigator & { getBattery?: () => Promise<{ level: number; charging: boolean; addEventListener(t: string, l: () => void): void }> };
    if (!nav.getBattery) return;
    void nav.getBattery().then((b) => {
      const update = () => {
        const low = b.level < 0.2 && !b.charging;
        this.batteryChip.hidden = !low;
        if (low && !this.batteryChip.firstChild) this.batteryChip.append(icon(ICON_BATTERY, 32));
        if (low && !this.batteryLow) this.speaker.say('Akku fast leer');
        this.batteryLow = low;
      };
      update();
      b.addEventListener('levelchange', update);
      b.addEventListener('chargingchange', update);
    });
  }
}
