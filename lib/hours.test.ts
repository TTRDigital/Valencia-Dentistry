// Run: npm test  (node --test with type stripping; no extra dependencies)
import { afterEach, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { openState } from "./hours.ts";
import { site } from "./site.ts";

/** The badge at a Pacific time. Winter: UTC-8. */
const at = (time: string, offset = "-08:00") => {
  const s = openState(new Date(`${time}:00${offset}`));
  return [s.label, s.next].filter(Boolean).join(" · ");
};

// The tests use their own dates, so the list in site.ts can change freely.
const listed = { ...site.specialDays };
const useDays = (days: typeof site.specialDays) => {
  for (const k of Object.keys(site.specialDays)) delete site.specialDays[k];
  Object.assign(site.specialDays, days);
};
beforeEach(() => useDays({ "2026-12-30": null, "2026-12-31": null, "2027-01-01": null }));
afterEach(() => useDays(listed));

test("every listed date is a real date with real hours", () => {
  for (const [date, h] of Object.entries(listed)) {
    assert.equal(new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10), date);
    if (h) assert.ok(h[0] >= 0 && h[0] < h[1] && h[1] <= 1440, date);
  }
});

test("an ordinary week follows the weekly hours", () => {
  assert.equal(at("2027-01-12T07:59"), "Closed now · Opens today at 8am");
  assert.equal(at("2027-01-12T08:00"), "Open now · Closes at 5pm");
  assert.equal(at("2027-01-12T16:59"), "Open now · Closes at 5pm");
  assert.equal(at("2027-01-12T17:00"), "Closed now · Opens tomorrow at 8am");
  assert.equal(at("2027-01-15T17:00"), "Closed now · Opens Monday at 8am");
  assert.equal(at("2027-01-17T12:00"), "Closed now · Opens tomorrow at 8am");
  assert.equal(at("2027-07-06T08:00", "-07:00"), "Open now · Closes at 5pm");
});

test("closed dates are closed all day, and the next opening skips them", () => {
  assert.equal(at("2026-12-28T17:00"), "Closed now · Opens tomorrow at 8am");
  assert.equal(at("2026-12-29T16:59"), "Open now · Closes at 5pm");
  assert.equal(at("2026-12-29T17:00"), "Closed now · Opens Monday at 8am");
  for (const day of ["2026-12-30", "2026-12-31", "2027-01-01"])
    for (const time of ["00:00", "07:59", "08:00", "12:00", "16:59", "17:00", "23:59"]) assert.equal(at(`${day}T${time}`), "Closed now · Opens Monday at 8am");
  assert.equal(at("2027-01-02T10:00"), "Closed now · Opens Monday at 8am");
  assert.equal(at("2027-01-03T10:00"), "Closed now · Opens tomorrow at 8am");
  assert.equal(at("2027-01-04T07:59"), "Closed now · Opens today at 8am");
  assert.equal(at("2027-01-04T08:00"), "Open now · Closes at 5pm");
});

test("a date can have shorter hours instead", () => {
  useDays({ "2026-12-31": [480, 720], "2027-01-01": null });
  assert.equal(at("2026-12-30T17:00"), "Closed now · Opens tomorrow at 8am");
  assert.equal(at("2026-12-31T11:59"), "Open now · Closes at 12pm");
  assert.equal(at("2026-12-31T12:00"), "Closed now · Opens Monday at 8am");
});

test("a next opening a week or more away is named with its date", () => {
  useDays(Object.fromEntries(["04", "05", "06", "07", "08"].map((d) => [`2027-01-${d}`, null])));
  assert.equal(at("2027-01-04T10:00"), "Closed now · Opens Monday, January 11 at 8am");
  assert.equal(at("2027-01-05T10:00"), "Closed now · Opens Monday at 8am");
});
