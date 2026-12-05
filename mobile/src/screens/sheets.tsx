// Memory Book, Journey map, Settings, the walk-complete card and Welcome.

import { useEffect, useRef, useState, type ComponentRef } from "react";
import { Platform, Pressable, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import * as Sharing from "expo-sharing";
import { captureRef } from "react-native-view-shot";
import { REGIONS, SHARE_HANDLE, SHARE_HASHTAG, STOPS, WEATHERS } from "../domain/content";
import { shareStats, stopAt, totals, type Reward, type ShareRange } from "../domain/logic";
import type { SavedState, Settings } from "../domain/model";
import { Chip, PaperButton, T } from "../ui/Paper";
import { CARD_H, CARD_W, ShareCard } from "../ui/ShareCard";
import { Postcard } from "../ui/Postcard";
import { Sheet } from "../ui/Sheet";
import { C, F, SH } from "../ui/theme";

// ---------- Memory Book ----------
export function BookSheet({ visible, onClose, state, onShare }: { visible: boolean; onClose: () => void; state: SavedState; onShare: () => void }) {
  const entries = [...state.book].reverse();
  const rows: (typeof entries)[] = [];
  for (let i = 0; i < entries.length; i += 2) rows.push(entries.slice(i, i + 2));
  const tilts = [-1.5, 1.2, 0.8, -1];
  return (
    <Sheet visible={visible} onClose={onClose} title="📔 Memory Book" subtitle="Elephants never forget. Every walk you finish together is saved here.">
      <PaperButton kind="ghost" label="📤 Share my progress" onPress={onShare} style={{ alignSelf: "center", marginBottom: 14 }} />
      {entries.length === 0 ? (
        <T style={styles.empty}>No memories yet.{"\n"}Finish your first walk with {state.name} 🐘</T>
      ) : (
        rows.map((row, r) => (
          <View key={r} style={styles.bookRow}>
            {row.map((e, i) => <Postcard key={e.id} entry={e} name={state.name} tilt={tilts[(r * 2 + i) % 4]} />)}
            {row.length === 1 && <View style={{ flex: 1 }} />}
          </View>
        ))
      )}
    </Sheet>
  );
}

// ---------- Journey ----------
export function JourneySheet({ visible, onClose, state }: { visible: boolean; onClose: () => void; state: SavedState }) {
  const total = totals(state.sessions).totalMin;
  const cur = stopAt(total).prev.id;
  const reached = STOPS.filter((s) => s.at <= total).length;
  return (
    <Sheet visible={visible} onClose={onClose} title="🗺️ The Long Walk" subtitle={`${state.name} has walked ${total} minutes with you across ${reached} of ${STOPS.length} places.`}>
      {STOPS.map((s, i) => {
        const header = i === 0 || STOPS[i - 1].region !== s.region ? REGIONS[s.region].name : null;
        const locked = s.at > total;
        const current = s.id === cur;
        return (
          <View key={s.id}>
            {header && <T bold style={styles.regionTitle}>{header}</T>}
            <View style={[styles.stop, locked && { opacity: 0.55 }, current && styles.stopCurrent, i % 2 === 0 && { transform: [{ rotate: "-0.4deg" }] }]}>
              <Text style={styles.stopEmoji}>{locked ? "🔒" : s.emoji}</Text>
              <View style={{ flex: 1 }}>
                <T bold>{s.name}</T>
                <T style={styles.stopMin}>{locked ? `${s.at - total} more minutes` : current ? `${state.name} is here` : "Visited ✓"}</T>
              </View>
            </View>
          </View>
        );
      })}
    </Sheet>
  );
}

// ---------- Share my progress ----------
const RANGES: { id: ShareRange; label: string }[] = [{ id: "today", label: "Today" }, { id: "week", label: "This week" }, { id: "all", label: "All time" }];

export function ShareSheet({ visible, onClose, state }: { visible: boolean; onClose: () => void; state: SavedState }) {
  const [range, setRange] = useState<ShareRange>("week");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const card = useRef<ComponentRef<typeof View>>(null);
  const stats = shareStats(state.sessions, range, new Date());
  const canShare = Platform.OS !== "web";

  const share = async () => {
    if (!card.current || busy) return;
    setBusy(true);
    setNote(null);
    try {
      // Capture the card at Instagram portrait size (4:5).
      const uri = await captureRef(card, { format: "png", quality: 1, width: 1080, height: 1350, result: "tmpfile" });
      if (!(await Sharing.isAvailableAsync())) { setNote("Sharing isn't available on this device."); return; }
      await Sharing.shareAsync(uri, { mimeType: "image/png", dialogTitle: "Share your Little Tusk progress " + SHARE_HASHTAG });
    } catch (e) {
      console.warn("share failed", e);
      setNote("Couldn't create the image. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="📤 Share my progress" subtitle={"Show what you achieved. Tag " + SHARE_HANDLE + " and use " + SHARE_HASHTAG + "!"}>
      <View style={styles.rangeRow}>
        {RANGES.map((r, i) => <Chip key={r.id} label={r.label} active={range === r.id} tilt={i % 2 ? 1.5 : -1.5} onPress={() => setRange(r.id)} />)}
      </View>
      <View style={styles.cardWrap}>
        <ShareCard ref={card} stats={stats} name={state.name} />
      </View>
      {stats.minutes === 0 && <T style={styles.sub}>No finished walks in this range yet. Finish a walk to fill your card!</T>}
      {canShare
        ? <PaperButton label={busy ? "Preparing…" : "Share image"} onPress={share} style={{ alignSelf: "center", marginTop: 10 }} />
        : <T style={styles.sub}>Sharing works in the Android app.</T>}
      {note && <T style={styles.sub}>{note}</T>}
    </Sheet>
  );
}

// ---------- Weather ----------
export function WeatherSheet({ visible, onClose, settings, onSettings }: { visible: boolean; onClose: () => void; settings: Settings; onSettings: (patch: Partial<Settings>) => void }) {
  return (
    <Sheet visible={visible} onClose={onClose} title="🌦️ Weather" subtitle="Pick the weather for every region of the journey.">
      <View style={styles.weatherGrid}>
        {WEATHERS.map((w, i) => {
          const active = settings.weather === w.id;
          return (
            <Pressable
              key={w.id}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={w.label}
              onPress={() => onSettings({ weather: w.id })}
              style={[styles.weatherCard, active && styles.weatherActive, { transform: [{ rotate: [-1.2, 1, 0.8, -0.8][i] + "deg" }] }]}
            >
              <Text style={{ fontSize: 34 }}>{w.icon}</Text>
              <T bold style={{ fontSize: 16, marginTop: 4 }}>{w.label}</T>
              <T style={{ fontSize: 12, color: C.muted, textAlign: "center" }}>{w.hint}</T>
            </Pressable>
          );
        })}
      </View>
      <Row label="Weather sounds" hint="Rain, wind and snow sounds while the app is open." value={settings.ambient} onChange={(v) => onSettings({ ambient: v })} />
    </Sheet>
  );
}

// ---------- Settings ----------
interface SettingsProps {
  visible: boolean;
  onClose: () => void;
  state: SavedState;
  onRename: (name: string) => void;
  onSettings: (patch: Partial<Settings>) => void;
  onReset: () => void;
}

export function SettingsSheet({ visible, onClose, state, onRename, onSettings, onReset }: SettingsProps) {
  const [name, setName] = useState(state.name);
  const [armed, setArmed] = useState(false);
  const s = state.settings;
  const brk = (d: number) => onSettings({ brk: Math.min(30, Math.max(1, s.brk + d)) });
  return (
    <Sheet visible={visible} onClose={() => { onRename(name); onClose(); }} title="⚙️ Settings">
      <T style={styles.label}>{"Calf's name"}</T>
      <TextInput value={name} onChangeText={setName} onEndEditing={() => onRename(name)} maxLength={16} style={styles.input} placeholder="Pebble" placeholderTextColor={C.muted} />

      <T style={styles.label}>Break length</T>
      <View style={styles.stepper}>
        <Pressable accessibilityLabel="Shorter break" onPress={() => brk(-1)} style={styles.stepBtn}><T bold style={{ fontSize: 20 }}>−</T></Pressable>
        <T bold style={{ fontSize: 18, minWidth: 70, textAlign: "center" }}>{s.brk} min</T>
        <Pressable accessibilityLabel="Longer break" onPress={() => brk(1)} style={styles.stepBtn}><T bold style={{ fontSize: 20 }}>+</T></Pressable>
      </View>

      <Row label="Sounds" value={s.sound} onChange={(v) => onSettings({ sound: v })} />
      <Row label="Nap if I leave the app" hint="Leaving for more than 10 seconds during a walk puts your calf to sleep." value={s.strict} onChange={(v) => onSettings({ strict: v })} />
      <Row label="Demo mode" hint="1 minute passes in 1 second." value={s.demo} onChange={(v) => onSettings({ demo: v })} />

      <PaperButton
        kind="danger"
        label={armed ? "Tap again to erase everything" : "Reset all progress"}
        style={{ marginTop: 16, alignSelf: "flex-start", marginLeft: 0 }}
        onPress={() => { if (armed) { onReset(); onClose(); } else setArmed(true); }}
      />
    </Sheet>
  );
}

function Row({ label, hint, value, onChange }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={styles.row}>
      <View style={{ flex: 1, paddingRight: 10 }}>
        <T style={{ fontSize: 15 }}>{label}</T>
        {hint && <T style={{ fontSize: 12, color: C.muted }}>{hint}</T>}
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: C.accent, false: "#d9c6a5" }} thumbColor={C.paper} />
    </View>
  );
}

