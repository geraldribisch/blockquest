import { describe, expect, it } from 'vitest';
import { backupFileName, exportJson, importJson } from '../../src/game/backup';
import { createSave, SAVE_VERSION } from '../../src/game/saveState';
import { pickVoice } from '../../src/ui/speech';

const NOW = new Date(2026, 4, 3, 10, 0).getTime();

describe('E4: Spielstand sichern', () => {
  it('Export und Import ergeben denselben Spielstand', () => {
    const save = createSave(NOW);
    save.inventory[0] = { id: 'log', count: 5 };
    save.placed = { '1:2': { blocks: ['stone', 'glass'], placedAt: NOW, label: 'Augarten' } };
    const back = importJson(exportJson(save, NOW), NOW);
    expect(back.ok).toBe(true);
    if (back.ok) {
      expect(back.save.inventory[0]).toEqual({ id: 'log', count: 5 });
      expect(back.save.placed).toEqual(save.placed);
    }
  });

  it('Dateiname enthält das Datum', () => {
    expect(backupFileName(NOW)).toBe('blockquest-spielstand-2026-05-03.json');
  });

  it('fremde oder kaputte Dateien werden abgelehnt', () => {
    expect(importJson('kein json', NOW)).toEqual({ ok: false, reason: 'invalid' });
    expect(importJson('{"kind":"etwas anderes","save":{}}', NOW)).toEqual({ ok: false, reason: 'invalid' });
    expect(importJson('{"kind":"blockquest-save"}', NOW)).toEqual({ ok: false, reason: 'invalid' });
    expect(importJson('null', NOW)).toEqual({ ok: false, reason: 'invalid' });
  });

  it('Spielstand einer neueren Version wird nicht überschrieben', () => {
    const save = { ...createSave(NOW), version: SAVE_VERSION + 1 };
    expect(importJson(JSON.stringify({ kind: 'blockquest-save', save }), NOW)).toEqual({ ok: false, reason: 'newer' });
  });
});

describe('E3: Stimme', () => {
  it('bevorzugt de-AT, dann de-DE, dann irgendein Deutsch', () => {
    expect(pickVoice([{ lang: 'en-US' }, { lang: 'de-DE' }, { lang: 'de_AT' }])).toBe(2);
    expect(pickVoice([{ lang: 'en-US' }, { lang: 'de-CH' }, { lang: 'de-DE' }])).toBe(2);
    expect(pickVoice([{ lang: 'en-US' }, { lang: 'de-CH' }])).toBe(1);
    expect(pickVoice([{ lang: 'en-US' }])).toBe(-1);
  });
});
