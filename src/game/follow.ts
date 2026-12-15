/** K2: after the child swipes the map, it springs back to the figure. */
export const RECENTER_DELAY_MS = 3000;

/** True if the map should be centred on the figure again. */
export function shouldFollow(now: number, lastUserPanAt: number | null, delayMs = RECENTER_DELAY_MS): boolean {
  return lastUserPanAt === null || now - lastUserPanAt >= delayMs;
}

/** Fixed map zoom (street level). At zoom 18 a 412 px wide phone shows about 150–165 m in Vienna. */
export const MAP_ZOOM = 18;

/** B1: build mode zoom. At zoom 21 a 3 m build cell is about 60 px wide – big enough for a child's finger (U2). */
export const BUILD_ZOOM = 21;

/** Visible width in metres for a given zoom, latitude and screen width (Web Mercator). */
export function visibleWidthM(zoom: number, lat: number, widthPx: number): number {
  const metresPerPx = (156_543.033_92 * Math.cos((lat * Math.PI) / 180)) / 2 ** zoom;
  return metresPerPx * widthPx;
}
