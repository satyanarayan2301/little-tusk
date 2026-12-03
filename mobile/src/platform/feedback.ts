// Sounds and haptics behind one small interface (iOS uses the same code).

import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";
import * as Haptics from "expo-haptics";
import { Platform } from "react-native";
import type { Weather } from "../domain/model";

const SOURCES = {
  hello: require("../../assets/sounds/hello.wav"),
  chime: require("../../assets/sounds/chime.wav"),
  splash: require("../../assets/sounds/splash.wav"),
};
export type SoundName = keyof typeof SOURCES;

/** Looping weather sounds, with a comfortable volume for each. */
const AMBIENT: Record<Exclude<Weather, "clear">, { source: number; volume: number }> = {
  rainy: { source: require("../../assets/sounds/rain.wav"), volume: 0.45 },
  windy: { source: require("../../assets/sounds/wind.wav"), volume: 0.6 },
  snowy: { source: require("../../assets/sounds/snow.wav"), volume: 0.5 },
};

const players: Partial<Record<SoundName, AudioPlayer>> = {};
let modeSet = false;
function ensureMode() {
  if (modeSet) return;
  modeSet = true;
  // Play quietly alongside the user's music; respect the silent switch.
  setAudioModeAsync({ playsInSilentMode: false, interruptionMode: "mixWithOthers" }).catch(() => {});
}

export function playSound(name: SoundName) {
  try {
    ensureMode();
    const p = (players[name] ??= createAudioPlayer(SOURCES[name]));
    p.seekTo(0);
    p.play();
  } catch (e) {
    console.warn("sound failed", e);
  }
}

let ambient: { weather: Weather; player: AudioPlayer } | null = null;

/** Start, switch or stop the looping weather sound. Pass "clear" to stop. */
export function setAmbient(weather: Weather) {
  try {
    if (ambient?.weather === weather) return;
    if (ambient) {
      ambient.player.pause();
      ambient.player.release();
      ambient = null;
    }
    if (weather === "clear") return;
    ensureMode();
    const { source, volume } = AMBIENT[weather];
    const player = createAudioPlayer(source);
    player.loop = true;
    player.volume = volume;
    player.play();
    ambient = { weather, player };
  } catch (e) {
    console.warn("ambient sound failed", e);
  }
}

export function hapticSuccess() {
  if (Platform.OS === "web") return;
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}

export function hapticTap() {
  if (Platform.OS === "web") return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}
