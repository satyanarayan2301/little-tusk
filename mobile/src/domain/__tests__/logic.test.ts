import { AGES, JOURNEY_MINUTES, REGION_ORDER, SIGHTINGS, STOPS } from "../content";
import {
  GRACE_MS, ageFor, completeFocus, formatClock, formatDuration, shareStats, legProgress, napFocus, settle, startSession, stopAt, streakDays, totals, walksToday,
} from "../logic";
import { freshState, type Active, type SavedState, type Session } from "../model";

const T0 = new Date(2026, 11, 3, 9, 0, 0).getTime();
const MIN = 60_000;

function withMinutes(min: number): SavedState {
  const s = freshState("Gajju");
  const session: Session = {
    id: "seed", kind: "focus", plannedMin: min, actualMin: min, result: "complete", region: "kerala",
    startedAt: new Date(T0 - 2 * 86_400_000).toISOString(), endedAt: new Date(T0 - 2 * 86_400_000).toISOString(),
  };
  return min ? { ...s, sessions: [session] } : s;
}

describe("journey", () => {
  test("stopAt finds current and next stop", () => {
    expect(stopAt(0)).toMatchObject({ prev: { id: "nursery" }, next: { id: "banana" } });
    expect(stopAt(25).prev.id).toBe("banana");
    expect(stopAt(99_999)).toMatchObject({ prev: { id: "home" }, next: null });
  });
  test("legProgress is between 0 and 1", () => {
    expect(legProgress(0)).toBe(0);
    expect(legProgress(12.5)).toBeCloseTo(0.5);
    expect(legProgress(99_999)).toBe(1);
  });
  test("ageFor grows with minutes", () => {
    expect(ageFor(0).label).toBe("Newborn calf");
    expect(ageFor(120).label).toBe("Wobbly calf");
    expect(ageFor(700).label).toBe("Young elephant");
  });
  test("formatClock", () => {
    expect(formatClock(25 * MIN)).toBe("25:00");
    expect(formatClock(61_001)).toBe("01:02");
    expect(formatClock(-5)).toBe("00:00");
  });
});

describe("finishing a walk", () => {
  test("records a session, a walk postcard and newly reached stops", () => {
    const s = startSession(withMinutes(10), "focus", T0);
    const { state, reward } = completeFocus(s, s.active!.endsAt, () => 0);
    expect(state.active).toBeNull();
    expect(totals(state.sessions)).toEqual({ totalMin: 35, walks: 2, naps: 0 });
    expect(reward.reached.map((x) => x.id)).toEqual(["banana"]);
    expect(state.book.map((b) => b.type)).toEqual(["walk", "stop"]);
    expect(reward.next?.id).toBe("waterfall");
  });
  test("reports growing up", () => {
    const s = startSession(withMinutes(100), "focus", T0);
    const { reward } = completeFocus(s, s.active!.endsAt);
    expect(reward.ageBefore.label).toBe("Newborn calf");
    expect(reward.ageAfter.label).toBe("Wobbly calf");
  });
  test("can pass several stops at once", () => {
    const s = { ...startSession(withMinutes(0), "focus", T0) };
    s.active = { ...s.active!, plannedMin: 120 };
    const { reward } = completeFocus(s, T0);
    expect(reward.reached.map((x) => x.id)).toEqual(STOPS.filter((x) => x.at > 0 && x.at <= 120).map((x) => x.id));
  });
});

describe("napping", () => {
  test("nap counts walked minutes but adds no distance", () => {
    const s = startSession(withMinutes(30), "focus", T0);
    const n = napFocus(s, T0 + 7.5 * MIN);
    expect(totals(n.sessions)).toEqual({ totalMin: 30, walks: 1, naps: 1 });
    expect(n.book.at(-1)).toMatchObject({ type: "nap", min: 7 });
  });
  test("demo-mode walk measures minutes in seconds", () => {
    const base = withMinutes(0);
    const s = startSession({ ...base, settings: { ...base.settings, demo: true } }, "focus", T0);
    expect(napFocus(s, T0 + 5_000).book.at(-1)).toMatchObject({ min: 5 });
  });
});

