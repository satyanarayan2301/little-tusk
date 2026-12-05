// The one main screen: header, journey strip, the walking scene and the timer.

import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FOCUS_CHOICES, REGIONS, WEATHERS } from "../domain/content";
import { ageFor, formatClock, legProgress, stopAt, streakDays, totals, walksToday } from "../domain/logic";
import { useLittleTusk } from "../state/useLittleTusk";
import { Calf, Zzz, type CalfPose } from "../ui/Calf";
import { Chip, IconButton, PaperButton, T, Tape } from "../ui/Paper";
import { Scenery } from "../ui/Scenery";
import { WeatherLayer } from "../ui/Weather";
import { C, SH } from "../ui/theme";
import { BookSheet, JourneySheet, RewardCard, SettingsSheet, ShareSheet, WeatherSheet, WelcomeCard } from "./sheets";

type SheetName = "book" | "journey" | "settings" | "weather" | "share" | null;

export function HomeScreen() {
  const insets = useSafeAreaInsets();
  const t = useLittleTusk();
  const [sheet, setSheet] = useState<SheetName>(null);
  const [scene, setScene] = useState({ w: 360, h: 400 });
  const sceneW = scene.w;
  const { saved, phase } = t;
  if (!saved) return <View style={styles.app} />;

  const total = totals(saved.sessions).totalMin;
  const active = saved.active;
  const span = active ? active.endsAt - active.startedAt : 0;
  const left = active ? active.endsAt - t.now : saved.settings.focus * 60_000;
  const done = active && span ? Math.min(1, Math.max(0, 1 - left / span)) : 0;
  // While walking, the calf moves along the trail in real time.
  const pos = phase === "focus" && active ? total + active.plannedMin * done : total;
  const { prev, next } = stopAt(pos);
  const region = REGIONS[prev.region];
  const age = ageFor(total);
  const today = walksToday(saved.sessions, new Date(t.now));
  const streak = streakDays(saved.sessions, new Date(t.now));

  const pose: CalfPose = phase === "focus" ? "walking" : phase === "sleeping" ? "sleeping" : phase === "break" ? "break" : "idle";
  const calfW = Math.min(200, sceneW * 0.52);
  const label =
    phase === "focus" ? `Walking with ${saved.name} · stay focused`
      : phase === "break" ? `Break time · tap ${saved.name} to splash 💦`
        : phase === "sleeping" ? `${saved.name} is napping on the path`
          : phase === "reward" ? "Walk complete! 🎉" : "Ready when you are";
  const pct = legProgress(pos) * 100;

  return (
    <View style={[styles.app, { paddingTop: insets.top + 10, paddingBottom: insets.bottom + 14 }]}>
      {/* Header */}
      <View style={styles.topbar}>
        <View style={{ flex: 1 }}>
          <T bold style={styles.name} numberOfLines={1}>{saved.name}</T>
          <T style={styles.age} numberOfLines={2}>{age.label} · {region.name}</T>
        </View>
        <View style={styles.actions}>
          <IconButton icon={WEATHERS.find((w) => w.id === saved.settings.weather)?.icon ?? "☀️"} label="Weather" tilt={2} onPress={() => setSheet("weather")} />
          <IconButton icon="🗺️" label="Journey map" tilt={-3} onPress={() => setSheet("journey")} />
          <IconButton icon="📔" label="Memory Book" tilt={2} onPress={() => setSheet("book")} />
          <IconButton icon="⚙️" label="Settings" tilt={-1} onPress={() => setSheet("settings")} />
        </View>
      </View>

      {/* Trail strip */}
      <View style={styles.trail}>
        <Tape />
        <View style={styles.trailLabels}>
          <T style={styles.trailText} numberOfLines={1}>{prev.emoji} {prev.name}</T>
          <T style={[styles.trailText, { textAlign: "right" }]} numberOfLines={1}>
            {next ? `${next.emoji} ${next.name} · ${Math.max(1, Math.ceil(next.at - pos))} min` : "Journey complete 🎉"}
          </T>
        </View>
        <View style={styles.bar}>
          <View style={[styles.barFill, { width: `${pct}%` }]} />
          <Text style={[styles.dot, { left: `${pct}%` }]}>🐘</Text>
        </View>
      </View>

      {/* Scene */}
      <View style={styles.scene} onLayout={(e) => setScene({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
        <Scenery region={region.id} stopId={prev.id} sky={region.sky} width={sceneW} walking={phase === "focus"} landmark={t.landmark} />
        <WeatherLayer weather={saved.settings.weather} width={scene.w} height={scene.h} layer="back" />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${saved.name} the baby elephant`}
          onPress={t.tapCalf}
          style={[styles.calfWrap, { width: calfW, left: sceneW / 2 - 0.78 * calfW, transform: [{ scale: age.grow }] }]}
        >
          <Calf width={calfW} pose={pose} poke={t.fx.poke} hop={t.fx.hop} splash={t.fx.splash} />
          {phase === "sleeping" && <View style={styles.zzz}><Zzz /></View>}
          {t.bubble && (
            <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(200)} style={styles.bubble}>
              <T style={{ fontSize: 13 }}>{t.bubble}</T>
            </Animated.View>
          )}
        </Pressable>
        <WeatherLayer weather={saved.settings.weather} width={scene.w} height={scene.h} layer="front" />
        {t.toast && (
          <Animated.View entering={FadeIn.duration(250)} exiting={FadeOut.duration(250)} style={styles.toast} pointerEvents="none">
            <T style={{ fontSize: 14 }} numberOfLines={2}>{t.toast}</T>
          </Animated.View>
        )}
      </View>

      {/* Timer panel */}
      <View style={styles.panel}>
        <T style={styles.mode}>{label}</T>
        <T bold style={styles.timer}>{formatClock(phase === "reward" ? 0 : left)}</T>
        <View style={styles.ring}>
          <View style={[styles.ringFill, { width: `${done * 100}%`, backgroundColor: phase === "break" ? C.water : C.leaf }]} />
        </View>
        <View style={styles.controls}>
          {(phase === "idle" || phase === "sleeping") && (
            <PaperButton label={phase === "sleeping" ? `Wake ${saved.name} & walk` : "Start walking"} onPress={t.start} />
          )}
          {phase === "focus" && <PaperButton kind="ghost" label={t.quitArmed ? "Tap again to give up" : "Give up"} onPress={t.giveUp} />}
          {phase === "break" && <PaperButton kind="ghost" label="End break" onPress={t.skipBreak} />}
        </View>
        {(phase === "idle" || phase === "sleeping") && (
          <View style={styles.durations}>
            {FOCUS_CHOICES.map((m, i) => (
              <Chip key={m} label={`${m} min`} active={saved.settings.focus === m} tilt={i % 2 ? 1.5 : -2} onPress={() => t.updateSettings({ focus: m })} />
            ))}
          </View>
        )}
        <T style={styles.stats}>
          🐾 {today} walk{today === 1 ? "" : "s"} today{streak > 1 ? ` · 🔥 ${streak}-day streak` : ""} · {total} min together
        </T>
      </View>

      <BookSheet visible={sheet === "book"} onClose={() => setSheet(null)} state={saved} onShare={() => setSheet("share")} />
      <ShareSheet visible={sheet === "share"} onClose={() => setSheet(null)} state={saved} />
      <WeatherSheet visible={sheet === "weather"} onClose={() => setSheet(null)} settings={saved.settings} onSettings={t.updateSettings} />
      <JourneySheet visible={sheet === "journey"} onClose={() => setSheet(null)} state={saved} />
      <SettingsSheet key={sheet === "settings" ? "open" : "closed"} visible={sheet === "settings"} onClose={() => setSheet(null)} state={saved} onRename={t.rename} onSettings={t.updateSettings} onReset={t.resetAll} />
      <RewardCard key={t.reward?.walk.id ?? "none"} reward={phase === "reward" ? t.reward : null} name={saved.name} onClose={t.closeReward} onShare={() => { t.closeReward(); setSheet("share"); }} />
      <WelcomeCard visible={!saved.welcomed} onDone={t.welcome} />
    </View>
  );
}

const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: C.kraft, paddingHorizontal: 16, gap: 14, width: "100%", maxWidth: 480, alignSelf: "center" },
  topbar: { flexDirection: "row", alignItems: "center", gap: 10 },
  name: { fontSize: 28, lineHeight: 32 },
  age: { fontSize: 13, color: C.muted },
  actions: { flexDirection: "row", gap: 7 },
  trail: { backgroundColor: C.paper, borderRadius: 4, paddingVertical: 12, paddingHorizontal: 14, boxShadow: SH.md, transform: [{ rotate: "-0.6deg" }], marginTop: 4 },
  trailLabels: { flexDirection: "row", justifyContent: "space-between", gap: 8, marginBottom: 9 },
  trailText: { fontSize: 13, color: C.muted, flexShrink: 1 },
  bar: { height: 10, backgroundColor: C.paper2, borderRadius: 99, boxShadow: "inset 0px 1px 2px rgba(90,59,28,0.25)" },
  barFill: { position: "absolute", left: 0, top: 0, bottom: 0, backgroundColor: C.accent, borderRadius: 99 },
  dot: { position: "absolute", top: -9, marginLeft: -11, fontSize: 18, transform: [{ scaleX: -1 }] },
  scene: { flex: 1, minHeight: 280, borderRadius: 14, overflow: "hidden", boxShadow: SH.lg },
  calfWrap: { position: "absolute", bottom: 14, transformOrigin: "bottom" },
  zzz: { position: "absolute", left: "68%", top: "2%" },
  bubble: {
    position: "absolute", left: "58%", top: -26, backgroundColor: C.paper, borderRadius: 10, paddingVertical: 6, paddingHorizontal: 11,
    boxShadow: SH.md, transform: [{ rotate: "-2deg" }], minWidth: 120,
  },
  toast: {
    position: "absolute", top: 14, alignSelf: "center", maxWidth: "92%", backgroundColor: C.paper, borderRadius: 6,
    paddingVertical: 8, paddingHorizontal: 14, boxShadow: SH.md, transform: [{ rotate: "-1deg" }],
  },
  panel: { backgroundColor: C.paper, borderRadius: 6, paddingTop: 14, paddingBottom: 16, paddingHorizontal: 16, alignItems: "center", boxShadow: SH.md, transform: [{ rotate: "0.5deg" }] },
  mode: { color: C.muted, fontSize: 14 },
  timer: { fontSize: 62, lineHeight: 72, fontVariant: ["tabular-nums"], textShadowColor: C.paper2, textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 0 },
  ring: { alignSelf: "stretch", height: 8, backgroundColor: C.paper2, borderRadius: 99, marginHorizontal: 8, marginTop: 4, marginBottom: 12, overflow: "hidden" },
  ringFill: { height: "100%" },
  controls: { flexDirection: "row", justifyContent: "center" },
  durations: { flexDirection: "row", gap: 8, marginTop: 12 },
  stats: { marginTop: 12, fontSize: 13, color: C.muted, textAlign: "center" },
});
