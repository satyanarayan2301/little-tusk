// Pure game rules: journey position, growth, finishing or abandoning a walk,
// and settling a session after the app was in the background or closed.

import { AGES, REGIONS, SIGHTINGS, STOPS, type Age, type Region, type Sighting, type Stop } from "./content";
import type { Active, BookEntry, SavedState, Session } from "./model";

/** How long you can leave the app during a walk before the calf naps. */
export const GRACE_MS = 10_000;

export const unitMs = (demo: boolean) => (demo ? 1000 : 60_000);

export function uid(): string {
  // RFC 4122 v4 shape; Math.random is fine for local record ids.
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export const fill = (text: string, name: string) => text.split("{name}").join(name);

export function formatClock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

// ---------- Totals ----------

export interface Totals {
  totalMin: number;
  walks: number;
  naps: number;
}

export function totals(sessions: Session[]): Totals {
  let totalMin = 0, walks = 0, naps = 0;
  for (const s of sessions) {
    if (s.result === "complete") { totalMin += s.plannedMin; walks++; } else naps++;
  }
  return { totalMin, walks, naps };
}

const localDay = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

export function walksToday(sessions: Session[], now: Date): number {
  const today = localDay(now);
  return sessions.filter((s) => s.result === "complete" && localDay(new Date(s.endedAt)) === today).length;
}

/** Consecutive days (ending today, or yesterday if nothing yet today) with a finished walk. */
export function streakDays(sessions: Session[], now: Date): number {
  const days = new Set(sessions.filter((s) => s.result === "complete").map((s) => localDay(new Date(s.endedAt))));
  const d = new Date(now);
  if (!days.has(localDay(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days.has(localDay(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

// ---------- Journey ----------

export function stopAt(pos: number): { prev: Stop; next: Stop | null } {
  let prev = STOPS[0];
  for (const s of STOPS) {
    if (s.at <= pos) prev = s;
    else return { prev, next: s };
  }
  return { prev, next: null };
}

/** 0..1 progress between the current stop and the next one. */
export function legProgress(pos: number): number {
  const { prev, next } = stopAt(pos);
  if (!next) return 1;
  return Math.min(1, Math.max(0, (pos - prev.at) / (next.at - prev.at)));
}

export function ageFor(min: number): Age {
  let a = AGES[0];
  for (const x of AGES) if (min >= x.at) a = x;
  return a;
}

export const regionAt = (pos: number) => REGIONS[stopAt(pos).prev.region];

// ---------- Sessions ----------

export function startSession(state: SavedState, kind: Active["kind"], now: number): SavedState {
  const plannedMin = kind === "focus" ? state.settings.focus : state.settings.brk;
  const active: Active = { kind, plannedMin, startedAt: now, endsAt: now + plannedMin * unitMs(state.settings.demo), leftAt: null };
  return { ...state, active };
}

export interface Reward {
  min: number;
  walk: Extract<BookEntry, { type: "walk" }>;
  reached: Stop[];
  sighting: Sighting;
  ageBefore: Age;
  ageAfter: Age;
  next: Stop | null;
  totalMin: number;
  /** Set when this walk crossed into a new region. */
  newRegion: Region | null;
}

export function completeFocus(state: SavedState, now: number, rand: () => number = Math.random): { state: SavedState; reward: Reward } {
  const active = state.active;
  const min = active?.plannedMin ?? state.settings.focus;
  const before = totals(state.sessions).totalMin;
  const after = before + min;
  const reached = STOPS.filter((s) => s.at > before && s.at <= after);
  const region = stopAt(after).prev.region;
  const pool = SIGHTINGS[region];
  const sighting = pool[Math.floor(rand() * pool.length) % pool.length];
  const iso = new Date(now).toISOString();
  const session: Session = {
    id: uid(), kind: "focus", plannedMin: min, actualMin: min, result: "complete", region,
    startedAt: new Date(active?.startedAt ?? now).toISOString(), endedAt: iso,
  };
  const walk: Reward["walk"] = { id: uid(), type: "walk", date: iso, min, region, sight: sighting[0], emoji: sighting[1] };
  const stops: BookEntry[] = reached.map((s) => ({ id: uid(), type: "stop", date: iso, stopId: s.id }));
  const next = stopAt(after).next;
  const newRegion = stopAt(before).prev.region !== region ? REGIONS[region] : null;
  return {
    state: { ...state, active: null, sessions: [...state.sessions, session], book: [...state.book, walk, ...stops] },
    reward: { min, walk, reached, sighting, ageBefore: ageFor(before), ageAfter: ageFor(after), next, totalMin: after, newRegion },
  };
}

/** The walk was abandoned (gave up, or left the app). `at` is when it stopped. */
export function napFocus(state: SavedState, at: number): SavedState {
  const active = state.active;
  if (!active || active.kind !== "focus") return { ...state, active: null };
  const unit = (active.endsAt - active.startedAt) / active.plannedMin; // ms per minute for this walk (demo-aware)
  const walked = Math.max(0, Math.min(active.plannedMin, Math.floor((Math.min(at, active.endsAt) - active.startedAt) / unit)));
  const iso = new Date(at).toISOString();
  const region = stopAt(totals(state.sessions).totalMin).prev.region;
  const session: Session = {
    id: uid(), kind: "focus", plannedMin: active.plannedMin, actualMin: walked, result: "nap", region,
    startedAt: new Date(active.startedAt).toISOString(), endedAt: iso,
  };
  const nap: BookEntry = { id: uid(), type: "nap", date: iso, min: walked };
  return { ...state, active: null, sessions: [...state.sessions, session], book: [...state.book, nap] };
}

export type Settle =
  | { outcome: "none" }
  | { outcome: "resume" }
  | { outcome: "complete" }
  | { outcome: "nap"; at: number }
  | { outcome: "breakOver" };

/**
 * Decide what happened to the running session when the user comes back to
 * the app (or reopens it). Pure, so it is easy to test.
 *
 * - Left during a walk for longer than the grace period (strict mode) → nap.
 * - Otherwise a walk that has reached its end → complete.
 * - A break that has reached its end → over.
 */
export function settle(active: Active | null, now: number, strict: boolean, appWasKilled = false): Settle {
  if (!active) return { outcome: "none" };
  if (active.kind === "break") return now >= active.endsAt ? { outcome: "breakOver" } : { outcome: "resume" };
  if (strict) {
    if (appWasKilled && active.leftAt == null && now < active.endsAt) return { outcome: "nap", at: now };
    // Left with more than the grace period still to go, and stayed away longer than it.
    if (active.leftAt != null && active.leftAt + GRACE_MS < active.endsAt && now - active.leftAt > GRACE_MS) {
      return { outcome: "nap", at: active.leftAt };
    }
  }
  return now >= active.endsAt ? { outcome: "complete" } : { outcome: "resume" };
}

// ---------- Share card ----------

export type ShareRange = "today" | "week" | "all";

export interface ShareStats {
  range: ShareRange;
  minutes: number;
  walks: number;
  /** Distinct days with at least one finished walk in the range. */
  days: number;
  streak: number;
  /** Landmarks reached so far (all time). */
  places: number;
  totalPlaces: number;
  stop: Stop;
  regionName: string;
  ageLabel: string;
  from: Date | null;
  to: Date;
}

/** Numbers for the "share my progress" card over today, the last 7 days, or all time. */
export function shareStats(sessions: Session[], range: ShareRange, now: Date): ShareStats {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  if (range === "week") start.setDate(start.getDate() - 6);
  const inRange = sessions.filter((s) => s.result === "complete" && (range === "all" || new Date(s.endedAt) >= start));
  const total = totals(sessions).totalMin;
  const { prev } = stopAt(total);
  const first = inRange.length ? new Date(Math.min(...inRange.map((s) => +new Date(s.endedAt)))) : null;
  return {
    range,
    minutes: inRange.reduce((m, s) => m + s.plannedMin, 0),
    walks: inRange.length,
    days: new Set(inRange.map((s) => localDay(new Date(s.endedAt)))).size,
    streak: streakDays(sessions, now),
    places: STOPS.filter((s) => s.at <= total).length,
    totalPlaces: STOPS.length,
    stop: prev,
    regionName: REGIONS[prev.region].name,
    ageLabel: ageFor(total).label,
    from: range === "all" ? first : start,
    to: now,
  };
}

/** "3 h 20 min", "45 min". */
export function formatDuration(min: number): string {
  const h = Math.floor(min / 60), m = min % 60;
  if (!h) return m + " min";
  return m ? h + " h " + m + " min" : h + " h";
}
