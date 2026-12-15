/** K4: keeps the screen on while the map is open. */
export class ScreenKeeper {
  private sentinel: WakeLockSentinel | null = null;
  private wanted = false;

  constructor() {
    document.addEventListener('visibilitychange', () => {
      if (this.wanted && document.visibilityState === 'visible') void this.acquire();
    });
  }

  get active(): boolean {
    return this.sentinel !== null && !this.sentinel.released;
  }

  async enable(): Promise<void> {
    this.wanted = true;
    await this.acquire();
  }

  async disable(): Promise<void> {
    this.wanted = false;
    const s = this.sentinel;
    this.sentinel = null;
    await s?.release().catch(() => undefined);
    this.notify();
  }

  onChange?: (active: boolean) => void;

  private async acquire(): Promise<void> {
    if (!('wakeLock' in navigator) || this.active) return;
    try {
      this.sentinel = await navigator.wakeLock.request('screen');
      this.sentinel.addEventListener('release', () => this.notify());
    } catch (err) {
      console.warn('Wake lock not granted', err);
    }
    this.notify();
  }

  private notify(): void {
    document.documentElement.dataset.wakeLock = this.active ? 'on' : 'off';
    this.onChange?.(this.active);
  }
}
