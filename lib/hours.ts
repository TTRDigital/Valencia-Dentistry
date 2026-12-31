import { site } from "./site.ts";

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Today's date (as midnight UTC, so days can be added) and minutes since midnight, both in the practice's time zone. */
function nowInZone(date: Date) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: site.timeZone, hour12: false, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(date);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return { today: Date.UTC(get("year"), get("month") - 1, get("day")), minutes: (get("hour") % 24) * 60 + get("minute") };
}

/** Opening hours on a date: its line in site.specialDays when it has one, otherwise the weekday's hours. Nothing = closed. */
function hoursOn(day: Date) {
  const special = site.specialDays[day.toISOString().slice(0, 10)];
  return special === undefined ? site.weekHours[day.getUTCDay()] : special;
}

export type OpenState = { open: boolean; label: string; next: string };

export function openState(date = new Date()): OpenState {
  const { today, minutes } = nowInZone(date);
  // Today, then the next opening within a month.
  for (let i = 0; i <= 31; i++) {
    const day = new Date(today + i * 86_400_000);
    const h = hoursOn(day);
    if (!h || (i === 0 && minutes >= h[1])) continue;
    if (i === 0 && minutes >= h[0]) return { open: true, label: "Open now", next: `Closes at ${fmt(h[1])}` };
    return { open: false, label: "Closed now", next: `Opens ${dayName(day, i)} at ${fmt(h[0])}` };
  }
  return { open: false, label: "Closed", next: "" };
}

/** "today", "tomorrow", "Monday", or "Monday, January 11" when that weekday comes sooner than the day meant. */
function dayName(day: Date, daysAway: number) {
  if (daysAway < 2) return daysAway === 0 ? "today" : "tomorrow";
  const weekday = DAY_NAMES[day.getUTCDay()];
  return daysAway < 7 ? weekday : `${weekday}, ${day.toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" })}`;
}

function fmt(m: number) {
  const h = Math.floor(m / 60);
  const mm = m % 60;
  const ampm = h >= 12 ? "pm" : "am";
  const hh = h % 12 === 0 ? 12 : h % 12;
  return mm ? `${hh}:${String(mm).padStart(2, "0")}${ampm}` : `${hh}${ampm}`;
}
