// The app's state and flow: loading/saving, the focus → reward → break loop,
// what happens when you leave the app, and the calf's little reactions.

import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Platform } from "react-native";
import { POKE_THOUGHTS, SPLASH_THOUGHTS, WALK_THOUGHTS, WEATHER_THOUGHTS, DEFAULT_NAME } from "../domain/content";
import {
  GRACE_MS, completeFocus, napFocus, settle, startSession, stopAt, totals, type Reward,
} from "../domain/logic";
import { freshState, type SavedState, type Settings } from "../domain/model";
import { loadState, saveState } from "../data/storage";
import { hapticSuccess, hapticTap, playSound, setAmbient, type SoundName } from "../platform/feedback";
import { cancelReminder, ensureNotifications, scheduleReminder } from "../platform/notifications";

export type Phase = "idle" | "focus" | "break" | "sleeping" | "reward";

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const KEEP_AWAKE_TAG = "walk";

export function useLittleTusk() {
  const [saved, setSaved] = useState<SavedState | null>(null);
  const savedRef = useRef<SavedState | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [now, setNow] = useState(() => Date.now());
  const [reward, setReward] = useState<Reward | null>(null);
  const [bubble, setBubble] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [landmark, setLandmark] = useState<string | null>(null);
  const [fx, setFx] = useState({ poke: 0, hop: 0, splash: 0 });
  const [quitArmed, setQuitArmed] = useState(false);
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const later = (key: string, ms: number, fn: () => void) => {
    clearTimeout(timers.current[key]);
    timers.current[key] = setTimeout(fn, ms);
  };

  /** Update state, keep the ref current for event listeners, and save. */
  const commit = useCallback((next: SavedState) => {
    savedRef.current = next;
    setSaved(next);
    saveState(next);
  }, []);

  const sound = (name: SoundName) => { if (savedRef.current?.settings.sound) playSound(name); };
  const say = (text: string, ms = 2600) => { setBubble(text); later("bubble", ms, () => setBubble(null)); };
  const showToast = (text: string, ms = 3200) => { setToast(text); later("toast", ms, () => setToast(null)); };
  const bump = (k: keyof typeof fx) => setFx((f) => ({ ...f, [k]: f[k] + 1 }));
  const walkThoughts = () => [...WALK_THOUGHTS, ...WEATHER_THOUGHTS[savedRef.current?.settings.weather ?? "clear"]];

  // ---------- Flow ----------

  const finishWalk = (state: SavedState, at: number) => {
    const { state: next, reward: r } = completeFocus(state, at);
    commit(next);
    setReward(r);
    setPhase("reward");
    setBubble(null);
    setLandmark(r.reached.length ? r.reached[r.reached.length - 1].emoji : r.sighting[1]);
    bump("hop");
    sound("chime");
    later("hello", 450, () => sound("hello"));
    hapticSuccess();
  };

  const nap = (state: SavedState, at: number, why: "gaveUp" | "left") => {
    cancelReminder();
    commit(napFocus(state, at));
    setPhase("sleeping");
    setBubble(null);
    showToast(why === "left" ? `You left, so ${state.name} lay down for a nap 💤` : `${state.name} got sleepy and lay down on the path 💤`, 4200);
  };

  const beginBreak = useCallback(() => {
    const s = savedRef.current;
    if (!s) return;
    const next = startSession(s, "break", Date.now());
    commit(next);
    setPhase("break");
    setReward(null);
    scheduleReminder(next.active!.endsAt, `🐘 ${s.name} is ready`, "Break's over. Another walk?");
  }, [commit]);

  const endBreak = (state: SavedState, quiet = false) => {
    commit({ ...state, active: null });
    setPhase("idle");
    cancelReminder();
    if (!quiet) { showToast(`${state.name} is ready for another walk`); sound("hello"); }
  };

  // ---------- Load + settle whatever was running when the app closed ----------
  useEffect(() => {
    let alive = true;
    const pendingTimers = timers.current;
    loadState().then((s) => {
      if (!alive) return;
      savedRef.current = s;
      setSaved(s);
      setLandmark(stopAt(totals(s.sessions).totalMin).prev.emoji);
      const r = settle(s.active, Date.now(), s.settings.strict, true);
      if (r.outcome === "complete") finishWalk(s, s.active!.endsAt);
      else if (r.outcome === "nap") nap(s, r.at, "left");
      else if (r.outcome === "breakOver") endBreak(s, true);
      else if (r.outcome === "resume") {
        const next = { ...s, active: { ...s.active!, leftAt: null } };
        commit(next);
        setPhase(next.active.kind);
      }
    });
    return () => { alive = false; Object.values(pendingTimers).forEach(clearTimeout); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------- Ticking ----------
  const running = phase === "focus" || phase === "break";
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      const s = savedRef.current;
      if (!s?.active || t < s.active.endsAt || AppState.currentState !== "active") return;
      if (s.active.kind === "focus") { cancelReminder(); finishWalk(s, s.active.endsAt); } else endBreak(s);
    }, 250);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  // Calf thoughts while walking.
  useEffect(() => {
    if (phase !== "focus") return;
    const id = setInterval(() => say(pick(walkThoughts())), saved?.settings.demo ? 7000 : 90_000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, saved?.settings.demo]);

  // Keep the screen on during a walk so auto-lock doesn't count as leaving.
  useEffect(() => {
    if (Platform.OS === "web" || phase !== "focus") return;
    activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {});
    return () => { deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {}); };
  }, [phase]);

  // ---------- Weather sound ----------
  const [appActive, setAppActive] = useState(AppState.currentState === "active");
  useEffect(() => {
    const sub = AppState.addEventListener("change", (st) => setAppActive(st === "active"));
    return () => sub.remove();
  }, []);
  const weather = saved?.settings.weather ?? "clear";
  const ambientOn = !!saved?.settings.sound && !!saved?.settings.ambient && appActive;
  useEffect(() => {
    setAmbient(ambientOn ? weather : "clear");
  }, [weather, ambientOn]);
  useEffect(() => () => setAmbient("clear"), []);

  // ---------- Leaving and coming back ----------
  useEffect(() => {
    const sub = AppState.addEventListener("change", (st) => {
      const s = savedRef.current;
      if (!s?.active || s.active.kind !== "focus") return;
      if (st === "background") {
        const t = Date.now();
        commit({ ...s, active: { ...s.active, leftAt: t } });
        if (s.settings.strict && s.active.endsAt - t > GRACE_MS) {
          scheduleReminder(t + 1500, `🥺 ${s.name} is getting sleepy`, `Come back within ${GRACE_MS / 1000} seconds to keep walking.`);
        }
      } else if (st === "active" && s.active.leftAt != null) {
        const t = Date.now();
        const r = settle(s.active, t, s.settings.strict);
        if (r.outcome === "nap") nap(s, r.at, "left");
        else if (r.outcome === "complete") { cancelReminder(); finishWalk(s, s.active.endsAt); }
        else {
          const next = { ...s, active: { ...s.active, leftAt: null } };
          commit(next);
          scheduleReminder(next.active.endsAt, "🎉 Walk complete!", `${s.name} walked ${next.active.plannedMin} minutes with you. Time for a break 🌿`);
          later("back", 300, () => say("You're back! I kept walking 🐾"));
        }
        setNow(t);
      }
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------- Actions ----------

  const start = () => {
    const s = savedRef.current;
    if (!s) return;
    const t = Date.now();
    const next = startSession(s, "focus", t);
    commit(next);
    setNow(t);
    setPhase("focus");
    setQuitArmed(false);
    setLandmark(null);
    const { next: target } = stopAt(totals(s.sessions).totalMin);
    showToast(target ? `${s.name} sets off toward ${target.name} ${target.emoji}` : `${s.name} goes for a happy wander`);
    ensureNotifications().then(() =>
      scheduleReminder(next.active!.endsAt, "🎉 Walk complete!", `${s.name} walked ${next.active!.plannedMin} minutes with you. Time for a break 🌿`));
  };

  const giveUp = () => {
    const s = savedRef.current;
    if (!s?.active) return;
    if (!quitArmed) {
      setQuitArmed(true);
      say("Are we stopping? 🥺");
      later("quit", 3000, () => setQuitArmed(false));
      return;
    }
    clearTimeout(timers.current.quit);
    setQuitArmed(false);
    nap(s, Date.now(), "gaveUp");
  };

  const skipBreak = () => { const s = savedRef.current; if (s) endBreak(s); };

  const closeReward = () => beginBreak();

  const tapCalf = () => {
    hapticTap();
    const name = savedRef.current?.name ?? DEFAULT_NAME;
    if (phase === "sleeping") return say("zzz… five more minutes…");
    if (phase === "focus") return say(pick(walkThoughts()));
    if (phase === "break") { bump("poke"); bump("splash"); sound("splash"); return say(pick(SPLASH_THOUGHTS), 1500); }
    bump("poke"); sound("hello"); say(pick(POKE_THOUGHTS).replace("{name}", name));
  };

  const updateSettings = (patch: Partial<Settings>) => {
    const s = savedRef.current;
    if (s) commit({ ...s, settings: { ...s.settings, ...patch } });
  };

  const rename = (name: string) => {
    const s = savedRef.current;
    if (s) commit({ ...s, name: name.trim().slice(0, 16) || DEFAULT_NAME });
  };

  const welcome = (name: string) => {
    const s = savedRef.current;
    if (!s) return;
    const n = name.trim().slice(0, 16) || DEFAULT_NAME;
    commit({ ...s, name: n, welcomed: true });
    setPhase("idle");
    bump("poke");
    sound("hello");
    say(`Hi! I'm ${n} 🩷`, 3000);
  };

  const resetAll = () => {
    cancelReminder();
    const fresh = { ...freshState(DEFAULT_NAME), welcomed: true };
    commit(fresh);
    setPhase("idle");
    setReward(null);
    setLandmark(stopAt(0).prev.emoji);
  };

  return {
    saved, phase, now, reward, bubble, toast, landmark, fx, quitArmed,
    start, giveUp, skipBreak, closeReward, tapCalf, updateSettings, rename, welcome, resetAll,
  };
}
