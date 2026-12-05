// The "share my progress" card: a paper postcard of how much you studied,
// with the calf in its current scene. Captured as a 1080×1350 PNG for sharing.

import { forwardRef, type ComponentRef } from "react";
import { Image, StyleSheet, View } from "react-native";
import { REGIONS, SHARE_HANDLE, SHARE_HASHTAG } from "../domain/content";
import { formatDuration, type ShareStats } from "../domain/logic";
import { Calf } from "./Calf";
import { T, Tape } from "./Paper";
import { Scenery } from "./Scenery";
import { C, SH } from "./theme";

export const CARD_W = 320;
export const CARD_H = 400;

const RANGE_TITLE = { today: "Today", week: "This week", all: "All time" } as const;

const fmtDay = (d: Date) => d.toLocaleDateString(undefined, { day: "numeric", month: "short" });

export const ShareCard = forwardRef<ComponentRef<typeof View>, { stats: ShareStats; name: string }>(function ShareCard({ stats, name }, ref) {
  const region = REGIONS[stats.stop.region];
  const dates = stats.range === "today" ? fmtDay(stats.to) : stats.from ? fmtDay(stats.from) + " – " + fmtDay(stats.to) : fmtDay(stats.to);
  const chips = [
    stats.streak > 1 ? "🔥 " + stats.streak + "-day streak" : null,
    stats.range !== "today" ? "📅 " + stats.days + (stats.days === 1 ? " day" : " days") : null,
    "🐾 " + stats.walks + (stats.walks === 1 ? " walk" : " walks"),
    "📍 " + stats.places + "/" + stats.totalPlaces + " places",
  ].filter(Boolean) as string[];

  return (
    <View ref={ref} collapsable={false} style={styles.card}>
      <View style={styles.paper}>
        <Tape width={86} rotate={-2} top={-10} />
        <View style={styles.scene}>
          <Scenery region={region.id} stopId={stats.stop.id} sky={region.sky} width={CARD_W - 36} walking={false} landmark={stats.stop.emoji} />
          <View style={styles.calf}>
            <Calf width={118} pose="idle" poke={0} hop={0} splash={0} />
          </View>
        </View>

        <T style={styles.range}>{RANGE_TITLE[stats.range].toUpperCase()} · {dates}</T>
        <T bold style={styles.big}>{formatDuration(stats.minutes)}</T>
        <T style={styles.sub}>of focus with {name} 🐘</T>

        <View style={styles.chips}>
          {chips.map((c, i) => (
            <View key={c} style={[styles.chip, { transform: [{ rotate: (i % 2 ? 1.5 : -1.5) + "deg" }] }]}>
              <T style={{ fontSize: 11 }}>{c}</T>
            </View>
          ))}
        </View>
        <T style={styles.where}>Now at {stats.stop.emoji} {stats.stop.name} · {stats.regionName}</T>
      </View>

      <View style={styles.footer}>
        <Image source={require("../../assets/splash-icon.png")} style={{ width: 22, height: 22 }} />
        <T bold style={{ fontSize: 14 }}>Little Tusk</T>
        <T style={styles.tag}>{SHARE_HANDLE}  {SHARE_HASHTAG}</T>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: { width: CARD_W, height: CARD_H, backgroundColor: C.kraft, padding: 14, paddingTop: 18, justifyContent: "space-between" },
  paper: { flex: 1, backgroundColor: C.paper, borderRadius: 6, padding: 8, alignItems: "center", boxShadow: SH.md, transform: [{ rotate: "-0.6deg" }] },
  scene: { alignSelf: "stretch", height: 150, borderRadius: 8, overflow: "hidden" },
  calf: { position: "absolute", left: 40, bottom: 4 },
  range: { fontSize: 10, letterSpacing: 1, color: C.muted, marginTop: 8 },
  big: { fontSize: 38, lineHeight: 44, color: C.ink },
  sub: { fontSize: 13, color: C.muted, marginTop: -2 },
  chips: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 6, marginTop: 8 },
  chip: { backgroundColor: C.paper2, borderRadius: 6, paddingVertical: 3, paddingHorizontal: 7, boxShadow: SH.sm },
  where: { fontSize: 11, color: C.muted, marginTop: 7, textAlign: "center" },
  footer: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 10, paddingHorizontal: 4 },
  tag: { flex: 1, textAlign: "right", fontSize: 11, color: C.accentDark },
});