// ---------- Walk complete ----------
export function RewardCard({ reward, name, onClose, onShare }: { reward: Reward | null; name: string; onClose: () => void; onShare: () => void }) {
  // Wait a moment so the calf's happy hop is visible first.
  // The parent remounts this per reward (via `key`), so it starts hidden each time.
  const [show, setShow] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setShow(true), 900);
    return () => clearTimeout(id);
  }, []);
  if (!reward) return null;
  const lastStop = reward.reached[reward.reached.length - 1];
  const card = lastStop ? { id: "r", type: "stop" as const, date: reward.walk.date, stopId: lastStop.id } : reward.walk;
  return (
    <Sheet visible={show} center onClose={onClose}>
      <T bold style={styles.h2}>+{reward.min} minutes walked 🐾</T>
      {reward.newRegion && (
        <View style={[styles.newRegion, { backgroundColor: reward.newRegion.card }]}>
          <T bold style={{ fontSize: 13, color: C.muted }}>NEW REGION</T>
          <T bold style={{ fontSize: 20 }}>Welcome to {reward.newRegion.name}!</T>
        </View>
      )}
      <Postcard entry={card} name={name} big />
      {lastStop
        ? <T style={styles.sub}>🎉 New place reached! Saved in your Memory Book.</T>
        : <T style={styles.sub}>On the way, {name} saw {reward.sighting[0]} {reward.sighting[1]}</T>}
      {reward.ageBefore.label !== reward.ageAfter.label && (
        <T style={styles.sub}>🎂 {name} grew up a little: now a <T bold>{reward.ageAfter.label}</T>!</T>
      )}
      {reward.next && <T style={styles.sub}>Next stop: {reward.next.emoji} {reward.next.name} in {reward.next.at - reward.totalMin} min</T>}
      <PaperButton label="Take a break 🌿" onPress={onClose} style={{ marginTop: 8 }} />
      <PaperButton kind="ghost" label="📤 Share" onPress={onShare} style={{ marginTop: 2 }} />
    </Sheet>
  );
}

