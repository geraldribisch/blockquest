import { migrate, SaveVersionError, type SaveState } from './saveState';

/** E4: save game export/import as JSON (pure). */
export const BACKUP_KIND = 'blockquest-save';

export function exportJson(state: SaveState, now: number): string {
  return JSON.stringify({ kind: BACKUP_KIND, exportedAt: now, save: state }, null, 1);
}

export function backupFileName(now: number): string {
  const d = new Date(now);
  const p = (n: number) => String(n).padStart(2, '0');
  return `blockquest-spielstand-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.json`;
}

export type ImportResult = { ok: true; save: SaveState } | { ok: false; reason: 'invalid' | 'newer' };

/** Reads an exported file. Anything that is not a BlockQuest save is rejected, so nothing is overwritten by mistake. */
export function importJson(text: string, now: number): ImportResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'invalid' };
  }
  const obj = raw as { kind?: unknown; save?: unknown };
  if (!obj || typeof obj !== 'object' || obj.kind !== BACKUP_KIND || !obj.save || typeof obj.save !== 'object')
    return { ok: false, reason: 'invalid' };
  try {
    return { ok: true, save: migrate(obj.save, now) };
  } catch (err) {
    if (err instanceof SaveVersionError) return { ok: false, reason: 'newer' };
    return { ok: false, reason: 'invalid' };
  }
}
