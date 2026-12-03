// Saved data model. Sessions and Memory Book entries are append-only with
// IDs made on the phone, so they can later be merged across devices by id
// (see docs/HLD.md §5). Totals are always recalculated, never stored.

import type { RegionId } from "./content";

export interface Settings {
  /** Focus length in minutes. */
  focus: number;
  /** Break length in minutes. */
  brk: number;
  sound: boolean;
  /** 1 minute passes in 1 second (for trying the app quickly). */
  demo: boolean;
  /** The calf naps if you leave the app during a walk. */
  strict: boolean;
  /** Weather shown in every region. */
  weather: Weather;
  /** Play the looping weather sound (rain, wind, snow). */
  ambient: boolean;
}

export type Weather = "clear" | "windy" | "rainy" | "snowy";

export interface Session {
  id: string;
  kind: "focus";
  plannedMin: number;
  /** Minutes actually walked (equals plannedMin when complete). */
  actualMin: number;
  result: "complete" | "nap";
  region: RegionId;
  startedAt: string; // ISO
  endedAt: string; // ISO
}

export type BookEntry =
  | { id: string; type: "walk"; date: string; min: number; region: RegionId; sight: string; emoji: string }
  | { id: string; type: "stop"; date: string; stopId: string }
  | { id: string; type: "nap"; date: string; min: number };

/** A walk or break in progress. Saved so it survives the app being closed. */
export interface Active {
  kind: "focus" | "break";
  plannedMin: number;
  startedAt: number; // epoch ms
  endsAt: number; // epoch ms
  /** When the user left the app during this session, if they did. */
  leftAt: number | null;
}

export interface SavedState {
  version: 1;
  name: string;
  welcomed: boolean;
  settings: Settings;
  sessions: Session[];
  book: BookEntry[];
  active: Active | null;
}

export const DEFAULT_SETTINGS: Settings = { focus: 25, brk: 5, sound: true, demo: false, strict: true, weather: "clear", ambient: true };

export function freshState(name = "Pebble"): SavedState {
  return { version: 1, name, welcomed: false, settings: { ...DEFAULT_SETTINGS }, sessions: [], book: [], active: null };
}
