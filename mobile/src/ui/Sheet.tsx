// Bottom sheets and centred paper cards, shown in a Modal.

import type { ReactNode } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { IconButton, T, Tape } from "./Paper";
import { C } from "./theme";

interface Props {
  visible: boolean;
  onClose?: () => void;
  title?: string;
  subtitle?: string;
  /** Centred card (reward, welcome) instead of a bottom sheet. */
  center?: boolean;
  /** Tapping outside closes it (default true unless it's centred). */
  dismissable?: boolean;
  children: ReactNode;
}

export function Sheet({ visible, onClose, title, subtitle, center = false, dismissable = !center, children }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType={center ? "fade" : "slide"} onRequestClose={() => { if (dismissable) onClose?.(); }} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={[styles.root, center && styles.rootCenter]}>
        <Pressable accessibilityLabel="Close" style={StyleSheet.absoluteFill} onPress={() => { if (dismissable) onClose?.(); }}>
          <View style={styles.backdrop} />
        </Pressable>
        {center ? (
          <View style={styles.card}>
            <Tape width={90} rotate={2} top={-10} />
            <ScrollView contentContainerStyle={{ alignItems: "center" }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
          </View>
        ) : (
          <View style={[styles.sheet, { paddingBottom: 22 + insets.bottom }]}>
            <View style={styles.head}>
              <T bold style={styles.title}>{title}</T>
              {onClose && <IconButton icon="✕" label="Close" onPress={onClose} />}
            </View>
            {subtitle ? <T style={styles.sub}>{subtitle}</T> : null}
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 8, paddingHorizontal: 4 }}>{children}</ScrollView>
          </View>
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: "flex-end" },
  rootCenter: { justifyContent: "center", alignItems: "center", padding: 16 },
  backdrop: { flex: 1, backgroundColor: "rgba(74,53,35,0.35)" },
  sheet: {
    maxHeight: "84%", backgroundColor: C.paper, borderTopLeftRadius: 18, borderTopRightRadius: 18,
    paddingTop: 18, paddingHorizontal: 16, boxShadow: "0px -4px 14px rgba(90,59,28,0.3)",
  },
  card: {
    width: "100%", maxWidth: 420, maxHeight: "88%", backgroundColor: C.paper, borderRadius: 8, padding: 20, paddingTop: 24,
    transform: [{ rotate: "-0.6deg" }], boxShadow: "0px 5px 12px rgba(90,59,28,0.35)",
  },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontSize: 22 },
  sub: { color: C.muted, fontSize: 14, marginTop: 6, marginBottom: 12 },
});