// ---------- Welcome ----------
export function WelcomeCard({ visible, onDone }: { visible: boolean; onDone: (name: string) => void }) {
  const [name, setName] = useState("");
  return (
    <Sheet visible={visible} center dismissable={false}>
      <Text style={{ fontSize: 60, marginBottom: 4 }}>🐘</Text>
      <T bold style={[styles.h2, { textAlign: "center" }]}>A baby elephant wants to walk with you</T>
      <T style={[styles.sub, { textAlign: "center" }]}>
        While you focus, your calf walks across forests, rivers and savannas. Stay focused and you reach new places. Give up and your calf takes a nap on the path.
      </T>
      <T style={[styles.label, { alignSelf: "stretch" }]}>Name your calf</T>
      <TextInput value={name} onChangeText={setName} maxLength={16} placeholder="Pebble" placeholderTextColor={C.muted} style={[styles.input, { alignSelf: "stretch" }]} returnKeyType="done" onSubmitEditing={() => onDone(name)} />
      <PaperButton label="Let's go" onPress={() => onDone(name)} style={{ marginTop: 6 }} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  empty: { color: C.muted, textAlign: "center", paddingVertical: 30 },
  bookRow: { flexDirection: "row", gap: 14, marginBottom: 14 },
  regionTitle: { fontSize: 15, marginTop: 14, marginBottom: 8 },
  stop: { flexDirection: "row", alignItems: "center", gap: 12, padding: 10, borderRadius: 6, marginBottom: 8, backgroundColor: C.paper2, boxShadow: SH.sm },
  stopCurrent: { backgroundColor: "#ffe3cf", borderWidth: 2, borderStyle: "dashed", borderColor: C.accent },
  stopEmoji: { fontSize: 26, width: 36, textAlign: "center" },
  stopMin: { fontSize: 12, color: C.muted },
  label: { fontSize: 14, color: C.muted, marginTop: 10, marginBottom: 6 },
  input: {
    fontFamily: F.regular, fontSize: 16, color: C.ink, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 8,
    borderWidth: 2, borderStyle: "dashed", borderColor: "#d9c6a5", backgroundColor: "#fff",
  },
  stepper: { flexDirection: "row", alignItems: "center", gap: 6 },
  stepBtn: { width: 44, height: 40, borderRadius: 10, backgroundColor: C.paper2, alignItems: "center", justifyContent: "center", boxShadow: SH.sm },
  row: { flexDirection: "row", alignItems: "center", marginTop: 14 },
  h2: { fontSize: 22, marginBottom: 4 },
  rangeRow: { flexDirection: "row", justifyContent: "center", gap: 8, marginBottom: 12 },
  cardWrap: { alignSelf: "center", width: CARD_W, height: CARD_H, boxShadow: SH.lg, borderRadius: 4, overflow: "hidden" },
  weatherGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12, justifyContent: "space-between" },
  weatherCard: { width: "47%", alignItems: "center", paddingVertical: 14, paddingHorizontal: 8, borderRadius: 8, backgroundColor: C.paper2, boxShadow: SH.sm },
  weatherActive: { backgroundColor: "#ffe3cf", borderWidth: 2, borderStyle: "dashed", borderColor: C.accent },
  newRegion: {
    alignSelf: "stretch", alignItems: "center", paddingVertical: 8, borderRadius: 6, marginTop: 6,
    borderWidth: 2, borderStyle: "dashed", borderColor: "rgba(255,250,240,0.9)", transform: [{ rotate: "1deg" }],
  },
  sub: { color: C.muted, fontSize: 14, marginVertical: 4, textAlign: "center" },
});
