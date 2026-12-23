/**
 * Spam checks of the website form (app/api/lead). They can be wrong about a real patient, so:
 *
 * - stop: a program filled in the field that people can't see. Not delivered, and the sender is told so.
 * - mark: sent faster than people type. Delivered, with a note for whoever reads the request.
 *
 * `_ms` is the time since the visitor's browser loaded the site, counted with its stopwatch
 * (performance.now()), so it doesn't matter whether their clock is right. After a click from another
 * page of the site it runs from that first page. Without JavaScript there is none, and nothing is marked.
 *
 * No imports from the app, so `node --test` runs it.
 */
export const MIN_FILL_MS = 3000;

export function guard(data: Record<string, unknown>): { stop: boolean; mark: string } {
  if (data.website) return { stop: true, mark: "" };
  const ms = data._ms == null || data._ms === "" ? NaN : Number(data._ms);
  const fast = ms >= 0 && ms < MIN_FILL_MS;
  return { stop: false, mark: fast ? `Possible spam: sent ${(ms / 1000).toFixed(1)} seconds after the page opened` : "" };
}
