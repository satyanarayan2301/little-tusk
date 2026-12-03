// Local-first storage. Everything lives on the phone for now; cloud backup
// arrives with sign-in (docs/HLD.md §8). Only this file touches storage, so it
// can move to SQLite/MMKV later without changing the rest of the app.

import AsyncStorage from "@react-native-async-storage/async-storage";
import { DEFAULT_NAME } from "../domain/content";
import { DEFAULT_SETTINGS, freshState, type SavedState } from "../domain/model";

const KEY = "littletusk.v1";

export async function loadState(): Promise<SavedState> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as Partial<SavedState>;
      const base = freshState(DEFAULT_NAME);
      return {
        ...base,
        ...s,
        version: 1,
        settings: { ...DEFAULT_SETTINGS, ...(s.settings ?? {}) },
        sessions: Array.isArray(s.sessions) ? s.sessions : [],
        book: Array.isArray(s.book) ? s.book : [],
        active: s.active ?? null,
      };
    }
  } catch (e) {
    console.warn("Could not read saved progress", e);
  }
  return freshState(DEFAULT_NAME);
}

let pending: Promise<void> = Promise.resolve();
/** Saves are chained so an older write can never land after a newer one. */
export function saveState(state: SavedState): Promise<void> {
  pending = pending.then(() => AsyncStorage.setItem(KEY, JSON.stringify(state))).catch((e) => console.warn("Could not save progress", e));
  return pending;
}