describe("settle after leaving the app", () => {
  const walk = (over: Partial<Active> = {}): Active => ({ kind: "focus", plannedMin: 25, startedAt: T0, endsAt: T0 + 25 * MIN, leftAt: null, ...over });

  test("back within the grace period keeps walking", () => {
    expect(settle(walk({ leftAt: T0 + MIN }), T0 + MIN + GRACE_MS - 1, true)).toEqual({ outcome: "resume" });
  });
  test("away too long in strict mode naps from when you left", () => {
    expect(settle(walk({ leftAt: T0 + MIN }), T0 + 3 * MIN, true)).toEqual({ outcome: "nap", at: T0 + MIN });
  });
  test("away too long without strict mode keeps walking", () => {
    expect(settle(walk({ leftAt: T0 + MIN }), T0 + 3 * MIN, false)).toEqual({ outcome: "resume" });
  });
  test("leaving in the last seconds still completes", () => {
    expect(settle(walk({ leftAt: T0 + 25 * MIN - 3000 }), T0 + 40 * MIN, true)).toEqual({ outcome: "complete" });
  });
  test("reaching the end in the app completes", () => {
    expect(settle(walk(), T0 + 25 * MIN, true)).toEqual({ outcome: "complete" });
  });
  test("app killed mid-walk naps in strict mode", () => {
    expect(settle(walk(), T0 + 5 * MIN, true, true)).toEqual({ outcome: "nap", at: T0 + 5 * MIN });
  });
  test("breaks end on time", () => {
    const brk: Active = { kind: "break", plannedMin: 5, startedAt: T0, endsAt: T0 + 5 * MIN, leftAt: T0 };
    expect(settle(brk, T0 + 6 * MIN, true)).toEqual({ outcome: "breakOver" });
    expect(settle(brk, T0 + MIN, true)).toEqual({ outcome: "resume" });
  });
});

describe("stats", () => {
  const done = (daysAgo: number): Session => {
    const d = new Date(T0 - daysAgo * 86_400_000).toISOString();
    return { id: String(daysAgo), kind: "focus", plannedMin: 25, actualMin: 25, result: "complete", region: "kerala", startedAt: d, endedAt: d };
  };
  test("walks today and streak", () => {
    const sessions = [done(0), done(0), done(1), done(2), done(4)];
    expect(walksToday(sessions, new Date(T0))).toBe(2);
    expect(streakDays(sessions, new Date(T0))).toBe(3);
  });
  test("streak still counts if nothing yet today", () => {
    expect(streakDays([done(1), done(2)], new Date(T0))).toBe(2);
    expect(streakDays([done(3)], new Date(T0))).toBe(0);
  });
});

describe("the long walk", () => {
  test("takes about a month at 8 hours a day", () => {
    expect(JOURNEY_MINUTES / (8 * 60)).toBeGreaterThanOrEqual(30);
  });
  test("stops are in order, unique, and visit regions in route order", () => {
    const ids = new Set(STOPS.map((s) => s.id));
    expect(ids.size).toBe(STOPS.length);
    for (let i = 1; i < STOPS.length; i++) expect(STOPS[i].at).toBeGreaterThan(STOPS[i - 1].at);
    const seen = [...new Set(STOPS.map((s) => s.region))];
    expect(seen).toEqual(REGION_ORDER);
  });
  test("a heavy user gets a landmark at least every ~5 hours", () => {
    for (let i = 1; i < STOPS.length; i++) expect(STOPS[i].at - STOPS[i - 1].at).toBeLessThanOrEqual(420);
  });
  test("every region has sightings and growth keeps going", () => {
    for (const r of REGION_ORDER) expect(SIGHTINGS[r].length).toBeGreaterThanOrEqual(6);
    expect(AGES[AGES.length - 1].at).toBe(JOURNEY_MINUTES);
  });
  test("crossing into a new region is reported", () => {
    const s = startSession(withMinutes(650), "focus", T0);
    s.active = { ...s.active!, plannedMin: 200 };
    const { reward } = completeFocus(s, T0);
    expect(reward.newRegion?.id).toBe("okavango");
    const same = startSession(withMinutes(10), "focus", T0);
    expect(completeFocus(same, T0).reward.newRegion).toBeNull();
  });
});

describe("share card", () => {
  const walk = (daysAgo: number, min = 25): Session => {
    const d = new Date(T0 - daysAgo * 86_400_000).toISOString();
    return { id: daysAgo + "-" + min, kind: "focus", plannedMin: min, actualMin: min, result: "complete", region: "kerala", startedAt: d, endedAt: d };
  };
  const sessions = [walk(0), walk(0, 50), walk(2), walk(6), walk(9, 60)];
  test("today, this week and all time", () => {
    const now = new Date(T0);
    expect(shareStats(sessions, "today", now)).toMatchObject({ minutes: 75, walks: 2, days: 1 });
    expect(shareStats(sessions, "week", now)).toMatchObject({ minutes: 125, walks: 4, days: 3 });
    expect(shareStats(sessions, "all", now)).toMatchObject({ minutes: 185, walks: 5, days: 4, places: 5 });
  });
  test("naps do not count as study time", () => {
    const nap: Session = { ...walk(0), id: "nap", result: "nap", actualMin: 7 };
    expect(shareStats([nap], "today", new Date(T0)).minutes).toBe(0);
  });
  test("formatDuration", () => {
    expect(formatDuration(45)).toBe("45 min");
    expect(formatDuration(120)).toBe("2 h");
    expect(formatDuration(200)).toBe("3 h 20 min");
  });
});
