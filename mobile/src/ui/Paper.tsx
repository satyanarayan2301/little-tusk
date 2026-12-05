// Paper building blocks: tape strips, tilted cards and stitched buttons.

import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import { C, F, SH } from "./theme";

export function Tape({ width = 74, rotate = -3, top = -9 }: { width?: number; rotate?: number; top?: number }) {
  return <View pointerEvents="none" style={{ position: "absolute", top, left: "50%", marginLeft: -width / 2, width, height: 18, backgroundColor: C.tape, transform: [{ rotate: `${rotate}deg` }] }} />;
}

export function T({ style, children, bold, numberOfLines }: { style?: StyleProp<TextStyle>; children: ReactNode; bold?: boolean; numberOfLines?: number }) {
  return <Text numberOfLines={numberOfLines} style={[{ fontFamily: bold ? F.bold : F.regular, color: C.ink }, style]}>{children}</Text>;
}

type BtnKind = "primary" | "ghost" | "danger";

export function PaperButton({ label, onPress, kind = "primary", style }: { label: string; onPress: () => void; kind?: BtnKind; style?: StyleProp<ViewStyle> }) {
  const primary = kind === "primary";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        primary ? styles.primary : styles.ghost,
        pressed && { transform: [{ translateY: 2 }], boxShadow: "0px 1px 2px rgba(90,59,28,0.35)" },
        style,
      ]}
    >
      <View style={primary ? styles.stitch : undefined}>
        <T bold style={[styles.btnText, { color: primary ? C.paper : kind === "danger" ? C.danger : C.ink }]}>{label}</T>
      </View>
    </Pressable>
  );
}

export function IconButton({ icon, label, onPress, tilt = 0 }: { icon: string; label: string; onPress: () => void; tilt?: number }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      onPress={onPress}
      style={({ pressed }) => [styles.icon, { transform: [{ rotate: pressed ? "0deg" : `${tilt}deg` }, { translateY: pressed ? 2 : 0 }] }]}
    >
      <Text style={{ fontSize: 19 }}>{icon}</Text>
    </Pressable>
  );
}

export function Chip({ label, active, onPress, tilt }: { label: string; active: boolean; onPress: () => void; tilt: number }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[styles.chip, active && { backgroundColor: C.ink }, { transform: [{ rotate: `${tilt}deg` }] }]}
    >
      <T style={{ fontSize: 14, color: active ? C.paper : C.muted }}>{label}</T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { borderRadius: 14, minWidth: 170, margin: 5, alignItems: "center", justifyContent: "center" },
  primary: { backgroundColor: C.accent, padding: 5, boxShadow: SH.btn },
  ghost: { backgroundColor: C.paper2, paddingVertical: 14, paddingHorizontal: 24, boxShadow: "0px 3px 5px rgba(90,59,28,0.25)" },
  stitch: {
    borderWidth: 2, borderStyle: "dashed", borderColor: "rgba(255,250,240,0.75)", borderRadius: 11,
    paddingVertical: 10, paddingHorizontal: 22, alignSelf: "stretch", alignItems: "center",
  },
  btnText: { fontSize: 17 },
  icon: { width: 42, height: 42, borderRadius: 12, backgroundColor: C.paper, alignItems: "center", justifyContent: "center", boxShadow: SH.md },
  chip: { backgroundColor: C.paper2, borderRadius: 10, paddingVertical: 6, paddingHorizontal: 12, boxShadow: SH.sm },
});
