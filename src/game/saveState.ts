import type { PlacedStack } from './building';
import { DEFAULT_POSITION, type LatLng } from './geo';
import { parseCellKey } from './grid';
import { CHEST_SIZE, emptyInventory, INVENTORY_SIZE, sanitizeInventory, type Inventory } from './inventory';
import { isItem, isPlaceable, type ItemId } from './items';

/**
 * N5: version of the save format. Increase and add a migration step on every format change.
 * 1: settings + position (stage 1)
 * 2: inventory, discovered items, exhausted cells, placed blocks, chests (stages 2–3)
 */
export const SAVE_VERSION = 2;

export interface Settings {
  /** E2: prepared for version 2, always false in version 1. */
  monstersEnabled: boolean;
  /** K5: d-pad instead of GPS. */
  testMode: boolean;
  /** E3: sound effects. */
  sound: boolean;
  /** E3: read texts aloud. */
  speech: boolean;
}

export interface SaveState {
  version: number;
  createdAt: number;
  updatedAt: number;
  settings: Settings;
  player: {
    /** Last known position (GPS or test mode). */
    position: LatLng;
  };
  /** I1/I2: slots 0–8 hotbar, 9–35 backpack. */
  inventory: Inventory;
  /** I2: selected hotbar slot (0–8). */
  selected: number;
  /** C4: items found or made at least once. */
  discovered: ItemId[];
  /** R6: resource cell key -> time it was mined. */
  depleted: Record<string, number>;
  /** B2: build cell key -> stack of blocks. */
  placed: Record<string, PlacedStack>;
  /** Chest contents by build cell key. */
  chests: Record<string, Inventory>;
}

export function defaultSettings(): Settings {
  return { monstersEnabled: false, testMode: false, sound: true, speech: true };
}

export function createSave(now: number): SaveState {
  return {
    version: SAVE_VERSION,
    createdAt: now,
    updatedAt: now,
    settings: defaultSettings(),
    player: { position: { ...DEFAULT_POSITION } },
    inventory: emptyInventory(),
    selected: 0,
    discovered: [],
    depleted: {},
    placed: {},
    chests: {},
  };
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const bool = (v: unknown, fallback: boolean): boolean => (typeof v === 'boolean' ? v : fallback);
const num = (v: unknown, fallback: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);

function validPosition(v: unknown): LatLng | null {
  if (!isObj(v)) return null;
  const lat = v.lat;
  const lng = v.lng;
  if (typeof lat !== 'number' || typeof lng !== 'number') return null;
  if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180)) return null;
  return { lat, lng };
}

function readDepleted(v: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (!isObj(v)) return out;
  for (const [k, t] of Object.entries(v)) if (parseCellKey(k) && typeof t === 'number' && Number.isFinite(t)) out[k] = t;
  return out;
}

function readPlaced(v: unknown, now: number): Record<string, PlacedStack> {
  const out: Record<string, PlacedStack> = {};
  if (!isObj(v)) return out;
  for (const [k, s] of Object.entries(v)) {
    if (!parseCellKey(k) || !isObj(s) || !Array.isArray(s.blocks)) continue;
    const blocks = s.blocks.filter((b): b is ItemId => isItem(b) && isPlaceable(b));
    if (!blocks.length) continue;
    out[k] = { blocks, placedAt: num(s.placedAt, now), ...(typeof s.label === 'string' ? { label: s.label } : {}) };
  }
  return out;
}

function readChests(v: unknown): Record<string, Inventory> {
  const out: Record<string, Inventory> = {};
  if (!isObj(v)) return out;
  for (const [k, inv] of Object.entries(v)) if (parseCellKey(k)) out[k] = sanitizeInventory(inv, CHEST_SIZE);
  return out;
}

export class SaveVersionError extends Error {}

/**
 * Turns whatever was stored (older version, missing fields, garbage) into a valid current save.
 * Never throws for missing/invalid data – it falls back to defaults so nothing breaks (U3).
 * Throws SaveVersionError for saves from a NEWER app version, so they are not overwritten.
 */
export function migrate(raw: unknown, now: number): SaveState {
  const base = createSave(now);
  if (!isObj(raw)) return base;
  const version = num(raw.version, 0);
  if (version > SAVE_VERSION) throw new SaveVersionError(`Save version ${version} is newer than ${SAVE_VERSION}`);

  // Version 1 -> 2: the new fields are simply missing and get their defaults below.
  const s = isObj(raw.settings) ? raw.settings : {};
  const player = isObj(raw.player) ? raw.player : {};
  const d = defaultSettings();
  const selected = Math.floor(num(raw.selected, 0));
  const discovered = Array.isArray(raw.discovered) ? [...new Set(raw.discovered.filter(isItem))] : [];
  const inventory = sanitizeInventory(raw.inventory, INVENTORY_SIZE);
  const placed = readPlaced(raw.placed, now);
  const chests = readChests(raw.chests);
  // Nothing may get lost: a chest whose block vanished keeps its content until migrated by the game.
  return {
    version: SAVE_VERSION,
    createdAt: num(raw.createdAt, now),
    updatedAt: num(raw.updatedAt, now),
    settings: {
      monstersEnabled: bool(s.monstersEnabled, d.monstersEnabled),
      testMode: bool(s.testMode, d.testMode),
      sound: bool(s.sound, d.sound),
      speech: bool(s.speech, d.speech),
    },
    player: { position: validPosition(player.position) ?? base.player.position },
    inventory,
    selected: selected >= 0 && selected < 9 ? selected : 0,
    discovered,
    depleted: readDepleted(raw.depleted),
    placed,
    chests,
  };
}
