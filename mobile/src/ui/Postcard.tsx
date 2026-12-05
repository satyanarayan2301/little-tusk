// Memory Book postcards: coloured card, big emoji, a little stamp.

import { StyleSheet, Text, View } from "react-native";
import { NAP_CARD, REGIONS, STOPS } from "../domain/content";
import { fill } from "../domain/logic";
import type { BookEntry } from "../domain/model";
import { T } from "./Paper";
import { C, SH } from "./theme";

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });

export function Postcard({ entry, name, big = false, tilt = 0 }: { entry: BookEntry; name: string; big?: boolean; tilt?: number }) {
  let bg = NAP_CARD, emoji = "💤", title = "Nap on the path", note = "", meta = fmtDate(entry.date), stamp: string | null = null;
  if (entry.type === "stop") {
    const s = STOPS.find((x) => x.id === entry.stopId);
    if (!s) return null;
    bg = REGIONS[s.region].card; emoji = s.emoji; title = s.name; note = fill(s.note, name); meta += " · Landmark"; stamp = REGIONS[s.region].short;
  } else if (entry.type === "walk") {
    const r = REGIONS[entry.region];
    bg = r.card; emoji = entry.emoji; title = `Saw ${entry.sight}`; note = `${entry.min}-minute walk through ${r.name}`; stamp = r.short;
  } else {
    note = `${name} got sleepy after ${entry.min} min. Next time!`;
  }
  return (
    <View style={[styles.card, big && styles.big, { backgroundColor: bg, transform: [{ rotate: `${big ? -1 : tilt}deg` }] }]}>
      {stamp && <View style={styles.stamp}><T style={styles.stampText}>{stamp}</T></View>}
      <Text style={[styles.emoji, big && { fontSize: 60 }]}>{emoji}</Text>
      <View>
        <T bold style={[styles.title, big && { fontSize: 20 }]}>{title}</T>
        <T style={[styles.note, big && { fontSize: 15 }]}>{note}</T>
        <T style={styles.meta}>{meta}</T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 4, padding: 10, minHeight: 140, justifyContent: "space-between", boxShadow: SH.md, flex: 1 },
  big: { minHeight: 190, padding: 16, marginVertical: 10, flex: 0, alignSelf: "stretch" },
  emoji: { fontSize: 36, textShadowColor: "rgba(90,59,28,0.35)", textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 3, alignSelf: "flex-start" },
  title: { fontSize: 14, marginTop: 4 },
  note: { fontSize: 12, marginTop: 3 },
  meta: { fontSize: 11, opacity: 0.75, marginTop: 4 },
  stamp: {
    position: "absolute", top: 8, right: 8, backgroundColor: C.paper, paddingVertical: 3, paddingHorizontal: 5, borderRadius: 2,
    borderWidth: 1.5, borderStyle: "dashed", borderColor: "#e0cfb0", transform: [{ rotate: "4deg" }], boxShadow: "0px 1px 2px rgba(90,59,28,0.3)", zIndex: 1,
  },
  stampText: { fontSize: 9, letterSpacing: 0.5 },
});
